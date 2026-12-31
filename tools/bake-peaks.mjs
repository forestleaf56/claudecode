// Second stage of the terrain bake: everything outside the play area. Run after bake-terrain.mjs: node tools/bake-peaks.mjs [pictureDir]
// BAKE_OUT=dir writes there instead of public/assets/terrain, to look at a try first.
// Reads .cache/terrain/far-base.u16 (the plain landscape simulation), raises and carves the ranges with drainage-aligned gullies and
// cliff bands, and paints them once, so that no shader has to. The play area (height.u16) is read and never written.
//   far.u16      1281^2, 8 m cells   far.webp  normal xz, occlusion
//   peaks.webp   2560^2 (peaks-low.webp 1792^2) colour of rock, scree, snow, alp and forest, form shading included
//   suntime.webp 640^2, r: hour the sun first reaches the ground, g: hour it leaves it, both (hour - 5) / 15
import fs from 'node:fs';
import sharp from 'sharp';
const N = 2561, C = 4, FAR = 5120, H = 1024, GN = 1025, FN = 1281, T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);
const F = f => new URL('../public/assets/terrain/' + f, import.meta.url).pathname, O = f => process.env.BAKE_OUT ? process.env.BAKE_OUT + '/' + f : F(f), base = new URL('../.cache/terrain/far-base.u16', import.meta.url).pathname;
if (!fs.existsSync(base)) throw new Error('run tools/bake-terrain.mjs first: it writes .cache/terrain/far-base.u16');
const u16 = f => { const b = fs.readFileSync(f); return new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const raw = u16(base), far = Float32Array.from(raw, v => v / 25 - 40), near = Float32Array.from(u16(F('height.u16')), v => v / 160 - 8);
const layout = JSON.parse(fs.readFileSync(new URL('../src/world/layout.json', import.meta.url)));
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, sm = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const COS = new Float32Array(1024), SIN = new Float32Array(1024); for (let i = 0; i < 1024; i++) { COS[i] = Math.cos(i / 1024 * 2 * Math.PI); SIN[i] = Math.sin(i / 1024 * 2 * Math.PI); }
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  const d = (a, b) => { const r = hash(i + a, j + b) * 1024 | 0; return COS[r] * (f - a) + SIN[r] * (g - b); };
  return 1.5 * mix(mix(d(0, 0), d(1, 0), u), mix(d(0, 1), d(1, 1), u), v);
}
const fbm = (x, y, o) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); [x, y] = [x * 1.6 - y * 1.2 + 13.7, x * 1.2 + y * 1.6 + 7.1]; a *= 0.5; } return s; };
const ridged = (x, y, o) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y)); n = n * n * w; w = Math.min(1, n * 2); s += a * n; [x, y] = [x * 1.6 - y * 1.2 + 3.1, x * 1.2 + y * 1.6 + 9.2]; a *= 0.5; } return s; };
function blur(src, n, r, passes = 2) {
  let a = src.slice(), b = new Float32Array(n * n);
  for (let p = 0; p < passes; p++) for (let axis = 0; axis < 2; axis++) { const s = axis ? n : 1, t = axis ? 1 : n; for (let l = 0; l < n; l++) { const o = l * t, at = k => a[o + (k < 0 ? 0 : k >= n ? n - 1 : k) * s]; let sum = 0; for (let k = -r; k <= r; k++) sum += at(k); for (let k = 0; k < n; k++) { b[o + k * s] = sum / (2 * r + 1); sum += at(k + r + 1) - at(k - r); } } [a, b] = [b, a]; }
  return a;
}
const cubic = (a, n, fx, fz) => { fx = Math.min(n - 1.001, Math.max(0, fx)); fz = Math.min(n - 1.001, Math.max(0, fz)); const i = fx | 0, j = fz | 0, w = t => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2], p = w(fx - i), q = w(fz - j); let s = 0; for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) s += p[c] * q[b] * a[Math.min(n - 1, Math.max(0, j + b - 1)) * n + Math.min(n - 1, Math.max(0, i + c - 1))]; return s; };
const each = fn => { for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) fn(k, i * C - FAR, j * C - FAR, i, j); };
// The river, as bake-terrain.mjs lays it: distance to it keeps its valley open and the water ribbon in its bed.
const water = JSON.parse(fs.readFileSync(F('water.json'))).course, line = [[-420, -3300], [-60, -2700], [-330, -2050], [-300, -1450], ...water.map(p => [p[0], p[1]]), [40, 1500], [-240, 2200], [60, 3200], [-100, 5100]];
const RN = 321, rd = new Float32Array(RN * RN).fill(1e4); for (let k = 0; k < line.length - 1; k++) { const [ax, az] = line[k], ex = line[k + 1][0] - ax, ez = line[k + 1][1] - az, L = ex * ex + ez * ez || 1; for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { const px = i * 32 - FAR - ax, pz = j * 32 - FAR - az, t = sat((px * ex + pz * ez) / L), q = Math.hypot(px - ex * t, pz - ez * t); if (q < rd[j * RN + i]) rd[j * RN + i] = q; } }
const lin = (a, n, cell, x, z) => { const fx = Math.min(n - 1.001, Math.max(0, (x + FAR) / cell)), fz = Math.min(n - 1.001, Math.max(0, (z + FAR) / cell)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, p = j * n + i; return mix(mix(a[p], a[p + 1], u), mix(a[p + n], a[p + n + 1], u), v); };
const river = (x, z) => lin(rd, RN, 32, x, z);
const out = (x, z) => Math.max(Math.abs(x), Math.abs(z)) - H; // metres beyond the play area

// 1. Large form. The simulated ranges stand up to twice as high the farther out they are; the south gets wooded foothills, then ranges of its own.
const h = new Float32Array(N * N), edge = new Float32Array(N * N), rock = new Float32Array(N * N);
// Southern summits: x, z, height, reach. Ridges join neighbours, the river leaves between the two groups.
const TOPS = [[-1150, 3900, 640, 1150], [-1750, 3350, 560, 900], [-2500, 3650, 790, 1300], [-3350, 3000, 640, 1100], [-4150, 3600, 760, 1400], [-4700, 2300, 560, 1100], [820, 4100, 690, 1000], [1380, 3500, 610, 900], [2150, 3950, 830, 1300], [2950, 3250, 620, 1000], [3700, 3700, 780, 1300], [4500, 2700, 660, 1200], [150, 5600, 420, 900]];
const LINKS = [[0, 1, 400], [1, 2, 430], [0, 2, 440], [2, 3, 470], [3, 4, 480], [4, 5, 400], [6, 7, 430], [7, 8, 470], [6, 8, 480], [8, 9, 470], [9, 10, 480], [10, 11, 450]];
// Northern summits, set apart so that one of them leads the view from every part of the valley.
const NORTH = [[330, -2450, 1640, 1700], [-820, -2900, 960, 1250], [-1750, -2350, 1060, 1300], [-2900, -2500, 930, 1300], [1650, -2700, 1010, 1300], [2750, -2050, 960, 1200], [-2600, -900, 880, 1000], [2700, -500, 860, 1000]];
const summits = (x, z) => { let y = 0; for (const [a, b, t, r] of NORTH) { const d = Math.hypot(x - a, z - b) / r; if (d < 1) y = Math.max(y, t * (1 - d) * (1 - 0.45 * d)); } return y; };
const ranges = (x, z) => { let y = 0; for (const [a, b, t, r] of TOPS) { const d = Math.hypot(x - a, z - b) / r; if (d < 1) y = Math.max(y, t * (1 - d) * (1 - 0.35 * d)); } for (const [p, q, t] of LINKS) { const [a, b] = TOPS[p], ex = TOPS[q][0] - a, ez = TOPS[q][1] - b, u = sat(((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez)), d = Math.hypot(x - a - ex * u, z - b - ez * u) / 850; if (d < 1) y = Math.max(y, t * (1 - d) * (1 - 0.3 * d)); } return y; };
each((k, x, z) => {
  const o = out(x, z), b = cubic(far, FN, (x + FAR) / 8, (z + FAR) / 8); if (o <= 0) { h[k] = b; edge[k] = 0; return; }
  const e = edge[k] = sm(0, 150, o) * (z > -1500 ? Math.max(sm(70, 260, river(x, z)), sm(-1400, -1900, z)) : 1), mt = sm(60, 260, b);
  let y = b + Math.min(b, 420 + (b - 420) * 0.55) * mt * (0.32 * sm(40, 700, o) + 0.46 * sm(900, 2600, o)) * (0.85 + 0.9 * fbm(x / 1900 + 60, z / 1900, 2)) * (z > -1500 ? sm(90, 420, river(x, z)) : mix(sm(60, 500, river(x, z)), 1, 0.35));
  if (z < 600) { const wx = x + 260 * fbm(x / 900 + 31, z / 900, 3), wz = z + 260 * fbm(x / 900, z / 900 + 17, 3), t = summits(wx, wz) * sm(120, 700, o); y = Math.max(y * (0.80 - 0.16 * sm(500, 900, y)), t); }
  if (z > 900) {
    const wx = x + 300 * fbm(x / 1100 + 3, z / 1100, 3), wz = z + 300 * fbm(x / 1100, z / 1100 + 9, 3), r = river(x, z), open = sm(150, 700, r + 260 * fbm(x / 500, z / 500 + 5, 3));
    const steps = (60 + 120 * sm(0.30, 0.62, ridged(wx / 1000 + 6, wz / 640, 4)) + 40 * sm(1900, 2500, wz)) * sm(1250, 1900, wz) * (1 - 0.5 * sm(2700, 3300, wz)), add = Math.max(steps, ranges(wx, wz) + 30) * open; y = Math.max(y, y * 0.6 + add);
  }
  h[k] = mix(b, y, e);
}); log('raised');
const slopeAt = (a, k, i, j) => [(a[k + (i < N - 1 ? 1 : 0)] - a[k - (i ? 1 : 0)]) / (2 * C), (a[k + (j < N - 1 ? N : 0)] - a[k - (j ? N : 0)]) / (2 * C)];
// 2. Beds dip gently across the range: hard ones wear slowly and stand as walls, soft ones lie back as ledges.
const BED = 104, bed = (x, z, y) => (y + 0.16 * x - 0.10 * z + 90 * fbm(x / 1300 + 40, z / 1300, 3)) / BED, firm = (x, z) => 0.15 + 0.85 * sm(-0.22, 0.10, fbm(x / 340 + 90, z / 340, 3)), BANDS = Float32Array.from({ length: 64 }, (_, i) => hash(i, 501) > 0.34 ? 0.55 + 0.45 * hash(i, 502) : 0.12), wide_ = q => 0.26 + 0.20 * BANDS[q & 63];
// Up in the snow, beds that run level across a whole mountain read as stripes: there water and frost decide, and ribs run down the fall line.
const banded = y => 1 - 0.88 * sm(210, 400, y);
// 3. Running water. Every cell drains to its lowest neighbour; beds of streams wear down with the water they gather, and the ground between
// them stands no steeper than its rock can hold. Crests, side valleys and gullies follow from that by themselves.
// Closed hollows are filled to their lip, rising a hair with every step, so that all water finds its way out.
function flood(a, n, on) {
  const M = n * n, seen = new Uint8Array(M), hk = new Int32Array(M), hv = new Float32Array(M); let m = 0;
  const push = (k, v) => { let i = m++; while (i) { const p = (i - 1) >> 1; if (hv[p] <= v) break; hv[i] = hv[p]; hk[i] = hk[p]; i = p; } hv[i] = v; hk[i] = k; }, pop = () => { const r = hk[0], v = hv[--m], k = hk[m]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hv[i] = hv[c]; hk[i] = hk[c]; i = c; } hv[i] = v; hk[i] = k; return r; };
  for (let k = 0; k < M; k++) if (on[k] <= 0) { seen[k] = 1; const i = k % n; if ((i && on[k - 1] > 0) || (i < n - 1 && on[k + 1] > 0) || (k >= n && on[k - n] > 0) || (k < M - n && on[k + n] > 0)) push(k, a[k]); }
  while (m) { const k = pop(); for (const q of [k - 1, k + 1, k - n, k + n]) { if (q < 0 || q >= M || seen[q]) continue; seen[q] = 1; if (a[q] <= a[k]) a[q] = a[k] + 0.02 + 0.03 * hash(q, 3); push(q, a[q]); } }
}
function erode(a, n, cell, rounds, power, seed, all) {
  const M = n * n, to = new Int32Array(M), len = new Float32Array(M), area = new Float32Array(M), first = new Int32Array(M + 1), don = new Int32Array(M), order = new Int32Array(M), base0 = a.slice(), on = new Float32Array(M), dip = new Float32Array(M), jag = new Float32Array(M), step = N === n ? 1 : (N - 1) / (n - 1), D = [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1];
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const x = i * cell - FAR, z = j * cell - FAR; on[k] = (all ? 1 : edge[j * step * N + i * step]) * sm(24, 90, a[k]) * (i && j && i < n - 1 && j < n - 1 ? 1 : 0); dip[k] = bed(x, z, 0); jag[k] = 1 + 0.55 * fbm(x / 130 + seed, z / 130, 3) + 0.10 * (hash(i, j + seed) - 0.5); }
  const R = Math.round(420 / cell), big = blur(a, n, R);
  for (let t = 0; t < rounds; t++) {
    if (t % (n === N ? 13 : 10) === 0) flood(a, n, on);
    first.fill(0); for (let k = 0; k < M; k++) { to[k] = k; if (on[k] <= 0) continue; let best = 0; for (let d = 0; d < 8; d++) { const q = k + D[d], l = d < 4 ? cell : cell * 1.41421, s = (a[k] - a[q]) / l * (0.88 + 0.24 * hash(k, d + t * 8)); if (s > best) { best = s; to[k] = q; len[k] = l; } } if (to[k] !== k) first[to[k] + 1]++; }
    for (let k = 0; k < M; k++) first[k + 1] += first[k]; const fill = first.slice(0, M); for (let k = 0; k < M; k++) if (to[k] !== k) don[fill[to[k]]++] = k;
    let w = 0; for (let k = 0; k < M; k++) if (to[k] === k) order[w++] = k; for (let r = 0; r < w; r++) { const k = order[r]; for (let q = first[k]; q < first[k + 1]; q++) order[w++] = don[q]; }
    area.fill(cell * cell); for (let r = w - 1; r >= 0; r--) { const k = order[r]; if (to[k] !== k) area[to[k]] += area[k]; }
    for (let r = 0; r < w; r++) { const k = order[r], q = to[k]; if (q === k) { if (on[k] > 0) a[k] += 1.5 * on[k]; continue; } // a pit fills up until it spills
      const b = a[k] / BED + dip[k], c = Math.floor(b), f = b - c, B = BANDS[c & 63], bn = banded(a[k]), hd = f > 1 - wide_(c) ? B * bn : 0, l = len[k], F = power * (1.25 - 0.8 * hd) * Math.sqrt(area[k]) / l, up = Math.min(1, base0[k] / 620) * 13;
      let y = (a[k] + up + F * a[q]) / (1 + F); const top = a[q] + l * (hd ? 1.25 + 2.1 * hd : mix(1.24 + 0.62 * sm(600, 980, a[k]), 0.80, bn)) * jag[k]; if (y > top) y = top; a[k] += (y - a[k]) * on[k]; }
    if (t % 6 === 5 && t < rounds - 2) { const s = blur(a, n, R); for (let k = 0; k < M; k++) if (on[k] > 0) a[k] += (big[k] - s[k]) * 0.7 * on[k]; }
  }
  return area;
}
let area; { const c = new Float32Array(FN * FN); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const x = i * 8 - FAR, z = j * 8 - FAR; c[j * FN + i] = h[j * 2 * N + i * 2] * (1 + 0.26 * fbm(x / 520 + 8, z / 520, 5)); }
  const c0 = c.slice(); erode(c, FN, 8, 60, 0.060, 5); log('worn'); for (let k = 0; k < FN * FN; k++) c[k] -= c0[k];
  each((k, x, z) => { if (edge[k]) h[k] += (cubic(c, FN, (x + FAR) / 8, (z + FAR) / 8) + h[k] * 0.26 * fbm(x / 520 + 8, z / 520, 5)) * edge[k]; }); area = erode(h, N, C, 14, 0.070, 9); log('worn fine'); }
{ const s = blur(h, N, 1, 1); each(k => { if (edge[k]) h[k] = mix(h[k], s[k], 0.55 * edge[k]); }); }
// Ribs and chutes: noise drawn out along the fall line, so that every steep face is fluted from its crest to its foot. -1 chute .. 1 rib.
const flute = new Float32Array(N * N);
{ const s = blur(h, N, 5), S = 512, src = new Float32Array(S * S), src2 = new Float32Array(S * S); for (let j = 0, q = 0; j < S; j++) for (let i = 0; i < S; i++, q++) { src[q] = hash(i, j + 900) - 0.5; src2[q] = hash(i + 700, j) - 0.5; }
  const a = blur(src, S, 1), b = blur(src2, S, 4, 2);
  each((k, x, z, i, j) => { if (h[k] < 200 || edge[k] < 0.05 || i < 40 || j < 40 || i > N - 41 || j > N - 41) return; let v = 0, w = 0, n = 0;
    for (const dir of [1, -1]) { let px = i, pz = j; for (let t = 0; t < 26; t++) { const o = Math.round(pz) * N + Math.round(px), gx = s[o + 1] - s[o - 1], gz = s[o + N] - s[o - N], L = Math.hypot(gx, gz); if (L < 0.8) break; px += dir * gx / L * 1.15; pz += dir * gz / L * 1.15; const m = (Math.round(pz) & 511) * S + (Math.round(px) & 511); v += a[m]; w += b[m]; n++; } }
    if (n > 8) flute[k] = Math.max(-1, Math.min(1, (v * 7 + w * 26) / n * 1.0 * Math.sqrt(n / 52))); });
  let q = 0, c = 0; for (const f of flute) if (f) { q += f * f; c++; } const g = 0.42 / Math.sqrt(q / c); for (let k = 0; k < N * N; k++) flute[k] = Math.max(-1, Math.min(1, flute[k] * g));
  each((k, x, z, i, j) => { if (flute[k]) { const [ga, gb] = slopeAt(s, k, i, j); h[k] += flute[k] * 18 * sm(0.45, 0.95, Math.hypot(ga, gb)) * sm(230, 460, h[k]) * edge[k]; } }); log('fluted'); }
