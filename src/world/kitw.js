// World building kit: hand-hewn timber, stones, batches merged per material, patched world materials (snow, wet, grime).
import * as THREE from 'three';
import { boxUV } from '../core/kit.js';
import { rng } from '../core/rng.js';
import { toon, shared } from '../render/toon.js';
import { tex, TEX } from '../art/textures.js';
export { THREE, boxUV, rng };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R0 = rng('world-kit');

/* ---------- uniforms shared by every world material ---------- */
export const MAX_GLOW = 20, PER_PIXEL = 4;
const PW = 384, PH = 224, PC = 0.125, PX = -17, PZ = -6, plan = new Uint16Array(PW * PH * 2 * 4), tPlan = new THREE.DataTexture(plan, PW, PH * 2, THREE.RGBAFormat, THREE.HalfFloatType); tPlan.minFilter = tPlan.magFilter = THREE.LinearFilter;
export const U = { uGlowK: { value: 0 }, uGlow: { value: Array.from({ length: MAX_GLOW }, () => new THREE.Vector4(0, -99, 0, 1)) }, uGlowN: { value: PER_PIXEL }, tGlow: { value: tPlan }, uFire: { value: new THREE.Vector4(1.5, 0.5, 0.42, 0) }, uGlowC: { value: new THREE.Color(1.0, 0.56, 0.22) }, uGreen: { value: 0 } };
/** Draws the lamps into one plan of the set, so a pixel reads a texel instead of looping over every lamp.
 *  Pools: soft flattens the middle, dim weakens the whole pool.
 *  First half: r = distance to the nearest ground pool in pool radii, g / b = all round lamps on the floor / at wall height (low tier). Second half: the round lamps that reach this cell, nearest first, at most PER_PIXEL. */
