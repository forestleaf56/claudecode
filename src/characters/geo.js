// Organic modelling: cross-section lofts, sculpted locks and open cloth shells, all emitted into ONE skinned buffer.
import * as THREE from 'three';
import { smooth, lerp, clamp } from '../core/rng.js';
export { smooth, lerp, clamp };

const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const signPow = (x, p) => Math.sign(x) * Math.abs(x) ** p;
const _c = new THREE.Color();

/** Evenly spaced angles, 0 = +x (character left), 90 = front, starts at the back so the uv seam is hidden. */
export function angles(n) { const a = []; for (let i = 0; i < n; i++) a.push(-Math.PI / 2 + (i / n) * Math.PI * 2); return a; }

/** Sagittal ring: front point [z,y], back point [z,y], half width, options {e: squareness, x: centre offset, col, eb} */
export const sag = (f, b, w, o = {}) => ({ c: [o.x || 0, (f[1] + b[1]) / 2, (f[0] + b[0]) / 2], u: [w, 0, 0], v: [0, (f[1] - b[1]) / 2, (f[0] - b[0]) / 2], e: 2, ...o });
/** Horizontal ring at height y. */
export const hor = (y, w, f, b, o = {}) => sag([f, y], [b, y], w, o);

/** Subdivide a ring list with Catmull-Rom so few hand-placed sections give smooth silhouettes. */
export function refine(rings, sub = 2) {
  if (sub <= 1) return rings; const out = [], n = rings.length, g = (i) => rings[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const A = g(i - 1), B = g(i), C = g(i + 1), D = g(i + 2), hardB = B.hard, hardC = C.hard;
    for (let s = 0; s < sub; s++) {
      const t = s / sub, f = (k, j) => catmull((hardB ? B : A)[k][j], B[k][j], C[k][j], (hardC ? C : D)[k][j], t);
      out.push({ c: [0, 1, 2].map((j) => f('c', j)), u: [0, 1, 2].map((j) => f('u', j)), v: [0, 1, 2].map((j) => f('v', j)), e: lerp(B.e, C.e, t), col: B.col, w: B.w && C.w ? lerpW(B.w, C.w, t) : null });
    }
  }
  out.push(rings[n - 1]); return out;
}
function lerpW(a, b, t) { const m = {}; for (let i = 0; i < a.length; i += 2) m[a[i]] = (m[a[i]] || 0) + a[i + 1] * (1 - t); for (let i = 0; i < b.length; i += 2) m[b[i]] = (m[b[i]] || 0) + b[i + 1] * t; return Object.entries(m).flatMap(([k, v]) => [+k, v]); }

export class SkinBuilder {
  constructor() { this.pos = []; this.nor = []; this.smo = []; this.col = []; this.uv = []; this.si = []; this.sw = []; this.idx = []; this.tier = 0; this.tiers = [[], [], []]; this.n = 0; this.detail = 1; this.snug = 0; this.sit = new Map(); this.bands = []; this.free = 0; this.loose = []; }
  /** what fn models may lose points when the figure is small on screen; everything else (belts, aprons, trims, glasses, straps ...) keeps all of them */
  easy(fn, k = 1) { const f = this.free; this.free = k; fn(); this.free = f; return this; }
  /** 0 = casts shadow + ink + colour, 1 = ink + colour, 2 = colour only */
  at(tier, fn) { const t = this.tier; this.tier = Math.max(t, tier); fn(); this.tier = t; return this; }

