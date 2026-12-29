// Fewer triangles for people who are small on screen. Works on the finished buffers and only writes new index lists: vertices, skin weights,
// colours and the seated copy stay shared, so a lighter level costs no vertex memory and lines up with the full one.
import { quality } from '../core/quality.js';
/**
 * Half-edge collapse with plane-distance error (metres squared), cheapest first, until `target` triangles are left.
 * limit: largest error, a number or a function of the vertex; rise: how far the new surface may come to lie above a point that was taken away; same(a, b): may vertex a give way to b.
 * m: { pos, alt (seated positions or null), si, sw, uv }; tris: vertex numbers, three per triangle. keep(v): vertex must stay. Order of the survivors is unchanged.
 */
export function weld(pos) {
  const n = pos.length / 3, cls = new Int32Array(n), map = new Map(); for (let i = 0; i < n; i++) { const k = (Math.round(pos[i * 3] * 4e3) + 16384) * 1073741824 + (Math.round(pos[i * 3 + 1] * 4e3) + 16384) * 32768 + Math.round(pos[i * 3 + 2] * 4e3) + 16384; let c = map.get(k); if (c === undefined) map.set(k, c = i); cls[i] = c; } return cls;
}
const Q = 10;
function plane(q, o, a, b, c, d, w) { q[o] += w * a * a; q[o + 1] += w * a * b; q[o + 2] += w * a * c; q[o + 3] += w * a * d; q[o + 4] += w * b * b; q[o + 5] += w * b * c; q[o + 6] += w * b * d; q[o + 7] += w * c * c; q[o + 8] += w * c * d; q[o + 9] += w * d * d; }
function err(q, o, p, i) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; return Math.abs(q[o] * x * x + 2 * q[o + 1] * x * y + 2 * q[o + 2] * x * z + 2 * q[o + 3] * x + q[o + 4] * y * y + 2 * q[o + 5] * y * z + 2 * q[o + 6] * y + q[o + 7] * z * z + 2 * q[o + 8] * z + q[o + 9]); }
export function simplify(m, tris, target, { keep, cls = weld(m.pos), limit = Infinity, rise = Infinity, same } = {}) {
  const { pos, alt, si, sw } = m, n = pos.length / 3, T = Int32Array.from(tris), nt = T.length / 3, dead = new Uint8Array(nt), sets = alt ? [pos, alt] : [pos], qs = sets.map(() => new Float64Array(n * Q)), area = new Float64Array(n); let left = nt;
  // planes of the faces, weighted by area; open rims and colour seams also get a wall so that they keep their line
  const edge = new Map(), ek = (a, b) => (a < b ? a * n + b : b * n + a);
  for (let t = 0; t < nt; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; if (cls[a] === cls[b] || cls[b] === cls[c] || cls[a] === cls[c]) { dead[t] = 1; left--; continue; }
    for (let k = 0; k < 3; k++) { const x = T[t * 3 + k], y = T[t * 3 + (k + 1) % 3], key = ek(cls[x], cls[y]), e = edge.get(key), s = ek(x, y); if (!e) edge.set(key, { n: 1, s, t, x, y }); else { e.n++; if (e.s !== s) e.seam = 1; } }
    sets.forEach((p, h) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-12) return; x /= l; y /= l; z /= l; const d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]); for (const v of [a, b, c]) { plane(qs[h], cls[v] * Q, x, y, z, d, l); if (!h) area[cls[v]] += l; } }); }
  for (const e of edge.values()) if (e.n === 1 || e.seam) { const p = pos, t = e.t, a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, dx = p[e.y * 3] - p[e.x * 3], dy = p[e.y * 3 + 1] - p[e.x * 3 + 1], dz = p[e.y * 3 + 2] - p[e.x * 3 + 2]; let x = ny * dz - nz * dy, y = nz * dx - nx * dz, z = nx * dy - ny * dx; const l = Math.hypot(x, y, z); if (l < 1e-14) continue; x /= l; y /= l; z /= l; const d = -(x * p[e.x * 3] + y * p[e.x * 3 + 1] + z * p[e.x * 3 + 2]), w = (dx * dx + dy * dy + dz * dz) * (e.n === 1 ? 3 : 1.5); plane(qs[0], cls[e.x] * Q, x, y, z, d, w); plane(qs[0], cls[e.y] * Q, x, y, z, d, w); }
  const lock = new Uint8Array(n); if (keep) for (let i = 0; i < n; i++) if (keep(i)) lock[cls[i]] = 1;
  const wd = (a, b) => { let s = 0; for (let i = 0; i < 4; i++) { const w = sw[a * 4 + i]; if (!w) continue; let o = 0; for (let j = 0; j < 4; j++) if (si[b * 4 + j] === si[a * 4 + i]) o += sw[b * 4 + j]; s += Math.max(0, w - o); } return s; };
  const head = new Int32Array(n + 1), touched = new Uint8Array(n), best = new Int32Array(n), cost = new Float64Array(n);
  for (let pass = 0; pass < 24 && left > target; pass++) {
    head.fill(0); for (let t = 0; t < nt; t++) if (!dead[t]) for (let k = 0; k < 3; k++) head[cls[T[t * 3 + k]] + 1]++; for (let i = 0; i < n; i++) head[i + 1] += head[i]; const fill = head.slice(0, n), inc = new Int32Array(head[n]); for (let t = 0; t < nt; t++) if (!dead[t]) for (let k = 0; k < 3; k++) inc[fill[cls[T[t * 3 + k]]]++] = t;
    const list = []; for (let u = 0; u < n; u++) { if (head[u + 1] === head[u] || lock[u]) continue; let bc = Infinity, bv = -1;
      for (let i = head[u]; i < head[u + 1]; i++) { const t = inc[i]; let ua = -1; for (let k = 0; k < 3; k++) if (cls[T[t * 3 + k]] === u) ua = T[t * 3 + k]; for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (cls[v] === u) continue; const dx = pos[v * 3] - pos[u * 3], dy = pos[v * 3 + 1] - pos[u * 3 + 1], dz = pos[v * 3 + 2] - pos[u * 3 + 2], l2 = dx * dx + dy * dy + dz * dz; let c = err(qs[0], u * Q, pos, v) / (area[u] || 1); if (alt) c = Math.max(c, err(qs[1], u * Q, alt, v) / (area[u] || 1)); const w = wd(ua, v); c += l2 * (0.004 + 0.1 * w * w); if (c < bc) { bc = c; bv = v; } } }
      if (bv >= 0 && bc < (limit.call ? limit(u) : limit)) { best[u] = bv; cost[u] = bc; list.push(u); } }
    if (!list.length) break; list.sort((a, b) => cost[a] - cost[b]); touched.fill(0); let done = 0; const cap = cost[list[Math.min(list.length - 1, Math.ceil(list.length * 0.45))]];
    for (const u of list) {
      if (left <= target || (cost[u] > cap && done)) break; if (touched[u]) continue; const V = best[u], vc = cls[V]; if (touched[vc]) continue; let ok = true; const to = new Map();
      for (let i = head[u]; i < head[u + 1] && ok; i++) { const t = inc[i]; if (dead[t]) continue; let a = -1, v = -1; for (let k = 0; k < 3; k++) { const x = T[t * 3 + k]; if (cls[x] === u) a = x; else if (cls[x] === vc) v = x; } if (v >= 0 && !to.has(a)) { if (same && !same(a, v)) ok = false; to.set(a, v); } }
      for (let i = head[u]; i < head[u + 1] && ok; i++) { const t = inc[i]; if (dead[t]) continue; const x = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], k = x.findIndex((q) => cls[q] === u); if (!to.has(x[k])) { ok = false; break; } if (x.some((q) => cls[q] === vc)) continue;
        for (const p of sets) { const b = x[(k + 1) % 3], c = x[(k + 2) % 3], N = (a) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; }, A = N(x[k]), E = N(V), la = Math.hypot(...A), le = Math.hypot(...E); if (le > 1e-10 && ((p[x[k] * 3] - p[V * 3]) * E[0] + (p[x[k] * 3 + 1] - p[V * 3 + 1]) * E[1] + (p[x[k] * 3 + 2] - p[V * 3 + 2]) * E[2]) / le < -rise) { ok = false; break; } if (la > 1e-10 && (A[0] * E[0] + A[1] * E[1] + A[2] * E[2]) < 0.35 * la * le) { ok = false; break; } } }
      if (!ok) continue;
      for (let i = head[u]; i < head[u + 1]; i++) { const t = inc[i]; if (dead[t]) continue; let kill = false; for (let k = 0; k < 3; k++) { const x = T[t * 3 + k]; touched[cls[x]] = 1; if (cls[x] === vc) kill = true; } if (kill) { dead[t] = 1; left--; } else for (let k = 0; k < 3; k++) if (cls[T[t * 3 + k]] === u) T[t * 3 + k] = to.get(T[t * 3 + k]); }
      for (const q of qs) for (let i = 0; i < Q; i++) q[vc * Q + i] += q[u * Q + i]; area[vc] += area[u]; done++;
    }
    if (!done) break;
  }
  const out = [], at = []; for (let t = 0; t < nt; t++) if (!dead[t]) { out.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); at.push(t); } return { tris: out, at };
}