let planned = '';
export function planGlow(pools, lamps) {
  const key = JSON.stringify([pools, lamps]); if (key === planned) return; planned = key; // crops and seasons rebuild the set without moving a lamp
  const N = PW * PH, D = new Float32Array(N).fill(2), F = new Float32Array(N), B = new Float32Array(N), ids = new Uint8Array(N * 4), near = new Float32Array(N * 4).fill(1e9), H = THREE.DataUtils.toHalfFloat; lamps = lamps.slice(0, MAX_GLOW);
  const over = (x, z, r, fn) => { for (let j = Math.max(0, Math.floor((z - r - PZ) / PC)); j < Math.min(PH, (z + r - PZ) / PC); j++) for (let i = Math.max(0, Math.floor((x - r - PX) / PC)); i < Math.min(PW, (x + r - PX) / PC); i++) fn(j * PW + i, Math.hypot(PX + (i + 0.5) * PC - x, PZ + (j + 0.5) * PC - z)); };
  for (const { p, r, soft = 0, dim = 0 } of pools) over(p[0], p[2], r * 1.3, (k, d) => { D[k] = Math.min(D[k], Math.max(soft, dim + (1 - dim) * d / r)); });
  lamps.forEach(({ p, r }, n) => { U.uGlow.value[n].set(...p, r); over(p[0], p[2], r, (k, d) => {
    const at = (y, f) => { const q = d * d + (p[1] - y) ** 2, a = Math.max(0, 1 - q / (r * r)); return a * a * f(Math.sqrt(q)); }; F[k] += at(0, (q) => 0.45 + 0.55 * p[1] / (q || 1)); B[k] += at(1.7, () => 0.8);
    if (d > r + PC * 0.71) return; let s = 0; while (s < PER_PIXEL && near[k * 4 + s] <= d) s++; if (s === PER_PIXEL) return; for (let e = PER_PIXEL - 1; e > s; e--) { near[k * 4 + e] = near[k * 4 + e - 1]; ids[k * 4 + e] = ids[k * 4 + e - 1]; } near[k * 4 + s] = d; ids[k * 4 + s] = n + 1; }); });
  const I = Array.from({ length: MAX_GLOW + 1 }, (_, n) => H(n)); for (let k = 0; k < N; k++) { plan[k * 4] = H(D[k]); plan[k * 4 + 1] = H(F[k]); plan[k * 4 + 2] = H(B[k]); for (let e = 0; e < 4; e++) plan[(N + k) * 4 + e] = I[ids[k * 4 + e]]; } tPlan.needsUpdate = true;
}
export const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/** Expanding rings where drops land: one drop per cell, moved and re-timed every cycle. */
float ringAt(vec2 p, float cell, float T) { vec2 q = p / cell, g = floor(q); float h = h21(g + 1.7), s = T * (.8 + .5 * h) + h * 9., k = floor(s), t = s - k; vec2 c = .5 + (vec2(h21(g + mod(k, 31.) * .37), h21(g + 3.1 + mod(k, 29.) * .71)) - .5) * .36; float d = length(q - g - c); return (smoothstep(.055, .0, abs(d - t * .3)) + .6 * smoothstep(.04, .0, abs(d - t * .17))) * (1. - t) * step(.3, h21(g + mod(k, 23.) * .13)); }`;
/** Boot prints in snow: two walkers on the street, one from the street to the door. */
const FOOT = /* glsl */`
#ifdef SMOOTH
#define GRAIN(q) .5
#else
#define GRAIN(q) texture2D(tPaint, q).b
#endif
float trail(float s, float u, float w) { float id = floor(s / .36), side = mod(id, 2.) * 2. - 1., c = w * sin(id * .21) + side * .115; vec2 d = vec2((fract(s / .36) - .5) * .36 / .125, (u - c) / .06); return 1. - smoothstep(.7, 1.1, dot(d, d)); }
float foot(vec2 p) { float f = max(trail(p.x, p.y - 15.4, .3), trail(p.x + 3.7, p.y - 17.1, .38)); if (p.y > 9.2 && p.y < 15.3) f = max(f, max(trail(p.y, p.x - 6.1, .22), trail(p.y + 1.3, p.x - 5.45, .16))); return f; }`;
const VPARS = 'varying vec3 vWN;';
const VAPPLY = /* glsl */`
{ vec3 nn = objectNormal;
#ifdef USE_INSTANCING
 nn = mat3(instanceMatrix) * nn;
#endif
 vWN = normalize(mat3(modelMatrix) * nn); }`;
// broad painted drift in hue and value, damp grime near the ground outdoors
export const WORLD_FRAG = /* glsl */`
{ vec4 q1 = texture2D(tPaint, vWPos.xz * .06 + vWPos.y * vec2(.05, .11));
  #ifdef SMOOTH
    vec4 q2 = q1;
  #else
    vec4 q2 = texture2D(tPaint, vec2(vWPos.x + vWPos.z, vWPos.y * 1.3) * .21);
  #endif
  diffuseColor.rgb *= mix(vec3(.86, .85, .93), vec3(1.12, 1.07, .97), smoothstep(.3, .7, q1.g * .6 + q2.g * .4)); }`;
/** Fake local lamp light on scenery (characters get real lights from the render rig). */
const GLOW_FRAG = /* glsl */`
if (uGlowK > .01) { float gl = 0., pool = 0.; vec2 pc = (vWPos.xz - PLAN0) / PLANC; if (min(pc.x, pc.y) > 0. && pc.x < PLANN.x && pc.y < PLANN.y) {
  vec4 pl = texture2D(tGlow, vec2(pc.x, clamp(pc.y, .5, PLANN.y - .5)) / (PLANN * vec2(1., 2.)));
  if (pl.r < 1.) { float d = pl.r; d += (GRAIN(vWPos.xz * .3) - .5) * .22 * d; pool = (1. - smoothstep(.22, 1., d)) * smoothstep(2.4, .5, vWPos.y) * (.35 + .65 * max(0., vWN.y)); }
  if (uGlowN == 0) gl = mix(pl.g, pl.b, smoothstep(.15, 1.3, vWPos.y)) * smoothstep(4.6, 2.6, vWPos.y); // low tier: lamps baked into the plan, none evaluated here
  else { vec4 id = texelFetch(tGlow, ivec2(pc) + ivec2(0, int(PLANN.y)), 0); for (int i = 0; i < uGlowN; i++) { if (id[i] < .5) break; vec4 L = uGlow[int(id[i] + .5) - 1]; vec3 dv = L.xyz - vWPos; float a = 1. - dot(dv, dv) / (L.w * L.w); if (a <= 0.) continue; a *= a * (.45 + .55 * max(0., dot(normalize(dv), normalize(vWN)))); gl += a; } } }
 if (vWPos.y < 3.5 && vWPos.z > -.4 && vWPos.z < 9.3) gl += (vWPos.x > -.1 && vWPos.x < 12.05) ? .17 : (vWPos.x > 12. && vWPos.x < 18.2) ? uGreen : 0.; // lamplit rooms: even amber fill
 gl = min(gl, 1.2); pool = mix(pool, floor(pool * 4. + GRAIN(vWPos.xz * .4)) * .25, .3); totalEmissiveRadiance += (min(diffuseColor.rgb, vec3(.62)) + vec3(.13, .12, .08)) * vec3(1., .56, .14) * pool * 2.1 * uGlowK; // street lamp: a flat round pool centred on the post, the same on dark cobble and pale dirt
 gl = mix(gl, floor(gl * 4. + .5) / 4., .3); totalEmissiveRadiance += diffuseColor.rgb * uGlowC * gl * uGlowK; }
if (uFire.w > .01 && vWPos.z > -.62 && vWPos.x > -.05) { // the hearth throws a flickering pool on brick and boards
 vec3 dv = uFire.xyz - vWPos; float a = max(0., 1. - dot(dv, dv) / 4.6); a *= a * (.3 + .7 * max(0., dot(normalize(dv), normalize(vWN)))); a = mix(a, floor(a * 6. + GRAIN(vWPos.xz * .5)) / 6., .35);
 totalEmissiveRadiance += (min(diffuseColor.rgb, vec3(.5)) * .9 + .05) * mix(vec3(1., .26, .05), vec3(1., .5, .16), a) * a * uFire.w; }
#include <emissivemap_fragment>`;

