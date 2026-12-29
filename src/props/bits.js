// Reusable hand-made bits: crockery, jars, books, baskets, pots, flowers, cabinets. All draw into a Builder.
import { THREE, geo, PI, TAU, box, lathe, tube, slab, pillow, ball, leaf, leaflet, clump, join, at, paint, rnd, pick, col, mixc, dark, light, circleShape, crease, flicker } from './pk.js';
import { CELL } from './paint.js';
import { isWood } from './catalog.js';
/** [top, frame] for a two-tone piece: pale top on dark legs, or a timber top on a painted frame */
export const two = (c, c2) => (isWood(c) ? [c, frameOf(c)] : [isWood(c2) ? c2 : light(c, 0.3), dark(c, 0.06)]);
export const frameOf = (c) => { const k = col(c); return k.r * 0.3 + k.g * 0.6 + k.b * 0.1 > 0.36 ? mixc(c, '#5b3230', 0.8) : dark(c, 0.3); };
export const BRASS = '#e2a93c', COPPER = '#d98a55', IRON = '#54495a', STEEL = '#b9c0c6', CREAM = '#f7e8c8', WALNUT = '#8a5535', HONEY = '#efb566', LEAF = ['#5d9a3c', '#79b04a', '#4a8540', '#94c058'], INK = '#33202a';
export const JAM = ['#c8412f', '#e08a2e', '#8b3352', '#d9b23c', '#7f9d52', '#b3543a', '#e2674f', '#5b7f5a'];
export const POTTERY = ['#2f9c8f', '#d98b86', '#4e7da0', '#e0ab3f', '#b9513d', '#f3e3c2', '#94ae78'];

/** Flat art panel facing +z, centred. cell = atlas rect. */
export function panel(w, h, cell = [0, 0, 1, 1], seg = 1) {
  const g = new THREE.PlaneGeometry(w, h, seg, 1).toNonIndexed(), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, cell[0] + uv.getX(i) * (cell[2] - cell[0]), cell[1] + uv.getY(i) * (cell[3] - cell[1]));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); return g;
}
export function disc(r, cell, seg = 20) { const g = new THREE.CircleGeometry(r, seg).toNonIndexed(), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, cell[0] + uv.getX(i) * (cell[2] - cell[0]), cell[1] + uv.getY(i) * (cell[3] - cell[1])); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); return g; }
export const art = (b, g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => b.add('art:atlas', g, '#ffffff', x, y, z, rx, ry, rz, s, { ink: false });
export const T = (b, x, y, z, fn, ry = 0, s = 1, rx = 0, rz = 0) => b.group([x, y, z, rx, ry, rz, s], fn);

// ---------- crockery ----------
export function plate(b, x, y, z, r, c = CREAM, rim = '#3f9a92', o = {}) { b.m(lathe([[0, 0, c], [r * 0.55, 0], [r * 0.62, 0.012], [r, 0.035, rim], [r * 0.985, 0.047, rim], [r * 0.84, 0.032, c], [r * 0.8, 0.029, o.ring || c], [r * 0.72, 0.025, c], [r * 0.55, 0.014], [0, 0.014]], o.seg ?? 16), '#fff', x, y, z, o.rx || 0, o.ry || 0, o.rz || 0); }
/** plate standing up on a shelf, painted face toward +z */
/** plate standing on a shelf. pat: 0 rings, 1 dotted rim, 2 painted flower, 3 glazed with a pale star */
export function plateUp(b, x, y, z, r, c, rim, lean = -0.2, pat = 0) {
  const back = [[0, 0, dark(c, 0.15)], [r * 0.6, 0], [r, 0.03, rim], [r * 0.98, 0.045, rim]], P = [[...back, [r * 0.8, 0.03, c], [r * 0.5, 0.022, rim], [r * 0.42, 0.02, c], [r * 0.16, 0.02, rim], [0, 0.02]], [...back, [r * 0.93, 0.042, c], [r * 0.6, 0.02, c], [0, 0.02]], [...back, [r * 0.84, 0.033, c], [r * 0.6, 0.02, c], [0, 0.02]], [[0, 0, dark(c, 0.15)], [r * 0.6, 0], [r, 0.03, c], [r * 0.98, 0.045, c], [r * 0.9, 0.038, rim], [r * 0.6, 0.02, light(rim, 0.15)], [0, 0.02]]][pat];
  b.group([x, y + r, z, PI / 2 + lean, 0, 0], () => { b.m(lathe(P, 12), '#fff'); const dab = (X, Z, h, s, sz, a, k) => b.d(slab(circleShape(s, 7), 0.004, { b: 0 }), k, X, h, Z, -PI / 2, 0, a, [1, sz, 1]);
    if (pat === 1) for (let i = 0; i < 9; i++) { const a = i * TAU / 9; dab(Math.sin(a) * r * 0.76, Math.cos(a) * r * 0.76, 0.036, r * 0.095, 1, 0, rim); } if (pat === 1) dab(0, 0, 0.024, r * 0.22, 1, 0, rim);
    if (pat === 2) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; dab(Math.sin(a) * r * 0.3, Math.cos(a) * r * 0.3, 0.024, r * 0.2, 1, 0, rim); } dab(0, 0, 0.028, r * 0.14, 1, 0, '#f0b83c'); }
    if (pat === 3) b.d(slab(Array.from({ length: 10 }, (_, i) => { const q = i * PI / 5, k = r * (i % 2 ? 0.22 : 0.48); return [Math.sin(q) * k, Math.cos(q) * k]; }), 0.004, { b: 0 }), c, 0, 0.024, 0, -PI / 2, 0, 0); });
}
export function bowl(b, x, y, z, r, c, rim = CREAM, inside = CREAM, h = r * 0.62) { b.m(lathe([[0, 0, c], [r * 0.42, 0], [r * 0.45, h * 0.12], [r * 0.82, h * 0.5], [r, h, rim], [r * 0.93, h * 1.02, inside], [r * 0.72, h * 0.5], [0, h * 0.2]], 14), '#fff', x, y, z); }
export function mug(b, x, y, z, s = 1, c = '#3f9a92', o = {}) { b.group([x, y, z, o.rx || 0, o.ry || 0, 0, s], () => { b.m(lathe([[0, 0, c], [0.045, 0], [0.052, 0.012], [0.05, 0.05, o.band || c], [0.052, 0.075, c], [0.056, 0.105, CREAM], [0.048, 0.105, '#6b3b2a'], [0.044, 0.088], [0, 0.088]], 10), '#fff'); b.m(tube([[0.048, 0.088, 0], [0.085, 0.08, 0], [0.082, 0.04, 0], [0.046, 0.03, 0]], 0.011, { rad: 5, seg: 6, open: true }), c); }); }
export function cupStack(b, x, y, z, n, c, s = 1) { for (let i = 0; i < n; i++) b.m(lathe([[0, 0, c], [0.028, 0], [0.05, 0.03], [0.055, 0.055, CREAM], [0.047, 0.055, dark(c, 0.2)], [0, 0.02]], 9), '#fff', x + rnd(-0.004, 0.004), y + i * 0.032 * s, z, 0, 0, 0, s); }