// The hills inside the play area keep their shape; only their picture is carved, on a copy, so that they match the ranges behind them.
{ each((k, x, z) => { if (out(x, z) <= 0) h[k] = near[Math.min(GN - 1, (z + H) / 2) * GN + Math.min(GN - 1, (x + H) / 2)]; }); }
const pic = h.slice(), full = erode(pic, N, C, 9, 0.070, 9, true); each((k, x, z) => { if (out(x, z) > 60) pic[k] = h[k]; else area[k] = full[k]; }); log('picture');
const hard = new Float32Array(N * N), under = new Float32Array(N * N), ledge = new Float32Array(N * N), cut = new Float32Array(N * N), rib = new Float32Array(N * N), flow = new Float32Array(N * N);
{ const s = blur(pic, N, 7), s2 = blur(pic, N, 2), f0 = new Float32Array(N * N); each((k, x, z) => { const t = bed(x, z, h[k] + 9 * noise(x / 60, z / 60)), q = Math.floor(t), f = t - q, w = wide_(q), B = BANDS[q & 63], P = BANDS[(q - 1) & 63], L = firm(x, z) * banded(h[k] + 60 * noise(x / 210, z / 210)); hard[k] = L * B * sm(1 - w - 0.02, 1 - w + 0.05, f); under[k] = L * B * sm(1 - w - 0.16, 1 - w - 0.02, f) * (1 - sm(1 - w, 1 - w + 0.05, f)); ledge[k] = L * P * sm(0.22, 0.08, f); cut[k] = Math.max(-1, Math.min(1, (pic[k] - s[k]) / 11)); rib[k] = Math.max(-1, Math.min(1, (pic[k] - s2[k]) / 3.2)); f0[k] = sm(3.0, 4.6, Math.log10(area[k])); }); flow.set(blur(f0, N, 1, 1)); } log('beds');
// 4. Scree and rubble pile up below the walls: hollows fill, nothing overhangs more than rock would
{ const s = blur(h, N, 9); each((k) => { const d = s[k] - h[k]; if (d > 6 && edge[k]) h[k] += (d - 6) * 0.25 * edge[k] * sm(60, 160, h[k]); }); }
// Woods in the open valley stand a tree's height above the grass, so that their edges draw lines across it.
const woodRule = (x, z, y, sl) => { const s = sm(300, 1300, z), n = fbm(x / 340 + 11, z / 340, 5) * 0.8 + 0.35 * fbm(x / 1500, z / 1500 + 21, 2) + 0.10 * sm(8, 60, y) + 0.24 * sm(30, 110, y) + 0.06 * sm(1000, 1500, z) - 0.05 * s; return sm(-0.02, 0.05, n) * sm(330, 262, y + 110 * fbm(x / 260, z / 260 + 33, 3)) * sm(1.75, 1.15, sl) * sm(1.6, 3.0, y); };
const wood = new Float32Array(N * N);
{ const s = blur(h, N, 3); each((k, x, z, i, j) => { const [a, b] = slopeAt(s, k, i, j); wood[k] = woodRule(x, z, h[k], Math.hypot(a, b)) * sm(28, 60, river(x, z)); }); each((k, x, z) => { const o = out(x, z); if (o > 40) h[k] += wood[k] * (9 + 9 * hash(x / C | 0, z / C | 0)) * sm(40, 260, o); }); }
// Inside the play area the painting follows the ground the player walks on.
each((k, x, z, i, j) => { if (out(x, z) <= 0) h[k] = near[Math.min(GN - 1, (z + H) / 2) * GN + Math.min(GN - 1, (x + H) / 2)]; });
const farOut = raw.slice(); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) if (out(i * 8 - FAR, j * 8 - FAR) > 0) farOut[j * FN + i] = Math.max(0, Math.min(65535, Math.round((h[j * 2 * N + i * 2] + 40) * 25)));
fs.writeFileSync(O('far.u16'), Buffer.from(farOut.buffer)); { let hi = 0; for (const y of h) hi = Math.max(hi, y); log('top', hi.toFixed(0)); }