/** Edits to the shared surface shader for scenery: overcast windows throw no sun patch, puddles are shallow pools with rings instead of long pale streaks, lamps never burn a surface to white. */
const WEATHER = [
  ['vec2 rf = roofFilter(wP);', 'vec2 rf = roofFilter(wP); rf.y *= 1. - min(1., uWet * 1.4);'],
  ['vec3 albS = mix(', 'lampL *= vec3(1., .93, .8) / (1. + .55 * max(lampL.r, max(lampL.g, lampL.b))); vec3 albS = mix('],
  ['float pn = texture2D(tPaint, wP.xz * .083).g', 'float pn = .125 + texture2D(tPaint, wP.xz * .083).g * .45 + texture2D(tPaint, wP.xz * .27 + .4).g * .37'],
  ['streak = texture2D(tPaint, vec2(wP.x * .5 - wP.z * .27, (wP.z + wP.x * .5) * .06) + uTime * .004).g', 'streak = texture2D(tPaint, wP.xz * .19 + uTime * .004).g'],
  ['vec3 refl = alb * .1 + uSkyCol * (.12 + .5 * smoothstep(.4, .75, streak));', 'alb = mix(alb, alb * vec3(.62, .68, .8), wetUp * smoothstep(.5, .6, pn)); vec3 refl = alb * .2 + uSkyCol * vec3(.8, .95, 1.1) * (.2 + .34 * smoothstep(.44, .58, streak));'],
  ['+ glint * lampL * wetUp * (.5 + puddle);', '+ glint * lampL * wetUp * (.5 + puddle); if (wN.y > .9 && uWet > .5) col += uSkyCol * (ringAt(wP.xz, .5, uTime) + ringAt(wP.zx + 7.3, .74, uTime * .8)) * wetUp * (.05 + .6 * puddle);'],
];
/** Extends a toon() material with world features. frag: glsl after color_fragment, uniforms: extra uniforms. */
export function patch(m, id, { uniforms = {}, pars = '', frag = WORLD_FRAG, noFlip = false, swaps = [] } = {}) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VPARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${VAPPLY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VPARS} uniform float uGlowK, uGreen; uniform vec3 uGlowC; uniform vec4 uGlow[${MAX_GLOW}], uFire; uniform int uGlowN; uniform highp sampler2D tGlow;\nconst vec2 PLAN0 = vec2(${PX}., ${PZ}.), PLANN = vec2(${PW}., ${PH}.); const float PLANC = ${PC};\n${NOISE}\n${FOOT}\n${pars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${frag}`).replace('#include <emissivemap_fragment>', GLOW_FRAG)
      .replace('float sn = uSnowfall * outdoor', 'float sn = uSnowfall * outdoor * (wP.x > 12. && wP.x < 18.05 && wP.z > .0 && wP.z < 9. && wP.y < 3. ? 0. : 1.)') // no snow under glass
      .replace('alb = mix(alb, sc, sn * .95);', 'sc = mix(sc, vec3(.38, .49, .78), foot(wP.xz)); alb = mix(alb, sc, sn * .95);');
    for (const [a, b] of [...WEATHER, ...swaps]) { if (!s.fragmentShader.includes(a)) console.warn('world: shader text moved:', a.slice(0, 50)); s.fragmentShader = s.fragmentShader.replace(a, () => b); }
    if (noFlip) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  m.customProgramCacheKey = () => `${pk()}|w|${id}`;
  return m;
}
const has = (n) => (TEX[n] ? n : null);
export const T = (n, fallback = 'plaster') => tex(has(n) || fallback);

/* ---------- material registry ---------- */
export const MATS = {};
/** Big surfaces are drawn after what stands in front of them, so hidden pixels are never shaded. */
const LATE = { ground: 6, floor: 6, tile: 6, plank: 6, grass: 6, wall: 4, roof: 4, stone: 4, plaster: 4, brick: 4 };
export function defMat(name, opts, { cast = true, receive = true, wind = false, order = 0, noFlip = false, frag, swaps, uniforms, pars, id } = {}) {
  let m = opts.isMaterial ? opts : toon({ mode: 'paint', vertexColors: true, key: `w:${name}`, ...opts, ...(wind ? { windAttr: true, wind: 1 } : {}) });
  if (!opts.isMaterial) m = patch(m, id || (noFlip ? 'nf' : 'std'), { noFlip, frag, swaps, uniforms, pars });
  MATS[name] = { mat: m, cast, receive, wind, order, cull: m.side === THREE.FrontSide, solid: cast && !wind && !order && name !== 'shade' }; // solid: casts through the merged 'shade' mesh
  if (cast) m.shadowSide = THREE.DoubleSide; return m;
}

/* ---------- raw geometry accumulator ---------- */
export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; }
  tri(a, b, c, ua, ub, uc, col, nrm, w) {
    const { p, n, u } = this; let nx, ny, nz;
    if (nrm && nrm.length === 3 && !Array.isArray(nrm[0])) [nx, ny, nz] = nrm;
    else if (!nrm) { const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2]; nx = y1 * z2 - z1 * y2; ny = z1 * x2 - x1 * z2; nz = x1 * y2 - y1 * x2; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
    p.push(...a, ...b, ...c); if (nx === undefined) n.push(...nrm[0], ...nrm[1], ...nrm[2]); else n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    const k = Array.isArray(col?.[0]) ? col : [col, col, col]; this.c.push(...k[0], ...k[1], ...k[2]); if (w) this.w.push(w[0], w[1], w[2]); else this.w.push(0, 0, 0);
  }
  quad(a, b, c, d, uv, col, nrm, w) {
    const cc = Array.isArray(col?.[0]) ? col : [col, col, col, col], nn = nrm && Array.isArray(nrm[0]) ? nrm : null;
    this.tri(a, b, c, uv[0], uv[1], uv[2], [cc[0], cc[1], cc[2]], nn ? [nn[0], nn[1], nn[2]] : nrm, w && [w[0], w[1], w[2]]);
    this.tri(a, c, d, uv[0], uv[2], uv[3], [cc[0], cc[2], cc[3]], nn ? [nn[0], nn[2], nn[3]] : nrm, w && [w[0], w[2], w[3]]);
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.BufferAttribute(new Float32Array(a), s);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aWind', f(this.w, 1)); return g;
  }
}
const W1 = [1, 1, 1];
/** Gives a detailed piece a plain stand-in for the shadow map (closed, wound outward). It follows every transform of the piece. */
function standIn(g, sh) { g.userData.sh = sh; g.applyMatrix4 = function (M) { const e = M.elements, p = this.userData.sh; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; p[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } return THREE.BufferGeometry.prototype.applyMatrix4.call(this, M); }; return g; }
function tube4(S) { // S: rings along +x of four corners: top front, top back, bottom back, bottom front
  const n = S.length - 1, o = new Float32Array((n * 8 + 4) * 9); let k = 0; const t = (a, b, c) => { for (const p of [a, b, c]) { o[k++] = p[0]; o[k++] = p[1]; o[k++] = p[2]; } };
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; t(S[i][j], S[i + 1][j], S[i + 1][m]); t(S[i][j], S[i + 1][m], S[i][m]); }
  const A = S[0], E = S[n]; t(A[0], A[1], A[2]); t(A[0], A[2], A[3]); t(E[0], E[2], E[1]); t(E[0], E[3], E[2]); return o;
}
const CUBE = new THREE.BoxGeometry(1, 1, 1).toNonIndexed().attributes.position.array;
/** Hand-hewn timber along X, centred. Chamfers carry a lighter "worn edge" vertex colour. */
export function beam(L, w, h, { seg = 2, c = Math.min(w, h) * 0.13, wob = 0.012, r = R0, bow = 0, edge = 1.28, end = 1.2, taper = 1, lite = false } = {}) {
  if (lite || Math.max(w, h) < 0.105) return stick(L, w, h, { seg: Math.min(seg, bow || L > 1.6 ? 2 : 1), wob, r, bow, taper });
  if (Math.min(w, h) <= 0.055 && c <= 0.03) { const s = Math.min(seg, bow || L > 1.6 ? 2 : 1); for (let i = 18 * (seg + 3) - 2 * (s + 1); i > 0; i--) r(); return stick(L, w, h, { seg: s, wob, r, bow, taper }); } // thin planks: the chamfer is under a pixel (random draws kept in step)
  const G = new Geo(), ou = r() * 7, ov = r() * 7; c = Math.min(c, w * 0.4, h * 0.4, L * 0.3);
  const sec = (k, t, sh) => { const W = w * k / 2 - sh, H = h * k / 2 - sh, dy = (r() - 0.5) * wob + Math.sin(t * Math.PI) * bow, dz = (r() - 0.5) * wob, j = () => (r() - 0.5) * wob * 0.6; return [[H, W - c], [H, -W + c], [H - c, -W], [-H + c, -W], [-H, -W + c], [-H, W - c], [-H + c, W], [H - c, W]].map(([y, z]) => [y + dy + j(), z + dz + j()]); };
  const xs = [0]; for (let i = 0; i <= seg; i++) xs.push(c + (L - 2 * c) * i / seg); xs.push(L);
  const S = xs.map((x, i) => { const t = x / L, k = 1 + (taper - 1) * t; return sec(k, t, i === 0 || i === xs.length - 1 ? c * 0.8 : 0).map(([y, z]) => [x - L / 2, y, z]); });
  // keep the end sections aligned to their neighbours
  [[0, 1], [S.length - 1, S.length - 2]].forEach(([e, q]) => S[e].forEach((pt, j) => { const n = S[q][j], cy = S[q].reduce((a, v) => a + v[1], 0) / 8, cz = S[q].reduce((a, v) => a + v[2], 0) / 8, m = 1 - c * 1.6 / Math.max(w, h); pt[1] = cy + (n[1] - cy) * m; pt[2] = cz + (n[2] - cz) * m; }));
  const per = [0]; for (let j = 0; j < 8; j++) { const a = S[1][j], b = S[1][(j + 1) % 8]; per.push(per[j] + Math.hypot(a[1] - b[1], a[2] - b[2])); }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < 8; j++) {
    const a = S[i][j], b = S[i + 1][j], q = S[i + 1][(j + 1) % 8], d = S[i][(j + 1) % 8], k = j % 2 || i === 0 || i === S.length - 2 ? edge : 1, col = [k, k * 0.99, k * 0.95];
    G.quad(a, b, q, d, [[a[0] + ou, per[j] + ov], [b[0] + ou, per[j] + ov], [q[0] + ou, per[j + 1] + ov], [d[0] + ou, per[j + 1] + ov]], col);
  }
  const ec = [end, end * 0.93, end * 0.8];
  for (let j = 1; j < 7; j++) { const uv = (q) => [q[1] + ou, q[2] + ov], A = S[0], B = S.at(-1); G.tri(A[0], A[j + 1], A[j], uv(A[0]), uv(A[j + 1]), uv(A[j]), ec); G.tri(B[0], B[j], B[j + 1], uv(B[0]), uv(B[j]), uv(B[j + 1]), ec); }
  const ring = (i, x) => { const s = S[i], m = (a, b, k) => (s[a][k] + s[b][k]) / 2, t = m(0, 1, 1), u = m(4, 5, 1), f = m(6, 7, 2), k = m(2, 3, 2); return [[x, t, f], [x, t, k], [x, u, k], [x, u, f]]; }, last = S.length - 2, rings = [ring(1, -L / 2)]; if (bow || wob > 0.02) for (let i = 2; i < last; i++) rings.push(ring(i, S[i][0][0])); rings.push(ring(last, L / 2));
  return standIn(swapWinding(G.build()), tube4(rings));
}
/** Thin laths, muntins, pickets: four sides are enough, the chamfer would be under a pixel. */
function stick(L, w, h, { seg, wob, r, bow, taper }) {
  const G = new Geo(), ou = r() * 7, ov = r() * 7, S = []; for (let i = 0; i <= seg; i++) { const t = i / seg, k = 1 + (taper - 1) * t, dy = (r() - 0.5) * wob + Math.sin(t * Math.PI) * bow, dz = (r() - 0.5) * wob, x = (t - 0.5) * L; S.push([[h, w], [h, -w], [-h, -w], [-h, w]].map(([y, z]) => [x, y * k / 2 + dy, z * k / 2 + dz])); }
  const per = [0, w, w + h, w * 2 + h, (w + h) * 2]; for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) { const n = (j + 1) % 4, a = S[i][j], b = S[i + 1][j], q = S[i + 1][n], d = S[i][n], k = j === 0 ? 1.16 : 1; G.quad(a, b, q, d, [[a[0] + ou, per[j] + ov], [b[0] + ou, per[j] + ov], [q[0] + ou, per[j + 1] + ov], [d[0] + ou, per[j + 1] + ov]], [k, k, k * 0.97]); }
  const uv = (q) => [q[1] + ou, q[2] + ov], A = S[0], B = S.at(-1), e = [1.12, 1.05, 0.92]; G.quad(A[0], A[3], A[2], A[1], [A[0], A[3], A[2], A[1]].map(uv), e); G.quad(B[0], B[1], B[2], B[3], B.map(uv), e);
  const g = G.build(), p = g.attributes.position, m = g.attributes.normal; if (m.getY(0) < 0) { for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], q = a.itemSize; for (let i = 0; i < p.count; i += 3) for (let z = 0; z < q; z++) { const t = a.array[(i + 1) * q + z]; a.array[(i + 1) * q + z] = a.array[(i + 2) * q + z]; a.array[(i + 2) * q + z] = t; } } for (let i = 0; i < m.array.length; i++) m.array[i] *= -1; } return g;
}
// make sure faces look outward from the axis (cheap robust check on the first triangle)
function swapWinding(g) {
  const p = g.attributes.position, n = g.attributes.normal, s = p.getY(48) * n.getY(48) + p.getZ(48) * n.getZ(48);
  if (s < 0) { for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], q = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let e = 0; e < q; e++) { const t = a.array[(i + 1) * q + e]; a.array[(i + 1) * q + e] = a.array[(i + 2) * q + e]; a.array[(i + 2) * q + e] = t; } } for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
  return g;
}
const X = new THREE.Vector3(1, 0, 0);
export function beamTo(a, b, w, h, o) {
  const A = Array.isArray(a) ? V(...a) : a, B = Array.isArray(b) ? V(...b) : b, d = B.clone().sub(A), L = d.length(), g = beam(L, w, h, { seg: Math.max(1, Math.min(6, Math.round(L / 0.9))), ...o }); d.normalize();
  const q = new THREE.Quaternion(); if (Math.abs(d.y) > 0.999) q.setFromUnitVectors(X, d); else { const z = V(0, 1, 0).cross(d).normalize().negate(), y = z.clone().cross(d); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, z)); }
  g.applyQuaternion(q); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g;
}
/** Chamfered wonky block, base-centred. */
export const cbox = (w, h, d, o = {}) => { const g = beam(w, d, h, { seg: 1, wob: 0.008, c: 0.02, ...o }); g.translate(0, h / 2, 0); return g; };
/** Rounded field stone. */
export function rock(w, h, d, { r = R0, round = 0.45, n = 2, wob = 0.12, uv = true } = {}) {
  if (Math.max(w, h, d) < 0.16) n = 1;
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), p = g.attributes.position, s = r() * 100, v = V(0, 0, 0), nn = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const l = v.length() || 1, f = 0.5 / Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) ; const sph = v.clone().multiplyScalar(0.62 / l); v.lerp(sph, round * (f ? 1 : 1));
    const k = 1 + wob * Math.sin(v.x * 9 + s) * Math.cos(v.z * 8 + s * 1.7) + wob * 0.7 * Math.sin(v.y * 11 + s * 2.3); v.multiplyScalar(k); p.setXYZ(i, v.x * w, v.y * h, v.z * d);
    const q = V(v.x / w, v.y / h, v.z / d).normalize(); nn.push(q.x, q.y, q.z);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nn), 3)); g.computeBoundingBox();
  if (uv) boxUV(g, { ox: r() * 5, oy: r() * 5 }); if (n < 2) return g;
  const e = new Float32Array(108), f = 1 - round + round * 0.62 / 0.866; for (let i = 0; i < 108; i += 3) { const x = CUBE[i] * f, y = CUBE[i + 1] * f, z = CUBE[i + 2] * f, k = 1 + wob * Math.sin(x * 9 + s) * Math.cos(z * 8 + s * 1.7) + wob * 0.7 * Math.sin(y * 11 + s * 2.3); e[i] = x * k * w; e[i + 1] = y * k * h; e[i + 2] = z * k * d; } return standIn(g, e); // the same stone from its eight corners
}
/** Multiplies/creates vertex colour, with optional bottom AO. */
export function col(g, color = 0xffffff, { ao = 0, y0, y1, top = 0 } = {}) {
  const c = color.isColor ? color : new THREE.Color(color), p = g.attributes.position, n = p.count; let a = g.attributes.color;
  if (!a) { a = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3); g.setAttribute('color', a); }
  let lo = y0, hi = y1; if ((ao || top) && (lo === undefined || hi === undefined)) { g.computeBoundingBox(); lo ??= g.boundingBox.min.y; hi ??= g.boundingBox.max.y; }
  for (let i = 0; i < n; i++) { let k = 1; if (ao || top) { const t = Math.min(1, Math.max(0, (p.getY(i) - lo) / (hi - lo || 1))); k = 1 - ao * (1 - t) ** 2 + top * t; } a.setXYZ(i, a.getX(i) * c.r * k, a.getY(i) * c.g * k, a.getZ(i) * c.b * k); }
  return g;
}
/** vary(hex, amt, r): slight hue/value shift for hand-painted variation. */
export function vary(hex, amt = 0.08, r = R0) { const c = new THREE.Color(hex), k = 1 + (r() - 0.5) * 2 * amt; return c.multiplyScalar(k).offsetHSL((r() - 0.5) * 0.02, 0, 0); }
export const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)));

/* ---------- batches ---------- */
/** Pieces too small to leave a readable shadow go into the '~' twin of their material, which skips the shadow pass. */
const tiny = (g, lim) => { g.computeBoundingBox(); const b = g.boundingBox, s = b.max.distanceTo(b.min); return s < lim; };
const matOf = (k) => MATS[k.endsWith('~') ? k.slice(0, -1) : k];
export class Batch {
  constructor() { this.m = new Map(); this.st = [new THREE.Matrix4()]; }
  at(x, y, z, ry, fn, { s = 1, rx = 0, rz = 0 } = {}) { this.st.push(this.st.at(-1).clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry || 0, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)))); fn(this); this.st.pop(); return this; }
  add(mat, g, color, o) {
    if (g instanceof Geo) g = g.build(); if (g.index) g = g.toNonIndexed(); if (!g.attributes.uv) boxUV(g); if (color !== undefined && color !== null || !g.attributes.color) col(g, color ?? 0xffffff, o);
    if (MATS[mat] && (o?.cast === false || (o?.cast === undefined && tiny(g, mat === 'vc' || mat === 'vcp' ? 0.42 : 0.3)))) mat += '~'; g.applyMatrix4(this.st.at(-1)); if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return g;
  }
  point(x, y, z) { return V(x, y, z).applyMatrix4(this.st.at(-1)); }
}
/** The camera yaw is fixed (~0.5 rad), so faces that no play or title view can ever see are dropped. Shadows are rendered double-sided to compensate. */
const VIEW = []; for (const a of [-0.12, 0.2, 0.5, 0.8, 1.12]) for (const e of [0.12, 0.45, 0.95]) VIEW.push([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]);
function cullAway(g) {
  const p = g.attributes.position.array, n = p.length / 9, keep = []; for (let i = 0; i < n; i++) { const o = i * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const v of VIEW) if (x * v[0] + y * v[1] + z * v[2] > 1e-9) { keep.push(i); break; } }
  if (keep.length === n) return g; const out = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], q = a.itemSize * 3, d = new Float32Array(keep.length * q); keep.forEach((i, j) => d.set(a.array.subarray(i * q, i * q + q), j * q)); out.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize)); } return out;
}
/** Shadow casters of a piece: its stand-in without the faces every sun position lights (the far side draws the same outline and never stains the lit one), else the piece itself. */
const SUNS = []; for (const a of [-1.3, -1.05, -0.84]) for (const e of [0.42, 0.65, 0.92]) SUNS.push([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]);
function casters(g, seen) {
  const p = g.userData.sh; if (!p) return seen.attributes.position.array; const o = [];
  for (let i = 0; i < p.length; i += 9) { const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const v of SUNS) if (x * v[0] + y * v[1] + z * v[2] < -1e-9) { for (let k = 0; k < 9; k++) o.push(p[i + k]); break; } }
  return o;
}
function concat(list, wind) {
  let n = 0; list.forEach((g) => { n += g.attributes.position.count; }); const out = new THREE.BufferGeometry();
  const mk = (k, s) => { const a = new Float32Array(n * s); let o = 0; for (const g of list) { const at = g.attributes[k]; if (at) a.set(at.array, o); o += g.attributes.position.count * s; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); };
  mk('position', 3); mk('uv', 2); if (wind) mk('aWind', 1);
  const c8 = (k, norm, T, scale) => { const a = new T(n * 4); let o = 0; for (const g of list) { const s = g.attributes[k].array; for (let i = 0; i < s.length; i += 3) { a[o] = Math.max(-scale, Math.min(scale, s[i] * scale * norm)); a[o + 1] = Math.max(-scale, Math.min(scale, s[i + 1] * scale * norm)); a[o + 2] = Math.max(-scale, Math.min(scale, s[i + 2] * scale * norm)); a[o + 3] = scale; o += 4; } } return a; };
  out.setAttribute('normal', new THREE.BufferAttribute(c8('normal', 1, Int8Array, 127), 4, true)); mk('color', 3); return out;
}
/** Named parts -> merged into one mesh per material. compose() re-merges when the active set changes. */
export class Parts {
  constructor(parent) { this.parent = parent; this.defs = new Map(); this.built = new Map(); this.meshes = new Map(); this.sig = new Map(); this.active = new Set(); }
  def(name, fn) { this.defs.set(name, fn); return this; }
  invalidate(name) { this.built.delete(name); this.ver = (this.ver || 0) + 1; this.vers ??= {}; this.vers[name] = this.ver; }
  part(name) { if (!this.built.has(name)) { const b = new Batch(); this.defs.get(name)(b); const o = new Map(), sh = []; b.m.forEach((l, k) => { const D = matOf(k), solid = D && !k.endsWith('~') && D.solid, g = concat(l.map((q) => { const s = D?.cull ? cullAway(q) : q; if (solid) sh.push(casters(q, s)); return s; }).filter((q) => q.attributes.position.count), true); if (g.attributes.position.count) o.set(k, D?.order ? g : slice(g)); });
    let n = 0; for (const a of sh) n += a.length; if (n) { const P = new Float32Array(n), g = new THREE.BufferGeometry(); n = 0; for (const a of sh) { P.set(a, n); n += a.length; } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.set('shade', slice(g)); } this.built.set(name, o); } return this.built.get(name); }
  compose(names) {
    const by = new Map(); this.active = new Set(names);
    for (const n of names) { if (!this.defs.has(n)) continue; this.part(n).forEach((g, k) => { if (!by.has(k)) by.set(k, []); by.get(k).push([n, g]); }); }
    this.meshes.forEach((m, k) => { m.visible = by.has(k); if (!m.visible) this.sig.delete(k); });
    by.forEach((l, k) => {
      const sig = l.map(([n]) => `${n}${this.vers?.[n] || ''}`).join(); if (this.sig.get(k) === sig) return; this.sig.set(k, sig);
      const D = matOf(k); if (!D) { console.warn('world: no material', k); return; } let m = this.meshes.get(k);
      const g = cat(l.map((q) => q[1]), D.wind);
      if (!m) { m = new THREE.Mesh(g, D.mat); m.name = `world:${k}`; m.userData.shade = k === 'shade'; m.castShadow = D.cast && !D.solid && !k.endsWith('~'); if (!D.order) { m.onBeforeRender = (r, sc, cam) => cellsFor(m, 0, cam); m.onBeforeShadow = (r, ob, cam, sh) => cellsFor(m, 1, sh, cam); } m.receiveShadow = D.receive; m.renderOrder = D.order || (D.mat.transparent || k === 'leaf' || k === 'shade' ? 0 : LATE[k.replace('~', '')] ?? 2); m.matrixAutoUpdate = false; this.parent.add(m); this.meshes.set(k, m); } else { m.geometry.dispose(); m.geometry = g; }
      g.computeBoundingSphere();
    });
  }
}
/* The set is much larger than any one view. Triangles are stored by ground cell, and each mesh draws through an index that lists only the cells its camera
   (screen or shadow) can see. The cell test runs once per camera move, the index is rewritten only when a mesh gains or loses a cell. */
const CELL = 2.5, NX = 32, NZ = 24, NC = NX * NZ, clampi = (v, n) => (v < 0 ? 0 : v >= n ? n - 1 : v | 0), cellAt = (x, z) => clampi((z + 32) / CELL, NZ) * NX + clampi((x + 40) / CELL, NX);
const cellBox = new Float32Array(NC * 6); for (let i = 0; i < NC * 6; i++) cellBox[i] = i % 6 < 3 ? 1e9 : -1e9;
function slice(g) { // a part only learns the cell of each triangle; the one copy into cell order happens in cat()
  const p = g.attributes.position.array, n = p.length / 9, ids = new Uint16Array(n), cnt = new Int32Array(NC);
  for (let i = 0, o = 0; i < n; i++, o += 9) {
    const q = ids[i] = cellAt((p[o] + p[o + 3] + p[o + 6]) / 3, (p[o + 2] + p[o + 5] + p[o + 8]) / 3), b = q * 6; cnt[q]++;
    for (let k = 0; k < 3; k++) { const u = p[o + k], v = p[o + k + 3], w = p[o + k + 6], lo = u < v ? (u < w ? u : w) : v < w ? v : w, hi = u > v ? (u > w ? u : w) : v > w ? v : w; if (lo < cellBox[b + k]) cellBox[b + k] = lo; if (hi > cellBox[b + k + 3]) cellBox[b + k + 3] = hi; }
  }
  g.userData.ids = ids; g.userData.cnt = cnt; return g;
}
const FR = new THREE.Frustum(), FE = new THREE.Frustum(), EM = new THREE.Matrix4(), PM = new THREE.Matrix4(), BX = new THREE.Box3(), view = () => ({ m: new THREE.Matrix4().makeScale(0, 0, 0), eye: new THREE.Matrix4(), on: new Uint8Array(NC), ver: 0 }), VIEWS = [view(), view()];
export const cullStats = { views: VIEWS, writes: 0 };
/** eye: for the shadow map, the screen camera. A caster counts only if its box, swept down along the sunlight, can touch the picture. */
function see(v, cam, eye) {
  PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (eye) EM.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); if (PM.equals(v.m) && (!eye || EM.equals(v.eye))) return; v.m.copy(PM); if (eye) { v.eye.copy(EM); FE.setFromProjectionMatrix(EM, eye.coordinateSystem, eye.reversedDepth); } const sd = shared.uSunDir.value; FR.setFromProjectionMatrix(PM, cam.coordinateSystem, cam.reversedDepth); let diff = false;
  for (let q = 0, b = 0; q < NC; q++, b += 6) { let on = 0; if (cellBox[b] < 1e8) { BX.min.set(cellBox[b] - 0.5, cellBox[b + 1] - 0.3, cellBox[b + 2] - 0.5); BX.max.set(cellBox[b + 3] + 0.5, cellBox[b + 4] + 0.3, cellBox[b + 5] + 0.5); on = FR.intersectsBox(BX) ? 1 : 0;
      if (on && eye) { const k = Math.min(30, (BX.max.y + 0.8) / Math.max(sd.y, 0.2)), x = sd.x * k, z = sd.z * k; BX.min.y = -0.8; if (x > 0) BX.min.x -= x; else BX.max.x -= x; if (z > 0) BX.min.z -= z; else BX.max.z -= z; on = FE.intersectsBox(BX) ? 1 : 0; } } if (v.on[q] !== on) { v.on[q] = on; diff = true; } }
  if (diff) v.ver++;
}
function cellsFor(m, which, cam, eye) {
  const g = m.geometry; if (which === 0 && m.userData.shade) { g.setDrawRange(0, -1); return; } // shadow map only
  const d = g.userData, v = VIEWS[which]; if (!d.off) return; see(v, cam, eye); const T3 = d.off[NC] * 3; let l = (d.lists ??= [null, null])[which];
  if (!g.index) g.setIndex(new THREE.BufferAttribute(new Uint32Array(T3 * 2), 1).setUsage(THREE.DynamicDrawUsage)); // first half: screen, second half: shadow map
  if (!l) l = d.lists[which] = { at: which * T3, n: 0, ver: -1, on: new Uint8Array(NC).fill(2) };
  if (l.ver !== v.ver) { l.ver = v.ver; let same = true; for (let q = 0; q < NC; q++) if (d.off[q + 1] > d.off[q] && l.on[q] !== v.on[q]) { same = false; l.on[q] = v.on[q]; }
    if (!same) { const a = g.index.array; let n = l.at; for (let q = 0; q < NC; q++) if (v.on[q]) for (let i = d.off[q] * 3, e = d.off[q + 1] * 3; i < e; i++) a[n++] = i; l.n = n - l.at; if (l.n) { g.index.addUpdateRange(l.at, l.n); g.index.needsUpdate = true; } cullStats.writes++; } }
  if (l.n) g.setDrawRange(l.at, l.n); else g.setDrawRange(0, -1);
}
function cat(list, wind) {
  let n = 0; list.forEach((g) => { n += g.attributes.position.count; }); const out = new THREE.BufferGeometry();
  if (list.every((g) => g.userData.ids)) {
    const off = new Int32Array(NC + 1), to = new Int32Array(n / 3); for (const g of list) { const c = g.userData.cnt; for (let q = 0; q < NC; q++) off[q + 1] += c[q]; } for (let q = 0; q < NC; q++) off[q + 1] += off[q];
    const at = off.slice(); let t = 0; for (const g of list) { const id = g.userData.ids; for (let i = 0; i < id.length; i++) to[t++] = at[id[i]]++; }
    for (const k of ['position', 'normal', 'uv', 'color', ...(wind ? ['aWind'] : [])]) { const f = list[0].attributes[k]; if (!f) continue; const w = f.itemSize * 3, a = new f.array.constructor(n * f.itemSize); t = 0; for (const g of list) { const src = g.attributes[k].array; for (let i = 0; i < src.length; t++) { let d = to[t] * w; for (const e = i + w; i < e;) a[d++] = src[i++]; } } out.setAttribute(k, new THREE.BufferAttribute(a, f.itemSize, f.normalized)); }
    out.userData = { off }; return out;
  }
  for (const k of ['position', 'normal', 'uv', 'color', ...(wind ? ['aWind'] : [])]) { const f = list[0].attributes[k], a = new f.array.constructor(n * f.itemSize); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, f.itemSize, f.normalized)); }
  return out;
}
/** Turned profile with colour, [[r,y],..]. */
export function lathe(profile, seg = 12) { const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg).toNonIndexed(), R = Math.max(...profile.map((q) => q[0])), uv = g.attributes.uv, H = profile.at(-1)[1] - profile[0][1] || 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R * 6.28, uv.getY(i) * Math.abs(H)); return g; }
export const pipe = (pts, r = 0.02, seg = 10, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rad, false).toNonIndexed();