export function jar(b, x, y, z, o = {}) {
  const r = o.r ?? 0.06, h = o.h ?? 0.15, c = o.c ?? pick(JAM), lid = o.lid ?? pick(['#f3e3c2', '#c4473c', '#3f9a92', '#e0ab3f', '#d98b86']);
  b.m(lathe([[0, 0, dark(c, 0.25)], [r * 0.9, 0], [r, h * 0.12, c], [r, h * 0.62, light(c, 0.55)], [r, h * 0.7, '#dfe9df'], [r * 0.72, h * 0.84]], 9), '#fff', x, y, z);
  if (o.cloth ?? rnd() < 0.6) b.c(lathe([[r * 0.72, h * 0.8, dark(lid, 0.15)], [r * 1.12, h * 0.78, lid], [r * 0.78, h * 0.96, light(lid, 0.2)], [0, h * 1.03]], 9), '#fff', x, y, z); else b.m(lathe([[r * 0.8, h * 0.82, dark(lid, 0.2)], [r * 0.84, h * 0.82, lid], [r * 0.84, h * 0.98, light(lid, 0.25)], [0, h]], 9), '#fff', x, y, z);
  if (o.label) b.d(box(r * 1.1, h * 0.26, 0.008, { b: 0.002 }), CREAM, x, y + h * 0.25, z + r * 0.98);
}
export function bottle(b, x, y, z, o = {}) { const r = o.r ?? 0.045, h = o.h ?? 0.26, c = o.c ?? pick(['#4d7f55', '#a34a35', '#3f7f8f', '#c98a35']), k = '#c79a63'; b.m(lathe([[0, 0, dark(c, 0.3)], [r, 0.005], [r * 1.02, h * 0.1, c], [r, h * 0.24, o.label ?? CREAM], [r, h * 0.42, c], [r * 0.98, h * 0.55, light(c, 0.25)], [r * 0.36, h * 0.74, c], [r * 0.36, h * 0.9, dark(c, 0.2)], [r * 0.44, h * 0.92, k], [r * 0.34, h], [0, h]], 9), '#fff', x, y, z, o.rx || 0, 0, o.rz || 0); }
export function tin(b, x, y, z, w, h, c, band = CREAM) { b.m(box(w, h, w, { b: 0.012 }), c, x, y, z); b.d(box(w * 0.62, h * 0.4, 0.006, { b: 0.002 }), band, x, y + h * 0.28, z + w / 2 + 0.002); b.m(lathe([[w * 0.32, 0], [w * 0.36, 0.01], [w * 0.36, h * 0.12], [0, h * 0.16]], 9), light(c, 0.3), x, y + h, z); }
export function book(b, x, y, z, w, h, d, c, o = {}) { // standing, spine toward +z
  b.group([x, y, z, o.rx || 0, o.ry || 0, o.rz || 0], () => { b.c(box(w, h, d, { b: 0.008, wonk: 0.002, edge: 1.15 }), c); b.d(box(w * 0.7, h * 0.08, d * 0.9, { b: 0 }), '#f3e4c2', 0, h * 0.935, -d * 0.02); b.d(box(w * 1.03, h * 0.05, 0.01, { b: 0 }), light(c, 0.55), 0, h * 0.76, d / 2); b.d(box(w * 1.03, h * 0.05, 0.01, { b: 0 }), light(c, 0.55), 0, h * 0.18, d / 2); }); }
