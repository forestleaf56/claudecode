// Painting toolkit: tileable noise fields, brush-dab maps, cell layouts and the "finish" pass that turns flat
// colour + height into a gouache-like surface (warm lit edges upper-left, violet cavities, visible brushwork).
import { rng as baseRng } from '../core/rng.js';
// While wrap() repeats a mark on the opposite edge, random draws are replayed so both copies are identical (no seams).
let tape = null, at = 0;
export function rng(seed) {
  const b = baseRng(seed), r = () => { if (!tape) return b(); if (at === tape.length) tape.push(b()); return tape[at++]; };
  r.range = (lo, hi) => lo + (hi - lo) * r(); r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1)); r.pick = (a) => a[Math.floor(r() * a.length)]; r.chance = (p) => r() < p; return r;
}
export const hex = (h) => (Array.isArray(h) ? h : h[0] === 'r' ? h.match(/[\d.]+/g).slice(0, 3).map(Number) : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const ss = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
/** Hue-shifted shading of a colour: l<0 goes to violet shadow, l>0 to warm light. */
export function shade(c, l) {
  c = hex(c);
  if (l < 0) return [c[0] * (1 + l * 0.72), c[1] * (1 + l * 0.84), c[2] * (1 + l * 0.58)];
  return [c[0] + (255 - c[0]) * l * 0.85, c[1] + (246 - c[1]) * l * 0.74, c[2] + (190 - c[2]) * l * 0.5];
}
/** Random painter's variation: value, warm/cool and green shift. */
export function vary(c, r, v = 0.1, w = 0.05) {
  c = hex(c); const k = 1 + (r() * 2 - 1) * v, t = (r() * 2 - 1) * w, g = (r() * 2 - 1) * w * 0.5;
  return [c[0] * k * (1 + t), c[1] * k * (1 + g), c[2] * k * (1 - t * 1.25)];
}
export function canvas(w, h = w, read = true) { let c; if (typeof document === 'undefined') c = new OffscreenCanvas(w, h); else { c = document.createElement('canvas'); c.width = w; c.height = h; } const g = c.getContext('2d', { willReadFrequently: read }); g.lineCap = g.lineJoin = 'round'; return g; }

// ---------- noise ----------
function perlin(out, N, period, amp, r) {
  const G = new Float32Array(period * period * 2); for (let i = 0; i < period * period; i++) { const a = r() * 6.2832; G[i * 2] = Math.cos(a); G[i * 2 + 1] = Math.sin(a); }
  const k = period / N, fx = new Float32Array(N), ux = new Float32Array(N), x0 = new Int32Array(N), x1 = new Int32Array(N);
  for (let x = 0; x < N; x++) { const p = x * k, i = p | 0, f = p - i; x0[x] = i * 2; x1[x] = ((i + 1) % period) * 2; fx[x] = f; ux[x] = f * f * f * (f * (f * 6 - 15) + 10); }
  for (let y = 0, o = 0; y < N; y++) {
    const a = (x0[y] >> 1) * period * 2, b = (x1[y] >> 1) * period * 2, fy = fx[y], uy = ux[y];
    for (let x = 0; x < N; x++, o++) {
      const f = fx[x], u = ux[x], i = x0[x], j = x1[x];
      const p = G[a + i] * f + G[a + i + 1] * fy, q = G[a + j] * (f - 1) + G[a + j + 1] * fy;
      const s = G[b + i] * f + G[b + i + 1] * (fy - 1), t = G[b + j] * (f - 1) + G[b + j + 1] * (fy - 1);
      const m = p + (q - p) * u, n = s + (t - s) * u; out[o] += (m + (n - m) * uy) * amp;
    }
  }
}
function fbm(S, period, oct, gain, seed) {
  const N = Math.min(512, S), r = rng(seed), a = new Float32Array(N * N); let amp = 1.5;
  for (let o = 0; o < oct; o++, period *= 2, amp *= gain) perlin(a, N, period, amp, r);
  if (N === S) return a;
  const k = S / N, out = new Float32Array(S * S);
  for (let y = 0, i = 0; y < S; y++) { const v = y / k, y0 = v | 0, fy = v - y0, A = y0 * N, B = ((y0 + 1) % N) * N;
    for (let x = 0; x < S; x++, i++) { const u = x / k, x0 = u | 0, fx = u - x0, x1 = (x0 + 1) % N; const p = a[A + x0] + (a[A + x1] - a[A + x0]) * fx, q = a[B + x0] + (a[B + x1] - a[B + x0]) * fx; out[i] = p + (q - p) * fy; } }
  return out;
}
const fcache = new Map(); const memo = (k, f) => { if (!fcache.has(k)) fcache.set(k, f()); return fcache.get(k); };
/** Shared tileable fields for a size: a,b = low blotches (~4 per tile), c = medium (~14), d = small (~40). Range about -1..1. */
export const fields = (S) => ({
  a: memo('a' + S, () => fbm(S, 4, 4, 0.5, 'fa')), b: memo('b' + S, () => fbm(S, 3, 4, 0.5, 'fb')),
  c: memo('c' + S, () => fbm(S, 14, 3, 0.5, 'fc')), d: memo('d' + S, () => fbm(S, 40, 2, 0.6, 'fd')), M: S - 1, L: Math.log2(S),
});
/** Brush-dab map: every pixel knows the vector to the centre of the dab that covers it, and a bristle tone. */
export function dabs(S, kind = 'flow') {
  if (kind === 'v') return memo('dabv' + S, () => { const h = dabs(S, 'h'), n = S * S, dx = new Int8Array(n), dy = new Int8Array(n), tn = new Int8Array(n); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, j = x * S + y; dx[i] = h.dy[j]; dy[i] = h.dx[j]; tn[i] = h.tn[j]; } return { dx, dy, tn }; });
  return memo('dab' + kind + S, () => {
    const n = S * S, dx = new Int8Array(n), dy = new Int8Array(n), tn = new Int8Array(n), r = rng('dab' + kind), F = fields(S), M = S - 1;
    const cfg = { flow: [19, 7], h: [34, 4], fine: [9, 4], fat: [27, 11] }[kind] || [19, 7]; const [hl, hw] = cfg, count = Math.round((n / (hl * hw * 4)) * 3.2);
    const bris = new Float32Array(64), len = new Float32Array(64);
    for (let q = 0; q < count; q++) {
      const cx = (r() * S) | 0, cy = (r() * S) | 0, s = 0.65 + r() * 0.7, L = hl * s, W = hw * s;
      const a = kind === 'h' ? (r() - 0.5) * 0.14 : F.a[(cy * S + cx)] * 3.4 + 0.7 + (r() - 0.5) * 0.7, ca = Math.cos(a), sa = Math.sin(a);
      const nb = Math.max(3, W | 0); for (let i = 0; i <= nb; i++) { bris[i] = (r() - 0.5) * 14; len[i] = 0.68 + r() * 0.32; }
      const tone = (r() - 0.5) * 22, ex = Math.ceil(Math.abs(L * ca) + Math.abs(W * sa)), ey = Math.ceil(Math.abs(L * sa) + Math.abs(W * ca));
      for (let y = -ey; y <= ey; y++) { const Y = ((cy + y) & M) * S;
        for (let x = -ex; x <= ex; x++) {
          const u = (x * ca + y * sa) / L, v = (y * ca - x * sa) / W; if (v < -1 || v > 1) continue;
          const bi = ((v * 0.5 + 0.5) * nb) | 0, uu = u < 0 ? -u : u; if (uu > len[bi] * (1 - v * v * 0.35)) continue;
          const i = Y + ((cx + x) & M); dx[i] = -x; dy[i] = -y; tn[i] = tone + bris[bi];
        } }
    }
    return { dx, dy, tn };
  });
}

