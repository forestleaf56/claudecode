// Props modelling kit: every generator returns NON-INDEXED geometry { position, normal, uv (metres), color } so everything merges.
// `color` starts as a painterly multiplier (worn edges, ink-side shading) and gets multiplied by the part colour in Builder.add().
import { quality } from '../core/quality.js';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/rng.js';
import { toon, shared } from '../render/toon.js';
import { addOutline } from '../render/outline.js';
import { map } from './paint.js';
import { sprite, tex } from '../art/textures.js';
export { THREE };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PI = Math.PI, TAU = PI * 2;
let R = rng(7); export const seed = (s) => { R = rng(s); }; export const rnd = (a = 0, b = 1) => a + (b - a) * R();
export const pick = (a) => a[Math.floor(R() * a.length)];
const _c = new THREE.Color(), _c2 = new THREE.Color();
export const col = (c) => _c.set(c).clone();
/** Colour helpers returning Color: mix(a,b,t), lighter/darker keep warmth (shadows drift to plum, lights to cream). */
export const mixc = (a, b, t) => col(a).lerp(_c2.set(b), t);
export const dark = (c, k = 0.3) => mixc(c, '#3a1f33', k), light = (c, k = 0.3) => mixc(c, '#fff3d6', k);

export function geo(pos, nor, uv, colr, aS) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr || new Float32Array(pos.length).fill(1), 3)); if (aS) g.setAttribute('aSmooth', new THREE.Float32BufferAttribute(aS, 3)); return g;
}
const EDGE = 1.32;
/** Detail follows size: at game distance 1 m is ~100 px, so tiny parts get fewer segments. Food raises it for close-ups. */
let DET = 1; export const setDetail = (v) => { DET = v; };
let HERO = 0; /** hero pieces (stations) keep rims over 6 cm round */ export const setHero = (v) => { HERO = v; };
const segFor = (seg, r) => (HERO && r >= 0.066 && seg > 8) ? Math.max(r > 0.11 ? 24 : 20, Math.min(seg, 30)) : HERO && r > 0.045 && seg > 8 ? 13 : Math.max(5, Math.min(Math.round(seg * Math.max(1, DET)), Math.round((5 + r * 62) * DET)));
/** Chamfered box, base-centred at y=0 (44 tris). grain runs along the longest side. o: b bevel, taper top scale [x,z]|n, wonk metres of corner jitter, center, edge brightness, grain 'x|y|z' */
export function box(w, h, d, o = {}) {
  const small = (o.b ?? 0.018) < 0.0045 || Math.max(w, h, d) < 0.045, b = small ? 0 : Math.min(o.b ?? 0.018, w * 0.49, h * 0.49, d * 0.49), H = [w / 2, h / 2, d / 2], I = H.map((q) => q - b), ek = o.edge ?? EDGE;
  const g0 = o.grain ? 'xyz'.indexOf(o.grain) : H.indexOf(Math.max(...H)), pos = [], nor = [], uv = [], cc = [], ou = rnd(0, 3), ov = rnd(0, 3);
  const vert = (sx, sy, sz, ax) => { const s = [sx, sy, sz]; return [0, 1, 2].map((i) => s[i] * (i === ax ? H[i] : I[i])); };
  const put = (p, n, ax, k) => {
    pos.push(...p); nor.push(...n); cc.push(k, k, k); const a = g0 !== ax ? g0 : (ax + 1) % 3, c = 3 - ax - a, end = g0 === ax;
    uv.push(p[a] * (end ? 0.6 : 1) + ou, p[c] + H[ax] * 1.7 * (ax + 1) + ov);
  };
  const N = (ax, s) => { const n = [0, 0, 0]; n[ax] = s; return n; };
  const quad = (a, b2, c, d2, q) => { // orient outward
    const u = [b2[0][0] - a[0][0], b2[0][1] - a[0][1], b2[0][2] - a[0][2]], v = [c[0][0] - a[0][0], c[0][1] - a[0][1], c[0][2] - a[0][2]];
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], s = a[1], m = c[1], dt = nx * (s[0] + m[0]) + ny * (s[1] + m[1]) + nz * (s[2] + m[2]);
    const L = d2 ? (dt > 0 ? [a, b2, c, a, c, d2] : [a, c, b2, a, d2, c]) : (dt > 0 ? [a, b2, c] : [a, c, b2]); L.forEach((p) => put(p[0], p[1], q.ax, q.k));
  };
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { // faces
    const u = (ax + 1) % 3, v = (ax + 2) % 3, P = (a, c) => { const q = [0, 0, 0]; q[ax] = s; q[u] = a; q[v] = c; return [vert(...q, ax), N(ax, s)]; };
    quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), { ax, k: ax === g0 && h !== H[ax] * 2 ? 0.86 : 1 });
  }
  if (!small) for (let e = 0; e < 3; e++) { const u = (e + 1) % 3, v = (e + 2) % 3; for (const su of [-1, 1]) for (const sv of [-1, 1]) { // edges
    const P = (t, ax) => { const q = [0, 0, 0]; q[e] = t; q[u] = su; q[v] = sv; return [vert(...q, ax), N(ax, ax === u ? su : sv)]; };
    quad(P(-1, u), P(1, u), P(1, v), P(-1, v), { ax: u, k: (sv > 0 && v === 1) || (su > 0 && u === 1) ? ek : (ek + 1) / 2 });
  } }
  if (!small) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) quad([vert(x, y, z, 0), N(0, x)], [vert(x, y, z, 1), N(1, y)], [vert(x, y, z, 2), N(2, z)], null, { ax: 1, k: ek });
  const j = o.wonk ?? 0.004, C = Array.from({ length: 8 }, () => [rnd(-j, j), 0, rnd(-j, j)]), tp = o.taper === undefined ? [1, 1] : Array.isArray(o.taper) ? o.taper : [o.taper, o.taper];
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2], t = y / h + 0.5, kx = 1 + (tp[0] - 1) * t, kz = 1 + (tp[1] - 1) * t, c = C[(x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0)];
    pos[i] = x * kx + c[0]; pos[i + 1] = y + (o.center ? 0 : h / 2); pos[i + 2] = z * kz + c[2];
  }
  return geo(pos, nor, uv, cc);
}
/** Lathe with crisp per-band colours: profile [[r, y, colour?, ...]] bottom-outside -> top; colour applies to the band that STARTS at that point. */
export function lathe(profile, seg = 14, o = {}) {
  const P = profile.filter((p, i) => !i || Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1]) > 1e-5), n = P.length - 1, pos = [], nor = [], uv = [], cc = [];
  const bn = Array.from({ length: n }, (_, i) => { const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy); return [dy / l, -dr / l]; });
  const cr = Math.cos(o.crease ?? 0.95), vn = (i, j) => { const a = bn[i], b = bn[j]; if (!b) return a; if (a[0] * b[0] + a[1] * b[1] < cr) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  const Rm = Math.max(...P.map((p) => p[0])), arc = [0]; if (o.exact) seg = HERO ? o.exact : seg; else if (!o.arc && !o.flute) seg = segFor(seg, Rm); let fl = o.flute ? (s) => 1 + o.flute * (s % 2 ? -1 : 1) : null; if (fl && DET > 1.5 && !o.arc) { const F = o.flute, ribs = seg >> 1, p1 = rnd(0, 6); /* close-up food: soft wobble or round ribs instead of a zigzag */ if (F <= 0.05) { seg = 30; fl = (s) => { const a = s / seg * TAU; return 1 + F * (0.7 * Math.sin(3 * a + p1) + 0.5 * Math.sin(5 * a - p1)); }; } else { seg = ribs * (ribs < 10 ? 4 : 2); fl = (s) => 1 + F * Math.cos(ribs * s / seg * TAU); } } for (let i = 0; i < n; i++) arc.push(arc[i] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); const ou = rnd(0, 2), sweep = o.arc ?? TAU, a0 = o.a0 ?? 0;
  let last = null; const cols = P.map((p) => (last = p[2] ? col(p[2]) : last)); const rot = o.uvrot;
  for (let i = 0; i < n; i++) {
    const n0 = vn(i, i - 1), n1 = vn(i, i + 1), [r0, y0] = P[i], [r1, y1] = P[i + 1], c = cols[i] || { r: 1, g: 1, b: 1 };
    for (let s = 0; s < seg; s++) {
      const A = a0 + (s / seg) * sweep, B = a0 + ((s + 1) / seg) * sweep, sa = Math.sin(A), ca = Math.cos(A), sb = Math.sin(B), cb = Math.cos(B);
      const v = (r, y, nn, sn, cs, q, a) => { const f = fl ? fl(s + q) : 1; pos.push(r * sn * f, y, r * cs * f); nor.push(nn[0] * sn, nn[1], nn[0] * cs); const U = ((s + q) / seg) * Rm * sweep + ou; rot ? uv.push(a, U) : uv.push(U, a); cc.push(c.r, c.g, c.b); };
      const a = () => v(r0, y0, n0, sa, ca, 0, arc[i]), b = () => v(r0, y0, n0, sb, cb, 1, arc[i]), cc2 = () => v(r1, y1, n1, sb, cb, 1, arc[i + 1]), d = () => v(r1, y1, n1, sa, ca, 0, arc[i + 1]);
      if (r0 > 1e-6) { a(); b(); cc2(); } if (r1 > 1e-6) { a(); cc2(); d(); }
    }
  }
  return geo(pos, nor, uv, cc);
}
/** Swept tube with tapered radius, closed rounded ends. r = number | (t)=>r */
export function tube(points, r = 0.02, o = {}) {
  const pts = points.map((p) => (p.isVector3 ? p : V(...p))), seg = o.seg ?? Math.max(1, (pts.length - 1) * 4), rad = Math.max(3, Math.round(Math.min(o.rad ?? 6, typeof r === 'number' ? (r < 0.0125 ? 4 : r < 0.02 ? 5 : 12) * Math.max(1, DET) : 12))), closed = !!o.closed;
  const cv = pts.length === 2 ? new THREE.LineCurve3(...pts) : new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), fr = cv.computeFrenetFrames(seg, closed), rf = typeof r === 'function' ? r : () => r, L = cv.getLength(), pos = [], nor = [], uv = [], cc = [], ou = rnd(0, 3);
  const ring = (i) => { const t = i / seg, p = cv.getPointAt(t), rr = rf(t); return Array.from({ length: rad + 1 }, (_, k) => { const a = (k / rad) * TAU + (o.spin ? o.spin * t : 0), n = V().addScaledVector(fr.normals[i], Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); return { p: p.clone().addScaledVector(n, rr), n, u: t * L + ou, v: (k / rad) * TAU * rr }; }); };
  const rs = Array.from({ length: seg + 1 }, (_, i) => ring(i)), put = (q, n = q.n, k = 1) => { pos.push(q.p.x, q.p.y, q.p.z); nor.push(n.x, n.y, n.z); uv.push(q.u, q.v ?? 0); cc.push(k, k, k); };
  for (let i = 0; i < seg; i++) for (let k = 0; k < rad; k++) { const a = rs[i][k], b = rs[i][k + 1], c = rs[i + 1][k + 1], d = rs[i + 1][k]; [a, b, c, a, c, d].forEach((q) => put(q)); }
  if (!closed && !o.open) for (const e of [0, seg]) { const t = cv.getTangentAt(e / seg).multiplyScalar(e ? 1 : -1), rr = rf(e / seg), tip = { p: cv.getPointAt(e / seg).addScaledVector(t, rr * (o.cap ?? 0.45)), u: ou, v: 0 }; for (let k = 0; k < rad; k++) { const a = rs[e][k], b = rs[e][k + 1]; const n = (q) => q.n.clone().add(t).normalize(); (e ? [a, b, tip] : [b, a, tip]).forEach((q) => put(q, q === tip ? t : n(q))); } }
  return geo(pos, nor, uv, cc);
}
export function crease(g, a = 0.7) { return toCreasedNormals(g.index ? g.toNonIndexed() : g, a); }
/** Bevelled extrusion of a closed 2D outline [[x,y]..] | THREE.Shape. Centred in z. */
export function slab(shape, depth, o = {}) {
  let s = shape; if (Array.isArray(shape)) { s = new THREE.Shape(); if (o.smooth) { s.moveTo(...shape[0]); s.splineThru([...shape.slice(1), shape[0]].map((p) => new THREE.Vector2(...p))); } else s.setFromPoints(shape.map((p) => new THREE.Vector2(...p))); }
  const b = o.b ?? 0.012; let g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, depth - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: o.bs ?? 1, curveSegments: o.seg ?? (o.smooth ? 2 : 8), steps: 1 });
  g.translate(0, 0, -(depth - 2 * b) / 2); const flat = g.attributes.normal.clone(); g = crease(g, o.crease ?? 0.8);
  const p = g.attributes.position, uv = [], cc = [], ou = rnd(0, 3); for (let i = 0; i < p.count; i++) { const nz = Math.abs(flat.getZ(i)); let u = p.getX(i), v = p.getY(i); if (nz < 0.4) { v = p.getZ(i); u = Math.abs(flat.getX(i)) > Math.abs(flat.getY(i)) ? p.getY(i) : u; } o.rot ? uv.push(v + ou, u) : uv.push(u + ou, v); const k = nz > 0.2 && nz < 0.95 ? (o.edge ?? EDGE) : 1; cc.push(k, k, k); }
  return geo([...p.array], [...g.attributes.normal.array], uv, cc);
}
export const circleShape = (r, n = 14, wob = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = r * (1 + rnd(-wob, wob)); return [Math.cos(a) * q, Math.sin(a) * q]; });
/** Soft superellipsoid: cushions, dough, stones. e<1 boxier. fn(v,u01,v01) may deform. Base-centred unless center. */
export function pillow(w, h, d, o = {}) {
  const big = Math.max(w, h, d), nu = Math.min(o.nu ?? 12, Math.round((big < 0.05 ? 6 : big < 0.09 ? 7 : big < 0.13 ? 9 : 99) * DET)), nv = Math.min(o.nv ?? 7, Math.round((big < 0.05 ? 4 : big < 0.13 ? 5 : 99) * DET)), e = o.e ?? 0.6, ev = o.ev ?? 0.8, f = (x, q) => Math.sign(x) * Math.abs(x) ** q, g = new THREE.BufferGeometry(), ps = [], id = [], uv = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const a = (i / nu) * TAU, b = (j / nv - 0.5) * PI, cb = f(Math.cos(b), ev), p = V(f(Math.cos(a), e) * cb * w / 2, f(Math.sin(b), ev) * h / 2, f(Math.sin(a), e) * cb * d / 2); o.fn?.(p, a, b); if (o.wob) { p.x += rnd(-o.wob, o.wob); p.y += rnd(-o.wob, o.wob); p.z += rnd(-o.wob, o.wob); } if (j === 0 || j === nv) { p.x = 0; p.z = 0; } ps.push(p.x, p.y + (o.center ? 0 : h / 2), p.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu, c = a + nu, e2 = b + nu; if (j > 0) id.push(a, c, b); if (j < nv - 1) id.push(b, c, e2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(id); g.computeVertexNormals();
  const N = g.attributes.normal; for (const [row, s] of [[0, -1], [nv, 1]]) for (let i = 0; i < nu; i++) N.setXYZ(row * nu + i, 0, s, 0);
  const q = g.toNonIndexed(), p = q.attributes.position, n = q.attributes.normal, ou = rnd(0, 2); for (let i = 0; i < p.count; i++) Math.abs(n.getY(i)) > 0.6 ? uv.push(p.getX(i) + ou, p.getZ(i)) : Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? uv.push(p.getZ(i) + ou, p.getY(i)) : uv.push(p.getX(i) + ou, p.getY(i));
  const o2 = geo([...p.array], [...n.array], uv); o2.userData.soft = true; return o2; // cushions lie against each other: their far line stays close to the cloth
}
export const ball = (r, o = {}) => pillow(r * 2, r * 2 * (o.sy ?? 1), r * 2, { nu: 10, nv: 6, e: 1, ev: 1, center: true, ...o });
/** Leaf blade growing along +y, arching toward +z. Closed two-sided sheet with its own ink normals. */
export function leaf(L, W, o = {}) {
  const n = o.seg ?? 4, bend = o.bend ?? 0.6, fold = o.fold ?? 0.25, prof = o.prof || ((t) => Math.sin(PI * Math.min(1, t * 0.94 + 0.06) ** (o.tip ?? 0.75))), rows = [];
  let y = 0, z = 0; const ds = L / n; for (let i = 0; i <= n; i++) { const t = i / n, a = (o.start ?? 0) + bend * t; if (i) { y += Math.cos(a) * ds; z += Math.sin(a) * ds; } const w = i === n ? 0 : W * 0.5 * prof(t), up = V(0, -Math.sin(a), Math.cos(a)); up.set(0, Math.sin(a), -Math.cos(a)).multiplyScalar(1); const c = V(0, y, z), lift = up.clone().multiplyScalar(fold * w); rows.push({ m: c, l: V(-w, y, z).add(lift), r: V(w, y, z).add(lift), t, tan: V(0, Math.cos(a), Math.sin(a)) }); }
  const pos = [], nor = [], uv = [], cc = [], aS = [], T = 0.004, base = o.base ?? 0.72, rib = o.rib ?? 1.22;
  const tri = (a, b, c, flip) => { const nn = V().subVectors(b.p, a.p).cross(V().subVectors(c.p, a.p)).normalize(); if (flip) nn.negate(); (flip ? [a, c, b] : [a, b, c]).forEach((q) => { const p = q.p.clone().addScaledVector(nn, T); pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z); uv.push(q.p.x + 0.5, q.p.y); const k = (q.k ?? 1) * (base + (1 - base) * Math.min(1, q.t * 2.2)) * (flip ? 0.82 : 1); cc.push(k, k, k); aS.push(q.s.x, q.s.y, q.s.z); }); };
  const X = V(1, 0, 0), q = (row, k) => ({ p: row[k], t: row.t, k: k === 'm' ? rib : 1, s: k === 'm' ? row.tan.clone().multiplyScalar(row.t < 0.1 ? -1 : 1) : X.clone().multiplyScalar(k === 'l' ? -1 : 1).addScaledVector(row.tan, row.t > 0.9 ? 2 : 0.2).normalize() });
  for (let i = 0; i < n; i++) { const a = rows[i], b = rows[i + 1]; for (const f of [false, true]) for (const s of ['l', 'r']) { const A = q(a, 'm'), B = q(b, 'm'), C = q(a, s), D = q(b, s), w = s === 'r'; if (i > 0 || prof(0) > 0.01) tri(A, w ? B : C, w ? C : B, !f); if (i < n - 1) tri(C, w ? B : D, w ? D : B, !f); else if (i > 0 || prof(0) <= 0.01) { /* tip triangle handled above */ } } }
  return geo(pos, nor, uv, cc, aS);
}
/** 4-tri folded leaflet along +y (cheap foliage), normals can be bent outward later. */
export function leaflet(L, W, fold = 0.3) {
  const a = V(0, 0, 0), b = V(-W / 2, L * 0.45, fold * W), c = V(W / 2, L * 0.45, fold * W), d = V(0, L, 0), S = new Map([[a, V(0, -1, 0)], [b, V(-1, 0, 0)], [c, V(1, 0, 0)], [d, V(0, 1, 0)]]), pos = [], nor = [], uv = [], cc = [], aS = [];
  for (const t of [[a, c, d], [a, d, b], [a, d, c], [a, b, d]]) { const n = V().subVectors(t[1], t[0]).cross(V().subVectors(t[2], t[0])).normalize(); t.forEach((p) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(p.x, p.y); const k = p === a ? 0.75 : p === d ? 1.15 : 1; cc.push(k, k, k); const s = S.get(p); aS.push(s.x, s.y, s.z); }); }
  return geo(pos, nor, uv, cc, aS);
}
/** Lumpy radius multiplier shared by a bush core and the leaves rooted on it. */
export const lump = (x, y, z, ph) => 1 + 0.17 * Math.sin(x * 4.1 + ph) * Math.cos(z * 3.7 - ph) + 0.12 * Math.sin(y * 5.3 + x * 2.2 + ph * 2) + 0.05 * Math.sin(z * 9 + y * 7 + ph);
/** A leafy mass on a lumpy ellipsoid: a dark hollow core, then big drooping leaves, a middle coat, and small sprigs that break the outline. The result carries `on(x,y,z)`, the radius of the coat in a direction. */
export function foliage(rx, ry, rz, n, o = {}) {
  const cols = (o.cols || ['#66a546']).map(col), low = o.low ?? -0.6, L = o.L ?? 0.2, W = o.W ?? 0.15, ph = rnd(0, 6), list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const shade = (g, dir, c, amt) => { const N = g.attributes.normal, C = g.attributes.color; for (let j = 0; j < N.count; j++) { const v = V(N.getX(j), N.getY(j), N.getZ(j)); if (v.dot(dir) < 0) v.negate(); v.multiplyScalar(amt).add(dir).normalize(); N.setXYZ(j, v.x, v.y, v.z); C.setXYZ(j, C.getX(j) * c.r, C.getY(j) * c.g, C.getZ(j) * c.b); } };
  const core = pillow(2, 2, 2, { e: 1, ev: 1, center: true, nu: rx < 0.2 ? 9 : 14, nv: rx < 0.2 ? 6 : 9, fn: (p) => p.multiplyScalar(lump(p.x, p.y, p.z, ph) * (0.7 + 0.07 * Math.sin(p.x * 23 + p.y * 17) * Math.sin(p.z * 19 + p.y * 13))) }); { const p = core.attributes.position, C = core.attributes.color, a = cols[0].clone().lerp(col('#1f3b3a'), 0.35); for (let i = 0; i < p.count; i++) { const s = 0.5 + 0.18 * p.getY(i); C.setXYZ(i, a.r * s, a.g * s, a.b * s); } } core.applyMatrix4(m.makeScale(rx, ry, rz)); if (core.attributes.aSmooth) core.deleteAttribute('aSmooth'); smooth(core); list.push(core);
  // [share, scale, radius, how far the leaf stands off, light]
  for (const [share, S, K0, off, lum] of [[0.8, 1.05, 0.7, 0.35, 0.8], [1.05, 0.8, 0.78, 0.5, 1], [0.75, 0.56, 0.8, 1.0, 1.12]]) { const N1 = Math.max(4, Math.round(n * share)), a0 = rnd(0, TAU);
    for (let i = 0; i < N1; i++) {
      const y = 1 - (i + 0.2) / N1 * (1 - low), a = a0 + i * 2.39996 + rnd(-0.3, 0.3), s = Math.sqrt(Math.max(0, 1 - y * y)), d = V(s * Math.cos(a), y, s * Math.sin(a)), k = lump(d.x, d.y, d.z, ph) * rnd(K0 - 0.04, K0 + 0.05), p = V(d.x * rx * k, d.y * ry * k, d.z * rz * k), out = V(d.x / rx, d.y / ry, d.z / rz).normalize();
      const t = V(rnd(-1, 1), -0.45 - rnd(0, 0.6), rnd(-1, 1)).addScaledVector(d, 0.2); t.addScaledVector(out, -t.dot(out)).normalize(); const Y = t.multiplyScalar(0.8).addScaledVector(out, off * rnd(0.8, 1.2)).normalize(), X = V().crossVectors(Y, out).normalize(), Z = V().crossVectors(X, Y); q.setFromRotationMatrix(m.makeBasis(X, Y, Z));
      const sc = S * rnd(0.85, 1.15), g = leaf(L, W, { seg: S > 0.9 ? 3 : 2, bend: -0.75, fold: 0.22, base: 0.86, tip: o.tip ?? 0.8 }); g.applyMatrix4(m.compose(p, q, V(sc, sc, sc))); xs(g, m); const c = cols[Math.floor(rnd(0, cols.length))].clone().multiplyScalar(lum * (0.84 + 0.22 * (y + 1) * 0.5 + rnd(-0.05, 0.05))); shade(g, out, c, 0.4); list.push(g);
    }
  }
  const r = join(list); r.on = (x, y, z) => lump(x, y, z, ph) * 0.98; return r;
}
/** Clump of leaflets on an ellipsoid shell; normals follow the clump for clean two-tone masses. */
export function clump(rx, ry, rz, n, o = {}) {
  const L = o.L ?? 0.13, W = o.W ?? 0.09, list = [], cols = (o.cols || ['#ffffff']).map(col), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), lowest = o.low ?? -0.55;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * (1 - lowest), a = i * 2.39996 + rnd(-0.25, 0.25), s = Math.sqrt(Math.max(0, 1 - y * y)), dir = V(s * Math.cos(a), y, s * Math.sin(a)), k = rnd(0.78, 1.0), p = V(dir.x * rx * k, dir.y * ry * k, dir.z * rz * k);
    const grow = dir.clone().multiplyScalar(0.55).add(V(rnd(-1, 1), rnd(-0.6, 0.5) - (o.droop ?? 0.2), rnd(-1, 1)).multiplyScalar(0.8)).normalize(); q.setFromUnitVectors(up, grow); q.multiply(new THREE.Quaternion().setFromAxisAngle(up, rnd(0, TAU)));
    const sc = rnd(0.75, 1.25), g = o.make ? o.make(i) : leaflet(L, W); g.applyMatrix4(m.compose(p, q, V(sc, sc, sc))); xs(g, m);
    const N = g.attributes.normal, C = g.attributes.color, c = cols[Math.floor(rnd(0, cols.length))], sh = 0.72 + 0.28 * Math.min(1, (dir.y + 1) * 0.7) + rnd(-0.06, 0.06);
    for (let j = 0; j < N.count; j++) { const v = V(N.getX(j), N.getY(j), N.getZ(j)).multiplyScalar(0.35).add(V(dir.x, dir.y * 1.1, dir.z)).normalize(); N.setXYZ(j, v.x, v.y, v.z); C.setXYZ(j, C.getX(j) * c.r * sh, C.getY(j) * c.g * sh, C.getZ(j) * c.b * sh); }
    list.push(g);
  }
  return join(list);
}
// ---------- living light: flames and glows move in the vertex shader, so a fire costs no per-frame script ----------
/** Extra attributes of the flame and warm materials. aFl = height 0..1, phase, sway (metres), rise (metres, embers only); aOff = offset from an ember's centre. */
const tag = (g, fl, off) => { const n = g.attributes.position.count, F = new Float32Array(n * 4), O = new Float32Array(n * 3); for (let i = 0; i < n; i++) { F.set(fl(i), i * 4); if (off) O.set(off(i), i * 3); } g.setAttribute('aFl', new THREE.BufferAttribute(F, 4)); g.setAttribute('aOff', new THREE.BufferAttribute(O, 3)); return g; };
/** One curling flame tongue, a bellied leaf of fire on an S-shaped spine. lean = how far the tip drifts sideways, flat = thickness / width. */
export function tongue(h, w, o = {}) {
  const n = o.seg ?? 7, ph = o.ph ?? rnd(0, TAU), lean = o.lean ?? 0, flat = o.flat ?? 0.45, c0 = col(o.c0 || '#f0521c'), c1 = col(o.c1 || o.c0 || '#ff8a22'), pos = [], uv = [], cc = [], ts = [], rows = [];
  for (let i = 0; i <= n; i++) { const t = i / n, r = w * 0.5 * Math.sin(PI * Math.min(1, 0.2 + t * 0.8) ** 0.8) ** 1.15 * (1 - t * 0.3), x = lean * t * t + w * 0.16 * Math.sin(t * PI * 1.7), y = h * t; rows.push([[x - r, y, 0], [x, y, r * flat], [x + r, y, 0], [x, y, -r * flat]].map((q) => [...q, t])); }
  for (let i = 0; i < n; i++) for (let k = 0; k < (flat > 0.5 ? 4 : 2); k++) { /* unlit and two-sided: the back half of a flat flame could not be told from the front one */ const a = rows[i][k], b = rows[i][(k + 1) % 4], c = rows[i + 1][(k + 1) % 4], d = rows[i + 1][k]; for (const q of i < n - 1 ? [a, b, c, a, c, d] : [a, b, d]) { pos.push(q[0], q[1], q[2]); uv.push(0, 0); ts.push(q[3]); const m = c0.clone().lerp(c1, q[3]); cc.push(m.r, m.g, m.b); } }
  const g = geo(pos, new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), uv, cc); return tag(g, (i) => [ts[i], ph, (o.amp ?? w * 0.35), 0]);
}
/** Turns any upright shape of height h (base at y = 0) into a swaying flame. */
export const flicker = (g, h, amp, ph = rnd(0, TAU)) => { const p = g.attributes.position; return tag(g, (i) => [Math.max(0, Math.min(1, p.getY(i) / h)), ph, amp, 0]); };
/** Sparks (or steam puffs) that climb `rise` metres, shrinking as they go; a negative rise makes crumbs that hop up and fall back. */
export const embers = (n, rx, rz, rise, r = 0.012, o = {}) => join0(Array.from({ length: n }, (_, i) => { const x = rnd(-rx, rx), z = rnd(-rz, rz), ph = i / n + rnd(0, 0.5 / n), g = plain(o.round ? new THREE.IcosahedronGeometry(r * rnd(0.7, 1.3), 0) : new THREE.OctahedronGeometry(r * rnd(0.7, 1.3), 0), o.cols ? o.cols[i % o.cols.length] : i % 3 ? '#ffb347' : '#ffe08a'), p = g.attributes.position, own = p.array.slice(); g.translate(x, 0, z); return tag(g, () => [0, ph, o.drift ?? 0.05, rise * rnd(0.98, 1.02)], (j) => [own[j * 3], own[j * 3 + 1], own[j * 3 + 2]]); }));
const join0 = (l) => mergeGeometries(l), plain = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, k = col(c), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
/** Soft pool of light: a fan (or part ring when r0 > 0) in the xy plane whose colour fades to nothing at the rim. For the additive 'warm' material. */
/** soft vapour: a strip that always faces the camera, curls, widens and thins out as it rises */
export function mist(h, w, o = {}) {
  const n = 7, ph = o.ph ?? rnd(0, TAU), pos = [], cc = [], fl = [], off = [], k = col(o.c || '#fffaf2'); for (let i = 0; i < n; i++) for (const [j, s] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) { const t = (i + j) / n; pos.push(0, t * h, 0); cc.push(k.r, k.g, k.b); fl.push([t, ph, s, 2]); off.push([s * w * 0.5, 0, 0]); }
  return tag(geo(pos, pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), new Array(pos.length / 3 * 2).fill(0), cc), (i) => fl[i], (i) => off[i]);
}
/** falling water on a path (top to bottom): see-through, thinning, with breaks that run down it */
export const jet = (pts, r0, r1, c, o = {}) => { const g = plain(tube(pts, (t) => r0 + (r1 - r0) * t, { rad: o.rad ?? 5, seg: o.seg ?? 8, open: true }), c), p = g.attributes.position, a = pts[0][1], b = pts[pts.length - 1][1], ph = rnd(0, TAU); g.deleteAttribute('aSmooth'); return tag(g, (i) => [Math.min(1, Math.max(0, (a - p.getY(i)) / (a - b))), ph, o.foam ? 1 : 0, 3], () => [0, 0, 0]); };
/** a ring that opens on the water where a jet lands (flat, facing up) */
export function ripple(r, c, o = {}) {
  const n = o.seg ?? 12, ph = o.ph ?? rnd(0, 1), pos = [], cc = [], fl = [], k = col(c); for (let i = 0; i < n; i++) { const P = (q, f) => [Math.sin(q / n * TAU) * r * f, 0, Math.cos(q / n * TAU) * r * f, (f - 0.55) / 0.45]; for (const v of [P(i, 0.55), P(i, 1), P(i + 1, 1), P(i, 0.55), P(i + 1, 1), P(i + 1, 0.55)]) { pos.push(v[0], v[1], v[2]); cc.push(k.r, k.g, k.b); fl.push([v[3], ph, 0, 4]); } }
  return tag(geo(pos, pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), new Array(pos.length / 3 * 2).fill(0), cc), (i) => fl[i], (i) => [pos[i * 3], 0, pos[i * 3 + 2]]);
}
/** soft elliptical light. r0 inner radius, a0..a1 arc, feather = radians over which the arc's ends fade to nothing */
export function pool(rx, ry, c, o = {}) {
  const n = o.seg ?? 20, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, r0 = o.r0 ?? 0, k = col(c), pos = [], uv = [], cc = [], ends = (a) => (o.feather ? Math.min(1, Math.max(0, Math.min(a - a0, a1 - a) / o.feather)) ** 1.5 : 1), F = o.r0 ? [[0, 0], [0.16, 0.85], [0.35, 0.78], [0.65, 0.27], [1, 0]] : [[0, 1], [0.25, 0.86], [0.5, 0.5], [0.75, 0.17], [1, 0]];
  const P = (a, f) => { const q = r0 + (1 - r0) * f[0]; return [Math.cos(a) * rx * q, Math.sin(a) * ry * q, f[1] * ends(a)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < F.length - 1; j++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, p = P(a, F[j]), q = P(a, F[j + 1]), r = P(b, F[j + 1]), s = P(b, F[j]); for (const v of [p, q, r, p, r, s]) { pos.push(v[0], v[1], 0); uv.push(0, 0); cc.push(k.r * v[2], k.g * v[2], k.b * v[2]); } }
  return tag(geo(pos, pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), uv, cc), () => [0, 0, 0, 0], () => [0, 0, 0]);
}
/** Reflection streak along a polyline, w wide in x, fading out at both ends and leaning by `slant`. For the additive 'sheen' material. */
export function streak(pts, w, c, slant = 0) { const n = pts.length - 1, k = col(c), pos = [], uv = [], cc = [], f = (i) => Math.sin(PI * (0.04 + 0.92 * i / n)) ** 0.7, R = (i) => { const q = w * (0.35 + 0.65 * f(i)) / 2, p = pts[i], x = p[0] + slant * i / n; return [[x - q, p[1], p[2], f(i)], [x + q, p[1], p[2], f(i)]]; };
  for (let i = 0; i < n; i++) { const [a, b] = R(i), [d, e] = R(i + 1); for (const v of [a, b, e, a, e, d]) { pos.push(v[0], v[1], v[2]); uv.push(0, 0); cc.push(k.r * v[3], k.g * v[3], k.b * v[3]); } } return geo(pos, pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), uv, cc); }