export const BOOKS = ['#b9513d', '#3f7f8a', '#e0ab3f', '#80506f', '#6f8f5a', '#41608a', '#f0dcb4', '#c9734a', '#2f5f5a', '#a83f4a'];
/** fills a shelf span with books (and a gap filler) */
export function bookRow(b, x0, x1, y, z, h = 0.24, d = 0.17) { let x = x0; while (x < x1 - 0.03) { const w = rnd(0.046, 0.08), hh = h * rnd(0.74, 1); if (x + w > x1) break; const lean = rnd() < 0.1 && x > x0 + 0.05 ? 0.16 : 0; book(b, x + w / 2 + (lean ? 0.02 : 0), y, z + rnd(-0.01, 0.012), w, hh, d, pick(BOOKS), { rz: lean }); x += w + (lean ? 0.045 : 0.003); } }
export function bookPile(b, x, y, z, n = 3, s = 1) { for (let i = 0; i < n; i++) { const c = pick(BOOKS), h = rnd(0.032, 0.055) * s; b.group([x + rnd(-0.01, 0.01), y, z + rnd(-0.01, 0.01), 0, rnd(-0.5, 0.5), 0], () => { b.c(box(0.22 * s, h, 0.16 * s, { b: 0.007 }), c); b.d(box(0.21 * s, h * 0.6, 0.165 * s, { b: 0.002 }), '#f6e8c8', 0.006, h * 0.2, 0.002); }); y += h; } return y; }
export function candle(b, x, y, z, h = 0.12, r = 0.022, c = '#fdeec8') { b.c(lathe([[0, 0], [r * 1.25, 0], [r * 1.05, h * 0.16], [r, h * 0.94], [r * 0.6, h], [0, h * 0.95]], 8), c, x, y, z); flame(b, x, y + h * 0.98, z, r * 1.5); }
export function flame(b, x, y, z, s = 0.03) { b.add('flame', flicker(lathe([[0, 0, '#ff9a3a'], [s * 0.72, s * 0.8, '#ffd05a'], [s * 0.6, s * 1.7, '#ffe493'], [s * 0.25, s * 2.8, '#ffb043'], [0, s * 3.7, '#ff8a2a']], 8), s * 3.7, s * 0.6), '#fff', x, y, z); }
export function sack(b, x, y, z, s = 1, c = '#e6d2a8', o = {}) { const w = 0.4 * s, h = 0.46 * s; b.f(pillow(w, h, w * 0.82, { e: 0.75, ev: 0.55, nu: 14, nv: 8, fn: (p) => { const t = p.y / h + 0.5; if (t > 0.8) { p.x *= 0.78; p.z *= 0.78; } if (t < 0.3) { p.x *= 1.1; p.z *= 1.1; } p.x += Math.sin(p.y * 24 + p.z * 9) * 0.008 * s; } }), c, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, 1, { ao: 0.35 });
  if (o.open) { b.f(lathe([[w * 0.36, 0, light(c, 0.2)], [w * 0.47, 0.05 * s], [w * 0.4, 0.09 * s, dark(c, 0.15)], [w * 0.36, 0.05 * s]], 12), '#fff', x, y + h * 0.86, z); b.c(pillow(w * 0.72, 0.1 * s, w * 0.72, { e: 1, nu: 10, nv: 4 }), o.fill || '#fff6e4', x, y + h * 0.86, z); }
  else { b.f(lathe([[w * 0.2, 0, c], [w * 0.1, 0.05 * s, o.tie || '#b9513d'], [w * 0.1, 0.075 * s, light(c, 0.15)], [w * 0.26, 0.15 * s, dark(c, 0.2)], [0, 0.1 * s]], 9, { flute: 0.1 }), '#fff', x, y + h * 0.93, z, 0, 0, o.rz || 0); }
  if (o.mark) b.d(slab(circleShape(0.075 * s, 12), 0.01, { b: 0 }), o.mark, x, y + h * 0.5, z + w * 0.43, -0.06); }
