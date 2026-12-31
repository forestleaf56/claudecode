// One ground sheet: cobbles, dirt and grass blended by a painted splat map with stone-shaped edges, puddles, snow, stream bed.
import { THREE, Geo, patch, T, rng, V } from './kitw.js';
import { toon } from '../render/toon.js';
import { canvasTex } from './sprites.js';
import { TEX } from '../art/textures.js';
export const RECT = { x0: -46, z0: -50, w: 100, d: 86 };
export const STREAM = { x: 22.2, half: 1.25 };
export const streamX = (z) => STREAM.x + Math.sin(z * 0.16) * 0.9 * Math.min(1, Math.abs(z - 16) / 10) - (z < 6 ? (6 - z) * 0.12 : 0);
export function splat(houses) {
  const N = 1400, H = Math.round(N * RECT.d / RECT.w), k = N / RECT.w; return canvasTex(N, H, (c) => {
    const X = (x) => (x - RECT.x0) * k, Z = (z) => (z - RECT.z0) * k, r = rng('splat'); c.fillStyle = 'rgb(0,235,0)'; c.fillRect(0, 0, N, H); // r cobble, g grass, b shade; none = dirt
    const soft = (pts, w, f, bl = 10) => { c.filter = `blur(${bl}px)`; c.strokeStyle = f; c.lineWidth = w * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)))); c.stroke(); c.filter = 'none'; }, rect = (x0, z0, x1, z1, f, bl = 8) => { c.filter = `blur(${bl}px)`; c.fillStyle = f; c.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); c.filter = 'none'; }, spot = (x, z, R, f) => { const g = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), R * k); g.addColorStop(0, f); g.addColorStop(1, f.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(X(x - R), Z(z - R), 2 * R * k, 2 * R * k); };
    // dirt margins, then cobbles
    const D = 'rgb(20,0,0)', S = 'rgb(255,0,0)'; rect(-30, 12.6, 44, 20.1, D); rect(-18.5, -7, 0.5, 14, D); soft([[-9, -4], [-9, -22], [-4, -40]], 4.5, D); soft([[-14, 15], [-40, 17]], 7, D); soft([[-2, -9], [16, -9.5], [36, -7]], 3.6, D, 8); soft([[24, 13], [31, 0], [34, -12]], 3.6, D); rect(11.5, 8.5, 21, 15, D); rect(-1, 8.6, 13, 15, D);
    rect(-34, 14.0, 46, 18.3, S, 5); rect(-17.6, -5.4, -1.6, 14, S, 7); soft([[-9, -4], [-9, -22], [-4, -40]], 3.1, S, 6); soft([[-3, -9.2], [16, -9.6], [36, -7]], 1.6, 'rgb(150,30,0)', 8); rect(4.6, 13.2, 7.4, 14.6, S, 4); rect(-1.2, 0, 0, 9, 'rgb(120,120,0)', 6);
    // worn patches of dirt and grass inside the paving
    for (let i = 0; i < 190; i++) { const st = r() < 0.55, x = st ? -30 + r() * 72 : -18 + r() * 17, z = st ? 13.8 + r() * 4.8 : -6 + r() * 19, R = 0.35 + r() * 1.05, e = st ? Math.min(Math.abs(z - 14), Math.abs(z - 18.4)) : 1; spot(x, z, R, r() < 0.5 ? `rgba(0,0,0,${(0.5 + r() * 0.4) * (e < 0.9 ? 1.2 : 0.75)})` : `rgba(40,200,0,${0.3 + r() * 0.55})`); }
    for (let i = 0; i < 330; i++) { const x = -34 + r() * 78, z = r() < 0.5 ? 13.9 - r() * 0.5 : 18.5 + r() * 1.2; if (z < 14 && x > 4.2 && x < 7.8) continue; spot(x, z, 0.3 + r() * 0.8, `rgba(0,230,0,${0.4 + r() * 0.5})`); }
    for (let i = 0; i < 160; i++) spot(-40 + r() * 90, -45 + r() * 78, 1 + r() * 3, `rgba(10,${r() < 0.5 ? 120 : 255},0,.35)`);
    // stream banks
    for (let z = -50; z < 36; z += 0.4) { if (z > 13.4 && z < 19) continue; const x = streamX(z); spot(x, z, 2.7, 'rgba(0,60,0,.55)'); spot(x, z, 1.7, 'rgba(0,0,120,.5)'); }
    // contact shade around the buildings (blue channel, additive)
    c.globalCompositeOperation = 'lighter'; const shade = (x0, z0, x1, z1, a = 150) => { c.filter = 'blur(12px)'; c.strokeStyle = `rgb(0,0,${a})`; c.lineWidth = 1.0 * k; c.strokeRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); c.filter = 'none'; }; shade(-0.5, -4.2, 12.3, 9.3); shade(12, -0.3, 18.3, 9.3); shade(12.1, 9.4, 18.2, 14, 60); houses.forEach((h) => shade(h.x - h.w / 2, h.z - h.d / 2, h.x + h.w / 2, h.z + h.d / 2, 170));
  });
}
export function buildGround(parent, houses) {
  const G = new Geo(), xs = [], zs = []; const near = (v, a, b) => v > a && v < b; for (let x = RECT.x0; x < RECT.x0 + RECT.w;) { xs.push(x); x += near(x, 18.5, 26) ? 0.42 : near(x, -20, 34) ? 2.5 : 5; } xs.push(RECT.x0 + RECT.w); for (let z = RECT.z0; z < RECT.z0 + RECT.d;) { zs.push(z); z += near(z, 13, 19.5) ? 0.5 : near(z, -12, 26) ? 1.2 : 4; } zs.push(RECT.z0 + RECT.d);
  const Y = (x, z) => { const inSt = z > 13.75 && z < 18.75; let y = -0.02; if (!inSt) { const q = Math.abs(x - streamX(z)) / STREAM.half; if (q < 1.7) y -= 0.62 * Math.max(0, 1 - (q / 1.45) ** 4); } if (z > 19.2) y += Math.min(0.35, (z - 19.2) * 0.1); if (z < -14) y += Math.min(2.4, (-14 - z) * 0.07); if (x < -20) y += Math.min(1.5, (-20 - x) * 0.09); return y; };
  const nrm = (x, z) => { const e = 0.3, v = V(Y(x - e, z) - Y(x + e, z), 2 * e, Y(x, z - e) - Y(x, z + e)).normalize(); return [v.x, v.y, v.z]; };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1]; if (x0 >= 0.01 && x1 <= 17.9 && z0 >= 0.3 && z1 <= 8.9) continue; const p = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; G.quad(...p.map(([x, z]) => [x, Y(x, z), z]), p, [1, 1, 1], p.map(([x, z]) => nrm(x, z))); }
  const g = G.build(); g.deleteAttribute('aWind');
  const uniforms = { tSplat: { value: splat(houses) }, tCob: { value: T('cobble') }, tDirt: { value: T('dirt') }, tGrass: { value: T('grass') }, uR: { value: new THREE.Vector4(RECT.x0, RECT.z0, RECT.w, RECT.d) }, uTs: { value: new THREE.Vector3(TEX.cobble.size, TEX.dirt.size, TEX.grass.size) }, uGrassC: { value: new THREE.Color(1, 1, 1) } };
  const m = toon({ mode: 'paint', key: 'w:ground', rim: 0, snow: false });
  patch(m, 'ground', { uniforms, pars: 'uniform sampler2D tSplat, tCob, tDirt, tGrass; uniform vec4 uR; uniform vec3 uTs, uGrassC;', frag: /* glsl */`
  #ifdef SMOOTH
  { vec2 w = vWPos.xz, s = (w - uR.xy) / uR.zw; vec3 sp = texture2D(tSplat, vec2(s.x, 1. - s.y)).rgb; vec4 t2 = texture2D(tPaint, w * .11 + .3); float n = clamp(.5 + (t2.g - .5) * 1.5, 0., 1.), nb = smoothstep(.3, .7, t2.g);
    vec3 cob = texture2D(tCob, vec2(w.x, -w.y) / uTs.x).rgb, dir = texture2D(tDirt, vec2(w.x, -w.y) / uTs.y).rgb, gra = texture2D(tGrass, vec2(w.x, -w.y) / uTs.z).rgb;
    float hC = dot(cob, vec3(.33)), kc = smoothstep(.36, .62, sp.r + (hC - .28) * .9 + (n - .5) * .75), kg = smoothstep(.42, .56, sp.g + (n - .5) * .7 - hC * kc * .5);
    vec3 base = mix(dir * mix(vec3(.86,.84,.9), vec3(1.1,1.05,.96), nb), cob * mix(vec3(.84,.86,.96), vec3(1.14,1.05,.92), nb), kc);
    base = mix(base, gra * uGrassC * mix(vec3(.72,.82,.8), vec3(1.16,1.1,.85), nb), kg) * (1. - .55 * sp.b);
    float up = smoothstep(.6, .8, vWN.y), trod = smoothstep(2.6, .6, abs(w.y - 16.3) + (n - .5) * 2.2) * .5; if (uSnowfall > .01) { vec3 sc = mix(mix(vec3(.72,.8,.94), vec3(.94,.95,.96), nb), vec3(.62,.72,.93), smoothstep(.25,.7,sp.b) * .6); base = mix(base, mix(sc, vec3(.36,.47,.76), foot(w)), uSnowfall * up * smoothstep(.12, .3, 1.15 - trod - kc * .12 + (n - .5) * .5 - sp.b * .3)); }
    diffuseColor.rgb = base; }
  #else
  { vec2 w = vWPos.xz, s = (w - uR.xy) / uR.zw; vec3 sp = texture2D(tSplat, vec2(s.x, 1. - s.y)).rgb; vec4 t1 = texture2D(tPaint, w * .23), t2 = texture2D(tPaint, w * .045 + .3), t3 = texture2D(tPaint, w * .9); float n = clamp(.5 + (t1.g - .5) * 1.5, 0., 1.), nb = smoothstep(.3, .7, t2.g), fine = t3.r;
    vec2 wc = vec2(w.x, -w.y) / uTs.x; vec3 cob = texture2D(tCob, wc).rgb, cob2 = texture2D(tCob, mat2(.8, .6, -.6, .8) * wc * .94 + .37).rgb; cob = mix(cob, cob2, smoothstep(-.02, .02, (texture2D(tPaint, w * .06 + .15).g - .5) * 3. + dot(cob2 - cob, vec3(.12)))); // two layings interlock, so the 4 m repeat never shows
    float mo = smoothstep(.5, .6, t1.b * .45 + texture2D(tPaint, w * .1 + .6).g * .55); cob = mix(cob, vec3(.17, .25, .06) * (.7 + fine * .8), mo * smoothstep(.34, .16, dot(cob, vec3(.33))) * .85);
    vec3 dir = texture2D(tDirt, vec2(w.x, -w.y) / uTs.y).rgb, gra = texture2D(tGrass, vec2(w.x, -w.y) / uTs.z).rgb;
    float hC = dot(cob, vec3(.33)); float kc = smoothstep(.36, .62, sp.r + (hC - .28) * .9 + (n - .5) * .75);
    float gE = sp.g + (n - .5) * .7 + (fine - .5) * .25 - hC * kc * .5; float kg = smoothstep(.46, .54, gE);
    vec3 base = mix(dir * mix(vec3(.86,.84,.9), vec3(1.1,1.05,.96), nb), cob * mix(vec3(.84,.86,.96), vec3(1.14,1.05,.92), nb), kc);
    base *= 1. - .35 * smoothstep(.34, .46, gE) * (1. - kg); gra *= uGrassC * mix(vec3(.72,.82,.8), vec3(1.16,1.1,.85), nb) ; base = mix(base, gra, kg);
    base *= 1. - .55 * sp.b;
    float up = smoothstep(.6, .8, vWN.y);
    float trod = smoothstep(2.6, .6, abs(w.y - 16.3) + (n - .5) * 2.2) * .5; float sn = uSnowfall * up * smoothstep(.12, .3, 1.15 - trod - kc * .12 + (n - .5) * .5 - sp.b * .3); float h0 = texture2D(tPaint, w * .055).g, sl = clamp((h0 - texture2D(tPaint, w * .055 + uSunDir.xz * .022).g) * 8. + (n - .5) * .5, -1., 1.); vec3 sc = mix(vec3(.56,.69,.94), vec3(.98,.97,.96), smoothstep(-.5,.3,sl)); sc = mix(sc, vec3(.62,.72,.93), smoothstep(.25,.7,sp.b) * .6); sc = mix(sc, vec3(.36,.47,.76), foot(w)); base = mix(base, sc, sn);
    diffuseColor.rgb = base; }
  #endif` });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'world:ground'; mesh.matrixAutoUpdate = false; parent.add(mesh);
  return { mesh, uniforms, Y };
}