const xs = (g, m) => { const a = g.attributes.aSmooth; if (!a) return; const n = new THREE.Matrix3().getNormalMatrix(m), v = V(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix3(n).normalize(); a.setXYZ(i, v.x, v.y, v.z); } };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _s = V();
export function at(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { Array.isArray(s) ? _s.set(...s) : _s.setScalar(s); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s); g.applyMatrix4(_m); if (_s.x * _s.y * _s.z < 0) flip(g); xs(g, _m); return g; }
function flip(g) { for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const t = a.array[(i + 1) * n + j]; a.array[(i + 1) * n + j] = a.array[(i + 2) * n + j]; a.array[(i + 2) * n + j] = t; } } }
function smooth(g) { // ink normals: average over coincident vertices, each face direction counted once
  if (g.attributes.aSmooth) return g; const p = g.attributes.position.array, n = g.attributes.normal.array, c = p.length / 3, at = new Map(), id = new Int32Array(c), sum = [], had = new Set(), o = new Float32Array(c * 3);
  for (let i = 0; i < c; i++) { const a = i * 3, k = (Math.round(p[a] * 3e3) + 65536) * 17179869184 + (Math.round(p[a + 1] * 3e3) + 65536) * 131072 + Math.round(p[a + 2] * 3e3) + 65536; let j = at.get(k); if (j === undefined) { at.set(k, j = sum.length / 3); sum.push(0, 0, 0); } id[i] = j;
    const h = ((j * 256 + Math.round(n[a] * 100) + 100) * 256 + Math.round(n[a + 1] * 100) + 100) * 256 + Math.round(n[a + 2] * 100) + 100; if (!had.has(h)) { had.add(h); sum[j * 3] += n[a]; sum[j * 3 + 1] += n[a + 1]; sum[j * 3 + 2] += n[a + 2]; } }
  for (let i = 0; i < c; i++) { const a = i * 3, j = id[i] * 3, l = Math.hypot(sum[j], sum[j + 1], sum[j + 2]), flat = l < 0.05; for (let k = 0; k < 3; k++) o[a + k] = flat ? n[a + k] : sum[j + k] / l; }
  g.setAttribute('aSmooth', new THREE.BufferAttribute(o, 3)); return g;
}
export function join(list) { const l = list.flat(9).filter(Boolean), all = l.every((g) => g.attributes.aSmooth); if (!all) l.forEach(smooth); return mergeGeometries(l); }
/** Multiply vertex colours: solid colour, optional bottom AO, optional fn(x,y,z)->Color|number */
export function paint(g, c = '#ffffff', o = {}) {
  const k = col(c), a = g.attributes.color, p = g.attributes.position; let y0 = 0, y1 = 1; if (o.ao) { g.computeBoundingBox(); y0 = o.y0 ?? g.boundingBox.min.y; y1 = o.y1 ?? g.boundingBox.max.y; }
  for (let i = 0; i < a.count; i++) { let r = k.r, gg = k.g, b = k.b; if (o.fn) { const q = o.fn(p.getX(i), p.getY(i), p.getZ(i)); if (typeof q === 'number') { r *= q; gg *= q; b *= q; } else if (q) { r = q.r; gg = q.g; b = q.b; } } let s = 1; if (o.ao) s = 1 - o.ao * (1 - Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0 || 1)))) ** 1.6; a.setXYZ(i, a.getX(i) * r * s, a.getY(i) * gg * (1 - (1 - s) * 1.1), a.getZ(i) * b * (1 - (1 - s) * 0.85)); }
  return g;
}