/** woven basket via alternating flutes + rope rim */
export function basket(b, x, y, z, r, h, c = '#cd9a55', o = {}) { const rt = r * (o.flare ?? 1.15), n = o.rows ?? 5, pr = [[0, 0, dark(c, 0.3)], [r * 0.95, 0]], seg = o.seg ?? 16; for (let i = 0; i < n; i++) { const t = i / n, t1 = (i + 0.5) / n, bl = Math.sin(t * PI) * 0.06; const q = (k) => (r + (rt - r) * k) * (1 + bl); pr.push([q(t), h * t + 0.004, i % 2 ? c : mixc(c, '#7a4a30', 0.22)], [q(t1) * 1.05, h * t1]); }
  pr.push([rt * 1.0, h, light(c, 0.15)], [rt * 1.08, h + 0.015], [rt * 1.04, h + 0.04], [rt * 0.92, h + 0.03, dark(c, 0.35)], [r * 0.8, h * 0.4, dark(c, 0.5)], [0, h * 0.35]); b.w(lathe(pr, seg, { crease: 1.4 }), '#fff', x, y, z, 0, 0, 0, 1);
  for (let i = 0; i < seg; i += 2) { const a = (i / seg) * TAU + 0.15; b.d(box(0.016, h * 0.96, 0.012, { b: 0.004 }), light(c, 0.22), x + Math.sin(a) * (r + rt) * 0.525, y, z + Math.cos(a) * (r + rt) * 0.525, Math.atan2(rt - r, h) * Math.cos(a), a, 0); }
  if (o.handle) b.w(tube(Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * PI; return [Math.cos(a) * rt, h + Math.sin(a) * h * o.handle, 0]; }), 0.018, { rad: 6, seg: 12 }), c, x, y, z); }
