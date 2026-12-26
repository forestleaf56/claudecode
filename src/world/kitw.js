// World building kit: hand-hewn timber, stones, batches merged per material, patched world materials (snow, wet, grime).
import * as THREE from 'three';
import { boxUV } from '../core/kit.js';
import { rng } from '../core/rng.js';
import { toon } from '../render/toon.js';
import { tex, TEX } from '../art/textures.js';
export { THREE, boxUV, rng };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R0 = rng('world-kit');

/* ---------- uniforms shared by every world material ---------- */
export const U = { uGlowK: { value: 0 }, uGlow: { value: Array.from({ length: 14 }, () => new THREE.Vector4(0, -99, 0, 1)) }, uGlowC: { value: new THREE.Color(1.0, 0.56, 0.22) }, uGreen: { value: 0 } };
export const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
/** Boot prints in snow: two walkers on the street, one from the street to the door. */
const FOOT = /* glsl */`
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
const WORLD_FRAG = /* glsl */`
{ vec4 q1 = texture2D(tPaint, vWPos.xz * .06 + vWPos.y * vec2(.05, .11)), q2 = texture2D(tPaint, vec2(vWPos.x + vWPos.z, vWPos.y * 1.3) * .21);
  diffuseColor.rgb *= mix(vec3(.86, .85, .93), vec3(1.12, 1.07, .97), smoothstep(.3, .7, q1.g * .6 + q2.g * .4)); }`;
/** Fake local lamp light on scenery (characters get real lights from the render rig). */
const GLOW_FRAG = /* glsl */`
if (uGlowK > .01) { float gl = 0.; for (int i = 0; i < 14; i++) { vec3 dv = uGlow[i].xyz - vWPos; float r = uGlow[i].w; float a = max(0., 1. - dot(dv, dv) / (r * r)); gl += a * a * (.45 + .55 * max(0., dot(normalize(dv), normalize(vWN)))); }
 if (vWPos.y < 3.5 && vWPos.z > -.4 && vWPos.z < 9.3) gl += (vWPos.x > -.1 && vWPos.x < 12.05) ? .55 : (vWPos.x > 12. && vWPos.x < 18.2) ? uGreen : 0.; // lamplit rooms: even amber fill
 gl = min(gl, 1.3); gl = mix(gl, floor(gl * 4. + .5) / 4., .3); totalEmissiveRadiance += diffuseColor.rgb * uGlowC * gl * uGlowK; }
#include <emissivemap_fragment>`;

