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
export const simplify = (...a) => run(steps(...a));
const run = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
function* steps(m, tris, target, { keep, cls = weld(m.pos), limit = Infinity, rise = Infinity, same } = {}) {
  const { pos, alt, si, sw } = m, n = pos.length / 3, T = Int32Array.from(tris), nt = T.length / 3, dead = new Uint8Array(nt), sets = alt ? [pos, alt] : [pos], qs = sets.map(() => new Float64Array(n * Q)), area = new Float64Array(n); let left = nt;
  // planes of the faces, weighted by area; open rims and colour seams also get a wall so that they keep their line
  const edge = new Map(), ek = (a, b) => (a < b ? a * n + b : b * n + a);
  for (let t = 0; t < nt; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; if (cls[a] === cls[b] || cls[b] === cls[c] || cls[a] === cls[c]) { dead[t] = 1; left--; continue; }
    for (let k = 0; k < 3; k++) { const x = T[t * 3 + k], y = T[t * 3 + (k + 1) % 3], key = ek(cls[x], cls[y]), e = edge.get(key), s = ek(x, y); if (!e) edge.set(key, { n: 1, s, t, x, y }); else { e.n++; if (e.s !== s) e.seam = 1; } }
    sets.forEach((p, h) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-12) return; x /= l; y /= l; z /= l; const d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]); for (const v of [a, b, c]) { plane(qs[h], cls[v] * Q, x, y, z, d, l); if (!h) area[cls[v]] += l; } }); }
  for (const e of edge.values()) if (e.n === 1 || e.seam) { const p = pos, t = e.t, a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, dx = p[e.y * 3] - p[e.x * 3], dy = p[e.y * 3 + 1] - p[e.x * 3 + 1], dz = p[e.y * 3 + 2] - p[e.x * 3 + 2]; let x = ny * dz - nz * dy, y = nz * dx - nx * dz, z = nx * dy - ny * dx; const l = Math.hypot(x, y, z); if (l < 1e-14) continue; x /= l; y /= l; z /= l; const d = -(x * p[e.x * 3] + y * p[e.x * 3 + 1] + z * p[e.x * 3 + 2]), w = (dx * dx + dy * dy + dz * dz) * (e.n === 1 ? 3 : 1.5); plane(qs[0], cls[e.x] * Q, x, y, z, d, w); plane(qs[0], cls[e.y] * Q, x, y, z, d, w); }
  const lock = new Uint8Array(n); if (keep) for (let i = 0; i < n; i++) if (keep(i)) lock[cls[i]] = 1;
  const wd = (a, b) => { let s = 0; for (let i = 0; i < 4; i++) { const w = sw[a * 4 + i]; if (!w) continue; let o = 0; for (let j = 0; j < 4; j++) if (si[b * 4 + j] === si[a * 4 + i]) o += sw[b * 4 + j]; s += Math.max(0, w - o); } return s; };
  // a vertex is judged anew only when something next to it gave way in the round before
  const head = new Int32Array(n + 1), touched = new Uint8Array(n).fill(1), best = new Int32Array(n), stuck = new Uint8Array(n), cost = new Float64Array(n);
  for (let pass = 0; pass < 24 && left > target; pass++) {
    head.fill(0); for (let t = 0; t < nt; t++) if (!dead[t]) for (let k = 0; k < 3; k++) head[cls[T[t * 3 + k]] + 1]++; for (let i = 0; i < n; i++) head[i + 1] += head[i]; const fill = head.slice(0, n), inc = new Int32Array(head[n]); for (let t = 0; t < nt; t++) if (!dead[t]) for (let k = 0; k < 3; k++) inc[fill[cls[T[t * 3 + k]]]++] = t;
    const list = []; for (let u = 0; u < n; u++) { if (head[u + 1] === head[u] || lock[u]) continue; if (!touched[u]) { if (best[u] >= 0) list.push(u); continue; } best[u] = -1; stuck[u] = 0; let bc = Infinity, bv = -1;
      for (let i = head[u]; i < head[u + 1]; i++) { const t = inc[i]; let ua = -1; for (let k = 0; k < 3; k++) if (cls[T[t * 3 + k]] === u) ua = T[t * 3 + k]; for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (cls[v] === u) continue; const dx = pos[v * 3] - pos[u * 3], dy = pos[v * 3 + 1] - pos[u * 3 + 1], dz = pos[v * 3 + 2] - pos[u * 3 + 2], l2 = dx * dx + dy * dy + dz * dz; let c = err(qs[0], u * Q, pos, v) / (area[u] || 1); if (alt) c = Math.max(c, err(qs[1], u * Q, alt, v) / (area[u] || 1)); const w = wd(ua, v); c += l2 * (0.004 + 0.1 * w * w); if (c < bc) { bc = c; bv = v; } } }
      if (bv >= 0 && bc < (limit.call ? limit(u) : limit)) { best[u] = bv; cost[u] = bc; list.push(u); } }
    if (!list.length) break; list.sort((a, b) => cost[a] - cost[b]); touched.fill(0); let done = 0; const cap = cost[list[Math.min(list.length - 1, Math.ceil(list.length * 0.45))]];
    for (const u of list) {
      if (left <= target || (cost[u] > cap && done)) break; if (touched[u] || stuck[u]) continue; const V = best[u], vc = cls[V]; if (touched[vc]) continue; const most = rise.call ? rise(u) : rise; let ok = true; const to = new Map();
      for (let i = head[u]; i < head[u + 1] && ok; i++) { const t = inc[i]; if (dead[t]) continue; let a = -1, v = -1; for (let k = 0; k < 3; k++) { const x = T[t * 3 + k]; if (cls[x] === u) a = x; else if (cls[x] === vc) v = x; } if (v >= 0 && !to.has(a)) { if (same && !same(a, v)) ok = false; to.set(a, v); } }
      for (let i = head[u]; i < head[u + 1] && ok; i++) { const t = inc[i]; if (dead[t]) continue; const x = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], k = x.findIndex((q) => cls[q] === u); if (!to.has(x[k])) { ok = false; break; } if (x.some((q) => cls[q] === vc)) continue;
        for (const p of sets) { const b = x[(k + 1) % 3], c = x[(k + 2) % 3], N = (a) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; }, A = N(x[k]), E = N(V), la = Math.hypot(...A), le = Math.hypot(...E); if (le > 1e-10 && ((p[x[k] * 3] - p[V * 3]) * E[0] + (p[x[k] * 3 + 1] - p[V * 3 + 1]) * E[1] + (p[x[k] * 3 + 2] - p[V * 3 + 2]) * E[2]) / le < -most) { ok = false; break; } if (la > 1e-10 && (A[0] * E[0] + A[1] * E[1] + A[2] * E[2]) < 0.35 * la * le) { ok = false; break; } } }
      if (!ok) { stuck[u] = 1; continue; }
      for (let i = head[u]; i < head[u + 1]; i++) { const t = inc[i]; if (dead[t]) continue; let kill = false; for (let k = 0; k < 3; k++) { const x = T[t * 3 + k]; touched[cls[x]] = 1; if (cls[x] === vc) kill = true; } if (kill) { dead[t] = 1; left--; } else for (let k = 0; k < 3; k++) if (cls[T[t * 3 + k]] === u) T[t * 3 + k] = to.get(T[t * 3 + k]); }
      for (const q of qs) for (let i = 0; i < Q; i++) q[vc * Q + i] += q[u * Q + i]; area[vc] += area[u]; done++;
    }
    if (!done) break; yield;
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
  geo.setIndex(new geo.index.constructor(idx, 1)); u.lod = { geo, all: full.length, midAt: full.length, mid: mid.tris.length, midInk: mi * 3, farAt: full.length + mid.tris.length, far: far.tris.length }; geo.setDrawRange(0, full.length); if (u.sit) { u.sit.setIndex(geo.index); u.sit.userData.lod = u.lod; u.sit.setDrawRange(0, full.length); }
}
/** Parts that move together: trunk, head with hat, and every other bone alone. Only what the same part covers from every side can never come to light, whatever the pose. */
const PART = new Int8Array(64); for (let i = 0; i < 64; i++) PART[i] = i; for (const b of [1, 2, 3, 5, 12]) PART[b] = 0; PART[37] = 4;
const VIEW = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x > 0 || (!x && (y > 0 || (!y && z > 0)))) { const l = Math.hypot(x, y, z), d = [x / l, y / l, z / l], a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], m = Math.hypot(...u); u.forEach((_, i) => (u[i] /= m)); VIEW.push([d, u, [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]]); } // 13 axes, each looked along both ways
const G = 64, near = new Float32Array(G * G), farr = new Float32Array(G * G), SAMPLE = [[1 / 3, 1 / 3], [0.06, 0.06], [0.88, 0.06], [0.06, 0.88]], DEEP = 0.002;
/** 1 for every triangle that may be seen in some pose from some side; small depth maps from 26 directions, one part of the body at a time */
function* open(m, tris) {
  const nt = tris.length / 3, see = new Uint8Array(nt), parts = new Map(), { si, sw } = m;
  const own = (v) => { let b = -1, w = 0; for (let k = 0; k < 4; k++) { const q = PART[si[v * 4 + k]]; if (b < 0) b = q; if (q === b) w += sw[v * 4 + k]; else if (sw[v * 4 + k] > 0.12) return -1; } return w > 0.85 ? b : -1; };
  for (let t = 0; t < nt; t++) { const g = own(tris[t * 3]); if (g < 0 || own(tris[t * 3 + 1]) !== g || own(tris[t * 3 + 2]) !== g) { see[t] = 1; continue; } let l = parts.get(g); if (!l) parts.set(g, l = []); l.push(t); }
  for (const l of parts.values()) for (const p of m.alt && l === parts.get(0) ? [m.pos, m.alt] : [m.pos]) {
    const n = l.length, U = new Float32Array(n * 3), V = new Float32Array(n * 3), D = new Float32Array(n * 3), got = new Uint8Array(n);
    for (const [d, u, v] of VIEW) { yield;
      let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const o = tris[l[i] * 3 + k] * 3, x = p[o], y = p[o + 1], z = p[o + 2], a = x * u[0] + y * u[1] + z * u[2], b = x * v[0] + y * v[1] + z * v[2], j = i * 3 + k; U[j] = a; V[j] = b; D[j] = x * d[0] + y * d[1] + z * d[2]; if (a < u0) u0 = a; if (a > u1) u1 = a; if (b < v0) v0 = b; if (b > v1) v1 = b; }
      const s = (G - 5) / Math.max(u1 - u0, v1 - v0, 0.05); near.fill(9); farr.fill(-9); for (let j = 0; j < n * 3; j++) { U[j] = (U[j] - u0) * s + 2; V[j] = (V[j] - v0) * s + 2; }
      for (let i = 0; i < n; i++) { const j = i * 3, ax = U[j], ay = V[j], bx = U[j + 1] - ax, by = V[j + 1] - ay, cx = U[j + 2] - ax, cy = V[j + 2] - ay, A = bx * cy - by * cx; if (A < 0.02 && A > -0.02) continue; const x0 = Math.ceil(ax + Math.min(0, bx, cx)), x1 = Math.floor(ax + Math.max(0, bx, cx)), y0 = Math.ceil(ay + Math.min(0, by, cy)), y1 = Math.floor(ay + Math.max(0, by, cy)), d0 = D[j], db = D[j + 1] - d0, dc = D[j + 2] - d0;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = ((x - ax) * cy - (y - ay) * cx) / A, r = (bx * (y - ay) - by * (x - ax)) / A; if (q < 0 || r < 0 || q + r > 1) continue; const e = d0 + db * q + dc * r, o = y * G + x; if (e < near[o]) near[o] = e; if (e > farr[o]) farr[o] = e; } }
      for (let i = 0; i < n; i++) { if (got[i]) continue; const j = i * 3, bx = U[j + 1] - U[j], by = V[j + 1] - V[j], cx = U[j + 2] - U[j], cy = V[j + 2] - V[j], face = bx * cy - by * cx; // which of the two looks sees its front
        for (const [q, r] of SAMPLE) { const o = Math.round(V[j] + by * q + cy * r) * G + Math.round(U[j] + bx * q + cx * r), e = D[j] + (D[j + 1] - D[j]) * q + (D[j + 2] - D[j]) * r; if (face < 0 ? Math.max(near[o], near[o - 1], near[o + 1], near[o - G], near[o + G]) > e - DEEP : Math.min(farr[o], farr[o - 1], farr[o + 1], farr[o - G], farr[o + G]) < e + DEEP) { got[i] = 1; break; } } }
    }
    for (let i = 0; i < n; i++) if (got[i]) see[l[i]] = 1;
  }
  return see;
}
/** coarser lists, triangles of main + ink. small: people in a room full of guests on medium and high, the body hardly changes, outline and shadow become coarse. low: the low quality tier.
 *  Thin layers only lose points that hardly show, and what lies under them may sink but never rise through them. */