// ---------- food decor ----------
export function loaf(b, x, y, z, s = 1, ry = 0, c = '#d08a42') { b.group([x, y, z, 0, ry, 0, s], () => { b.c(pillow(0.26, 0.13, 0.15, { e: 0.8, ev: 0.75, fn: (p) => { p.x *= 1 - Math.abs(p.z) * 0.5; } }), c); for (let i = -1; i <= 1; i++) b.d(pillow(0.03, 0.02, 0.11, { nu: 6, nv: 3 }), '#f8dca0', i * 0.065, 0.115, 0, 0, 0.45, 0); }); }
export function baguette(b, x, y, z, L = 0.5, rx = 0, rz = 0, c = '#d89a4c', R = 0.034) { b.group([x, y, z, rx, 0, rz], () => { b.c(tube([[0, 0, 0], [0.008, L * 0.5, 0], [0, L, 0]], (t) => R * (0.55 + 0.45 * Math.sin(PI * Math.min(1, 0.12 + t * 0.8))), { seg: 6, rad: 7, cap: 1.2 }), c); for (let i = 1; i < 5; i++) b.d(pillow(R * 1.47, R * 0.65, 0.014, { nu: 6, nv: 3, center: true }), '#fae0a6', 0, L * i / 5, R * 0.91, 0, 0, 0.7); }); }
export function apple(b, x, y, z, r = 0.05, c = '#d4412f') { b.m(ball(r, { sy: 0.9, nu: 9, nv: 6, fn: (p) => { const d = Math.hypot(p.x, p.z) / r; if (d < 0.5 && p.y > 0) p.y -= r * 0.25 * (1 - d * 2); } }), c, x, y + r * 0.9, z); b.d(tube([[0, 0, 0], [0.008, r * 0.6, 0]], 0.007, { rad: 4, seg: 1 }), '#5a3a28', x, y + r * 1.5, z); }
export function mushroom(b, x, y, z, s = 1, c = '#c9503f') { b.c(lathe([[0, 0, CREAM], [0.03, 0], [0.024, 0.06, '#efdcb8'], [0.06, 0.06, c], [0.066, 0.075], [0.045, 0.11], [0, 0.125]], 9), '#fff', x, y, z, 0, 0, 0, s); }
// ---------- plants ----------
export function potProfile(r, h, c, band, style = 0) { return style === 1 ? [[0, 0, dark(c, 0.3)], [r * 0.62, 0], [r * 0.66, 0.02, c], [r * 0.98, h * 0.34, band], [r * 1.02, h * 0.46, c], [r * 0.96, h * 0.66], [r * 0.7, h * 0.86, band], [r * 0.7, h * 0.91, c], [r * 0.88, h, light(c, 0.2)], [r * 0.76, h, dark(c, 0.4)], [r * 0.66, h * 0.88, '#5b3b2c'], [0, h * 0.88]] : [[0, 0, dark(c, 0.3)], [r * 0.66, 0], [r * 0.7, 0.015, c], [r * 0.82, h * 0.4, band], [r * 0.86, h * 0.54, c], [r * 0.92, h * 0.76, dark(c, 0.12)], [r * 1.04, h * 0.77, light(c, 0.08)], [r * 1.06, h * 0.97, light(c, 0.25)], [r * 0.98, h, dark(c, 0.35)], [r * 0.86, h * 0.93, '#5b3b2c'], [0, h * 0.95]]; }
export function pot(b, x, y, z, r, h, c, band = '#efd9ab', o = {}) { b.m(lathe(potProfile(r, h, c, o.plain ? c : band, o.style || 0), o.seg ?? 17), '#fff', x, y, z); if (o.saucer) b.m(lathe([[0, 0, dark(c, 0.2)], [r * 0.95, 0], [r * 1.12, 0.03, c], [r * 1.0, 0.035, dark(c, 0.2)], [0, 0.02]], 17), '#fff', x, y, z);
  if (o.motif) for (let i = 0; i < o.motif; i++) { const a = (i / o.motif) * TAU + 0.3; const q = r * 0.86; b.d(slab([[0, 0.05], [0.035, 0], [0, -0.05], [-0.035, 0]], 0.014, { b: 0.003 }), o.motifC || dark(c, 0.3), x + Math.sin(a) * q, y + h * 0.47, z + Math.cos(a) * q, 0, a, 0, r * 4.5); } }
export function flower(b, x, y, z, r, c, o = {}) { // small faceted flower facing up, tilted
  const list = daisyGeo(r, o.n ?? 5, o.w ?? 0.85);
  b.group([x, y, z, o.rx || 0, o.ry || 0, o.rz || 0], () => { b.l(list, c); b.l(ball(r * 0.3, { nu: 6, nv: 4, sy: 0.7 }), o.eye || '#f0b83c', 0, r * 0.12, 0); }); }