/** Extends a toon() material with world features. frag: glsl after color_fragment, uniforms: extra uniforms. */
export function patch(m, id, { uniforms = {}, pars = '', frag = WORLD_FRAG, noFlip = false } = {}) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VPARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${VAPPLY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VPARS} uniform float uGlowK, uGreen; uniform vec3 uGlowC; uniform vec4 uGlow[14];\n${NOISE}\n${FOOT}\n${pars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${frag}`).replace('#include <emissivemap_fragment>', GLOW_FRAG)
      .replace('float sn = uSnowfall * outdoor', 'float sn = uSnowfall * outdoor * (wP.x > 12. && wP.x < 18.05 && wP.z > .0 && wP.z < 9. && wP.y < 3. ? 0. : 1.)') // no snow under glass
      .replace('alb = mix(alb, sc, sn * .95);', 'sc = mix(sc, vec3(.38, .49, .78), foot(wP.xz)); alb = mix(alb, sc, sn * .95);');
    if (noFlip) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  m.customProgramCacheKey = () => `${pk()}|w|${id}`;
  return m;
}
const has = (n) => (TEX[n] ? n : null);
export const T = (n, fallback = 'plaster') => tex(has(n) || fallback);

/* ---------- material registry ---------- */
export const MATS = {};
export function defMat(name, opts, { cast = true, receive = true, wind = false, order = 0, noFlip = false } = {}) {
  let m = opts.isMaterial ? opts : toon({ mode: 'paint', vertexColors: true, key: `w:${name}`, ...opts, ...(wind ? { windAttr: true, wind: 1 } : {}) });
  if (!opts.isMaterial) m = patch(m, noFlip ? 'nf' : 'std', { noFlip });
  MATS[name] = { mat: m, cast, receive, wind, order, cull: m.side === THREE.FrontSide }; if (cast) m.shadowSide = THREE.DoubleSide; return m;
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
/** Hand-hewn timber along X, centred. Chamfers carry a lighter "worn edge" vertex colour. */
export function beam(L, w, h, { seg = 2, c = Math.min(w, h) * 0.13, wob = 0.012, r = R0, bow = 0, edge = 1.28, end = 1.2, taper = 1, lite = false } = {}) {
  if (lite || Math.max(w, h) < 0.105) return stick(L, w, h, { seg: Math.min(seg, bow || L > 1.6 ? 2 : 1), wob, r, bow, taper });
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
  return swapWinding(G.build());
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
  if (uv) boxUV(g, { ox: r() * 5, oy: r() * 5 }); return g;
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
export class Batch {
  constructor() { this.m = new Map(); this.st = [new THREE.Matrix4()]; }
  at(x, y, z, ry, fn, { s = 1, rx = 0, rz = 0 } = {}) { this.st.push(this.st.at(-1).clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry || 0, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)))); fn(this); this.st.pop(); return this; }
  add(mat, g, color, o) {
    if (g instanceof Geo) g = g.build(); if (g.index) g = g.toNonIndexed(); if (!g.attributes.uv) boxUV(g); if (color !== undefined && color !== null || !g.attributes.color) col(g, color ?? 0xffffff, o);
    g.applyMatrix4(this.st.at(-1)); if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return g;
  }
  point(x, y, z) { return V(x, y, z).applyMatrix4(this.st.at(-1)); }
}
/** The camera yaw is fixed (~0.5 rad), so faces that no play or title view can ever see are dropped. Shadows are rendered double-sided to compensate. */
const VIEW = []; for (const a of [-0.12, 0.2, 0.5, 0.8, 1.12]) for (const e of [0.12, 0.45, 0.95]) VIEW.push([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]);
function cullAway(g) {
  const p = g.attributes.position.array, n = p.length / 9, keep = []; for (let i = 0; i < n; i++) { const o = i * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const v of VIEW) if (x * v[0] + y * v[1] + z * v[2] > 1e-9) { keep.push(i); break; } }
  if (keep.length === n) return g; const out = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], q = a.itemSize * 3, d = new Float32Array(keep.length * q); keep.forEach((i, j) => d.set(a.array.subarray(i * q, i * q + q), j * q)); out.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize)); } return out;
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
  part(name) { if (!this.built.has(name)) { const b = new Batch(); this.defs.get(name)(b); const o = new Map(); b.m.forEach((l, k) => { const g = concat(l.map((q) => (MATS[k]?.cull ? cullAway(q) : q)).filter((q) => q.attributes.position.count), true); if (g.attributes.position.count) o.set(k, g); }); this.built.set(name, o); } return this.built.get(name); }
  compose(names) {
    const by = new Map(); this.active = new Set(names);
    for (const n of names) { if (!this.defs.has(n)) continue; this.part(n).forEach((g, k) => { if (!by.has(k)) by.set(k, []); by.get(k).push([n, g]); }); }
    this.meshes.forEach((m, k) => { m.visible = by.has(k); if (!m.visible) this.sig.delete(k); });
    by.forEach((l, k) => {
      const sig = l.map(([n]) => `${n}${this.vers?.[n] || ''}`).join(); if (this.sig.get(k) === sig) return; this.sig.set(k, sig);
      const D = MATS[k]; if (!D) { console.warn('world: no material', k); return; } let m = this.meshes.get(k);
      const g = cat(l.map((q) => q[1]), D.wind);
      if (!m) { m = new THREE.Mesh(g, D.mat); m.name = `world:${k}`; m.castShadow = D.cast; m.receiveShadow = D.receive; m.renderOrder = D.order; m.matrixAutoUpdate = false; this.parent.add(m); this.meshes.set(k, m); } else { m.geometry.dispose(); m.geometry = g; }
      g.computeBoundingSphere();
    });
  }
}
function cat(list, wind) {
  let n = 0; list.forEach((g) => { n += g.attributes.position.count; }); const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'color', ...(wind ? ['aWind'] : [])]) { const f = list[0].attributes[k], a = new f.array.constructor(n * f.itemSize); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, f.itemSize, f.normalized)); }
  return out;
}
/** Turned profile with colour, [[r,y],..]. */
export function lathe(profile, seg = 12) { const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg).toNonIndexed(), R = Math.max(...profile.map((q) => q[0])), uv = g.attributes.uv, H = profile.at(-1)[1] - profile[0][1] || 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R * 6.28, uv.getY(i) * Math.abs(H)); return g; }
export const pipe = (pts, r = 0.02, seg = 10, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rad, false).toNonIndexed();
