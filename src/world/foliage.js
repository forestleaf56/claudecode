// Leafy volumes from layered leaf-cluster cards, grass tufts, ivy, hedges. All foliage shares one atlas material.
import * as THREE from 'three';
import { Geo, V, beamTo, col, rng, vary, pipe } from './kitw.js';
import { cellUV } from './sprites.js';
import { quality } from '../core/quality.js';
const CAM = V(Math.sin(0.5) * 0.81, 0.58, Math.cos(0.5) * 0.81).normalize(), SUN = V(-0.42, 0.75, 0.5).normalize();
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* palettes: [deep shade, body, sunlit tip] for spring, summer, autumn, winter */
const P = {
  oak: [['#3f6b34', '#79ab3c', '#cbe065'], ['#27552f', '#4f8f36', '#a4c94c'], ['#7a2f20', '#cc6a26', '#f4b740'], ['#55585c', '#8a8f8c', '#dfe6ea']],
  lime: [['#4c7a34', '#93bf45', '#e0ec7c'], ['#33692f', '#6ba43a', '#bcd94e'], ['#8a4a1c', '#e09a2c', '#fbd95c'], ['#55585c', '#8a8f8c', '#dfe6ea']],
  teal: [['#235a4c', '#468f66', '#9ccf86'], ['#1f4f47', '#3a7d59', '#85bb6c'], ['#6b2a2a', '#b34a30', '#ee8d3d'], ['#55585c', '#8a8f8c', '#dfe6ea']],
  cherry: [['#a85878', '#f2a6bd', '#ffe9ea'], ['#2f5f30', '#5b9438', '#a9cd55'], ['#852a2c', '#d5522f', '#f79a45'], ['#55585c', '#8a8f8c', '#dfe6ea']],
  hedge: [['#2f5c30', '#5c9138', '#a5c950'], ['#234f2c', '#45803a', '#8fba4c'], ['#4c4a22', '#8a7f2f', '#cfae45'], ['#3a5145', '#66806a', '#dde7e8']],
  ivy: [['#28553a', '#4a8a45', '#93bf5a'], ['#214c35', '#3c7a3f', '#80b04f'], ['#6b2420', '#b5452c', '#e98a3c'], ['#364d42', '#5b7564', '#cfdcdc']],
  pine: [['#1c4640', '#35705a', '#7bab74'], ['#1c4640', '#35705a', '#7bab74'], ['#1c4640', '#35705a', '#7bab74'], ['#24504c', '#4b8076', '#e4eef2']],
  indoor: [['#2c6038', '#4f9446', '#a2cf5e'], ['#2c6038', '#4f9446', '#a2cf5e'], ['#2c6038', '#4f9446', '#a2cf5e'], ['#2c6038', '#4f9446', '#a2cf5e']],
};
const PL = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.map((q) => q.map(lin))]));
export const pal = (name, season) => PL[name][season];
/** One textured card. n = shading normal, face = direction the card faces, wind = sway weight at the top. */
export function card(G, x, y, z, w, h, cell, { face = CAM, n = face, roll = 0, c = [1, 1, 1], c0 = c, wind = 0.1, w0 = wind, flip = false, base = false } = {}) {
  const f = face, up = Math.abs(f.y) > 0.98 ? V(0, 0, -1) : V(0, 1, 0), rx = V(0, 0, 0).crossVectors(up, f).normalize(), uy = V(0, 0, 0).crossVectors(f, rx).normalize(), cs = Math.cos(roll), sn = Math.sin(roll);
  const ax = [(rx.x * cs + uy.x * sn) * w / 2, (rx.y * cs + uy.y * sn) * w / 2, (rx.z * cs + uy.z * sn) * w / 2], ay = [(uy.x * cs - rx.x * sn) * h / 2, (uy.y * cs - rx.y * sn) * h / 2, (uy.z * cs - rx.z * sn) * h / 2];
  if (base) { x += ay[0]; y += ay[1]; z += ay[2]; } const p = (a, b) => [x + ax[0] * a + ay[0] * b, y + ax[1] * a + ay[1] * b, z + ax[2] * a + ay[2] * b];
  G.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), cellUV(cell, flip), [c0, c0, c, c], [n.x, n.y, n.z], [w0, w0, wind, wind]);
}
/** Leafy ellipsoid shell: outward shaded normals give clean cel bands over individually drawn leaves. */
export function blob(G, r, [cx, cy, cz], [rx, ry, rz], n, size, cell, pl, { wind = 0.12, core = true, low = -0.75, alt = null, altP = 0, dark = 1, rough = 0.2 } = {}) {
  n = Math.round(n * (0.55 + 0.45 * quality.foliage)); const d = V(0, 0, 0), f = V(0, 0, 0), nn = V(0, 0, 0);
  if (core) { const m = Math.max(4, Math.round(n * 0.22)); for (let i = 0; i < m; i++) { d.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); f.copy(CAM).multiplyScalar(0.8).add(d.clone().multiplyScalar(0.5)).normalize(); const k = mixc(pl[0], [0, 0, 0], 0.25); card(G, cx + d.x * rx * 0.55, cy + d.y * ry * 0.55, cz + d.z * rz * 0.55, size * 1.35, size * 1.35, cell, { face: f, n: d, roll: r() * 6.28, c: k, wind: wind * 0.7 }); } }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, y = 1 - t * (1 - low), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + r() * 0.5; d.set(Math.cos(a) * q, y, Math.sin(a) * q); if (d.dot(CAM) < -0.45) continue;
    const s = size * (0.75 + r() * 0.5), k = 0.96 - rough / 2 + r() * rough; f.copy(CAM).multiplyScalar(0.62).addScaledVector(d, 0.62).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.5)).normalize(); nn.copy(d).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.55)).normalize();
    const L = Math.min(1, Math.max(0, d.dot(SUN) * 0.55 + 0.42 + (r() - 0.5) * 0.42)), c = L < 0.45 ? mixc(pl[0], pl[1], L / 0.45) : mixc(pl[1], pl[2], (L - 0.45) / 0.55), u = alt && r() < altP;
    const cc = u ? [1, 1, 1] : c.map((v) => v * dark); card(G, cx + d.x * rx * k, cy + d.y * ry * k, cz + d.z * rz * k, s, s, u ? alt : cell, { face: f, n: nn, roll: u ? (r() - 0.5) * 0.6 : r() * 6.28, c: cc, c0: cc.map((v) => v * 0.8), wind, w0: wind * 0.8 });
  }
}
/** Full tree: gnarly trunk, boughs, 5-8 leafy masses. */
export function tree(b, x, z, { h = 4.5, s = 1, kind = 'oak', season = 0, seed = 1, y = 0, leaves = 1, lean = 0, trunk = 1, far = false } = {}) {
  const r = rng('tree' + seed), bare = season === 3 && kind !== 'pine', pl = pal(kind, season), T = h * 0.42, th = 0.2 * s * trunk;
  b.at(x, y, z, r() * 6.28 * 0, () => {
    const trunkPts = [[0, -0.1, 0], [lean * 0.2 + 0.05, T * 0.5, 0.03], [lean * 0.6, T, 0]]; bark(b, trunkPts, th * 1.25, th * 0.75, r);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + r() * 0.6; bark(b, [[Math.cos(a) * th * 0.6, 0.28 * s, Math.sin(a) * th * 0.6], [Math.cos(a) * th * 1.5, 0.08, Math.sin(a) * th * 1.5], [Math.cos(a) * th * 2.6, -0.06, Math.sin(a) * th * 2.6]], th * 0.5, th * 0.2, r); }
    const M = []; const top = [lean * 0.6, T, 0]; const N = 8;
    for (let i = 0; i < N; i++) { const a = i * 2.4 + r(), q = i === 0 ? 0.15 : (0.7 + (i % 3) * 0.28 + r() * 0.2) * s, yy = i === 0 ? h * 0.88 : T + (0.16 + (i % 2) * 0.24 + r() * 0.24) * (h - T), p = [top[0] + Math.cos(a) * q * 1.15, yy, top[2] + Math.sin(a) * q * 1.05]; M.push(p); bark(b, [top.map((v, k) => v - (k === 1 ? r() * T * 0.3 : 0)), [(top[0] + p[0]) / 2 + (r() - 0.5) * 0.2, (top[1] + p[1]) / 2 - 0.08, (top[2] + p[2]) / 2], p], th * 0.5, th * 0.16, r); }
    const G = new Geo();
    if (bare) M.forEach((p) => { for (let k = 0; k < 7; k++) card(G, p[0] + (r() - 0.5) * 0.7 * s, p[1] + (r() - 0.3) * 0.7 * s, p[2] + (r() - 0.5) * 0.7 * s, 1.35 * s, 1.35 * s, 'twig', { roll: r() * 6.28, c: mixc([0.42, 0.3, 0.24], [0.95, 0.97, 1], r() < 0.25 ? 0.8 : 0.1), wind: 0.05 }); });
    else M.forEach((p, i) => { const R = (i === 0 ? 0.86 : 0.5 + r() * 0.3) * s, bl = kind === 'cherry' && season === 0, hi = (p[1] - T) / (h - T); blob(G, r, p, [R * 1.1, R * 0.74, R], Math.round((bl ? 74 : 92) * leaves * (far ? 0.6 : 1) * Math.max(0.6, R / s)), (bl ? 0.74 : 0.6) * (far ? 1.26 : 1) * Math.sqrt(s), kind === 'cherry' && season === 0 ? 'blossom' : kind === 'teal' ? 'point' : 'broad', kind === 'cherry' && season === 0 ? [[0.66, 0.42, 0.55], [0.95, 0.82, 0.87], [1.2, 1.12, 1.08]] : pl, { wind: 0.1, rough: 0.4, dark: 0.74 + 0.34 * Math.min(1, hi) }); });
    b.add('leaf', G);
  });
}
export function bark(b, pts, r0, r1, r) { const g = pipe(pts, 1, 5, 7), p = g.attributes.position, c = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), q = V(0, 0, 0); /* taper */ const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = uv.getX(i); c.getPointAt(Math.min(1, t), q); const k = (r0 + (r1 - r0) * t) * (1 + 0.14 * Math.sin(uv.getY(i) * 18.8 + t * 5)); p.setXYZ(i, q.x + (p.getX(i) - q.x) * k, q.y + (p.getY(i) - q.y) * k, q.z + (p.getZ(i) - q.z) * k); uv.setXY(i, t * 2, uv.getY(i)); } g.computeVertexNormals(); b.add('bark', g, vary('#d8b890', 0.1, r)); }
export function pine(b, x, z, { h = 5, season = 0, seed = 1, y = 0, n = 5 } = {}) { const r = rng('pine' + seed), G = new Geo(), pl = pal('pine', season); b.at(x, y, z, 0, () => { bark(b, [[0, 0, 0], [0.04, h * 0.4, 0], [0, h * 0.8, 0]], 0.17, 0.06, r); for (let i = 0; i < n; i++) { const t = i / (n - 1), R = 1.35 * (1 - t * 0.78) * h / 5; blob(G, r, [0, h * (0.26 + 0.68 * t), 0], [R, h * 0.13, R], Math.round(58 * (1.1 - t * 0.6)), 0.62 * h / 5, 'pine', pl, { wind: 0.05, low: -0.5 }); } b.add('leaf', G); }); }
/** What is in bloom: [atlas cell, tint]. Autumn is chrysanthemums and hips, winter is evergreen sprigs. */
const BLOOM = [[['lavender'], ['daisy'], ['meadow'], ['poppy'], ['hydrangea'], ['daisy']], [['poppy'], ['daisy', [1.1, 0.84, 0.16]], ['rose'], ['daisy'], ['poppy', [1.1, 0.62, 0.3]], ['daisy', [1.1, 0.5, 0.42]]], [['daisy', [1.05, 0.52, 0.16]], ['daisy', [1.05, 0.78, 0.26]], ['poppy', [1, 0.8, 0.6]], ['daisy', [0.86, 0.3, 0.2]], ['rose', [1, 0.62, 0.42]], ['daisy', [1.05, 0.62, 0.2]]], [['pine', [0.24, 0.5, 0.34]], ['fern', [0.45, 0.62, 0.5]], ['pine', [0.3, 0.58, 0.4]]]];
export const bloom = (season, k) => { const L = BLOOM[season], q = L[Math.floor(Math.abs(k)) % L.length]; return { cell: q[0], c: q[1] || [1, 1, 1] }; };
export function bush(G, r, x, y, z, s, season, { kind = 'hedge', cell = 'broad', alt = null, altP = 0.25, n = 46, sy = 0.75, size = 0.3 } = {}) { blob(G, r, [x, y + s * 0.42, z], [s * 0.62, s * 0.62 * sy, s * 0.62], n, size * (0.6 + s * 0.5), cell, pal(kind, season), { wind: 0.06, low: -0.45, alt: season === 3 || (season === 2 && alt !== 'rose') ? null : alt, altP }); }
/** Ivy running over a rectangle on a wall plane. origin o, axes u and v (vec), outward normal n. */
export function ivy(G, r, o, u, v, n, w, h, season, { dens = 26, size = 0.3, droop = 0, shape = null, kind = 'ivy' } = {}) {
  const pl = pal(kind, season), N = Math.round(w * h * dens * (0.5 + quality.foliage * 0.5));
  for (let i = 0; i < N; i++) { const a = r(), c = r(); if (shape && !shape(a, c, r)) continue; const q = o.clone().addScaledVector(u, a * w).addScaledVector(v, c * h).addScaledVector(n, 0.02 + r() * 0.09), nn = n.clone().add(V(r() - 0.5, r() * 0.7, r() - 0.5)).normalize(), k = r(), cc = k < 0.35 ? mixc(pl[0], pl[1], k / 0.35) : mixc(pl[1], pl[2], (k - 0.35) * 0.9), s = size * (0.7 + r() * 0.6); card(G, q.x, q.y, q.z, s, s, 'ivy', { face: nn, n: nn, roll: r() * 6.28, c: cc, wind: 0.035 }); }
}
export function hang(G, r, x, y, z, n, L, season, { ry = 0, kind = 'ivy', w = 0.4, wind = 0.12 } = {}) { const pl = pal(kind, season), f = V(Math.sin(ry), 0.25, Math.cos(ry)).normalize(); for (let i = 0; i < n; i++) { const l = L * (0.6 + r() * 0.6), c = mixc(pl[1], pl[2], r()); card(G, x + (r() - 0.5) * w * Math.cos(ry), y - l / 2, z - (r() - 0.5) * w * Math.sin(ry) + r() * 0.05, w * (0.8 + r() * 0.5), l, 'vine', { face: f, n: f, c, c0: mixc(pl[0], pl[1], 0.6), wind: 0.0, w0: wind, flip: r() < 0.5 }); } }
/** Standing flower/grass card clump (two crossed cards). */
export function clump(G, r, x, y, z, s, cell, { c = [1, 1, 1], wind = 0.12, n = 2, h = s } = {}) { for (let i = 0; i < n; i++) { const a = 0.5 + (i - (n - 1) / 2) * 0.95 + (r() - 0.5) * 0.4, f = V(Math.sin(a), 0.28, Math.cos(a)).normalize(), nn = V(-0.2, 0.9, 0.35).normalize(); card(G, x + (r() - 0.5) * s * 0.25, y - 0.03, z + (r() - 0.5) * s * 0.25, s, h, cell, { face: f, n: nn, c, c0: c.map((v) => v * 0.55), wind, w0: 0, flip: r() < 0.5, base: true }); } }
export function decal(G, r, x, z, s, cell, c, y = 0.012) { card(G, x, y + r() * 0.006, z, s, s, cell, { face: V(0, 1, 0), n: V(0, 1, 0), roll: r() * 6.28, c, wind: 0 }); }