const COARSE = { small: { all: 8400, line: 2800, head: true, shade: 420, soft: 1.2e-4, hair: 1e-5, thin: 2e-6, rise: 0.001, ink: 1.5e-5 }, crowd: { all: 6000, line: 1500, head: true, shade: 300, soft: 4e-4, hair: 2e-5, thin: 4e-6, rise: 0.003, ink: 5e-4, open: true }, low: { all: 6300, line: 1600, shade: 260, soft: 6e-4, hair: 1.5e-5, thin: 3e-6, rise: 0.004, ink: 3e-4 } };
export const addSmall = (geo, loose) => run(add(geo, 'small', loose)), addLow = (geo, loose) => run(add(geo, 'low', loose)), addCrowd = (geo, loose) => run(add(geo, 'crowd', loose)), exposed = (m, tris) => run(open(m, tris));
function* add(geo, name, loose = geo.userData.loose) {
  const Z = COARSE[name], A = geo.attributes, u = geo.userData, L = u.lod, full = geo.index.array.subarray(0, L.all), m = { pos: A.position.array, alt: u.sit?.attributes.position.array, si: A.skinIndex.array, sw: A.skinWeight.array }, uv = A.uv.array, col = A.color.array, cls = weld(m.pos), n = cls.length, soft = new Uint8Array(n), lock = new Uint8Array(n);
  for (const [a, b, snug] of loose) soft.fill(snug ? 2 : 1, a, b); for (let v = 0; v < n; v++) { const c = cls[v], x = uv[v * 2]; if (!soft[v]) soft[c] = 0; if (x > 3.6 && x < 5.4) lock[c] = 1; }
  const same = (a, b) => Math.abs(col[a * 3] - col[b * 3]) + Math.abs(col[a * 3 + 1] - col[b * 3 + 1]) + Math.abs(col[a * 3 + 2] - col[b * 3 + 2]) < 0.004 && Math.floor(uv[a * 2] + 1e-4) === Math.floor(uv[b * 2] + 1e-4); // colour borders and painted cloth keep their line
  const ns = u.shadowCount / 3, ni = u.inkCount / 3; let skin = full, from; if (Z.open) { const see = yield* open(m, full); skin = []; from = []; see.forEach((q, t) => { if (q) { skin.push(full[t * 3], full[t * 3 + 1], full[t * 3 + 2]); from.push(t); } }); }
  const r = yield* steps(m, skin, Z.all / 2, { keep: (v) => lock[v], cls, limit: (c) => [Z.thin, Z.soft, Z.hair][soft[c]], rise: (c) => (soft[c] === 1 ? Z.rise : 0.001), same });
  if (from) r.at = r.at.map((t) => from[t]);
  // outline: the solid parts and (small) everything on the head, not every belt and button; shadow: the solid parts
  const solid = [], body = []; r.at.forEach((t, i) => { const o = r.tris.slice(i * 3, i * 3 + 3); if (t < ns || (Z.head && t < ni && (soft[cls[o[0]]] === 2 || m.si[o[0] * 4] === 4))) { solid.push(...o); body.push(t < ns); } });
  const line = solid.length / 3 > Z.line ? yield* steps(m, solid, Z.line, { cls, limit: Z.ink, rise: 0.003 }) : { tris: solid, at: body.map((_, i) => i) }, cast = []; line.at.forEach((t, i) => { if (body[t]) cast.push(...line.tris.slice(i * 3, i * 3 + 3)); }); const far = yield* steps(m, cast, Z.shade, { cls });
  const old = geo.index.array, at = old.length + r.tris.length, idx = new Uint16Array(at + line.tris.length + far.tris.length); idx.set(old); idx.set(r.tris, old.length); idx.set(line.tris, at); idx.set(far.tris, at + line.tris.length); geo.setIndex(new geo.index.constructor(idx, 1)); if (u.sit) u.sit.setIndex(geo.index);
  L[name] = { midAt: old.length, mid: r.tris.length, inkAt: at, midInk: line.tris.length, farAt: at + line.tris.length, far: far.tris.length };
}
let job = null;
const ask = (L, name) => { job ||= { name, run: add(L.geo, name), by: null, at: 0 }; };
/** How many figures move in one frame: a figure that calls again starts the next round. From FULL house on, small people take the crowd list, one person per frame; back only when it is clearly emptier. */
const FULL = 18, QUIET = 14; let round = 1, count = 0, crowd = false, flipped = 0;
function census(o) { if (o.round === round) { crowd = count >= (crowd ? QUIET + 1 : FULL); round++; count = 0; } count++; o.round = round; if (o.many === undefined) o.many = crowd; else if (o.many !== crowd && flipped !== round) { o.many = crowd; flipped = round; } }
const want = (o) => (quality.name === 'low' ? 'low' : (o.many ?? crowd) ? 'crowd' : 'small');
/** The coarse list a figure needs is made while the game runs, one figure at a time and about 2 ms per frame; until then the finer one is drawn. People somewhat too large for it get theirs ahead of time. Every figure calls this once per frame, one of them does the work. */
export function coarser(mesh, geo) {
  const o = mesh.userData; census(o); const L = geo.userData.lod, name = want(o); if (L && !L[name] && !job && (name === 'low' || (!(o.share > 0.6) && !mesh.parent?.userData.star))) ask(L, name); if (!job) return;
  const now = performance.now(); if (job.by !== mesh) { if (job.by && now - job.at < 100) return; job.by = mesh; } do if (job.run.next().done) { job = null; return; } while (performance.now() - now < 2); job.at = now;
}
const has = (Z, g) => Z && g.index.count > Z.farAt; // a blended pose off screen may still hold the shorter index
const pick = (L, o, g) => { const name = want(o), Z = L[name]; if (!Z) ask(L, name); if (has(Z, g)) return Z; if (name === 'low') return L; const Y = L[name === 'small' ? 'crowd' : 'small']; return has(Y, g) ? Y : L; };
/** the lists to draw from (null = everything). root.userData.star = true keeps somebody on the finer list whatever the distance (the hero, whoever is being talked to). On low that is the coarse one, unless the camera is as close as in a portrait (those frame at most 1.24 body heights) */
export function level(mesh, cam, g, shade) {
  const L = g.userData.lod; if (!L) return null; const s = small(mesh, cam, shade), o = mesh.userData; if (quality.name === 'low') return o.share > 0.75 ? null : pick(L, o, g);
  if (o.tiny && !mesh.parent?.userData.star) return pick(L, o, g); return s || (shade && round - o.round > 2) ? L : null; // out of the picture only a shadow is left
}
/** share of the picture height a body takes up; people change level between the two values of a pair so that nobody flickers on the border */
const FAR = 0.36, NEAR = 0.41, TINY = 0.28, GROWN = 0.32;
export function small(mesh, cam, shade) { // shade: the shadow pass may look through a wider lens than the picture, so it keeps the one of the picture
  const e = mesh.matrixWorld.elements, c = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, s = mesh.geometry.boundingSphere, h = (s ? s.radius / 0.95 : 1.7) * Math.hypot(e[4], e[5], e[6]), d = p[15] === 0 ? Math.max(0.1, -((e[12] - c[12]) * c[8] + (e[13] + h * 0.5 - c[13]) * c[9] + (e[14] - c[14]) * c[10])) : 1, o = mesh.userData, k = h * (shade && o.lens || (o.lens = p[5])) / 2 / d;
  o.share = k; o.tiny = k < (o.tiny ? GROWN : TINY) + (o.many ? 0.05 : 0); /* a full house: a little sooner */ return (o.small = o.small ? k < NEAR : k < FAR);
}