export const daisyGeo = (r, n = 5, w = 0.85, tilt = 1.1) => join(Array.from({ length: n }, (_, i) => at(at(leaflet(r, r * w, 0.2), 0, 0, 0, tilt, 0, 0), 0, 0, 0, 0, i * TAU / n, 0)));
/** scatter flowers over an ellipsoid shell */
export function flowerShell(b, cx, cy, cz, rx, ry, rz, n, r, cols, o = {}) { const up = new THREE.Vector3(0, 1, 0), e = new THREE.Euler(), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * (1 - (o.low ?? -0.3)), a = i * 2.4 + rnd(0, 0.6), s = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s), k = (o.on ? o.on(d.x, d.y, d.z) : 0.94) * rnd(0.97, 1.03); e.setFromQuaternion(q.setFromUnitVectors(up, d)); if (o.on) b.group([cx + d.x * rx * k, cy + d.y * ry * k, cz + d.z * rz * k, e.x, e.y, e.z], () => { for (let j = 0; j < 3; j++) b.l(at(leaf(r * 1.9, r * 1.1, { seg: 2, bend: 0.25 }), 0, 0, 0, 1.75, 0, 0), o.leaf || '#4f8f40', 0, -0.008, 0, 0, j * 2.1 + i, 0); }); flower(b, cx + d.x * rx * k, cy + d.y * ry * k, cz + d.z * rz * k, r * rnd(0.8, 1.2), pick(cols), { rx: e.x, ry: e.y, rz: e.z, ...o }); } }
/** a hanging vine of leaflets along a path */
export function vine(b, pts, n, L = 0.09, cols = LEAF, stem = '#5f7f3f') { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); b.l(tube(pts, 0.009, { rad: 4, seg: pts.length * 2 }), stem); for (let i = 0; i < n; i++) { const p = cv.getPointAt((i + 0.5) / n), a = i * 2.4 + rnd(-0.4, 0.4); b.l(leaflet(L * rnd(0.75, 1.2), L * 0.78, 0.25), pick(cols), p.x, p.y, p.z, rnd(1.2, 2.1), a, 0); } }
// ---------- joinery ----------
/** turned leg between y0..y1 */
export const legProfile = (h, r, k = 0) => [[[0, 0], [r * 0.6, 0], [r * 0.75, h * 0.03], [r * 0.6, h * 0.08], [r * 0.95, h * 0.3], [r * 1.05, h * 0.5], [r * 0.7, h * 0.66], [r * 1.0, h * 0.7], [r * 0.7, h * 0.745], [r * 0.95, h * 0.78], [r * 1.05, h], [0, h]], [[0, 0], [r * 0.9, 0], [r, h * 0.05], [r * 0.6, h * 0.14], [r * 0.9, h * 0.22], [r * 0.62, h * 0.3], [r * 1.1, h * 0.55], [r * 0.7, h * 0.8], [r, h * 0.88], [r, h], [0, h]]][k];
export const leg = (h, r = 0.035, k = 0, seg = 8) => lathe(legProfile(h, r, k), seg, { uvrot: true });
/** board top from planks running along x */
export function planks(b, w, h, d, c, y, n = 3, o = {}) {
  const g = d / n, B = o.b ?? 0.014; for (let i = 0; i < n; i++) { const q = box(w + rnd(-0.012, 0.006) * (o.even ? 0 : 1), h, g + 0.002, { b: B, wonk: 0.001 }), P = q.attributes.position, C = q.attributes.color; // boards touch: the seam is a shaded groove about 3 cm wide, not a slit thinner than a pixel
    for (let j = 0; j < P.count; j++) { const z = P.getZ(j); if (C.getX(j) > 1.1 && ((z > 0 && i < n - 1) || (z < 0 && i > 0)) && Math.abs(P.getX(j)) < w / 2 - B * 0.5) C.setXYZ(j, 0.6, 0.55, 0.58); } b.w(q, mixc(c, i % 2 ? '#6b3a2e' : '#fff0c8', rnd(0.0, 0.14)), o.x || 0, y, (o.z || 0) + (i - (n - 1) / 2) * g, 0, 0, 0, 1, { ink: false }); }
  b.hull(box(w, h, d, { b: B, wonk: 0.002 }), o.x || 0, y, o.z || 0);
}
export function knob(b, x, y, z, r = 0.02, c = BRASS) { b.m(lathe([[0, 0], [r * 0.5, 0], [r * 0.45, r * 0.5], [r, r * 0.9], [r * 0.8, r * 1.7], [0, r * 1.9]], 8), c, x, y, z, PI / 2, 0, 0); }
export function pull(b, x, y, z, w = 0.12, c = BRASS) { b.m(tube([[-w / 2, 0, 0], [-w * 0.42, -0.012, 0.03], [w * 0.42, -0.012, 0.03], [w / 2, 0, 0]], 0.0115, { rad: 5, seg: 8 }), c, x, y, z); }
/** raised-panel door/drawer front facing +z, base at y */
export function front(b, x, y, z, w, h, c, o = {}) { b.w(box(w, h, 0.035, { b: 0.01 }), c, x, y, z); if (h > 0.16 && !o.flat) { b.w(box(w - 0.1, h - 0.1, 0.022, { b: 0.014, edge: 1.4 }), o.inset || mixc(c, '#fff0cc', 0.14), x, y + 0.05, z + 0.02); b.d(box(w - 0.084, 0.012, 0.012, { b: 0.002 }), dark(c, 0.4), x, y + h - 0.052, z + 0.014); } if (o.pull) pull(b, x, y + h / 2, z + 0.02, Math.min(0.16, w * 0.4)); else if (o.knob !== undefined) knob(b, x + o.knob * (w / 2 - 0.045), y + h * (o.ky ?? 0.62), z + 0.022, 0.021); }
/** A marble vein lying on a top: one broad, wandering band across the slab, soft because its edges take the stone's own colour, tapering to nothing at both ends. */
export function veins(b, x, y, z, L, w, c, base) {
  const n = 7, k = new THREE.Color(c), k0 = new THREE.Color(base), ph = rnd(0, 6), pos = [], cc = [], P = (i, s) => { const t = i / n, q = w * 0.5 * Math.sin(Math.PI * t) ** 0.7 * (0.75 + 0.35 * Math.sin(t * 9 + ph)); return [(t - 0.5) * L * 0.5 + 0.035 * Math.sin(t * 7 + ph) + s * q, 0, (0.5 - t) * L + s * q * 0.5, s]; };
  for (let i = 0; i < n; i++) for (const s of [-1, 0]) for (const v of [P(i, s), P(i, s + 1), P(i + 1, s + 1), P(i, s), P(i + 1, s + 1), P(i + 1, s)]) { pos.push(v[0], v[1], v[2]); (v[3] ? k0 : k).toArray(cc, cc.length); }
  b.add('stone', geo(pos, pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), new Array(pos.length / 3 * 2).fill(0), cc), '#fff', x, y, z, 0, 0, 0, 1, { ink: false });
}
/**
 * Counter / station base. w,d footprint; layout: array of columns [{w, rows:[{h, t:'door'|'drawer'|'open'|'panel', k}]}]; top: 'plank'|'marble'|'tile'|'none'
 */