// ---------- materials: a handful of shared ones, everything else is vertex colour ----------
export const lampLevel = { value: 0.6 };
const mats = new Map();
export function material(name) {
  if (mats.has(name)) return mats.get(name); let m; const ci = name.indexOf(':'), kind = ci < 0 ? name : name.slice(0, ci), arg = ci < 0 ? undefined : name.slice(ci + 1);
  const P = (o) => toon({ mode: 'paint', vertexColors: true, ...o });
  if (kind === 'wood') m = P({ map: map('grain'), rim: 0.12, shade: '#c9b4e0' }); else if (kind === 'cloth') m = P({ map: map(arg || 'weave'), rim: 0.14 }); else if (kind === 'stone') m = P({ map: map('stone'), rim: 0.1 });
  else if (kind === 'cel') m = perVertex(toon({ mode: 'cel', vertexColors: true, rim: 0.3, spec: 0.12, gloss: 18, wind: 0.008, windAttr: true, ink: 1, key: 'prop-cel' }));
  else if (kind === 'lit') m = toon({ mode: 'cel', vertexColors: true, rim: 0.2, spec: 0.35, gloss: 40, emissive: '#ffc27a', emissiveIntensity: 0.2 }); else if (kind === 'pane') m = toon({ mode: 'cel', vertexColors: true, transparent: true, opacity: 0.08, depthWrite: false, rim: 0.3, spec: 0.6, gloss: 60 });
  else if (kind === 'glass') m = toon({ mode: 'cel', vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, rim: 1, spec: 1, gloss: 60 });
  else if (kind === 'tintglass') m = toon({ mode: 'cel', vertexColors: true, transparent: true, opacity: 0.72, depthWrite: true, rim: 0.8, spec: 1, gloss: 50 });
  else if (kind === 'glow') { m = living(new THREE.MeshBasicMaterial({ vertexColors: true }), 'glow'); m.userData.lamp = true; } else if (kind === 'fire') { m = living(new THREE.MeshBasicMaterial({ vertexColors: true }), 'fire'); m.color.setScalar(1.55); }
  else if (kind === 'flame') { m = living(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'flame'); m.color.setScalar(1.05); } else if (kind === 'warm') m = living(over({ blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), 'warm'); // premultiplied: light has alpha 0, vapour and water cover
  else if (kind === 'sheen') m = over({ blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  else if (kind === 'art') m = toon({ mode: 'cel', map: map(arg), vertexColors: true, rim: 0.05 }); else if (kind === 'rug') m = P({ map: map(arg), rim: 0.02 }); else if (kind === 'cut') m = P({ map: map(arg), alphaTest: 0.5, side: 2 });
  else if (kind === 'spr') { const [n, q] = arg.split('|'); m = P({ map: sprite(n, q ? JSON.parse(q) : {}), alphaTest: 0.4, rim: 0.02 }); } else if (kind === 'tex') { const [n, v] = arg.split('|'); m = P({ map: tex(n, v ? { variant: v } : {}), rim: 0.1 }); }
  m.name = 'prop-' + name; mats.set(name, m); return m;
}
/** Unmapped surfaces share one material and one draw: [rim, spec, gloss / 128, ink line] travel per vertex (aK), the sway weight in aWind. */
const SURF = { cel: [0.3, 0.12, 18 / 128, 1], shine: [0.42, 1, 46 / 128, 1], leaf: [0.18, 0, 0.25, 0] };
function surface(g, kind) {
  const n = g.attributes.position.count, k = SURF[kind].map((v) => Math.round(v * 255)), a = new Uint8Array(n * 4), w = new Float32Array(n); for (let i = 0; i < n; i++) { a.set(k, i * 4); if (kind === 'leaf') w[i] = Math.max(0, g.attributes.position.getY(i)); }
  g.setAttribute('aK', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('aWind', new THREE.BufferAttribute(w, 1)); return g;
}
/** Highlights widen and calm down when the surface turns by more than a few degrees per pixel (FW), so chamfers and rails stay whole lines at play distance. */
function perVertex(m) {
  const base = m.onBeforeCompile; m.customProgramCacheKey = () => 'prop-cel';
  m.onBeforeCompile = (s, r) => { base(s, r); const f = s.fragmentShader.replace('uniform float uRimK, uSpec, uGloss,', 'varying vec4 vK;\n#define FW length(fwidth(wN))\n#define uRimK (vK.x * (1. - smoothstep(.5, 1.1, FW)))\n#define uSpec (vK.y * (1. - smoothstep(.2, .7, FW)))\n#define uGloss min(vK.z * 128., 1.3 / max(FW * FW, 1e-4))\n#define uInkMask step(.5, vK.w)\nuniform float').replace(/,\s*uInkMask;/, ';');
    if (f.includes('varying vec4 vK;') && !/uniform[^;]*uInkMask/.test(f)) { s.fragmentShader = f; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vK = aK;'); } else console.warn('[props] toon surface uniforms moved: per-vertex gloss is off'); };
  return m;
}
/** Hooks the moving-light shader onto a MeshBasicMaterial. Clones lose onBeforeCompile, so go through here (or cloneLight) every time. */
function living(m, kind) {
  m.userData.living = kind; m.customProgramCacheKey = () => 'prop-' + kind;
  m.onBeforeCompile = (s) => { thinFog.call(m, s); s.uniforms.uTime = shared.uTime;
    if (kind === 'flame') { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFl; attribute vec3 aOff; uniform float uTime; varying float vLine;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float fT = uTime, fP = aFl.y; vLine = aFl.w == 0. ? 1. : 0.;
      if (aFl.w > 0.) { float k = fract(fT * (.34 + .16 * fract(fP * 7.3)) + fP); transformed -= aOff * min(1., k * k * 1.15 + step(k, .02)); transformed += vec3(sin(k * 9. + fP * 20.) * aFl.z, aFl.w * k, cos(k * 7. + fP * 13.) * aFl.z * .5); }
      else if (aFl.w < 0.) { float k = fract(fT * 1.5 + fP); transformed -= aOff * smoothstep(.8, 1., k); transformed += vec3(sin(fP * 40.) * aFl.z * k, -aFl.w * 4. * k * (1. - k), cos(fP * 40.) * aFl.z * k); }
      else { float t = aFl.x, q = t * sqrt(t), s1 = sin(fT * 5.2 + fP - t * 3.4), s2 = sin(fT * 11.7 + fP * 1.7 - t * 5.6), s3 = sin(fT * 6.6 + fP * 2.3) * .6 + sin(fT * 13.1 + fP * 3.1) * .4;
        transformed.x += aFl.z * q * (s1 * .75 + s2 * .35); transformed.z += aFl.z * q * .4 * cos(fT * 6.1 + fP * 1.3 - t * 3.); transformed.y += aFl.z * t * (.9 * s3); }`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLine;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = vLine;'); // sparks and steam stay free of ink
    } else if (kind === 'warm') { s.uniforms.uFxLight = shared.uFxLight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFl; attribute vec3 aOff; uniform float uTime; varying vec4 vM; varying float vFace;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vM = aFl; vFace = abs(normalize(normalMatrix * normal).z); if (aFl.w > 3.5) transformed += aOff * (fract(uTime * .8 + aFl.y) - 1.);`).replace('#include <project_vertex>', `#include <project_vertex>
      if (aFl.w > 1.5 && aFl.w < 2.5) { mvPosition.x += aOff.x; gl_Position = projectionMatrix * mvPosition; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uFxLight; varying vec4 vM; varying float vFace;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .88 + .1 * sin(uTime * 7.3) + .07 * sin(uTime * 12.7 + 1.) + .05 * sin(uTime * 3.1);').replace('#include <opaque_fragment>', `#include <opaque_fragment>
      gl_FragColor.a = 0.; if (vM.w > 1.5) { float v = vM.x, u = vM.z, ph = vM.y, a = 0.; vec3 tint = vColor.rgb; /* vec4 in three, always; .rgb also holds for a vec3 */
        if (vM.w < 2.5) { for (int i = 0; i < 2; i++) { float k = float(i), sw = v * (4.6 + k) - uTime * (1.5 + k * .4) + ph + k * 2.1, x = mix(.05, .42, v) * sin(sw) + .1 * v * sin(sw * 2.1 + 1.), w = mix(.13, .36, v), d = (u - x) / w; a += exp(-d * d * (d * cos(sw) > 0. ? 2.2 : .9)) * (.6 - .16 * k); }
          a *= smoothstep(0., .12, v) * pow(1. - v, 1.25) * smoothstep(1., .65, abs(u)) * (.82 + .18 * sin(uTime * 2.1 + ph * 3. - v * 5.)); a = min(a * .95, .5); }
        else if (vM.w < 3.5) { float n = sin(v * 19. - uTime * 11. + ph) * .55 + sin(v * 33. - uTime * 17. + ph * 2.3) * .45; a = mix(.62, .4, v) * smoothstep(-.95, .15, n + .9 * (1. - v)) * smoothstep(0., .06, v); if (vM.z > .5) { float w = max(1. - smoothstep(.35, .75, vFace), max(smoothstep(.45, .85, n), smoothstep(.84, 1., v))); tint = mix(tint, vec3(.97, 1., 1.), w); a = max(a, .3 * smoothstep(0., .08, v)) * mix(1.15, 1.35, w); } }
        else { float k = fract(uTime * .8 + ph); a = .6 * (1. - k) * smoothstep(0., .12, k) * smoothstep(0., .4, v) * smoothstep(1., .6, v); }
        gl_FragColor = vec4(tint * min(uFxLight * .85 + .12, vec3(1.04)) * a, a); }`); } };
  return m;
}
export const cloneLight = (m) => { const c = m.clone(); return m.userData.living ? living(c, m.userData.living) : c; };
/** Light added over (or a sheen laid on) what is already drawn. The target's alpha is the ink mask, so it is left alone. */
const over = (o) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o }); m.onBeforeCompile = thinFog; m.customProgramCacheKey = () => 'prop-over'; return m; };
/**
 * Fog for the unlit materials, on the rule the painted surfaces follow (hazeAt in render/toon.js): thin inside the house. With the plain fog a fire in the kitchen looked switched off between clear bricks.
 * Added light is swallowed by fog and brings no colour of its own, or its whole shape would show as a milky patch; vapour (alpha above 0, premultiplied) takes the fog's colour by its cover.
 */
function thinFog(s) {
  const light = this.userData.living === 'warm' ? 'gl_FragColor.a' : this.blending === THREE.CustomBlending ? '0.' : '1.'; s.uniforms.uRoom = shared.uRoom; s.uniforms.uRoof = shared.uRoof;
  s.vertexShader = s.vertexShader.replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\nvarying vec2 vHouse;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vHouse = (modelMatrix * vec4(transformed, 1.)).xz;');
  s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nvarying vec2 vHouse; uniform vec4 uRoom; uniform vec3 uRoof;').replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace(/gl_FragColor\.rgb = mix\([^;]*;/, `vec2 hq = max(max(uRoom.xy - vec2(.3, .9) - vHouse, vHouse - uRoom.zw - .35), 0.); fogFactor *= 1. - .84 * uRoof.z * (1. - smoothstep(0., 2.2, length(hq)));
    gl_FragColor.rgb = gl_FragColor.rgb * (1. - fogFactor) + fogColor * fogFactor * ${light};`));
}
let lampSet = -1;
export function setLamp(v = 0.6) { lampLevel.value = v; if (Math.abs(v - lampSet) < 0.004) return; lampSet = v; for (const m of mats.values()) if (m.userData.lamp) m.color.setRGB(0.86 + v * 0.72, 0.84 + v * 0.36, 0.8 + v * 0.02); }
setLamp(0.6);

// ---------- hulls: the ink line and the shadow are drawn from their own, lighter copies of the parts ----------
/** Corners that coincide, the connected pieces they form, and the planes that meet in each: worked out once per part, used by every version of it. */
const NONE = [], welds = new WeakMap(); function weld(g) {
  if (welds.has(g)) return welds.get(g);
  const P = g.attributes.position.array, S = g.attributes.aSmooth.array, n = P.length / 3, ids = new Map(), at1 = new Int32Array(n), first = []; // equal corners share an id
  for (let i = 0; i < n; i++) { const k = (Math.round(P[i * 3] * 4e3) + 65536) * 17179869184 + (Math.round(P[i * 3 + 1] * 4e3) + 65536) * 131072 + Math.round(P[i * 3 + 2] * 4e3) + 65536; let j = ids.get(k); if (j === undefined) { ids.set(k, j = first.length); first.push(i); } at1[i] = j; }
  const m = first.length, up = Int32Array.from({ length: m }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i += 3) { const a = root(at1[i]); up[root(at1[i + 1])] = a; up[root(at1[i + 2])] = a; }
  const box6 = new Map(); for (let i = 0; i < m; i++) { const q = root(i), f = first[i] * 3; let b = box6.get(q); if (!b) box6.set(q, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]); for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], P[f + k]); b[k + 3] = Math.max(b[k + 3], P[f + k]); } }
  const Q = new Float64Array(m * 10), e1 = V(), e2 = V(), N = V(), thick = new Map(); // sum of area * plane, per corner
  for (let i = 0; i < n; i += 3) { const a = i * 3; e1.set(P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]); e2.set(P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2]); N.crossVectors(e1, e2); const L = N.length(); if (L < 1e-10) continue; N.divideScalar(L); const d = N.x * P[a] + N.y * P[a + 1] + N.z * P[a + 2], c0 = root(at1[i]); let T = thick.get(c0); if (!T) thick.set(c0, T = new Array(17).fill(0)); const wall = N.x < -0.97 ? 0 : N.y < -0.97 ? 1 : N.z < -0.97 ? 2 : N.x > 0.97 ? 3 : N.y > 0.97 ? 4 : N.z > 0.97 ? 5 : -1; if (wall >= 0) { T[5 + wall] += L * (P[a + wall % 3] + P[a + 3 + wall % 3] + P[a + 6 + wall % 3]) / 3; T[11 + wall] += L; } T[2] += N.x * L; T[3] += N.y * L; T[4] += N.z * L; T[0] += d * L / 6; T[1] += L / 2; const v = [N.x * N.x, N.x * N.y, N.x * N.z, N.y * N.y, N.y * N.z, N.z * N.z, N.x * d, N.y * d, N.z * d, 1]; for (let k = 0; k < 3; k++) { const o = at1[i + k] * 10; for (let j = 0; j < 10; j++) Q[o + j] += v[j] * L; } }
  for (const [c, T] of thick) { const [vol, area, nx, ny, nz] = T, b = box6.get(c); b.walls = [0, 1, 2, 3, 4, 5].map((i) => T[5 + i] / T[11 + i]); /* mean place of the six sides */ b[7] = Math.abs(vol) / (area || 1); b[8] = Math.hypot(nx, ny, nz) < 1e-3 * area ? vol : 0; } /* an open shell has no inside */ // half the wall of a board, a quarter of a rod's width
  const top = Int32Array.from({ length: m }, (_, i) => root(i)), W = { P, S, n, at1, m, first, root: (i) => top[i], box6, Q }; welds.set(g, W); return W;
}
/**
 * Edge collapse with quadrics on the corners cl (p: place, lim: how far a surface may move there) and the triangles tri (three indices each). An edge goes when the summed squared distance to all planes that met at its ends stays under lim squared,
 * no triangle turns over and may(a, b) agrees. Flat faces and sharp edges cost nothing to thin out and stay where they are; round ones lose every other segment. slide: how far a painted corner may travel along its face, colour and texture go with it. Returns for each corner the one it went to.
 */
function* collapse(cl, tri, may, slide = 0) {
  const n = cl.length, m = tri.length / 3, to = Int32Array.from({ length: n }, (_, i) => i), at = Array.from({ length: n }, () => []), Q = new Float64Array(n * 10), dead = new Uint8Array(m), gone = new Float32Array(n), P = new Float64Array(n * 3), edge = new Map(); cl.forEach((w, i) => P.set(w.p, i * 3));
  const cross = (a, b, c, o) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; return Math.hypot(o[0], o[1], o[2]); };
  const plane = (v, x, y, z, d) => { const o = v * 10; Q[o] += x * x; Q[o + 1] += x * y; Q[o + 2] += x * z; Q[o + 3] += y * y; Q[o + 4] += y * z; Q[o + 5] += z * z; Q[o + 6] += x * d; Q[o + 7] += y * d; Q[o + 8] += z * d; Q[o + 9] += d * d; }, N = [0, 0, 0], N2 = [0, 0, 0];
  for (let t = 0; t < m; t++) { if (t % 600 === 599) yield; const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; at[a].push(t); at[b].push(t); at[c].push(t); const L = cross(a, b, c, N); if (L < 1e-10) continue; const x = N[0] / L, y = N[1] / L, z = N[2] / L, d = x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]; for (const v of [a, b, c]) plane(v, x, y, z, d); for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = p < q ? p * n + q : q * n + p, e = edge.get(k); if (e) { e[0]++; if (e[1] * x + e[2] * y + e[3] * z < -0.5) e[4] = 1; } else edge.set(k, [1, x, y, z, 0]); } }
  yield; for (const [k, [c, x, y, z, fold]] of edge) if (c === 1 || fold) { const a = Math.floor(k / n), b = k % n, ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2]; let u = ey * z - ez * y, v = ez * x - ex * z, w = ex * y - ey * x; const L = Math.hypot(u, v, w) || 1; u /= L; v /= L; w /= L; const d = u * P[a * 3] + v * P[a * 3 + 1] + w * P[a * 3 + 2]; plane(a, u, v, w, d); plane(b, u, v, w, d); } // rims of open shells and of boards that have become a two-sided sheet hold their outline
  const q = new Float64Array(10), cost = (x, y, z) => x * x * q[0] + 2 * x * y * q[1] + 2 * x * z * q[2] + y * y * q[3] + 2 * y * z * q[4] + z * z * q[5] - 2 * (x * q[6] + y * q[7] + z * q[8]) + q[9], near = new Set(), old = [0, 0, 0];
  let work = 0; for (const share of [0.02, 0.15, 0.45, 1, 1]) for (let a = 0; a < n; a++) {
    if (to[a] !== a || !at[a].length) continue; again: for (let go = 0; go < 12; go++) {
      near.clear(); for (const t of at[a]) if (!dead[t]) for (let j = 0; j < 3; j++) { const v = tri[t * 3 + j]; if (v !== a) near.add(v); }
      for (const b of near) { if (b < a && go === 0 && share < 0.1) continue; if (!may(a, b)) continue; if (++work % 1500 === 1499) yield; for (let k = 0; k < 10; k++) q[k] = Q[a * 10 + k] + Q[b * 10 + k]; const lim = Math.min(cl[a].lim, cl[b].lim), max = lim * lim * share, mx = (P[a * 3] + P[b * 3]) / 2, my = (P[a * 3 + 1] + P[b * 3 + 1]) / 2, mz = (P[a * 3 + 2] + P[b * 3 + 2]) / 2, len = Math.hypot(P[a * 3] - mx, P[a * 3 + 1] - my, P[a * 3 + 2] - mz) * 2;
        const l = 0.003 * (q[0] + q[3] + q[5]) + 1e-9, A = q[0] + l, D = q[3] + l, F = q[5] + l, X = q[6] + l * mx, Y = q[7] + l * my, Z = q[8] + l * mz, c0 = D * F - q[4] * q[4], c1 = q[4] * q[2] - q[1] * F, c2 = q[1] * q[4] - q[2] * D, det = A * c0 + q[1] * c1 + q[2] * c2;
        let x = (c0 * X + c1 * Y + c2 * Z) / det, y = (c1 * X + (A * F - q[2] * q[2]) * Y + (q[1] * q[2] - A * q[4]) * Z) / det, z = (c2 * X + (q[1] * q[2] - A * q[4]) * Y + (A * D - q[1] * q[1]) * Z) / det; if (!(Math.hypot(x - mx, y - my, z - mz) < len * 0.8 + 1e-6)) { x = mx; y = my; z = mz; } if (cost(x, y, z) > max || slide && Math.max(gone[a] + Math.hypot(P[a * 3] - x, P[a * 3 + 1] - y, P[a * 3 + 2] - z), gone[b] + Math.hypot(P[b * 3] - x, P[b * 3 + 1] - y, P[b * 3 + 2] - z)) > Math.min(cl[a].slide || slide, cl[b].slide || slide)) continue;
        let shared = 0; for (const t of at[b]) if (!dead[t]) for (let j = 0; j < 3; j++) { const v = tri[t * 3 + j]; if (v !== b && v !== a && near.has(v)) shared++; } let both = 0; for (const t of at[a]) if (!dead[t] && (tri[t * 3] === b || tri[t * 3 + 1] === b || tri[t * 3 + 2] === b)) both++; if (shared > both * 2) continue; // two shells must not grow together
        const pa = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], pb = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]]; let ok = true; for (const [v, o] of [[a, b], [b, a]]) { for (const t of at[v]) { if (dead[t]) continue; const i = tri[t * 3], j = tri[t * 3 + 1], k = tri[t * 3 + 2]; if (i === o || j === o || k === o) continue; const L0 = cross(i, j, k, N); P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; const L1 = cross(i, j, k, N2); const s = v === a ? pa : pb; P[v * 3] = s[0]; P[v * 3 + 1] = s[1]; P[v * 3 + 2] = s[2]; if (L0 > 1e-9 && (L1 < 1e-8 || N[0] * N2[0] + N[1] * N2[1] + N[2] * N2[2] < 0.1 * L0 * L1)) { ok = false; break; } } if (!ok) break; } if (!ok) continue;
        gone[a] = Math.max(gone[a] + Math.hypot(P[a * 3] - x, P[a * 3 + 1] - y, P[a * 3 + 2] - z), gone[b] + Math.hypot(P[b * 3] - x, P[b * 3 + 1] - y, P[b * 3 + 2] - z)); P[a * 3] = x; P[a * 3 + 1] = y; P[a * 3 + 2] = z; for (let k = 0; k < 10; k++) Q[a * 10 + k] = q[k]; to[b] = a; cl[a].lim = lim; for (let k = 0; k < 3; k++) cl[a].n[k] += cl[b].n[k];
        for (const t of at[b]) { if (dead[t]) continue; for (let j = 0; j < 3; j++) if (tri[t * 3 + j] === b) tri[t * 3 + j] = a; const i = tri[t * 3], j = tri[t * 3 + 1], k = tri[t * 3 + 2]; if (i === j || j === k || i === k) dead[t] = 1; else at[a].push(t); } at[b] = []; at[a] = at[a].filter((t) => !dead[t]); continue again; }
      break;
    }
  }
  for (let i = 0; i < n; i++) { let j = i; while (to[j] !== j) j = to[j]; to[i] = j; } cl.forEach((w, i) => { if (to[i] === i) { w.p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; const L = Math.hypot(...w.n) || 1; w.n = w.n.map((v) => v / L); } }); return to;
}
/**
 * Lighter copy of a closed part: corners closer than eps fall together on the point that fits their faces best (a bevel becomes its edge, flat faces stay put).
 * away: leave out flat faces that point straight up (1) or down (-1), where the pass can never show them.
 * thin: leave labels, trims and other layers under 12 mm as they are, they would sink into what they lie on.
 * tight: the closer limits of the painted mesh; a cushion's line uses them too, so both move the same way and the line never comes through the cloth.
 * fit: metres a surface may move in a second pass, the edge collapse.
 * leaf: share of eps for open shells, petals and leaves: they have no body to lose.
 * low: pieces smaller than this go to the end (userData.cut = where they start); the low quality tier leaves that end out.
 * solids: boards of the same item; a face with all corners inside one of them is buried and left out.
 * dress: every corner keeps its own colour, normal and uv and only moves, for the painted mesh seen from afar.
 * A generator: it pauses now and then, large leaf clumps take a while. Works per connected piece; pieces with every side below `drop` are left out. ink: the two sides of a thin sheet stay apart, so the line keeps its direction.
 */
function* hullOf(g, eps, { drop = 0, ink = false, dress = false, away = 0, solids = NONE, push = 0.003, thin = false, low = 0, leaf = 1, tight = dress, fit = 0 } = {}) {
  const { P, S, n, at1, m, first, root, box6, Q } = weld(g); yield;
  for (const b of box6.values()) { const d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].sort((x, y) => x - y); b[6] = d[2] < drop ? 0 : Math.min(b[8] ? eps : eps * leaf, Math.max(d[1] * (tight ? 0.16 : 0.3), 1e-4), b[7] > 0.0025 ? b[7] * (tight ? 1.4 : 2) : 1, thin && d[0] < 0.0125 ? Math.max(1e-4, Math.min(d[0] * 0.5, b[7])) : 1, dress && d[0] > 1e-4 ? d[0] * 0.9 : 1); } // thin rods and boards keep their cross-section
  const K = dress && g.attributes.color?.array, grid = new Map(), cl = [], of = new Int32Array(m).fill(-1);
  for (let i = 0; i < m; i++) {
    if (i % 250 === 249) yield; const c = root(i), r = box6.get(c)[6]; if (!r) continue; const f = first[i] * 3, x = P[f], y = P[f + 1], z = P[f + 2]; let best = -1, bd = r * r;
    let mine = grid.get(c); if (!mine) grid.set(c, mine = []); if (r > 2e-4) for (const j of mine) { const w = cl[j], D = (w.x - x) ** 2 + (w.y - y) ** 2 + (w.z - z) ** 2; if (D < bd && (!ink || w.s0 * S[f] + w.s1 * S[f + 1] + w.s2 * S[f + 2] > 0.1) && (!K || Math.abs(K[f] - K[w.f]) + Math.abs(K[f + 1] - K[w.f + 1]) + Math.abs(K[f + 2] - K[w.f + 2]) < 0.3)) { bd = D; best = j; } }
    if (best < 0) { best = cl.length; cl.push({ f, c, x, y, z, s0: S[f], s1: S[f + 1], s2: S[f + 2], m: [0, 0, 0], n: [0, 0, 0], q: new Float64Array(10), k: 0, r }); mine.push(best); }
    const w = cl[best]; of[i] = best; w.k++; for (let k = 0; k < 3; k++) { w.m[k] += P[f + k]; w.n[k] += S[f + k]; } for (let k = 0; k < 10; k++) w.q[k] += Q[i * 10 + k];
  }
  yield; for (const w of cl) {
    const M = w.m.map((v) => v / w.k), q = w.q; w.p = M; if (w.k > 1) { const l = 0.004 * (q[0] + q[3] + q[5]) + 1e-12, a = q[0] + l, b = q[1], c = q[2], d = q[3] + l, e = q[4], f = q[5] + l, X = q[6] + l * M[0], Y = q[7] + l * M[1], Z = q[8] + l * M[2], A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, D = a * A + b * B + c * C;
      const o = [(A * X + B * Y + C * Z) / D, (B * X + (a * f - c * c) * Y + (b * c - a * e) * Z) / D, (C * X + (b * c - a * e) * Y + (a * d - b * b) * Z) / D], t = Math.hypot(o[0] - M[0], o[1] - M[1], o[2] - M[2]), k = t > w.r ? w.r / t : 1; if (Number.isFinite(t)) w.p = M.map((v, i) => v + (o[i] - v) * k); }
    const L = Math.hypot(...w.n); w.n = L > 1e-4 ? w.n.map((v) => v / L) : [w.s0, w.s1, w.s2];
  }
  const gone = (a, b, c) => { if (!away) return false; const p = cl[a].p, q = cl[b].p, t = cl[c].p, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = t[0] - p[0], vy = t[1] - p[1], vz = t[2] - p[2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; const L = Math.hypot(X, Y, Z) || 1; if (Y * away > 0.98 * L) return true; const k = push / L; near: for (const s of solids) { for (const w of [p, q, t]) { const x = w[0] + X * k, y = w[1] + Y * k, z = w[2] + Z * k, dx = Math.min(x - s[0], s[3] - x), dy = Math.min(y - s[1], s[4] - y), dz = Math.min(z - s[2], s[5] - z); if (dx < 0.001 || dy < 0.001 || dz < 0.001 || (dx < s[9]) + (dy < s[9]) + (dz < s[9]) > 1) continue near; } return true; } return false; };
  const off = new Uint8Array(n / 3); if (away) for (let i = 0; i < n; i += 3) { if (i % 6000 === 5997) yield; const a = of[at1[i]], b = of[at1[i + 1]], c = of[at1[i + 2]]; if (a >= 0 && a !== b && b !== c && a !== c && gone(a, b, c)) off[i / 3] = 1; } // judged before the collapse: a thin board that shrinks to a sheet would lie inside its own old box
  if (fit) { const tri = [], rough = ({ low: 1.8, medium: 1.3 }[quality.name] || 1) * (dress ? 1 : 1.6); /* lines and shadows show less than painted faces */ for (let i = 0; i < n; i += 3) { const a = of[at1[i]], b = of[at1[i + 1]], c = of[at1[i + 2]]; if (a >= 0 && a !== b && b !== c && a !== c) tri.push(a, b, c); }
    for (const w of cl) { const b = box6.get(w.c), d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].sort((x, y) => x - y); w.lim = Math.min(fit, d[1] * (dress ? 0.2 : 0.6), b[7] > 0.0025 ? b[7] * (dress ? 1.2 : 4) : dress && b[8] > 0 ? 0.0014 : 1); if (d[0] < 0.0125) w.lim = Math.min(w.lim, dress ? 0.0014 : 0.0022); else if (d[0] < 0.06 && d[1] > d[0] * 2) w.lim = Math.min(w.lim, isBox(b) ? d[0] * 0.3 : (0.001 + d[0] * 0.12) * rough); /* a board's two faces must never meet, or what lies on one shows through the other */ /* marks, labels and trims lie on a surface: they keep their shape, and so do the plates and trays that carry them */ }
    if (K) for (let i = 0; i < n; i++) { const c = of[at1[i]]; if (c < 0) continue; const w = cl[c], f = w.f, j = i * 3; if (Math.abs(K[j] - K[f]) + Math.abs(K[j + 1] - K[f + 1]) + Math.abs(K[j + 2] - K[f + 2]) > 0.12) { w.mix = true; w.slide = 0.012; w.lim = Math.min(w.lim, 0.0025 * rough); } } // on a border between two colours: such corners only join each other and hardly move, or a painted ring turns into a hexagon
    const to = yield* collapse(cl, tri, (a, b) => { const p = cl[a], q = cl[b]; return p.mix === q.mix && p.s0 * q.s0 + p.s1 * q.s1 + p.s2 * q.s2 > 0.1 && (!K || Math.abs(K[p.f] - K[q.f]) + Math.abs(K[p.f + 1] - K[q.f + 1]) + Math.abs(K[p.f + 2] - K[q.f + 2]) < 0.12); }, dress ? SLIDE : 0); for (let i = 0; i < m; i++) if (of[i] >= 0) of[i] = to[of[i]]; yield; }
  yield; const order = [], tail = []; for (let i = 0; i < n; i += 3) { const b = box6.get(root(at1[i])); (Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < low ? tail : order).push(i); } const half = order.length; order.push(...tail); let cut = 0;
  if (dress) { const keep = []; for (let w = 0; w < order.length; w++) { if (w % 700 === 699) yield; const i = order[w]; if (w === half) cut = keep.length; const a = of[at1[i]], b = of[at1[i + 1]], c = of[at1[i + 2]]; if (a >= 0 && a !== b && b !== c && a !== c && !off[i / 3]) keep.push(i, i + 1, i + 2); } if (!tail.length) cut = keep.length;
    yield; const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const s = a.itemSize, out = new a.array.constructor(keep.length * s); keep.forEach((i, j) => { if (k === 'position') out.set(cl[of[at1[i]]].p, j * 3); else for (let q = 0; q < s; q++) out[j * s + q] = a.array[i * s + q]; }); o.setAttribute(k, new THREE.BufferAttribute(out, s, a.normalized)); } o.userData.cut = cut; return o; }
  const pos = [], nor = [], seen = new Set(), add = (l) => { for (const j of l) { pos.push(...cl[j].p); nor.push(...cl[j].n); } }; for (let w = 0; w < order.length; w++) { if (w % 700 === 699) yield; const i = order[w]; if (w === half) cut = pos.length / 3; const a = of[at1[i]], b = of[at1[i + 1]], c = of[at1[i + 2]]; if (a < 0 || a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), z = cl.length, k = lo === a ? (a * z + b) * z + c : lo === b ? (b * z + c) * z + a : (c * z + a) * z + b; if (seen.has(k)) continue; seen.add(k); if (!off[i / 3]) add([a, b, c]); } if (!tail.length) cut = pos.length / 3;
  const o = new THREE.BufferGeometry(), nn = new Float32Array(nor); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); o.setAttribute('aSmooth', new THREE.BufferAttribute(nn, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nn.slice(), 3)); o.userData.cut = cut; return o;
}
/** The box-shaped pieces of a part, as [min, max]: what can bury a neighbour's faces. */
function isBox(b) { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; b[9] = 0.012 + 1.3 * Math.sqrt(Math.max(0, x * y * z - b[8]) / (2 * (x + y + z))); /* keep clear of the bevel, whose size follows from the volume it took */ return Math.min(x, y, z) > 0.012 && b[8] > 0.9 * x * y * z && b[8] <= 1.001 * x * y * z && b.walls.every(Number.isFinite); }
export function solidsOf(g) { return [...weld(g).box6.values()].filter((b) => isBox(b) && b[8] > 0.93 * (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]) && Math.min(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > 0.018); }
/**
 * Takes out the triangles of an item's still parts that nothing above the floor line can see: backs inside shelves, what stands behind jars, undersides of tops.
 * A small depth image from 16 sides at 2 heights decides; a triangle only goes if it lies clearly behind the image in all of them.
 * lines: far ink of the same parts, judged at its full drawn width. It shows its back faces and never hides anything itself.
 * With lines alone (the shadow hulls) they are measured against each other: the sun draws their back faces too, and it needs the outermost of those however deep they lie behind the item's visible side. The sun stays 0.44 to 0.90 high, within these views.
 */
/** 16 directions around an item, bit k = seen from azimuth k * SECTOR. A camera between k and k + 1 needs both, and for large faces one more on either side. */
const SECTOR = TAU / 16;
/** The same mask from the way the triangles face alone, for the near version. sign -1: ink, which shows its back faces. */
function facing(g, sign) {
  const P = g.attributes.position.array, m = P.length / 9, out = new Uint16Array(m), a = V(), b = V(); for (let t = 0; t < m; t++) { const i = t * 9; a.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]); b.set(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]); a.cross(b).normalize().multiplyScalar(sign); let k = 0; for (let v = 0; v < 16; v++) { const h = a.x * Math.sin(v * SECTOR) + a.z * Math.cos(v * SECTOR); if (h * 0.95 + a.y * 0.3 > -0.15 || h * 0.55 + a.y * 0.84 > -0.15) k |= 1 << v; } out[t] = k; }
  return out;
}
function* dropUnseen(solid, lines = []) {
  yield; if (!solid.length && !lines.length) return; const list = [...solid, ...lines], own = solid.reduce((a, g) => a + g.attributes.position.count, 0) / 3;
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), q = new Float32Array(n * 3), seen = new Uint16Array(n / 3), R = 64, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let o = 0; for (const g of list) { P.set(g.attributes.position.array, o); if (lines.includes(g)) { const S = g.attributes.aSmooth.array; for (let i = 0; i < S.length; i++) P[o + i] += S[i] * g.userData.wide; } o += g.attributes.position.array.length; }
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < b[k]) b[k] = P[i]; if (P[i] > b[k + 3]) b[k + 3] = P[i]; }
  const cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2, cz = (b[2] + b[5]) / 2, W = Math.ceil(Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * R) + 6, Z = new Float32Array(W * W), h = W / 2;
  const wide = !solid.length, open = (x, y, z) => { const u = Math.round(x), v = Math.round(y); if (!wide) return Z[v * W + u] < z + 0.012; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (Z[(v + j) * W + u + i] < z + 0.012) return true; return false; }; // shadows: the neighbours too, a gap there lets the sun through
  for (let view = 0; view < 32; view++) {
    const bit = 1 << view % 16, a = view % 16 * SECTOR, el = view < 16 ? 0.42 : 0.86, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(el), ce = Math.cos(el); Z.fill(-1e9);
    for (let i = 0; i < P.length; i += 3) { const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz, f = x * sa + z * ca; if (i % 18000 === 17997) yield; q[i] = (x * ca - z * sa) * R + h; q[i + 1] = (y * ce - f * se) * R + h; q[i + 2] = f * ce + y * se; }
    for (let pass = 0; pass < 2; pass++) { yield; for (let t = 0, i = 0; i < q.length; t++, i += 9) {
      if (t % 900 === 899) yield; const f = t < own ? 0 : 3; if (pass ? seen[t] & bit : f && solid.length) continue; /* a line turns its back to us: read it the other way round */ const ax = q[i], ay = q[i + 1], bx = q[i + 3 + f], by = q[i + 4 + f], dx = q[i + 6 - f], dy = q[i + 7 - f], A = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); if (A <= 0) continue; const az = q[i + 2], bz = q[i + 5 + f], dz = q[i + 8 - f];
      if (pass && (open(ax, ay, az) || open(bx, by, bz) || open(dx, dy, dz) || open((ax + bx + dx) / 3, (ay + by + dy) / 3, (az + bz + dz) / 3))) { seen[t] |= bit; continue; }
      const x1 = Math.max(ax, bx, dx), y0 = Math.ceil(Math.min(ay, by, dy)), y1 = Math.max(ay, by, dy), x0 = Math.ceil(Math.min(ax, bx, dx)), gx = ((bz - az) * (dy - ay) - (dz - az) * (by - ay)) / A, gy = ((dz - az) * (bx - ax) - (bz - az) * (dx - ax)) / A;
      row: for (let v = y0; v <= y1; v++) for (let u = x0; u <= x1; u++) { if ((bx - u) * (dy - v) - (by - v) * (dx - u) < 0 || (dx - u) * (ay - v) - (dy - v) * (ax - u) < 0 || (ax - u) * (by - v) - (ay - v) * (bx - u) < 0) continue; const z = az + gx * (u - ax) + gy * (v - ay); if (pass) { if (open(u, v, z)) { seen[t] |= bit; break row; } } else if (z > Z[v * W + u]) Z[v * W + u] = z; }
    } }
  }
  let t = 0; for (const g of list) { yield; const m = g.attributes.position.count / 3, keep = []; for (let i = 0; i < m; i++) if (seen[t + i]) keep.push(i); t += m; const c0 = (g.userData.cut ?? m * 3) / 3; let c1 = 0; while (c1 < keep.length && keep[c1] < c0) c1++; g.userData.cut = c1 * 3; g.userData.mask = Uint16Array.from(keep, (i) => seen[t - m + i]); if (keep.length === m) continue; for (const [k, a] of Object.entries(g.attributes)) { const s = a.itemSize * 3, out = new a.array.constructor(keep.length * s); keep.forEach((i, j) => out.set(a.array.subarray(i * s, i * s + s), j * s)); g.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); } }
}
/** Versions of one mesh in one geometry: [near, far] or, for the ink, [near, far, shadow]. The draw range picks one right before each draw, so there is no extra mesh or draw call. */
export function versions(lists, total = lists.length) { // total: entries to publish; missing ones repeat the near one, so readers of vers never meet a gap (userData.near marks that)
  const size = (l) => l.reduce((a, q) => a + q.attributes.position.count, 0), all = []; let at = 0;
  const vers = lists.map((l) => { const head = [], tail = []; for (const g of l) { const n = g.attributes.position.count, c = g.userData.cut ?? n; if (c >= n) head.push(g); else { if (c) head.push(part(g, [0, c])); tail.push(part(g, [c, n - c])); } } const a = size(head), n = a + size(tail), r = [at, n, a]; at += n; all.push(...head, ...tail); return r; });
  const g = mergeGeometries(all); if (vers.length < total) { g.userData.near = true; while (vers.length < total) vers.push(vers[0]); } g.userData.vers = vers; g.setDrawRange(vers[0][0], vers[0][1]); return g;
}
/** How far (metres) the edge collapse may move a surface: about two pixels' worth of summed error at play distance, in practice under one. The lower tiers draw fewer pixels and take more. Read when a model is built. */
const fitOf = (food) => (food ? 0.006 : { low: 0.03, medium: 0.024 }[quality.name] || 0.02), SLIDE = 0.05;
const FAR = 170, _b = new THREE.Vector3(), _sz = new THREE.Vector2(), _im = new THREE.Matrix4(); // pixels per metre below which the far version is drawn (the usual play distance is 90 to 150)
const inks = new Map(); /** the shared ink material without its own thinning hook, which would sort all versions into one; the uniforms stay the same objects */
function inkOf(m) { let c = inks.get(m); if (!c) { c = m.clone(); c.uniforms = m.uniforms; c.onBeforeRender = () => {}; inks.set(m, c); } return c; }
const _d = new THREE.Vector3(), toView = (m, g, cam, out) => out.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(_im.copy(m.matrixWorld).invert()).sub(g.boundingBox.getCenter(_b)), toSun = (m, sc, out) => { out.setFromMatrixColumn(sc.matrixWorld, 2).transformDirection(_im.copy(m.matrixWorld).invert()); return out; };
const pxPerM = (r, cam, d) => Math.min(1080, r.getSize(_sz).y) * cam.projectionMatrix.elements[5] / (2 * Math.max(d, 0.01));
export function pickVersion(m, T) {
  let now = true, side = -1, lit = -1; const far = (r, cam, g) => { let d = 1; if (!cam.projectionMatrix.elements[15]) { _b.setFromMatrixPosition(cam.matrixWorld); if (m.isSkinnedMesh) d = m.boundingSphere.distanceToPoint(_b); else d = g.boundingBox.distanceToPoint(_b.applyMatrix4(_im.copy(m.matrixWorld).invert())); }
    return (now = pxPerM(r, cam, d) < FAR * (now ? 1.06 : 0.94)); }; // a little slack both ways, so a resting camera never flickers between the two
  const weak = () => quality.name === 'low', pick = (g, i, k, cut) => { const S = g.userData.sect, v = S && k >= 0 ? S[i][k] : g.userData.vers[i]; g.setDrawRange(v[0], v[cut ? 2 : 1]); };
  m.onBeforeRender = (r, scene, cam, g) => { if (!g.userData.vers) return; const f = far(r, cam, g), i = weak() || f ? 1 : 0; if (g.userData.sect) { toView(m, g, cam, _d); side = cam.projectionMatrix.elements[15] ? -1 : sectorOf(_d.x, _d.y, _d.z, side); } pick(g, i, side, weak() && (f || m.userData.isOutline)); /* low: no small parts at play distance, no small lines at all */ if (i && g.userData.near && T?.grow && m.userData.isOutline && (T.shown = (T.shown || 0) + 1) > 5) wants.add(T); };
  m.onBeforeShadow = (r, o, cam, sc, g) => { const l = g.userData.vers; if (!l) return; if (g.userData.sect && sc.isOrthographicCamera) { toSun(m, sc, _d); lit = sectorOf(_d.x, _d.y, _d.z, lit); } else lit = -1; pick(g, weak() || far(r, cam, g) ? l.length - 1 : 0, lit, weak()); }; // close up the fine line hull casts the shadow, small jars included
}
/**
 * The same choice for many items merged into one mesh, each on its own: near or far, its sector, and whether it is in the picture at all. src: [{ g: geometry of the item, at: its matrix, box: world box }], places from joinVersions.
 * The index holds one stretch for the camera and one for the sun; each is written again only when an item changes its choice.
 */
export function pickMany(m, src, places) {
  const g = m.geometry, V3 = g.userData.vers, last = V3.length - 1, inv = src.map((q) => q.at.clone().invert()), mid = src.map((q) => q.box.getCenter(new THREE.Vector3())), own = src.map((q) => q.g.boundingBox.getCenter(new THREE.Vector3()));
  const sects = src.map((q) => (!g.userData.near && q.g.userData.sect ? { sect: q.g.userData.sect, I: q.g.index.array } : null)); // as they were when this mesh was merged: a model may take over richer buffers while the old mesh is still up
  const full = (i, v) => places[v][i][1], capM = src.reduce((a, q, i) => a + Math.max(full(i, 0), full(i, Math.min(1, last))), 0), capS = src.reduce((a, q, i) => a + Math.max(full(i, 0), full(i, last)), 0), ix = new Uint32Array(capM + (m.castShadow ? capS : 0)), index = new THREE.BufferAttribute(ix, 1); index.setUsage(THREE.DynamicDrawUsage); g.setIndex(index);
  const state = () => ({ key: new Int32Array(src.length).fill(-9), want: new Int32Array(src.length), side: new Int8Array(src.length).fill(-1), n: 0 }), eye = state(), sun = state(), near = new Uint8Array(src.length), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  const write = (S, base) => { let same = true; for (let i = 0; i < src.length; i++) if (S.key[i] !== S.want[i]) { same = false; S.key[i] = S.want[i]; } if (same) return; let at = base; // key: -1 = not in the picture, else version * 64 + (sector + 1) * 2 + small parts left out
    for (let i = 0; i < src.length; i++) { const w = S.key[i]; if (w < 0) continue; const v = w >> 6, k = ((w & 63) >> 1) - 1, cut = w & 1, [a, c, big, h, t] = places[v][i], q = sects[i]; if (k >= 0 && q) { const [s, n, b] = q.sect[v][k], I = q.I, e = s + (cut ? b : n), dh = h - a, dt = t - a - big; for (let j = s; j < s + b; j++) ix[at++] = I[j] + dh; for (let j = s + b; j < e; j++) ix[at++] = I[j] + dt; } else { for (let j = 0; j < big; j++) ix[at++] = h + j; if (!cut) for (let j = 0; j < c - big; j++) ix[at++] = t + j; } }
    S.n = at - base; index.addUpdateRange(base, S.n); index.needsUpdate = true; };
  const nearer = (i, r, cam) => { const d = src[i].box.distanceToPoint(_b.setFromMatrixPosition(cam.matrixWorld)); return (near[i] = pxPerM(r, cam, d) < FAR * (near[i] ? 0.94 : 1.06) ? 0 : 1); }, weak = () => quality.name === 'low';
  m.onBeforeRender = (r, scene, cam) => { fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const low = weak(); for (let i = 0; i < src.length; i++) { if (!fr.intersectsBox(src[i].box)) { eye.want[i] = -1; continue; } const close = nearer(i, r, cam), v = low || !close ? Math.min(1, last) : 0; _d.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv[i]).sub(own[i]); const k = (eye.side[i] = sectorOf(_d.x, _d.y, _d.z, eye.side[i])); eye.want[i] = v * 64 + (k + 1) * 2 + (low && (!close || m.userData.isOutline) ? 1 : 0); } write(eye, 0); g.setDrawRange(0, eye.n); };
  m.onBeforeShadow = (r, o, cam, sc) => { const low = weak(); for (let i = 0; i < src.length; i++) { const v = low || !nearer(i, r, cam) ? last : 0; _d.setFromMatrixColumn(sc.matrixWorld, 2).transformDirection(inv[i]); const k = (sun.side[i] = sectorOf(_d.x, _d.y, _d.z, sun.side[i])); sun.want[i] = v * 64 + (k + 1) * 2 + (low ? 1 : 0); } write(sun, capM); g.setDrawRange(capM, sun.n); };
}
const wants = new Set(), after = new Set(); let job = null, rested = 0; /** Screenshot tool only (manual=1): far versions are built with the model, so pictures and counts do not depend on the machine's speed; live=1 keeps the game's way. */
export const AT_ONCE = /[?&]manual=1/.test(globalThis.location?.search || '') && !/[?&]live=1/.test(location.search);
/** Works on the waiting far versions for about 3 ms a frame (a sixth of the time when frames are slower), so a new item never holds up a frame. Called by every item's update; growOne(Infinity) finishes all of it at once. */
export function growOne(ms = 0) {
  if (!job && !wants.size && !after.size) return; const t0 = performance.now(); if (!ms) { if (t0 - rested < 8) return; ms = Math.min(40, Math.max(3, (t0 - rested) / 6)); }
  do { if (!job) { let next; for (const T of wants) { wants.delete(T); next = T.grow?.(); if (next) break; } if (!next) for (const f of after) { after.delete(f); next = f(); break; } if (!next) break; job = next; } if (job.next().done) job = null; } while (performance.now() - t0 < ms);
  rested = performance.now();
}
/** Queues templates; done(), a generator, runs once the queue is empty. Returns a function that calls it off. */
export function growLater(list, done) { for (const T of list) if (T?.grow) wants.add(T); if (done && (job || wants.size)) after.add(done); return () => after.delete(done); }
/** Takes over the richer buffers of the same model, in place: every instance shares these geometries. */
export function graft(T, F) {
  for (const set of ['still', 'skin']) { const to = [...T[set].ms.map((m) => m.geo), T[set].ink], from = [...F[set].ms.map((m) => m.geo), F[set].ink]; to.forEach((g, i) => { if (!g) return; g.dispose(); for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); for (const [k, a] of Object.entries(from[i].attributes)) g.setAttribute(k, a); g.setIndex(from[i].index); g.userData.vers = from[i].userData.vers; g.userData.sect = from[i].userData.sect; delete g.userData.near; g.setDrawRange(...g.userData.vers[0]); }); }
  return T;
}
/** versions() in small steps, without the detour over copies. lists: per version the pieces as [geometry, start, count, how many of them come first (the rest is what the low tier leaves out)]. */
export function* joinVersions(lists, total = lists.length) {
  const g0 = lists[0][0][0], ks = Object.keys(g0.attributes), vers = [], jobs = [], places = []; let at = 0;
  for (const l of lists) { const from = at, pl = l.map(([, a, c, big = c]) => [a, c, big, 0, 0]); l.forEach(([g, a, c, big = c], j) => { pl[j][3] = at; if (big) { jobs.push([g, a, big, at]); at += big; } }); const mid = at; l.forEach(([g, a, c, big = c], j) => { pl[j][4] = at; if (c > big) { jobs.push([g, a + big, c - big, at]); at += c - big; } }); places.push(pl); vers.push([from, at - from, mid - from]); }
  const o = new THREE.BufferGeometry(), mask = lists[0].concat(...lists.slice(1)).some(([g]) => g.userData.mask) ? new Uint16Array(at / 3).fill(65535) : null, out = ks.map((k) => { const a = g0.attributes[k]; return new a.array.constructor(at * a.itemSize); }); yield;
  for (const [g, a, c, to] of jobs) { ks.forEach((k, i) => { const q = g.attributes[k], z = q.itemSize; out[i].set(q.array.subarray(a * z, (a + c) * z), to * z); }); if (mask && g.userData.mask) mask.set(g.userData.mask.subarray(a / 3, (a + c) / 3), to / 3); yield; }
  o.userData.places = places; if (mask) o.userData.mask = mask; ks.forEach((k, i) => { const q = g0.attributes[k]; o.setAttribute(k, new THREE.BufferAttribute(out[i], q.itemSize, q.normalized)); }); if (vers.length < total) o.userData.near = true; while (vers.length < total) { vers.push(vers[0]); places.push(places[0]); } o.userData.vers = vers; o.setDrawRange(vers[0][0], vers[0][1]); return o;
}
/**
 * Index lists per direction: userData.sect[version][k] = [start, count, cut] in the index, for a viewer in sector k. The index begins with every corner in order, so `vers` means the same with and without it.
 * It is what the camera cannot see in any case (far sides, backs of shelves, what stands behind jars): no part gets coarser by it.
 */
export function* sectors(o) {
  const { mask, vers } = o.userData, n = o.attributes.position.count; delete o.userData.places; if (!mask) return o; const lists = [], sect = [], P = o.attributes.position.array, small = new Uint8Array(n / 3); let at = n;
  for (let t = 0; t < small.length; t++) { const i = t * 9, e = (a, b) => Math.hypot(P[i + a] - P[i + b], P[i + a + 1] - P[i + b + 1], P[i + a + 2] - P[i + b + 2]); small[t] = Math.max(e(0, 3), e(3, 6), e(6, 0)) < 0.13 ? 1 : 0; if (t % 6000 === 5999) yield; } // seen only from a little beyond the sector, such a small face is less than a pixel wide
  for (const [s, c, cut] of vers) { const row = []; for (let k = 0; k < 16; k++) { const ring = (b, w) => ((b << w) | (b << w >> 16)) & 65535, wide = ring(15, (k + 15) % 16), slim = ring(3, k), l = []; let big = 0; for (let i = s; i < s + c; i += 3) { if (i === s + cut) big = l.length; if (mask[i / 3] & (small[i / 3] ? slim : wide)) l.push(i, i + 1, i + 2); } if (cut >= c) big = l.length; row.push([at, l.length, big]); lists.push([at, l]); at += l.length; if (k % 4 === 3) yield; } sect.push(row); }
  const ix = new (n > 65535 ? Uint32Array : Uint16Array)(at); for (let i = 0; i < n; i++) ix[i] = i; for (const [a, l] of lists) ix.set(l, a); o.setIndex(new THREE.BufferAttribute(ix, 1)); o.userData.sect = sect; delete o.userData.mask; return o;
}
/** Direction (x, y, z) seen from the item as a sector, or -1 when it is steeper or flatter than the masks were made for. was: the sector in use, kept while it still fits. */
export function sectorOf(x, y, z, was = -1) { const h = Math.hypot(x, z), e = Math.atan2(y, h); if (e < 0.25 || e > 1.12) return -1; const a = Math.atan2(x, z) / SECTOR; if (was >= 0) { let d = (a - was - 0.5 + 40) % 16 - 8; if (Math.abs(d) < 0.62) return was; } return (Math.floor(a) + 16) % 16; }
export function part(g, [start, count, cut]) { const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const s = a.itemSize; o.setAttribute(k, new THREE.BufferAttribute(a.array.slice(start * s, (start + count) * s), s, a.normalized)); } if (cut !== undefined) o.userData.cut = cut; return o; }
// ---------- builder ----------
const NOINK = new Set(['spr', 'glow', 'fire', 'flame', 'warm', 'sheen', 'glass', 'pane', 'tintglass', 'rug', 'cut']);
/* root.casts = true while adding: small parts that stand alone on a lit surface (a vase on a table) keep their shadow at any distance */
export class Builder {
  constructor(name = 'root', parent = null, pos = [0, 0, 0]) { this.name = name; this.parent = parent; this.pos = pos; this.b = new Map(); this.ink = []; this.nodes = parent ? parent.nodes : []; this.root = parent ? parent.root : this; this.X = null; if (!parent) { this.anchors = {}; this.setup = []; } this.nodes.push(this); }
  /** Everything added inside fn is transformed by (x,y,z,rx,ry,rz,s). */
  group(tr, fn) { const old = this.X; const m = new THREE.Matrix4().compose(V(tr[0] || 0, tr[1] || 0, tr[2] || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(tr[3] || 0, tr[4] || 0, tr[5] || 0)), Array.isArray(tr[6]) ? V(...tr[6]) : V(1, 1, 1).multiplyScalar(tr[6] ?? 1)); this.X = old ? old.clone().multiply(m) : m; fn(this); this.X = old; return this; }
  add(mat, g, c = '#ffffff', x, y, z, rx, ry, rz, s, o = {}) {
    if (this.root.lit && /^(cel|shine|wood|cloth)$/.test(mat)) mat = 'lit'; if (Array.isArray(g)) g = join(g); if (o.ao || o.fn) paint(g, c, o); else paint(g, c);
    if (x !== undefined || rx) at(g, x, y, z, rx, ry, rz, s); if (this.X) { g.applyMatrix4(this.X); if (this.X.determinant() < 0) flip(g); xs(g, this.X); }
    const k = mat.split(':')[0]; if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(g); if ((!NOINK.has(k) || o.ink) && o.ink !== false) this.ink.push(g); if (this.root.casts) g.userData.cast = true; return g;
  }
  w(g, c, ...a) { return this.add('wood', g, c, ...a); } c(g, c, ...a) { return this.add('cel', g, c, ...a); } m(g, c, ...a) { return this.add('shine', g, c, ...a); } f(g, c, ...a) { return this.add('cloth', g, c, ...a); }
  l(g, c, ...a) { return this.add('leaf', g, c, ...a); } s(g, c, ...a) { return this.add('stone', g, c, ...a); }
  /** detail without ink line */
  d(g, c, x, y, z, rx, ry, rz, s) { return this.add('cel', g, c, x, y, z, rx, ry, rz, s, { ink: false }); }
  /** ink and shadow only: one hull around parts that were added with ink: false */
  hull(g, x = 0, y = 0, z = 0) { at(g, x, y, z); if (this.X) { g.applyMatrix4(this.X); if (this.X.determinant() < 0) flip(g); xs(g, this.X); } this.ink.push(g); }
  node(name, x = 0, y = 0, z = 0) { return new Builder(name, this, [x, y, z]); }
  /** This node only ever leans a little, so what faces away from the viewer can be left out as on the still parts. */
  leans() { this.sways = true; return this; }
  anchor(k, x, y, z, rot) { const A = this.root.anchors; if (k === 'seat' || k === 'surface') (A[k] ||= []).push(k === 'seat' ? { pos: V(x, y, z), rotY: rot || 0 } : V(x, y, z)); else A[k] = k === 'work' || k === 'queue' ? { pos: V(x, y, z), rotY: rot || 0 } : V(x, y, z); return this; }
  /** fn(nodes, group) -> update(dt, t, env); runs once per instance */
  anim(fn) { this.root.setup.push(fn); return this; }
  /** One mesh per material for the still root, one skinned mesh per material for all moving nodes together. whole: the root moves along in the skin too (items that are never baked). */
  compile(...a) { let q, T; const it = this.steps(...a); do { T = q?.value || T; q = it.next(); } while (!q.done); return graft(T, q.value); }
  /** The same in small steps, for work spread over many frames: the first one yields the finished model without its light versions, the rest works those out and returns a model with all of them, ready for graft(). */
  * steps(inkW = 0.72, whole = false, hangs = false) {
    const fin = (g) => { g.userData.shared = true; g.computeBoundingBox(); g.computeBoundingSphere(); return g; }, still = new Map(), skin = new Map(), inkS = [[], [], []], inkM = [[], [], []], fixed = [], lines = [], casts = [], fine = inkW < 0.6 ? 0.45 : 1, fit = fitOf(fine < 1), size = new THREE.Box3(), at0 = {}, alone = this.nodes.length < 2, parts = [];
    const view = (g, keys) => { const q = new THREE.BufferGeometry(); for (const k of keys) q.setAttribute(k, g.attributes[k]); return q; };
    const put = (p, g, l) => { if (p.moves) { const c = g.attributes.position.count, a = new Uint8Array(c * 4), w = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { a[i * 4] = p.bone; w[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.userData.o = p.o; } l.push(g); };
    const join1 = (l, mat) => { const g = versions(l.slice(0, 1), l.length); l = l[0]; if (l[0].userData.o) { const b = new THREE.Box3(), q = new THREE.Box3(); for (const x of l) { x.computeBoundingBox(); b.union(q.copy(x.boundingBox).translate(V(...x.userData.o))); } g.userData.shared = true; g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); } else fin(g); return { mat, geo: g }; };
    const T = { anchors: this.anchors, setup: this.setup, inkW, nodes: this.nodes.map((n) => ({ name: n.name, parent: n.parent?.name, pos: n.pos })) };
    // first the parts as they are
    for (const [bone, n] of this.nodes.entries()) {
      const up = n.parent ? at0[n.parent.name] : [0, 0, 0], o = at0[n.name] = n.pos.map((v, i) => v + up[i]), p = { bone, o, moves: !alone && (whole || n !== this), root: n === this, sway: n.sways, ink: n.ink, mats: [...n.b] }; parts.push(p);
      for (const g of n.ink) { smooth(g); g.computeBoundingBox(); size.union(g.boundingBox); const q = view(g, ['position', 'aSmooth', 'normal']); if (p.root || p.sway) q.userData.face = -1; put(p, q, (p.moves ? inkM : inkS)[0]); }
      for (const [mat, l] of n.b) { const k = SURF[mat] ? 'cel' : mat, to = p.moves ? skin : still; if (!to.has(k)) to.set(k, [[], []]); for (const g of l) { if (SURF[mat]) surface(g, mat); const q = view(g, Object.keys(g.attributes).filter((a) => a !== 'aSmooth')); if ((p.root || p.sway) && !NOINK.has(k.split(':')[0])) q.userData.face = 1; put(p, q, to.get(k)[0]); } }
      n.b = new Map(); n.ink = [];
    }
    const near = (m, ink) => ({ ms: [...m].map(([k, l]) => join1(l, k)), ink: ink[0].length ? join1(ink).geo : null }); yield { ...T, still: near(still, inkS), skin: near(skin, inkM) };
    // then their light versions
    const drop = Math.min(hangs ? 0.05 : 0.085, (hangs ? 0.1 : 0.16) * Math.max(...size.getSize(V()).toArray())); // what is too small to throw a readable shadow
    for (const p of parts) {
      const solids = []; for (const [mat, l] of p.mats) if (!NOINK.has(mat.split(':')[0])) for (const g of l) { smooth(g); yield; weld(g); yield; solids.push(...solidsOf(g)); }
      for (const g of p.ink) { const to = p.moves ? inkM : inkS; for (const i of [1, 2]) { const q = i === 1 ? yield* hullOf(g, (g.userData.soft ? 0.018 : 0.044) * (fine + 1) / 2, { ink: true, tight: !!g.userData.soft, leaf: hangs ? 0.5 : 1, drop: 0.06 * fine, away: 1, solids, push: 0.02, low: 0.5 * fine, fit: fit * 1.35 }) : yield* hullOf(g, (g.userData.cast ? 0.02 : hangs ? 0.032 : 0.042) * fine, { drop: g.userData.cast ? 0.03 : drop, away: 1, solids, low: 0.5 * fine, leaf: 0.35, fit: fit * 0.7 }); if (q.attributes.position.count) { put(p, q, to[i]); if (p.root) { q.userData.wide = i === 1 ? 0.016 : 0; (i === 1 ? lines : casts).push(q); } else if (p.sway) q.userData.mask = facing(q, -1); } yield; } }
      for (const [mat, l] of p.mats) { const k = SURF[mat] ? 'cel' : mat, to = p.moves ? skin : still; for (const g of l) { const solid = !NOINK.has(k.split(':')[0]), far = solid ? yield* hullOf(g, (k === 'cel' || k === 'cloth' ? 0.018 : 0.013) * (fine + 1) / 2, { ink: true, dress: true, drop: 0.012 * fine, away: -1, solids, thin: mat !== 'leaf', low: mat === 'leaf' || mat === 'cloth' || mat === 'rug' ? 0 : 0.02 * fine, fit: mat === 'leaf' ? fit * 0.25 : fit }) : g.clone(); far.deleteAttribute('aSmooth'); if (far.attributes.position.count) { put(p, far, to.get(k)[1]); if (solid && p.root) fixed.push(far); else if (solid && p.sway) far.userData.mask = facing(far, 1); } yield; } }
    }
    if (fixed.length && fine === 1) { yield* dropUnseen(fixed, lines); yield* dropUnseen(NONE, casts); }
    for (const l of [inkS[0], inkM[0], ...[...still.values(), ...skin.values()].map((v) => v[0])]) for (const g of l) if (g.userData.face) { g.userData.mask = facing(g, g.userData.face); yield; }
    const all = function* (m, ink) { const ms = []; for (const [k, l] of m) { yield; const u = joinVersions(l.map((v) => v.map((g) => [g, 0, g.attributes.position.count, g.userData.cut]))); ms.push({ mat: k, geo: yield* sectors(yield* u) }); } return { ms, ink: ink[0].length ? yield* sectors(yield* joinVersions(ink.map((v) => v.map((g) => [g, 0, g.attributes.position.count, g.userData.cut])))) : null }; };
    return { ...T, still: yield* all(still, inkS), skin: yield* all(skin, inkM) };
  }
}
/** The moving nodes of one item act as rigid bones. Geometry is stored in node space, so the bone matrix is simply the node's world matrix; hidden nodes are parked far below the floor. */
class Rig extends THREE.Skeleton {
  constructor(bones) { super(bones, bones.map(() => new THREE.Matrix4())); this.on = new Uint8Array(bones.length).fill(2); }
  update() {
    const M = this.boneMatrices; let ch = false;
    for (let i = 0; i < this.bones.length; i++) {
      let o = this.bones[i], v = 1; while (o && !o.userData.type) { if (!o.visible) { v = 0; break; } o = o.parent; } const j = i * 16;
      if (!v) { if (this.on[i]) { for (let k = 0; k < 16; k++) M[j + k] = k % 5 ? 0 : 1e-3; M[j + 13] = -500; M[j + 15] = 1; ch = true; } } else { const e = this.bones[i].matrixWorld.elements; for (let k = 0; k < 16; k++) if (M[j + k] !== Math.fround(e[k])) { M[j + k] = e[k]; ch = true; } }
      this.on[i] = v;
    }
    if (ch && this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}
const _dummy = new THREE.Mesh(), _id = new THREE.Matrix4(), UNLIT = new Set(['glow', 'fire', 'flame', 'warm', 'sheen', 'glass', 'pane', 'lit']);
/** Instantiates a compiled template: geometry and materials shared. nodes.root.userData.parts[kind] = the mesh that carries the moving parts of that kind. */
export function instantiate(T) {
  const nodes = {}, root = new THREE.Group(), stat = [], parts = {}; for (const n of T.nodes) { const g = new THREE.Group(); g.name = n.name; g.position.set(...n.pos); (n.parent ? nodes[n.parent] : root).add(g); nodes[n.name] = g; }
  let rig = null; const build = (S, skinned) => {
    const make = (geo, mat) => { if (!skinned) { const m = new THREE.Mesh(geo, mat); pickVersion(m, T); nodes.root.add(m); stat.push(m); return m; } rig ||= new Rig(T.nodes.map((n) => nodes[n.name])); const m = new THREE.SkinnedMesh(geo, mat); pickVersion(m, T); m.bind(rig, _id); m.boundingBox = geo.boundingBox.clone(); m.boundingSphere = geo.boundingSphere.clone(); m.boundingSphere.radius += 0.35; root.add(m); return m; };
    let inked = null; if (S.ink) { _dummy.geometry = S.ink; const o = addOutline(_dummy, { width: T.inkW, color: 0x33202a }); if (o) { o.removeFromParent(); inked = make(S.ink, inkOf(o.material)); inked.name = 'ink'; inked.userData.isOutline = true; inked.raycast = () => {}; inked.castShadow = true; inked.receiveShadow = false; inked.material.shadowSide = THREE.BackSide; } }
    for (const { mat, geo } of S.ms) { const m = make(geo, material(mat)), k = mat.split(':')[0]; m.name = mat; m.castShadow = !inked && !NOINK.has(k); m.receiveShadow = !UNLIT.has(k); if (k === 'glass' || k === 'pane' || k === 'tintglass' || k === 'warm') m.renderOrder = 2; if (k === 'sheen') m.renderOrder = 3; if (skinned) parts[k] = m; }
  };
  build(T.still, false); build(T.skin, true); nodes.root.userData.parts = parts; if (rig) root.addEventListener('removed', () => rig.dispose()); // the small bone texture goes with the item and comes back when it is shown again
  root.userData.nodes = nodes; root.userData.static = stat; return { root, nodes };
}
