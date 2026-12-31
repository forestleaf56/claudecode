// Time-of-day / season / weather light rig. Writes the shared toon uniforms, fog, and the colour grade. Owner: render agent.
import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { lerp, clamp, damp, smooth } from '../core/rng.js';
import { shared, MAX_LAMPS } from './toon.js';
import { LampPools } from './pools.js';

const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
// Colours in linear light; sun + fill is about 1 at noon. lift/gain/sat/con are display-space grade values.
const COLS = ['sun', 'up', 'dn', 'room', 'bounce', 'fog', 'top', 'lift', 'gain'], NUMS = ['lamp', 'exp', 'sat', 'con', 'shaft', 'bloom', 'vig', 'leak'];
const K = (h, sun, up, dn, room, bounce, fog, top, lift, gain, lamp, exp, sat, con, shaft, bloom, vig, leak) => ({ h, sun, up, dn, room, bounce, fog, top, lift, gain, lamp, exp, sat, con, shaft, bloom, vig, leak });
const KEYS = [ //       key light            sky fill             ground fill          hall fill            warm bounce          haze        zenith      shadow lift  highlights   lamp exp  sat  con shaft bloom vig  leak: key light that falls through the cut-away roof
  K(6, C('#ffc8a4', 0.88), C('#9a94d8', 0.62), C('#b98a8c', 0.46), C('#8f8cc8', 0.44), C('#e88f6a', 0.16), C('#f7cdb4'), C('#8fb0e0'), C('#3a2350'), C('#fff0e2'), 0.55, 1.18, 1.02, 0.1, 1.0, 0.6, 0.34, 0.3),
  K(8, C('#fff0d6', 0.98), C('#97add9', 0.62), C('#c2a07e', 0.44), C('#a3b2dc', 0.55), C('#e8b07a', 0.1), C('#cfe0e4'), C('#74b0e6'), C('#2c2c58'), C('#f3f8ff'), 0.12, 1.26, 0.9, 0.11, 0.95, 0.58, 0.3, 0.52),
  K(12.5, C('#fff2dc', 0.92), C('#9ab2dd', 0.6), C('#c0a888', 0.46), C('#bcb2b8', 0.56), C('#e2bd90', 0.12), C('#aed8ec'), C('#5fa8ea'), C('#241f42'), C('#fffcf4'), 0, 1.26, 1.06, 0.17, 0.7, 0.48, 0.22, 0.95),
  K(16, C('#ffe2b2', 0.98), C('#9ba6d6', 0.58), C('#c49a74', 0.46), C('#a89cc0', 0.44), C('#eaa76c', 0.15), C('#d4dcd6'), C('#6aa6e0'), C('#2c2046'), C('#fff6e6'), 0.1, 1.22, 1.06, 0.14, 1.05, 0.55, 0.28, 0.66),
  K(17.8, C('#ffc290', 1.1), C('#8a90d8', 0.6), C('#94808c', 0.44), C('#8064a8', 0.34), C('#e89070', 0.12), C('#f6c08e'), C('#8c9fd6'), C('#421c44'), C('#fff0e4'), 0.42, 1.18, 1.05, 0.15, 1.0, 0.72, 0.36, 0.36),
  K(19, C('#ffcfb8', 0.6), C('#7078d0', 0.56), C('#6c6a94', 0.42), C('#6258ae', 0.3), C('#c89a9c', 0.06), C('#c98aa6'), C('#5f63b4'), C('#38205c'), C('#fff6f2'), 0.85, 1.15, 1.0, 0.13, 0.6, 0.78, 0.4, 0.4),
  K(20, C('#8f7fd8', 0.26), C('#6870c8', 0.52), C('#5c4c86', 0.34), C('#4a54a8', 0.25), C('#7a64b4', 0.1), C('#5c5a98'), C('#363f8c'), C('#251d5c'), C('#f6ecff'), 1, 1.18, 1.03, 0.13, 0.3, 0.85, 0.44, 0.4),
  K(21, C('#7fa4f2', 0.3), C('#6078c8', 0.54), C('#4a5088', 0.4), C('#4656a8', 0.25), C('#5a68b8', 0.08), C('#2f4080'), C('#1b2a66'), C('#1a1f58'), C('#eef0ff'), 1, 1.2, 1.03, 0.13, 0.35, 0.9, 0.46, 0.4),
];
// sun, fill multipliers; desat of fill; fog near/far (metres past the focus); haze colour + mix; canopy, cloud, wet, wind, lamp add, shaft
const WX = {
  sunny: { sun: 1, fill: 1, grey: 0, near: 14, far: 92, haze: C('#cfe4ee'), mix: 0, dap: 0.78, cloud: 0.28, wet: 0, wind: 0.8, lamp: 0, shaft: 1, sat: 1 },
  cloudy: { sun: 0.45, fill: 1.62, grey: 0.4, near: 10, far: 78, haze: C('#c6d2d8'), mix: 0.6, dap: 0.3, cloud: 0.5, wet: 0, wind: 1.2, lamp: 0.25, shaft: 0.35, sat: 0.97 },
  rain: { sun: 0.2, fill: 1.42, grey: 0.35, near: 7, far: 58, haze: C('#8fa9b6'), mix: 0.78, dap: 0.12, cloud: 0.3, wet: 1, wind: 1.5, lamp: 0.5, shaft: 0.12, sat: 1 },
  storm: { sun: 0.1, fill: 1.15, grey: 0.3, near: 5, far: 50, haze: C('#5f7488'), mix: 0.85, dap: 0.05, cloud: 0.3, wet: 1, wind: 2.8, lamp: 0.75, shaft: 0.05, sat: 0.98 },
  snow: { sun: 0.5, fill: 1.5, grey: 0.6, near: 8, far: 60, haze: C('#dfe8f2'), mix: 0.7, dap: 0.05, cloud: 0.2, wet: 0, wind: 0.8, lamp: 0.35, shaft: 0.3, sat: 1 },
  fog: { sun: 0.4, fill: 1.4, grey: 0.3, near: -5, far: 24, haze: C('#d9dfdc'), mix: 0.7, dap: 0.2, cloud: 0.1, wet: 0.25, wind: 0.4, lamp: 0.4, shaft: 1.2, sat: 0.95 },
};
const SEASON = {
  spring: { sun: C('#fffaf2'), fill: C('#fbfdff'), fa: C('#9fdc58', 2.0), fb: C('#d4e86a', 2.0), fk: 0.22, dap: 0.9, snow: 0 },
  summer: { sun: C('#fff6e2'), fill: C('#f6fcff'), fa: C('#5fb83e', 1.9), fb: C('#a4cc3c', 1.9), fk: 0.15, dap: 1, snow: 0 },
  autumn: { sun: C('#ffecd0'), fill: C('#fff4f6'), fa: C('#f0a42c', 1.9), fb: C('#d8542a', 1.7), fk: 0.85, dap: 0.75, snow: 0 },
  winter: { sun: C('#fff4ea'), fill: C('#f2f4fa'), fa: C('#8fb4a0', 1.9), fb: C('#c4c8b0', 1.9), fk: 0.6, dap: 0.3, snow: 0.85 },
};
const WNUM = ['sun', 'fill', 'grey', 'near', 'far', 'mix', 'dap', 'cloud', 'wet', 'wind', 'lamp', 'shaft', 'sat'];
const LAMP_WARM = C('#ffe9b0', 1.52), tmp = new THREE.Color(), tmp2 = new THREE.Color(), R = new THREE.Vector3(), U = new THREE.Vector3(), Z = new THREE.Vector3();