export function cabinet(b, W, colors, o = {}) {
  const [c, c2] = colors, H = o.h ?? 0.95, th = 0.075, D = o.d ?? 0.8, w = W - 0.05, bh = H - th - 0.08, zf = D / 2;
  b.w(box(w - 0.1, 0.09, D - 0.1, { b: 0.01 }), dark(c, 0.55)); // recessed plinth
  b.w(box(w - 0.04, bh, D - 0.05, { b: 0.012, grain: 'y' }), dark(c, 0.16), 0, 0.08, -0.01, 0, 0, 0, 1, { ao: 0.35 });
  for (const s of [-1, 1]) { b.w(box(0.075, bh + 0.02, 0.075, { b: 0.014 }), c, s * (w / 2 - 0.0375), 0.07, zf - 0.035); b.w(box(0.075, bh + 0.02, 0.075, { b: 0.014 }), c, s * (w / 2 - 0.0375), 0.07, -zf + 0.035); // stiles
    b.m(ball(0.042, { sy: 0.7, nu: 8, nv: 5 }), dark(c2, 0.2), s * (w / 2 - 0.05), 0.035, zf - 0.05); // bun feet
    b.w(box(0.03, bh - 0.16, D - 0.24, { b: 0.012, grain: 'y' }), mixc(c, '#fff0cc', 0.1), s * (w / 2 - 0.022), 0.16, 0); }
  b.w(box(w - 0.14, 0.06, 0.05, { b: 0.01 }), c, 0, H - th - 0.065, zf - 0.028); b.w(box(w - 0.14, 0.05, 0.05, { b: 0.01 }), c, 0, 0.08, zf - 0.028);
  const cols = o.cols || (W > 1.5 ? [{ t: 'door', k: 0.9 }, { t: 'drawers' }, { t: 'drawers' }, { t: 'door', k: -0.9 }] : [{ t: 'door', k: 0.9 }, { t: 'door', k: -0.9 }]), iw = (w - 0.17) / cols.length, y0 = 0.135, fh = H - th - 0.07 - y0;
  cols.forEach((q, i) => { const x = -((w - 0.17) / 2) + iw * (i + 0.5), ww = iw - 0.012; if (q.t === 'door') front(b, x, y0, zf - 0.012, ww, fh, c, { knob: q.k ?? 0.9, inset: o.inset }); else if (q.t === 'drawers') { const n = q.n || 3; for (let j = 0; j < n; j++) front(b, x, y0 + (fh / n) * j, zf - 0.012, ww, fh / n - 0.01, j % 2 ? mixc(c, '#fff0cc', 0.05) : c, { flat: true, pull: true }); } else if (q.t === 'open') { b.d(box(ww, fh, 0.02, { b: 0.002 }), dark(c, 0.72), x, y0, zf - 0.03); b.w(box(ww, 0.03, 0.12, { b: 0.006 }), light(c, 0.1), x, y0 + fh * 0.48, zf - 0.02); for (const [yy, n] of [[y0 + 0.005, 0], [y0 + fh * 0.48 + 0.03, 1]]) b.group([x, yy, zf - 0.02, 0, 0, 0, [1, 1, 0.4]], () => { const m = Math.max(2, Math.floor(ww / 0.125)); for (let j = 0; j < m; j++) { const X = (j - (m - 1) / 2) * ww / m; if ((j + n) % 3 === 0) bowl(b, X, 0, 0, 0.058, pick(POTTERY)), bowl(b, X, 0.03, 0, 0.056, pick(POTTERY)); else if ((j + n) % 3 === 1) jar(b, X, 0, 0, { r: 0.05, h: rnd(0.15, 0.2) }); else tin(b, X, 0, 0, 0.1, rnd(0.12, 0.18), pick(POTTERY)); } }); } });
  topSlab(b, W, D, H, th, o.top || 'plank', c2, o);
}
export function topSlab(b, W, D, H, th, kind, c2, o = {}) {
  const TD = Math.min(0.94, D + 0.12), y = H - th;
  if (kind === 'marble') { b.s(box(W - 0.005, th, TD, { b: 0.022, edge: 1.12 }), '#fbeee4', 0, y, 0); for (let i = 0; i < W; i++) veins(b, i + 0.5 - W / 2 + rnd(-0.06, 0.06), H + 0.0012, 0.03, 0.74, 0.07, '#e3cdca', '#fbeee4'); }
  else if (kind === 'tile') { b.w(box(W - 0.005, th, TD, { b: 0.016 }), c2, 0, y, 0); const n = Math.round(W / 0.16), m = 5, gx = (W - 0.08) / n, gz = (TD - 0.08) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.m(box(gx - 0.012, 0.014, gz - 0.012, { b: 0.005, wonk: 0.002 }), (i + j) % 2 ? mixc('#fbf0d8', '#d8c8a8', rnd(0, 0.5)) : mixc(o.tile || '#3f9a92', '#ffffff', rnd(0, 0.25)), -W / 2 + 0.04 + gx * (i + 0.5), H - 0.006, -TD / 2 + 0.04 + gz * (j + 0.5)); }
  else if (kind !== 'none') { planks(b, W - 0.004, th, TD, c2, y, 3, { even: true, b: 0.018 }); }
}
/** gingham/linen towel as folded static cloth, hanging over a rail facing +z */
export function towel(b, x, y, z, w, h, c, stripe = '#c4473c') { b.f(box(w, h, 0.022, { b: 0.01, wonk: 0.012 }), c, x, y - h, z + 0.016); b.f(box(w * 0.97, h * 0.72, 0.02, { b: 0.009, wonk: 0.01 }), dark(c, 0.12), x + 0.005, y - h * 0.72, z - 0.016); b.f(box(w, 0.03, 0.05, { b: 0.012 }), c, x, y - 0.015, z); for (const k of [0.12, 0.2]) b.d(box(w * 0.985, 0.02, 0.012, { b: 0.002 }), stripe, x, y - h + h * k, z + 0.024); }
/** coiled wire/rope ring in xy or xz plane */
export const ring = (r, t, o = {}) => tube(Array.from({ length: o.n ?? 12 }, (_, i) => { const a = (i / (o.n ?? 12)) * TAU; return o.flat ? [Math.cos(a) * r, 0, Math.sin(a) * r] : [Math.cos(a) * r, Math.sin(a) * r, 0]; }), t, { closed: true, seg: o.seg ?? 18, rad: o.rad ?? 5 });
export function gauge(b, x, y, z, r = 0.05, c = BRASS) { b.m(lathe([[0, 0], [r, 0], [r * 1.12, r * 0.25], [r * 1.02, r * 0.55, light(c, 0.2)], [r * 0.86, r * 0.5]], 14), c, x, y, z, PI / 2, 0, 0); art(b, disc(r * 0.88, CELL.gauge, 14), x, y, z + r * 0.5); }
export { CELL, leaf, leaflet, clump, circleShape };
/** curved board: profile extruded; used for shaped backs */
export const heart = (s) => Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * TAU; return [s * 0.0625 * 16 * Math.sin(t) ** 3, s * 0.0625 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