  /**
   * Emits a grid of points. rows[i][j] = [x,y,z]. wrap closes j.
   * o: col (css/hex) | rowCol[i] per strip, w: weights fn(p,t,j) or flat array, uv: fn(i,j,t,s)->[u,v], normal: fn(p,n)->n override, flip
   */
  grid(rows, o = {}) {
    const R = rows.length, C = rows[0].length, wrap = o.wrap !== false, JC = wrap ? C : C - 1;
    const N = rows.map((r) => r.map(() => [0, 0, 0])), quad = (i, j) => [rows[i][j], rows[i][(j + 1) % C], rows[i + 1][(j + 1) % C], rows[i + 1][j]];
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < JC; j++) {
      const [a, b, c, d] = quad(i, j), j1 = (j + 1) % C; // quad normal from its diagonals
      const x1 = c[0] - a[0], y1 = c[1] - a[1], z1 = c[2] - a[2], x2 = d[0] - b[0], y2 = d[1] - b[1], z2 = d[2] - b[2];
      const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
      for (const n of [N[i][j], N[i][j1], N[i + 1][j1], N[i + 1][j]]) { n[0] += nx; n[1] += ny; n[2] += nz; }
    }
    const pole = (i) => { const p = rows[i][0]; return rows[i].every((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) < 1e-6); };
    for (let i = 0; i < R; i++) { if ((i === 0 || i === R - 1) && pole(i)) { const s = [0, 0, 0]; N[i].forEach((n) => { s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; }); N[i] = N[i].map(() => s); } }
    // orientation: normals must point away from the local ring centre
    let vote = 0; for (let i = 0; i < R; i++) { const c = [0, 0, 0]; rows[i].forEach((p) => { c[0] += p[0] / C; c[1] += p[1] / C; c[2] += p[2] / C; }); rows[i].forEach((p, j) => { const n = N[i][j]; vote += n[0] * (p[0] - c[0]) + n[1] * (p[1] - c[1]) + n[2] * (p[2] - c[2]); }); }
    const sg = (vote < 0 ? -1 : 1) * (o.flip ? -1 : 1);
    const W = typeof o.w === 'function' ? o.w : null, cc = wrap ? C + 1 : C;
    const n0 = this.n; let prevCol = null, base = 0; this.rowAt = []; const idx = this.tiers[this.tier];
    const emitRow = (i, color) => {
      _c.set(color); const cr = _c.r, cg = _c.g, cb = _c.b, start = this.n; this.rowAt.push({ i, start, C: cc });
      for (let j = 0; j < cc; j++) {
        const p = rows[i][j % C], n = N[i][j % C], l = (Math.hypot(...n) || 1) * sg; let q = [n[0] / l, n[1] / l, n[2] / l];
        const t = i / (R - 1), wt = W ? W(p, t, j) : o.w || [0, 1]; { let z = o.sit ? o.sit(p, t) : p; if (this.sitAll) { let a = 0, b = 0; for (let k = 0; k < wt.length; k += 2) { b += wt[k + 1]; if (wt[k] < 3 || wt[k] === 35 || wt[k] === 36) a += wt[k + 1]; } z = this.sitAll(z, a / (b || 1)); } if (z !== p) this.sit.set(this.n, z); } this.pos.push(...p); this.smo.push(...q); if (o.normal) q = o.normal(p, q); this.nor.push(...q);
        const k = o.shade ? o.shade(p, i / (R - 1), j) : 1; this.col.push(cr * k, cg * k, cb * k);
        if (o.uv) this.uv.push(...o.uv(i, j, t, j / (cc - 1), p)); else this.uv.push(-3, 0);
        this.weights(wt); this.n++;
      }
      return start;
    };
    for (let i = 0; i < R - 1; i++) {
      const col = o.rowCol?.[i] ?? o.col ?? '#ffffff';
      if (col !== prevCol) { base = emitRow(i, col); prevCol = col; }
      const next = emitRow(i + 1, col);
      for (let j = 0; j < JC; j++) {
        const a = base + j, b = base + j + 1, c = next + j + 1, d = next + j; const A = rows[i][j % C], B = rows[i][(j + 1) % C], Cc = rows[i + 1][(j + 1) % C], D = rows[i + 1][j % C];
        const same = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-7;
        // computed normal = (c-a)x(d-b): matches winding a,b,c when sg>0
        if (!same(A, B)) sg > 0 ? idx.push(a, b, c) : idx.push(a, c, b);
        if (!same(Cc, D)) sg > 0 ? idx.push(a, c, d) : idx.push(a, d, c);
      }
      base = next;
    }
    if (this.free) this.loose.push([n0, this.n, this.snug]); return this;
  }
  weights(w) {
    const e = []; for (let i = 0; i < w.length; i += 2) if (w[i + 1] > 0.004) e.push([w[i], w[i + 1]]);
    if (e.length > 4) { e.sort((a, b) => b[1] - a[1]); e.length = 4; } let s = 0; for (const x of e) s += x[1];
    for (let k = 0; k < 4; k++) { this.si.push(e[k]?.[0] || 0); this.sw.push(e[k] ? e[k][1] / s : 0); }
  }

  /**
   * Loft through rings (see sag/hor). o: seg | angs, sub, mod(ang,t,p)->radius factor, capA/capB ('round'|'flat'|null), lipB/lipA (turn-in metres),
   * rect [x0,y0,x1,y1] cloth-atlas rectangle, plus every grid option.
   */
  loft(rings, o = {}) {
    const rr = refine(rings, this.detail || o.fine ? o.sub ?? 2 : 1), angs = o.angs || angles(o.seg || 14), rows = [], rowCol = [];
    const T = o.xf, pt = (r, a, k = 1) => { const e = 2 / r.e, cu = signPow(Math.cos(a), e) * k, cv = signPow(Math.sin(a), e) * k; return [r.c[0] + r.u[0] * cu + r.v[0] * cv, r.c[1] + r.u[1] * cu + r.v[1] * cv, r.c[2] + r.u[2] * cu + r.v[2] * cv]; };
    const push = (row, col) => { rows.push(T ? row.map(T) : row); rowCol.push(col); };
    const along = (i, s, amt) => { const a = rr[i].c, b = rr[i + s].c, l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1; return [(a[0] - b[0]) / l * amt, (a[1] - b[1]) / l * amt, (a[2] - b[2]) / l * amt]; };
    const size = (r) => Math.min(Math.hypot(...r.u), Math.hypot(...r.v)); const col0 = rr[0].col ?? o.col, L = rr.length - 1;
    const cap = (i, s, kind) => { // from pole towards the ring
      const r = rr[i], q = size(r), bulge = kind === 'flat' ? 0.0 : (o.bulge ?? 0.55) * q, d = along(i, s, 1), mk = (k, h) => angs.map((a) => { const p = pt(r, a, k); return [p[0] + d[0] * h, p[1] + d[1] * h, p[2] + d[2] * h]; });
      const c = r.c.map((v, j) => v + d[j] * bulge); return [angs.map(() => c), mk(0.72, bulge * 0.72)];
    };
    const lip = (i, s, amt) => { const d = along(i, s, -amt); return angs.map((a, j) => { const p = pt(rr[i], a, (1 - amt * 1.1 / size(rr[i]))); return [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; }); };
    if (o.capA !== null && !o.lipA) { const [c, m] = cap(0, 1, o.capA); push(c, col0); push(m, col0); } else if (o.lipA) push(lip(0, 1, o.lipA), col0);
    rr.forEach((r, i) => { const t = i / L; push(angs.map((a, j) => pt(r, a, o.mod ? o.mod(a, t, r) : 1)), i === L ? (rr[L - 1].col ?? r.col ?? o.col) : r.col ?? o.col); });
    if (o.capB !== null && !o.lipB) { const [c, m] = cap(L, -1, o.capB); push(m, rowCol.at(-1)); push(c, rowCol.at(-1)); } else if (o.lipB) { const q = lip(L, -1, o.lipB); if (o.lipCol) rowCol[rowCol.length - 1] = o.lipCol; push(q, rowCol.at(-1)); }
    const g = { ...o, rowCol }; if (o.rect) g.uv = rectUV(o.rect); return this.grid(rows, g);
  }
  /** Open cloth panel wrapped on rings between angles arc=[a0,a1]; edges and hems are turned in so ink lines close. */
  shell(rings, o = {}) {
    const rr = refine(rings, this.detail ? o.sub ?? 2 : 1), [a0, a1] = o.arc, n = o.seg || 10, L = rr.length - 1, th = o.th ?? 0.012, rows = [], rowCol = [];
    const pt = (r, a, k) => { const e = 2 / r.e, cu = signPow(Math.cos(a), e), cv = signPow(Math.sin(a), e), s = Math.min(Math.hypot(...r.u), Math.hypot(...r.v)), kk = 1 - k / s; return [r.c[0] + (r.u[0] * cu + r.v[0] * cv) * kk, r.c[1] + (r.u[1] * cu + r.v[1] * cv) * kk, r.c[2] + (r.u[2] * cu + r.v[2] * cv) * kk]; };
    const row = (r, i, inn = 0) => { const t = i / L, A0 = o.edge0 ? a0 + o.edge0(t) : a0, A1 = o.edge1 ? a1 + o.edge1(t) : a1, out = [pt(r, A0, th * 2)]; for (let j = 0; j <= n; j++) { const a = lerp(A0, A1, j / n); const p = pt(r, a, inn - (o.mod ? o.mod(a, t) : 0)); if (o.drop) p[1] += o.drop(j / n, t); out.push(p); } out.push(pt(r, A1, th * 2)); return out; };
    if (o.lipA !== null) { rows.push(row(rr[0], 0, th * 2)); rowCol.push(rr[0].col ?? o.col); }
    rr.forEach((r, i) => { rows.push(row(r, i)); rowCol.push(i === L ? rr[L - 1].col ?? o.col : r.col ?? o.col); });
    if (o.lipB !== null) { rows.push(row(rr[L], L, th * 2)); rowCol.push(rowCol.at(-1)); }
    const fl = orient(rows, rr); if (o.xf) rows.forEach((r, i) => { rows[i] = r.map(o.xf); });
    const c = [0, 0, 0]; rr.forEach((r) => r.c.forEach((v, j) => (c[j] += v / rr.length)));
    const g = { ...o, rowCol, wrap: false }; if (o.rect) g.uv = rectUV(o.rect);
    if (o.rect && o.angUV) { const u = rectUV(o.rect); g.uv = (i, j, t) => { const A0 = o.edge0 ? o.edge0(t) : 0, A1 = a1 - a0 + (o.edge1 ? o.edge1(t) : 0); return u(i, j, t, lerp(A0, A1, clamp((j - 1) / n)) / (a1 - a0)); }; }
    // orientation: compare to ring centre, not to the panel centre
    return this.grid(rows, { ...g, flip: fl });
  }
  /** The surface built so far between two vertex numbers, for laying things on top. skip(weights of a vertex) leaves triangles out. */
  surface(from = 0, to = this.n, skip) {
    const out = [], { pos } = this, no = skip ? (v) => skip(this.si.slice(v * 4, v * 4 + 4), this.sw.slice(v * 4, v * 4 + 4), v) : () => false; for (const t of this.tiers) for (let i = 0; i < t.length; i += 3) { const a = t[i], b = t[i + 1], c = t[i + 2]; if (a < from || b < from || c < from || a >= to || b >= to || c >= to || (skip && (no(a) || no(b) || no(c)))) continue; out.push([a, b, c, pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2], pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]]); } return out;
  }
  /** farthest crossing of the ray o + d*t (0 < t < max) with a surface: { t, w: skin weights there } or null */
  hit(S, o, d, max = 1) {
    let F = S.balls; if (!F) { F = S.balls = new Float64Array(S.length * 4); S.forEach((k, i) => { const x = (k[6] + k[9]) / 3, y = (k[7] + k[10]) / 3, z = (k[8] + k[11]) / 3; F[i * 4] = k[3] + x; F[i * 4 + 1] = k[4] + y; F[i * 4 + 2] = k[5] + z; F[i * 4 + 3] = Math.max(x * x + y * y + z * z, (k[6] - x) ** 2 + (k[7] - y) ** 2 + (k[8] - z) ** 2, (k[9] - x) ** 2 + (k[10] - y) ** 2 + (k[11] - z) ** 2) * 1.01 + 1e-9; }); } // a ball around every triangle: most are passed over at a glance
    const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; let bt = -1, bk = null, bu = 0, bv = 0; for (let i = 0, f = 0; i < S.length; i++, f += 4) {
      const ex = F[f] - o[0], ey = F[f + 1] - o[1], ez = F[f + 2] - o[2], ed = ex * d[0] + ey * d[1] + ez * d[2]; if (ex * ex + ey * ey + ez * ez - ed * ed / dd > F[f + 3]) continue; const k = S[i];
      const px = d[1] * k[11] - d[2] * k[10], py = d[2] * k[9] - d[0] * k[11], pz = d[0] * k[10] - d[1] * k[9], det = k[6] * px + k[7] * py + k[8] * pz; if (Math.abs(det) < 1e-12) continue; const x = o[0] - k[3], y = o[1] - k[4], z = o[2] - k[5], u = (x * px + y * py + z * pz) / det; if (u < -1e-4 || u > 1.0001) continue;
      const qx = y * k[8] - z * k[7], qy = z * k[6] - x * k[8], qz = x * k[7] - y * k[6], v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < -1e-4 || u + v > 1.0001) continue; const t = (k[9] * qx + k[10] * qy + k[11] * qz) / det; if (t > bt && t > 0 && t < max) { bt = t; bk = k; bu = u; bv = v; }
    }
    if (!bk) return null; const m = {}; [[bk[0], 1 - bu - bv], [bk[1], bu], [bk[2], bv]].forEach(([v, q]) => { for (let i = 0; i < 4; i++) { const w = this.sw[v * 4 + i] * q; if (w > 0.002) m[this.si[v * 4 + i]] = (m[this.si[v * 4 + i]] || 0) + w; } }); return { t: bt, k: bk, w: Object.entries(m).flatMap(([b, w]) => [+b, w]) };
  }
  /**
   * A flat band laid over whatever is already there. pts: rough path [{ p, n }] (n = outward), W half width, T thickness; o.S = surface, o.reach = how far it may be lifted.
   * Every edge point finds the surface below it, the band is then pulled taut and takes over the skin weights of the cloth it lies on.
   */
  drape(pts, W, T, o) {
    const n = pts.length, R = [], back = o.back ?? 0.14, reach = o.reach ?? 0.1, tan = (i) => { const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(n - 1, i + 1)].p; return norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); };
    for (let i = 0; i < n; i++) { const { p, n: q } = pts[i], t = tan(i), k = dot(q, t), nn = norm([q[0] - t[0] * k, q[1] - t[1] * k, q[2] - t[2] * k]), s = cross(t, nn), at = (x) => { const c = [p[0] + s[0] * x, p[1] + s[1] * x, p[2] + s[2] * x], h = this.hit(o.S, [c[0] - nn[0] * back, c[1] - nn[1] * back, c[2] - nn[2] * back], nn, back + reach); return { h: h ? h.t - back : -Infinity, w: h?.w }; }; const L = at(-W), M = at(0), Z = at(W); R.push({ p, nn, s, h: [L.h, M.h, Z.h], w: M.w || L.w || Z.w, free: pts[i].free, tuck: pts[i].tuck }); }
    for (const r of R) { const m = Math.max(...r.h); r.h = r.h.map((v) => (r.tuck ? 0 : r.free ? Math.max(0, v) : m === -Infinity ? 0 : Math.max(v, m - 0.012))); } // the band stiffens across: no edge folds down into a crease
    for (let k = 0; k < 6; k++) for (let i = 1; i < n - 1; i++) { const A = R[i - 1], r = R[i], C = R[i + 1]; for (let j = 0; j < 3; j++) { const f = (q, x) => q.p[x] + q.nn[x] * q.h[j], mid = [0, 1, 2].map((x) => (f(A, x) + f(C, x)) / 2 - r.p[x]), v = dot(mid, r.nn) - 0.0015; if (v > r.h[j]) r.h[j] = v; } }
    const P3 = (r, j, h = r.h[j]) => [0, 1, 2].map((x) => r.p[x] + r.s[x] * (j - 1) * W + r.nn[x] * h);
    for (let k = 0; k < 4; k++) for (let i = 0; i < n - 1; i++) for (const f of [0.2, 0.5, 0.8]) for (let j = 0; j < 3; j++) { // cloth that bulges between two rows lifts them both
      const A = R[i], C = R[i + 1], a = P3(A, j), c = P3(C, j), m = [0, 1, 2].map((x) => lerp(a[x], c[x], f)), nn = norm([0, 1, 2].map((x) => lerp(A.nn[x], C.nn[x], f))), h = this.hit(o.S, [m[0] - nn[0] * 0.02, m[1] - nn[1] * 0.02, m[2] - nn[2] * 0.02], nn, 0.02 + reach); if (h && h.t > 0.02) { const u = (h.t - 0.02) * 1.02; if (!A.free) A.h[j] += u * (C.free ? 1.4 : f < 0.5 ? 1 : 0.55); if (!C.free) C.h[j] += u * (A.free ? 1.4 : f > 0.5 ? 1 : 0.55); } }
    const rows = [], ws = [], off = o.off ?? 0.002; R.forEach((r) => { const P = (x, h) => [0, 1, 2].map((j) => r.p[j] + r.s[j] * x + r.nn[j] * h); rows.push([P(-W, r.h[0] - 0.012), P(-W, r.h[0] + off + T * 0.75), P(0, r.h[1] + off + T), P(W, r.h[2] + off + T * 0.75), P(W, r.h[2] - 0.012)]); ws.push(r.w || o.w0 || [2, 1]); });
    const at = this.n; this.grid(rows, { col: o.col, wrap: false, w: (p, t) => ws[Math.round(t * (n - 1))], uv: o.uv }); this.bands.push({ kind: o.kind, from: at, to: this.n, S: o.S }); return this;
  }
  /** Tapered sculpted lock / ribbon along points. out(p)->outward dir. W,T half sizes, prof(t) taper. */
  lock(points, W, T, o = {}) {
    const n0 = o.n || 5, n = this.detail || n0 < 4 ? n0 : n0 - 1, m = o.seg || 6, rows = [], out = o.out || ((p) => [p[0], p[1] - (o.cy || 0), p[2]]), prof = o.prof || ((t) => Math.min(1, 0.62 + t * 1.6) * (1 - Math.max(0, t - 0.3) / 0.7) ** 0.75);
    const at = (t) => { const f = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), k = f - i, g = (q) => points[clamp(q, 0, points.length - 1)]; return [0, 1, 2].map((j) => catmull(g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j], k)); };
    const M = o.open ? m + 1 : m, ang = (j) => (o.open ? -0.22 + (j / m) * (Math.PI + 0.44) : (j / m) * Math.PI * 2);
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = at(t), a = at(Math.max(0, t - 0.02)), b = at(Math.min(1, t + 0.02)), d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let q = out(p); const dd = dot(q, d); q = norm([q[0] - d[0] * dd, q[1] - d[1] * dd, q[2] - d[2] * dd]); let s = cross(d, q);
      if (o.twist) { const c = Math.cos(o.twist * t), z = Math.sin(o.twist * t), q2 = [0, 1, 2].map((j) => q[j] * c + s[j] * z), s2 = [0, 1, 2].map((j) => s[j] * c - q[j] * z); q = q2; s = s2; }
      const k = prof(t); if (i === 0 && !o.open) rows.push(new Array(M).fill(p));
      if (k < 0.02) rows.push(new Array(M).fill(p)); else rows.push(Array.from({ length: M }, (_, j) => { const A = ang(j), c = signPow(Math.cos(A), 2 / (o.e || 1.7)), z = signPow(Math.sin(A), 2 / (o.e || 1.7)) * (Math.sin(A) < 0 ? o.under ?? 0.5 : 1); const dip = o.open && (j === 0 || j === m) ? T * 0.9 : 0; return [0, 1, 2].map((x) => p[x] + s[x] * c * W * k + q[x] * (z * T * k ** 0.8 - dip)); }));
    }
    if (prof(1) >= 0.02) { const p = at(1); rows.push(new Array(M).fill(p)); }
    return this.grid(rows, o.open ? { ...o, wrap: false } : o);
  }
  get count() { return (this.tiers[0].length + this.tiers[1].length + this.tiers[2].length) / 3; }
  build() {
    this.idx = [].concat(...this.tiers);
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('aSmooth', f(this.smo, 3)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('uv', f(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); g.setAttribute('skinWeight', f(this.sw, 4)); g.setIndex(this.n > 65535 ? this.idx : new THREE.BufferAttribute(new Uint16Array(this.idx), 1)); g.userData.shadowCount = this.tiers[0].length; g.userData.inkCount = this.tiers[0].length + this.tiers[1].length;
    if (this.sit.size) { // same mesh with the cloth over the legs reshaped for a chair; everything but positions is shared
      const q = new Float32Array(this.pos); for (const [i, p] of this.sit) q.set(p, i * 3); const s = new THREE.BufferGeometry(); for (const k in g.attributes) s.setAttribute(k, k === 'position' ? new THREE.BufferAttribute(q, 3) : g.attributes[k]); s.setIndex(g.index); Object.assign(s.userData, g.userData); g.userData.sit = s;
    }
    return g;
  }
}
function orient(rows, rr) { // true when the automatic (panel centroid) vote would disagree with the body axis
  const ax = rr[Math.floor(rr.length / 2)].c, C = rows[0].length, m = rows[Math.floor(rows.length / 2)], c = [0, 0, 0]; m.forEach((p) => p.forEach((v, j) => (c[j] += v / C)));
  const i = Math.floor(rows.length / 2), j = Math.floor(C / 2), a = rows[i][j], b = rows[i][j + 1], d = rows[i + 1][j], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = cross(e1, e2);
  let vote = 0; for (let r = 0; r < rows.length; r++) { const cc = [0, 0, 0]; rows[r].forEach((p) => p.forEach((v, k) => (cc[k] += v / C))); rows[r].forEach((p, q) => { if (q + 1 < C && r + 1 < rows.length) { const b1 = rows[r][q + 1], d1 = rows[r + 1][q], nn = cross([b1[0] - p[0], b1[1] - p[1], b1[2] - p[2]], [d1[0] - p[0], d1[1] - p[1], d1[2] - p[2]]); vote += nn[0] * (p[0] - cc[0]) + nn[1] * (p[1] - cc[1]) + nn[2] * (p[2] - cc[2]); } }); }
  const want = dot(n, [a[0] - ax[0], a[1] - ax[1], a[2] - ax[2]]); return Math.sign(want) !== Math.sign(vote);
}
/** Maps grid (s around, t along) into an atlas rectangle given in 0..1 with y down. */
export const rectUV = ([x0, y0, x1, y1]) => (i, j, t, s) => [lerp(x1, x0, clamp(s, 0.006, 0.994)), 1 - lerp(y0, y1, clamp(t, 0.01, 0.99))];
export const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