export class Lighting {
  constructor(scene) {
    this.scene = scene; this.env = { hour: 10, weather: 'sunny', season: 'spring' }; this.lamp = 0; this.flash = 0; this.flashK = 0; this.thick = 0; this.onThunder = null; this.lightning = true;
    this.now = {}; COLS.forEach((k) => { this.now[k] = new THREE.Color(); }); // current grade/light after blending, read by post
    this.wx = { ...WX.sunny, haze: WX.sunny.haze.clone() }; this.ss = { sun: C(0xffffff), fill: C(0xffffff), fa: C(0xffffff), fb: C(0xffffff), fk: 0, dap: 1, snow: 0 }; this.first = true;
    this.sky = { top: this.now.top, horizon: this.now.fog, sun: this.now.sun }; // for the environment's sky dome
    this.sunDir = shared.uSunDir.value; this.sunColor = shared.uSun.value;
    // The two three.js lights exist for the shadow map and for any stock material; toon() reads the shared uniforms instead.
    this.sun = new THREE.DirectionalLight(0xffffff, 3); const s = this.sun.shadow; Object.assign(s.camera, { near: 1, far: 80 });  this.extent = 0;
    this.sun.castShadow = true; this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.4); scene.fog = new THREE.Fog(0xa8d3ee, 32, 95); scene.add(this.sun, this.sun.target, this.hemi);
    this.lamps = [new THREE.Vector3(3, 2.3, 3.2), new THREE.Vector3(9, 2.3, 3.2), new THREE.Vector3(6, 2.3, 6.8)]; this.slots = Array.from({ length: MAX_LAMPS }, () => ({ p: null, k: 0 })); this.lampRadius = 3.1; this.order = []; this.t = 0;
    this.pools = new LampPools(scene); this.applyQuality();
  }
  /** env = {hour: 0..24, weather:'sunny'|'cloudy'|'rain'|'snow'|'fog'|'storm', season}. Weather and season cross-fade. */
  set(env) { Object.assign(this.env, env); }
  /** World positions of warm light sources (vec3 or [x,y,z], optional .radius / .power). The nearest few to the camera target are lit, driven by `lighting.lamp`; the rest get a painted pool and halo, unless they carry `.power` (scenery paints its own). */
  setLampPositions(list) { this.lamps = list.map((p) => (p.isVector3 ? p : Object.assign(new THREE.Vector3(...(Array.isArray(p) ? p : [p.x, p.y, p.z])), { radius: p.radius, power: p.power }))); shared.uGlass.value = this.lamps.some((p) => p.x > 12 && p.x < 18.05 && p.z > 0 && p.z < 9) ? 1 : 0; /* the glasshouse only has a lamp once it stands */ }
  /** Hall rectangle that gets the virtual roof; pass null to disable (open-air scenes). */
  setRoom(r) { if (r) { shared.uRoom.value.set(r.x0, r.z0, r.x1, r.z1); if (r.h) shared.uRoof.value.x = r.h; } shared.uRoof.value.z = r ? 1 : 0; }
  applyQuality() { const s = this.sun.shadow; s.mapSize.setScalar(quality.shadow); this.maxLamps = quality.smooth ? 0 : { low: 2, medium: 3 }[quality.name] ?? 4; this.slots.forEach((q, i) => { if (i >= this.maxLamps) { q.p = null; q.k = 0; } }); if (s.map) { s.map.depthTexture?.dispose(); s.map.dispose(); s.map = null; } this.extent = 0; }
  update(dt, center, engine) {
    const now = this.now, env = this.env, h = clamp(env.hour, 6, 21); this.t += dt; let i = KEYS.findIndex((k) => k.h >= h); i = Math.max(1, i);
    const a = KEYS[i - 1], b = KEYS[i], t = (h - a.h) / (b.h - a.h);
    COLS.forEach((k) => now[k].lerpColors(a[k], b[k], t)); NUMS.forEach((k) => { now[k] = lerp(a[k], b[k], t); });
    const w = this.wx, W = WX[env.weather] || WX.sunny, ss = this.ss, S = SEASON[env.season] || SEASON.spring, snap = this.first ? 1 : 1 - Math.exp(-dt * 0.9); this.first = false;
    for (const k of WNUM) w[k] += (W[k] - w[k]) * snap; w.haze.lerp(W.haze, snap);
    ['sun', 'fill', 'fa', 'fb'].forEach((k) => ss[k].lerp(S[k], snap)); ['fk', 'dap', 'snow'].forEach((k) => { ss[k] += (S[k] - ss[k]) * snap; });

    // lightning: a soft double flicker
    if (this.lightning && env.weather === 'storm' && Math.random() < dt * 0.07) { this.flash = 1; this.onThunder?.(); }
    this.flash = Math.max(0, this.flash - dt * 1.8); const f = 1 - this.flash, fl = (this.flashK = this.flash > 0 ? Math.min(1, Math.exp(-f * 9) + 0.55 * Math.exp(-(((f - 0.42) / 0.09) ** 2)) + 0.12 * this.flash) : 0); // strike, dark gap, weaker echo; flashK is there for window panes and sky

    now.sun.multiplyScalar(w.sun).multiply(ss.sun);
    const night = smooth(18.5, 20.5, h), fillK = lerp(w.fill, 0.7 + 0.3 * w.fill, night);
    for (const k of ['up', 'dn', 'room']) { const c = now[k]; c.multiply(ss.fill); const l = c.r * 0.3 + c.g * 0.5 + c.b * 0.2, g = w.grey * (k === 'room' ? 0.4 : 1); tmp.setRGB(l * 0.95, l * 1.02, l * 1.1); c.lerp(tmp, g).multiplyScalar(k === 'room' ? 1 + (fillK - 1) * 0.35 : fillK); const f2 = fl * (k === 'room' ? 0.1 : 0.4); c.r += f2 * 0.5; c.g += f2 * 0.55; c.b += f2 * 0.75; }
    if (fl) { tmp.setRGB(1.5, 1.75, 2.35); now.sun.lerp(tmp, fl); now.leak = lerp(now.leak, 0.75, fl); } // the bolt is a key light with real shadows, not a lift
    now.bounce.multiplyScalar(0.4 + 0.6 * w.sun);
    // haze keeps the hour's hue but takes the weather's body
    const thick = (this.thick = clamp((4 - w.near) / 9)), dayL = lerp(1, lerp(0.16, 0.5, thick), night) * lerp(1, 0.75, smooth(17.5, 19, h) * (1 - night)); tmp.copy(w.haze).multiplyScalar(dayL).lerp(now.fog, 0.3 * (1 - thick)); now.fog.lerp(tmp, w.mix); now.top.lerp(tmp, w.mix * 0.8); if (fl) { tmp.setRGB(0.7, 0.75, 1); now.fog.lerp(tmp, fl * 0.6); now.top.lerp(tmp, fl * 0.35); }
    this.lamp = clamp(now.lamp + w.lamp * (1 - now.lamp * 0.5)); now.sat *= w.sat; now.shaft *= w.shaft;

    const fog = this.scene.fog, fd = engine?.rig?.focusDist ?? 21; fog.color.copy(now.fog); fog.near = fd + w.near; fog.far = fd + w.far; if (this.scene.background?.isColor) this.scene.background.copy(now.fog);

    const day = (h - 6) / 13, az = lerp(-1.28, -0.86, clamp(day)), el = h < 19 ? 0.44 + 0.46 * Math.sin(clamp(day) * Math.PI) : lerp(0.44, 0.86, smooth(19.3, 21, h));
    const dir = this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); // from screen left: west windows throw light into the hall
    this.placeShadow(center, dir, engine);

    // publish
    shared.uSun.value.copy(now.sun); shared.uFillUp.value.copy(now.up); shared.uFillDn.value.copy(now.dn); shared.uFillIn.value.copy(now.room); shared.uBounce.value.copy(now.bounce);
    shared.uRoof.value.y = now.leak; shared.uLift.value.copy(now.lift).multiplyScalar(0.55); shared.uRim.value.copy(now.sun).multiplyScalar(0.7).add(tmp.setRGB(0.12, 0.12, 0.16)); shared.uSkyCol.value.copy(now.fog).lerp(now.top, 0.35);
    shared.uFxLight.value.copy(now.sun).multiplyScalar(0.6).add(now.up); shared.uMist.value = thick * lerp(0.42, 0.72, night); shared.uDapple.value = clamp(w.dap * ss.dap * lerp(1, 0.6, night)); shared.uCloud.value = w.cloud; shared.uWet.value = w.wet; shared.uSnowfall.value = Math.max(ss.snow, env.weather === 'snow' ? 0.9 * (1 - Math.abs(w.fill - W.fill) * 2) : 0);
    shared.uFolA.value.copy(ss.fa); shared.uFolB.value.copy(ss.fb); shared.uFolK.value = ss.fk; const wv = shared.uWind.value; wv.set(w.wind, 0, w.wind * 0.35);
    const m = (this.keyLevel = Math.max(now.sun.r, now.sun.g, now.sun.b, 1e-3)); this.sun.color.copy(now.sun).multiplyScalar(1 / m); this.sun.intensity = m * Math.PI; this.hemi.color.copy(now.up); this.hemi.groundColor.copy(now.dn); this.hemi.intensity = Math.PI;
    shared.uRoomLamp.value.copy(LAMP_WARM).multiplyScalar(this.lamp * 0.2); shared.uLampFar.value.copy(LAMP_WARM).multiplyScalar(this.lamp * 0.62 * (1 - 0.6 * this.flashK)); this.updateLamps(dt, center);
  }
  updateLamps(dt, center) {
    const n = Math.min(this.maxLamps, MAX_LAMPS), o = this.order; o.length = 0; for (const p of this.lamps) o.push(p);
    const d2 = (p) => (p.x - center.x) ** 2 + (p.z - center.z) ** 2; o.sort((p, q) => d2(p) - d2(q)); if (o.length > n) o.length = n;
    for (let i = 0; i < n; i++) { // a slot fades out before it jumps to another lamp
      const s = this.slots[i], keep = s.p && o.includes(s.p); if (!keep && s.k < 0.02) { s.p = null; for (const p of o) if (!this.slots.some((q) => q.p === p)) { s.p = p; if (this.t < 0.1) s.k = 1; break; } }
      s.k = damp(s.k, s.p && o.includes(s.p) ? 1 : 0, 5, dt); const p = s.p, flick = (1 - 0.6 * this.flashK) * (1 + 0.035 * Math.sin(this.t * 7.3 + i * 2.1) * Math.sin(this.t * 3.1 + i)); // the eye stops down for a bolt, so pools do not burn out
      if (p) shared.uLampP.value[i].set(p.x, p.y, p.z, p.radius || this.lampRadius);
      shared.uLampC.value[i].copy(LAMP_WARM).multiplyScalar(p ? s.k * this.lamp * flick * (p.power ?? 1) : 0);
    }
    shared.uLampN.value = this.lamp > 0.01 ? n : 0; this.pools.update(this.lamps, this.slots, this.lamp, center, this.lampRadius, this.thick, 1 - 0.9 * this.flashK);
  }
  placeShadow(center, dir, engine) {
    const s = this.sun.shadow, fd = engine?.rig?.focusDist ?? 21, asp = engine?.rig?.aspect ?? 1.6, ext = Math.min(24, Math.max(10, Math.ceil((fd * Math.max(0.62, 0.36 * asp)) / 2) * 2));
    if (ext !== this.extent) { this.extent = ext; Object.assign(s.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); s.camera.updateProjectionMatrix(); const tx = (2 * ext) / s.mapSize.x; s.radius = Math.max(1.1, 0.02 / tx); s.normalBias = 0; shared.uSunMat.value = s.matrix; shared.uShadowNB.value = 0.95 * (s.radius + 1) * tx + 0.004; s.bias = -(0.012 + tx * 0.35) / 79; } // bias follows texel and kernel size: clears acne on every tier
    // snap in light space so shadow edges never crawl while the camera pans
    const q = (2 * ext) / s.mapSize.x; Z.copy(dir); R.set(0, 1, 0).cross(Z).normalize(); U.copy(Z).cross(R); const x = Math.round(center.dot(R) / q) * q, y = Math.round((center.dot(U)) / q) * q, z = center.dot(Z);
    this.sun.target.position.set(0, 0, 0).addScaledVector(R, x).addScaledVector(U, y).addScaledVector(Z, z); this.sun.position.copy(this.sun.target.position).addScaledVector(dir, 36); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld();
  }
}