// ---------- layer ----------
const pool = new Map(); const buf = (k, n) => { k += n; if (!pool.has(k)) pool.set(k, new Float32Array(n)); return pool.get(k); };
/** Frees the scratch buffers after loading (they are recreated on demand). */
export function freeScratch() { pool.clear(); fcache.clear(); }
export class Layer {
  constructor(S, seed) { this.S = S; this.seed = seed; const n = (this.n = S * S); this.R = buf('r', n); this.G = buf('g', n); this.B = buf('b', n); this.H = buf('h', n).fill(0); this.K = buf('k', n).fill(0); this.F = fields(S); this.r = rng(seed); this.ox = (this.r() * S) | 0; this.oy = (this.r() * S) | 0; }
  /** K = moss/vegetation mask filled by moss(); H = height in px. */
  set(i, r, g, b) { this.R[i] = r; this.G[i] = g; this.B[i] = b; }
  mixAt(i, c, t) { this.R[i] += (c[0] - this.R[i]) * t; this.G[i] += (c[1] - this.G[i]) * t; this.B[i] += (c[2] - this.B[i]) * t; }
  /** hue-shifted light at pixel */
  lit(i, l) {
    if (l < 0) { this.R[i] *= 1 + l * 0.72; this.G[i] *= 1 + l * 0.84; this.B[i] *= 1 + l * 0.58; }
    else { this.R[i] += (255 - this.R[i]) * l * 0.85; this.G[i] += (246 - this.G[i]) * l * 0.74; this.B[i] += (190 - this.B[i]) * l * 0.5; }
  }
  fill(fn) { const S = this.S; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) fn(i, x, y); return this; }
  /** Draw a flat design on a 2D canvas and load it as colour. */
  draw(bg, fn) { const S = this.S, g = canvas(S); g.fillStyle = bg; g.fillRect(0, 0, S, S); fn(g, S); const d = g.getImageData(0, 0, S, S).data; for (let i = 0, j = 0; i < this.n; i++, j += 4) { this.R[i] = d[j]; this.G[i] = d[j + 1]; this.B[i] = d[j + 2]; } return this; }
  /** Big soft hue/value drift so nothing is ever one flat colour. */
  drift(v = 0.1, w = 0.05, scale = 1) {
    const { a, b, M } = this.F, S = this.S, { ox, oy } = this;
    for (let y = 0, i = 0; y < S; y++) { const A = ((y * scale + oy) & M) * S, C = ((y * scale + ox) & M) * S; for (let x = 0; x < S; x++, i++) { const n = a[A + ((x * scale + ox) & M)], m = b[C + ((x * scale + oy) & M)]; const k = 1 + n * v; this.R[i] *= k * (1 + m * w); this.G[i] *= k; this.B[i] *= k * (1 - m * w * 1.5); } }
    return this;
  }
  /** Painted moss: amount 0..1, prefers low H (joints). */
  moss(amount, c1 = [101, 120, 54], c2 = [152, 164, 78], cavity = 0.5, edge = 10) {
    if (amount <= 0) return this; const { a, c, d, M } = this.F, S = this.S, { ox, oy, H, K } = this, th = 0.62 - amount * 0.95;
    for (let y = 0, i = 0; y < S; y++) { const A = ((y + oy + 77) & M) * S, Y = y * S; for (let x = 0; x < S; x++, i++) {
      const n = a[A + ((x + ox + 31) & M)] * 0.85 + c[Y + x] * 0.35, h = H[i] / edge, cav = h < 1 ? (1 - (h < 0 ? 0 : h)) * cavity : 0;
      const m = ss(th, th + 0.2, n + cav); if (m <= 0.01) continue; const t = ss(-0.35, 0.45, d[Y + x] + c[A + x] * 0.7), q = m * 0.92;
      this.R[i] += (c1[0] + (c2[0] - c1[0]) * t - this.R[i]) * q; this.G[i] += (c1[1] + (c2[1] - c1[1]) * t - this.G[i]) * q; this.B[i] += (c1[2] + (c2[2] - c1[2]) * t - this.B[i]) * q;
      H[i] += m * (1.5 + d[Y + x] * 3); K[i] = m;
    } }
    return this;
  }
  /** Final painterly resolve -> 2D context of an opaque canvas. */
  finish({ dab = 'flow', pull = 0.7, emboss = 0.3, tone = 0.5, off = 1, tint = null, tintK = 0.85, sat = 1 } = {}) {
    const S = this.S, M = S - 1, { R, G, B, H, F } = this, D = dabs(S, dab), g = canvas(S), im = g.createImageData(S, S), o = im.data, { dx, dy, tn } = D, e = emboss * 0.5, tk = tone / 128;
    let T = null, avg = 1; if (tint) { T = hex(tint); let s = 0; for (let i = 0; i < this.n; i += 97) s += R[i] * 0.3 + G[i] * 0.59 + B[i] * 0.11; avg = s / Math.ceil(this.n / 97); }
    const d = F.d;
    for (let y = 0, i = 0, j = 0; y < S; y++) { const yu = ((y - off) & M) * S, yd = ((y + off) & M) * S;
      for (let x = 0; x < S; x++, i++, j += 4) {
        const k = (((y + dy[i] * pull) & M) * S) + ((x + dx[i] * pull) & M);
        let r = R[k] * 0.72 + R[i] * 0.28, q = G[k] * 0.72 + G[i] * 0.28, b = B[k] * 0.72 + B[i] * 0.28;
        if (T) { const l = (r * 0.3 + q * 0.59 + b * 0.11) / avg; r += (T[0] * l - r) * tintK; q += (T[1] * l - q) * tintK; b += (T[2] * l - b) * tintK; }
        const xu = (x - off) & M, xd = (x + off) & M;
        let l = (H[yd + xd] - H[yu + xu]) * e; l = l > 0.55 ? 0.55 : l < -0.6 ? -0.6 : l; l += tn[i] * tk + d[i] * 0.03;
        if (l < 0) { r *= 1 + l * 0.8; q *= 1 + l * 0.92; b *= 1 + l * 0.64; } else { r += (278 - r) * l * 0.62; q += (258 - q) * l * 0.55; b += (205 - b) * l * 0.34; }
        if (sat !== 1) { const m = r * 0.3 + q * 0.59 + b * 0.11; r = m + (r - m) * sat; q = m + (q - m) * sat; b = m + (b - m) * sat; }
        o[j] = r; o[j + 1] = q; o[j + 2] = b; o[j + 3] = 255;
      } }
    g.putImageData(im, 0, 0); return g;
  }
}