/* ---------- instanced grass tufts ---------- */
export function tuftGeo(blades = 9, seed = 3) {
  const r = rng('tuft' + seed), G = new Geo();
  for (let i = 0; i < blades; i++) {
    const a = i / blades * 6.283 + r(), R = 0.05 + r() * 0.07, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 0.6 + r() * 0.45, b = 0.1 + r() * 0.26, dx = Math.cos(a) * b, dz = Math.sin(a) * b, w = 0.024 + r() * 0.014, f = 0.5 + (r() - 0.5) * 1.6, wx = Math.cos(f) * w, wz = -Math.sin(f) * w;
    const n = V(dx * 0.6 - 0.15, 0.85, dz * 0.6 + 0.35).normalize(), N = [n.x, n.y, n.z], v = 0.85 + r() * 0.3, c0 = [0.24 * v, 0.33 * v, 0.2 * v], c1 = [0.72 * v, 0.76 * v, 0.6 * v], c2 = [1.12 * v, 1.12 * v, 0.95 * v], q = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const p = (t, k) => [x + dx * t * t + wx * k, h * t, z + dz * t * t + wz * k];
G.quad(p(0, -1), p(0, 1), p(0.62, 0.85), p(0.62, -0.85), q, [c0, c0, c2, c2].map((v, i) => (i > 1 ? mixc(c1, c2, 0.5) : v)), N); G.tri(p(0.62, -0.85), p(0.62, 0.85), p(1, 0), q[0], q[1], q[2], [mixc(c1, c2, 0.5), mixc(c1, c2, 0.5), c2], N);
  }
  const g = G.build(); g.deleteAttribute('aWind'); return g;
}
export { mixc, lin, CAM };