// 5. Occlusion at three scales, then normals and occlusion for the far mesh. Mountain normals lean half as much again: haze flattens them.
const shut = a => { const o = new Float32Array(N * N).fill(1); for (const [r, g, m] of [[3, 0.10, 0.48], [12, 0.036, 0.50], [48, 0.0095, 0.45]]) { const s = blur(a, N, r); for (let k = 0; k < N * N; k++) o[k] *= 1 - sat((s[k] - a[k]) * g) * m; } return o; }, ao = shut(h), aoPic = shut(pic);
{ const px = Buffer.alloc(FN * FN * 3); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const q = (j * FN + i) * 3, I = Math.min(N - 3, Math.max(2, i * 2)), J = Math.min(N - 3, Math.max(2, j * 2)), k = J * N + I, m = 1 + 0.5 * sm(130, 330, h[k]), dx = m * ((h[k - 1] - h[k + 1]) * 0.5 + (h[k - 2] - h[k + 2]) * 0.25), dz = m * ((h[k - N] - h[k + N]) * 0.5 + (h[k - 2 * N] - h[k + 2 * N]) * 0.25), L = Math.hypot(dx, 2 * C, dz), b = v => Math.max(0, Math.min(255, Math.round(v))); px[q] = b(127.5 + 127.5 * dx / L); px[q + 1] = b(127.5 + 127.5 * dz / L); px[q + 2] = Math.round(ao[k] * 63) * 4; }
  await sharp(px, { raw: { width: FN, height: FN, channels: 3 } }).webp({ nearLossless: true, quality: 20, effort: 6 }).toFile(O('far.webp')); } log('normals');
{ // 6. When the sun reaches each place, by the sun path of src/world/sky.js
  const DEG = Math.PI / 180, sl = Math.sin(52 * DEG), cl = Math.cos(52 * DEG), sd = Math.sin(11.4 * DEG), cd = Math.cos(11.4 * DEG), S = 640, A = new Float32Array(S * S), B = new Float32Array(S * S), g = new Float32Array(FN * FN); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) g[j * FN + i] = h[j * 2 * N + i * 2];
  const sun = hour => { const Q = (hour - 12.4) / 12 * Math.PI, y = sl * sd + cl * cd * Math.cos(Q), a = Math.atan2(-cd * Math.sin(Q), -(cl * sd - sl * cd * Math.cos(Q))), b = a + 0.52 * Math.sin(a), c = Math.sqrt(1 - y * y); return [Math.sin(b) * c, y, Math.cos(b) * c]; };
  const lit = (x, z, y, d) => { const L = Math.hypot(d[0], d[2]), ux = d[0] / L, uz = d[2] / L, t = d[1] / L; for (let r = 70, q = 0; q < 60; q++) { const X = x + ux * r, Z = z + uz * r, Y = y + t * r; if (Y > 1500 || Math.abs(X) > FAR || Math.abs(Z) > FAR) return true; if (lin(g, FN, 8, X, Z) > Y) return false; r = r * 1.08 + 6; } return true; };
  const am = [], pm = []; for (let t = 12.4; t > 5.4; t -= 0.35) am.push([t, sun(t)]); for (let t = 12.4; t < 19.3; t += 0.35) pm.push([t, sun(t)]);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i * 16 + 8 - FAR, z = j * 16 + 8 - FAR, y = lin(g, FN, 8, x, z) + 14; const run = l => { let last = 12.4; for (const [t, d] of l) { if (!lit(x, z, y, d)) return last; last = t; } return l === am ? 5 : 20; }; A[j * S + i] = run(am); B[j * S + i] = run(pm); }
  const a = blur(A, S, 1, 1), b = blur(B, S, 1, 1), px = Buffer.alloc(S * S * 3); for (let k = 0; k < S * S; k++) { px[k * 3] = Math.round((a[k] - 5) / 15 * 85) * 3; px[k * 3 + 1] = Math.round((b[k] - 5) / 15 * 85) * 3; } await sharp(px, { raw: { width: S, height: S, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(O('suntime.webp')); log('sun');
}
// 7. The painting: linear albedo, form shading in it, stored as sRGB
const enc = v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.min(1, v), 1 / 2.4) - 0.055)), W = N - 1, col = Buffer.alloc(W * W * 3), soft = blur(h, N, 10), wide = blur(h, N, 34), hs = blur(h, N, 1, 1);
// Snow lies by height and slope: it runs down the gullies in tongues, rests on ledges and lee sides, leaves ribs and walls bare, and
// ends in clean edges. Specks and pinholes smaller than about 25 m are taken out.
const snowy = new Uint8Array(N * N), lies = new Float32Array(N * N), slopes = new Float32Array(N * N);
each((k, x, z, i, j) => {
  const y = h[k], [a, b] = slopeAt(hs, k, i, j), sl = slopes[k] = Math.hypot(a, b), n1 = noise(x / 150, z / 150), line = mix(560, 430, sm(1500, 3000, z)) + 120 * fbm(x / 760 + 5, z / 760, 2) + 40 * n1;
  const d = lies[k] = y - line + 60 + 190 * flow[k] + 90 * ledge[k] + 130 * sat(-cut[k]) + 150 * sat(-flute[k]) + 95 * sat(-a * 1.1) - 70 * sat(a) - (120 * sat(cut[k]) ) * sm(420, 100, y - line) - 330 * sat(flute[k] * 1.3) * sm(0.62, 1.05, sl) - 260 * hard[k] - 120 * under[k] - 150 * sm(1.05, 1.6, sl);
  snowy[k] = y > 210 && d > 0 && sl < 2.5 ? 1 : 0;
});
{ const id = new Uint8Array(N * N), st = new Int32Array(N * N); for (let s = 0; s < N * N; s++) { if (id[s]) continue; const v = snowy[s]; let a = 0, b = 1; st[0] = s; id[s] = 1; while (a < b) { const k = st[a++], i = k % N; if (i > 0 && !id[k - 1] && snowy[k - 1] === v) { id[k - 1] = 1; st[b++] = k - 1; } if (i < N - 1 && !id[k + 1] && snowy[k + 1] === v) { id[k + 1] = 1; st[b++] = k + 1; } if (k >= N && !id[k - N] && snowy[k - N] === v) { id[k - N] = 1; st[b++] = k - N; } if (k < N * N - N && !id[k + N] && snowy[k + N] === v) { id[k + N] = 1; st[b++] = k + N; } } if (b < (v ? 40 : 24)) for (let q = 0; q < b; q++) snowy[st[q]] = 1 - v; } }
const snowS = blur(Float32Array.from(snowy), N, 1, 1); log('snow');
const paint = beds => each((k, x, z, i, j) => { // beds: contrast of the thin courses, lower for the small picture, which cannot hold them
  if (i >= W || j >= W) return; const y = h[k], sl = slopes[k], big = wide[k] - y, hollow = soft[k] - y, n1 = fbm(x / 95, z / 95, 4), n2 = fbm(x / 640 + 5, z / 640, 3), g = cut[k], fl = flow[k], c = [0, 0, 0], put = (r, gr, bl, t) => { c[0] = mix(c[0], r, t); c[1] = mix(c[1], gr, t); c[2] = mix(c[2], bl, t); };
  // Grass and heath: green in the valley, straw and heather towards the alp, sour ground by the water
  const alp = sm(60, 330, y + 90 * n2), straw = sat(0.5 + 1.5 * n2 + 0.9 * n1); c[0] = mix(0.052, 0.098, straw); c[1] = mix(0.076, 0.086, straw); c[2] = mix(0.024, 0.034, straw); put(0.090, 0.086, 0.046, alp * 0.75); put(0.074, 0.050, 0.046, 0.5 * sm(0.18, 0.42, n1 + 0.5 * n2) * sm(6, 40, y)); put(0.052, 0.066, 0.028, sm(4.5, 1.2, y)); put(0.080, 0.090, 0.040, 0.6 * sm(3.4, 1.5, y) * sm(0.02, 0.2, n1)); put(0.048, 0.050, 0.030, sm(1.1, 0.4, y));
  // Rock by bed: dark walls with a shadow line at the foot, pale rubble ledges between, a rusty course now and then
  const t = bed(x, z, y + 9 * noise(x / 60, z / 60)), q = Math.floor(t), tone = hash(q, 77), bn = banded(y + 60 * n1), fine = mix(0.62, 1, bn) * mix(0.55 + 0.45 * sat(0.5 + 0.8 * rib[k]), 1, bn) * sm(-0.5, 0.5, bn * (Math.sin(t * 6.283 * 4 + 3 * n1) + 0.6 * Math.sin(t * 6.283 * 9))), wall = hard[k];
  const R = mix(0.034, 0.064, mix(0.12, tone, bn)) * mix(0.80, 1, bn) * (1 - 0.5 * beds + beds * fine), rust = (hash(q, 78) > 0.72 ? 0.5 : 0.10) * (0.35 + 0.65 * bn), rk = [R * mix(1.0, 1.24, rust) * mix(0.90, 1, bn), R * mix(0.985, 0.98, rust), R * mix(1.02, 0.80, rust) * mix(1.16, 1, bn)], m = mix(1.25, 0.50, wall) * (1 - 0.50 * under[k]) * (1 + 0.50 * g) * (1 + (1 - bn) * (0.34 * rib[k] + 0.72 * flute[k] * (flute[k] < 0 ? 1 : 0.5))) * (1 - 0.34 * sm(2.0, 3.0, Math.log10(area[k])) * (1 - 0.6 * fl)) * (0.88 + 0.4 * sat(0.5 + n1)) * (1 + 0.20 * ledge[k]);
  const bare = sat(sm(out(x, z) < 60 ? 0.44 : 0.66, out(x, z) < 60 ? 0.64 : 0.90, sl + 0.30 * n1 + 0.10 * alp + 0.25 * sm(205, 330, y) + 0.3 * wall) * sm(18, 70, y) + 0.95 * sm(330, 460, y + 130 * n1)), rubble = bare * sm(0.25, 0.8, fl) * sm(1.3, 0.9, sl), gr = 0.8 + 0.5 * sat(0.5 + n1); put(rk[0] * m, rk[1] * m, rk[2] * m, bare); put(0.112 * gr, 0.108 * gr, 0.100 * gr, 0.7 * rubble);
  // Forest climbs the ribs and leaves gullies and rockfalls open
  const w = wood[k] * (1 - 0.85 * bare * sm(200, 300, y)) * (1 - 0.7 * rubble); const cr = (0.7 + 0.6 * hash(i, j) * (0.6 + 0.8 * sat(0.5 + n1))) * (1 + 0.45 * g); put(0.016 * cr, 0.028 * cr, 0.014 * cr, w);
  // Below and between the lying snow, frost and wind-blown powder whiten every furrow.
  const frost = 0.62 * sm(-230, 40, lies[k]) * sm(-0.55, 0.35, n1 * 0.6 - flute[k] * 1.1 - g * 0.4) * sm(230, 330, y) * (1 - 0.7 * wall), snow = Math.max(sm(0.3, 0.7, snowS[k]), frost); put(0.47, 0.515, 0.58, snow);
  // Form shading: hollows and valley sides sink, crests catch light. Snow shade is blue.
  const lift = 1 + 0.28 * sat(-big / 90) + 0.16 * sat(g), s = mix(1, aoPic[k], mix(0.95, 0.92, snow)) * lift, p = (j * W + i) * 3; for (let e = 0; e < 3; e++) col[p + e] = enc(sat(c[e] * Math.pow(s, snow > 0.5 ? [1.25, 1.0, 0.62][e] : [1.08, 1.0, 0.86][e])));
}); log('painted');
const img = () => sharp(col, { raw: { width: W, height: W, channels: 3 } });
paint(0.50); await img().resize(1792, 1792, { kernel: 'lanczos3' }).sharpen({ sigma: 1.1, m1: 0.8, m2: 1.3 }).webp({ quality: 72, smartSubsample: true, effort: 6 }).toFile(O('peaks-low.webp'));
paint(0.66); await img().sharpen({ sigma: 0.8, m1: 0.5, m2: 0.9 }).webp({ quality: 77, smartSubsample: true, effort: 6 }).toFile(O('peaks.webp')); log('done');
for (const f of ['far.webp', 'suntime.webp', 'peaks.webp', 'peaks-low.webp']) console.log(f, fs.statSync(O(f)).size);
if (process.argv[2]) { await img().png().toFile(process.argv[2] + '/col.png'); const px = Buffer.alloc(FN * FN * 3); for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) { const k = j * 2 * N + i * 2, dx = (h[k - 1] - h[k + 1]) / 8, dz = (h[k - N] - h[k + N]) / 8, l = Math.max(0.12, (-0.7 * dx + 0.7 + 0.1 * dz) / Math.hypot(dx, 1, dz)); for (let e = 0; e < 3; e++) px[(j * FN + i) * 3 + e] = Math.min(255, 215 * l * (0.6 + h[k] / 1500)); } await sharp(px, { raw: { width: FN, height: FN, channels: 3 } }).png().toFile(process.argv[2] + '/form.png'); }