// ---------- cell layouts: id, d (px to edge, <0 = joint), a (along), c (across) ----------
export function layoutArrays(S) { const n = S * S; return { id: buf('id', n), d: buf('d', n), a: buf('al', n), c: buf('ac', n) }; }
/** Rounded irregular stones from a wrapped point set. sx,sy = metric; round = corner radius px; gap = joint half width px. */
export function voronoi(S, pts, { gap = 5, round = 14, warp = 8, sx = 1, sy = 1 } = {}) {
  const O = layoutArrays(S), h = S >> 1, F = fields(S), B = 24, bs = S / B, n = pts.length;
  // candidate lists per bucket
  const rad = 2.1 * Math.sqrt((S * S) / n) * Math.max(1, sx / sy, sy / sx) ** 0.5, cand = [];
  for (let by = 0; by < B; by++) for (let bx = 0; bx < B; bx++) { const l = [], X = (bx + 0.5) * bs, Y = (by + 0.5) * bs;
    pts.forEach((p, id) => { let x = p[0] - X, y = p[1] - Y; x -= Math.round(x / S) * S; y -= Math.round(y / S) * S; const q = Math.hypot(x * sx, y * sy); const w = p[2] || 0; if (q < rad + w) l.push([q - w, (x + X) * sx, (y + Y) * sy, id, w * w]); });
    l.sort((p, q) => p[0] - q[0]); cand.push(new Float64Array(l.slice(0, 18).flatMap((q) => q.slice(1)))); }
  const dl = buf('vd', h * h), il = buf('vi', h * h), kr = round;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < h; x++, i++) {
    const X0 = x * 2, Y0 = y * 2, w = Y0 * S + X0; const X = X0 + F.c[w] * warp, Y = Y0 + F.c[((Y0 + 300) & (S - 1)) * S + X0] * warp;
    let bx = Math.floor(X / bs), by = Math.floor(Y / bs), ax = 0, ay = 0; if (bx < 0) { bx += B; ax = S; } else if (bx >= B) { bx -= B; ax = -S; } if (by < 0) { by += B; ay = S; } else if (by >= B) { by -= B; ay = -S; }
    const L = cand[by * B + bx], px = (X + ax) * sx, py = (Y + ay) * sy; let bd = 1e9, bi = 0;
    for (let k = 0; k < L.length; k += 4) { const ex = L[k] - px, ey = L[k + 1] - py, e = ex * ex + ey * ey - L[k + 3]; if (e < bd) { bd = e; bi = k; } }
    const qx = L[bi], qy = L[bi + 1], qw = L[bi + 3]; let m = 1e3;
    for (let k = 0; k < L.length; k += 4) { if (k === bi) continue; const ex = L[k] - qx, ey = L[k + 1] - qy, len = Math.sqrt(ex * ex + ey * ey); const t = ((L[k] + qx) * 0.5 - px) * (ex / len) + ((L[k + 1] + qy) * 0.5 - py) * (ey / len) + (qw - L[k + 3]) / (2 * len);
      const u = kr - Math.abs(m - t); m = (m < t ? m : t) - (u > 0 ? (u * u) / (4 * kr) : 0); }
    dl[i] = m - gap; il[i] = L[bi + 2];
  }
  const { id, d } = O; const hm = h - 1;
  for (let y = 0, i = 0; y < S; y++) { const y0 = y >> 1, A = y0 * h, C = ((y0 + 1) & hm) * h, fy = (y & 1) * 0.5; for (let x = 0; x < S; x++, i++) { const x0 = x >> 1, x1 = (x0 + 1) & hm, fx = (x & 1) * 0.5; const p = dl[A + x0] + (dl[A + x1] - dl[A + x0]) * fx, q = dl[C + x0] + (dl[C + x1] - dl[C + x0]) * fx; d[i] = p + (q - p) * fy; id[i] = il[A + x0]; } }
  O.n = n; return O;
}
/** Jittered courses of points (rubble walls, cobbles). rows, cols, jitter 0..1. */
export function coursed(S, rows, cols, jit, r) {
  const pts = [], h = S / rows; for (let j = 0; j < rows; j++) { let x = (j & 1 ? 0.5 : 0) + r() * 0.3; const ws = []; for (let i = 0; i < cols; i++) ws.push(1 + (r() * 2 - 1) * jit); const t = ws.reduce((a, b) => a + b); ws.forEach((w) => { x += (w / t) * cols; pts.push([((((x - (w / t) * cols * 0.5) / cols) % 1) + 1) % 1 * S, (((j + 0.5 + (r() - 0.5) * jit * 0.55) * h) + S) % S]); }); }
  return pts;
}
/** Paving points [x,y,weight]: courses of three heights with stones of three widths, bent by slow periodic waves. */
export function paving(S, heights, r, { bend = 0.055, jit = 0.2 } = {}) {
  const pts = [], tot = heights.reduce((a, b) => a + b), A = bend * S, k = 6.28318 / S, p1 = r() * 6, p2 = r() * 6, p3 = r() * 6; let y = 0;
  for (const H of heights) { const h = (H / tot) * S, ws = []; let t = 0; while (t < S - h * 0.5) { const w = h * [0.8, 1.15, 1.7][(r() * 3) | 0] * (0.9 + r() * 0.2); ws.push(w); t += w; } let x = r() * S; for (const q of ws) { const w = (q / t) * S, cx = x + w / 2, cy = y + h / 2 + (r() - 0.5) * jit * h; x += w; const X = cx + A * 0.7 * Math.sin(k * cy + p1) + A * 0.25 * Math.sin(2 * k * cy + p2), Y = cy + A * Math.sin(k * cx + p3) + A * 0.45 * Math.sin(2 * k * cx + p1); pts.push([((X % S) + S) % S, ((Y % S) + S) % S, Math.sqrt(w * h) * 0.42]); } y += h; }
  return pts;
}
/** Rounded-rect courses: bricks / planks / slabs. rows = array of row heights (fractions), each row = [[start,len],...] in fractions. */
export function courses(S, rows, { gap = 4, round = 6, wob = 3, vertical = false, ends = true } = {}) {
  const O = layoutArrays(S), F = fields(S), { id, d, a, c } = O; let y0 = 0, n = 0; const R = rows.map((q) => { const o = { y: y0 * S, h: q.h * S, cells: q.cells.map(([s, l]) => ({ s: s * S, l: l * S, id: n++ })) }; y0 += q.h; return o; });
  const lut = new Int16Array(S); for (let i = 0, k = 0; i < S; i++) { while (k < R.length - 1 && i >= R[k + 1].y) k++; lut[i] = k; }
  const cl = R.map((q) => { const t = new Int16Array(S); q.cells.forEach((e, k) => { for (let x = 0; x < Math.ceil(e.l); x++) t[(((e.s + x) | 0) % S + S) % S] = k; }); return t; });
  const M = S - 1;
  for (let yy = 0, i = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++, i++) {
    const w1 = F.b[i] * wob + F.c[i] * wob * 0.3, w2 = F.a[i] * wob; let x = vertical ? yy : xx, y = vertical ? xx : yy; x += w2; y += w1; if (x < 0) x += S; else if (x >= S) x -= S; if (y < 0) y += S; else if (y >= S) y -= S;
    const q = R[lut[y | 0]], e = q.cells[cl[lut[y | 0]][x | 0]]; let u = x - e.s; u -= Math.floor(u / S) * S; const v = y - q.y, ex = ends ? Math.min(u, e.l - u) - gap : 99, ey = Math.min(v, q.h - v) - gap;
    let t; if (ex < round && ey < round) { const p = round - ex, s = round - ey; t = round - Math.sqrt(p * p + s * s); } else t = ex < ey ? ex : ey;
    id[i] = e.id; d[i] = t; a[i] = u; c[i] = v;
  }
  O.n = n; O.rows = R; return O;
}
/** Axis-aligned herringbone. k blocks across the tile; n = length:width. */
export function herring(S, n, k, { gap = 2.5, round = 3 } = {}) {
  const O = layoutArrays(S), { id, d, a, c } = O, w = S / k, P = 2 * n, seen = new Map(); O.vert = [];
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const X = (x / w) | 0, Y = (y / w) | 0, m = (((X - Y) % P) + P) % P, fx = x - X * w, fy = y - Y * w; let u, v, ky; const hz = m < n;
    if (hz) { u = m * w + fx; v = fy; ky = (((X - m) % k + k) % k) * 1000 + Y; } else { const q = P - 1 - m; u = q * w + fy; v = fx; ky = 1e6 + X * 1000 + (((Y - q) % k) + k) % k; }
    let q = seen.get(ky); if (q === undefined) { q = seen.size; seen.set(ky, q); O.vert[q] = !hz; }
    const ex = Math.min(u, n * w - u) - gap, ey = Math.min(v, w - v) - gap; id[i] = q; a[i] = u; c[i] = v; const p = round - ex, s = round - ey; d[i] = p > 0 && s > 0 ? round - Math.sqrt(p * p + s * s) : ex < ey ? ex : ey;
  }
  O.n = seen.size; return O;
}
/** Regular grid of tiles (nx by ny). */
export const gridRows = (nx, ny, shift = 0) => Array.from({ length: ny }, (_, j) => ({ h: 1 / ny, cells: Array.from({ length: nx }, (_, i) => [(i + (j & 1) * shift) / nx, 1 / nx]) }));