const MID = 10200, SHADE = 1100; // main + ink triangles at play zoom, shadow triangles at play zoom
const LIMIT = 2e-5; // how far a simplified surface may leave the full shape (m, squared)
/** appends two lighter index lists behind the full one: `mid` for colour and ink, `far` for the shadow map; notes every range in userData.lod */
export function addLevels(geo, loose) {
  const A = geo.attributes, full = geo.index.array, u = geo.userData, alt = u.sit?.attributes.position.array, m = { pos: A.position.array, alt, si: A.skinIndex.array, sw: A.skinWeight.array }, uv = A.uv.array, cls = weld(m.pos), nt = full.length / 3, ni = u.inkCount / 3, ns = u.shadowCount / 3;
  // only plain hair, limbs, boots and torsos give points away: the painted face, anything thin, every colour border and every painted pattern keeps its shape
  const n = cls.length, col = A.color.array, easy = new Uint8Array(n); for (const [a, b] of loose) easy.fill(1, a, b);
  for (let v = 0; v < n; v++) { const c = cls[v], x = uv[v * 2]; if (x >= 0 && x < 2 || x > 3.6 && x < 5.4 || Math.abs(col[v * 3] - col[c * 3]) + Math.abs(col[v * 3 + 1] - col[c * 3 + 1]) + Math.abs(col[v * 3 + 2] - col[c * 3 + 2]) > 0.004) easy[v] = easy[c] = 0; }
  const keep = (v) => !easy[v];
  const mid = simplify(m, full, Math.min(nt, Math.round((MID + nt - ni) / 2)), { keep, cls, limit: LIMIT }), mi = mid.at.filter((t) => t < ni).length, low = []; mid.at.forEach((t, i) => { if (t < ns) low.push(mid.tris[i * 3], mid.tris[i * 3 + 1], mid.tris[i * 3 + 2]); });
  const far = simplify(m, low, SHADE, { cls }), idx = new Uint16Array(full.length + mid.tris.length + far.tris.length); idx.set(full); idx.set(mid.tris, full.length); idx.set(far.tris, full.length + mid.tris.length);
  geo.setIndex(new geo.index.constructor(idx, 1)); u.lod = { all: full.length, midAt: full.length, mid: mid.tris.length, midInk: mi * 3, farAt: full.length + mid.tris.length, far: far.tris.length }; geo.setDrawRange(0, full.length); if (u.sit) { u.sit.setIndex(geo.index); u.sit.userData.lod = u.lod; u.sit.setDrawRange(0, full.length); }
}
const LOW = { all: 6300, shade: 320, soft: 5e-4, hair: 1e-5, thin: 3e-6, rise: 0.0015 };
/** the low quality tier: one more list, coarser still. Thin layers only lose points that hardly show, and what lies under them may sink but never rise through them. */
export function addLow(geo, loose = geo.userData.loose) {
  const A = geo.attributes, u = geo.userData, L = u.lod, old = geo.index.array, full = old.subarray(0, L.all), m = { pos: A.position.array, alt: u.sit?.attributes.position.array, si: A.skinIndex.array, sw: A.skinWeight.array }, uv = A.uv.array, col = A.color.array, cls = weld(m.pos), n = cls.length, soft = new Uint8Array(n), lock = new Uint8Array(n);
  for (const [a, b, snug] of loose) soft.fill(snug ? 2 : 1, a, b); for (let v = 0; v < n; v++) { const c = cls[v], x = uv[v * 2]; if (!soft[v]) soft[c] = 0; if (x > 3.6 && x < 5.4) lock[c] = 1; }
  const same = (a, b) => Math.abs(col[a * 3] - col[b * 3]) + Math.abs(col[a * 3 + 1] - col[b * 3 + 1]) + Math.abs(col[a * 3 + 2] - col[b * 3 + 2]) < 0.004 && Math.floor(uv[a * 2] + 1e-4) === Math.floor(uv[b * 2] + 1e-4); // colour borders and painted cloth keep their line
  const ns = u.shadowCount / 3, r = simplify(m, full, LOW.all / 2, { keep: (v) => lock[v], cls, limit: (c) => [LOW.thin, LOW.soft, LOW.hair][soft[c]], rise: LOW.rise, same }), ink = r.at.filter((t) => t < ns).length * 3, far = simplify(m, r.tris.slice(0, ink), LOW.shade, { cls });
  const idx = new Uint16Array(old.length + r.tris.length + far.tris.length); idx.set(old); idx.set(r.tris, old.length); idx.set(far.tris, old.length + r.tris.length); geo.setIndex(new geo.index.constructor(idx, 1)); if (u.sit) u.sit.setIndex(geo.index);
  L.low = { midAt: old.length, mid: r.tris.length, midInk: ink, farAt: old.length + r.tris.length, far: far.tris.length }; // outline: only the solid parts, not every belt and button
}
let last = 0;
/** on low quality every figure gets its list when it is first needed, one at a time so that a change of quality does not stall the game */
export function lowLevel(geo, wait) { const L = geo.userData.lod; if (!L || L.low || quality.name !== 'low') return; const now = performance.now(); if (wait && now - last < 60) return; addLow(geo); last = performance.now(); }
/** the lists to draw from (null = everything). On low that is the coarse one, unless the camera is as close as in a portrait (those frame at most 1.24 body heights) */
export function level(mesh, cam, g) { const L = g.userData.lod; if (!L) return null; const s = small(mesh, cam); return quality.name === 'low' ? (mesh.userData.share > 0.75 ? null : L.low || L) : s ? L : null; }
/** share of the picture height a body takes up; people change level between NEAR and FAR so that nobody flickers on the border */
const FAR = 0.36, NEAR = 0.41;
export function small(mesh, cam) {
  const e = mesh.matrixWorld.elements, c = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, s = mesh.geometry.boundingSphere, h = (s ? s.radius / 0.95 : 1.7) * Math.hypot(e[4], e[5], e[6]), d = p[15] === 0 ? Math.max(0.1, -((e[12] - c[12]) * c[8] + (e[13] + h * 0.5 - c[13]) * c[9] + (e[14] - c[14]) * c[10])) : 1, k = h * p[5] / 2 / d;
  const o = mesh.userData; o.share = k; return (o.small = o.small ? k < NEAR : k < FAR);
}
