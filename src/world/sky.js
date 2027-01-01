// THORNWAKE sky, sun, weather and shadows.
//
// HOOKS FOR OTHER MODULES
// - Shadows: set mesh.castShadow / receiveShadow and nothing else. Every built-in lit material gets cascaded, contact-hardened sun
//   shadows, long terrain shadows and cloud shadows through three's own shader chunks. onBeforeCompile keeps working as long as the
//   #include lines for lights, shadowmap, fog and opaque_fragment stay in the shader. Vertex animation needs a matching
//   customDepthMaterial, as usual. mesh.userData.shadowCascades = n keeps a caster to the n nearest cascades; casters smaller than
//   a few shadow texels, or whose shadow cannot reach the view, are culled per cascade by bounding sphere. A material spends 3 texture units here: shadow atlas, far shadow, environment. 13 remain.
// - ctx.sun is a SunLight: ctx.sun.position is the direction TOWARDS the light (it has no target). At night it is the moon.
//   Do not add DirectionalLights; use PointLight or SpotLight for lamps. Midday sun is about 6, so lit white is radiance ~2; exposure
//   opens about 8x at night, so lamps want intensities of roughly 4 to 15 and emissive colours of 1 to 6.
// - Fog: leave material.fog on. A ShaderMaterial gets the same atmosphere with { fog: true, uniforms: merge(UniformsLib.fog, ...) },
//   the four fog chunks, and a view-space `vec4 mvPosition` in the vertex shader before <fog_vertex>.
// - ctx.sky: sunDir, sunColor (irradiance), skyColor (mean sky radiance), fogColor (horizon ahead), envMap, night (0..1), wetness (0..1),
//   weather ('clear' | 'overcast' | 'mist' | 'storm'; assign to change it, or setWeather(name, seconds)).
// - ctx.events emits 'weather' { name } on a change and 'lightning' { delay } with the seconds until the thunder.
import * as THREE from 'three';
import { U, installRich, installShadows, installFarShadow, installEncode, createUniformBuffer, HORIZON } from '../render/chunks.js';
import { installLite } from '../render/lite.js';
import { createSunLight, tagCaster } from '../render/csm.js';
import { createClouds } from '../render/clouds.js';
import { createRain } from '../render/rain.js';
import { SKY_W, SKY_H, rowElev, skyRow, transmittance } from '../render/atmosphere.js';
import { tierOf, hdrSupport } from '../render/tiers.js';
const SUN_E = 7, MOON_E = .24, DEG = Math.PI / 180, LAT = 52 * DEG, DECL = 11.4 * DEG;
//             coverage density stratus cirrus overcast sun   haze  fog density (1/m) mist  rain  wind
const PRESETS = {
  clear:    { cover: .52, dens: .060, strat: 0,   cirrus: .85, over: 0,   sun: 1,    haze: 1,   fog: .00022, mist: 1,   rain: 0, wind: 1 },
  overcast: { cover: .95, dens: .036, strat: .55, cirrus: 0,   over: .88, sun: .10,  haze: 1.7, fog: .0012,  mist: 1.2, rain: 0, wind: 1.6 },
  mist:     { cover: .62, dens: .03,  strat: .3,  cirrus: .5,  over: .55, sun: .42,  haze: 2.2, fog: .0075,  mist: 3,   rain: 0, wind: .4 },
  storm:    { cover: 1,   dens: .06,  strat: .5,  cirrus: 0,   over: .97, sun: .04,  haze: 3,   fog: .0030,  mist: .6,  rain: 1, wind: 4 },
};
const START = [23400, 1950]; // cloud field offset in metres
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Sun path at 52 degrees north in late spring: rises about 5:25, sets about 19:25. +x is east, -z is north. The azimuth is widened
// as on a far northern coast, so morning and evening light crosses the scene at an angle instead of running along the horizon.
function celestial(hour, decl, out) {
  const H = (hour - 12.4) / 24 * Math.PI * 2, sl = Math.sin(LAT), cl = Math.cos(LAT), sd = Math.sin(decl), cd = Math.cos(decl);
  const y = sl * sd + cl * cd * Math.cos(H), a = Math.atan2(-cd * Math.sin(H), -(cl * sd - sl * cd * Math.cos(H))), b = a + .52 * Math.sin(a), c = Math.sqrt(1 - y * y); return out.set(Math.sin(b) * c, y, Math.cos(b) * c);
}
export async function createSky(ctx) {
  const { scene, renderer, camera } = ctx, tier = tierOf(ctx), hdr = hdrSupport(renderer), still = ctx.headless;
  installShadows({ cascades: tier.shadow.splits.length, taps: tier.taps, wide: tier.wide, steady: !tier.taa }); if (!ctx.lite) installRich(tier.taa ? '1.0' : '0.5'); if (ctx.lite) installLite(); if (!hdr) installEncode();
  const ubo = createUniformBuffer(renderer);
  const clouds = await createClouds(ctx, { ...tier.clouds, hdr }); installFarShadow(clouds.farRT.texture);
  const sun = ctx.sun = createSunLight(camera, tier.shadow); sun.name = 'sun'; scene.add(sun, clouds.dome);
  scene.background = null; scene.fog = new THREE.FogExp2(0x9db7c9, .001);
  const rain = createRain(tier.rain, !ctx.lite, tier.taa); scene.add(rain.mesh);
  const pmrem = hdr ? new THREE.PMREMGenerator(renderer) : null, hemi = hdr ? null : new THREE.HemisphereLight(0xffffff, 0x444444, 1); if (hemi) scene.add(hemi);
  let envRT = null;
  const P = { ...PRESETS.clear }; let target = PRESETS.clear, rate = 1, name = 'clear';
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), dir = new THREE.Vector3(0, 1, 0), t3 = [0, 0, 0];
  const table = new Float32Array(SKY_W * SKY_H * 4 * 2), skyE = new THREE.Color(), over = new THREE.Color(), amb = new THREE.Color(), tmp = new THREE.Color(), sunG = new THREE.Color(), moonG = new THREE.Color(), hor = new Float32Array(HORIZON * 3);
  const half = THREE.DataUtils.toHalfFloat, H2 = SKY_H * 2;
  const sky = ctx.sky = {
    sunDir: dir, sunColor: new THREE.Color(), skyColor: new THREE.Color(), fogColor: scene.fog.color, envMap: null, night: 0, wetness: 0, hdr, presets: Object.keys(PRESETS), refresh: 0,
    get weather() { return name; }, set weather(n) { sky.setWeather(n, 20); },
    setWeather(n, seconds = 20) { if (!PRESETS[n]) throw new Error(`unknown weather ${n}`); if (n === name) return; name = n; target = PRESETS[n]; rate = 1 / Math.max(.01, seconds); if (still) { Object.assign(P, target); sky.wetness = target.rain; dirty = true; } ctx.events.emit('weather', { name: n }); },
    // Everything the graphics context lost: render targets are empty after a restore, so rebuild what is cached
    upload: ubo.upload, farShadow: clouds.farRT.texture,
    uniforms: U,
    restore() { ubo.rebuild(); ubo.upload(); clouds.tSky.needsUpdate = true; clouds.invalidate(); sun.shadow.ready = false; dirty = true; },
  };
  let dirty = true, row = 0, lastHour = NaN, tFar = 0, tEnv = 1e9, envKey = NaN, first = true, flash = 0, nextFlash = 6, stillKey = '';
  const active = [true, false];
  const halves = [table.subarray(0, SKY_W * SKY_H * 4), table.subarray(SKY_W * SKY_H * 4)];
  const rowInto = r => { const m = r >= SKY_H ? 1 : 0; if (active[m]) skyRow(halves[m], r % SKY_H, Math.asin((m ? moonDir : sunDir).y), m ? MOON_E : SUN_E * twilight(), ctx.lite ? 2 : 1); };
  // The eye adapts through civil twilight; a camera with limited latitude needs the glow lifted instead
  const twilight = () => 1 + 7 * smooth(.02, -.13, sunDir.y);
  // The aureole of a low sun is hundreds of times the sky around it. Roll it off per texel, keeping its hue.
  const roll = l => { const c = 3.2 * skyE.g + .25 * sunG.g, q = l - c; return q <= 0 || l <= 0 ? 1 : (c + q / (1 + q / (2.2 * c))) / l; };
  function publish() { for (let i = 0; i < table.length; i += 4) { const f = roll(Math.max(table[i], table[i + 1], table[i + 2])); for (let c = 0; c < 3; c++) clouds.skyData[i + c] = half(table[i + c] * f); } clouds.tSky.needsUpdate = true; }
  // Horizon and ambient straight from the table that is on screen
  function derive() {
    const day = active[0]; sky.night = 1 - smooth(-.14, .02, sunDir.y);
    const base = day ? 0 : SKY_W * SKY_H * 4, jh = Math.round((.5 + Math.sqrt(2.2 / 90)) / 1.5 * (SKY_H - 1));
    skyE.setRGB(.0022, .0032, .0056); let w = 0, r = 0, g = 0, b = 0;
    for (let m = 0; m < 2; m++) { if (!active[m]) continue; const o = m * SKY_W * SKY_H * 4; let W = 0, R = 0, G = 0, B = 0;
      for (let j = Math.ceil(SKY_H / 3); j < SKY_H; j += 2) { const e = rowElev(j / (SKY_H - 1)), de = Math.sqrt(Math.max(e, .001)), wr = Math.sin(e) * Math.cos(e) * de; for (let i = 1; i < SKY_W; i += 4) { const wt = wr * i, p = o + (j * SKY_W + i) * 4; W += wt; R += table[p] * wt; G += table[p + 1] * wt; B += table[p + 2] * wt; } } r += R / W; g += G / W; b += B / W; }
    skyE.r += r; skyE.g += g; skyE.b += b;
    transmittance(0, Math.max(0, sunDir.y), t3); const su = SUN_E * 1.28 * smooth(-.012, .012, sunDir.y); sunG.setRGB(t3[0] * su, t3[1] * su, t3[2] * su);
    // Real reddening at the horizon clips to a single hue on a display; ease it a little
    const l = sunG.r * .35 + sunG.g * .5 + sunG.b * .15; sunG.lerp(tmp.setRGB(l * 1.12, l, l * .86), .38);
    transmittance(0, Math.max(0, moonDir.y), t3); const mo = MOON_E * smooth(0, .15, moonDir.y) * smooth(-.03, -.12, sunDir.y); moonG.setRGB(t3[0] * mo * .82, t3[1] * mo * .96, t3[2] * mo * 1.28);
    // Overcast luminance follows from the light that would have reached the ground
    const E = sunG, k = .30 / Math.PI, up = Math.max(.05, sunDir.y), mu = Math.max(0, moonDir.y); over.setRGB(E.r * up * k + skyE.r * .5 + moonG.r * mu * k, E.g * up * k + skyE.g * .5 + moonG.g * mu * k, E.b * up * k + skyE.b * .5 + moonG.b * mu * k); const ol = over.r * .3 + over.g * .5 + over.b * .2; over.lerp(tmp.setRGB(ol * .95, ol, ol * 1.08), .75); if (P.rain > 0) over.multiplyScalar(1 - .45 * P.rain);
    for (let i = 0; i < HORIZON; i++) { const s = i / (HORIZON - 1), az = 2 * Math.asin(s), u = Math.sqrt(az / Math.PI) * (SKY_W - 1), i0 = Math.min(SKY_W - 2, u | 0), f = u - i0; for (let c = 0; c < 3; c++) { let v = (c === 0 ? .0022 : c === 1 ? .0032 : .0056); const p = base + (jh * SKY_W + i0) * 4 + c; v += table[p] * (1 - f) + table[p + 4] * f; if (day && active[1]) v += table[SKY_W * SKY_H * 4 + (jh * SKY_W + 40) * 4 + c]; hor[i * 3 + c] = v; } const rf = roll(Math.max(hor[i * 3], hor[i * 3 + 1], hor[i * 3 + 2])); for (let c = 0; c < 3; c++) { const v = hor[i * 3 + c] * rf; hor[i * 3 + c] = v + ((c === 0 ? over.r : c === 1 ? over.g : over.b) * .66 - v) * P.over; } }
  }
  // Colours that follow from sky and weather, cheap enough for every frame
  function apply(t) {
    const useSun = sunDir.y > -.03; dir.copy(useSun ? sunDir : moonDir); if (dir.y < .035) { dir.y = .035; dir.normalize(); }
    const c = sky.sunColor.copy(useSun ? sunG : moonG).multiplyScalar(P.sun);
    sun.position.copy(dir).multiplyScalar(100); const m = Math.max(c.r, c.g, c.b, 1e-6); sun.color.copy(c).multiplyScalar(1 / m); sun.intensity = m > 1e-5 ? m * (ctx.lite || !useSun ? 1 : 1 + .40 * smooth(.42, .12, dir.y)) : 0; // a low sun hits hard, so that light and shade part
    sun.shadow.intensity = useSun ? 1 : .68; // the moon's shadows let the night sky in
    sky.skyColor.copy(skyE).lerp(over, P.over); const hour = ctx.time.hour;
    const mix = P.over, dawn = Math.max(smooth(4, 5.4, hour) * (1 - smooth(8.4, 10.6, hour)), .55 * smooth(18.6, 20.5, hour), hour < 5 ? .55 : 0);
    amb.copy(sky.skyColor).multiplyScalar(.80); const al = amb.r * .3 + amb.g * .5 + amb.b * .2; amb.lerp(tmp.setRGB(al * .95, al, al * 1.07), .24);
    dir.toArray(U.sun); U.sun[3] = ctx.render && tier.shafts && sky.shaftRange ? sky.shaftRange : 0; c.toArray(U.sunCol); amb.toArray(U.amb); U.amb[3] = sky.wetness;
    const hz = P.haze * (ctx.lite ? 1 : 1 + 1.7 * smooth(.16, .48, dir.y) * (useSun ? 1 : .3) * (1 - P.over)) * (1 - (ctx.lite ? .28 : .50) * (1 - mix) * smooth(.36, .12, dir.y)); U.beta[0] = 1.15e-4 * hz; U.beta[1] = 1.7e-4 * hz; U.beta[2] = 2.7e-4 * hz; if (mix > 0) { const g = 1.7e-4 * hz; for (let i = 0; i < 3; i++) U.beta[i] += (g - U.beta[i]) * mix; } U.beta[3] = 620;
    U.height[0] = P.fog * (1 + 1.6 * dawn); U.height[1] = 2; U.height[2] = 1 / (P.fog > .004 ? 38 : 26 + 6 * (1 - dawn) * (1 - mix)); U.mist[0] = .013 * P.mist * dawn * (1 - smooth(6.8, 9.2, hour) * (1 - smooth(18, 19, hour))) + (P.mist > 1.5 ? .012 * (P.mist - 1.5) : 0); U.mist[1] = 1.2; U.mist[2] = 1 / 2.6;
    U.misc[0] = hdr ? 1 : 0; U.misc[1] = 1024; const ax = active[0] ? sunDir : moonDir, al2 = Math.hypot(ax.x, ax.z) || 1; U.misc[2] = ax.x / al2; U.misc[3] = ax.z / al2; U.frame[0] = t % 3600; U.frame[2] = ctx.wind.dir.x * 3 * P.wind; U.frame[3] = ctx.wind.dir.y * 3 * P.wind;
    for (let i = 0; i < HORIZON; i++) { U.horiz[i * 4] = hor[i * 3]; U.horiz[i * 4 + 1] = hor[i * 3 + 1]; U.horiz[i * 4 + 2] = hor[i * 3 + 2]; }
    camera.getWorldDirection(vd); const dt = vd.x * U.misc[2] + vd.z * U.misc[3], s = Math.sqrt(Math.max(0, .5 - .5 * dt / (Math.hypot(vd.x, vd.z) || 1))) * (HORIZON - 1), i0 = Math.min(HORIZON - 2, s | 0), f = s - i0; sky.fogColor.setRGB(...[0, 1, 2].map(k => hor[i0 * 3 + k] * (1 - f) + hor[i0 * 3 + 3 + k] * f));
    const { shared: S, mu: M, du: D } = clouds; S.uSunDir.value.set(sunDir.x, sunDir.y, sunDir.z, active[0] ? 1 : 0); S.uMoonDir.value.set(moonDir.x, moonDir.y, moonDir.z, active[1] ? 1 : 0); S.uOver.value.set(over.r, over.g, over.b, P.over);
    S.uCloud.value.set(P.cover, ctx.lite ? P.dens * .7 : P.dens, P.strat, P.cirrus); // thinner clouds on Smooth: veils at the rim instead of cut-outs
    M.uLight.value.copy(useSun ? sunDir : moonDir); if (M.uLight.value.y < .02) { M.uLight.value.y = .02; M.uLight.value.normalize(); }
    // Clouds stand higher than the ground: they see the sun a little longer and through less air
    for (const [u, h, dip] of [[M.uSunE, 2.4, .026], [M.uSunHi, 8.2, .05]]) { if (useSun) { transmittance(h, sunDir.y + dip * .8, t3); const e = SUN_E * smooth(-dip, .01, sunDir.y); u.value.setRGB(t3[0] * e, t3[1] * e, t3[2] * e); } else u.value.copy(moonG); }
    M.uSunE.value.multiplyScalar((1 - .75 * P.over) * (ctx.lite ? .54 : 1)); M.uAmbTop.value.copy(skyE).multiplyScalar(.95); M.uAmbBot.value.copy(skyE).multiplyScalar(.42).add(tmp.copy(sunG).multiplyScalar(Math.max(0, sunDir.y) * .026)); M.uFlash.value = flash * .5;
    D.uStars.value = smooth(-.05, -.2, sunDir.y) * (1 - P.over); D.uTime.value = t; D.uPixel.value = Math.tan(camera.fov * DEG / 2) * 2 / Math.min(1080, renderer.domElement.height || 720); const disc = SUN_E * 26; transmittance(0, sunDir.y, t3); D.uSunDisc.value.setRGB(t3[0] * disc + sunG.r * 3, t3[1] * disc + sunG.g * 2, t3[2] * disc + sunG.b * 2); D.uMoonLit.value.setRGB(.62, .60, .55).multiplyScalar(.35 + 1.2 * (1 - sky.night));
    const a = .19 * (1 - .35 * sky.wetness), gl = Math.max(0, dir.y) * .85 / Math.PI; D.uGround.value.setRGB((c.r * gl + sky.skyColor.r) * a * 1.05, (c.g * gl + sky.skyColor.g) * a, (c.b * gl + sky.skyColor.b) * a * .72);
    scene.environmentIntensity = .80 + .20 * P.over;
    rain.mesh.visible = P.rain > .02; rain.u.uTime.value = t % 600; rain.u.uAmount.value = P.rain; rain.u.uWind.value.set(ctx.wind.dir.x, ctx.wind.dir.y).multiplyScalar(1.1 * P.wind); rain.u.uColor.value.copy(sky.skyColor).multiplyScalar(ctx.lite ? 1.5 : 2.3); rain.u.uPx.value = D.uPixel.value / (ctx.post?.scale ?? 1); U.mist[3] = P.rain;
    if (hemi) { hemi.color.copy(sky.skyColor); hemi.groundColor.copy(D.uGround.value); hemi.intensity = Math.PI; }
  }
  const vd = new THREE.Vector3();
  function bakeEnv() {
    clouds.renderEnv(); if (!pmrem) return; const old = envRT, tm = renderer.toneMapping, au = renderer.shadowMap.autoUpdate; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false;
    envRT = pmrem.fromScene(clouds.envScene, 0, .1, 100); renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = au; scene.environment = sky.envMap = envRT.texture; old?.dispose(); renderer.setRenderTarget(null); sky.refresh++;
  }
  const place = () => { celestial(ctx.time.hour, DECL, sunDir); celestial((ctx.time.hour + 12.9) % 24, 9 * DEG, moonDir); active[0] = sunDir.y > -.3; active[1] = moonDir.y > 0 && sunDir.y < .09; };
  function rebuildAll(t) { place(); for (let r = 0; r < H2; r++) rowInto(r); derive(); publish(); apply(t); ubo.upload(); bakeEnv(); clouds.renderFar(); lastHour = ctx.time.hour; row = 0; }
  clouds.shared.uWind.value.set(START[0], START[1]);
  const keys = ['cover', 'dens', 'strat', 'cirrus', 'over', 'sun', 'haze', 'fog', 'mist', 'rain', 'wind'];
  // Closed meshes cast from their lit faces: casting from the back, three's default, leaks light where things touch the ground
  const side = m => { if (m.shadowSide === null && m.side === THREE.FrontSide) m.shadowSide = THREE.FrontSide; };
  const tag = o => { if (o.isSkinnedMesh && !ctx.lite) for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && m.defines && m.defines.TW_FILL === undefined) { m.defines.TW_FILL = ''; m.needsUpdate = true; } if (!o.castShadow || !o.material) return; tagCaster(o, tier.shadow.splits.length); if (Array.isArray(o.material)) o.material.forEach(side); else side(o.material); };
  let tick = 0;
  const api = {
    update(dt, t) {
      if (still || tick++ % 8 === 0) scene.traverse(tag);
      const hour = ctx.time.hour, wind = clouds.shared.uWind.value;
      if (still) {
        // A still view settles completely in one step, and only redoes the work if hour, weather or camera changed
        const e = camera.matrixWorld.elements, k = `${hour}|${name}`; if (k !== stillKey || dirty) { stillKey = k; dirty = false; rebuildAll(t); camKey = ''; }
        if (ctx.view && first) { first = false; const g = ctx.ground, [x, h, z] = ctx.view.pos, [a, b, c] = ctx.view.look; camera.position.set(x, g.heightAt(x, z) + h, z); camera.lookAt(a, g.heightAt(a, c) + b, c); camera.updateMatrixWorld(); }
        const ck = e.join(); if (ck !== camKey) { camKey = ck; clouds.renderStill(camera); }
        apply(t); ubo.upload(); return;
      }
      if (first) { first = false; rebuildAll(t); }
      let moving = false; for (const k of keys) { const d = target[k] - P[k]; if (d) { moving = true; const s = Math.max(Math.abs(d) * dt * rate * 3, Math.abs(PRESETS.storm[k] - PRESETS.clear[k]) * dt * rate * .15, 1e-7); P[k] = Math.abs(d) <= s ? target[k] : P[k] + Math.sign(d) * s; } }
      sky.wetness += (P.rain > .2 ? dt / 25 : -dt / 120) * 1; sky.wetness = Math.min(1, Math.max(0, sky.wetness)); if (P.rain > .2) sky.wetness = Math.min(sky.wetness, P.rain);
      wind.x += ctx.wind.dir.x * 9 * P.wind * dt; wind.y += ctx.wind.dir.y * 9 * P.wind * dt;
      flash = Math.max(0, flash - dt * 5); if (P.rain > .7 && (nextFlash -= dt) < 0) { nextFlash = 7 + Math.random() * 16; flash = 1; ctx.events.emit('lightning', { delay: 1 + Math.random() * 5 }); }
      // Large jumps (sleeping, fast travel) rebuild at once; otherwise three rows per frame
      const jump = Math.abs(((hour - lastHour + 36) % 24) - 12); if (jump > .25 || dirty) { dirty = false; rebuildAll(t); clouds.invalidate(); }
      else { if (row === 0) { place(); lastHour = hour; } for (let i = 0; i < 3 && row < H2; i++) rowInto(row++); if (row >= H2) { row = 0; derive(); publish(); } else if (moving) derive(); }
      apply(t); ubo.upload();
      if ((tFar += dt) > .5) { tFar = 0; clouds.renderFar(); }
      const key = sky.skyColor.g + sky.sunColor.g * .3; if ((tEnv += dt) > tier.envEvery && Math.abs(key - envKey) > .035 * envKey || Number.isNaN(envKey)) { tEnv = 0; envKey = key; bakeEnv(); }
      clouds.updateLive();
    },
    dispose() { scene.remove(sun, clouds.dome, rain.mesh); clouds.dispose(); envRT?.dispose(); pmrem?.dispose(); sun.dispose(); },
  };
  let camKey = '';
  return api;
}