// ---------- canvas brush accents ----------
/** Draws fn at every wrapped position that touches the tile. */
export function wrap(g, S, x, y, rad, fn) { tape = []; for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X > -rad && X < S + rad && Y > -rad && Y < S + rad) { g.save(); g.translate(X, Y); at = 0; fn(g); g.restore(); } } tape = null; }
/** Tapered brush stroke along points [[x,y,w],...]. */
export function stroke(g, pts, color) {
  if (pts.length > 2 && pts.length < 8) { const q = [], n = pts.length, k = 4; for (let i = 0; i < n - 1; i++) { const a = pts[i ? i - 1 : 0], b = pts[i], c = pts[i + 1], d = pts[i + 2 < n ? i + 2 : n - 1]; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, m = [0, 0, b[2] + (c[2] - b[2]) * t]; for (let e = 0; e < 2; e++) m[e] = 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3); q.push(m); } } q.push(pts[n - 1]); pts = q; }
  g.fillStyle = color; g.beginPath(); const L = [], R = [];
  for (let i = 0; i < pts.length; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, w = pts[i][2] / 2; L.push([pts[i][0] - (dy / l) * w, pts[i][1] + (dx / l) * w]); R.unshift([pts[i][0] + (dy / l) * w, pts[i][1] - (dx / l) * w]); }
  const A = L.concat(R); g.moveTo(...A[0]); for (let i = 1; i < A.length; i++) g.lineTo(...A[i]); g.closePath(); g.fill();
}
/** Jagged crack polyline with forks; drawn dark with a light lower lip. */
export function crack(g, r, len, w, dark, light, ang = r() * 6.28, fork = 2) {
  const p = [[0, 0, w]]; let x = 0, y = 0, a = ang; const n = Math.max(4, len / 14 | 0);
  for (let i = 1; i <= n; i++) { a += (r() - 0.5) * 1.1; a += (ang - a) * 0.25; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; p.push([x, y, w * (1 - i / n) + 0.4]); }
  g.save(); g.translate(1.3, 1.5); stroke(g, p, light); g.restore(); stroke(g, p, dark);
  for (let f = 0; f < fork; f++) { const q = p[(n * (0.25 + r() * 0.5)) | 0]; g.save(); g.translate(q[0], q[1]); crack(g, r, len * 0.4, w * 0.6, dark, light, ang + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.5), 0); g.restore(); }
}
/** Little grass tuft. */
export function tuft(g, r, h, cols) { const n = 3 + (r() * 4 | 0); for (let i = 0; i < n; i++) { const a = -1.57 + (r() - 0.5) * 1.7, l = h * (0.5 + r() * 0.5), x = (r() - 0.5) * h * 0.5, b = (r() - 0.5) * h * 0.4; stroke(g, [[x, 0, h * 0.13], [x + Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.55, h * 0.12], [x + Math.cos(a) * l + b, Math.sin(a) * l, 0.6]], r.pick(cols)); } }
/** Leaf with midrib. */
export function leaf(g, len, wid, fill, vein, hi) {
  const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(len * 0.2, -wid, len * 0.65, -wid * 0.9, len, 0); p.bezierCurveTo(len * 0.65, wid * 0.9, len * 0.2, wid, 0, 0); g.fillStyle = fill; g.fill(p);
  if (hi) { const q = new Path2D(); q.moveTo(len * 0.08, 0); q.bezierCurveTo(len * 0.25, -wid * 0.85, len * 0.65, -wid * 0.75, len * 0.95, 0); q.closePath(); g.fillStyle = hi; g.fill(q); }
  if (vein) { g.strokeStyle = vein; g.lineWidth = wid * 0.13; g.beginPath(); g.moveTo(-len * 0.06, 0); g.quadraticCurveTo(len * 0.5, wid * 0.06, len * 0.92, 0); g.stroke(); }
}
