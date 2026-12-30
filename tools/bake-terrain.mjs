// Bakes the Sallow Reach to public/assets/terrain. Mountains come from a stream-power landscape simulation
// (uplift against river incision and talus failure), so ridgelines, spurs and valleys drain into the real river.
//   height.u16  1025^2, 2 m cells, (metres + 8) * 160   mask.rgba  road, water, village, wet
//   aux.webp    signed road distance, abs road distance, loose stone
//   surf*.webp  normal xz and occlusion   .cache/terrain/far-base.u16  1281^2, 8 m cells, (metres + 40) * 25
// Run bake-peaks.mjs afterwards: it carves and paints the ranges outside the play area from far-base.u16.
import fs from 'node:fs';
import sharp from 'sharp';
const N = 1025, SIZE = 2048, H = SIZE / 2, WL = 0.4, FAR = 5120, FN = 1281;
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sat = x => Math.min(1, Math.max(0, x)), sm = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  const d = (a, b) => { const r = hash(i + a, j + b) * 6.2831853; return Math.cos(r) * (f - a) + Math.sin(r) * (g - b); };
  return 1.5 * mix(mix(d(0, 0), d(1, 0), u), mix(d(0, 1), d(1, 1), u), v);
}
const fbm = (x, y, o) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); [x, y] = [x * 1.6 - y * 1.2 + 13.7, x * 1.2 + y * 1.6 + 7.1]; a *= 0.5; } return s; };
const ridged = (x, y, o) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y)); n = n * n * w; w = Math.min(1, n * 2); s += a * n; [x, y] = [x * 1.6 - y * 1.2 + 3.1, x * 1.2 + y * 1.6 + 9.2]; a *= 0.5; } return s; };
const layout = JSON.parse(fs.readFileSync(new URL('../src/world/layout.json', import.meta.url)));
const site = id => layout.sites.find(s => s.id === id), village = site('harrowmere'), belfry = site('sunken-belfry'), shrine = site('crag-shrine');
function curve(p, step = 4) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  }
  out.push(p.at(-1)); return out;
}
// Surface level: concave long profile that only falls downstream and is at fen level from z = 150 on.
const levelZ = z => WL + 92 * Math.pow(Math.max(0, (150 - z) / 1170), 1.7);
const course = curve([[-420, -3300], [-60, -2700], [-330, -2050], [-300, -1450], ...layout.river, [40, 1500], [-240, 2200], [60, 3200], [-100, 5100]], 2);
const clevel = new Float32Array(course.length); { let run = 1e9; course.forEach((p, k) => { run = clevel[k] = Math.min(run, levelZ(p[1])); }); }
// Nearest point on polylines: distance, signed distance and a value carried along the line.
function field(lines, n, half, reach) {
  const cell = 2 * half / (n - 1), d = new Float32Array(n * n).fill(1e4), sd = new Float32Array(n * n).fill(1e4), val = new Float32Array(n * n);
  for (const { p, v } of lines) for (let k = 0; k < p.length - 1; k++) {
    const [ax, az] = p[k], ex = p[k + 1][0] - ax, ez = p[k + 1][1] - az, L = ex * ex + ez * ez; if (L < 1e-6) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, ax + ex) - reach + half) / cell)), i1 = Math.min(n - 1, Math.floor((Math.max(ax, ax + ex) + reach + half) / cell));
    const j0 = Math.max(0, Math.ceil((Math.min(az, az + ez) - reach + half) / cell)), j1 = Math.min(n - 1, Math.floor((Math.max(az, az + ez) + reach + half) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = i * cell - half - ax, pz = j * cell - half - az, t = sat((px * ex + pz * ez) / L), q = Math.hypot(px - ex * t, pz - ez * t), id = j * n + i;
      if (q < d[id]) { d[id] = q; sd[id] = px * ez - pz * ex > 0 ? q : -q; val[id] = v[k] + (v[k + 1] - v[k]) * t; }
    }
  }
  return { d, sd, val };
}
// Lowland surface: village shelf in the east, drowned fen in the south-west.
const fenAt = (x, z) => sm(3900, 2500, z + 700 * fbm(x / 900, z / 900 + 4, 3)) * sm(2700, 1500, Math.abs(x) + 700 * fbm(x / 800 + 8, z / 800, 3)) * sat(sm(-60, -330, x + 90 * fbm(x / 340, z / 340, 3)) * sm(40, 330, z + 80 * fbm(x / 300 + 5, z / 300, 3)) + sm(560, 1100, z + 140 * fbm(x / 300, z / 300 + 9, 3)) * sm(620, 160, x + 520 * fbm(x / 700 + 2, z / 700, 3) * sm(900, 1500, z)));
function lowland(x, z) {
  const f = fenAt(x, z), rise = sm(260, -520, z) * 44 + sm(420, 1200, Math.abs(x)) * 22 * (1 - f) + sm(1500, 4300, Math.max(z, Math.abs(x) * 0.8)) * sm(180, 1500, Math.abs(x) + 500 * fbm(z / 1100, 3, 2)) * (70 + 150 * Math.max(0, 0.25 + fbm(x / 900, z / 900, 5)));
  const dry = 6.5 + 10 * fbm(x / 250, z / 250, 4) + 1.2 * fbm(x / 46, z / 46, 3) + rise, wet = 0.5 + 1.9 * fbm(x / 70, z / 70, 3) + 2.6 * fbm(x / 380 + 3, z / 380, 2) + 0.7 * fbm(x / 17, z / 17, 3);
  return mix(Math.max(1.1, dry), wet, f);
}
function mountain(x, z) {
  const wx = x + 260 * fbm(x / 900, z / 900, 3), wz = z + 260 * fbm(x / 900 + 31, z / 900, 3);
  const north = sm(-150, -1420, wz), side = sm(620, 2300, Math.abs(wx)) * sm(2200, -300, wz);
  return Math.max(north, side * 0.75);
}
// One landscape-evolution grid.
class Land {
  constructor(n, half) { Object.assign(this, { n, half, cell: 2 * half / (n - 1), h: new Float32Array(n * n), A: new Float32Array(n * n), rec: new Int32Array(n * n), order: new Int32Array(n * n), inflow: null, spur: 0 }); }
  prepare() {
    const { n, half, cell } = this, m = n * n, U = this.U = new Float32Array(m), K = this.K = new Float32Array(m), T = this.T = new Float32Array(m), fix = this.fix = new Uint8Array(m);
    const S = this.S = new Float32Array(m), rf = this.rf = field([{ p: course, v: clevel }], n, half, 140);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const id = j * n + i, x = i * cell - half, z = j * cell - half, m0 = mountain(x, z), k = sm(0.004, 0.12, m0);
      U[id] = 150 * Math.pow(m0, 1.25) * (0.75 + 0.75 * fbm(x / 1300 + 3, z / 1300, 2)); K[id] = mix(0.004, 1, k) * (1 + 0.7 * fbm(x / 210, z / 210 + 60, 3));
      T[id] = 0.72 + 0.42 * fbm(x / 330 + 20, z / 330, 4) + 0.22 * sm(0.3, 0.9, m0);
      S[id] = Math.exp(-(((x - shrine.x) / 260) ** 2 + ((z - shrine.z) / 200) ** 2)) + 0.8 * Math.exp(-(((x - shrine.x - 260) / 260) ** 2 + ((z - shrine.z + 190) / 240) ** 2)); S[id] *= sm(0.02, 0.2, m0);
      if (rf.d[id] <= Math.max(9, cell * 0.71)) { fix[id] = 1; this.h[id] = rf.val[id]; }
      if (!i || !j || i === n - 1 || j === n - 1) fix[id] = 1;
    }
    return this;
  }
  step(dt) {
    const { n, cell, h, A, rec, order, U, K, T, S, fix } = this, m = n * n, heap = this.heap ??= new Int32Array(m + 1), done = new Uint8Array(m); let hs = 0, cnt = 0;
    const push = id => { let c = ++hs; const v = h[id]; while (c > 1) { const p = c >> 1; if (h[heap[p]] <= v) break; heap[c] = heap[p]; c = p; } heap[c] = id; };
    const pop = () => { const top = heap[1], last = heap[hs--], v = h[last]; let c = 1; for (;;) { let q = c * 2; if (q > hs) break; if (q < hs && h[heap[q + 1]] < h[heap[q]]) q++; if (h[heap[q]] >= v) break; heap[c] = heap[q]; c = q; } heap[c] = last; return top; };
    for (let id = 0; id < m; id++) if (fix[id]) { done[id] = 1; rec[id] = id; push(id); }
    const off = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1];
    while (hs) {
      const id = pop(); order[cnt++] = id; const x = id % n;
      for (let q = 0; q < 8; q++) {
        const o = id + off[q]; if (o < 0 || o >= m || done[o]) continue; const ox = o % n; if (ox - x > 1 || x - ox > 1) continue;
        done[o] = 1; rec[o] = id; if (h[o] <= h[id]) h[o] = h[id] + 1e-3; push(o);
      }
    }
    // Steepest descent receiver, with a little jitter so channels do not lock to the eight grid directions.
    for (let id = 0; id < m; id++) if (!fix[id]) { let best = 0; for (let q = 0; q < 8; q++) { const o = id + off[q], s = (h[id] - h[o]) * (q < 4 ? 1 : 0.7071) * (0.82 + 0.36 * hash(id, q + 11)); if (s > best) { best = s; rec[id] = o; } } }
    A.fill(cell * cell); if (this.inflow) for (let id = 0; id < m; id++) A[id] += this.inflow[id];
    // Receivers are strictly lower and flood order ascends, so one reverse sweep accumulates drainage.
    for (let k = cnt - 1; k >= 0; k--) { const id = order[k]; if (rec[id] !== id) A[rec[id]] += A[id]; }
    for (let k = 0; k < cnt; k++) {
      const id = order[k]; if (fix[id]) continue; const r = rec[id], df = Math.abs(id - r), L = cell * (df === 1 || df === n ? 1 : 1.4142), F = K[id] * dt * Math.sqrt(A[id]) / L;
      const y = (h[id] + dt * (U[id] + S[id] * this.spur) + F * h[r]) / (1 + F); h[id] = Math.min(y, h[r] + T[id] * L * (0.85 + 0.3 * hash(id, 77)));
    }
  }
  at(x, z, a = this.h) { const { n, half, cell } = this, fx = Math.min(n - 1.001, Math.max(0, (x + half) / cell)), fz = Math.min(n - 1.001, Math.max(0, (z + half) / cell)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, p = j * n + i; return mix(mix(a[p], a[p + 1], u), mix(a[p + n], a[p + n + 1], u), v); }
  cubic(x, z) {
    const { n, half, cell, h } = this, fx = Math.min(n - 1.001, Math.max(0, (x + half) / cell)), fz = Math.min(n - 1.001, Math.max(0, (z + half) / cell)), i = fx | 0, j = fz | 0;
    const w = t => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2], a = w(fx - i), b = w(fz - j); let s = 0;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) s += a[p] * b[q] * h[Math.min(n - 1, Math.max(0, j + q - 1)) * n + Math.min(n - 1, Math.max(0, i + p - 1))];
    return s;
  }
}
function blur(src, n, r, passes = 2) {
  let a = src.slice(), b = new Float32Array(n * n);
  for (let p = 0; p < passes; p++) for (let axis = 0; axis < 2; axis++) {
    const s = axis ? n : 1, t = axis ? 1 : n;
    for (let l = 0; l < n; l++) { let sum = 0; const g = k => a[l * t + Math.min(n - 1, Math.max(0, k)) * s]; for (let k = -r; k <= r; k++) sum += g(k); for (let k = 0; k < n; k++) { b[l * t + k * s] = sum / (2 * r + 1); sum += g(k + r + 1) - g(k - r); } }
    [a, b] = [b, a];
  }
  return a;
}
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);
let land = null;
for (const [n, steps, dt] of [[321, 130, 0.22], [641, 60, 0.12], [1281, 26, 0.06]]) {
  const next = new Land(n, FAR);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * next.cell - FAR, z = j * next.cell - FAR; next.h[j * n + i] = (land ? land.cubic(x, z) + land.cell * 0.12 * sm(0.02, 0.3, mountain(x, z)) * noise(x / land.cell / 1.7, z / land.cell / 1.7) : lowland(x, z) + 30 * mountain(x, z) * (1 + fbm(x / 400, z / 400, 4))); }
  next.spur = land?.spur ?? 0; next.prepare();
  for (let k = 0; k < steps; k++) { next.spur = Math.max(-60, Math.min(160, next.spur + (shrine.y + 4 - next.at(shrine.x, shrine.z)) * 0.12)); next.step(dt); }
  land = next; let hi = 0; for (const y of land.h) hi = Math.max(hi, y); log('sim', n, 'top', hi.toFixed(0), 'shrine', land.at(shrine.x, shrine.z).toFixed(1), 'spur', land.spur.toFixed(1));
}
// Rock structure and sediment: crags on steep ground, valley floors and fans filled where the land is concave.
function dress(g, r) {
  const { n, half, cell, h } = g, soft = blur(h, n, r), fill = new Float32Array(n * n), src = h.slice();
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const id = j * n + i; if (g.fix[id]) continue; const x = i * cell - half, z = j * cell - half, m0 = mountain(x, z), slope = Math.hypot(src[id + 1] - src[id - 1], src[id + n] - src[id - n]) / (2 * cell);
    const f = Math.max(0, soft[id] - src[id]) * 0.62 * sm(0.01, 0.1, m0), st = sm(0.5, 0.95, slope); fill[id] = f;
    const strata = Math.sin((src[id] + 9 * fbm(x / 60, z / 60, 3) + x * 0.12) * 0.42) * 0.5 * sat(0.5 + 2 * fbm(x / 140, z / 140 + 8, 2));
    h[id] = src[id] + f + sm(0.03, 0.25, m0) * (st * (7 * (ridged(x / 62, z / 62, 5) - 0.45) + strata) + (1 - st) * 1.1 * fbm(x / 30, z / 30, 4)) * sm(0, 40, g.rf.d[id]);
  }
  return fill;
}
const CN = 1153, CH = 1152, crop = new Land(CN, CH);
for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const x = i * 2 - CH, z = j * 2 - CH; crop.h[j * CN + i] = land.cubic(x, z) + 1.3 * sm(0.02, 0.3, mountain(x, z)) * fbm(x / 15, z / 15, 3); }
crop.spur = land.spur; crop.inflow = new Float32Array(CN * CN);
for (let k = 0; k < CN; k++) for (const [i, j] of [[k, 1], [k, CN - 2], [1, k], [CN - 2, k]]) crop.inflow[j * CN + i] = Math.max(0, land.at(i * 2 - CH, j * 2 - CH, land.A) - 64) / 8;
crop.prepare(); for (let k = 0; k < 14; k++) crop.step(0.035); log('refined');
// Warp away the straight facets an eight-neighbour grid leaves behind. Both grids share one warp, so they still agree.
for (const g of [crop, land]) { const { n, half, cell } = g, src = g.h.slice(), A = g.A.slice(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * cell - half, z = j * cell - half, id = j * n + i, k = sm(0.01, 0.12, mountain(x, z)) * sm(10, 130, land.at(x, z, land.rf.d) > 1e3 ? 130 : land.at(x, z, land.rf.d)); if (!k) continue; const wx = x + k * (70 * fbm(x / 420, z / 420, 3) + 20 * fbm(x / 80 + 9, z / 80, 3)), wz = z + k * (70 * fbm(x / 420 + 50, z / 420, 3) + 20 * fbm(x / 80, z / 80 + 40, 3)); g.h[id] = g.at(wx, wz, src); g.A[id] = g.at(wx, wz, A); } }
const fillN = dress(crop, 14); dress(land, 7);
// Foothills are soil-mantled and round off; below them the fen and village shelf keep their own surface, pools included.
for (const g of [crop, land]) { const { n, half, cell, h } = g, b = blur(h, n, g === crop ? 6 : 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const id = j * n + i, x = i * cell - half, z = j * cell - half, m0 = mountain(x, z), low = sm(0.075, 0.002, m0); h[id] = mix(h[id], b[id], 0.8 * sm(0.3, 0.04, m0)); if (low) h[id] = mix(h[id], lowland(x, z), low); } }
// Relax isolated spikes left by the talus limiter without softening the ridgelines.
for (const g of [crop, land]) for (let p = 0; p < 2; p++) { const { n, h } = g, c = h.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const id = j * n + i; if (g.fix[id]) continue; h[id] = mix(c[id], (c[id - 1] + c[id + 1] + c[id - n] + c[id + n]) * 0.17 + (c[id - n - 1] + c[id - n + 1] + c[id + n - 1] + c[id + n + 1]) * 0.08, 0.42); } }
const h = new Float32Array(N * N), scree = new Float32Array(N * N), drain = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const id = j * N + i, x = i * 2 - H, z = j * 2 - H, q = (j + 64) * CN + i + 64, e = sm(0, 70, H - Math.max(Math.abs(x), Math.abs(z))); h[id] = mix(land.at(x, z), crop.h[q], e); scree[id] = fillN[q]; drain[id] = crop.A[q]; }
const river = field([{ p: course, v: clevel }], N, H, 130);
const hAt = (x, z) => { const fx = Math.min(N - 1.001, Math.max(0, (x + H) / 2)), fz = Math.min(N - 1.001, Math.max(0, (z + H) / 2)), i = fx | 0, j = fz | 0, p = j * N + i; return mix(mix(h[p], h[p + 1], fx - i), mix(h[p + N], h[p + N + 1], fx - i), fz - j); };
// Sites. Shapes are irregular so that nothing reads as a stamped disc.
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i * 2 - H, z = j * 2 - H, id = j * N + i; let y = h[id];
  let r = Math.hypot(x - village.x, z - village.z); if (r < 200) y = mix(y, village.y + 0.25 * fbm(x / 30, z / 30, 3), sm(138, 64, r + 12 * fbm(x / 50, z / 50, 2) * sm(60, 84, r)));
  r = Math.hypot(x - shrine.x, z - shrine.z);
  if (r < 170) {
    const lim = Math.max(0, r - 25 - 9 * noise(x / 34 + 7, z / 34)), rough = sm(4, 40, lim) * (4 * ridged(x / 46, z / 46, 4) - 1.5);
    const hi = shrine.y + lim * 0.62 + rough, lo = shrine.y - lim * 0.42 - lim * lim * 0.004 - rough;
    y = mix(mix(y, Math.min(hi, Math.max(lo, y)), sm(170, 90, r)), shrine.y, sm(28, 22, r));
  }
  r = Math.hypot(x - belfry.x, z - belfry.z); if (r < 120) { r += 5 * noise(x / 18, z / 18) * sm(20, 32, r); const br = sm(0.15, 0.75, Math.cos(Math.atan2(z - belfry.z, x - belfry.x) - 2.6 + 0.5 * noise(x / 25, z / 25))); y = mix(y, mix(-1, mix(2.8, 0.15, br), sm(30, 55, r)) + 0.3 * fbm(x / 12, z / 12, 3), sm(105, 58, r)); }
  h[id] = y;
}
// Outlying sites: worn pads that ease into the land, then each place's own ground.
const outer = layout.sites.filter(s => !['harrowmere', 'sunken-belfry', 'crag-shrine'].includes(s.id)), lakeD = (l, x, z) => { const a = Math.atan2(z - l.z, x - l.x), c = Math.cos(a), t = Math.sin(a); return Math.hypot(x - l.x, z - l.z) - l.radius * (1 + 0.34 * noise(c * 1.2 + l.x, t * 1.2 + 5) + 0.12 * noise(c * 3.1, t * 3.1 + l.z)); };
for (const s of outer) for (let j = Math.max(0, (s.z + H) / 2 - 90 | 0); j < Math.min(N, (s.z + H) / 2 + 90); j++) for (let i = Math.max(0, (s.x + H) / 2 - 90 | 0); i < Math.min(N, (s.x + H) / 2 + 90); i++) {
  const x = i * 2 - H, z = j * 2 - H, id = j * N + i, dx = x - s.x, dz = z - s.z, r0 = Math.hypot(dx, dz), r = r0 + 9 * noise(x / 27, z / 27) * sm(8, 30, r0), pad = s.radius * 0.8, l = Math.max(0, r - pad), bump = 0.16 * fbm(x / 11, z / 11, 3) * sm(4, 12, r0); let y = h[id];
  if (l > 95) continue;
  const flat = s.y + bump, eased = Math.min(s.y + l * 0.5 + bump, Math.max(s.y - l * 0.42 - bump, y)); y = mix(mix(y, eased, sm(95, 50, l)), flat, sm(16, 0, l));
  if (s.id === 'parish' && r0 < 105) { // drowned lanes: raised crossings and garden plots between sunken streets
    const lane = Math.min(Math.abs(dx * 0.94 + dz * 0.34 + 5 * noise(z / 26, 3)), Math.abs(dz * 0.94 - dx * 0.34 + 5 * noise(x / 26, 9))), plot = noise(x / 23, z / 23) + 0.35 * noise(x / 9, z / 9), wetY = mix(-0.75, 1.05, sm(-0.16, 0.30, plot)), keep = Math.max(sm(17, 11, r0), sm(4.5, 2.2, lane)); y = mix(y, mix(wetY, 0.95, keep), sm(100, 62, r0)); }
  if (s.id === 'oxbow' && r0 < 105) { const pool = sm(-0.02, 0.4, noise(x / 24 + 4, z / 24)) * sm(18, 27, r0) * sm(100, 70, r0); y = mix(y, Math.min(y, -0.35), pool); }
  if (s.id === 'windstair' && r0 < 60) { const wall = Math.abs(dx * 0.8 + dz * 0.6); if (dx * 0.6 - dz * 0.8 > 0) y = Math.max(y, mix(y, s.y + 9 + 5 * ridged(x / 16, z / 16, 3), sm(21, 26, r0) * sm(48, 34, r0) * sm(6, 14, wall))); } // rock shoulders either side of the gap
  h[id] = y;
}
{ // Glass quarry: two benches cut into the hill on its north side, with a clean vertical face
  const s = site('glassquarry'); for (let j = (s.z + H) / 2 - 60 | 0; j < (s.z + H) / 2 + 10; j++) for (let i = (s.x + H) / 2 - 45 | 0; i < (s.x + H) / 2 + 45; i++) {
    const x = i * 2 - H, z = j * 2 - H, id = j * N + i, dx = x - s.x, back = s.z - z; if (Math.abs(dx) > 88) continue;
    const side = sm(82, 46, Math.abs(dx)), hill = h[id] + 17 * Math.exp(-((dx / 50) ** 2 + ((back - 46) / 26) ** 2)), arc = back - 29 + dx * dx * 0.0045 + 2 * noise(x / 9, 4) + 0.9 * noise(x / 3.7, z / 9);
    // Only ever quarried away: where the hill runs out at the sides the benches die into the slope.
    if (arc >= -1) h[id] = mix(hill, Math.min(hill, s.y + 12 * sm(-0.6, 1.6, arc) + 9 * sm(9, 11.4, arc) + Math.max(0, arc - 17) * 1.3 + 0.6 * noise(x / 5, z / 5)), side); } }
for (const l of layout.lakes) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { // basins, with a bank so that no tarn spills
  const x = i * 2 - H, z = j * 2 - H; if (Math.hypot(x - l.x, z - l.z) > l.radius * 2.6) continue; const id = j * N + i, d = lakeD(l, x, z), bed = l.level - l.depth * (1 - Math.exp(d / (l.radius * 0.35))) - 0.12;
  let y = h[id]; if (d < 0) y = bed; else { const rim = l.level + 0.1 + d * 0.11 + 0.3 * fbm(x / 10, z / 10, 3) * sm(0, 6, d); y = mix(Math.max(rim, Math.min(y, l.level + 0.3 + d * 0.55)), y, sm(l.radius * 0.35, l.radius * 1.1, d)); const s = site(l.id); y = mix(y, h[id], sm(s.radius, s.radius * 0.6, Math.hypot(x - s.x, z - s.z))); }
  h[id] = y;
}
{ // Rain has worked on every open slope: rills and small slumps, stronger where it is steeper, none on the pads
  const c = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const id = j * N + i, x = i * 2 - H, z = j * 2 - H, slope = Math.hypot(c[id + 1] - c[id - 1], c[id + N] - c[id - N]) / 4, k = sm(0.07, 0.42, slope) * sm(0.1, 1.2, c[id] - WL); if (k <= 0) continue;
    let free = 1; for (const s of layout.sites) free = Math.min(free, sm(s.radius * 0.8, s.radius * 1.25, Math.hypot(x - s.x, z - s.z))); if (free) h[id] += free * k * (1.5 * (0.42 - ridged(x / 19 + 0.6 * noise(x / 40, z / 40), z / 19, 4)) + 0.8 * fbm(x / 8, z / 8, 2)); } }
// Roads: solve a graded profile along each route, then cut and fill to it with natural side slopes.
const solve = (list, sweep, grade, lift) => list.map(r => curve(r, 2)).map(p => {
  const v = p.map(([x, z]) => hAt(x, z)), near = p.map(([x, z]) => river.d[Math.round((z + H) / 2) * N + Math.round((x + H) / 2)]), within = ([x, z]) => outer.find(s => Math.hypot(x - s.x, z - s.z) < s.radius * 0.7);
  for (let k = 0; k < v.length; k++) { if (near[k] < 26) v[k] = Math.min(v[k], WL + 1.5 + 0.08 * near[k]); v[k] = Math.max(v[k], WL + lift); const s = within(p[k]); if (s) v[k] = s.y; }
  const hold = v.map((_, k) => near[k] < 26 || !!within(p[k]) || Math.hypot(p[k][0] - shrine.x, p[k][1] - shrine.z) < 22 || Math.hypot(p[k][0] - village.x, p[k][1] - village.z) < 60);
  for (let q = 0; q < sweep; q++) { const c = v.slice(); for (let k = 1; k < v.length - 1; k++) if (!hold[k]) v[k] = (c[k - 1] + c[k + 1]) / 2; }
  for (let q = 0; q < 60; q++) { for (let k = 1; k < v.length; k++) if (!hold[k]) v[k] = Math.min(v[k - 1] + grade, Math.max(v[k - 1] - grade, v[k])); for (let k = v.length - 2; k >= 0; k--) if (!hold[k]) v[k] = Math.min(v[k + 1] + grade, Math.max(v[k + 1] - grade, v[k])); }
  return { p, v };
});
const roads = solve(layout.roads, 36, 0.42, 0.75);
const road = field(roads, N, H, 46);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const id = j * N + i, d = road.d[id]; if (d > 46) continue; const x = i * 2 - H, z = j * 2 - H, g = Math.max(0, d - 3.4), s = 0.6 + 0.12 * noise(x / 55, z / 55);
  h[id] = mix(h[id], Math.min(road.val[id] + g * s * 1.25, Math.max(road.val[id] - g * s, h[id])), sm(46, 34, d));
}
// Footpaths follow the ground more closely and only need a narrow bench.
const paths = solve(layout.paths, 12, 0.72, 0.35), path = field(paths, N, H, 26);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const id = j * N + i, d = path.d[id]; if (d > 26 || road.d[id] < 6) continue; const g = Math.max(0, d - 1.8); h[id] = mix(h[id], Math.min(path.val[id] + g * 0.85, Math.max(path.val[id] - g * 0.7, h[id])), sm(26, 14, d) * sm(6, 12, road.d[id])); }
// River: only ever carves. Mountain reaches are shallow and stony, the fen reach is slow and deep.
const mask = new Uint8Array(N * N * 4), aux = Buffer.alloc(N * N * 3), b8 = v => Math.round(255 * sat(v));
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i * 2 - H, z = j * 2 - H, id = j * N + i, lvl = river.val[id], rd = river.d[id], up = sm(170, -420, z), wd = rd * mix(1, 1.45, up) + (4.5 + 7 * sm(230, 270, z)) * fbm(x / 26, z / 26, 3) * mix(1, 0.6, up); let y = h[id];
  if (rd < 129) {
    y = mix(y, Math.min(y, lvl + 0.9 + Math.max(0, wd - 14) * mix(0.32, 0.7, up)), sm(120, 60, rd));
    if (z < 170) y = mix(y, Math.max(y, lvl + 0.4 + 0.03 * (wd - 17)), sm(15, 20, wd) * sm(64, 40, rd));
    const plain = sm(205, 250, z) * sm(72, 118, Math.hypot(x - village.x, z - village.z)) * sm(8, 24, road.d[id]); // open floodplain below the village
    if (plain) y = mix(y, Math.min(y, lvl + 0.35 + Math.max(0, wd - 13) * 0.045 + Math.max(0, rd - 46) ** 1.3 * 0.07 + 0.3 * fbm(x / 9, z / 9, 3)), plain * sm(120, 70, rd));
    // The current undercuts its banks: a broken step above the waterline, lower where the bank has slumped
    const cutBank = (0.7 + 1.7 * sm(-0.25, 0.4, noise(x / 38 + 3, z / 38)) + 0.35 * noise(x / 7, z / 7)) * sm(14.5, 17.5, wd + 1.4 * noise(x / 6, z / 6)) * sm(44, 26, wd); if (cutBank > 0) y = mix(y, Math.max(y, lvl + 0.12 + cutBank), 0.85 * sm(8, 16, road.d[id]));
    const ford = sm(9, 4, road.d[id]), bed = lvl - mix(mix(2.2, 0.75 + 0.5 * noise(x / 7, z / 7), up), 0.65, ford) + (1 - ford) * 0.45 * noise(x / 14, z / 14);
    y = mix(y, Math.min(y, bed), sm(17, 5, wd));
  }
  h[id] = y; let wet = rd < 24 ? lvl : WL, camp = 0; for (const l of layout.lakes) if (Math.hypot(x - l.x, z - l.z) < l.radius * 1.7) wet = l.level; for (const s of outer) camp = Math.max(camp, (s.id === 'saltmarket' ? 0.75 : 0.55) * sm(s.radius * 1.3, s.radius * 0.8, Math.hypot(x - s.x, z - s.z)));
  mask[id * 4] = b8(Math.max(sm(4.2, 1.6, road.d[id] + 0.8 * noise(x / 5, z / 5)), 0.8 * sm(2.6, 0.9, path.d[id] + 0.5 * noise(x / 6, z / 6)))); mask[id * 4 + 1] = b8(sm(-0.02, 0.22, wet - y)); mask[id * 4 + 2] = b8(Math.max(camp, sm(136, 56, Math.hypot(x - village.x, z - village.z))));
  mask[id * 4 + 3] = b8(Math.max(sm(34, 11, wd) * 0.9, sm(1.3, 0.1, y - wet), sm(WL + 2.4, WL + 0.35, y + 0.8 * fbm(x / 20, z / 20, 3)), 0.8 * sm(5e3, 9e4, drain[id]) * sm(0.7, 0.3, mountain(x, z))));
  aux[id * 3] = b8(0.5 + road.sd[id] / 16); aux[id * 3 + 1] = b8(road.d[id] / 16); aux[id * 3 + 2] = b8(Math.max(scree[id] / 9, 0.8 * sm(7e2, 3e4, drain[id])));
}
// Far grid takes the finished play area so both meshes meet at the border.
for (let k = 0; k < N; k++) for (const [i, j] of [[k, 0], [k, N - 1], [0, k], [N - 1, k]]) { const q = j * N + i; if (river.d[q] > 40) h[q] = land.at(i * 2 - H, j * 2 - H); }
const far = land.h;
for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
  const x = i * 8 - FAR, z = j * 8 - FAR, q = j * FN + i, d = land.rf.d[q];
  if (Math.max(Math.abs(x), Math.abs(z)) <= H) far[q] = hAt(x, z); else if (d < 40) far[q] = Math.min(far[q], mix(land.rf.val[q] - 1.6, far[q] + 1, sm(8, 40, d)));
}
// Normals at 1 m for the play area with rock detail the 2 m mesh cannot carry, plus broad occlusion.
async function surface(files, n, cell, sample, ao) {
  const px = Buffer.alloc(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = (j * n + i) * 3, dx = sample(i - 1, j) - sample(i + 1, j), dz = sample(i, j - 1) - sample(i, j + 1), L = Math.hypot(dx, 2 * cell, dz); px[p] = Math.round(127.5 + 127.5 * dx / L); px[p + 1] = Math.round(127.5 + 127.5 * dz / L); px[p + 2] = b8(ao(i, j)); }
  for (const [f, size] of files) { let s = sharp(px, { raw: { width: n, height: n, channels: 3 } }); if (size !== n) s = s.resize(size, size, { kernel: 'cubic' }); await s.webp({ lossless: true, effort: 3 }).toFile(f); }
}
const out = new URL('../public/assets/terrain/', import.meta.url); fs.mkdirSync(out, { recursive: true }); const F = f => new URL(f, out).pathname;
const fine = new Float32Array(2048 * 2048), g2 = new Land(N, H); g2.h = h;
for (let j = 0; j < 2048; j++) for (let i = 0; i < 2048; i++) { const x = i + 0.5 - H, z = j + 0.5 - H, s = Math.hypot(hAt(x + 2, z) - hAt(x - 2, z), hAt(x, z + 2) - hAt(x, z - 2)) / 4; fine[j * 2048 + i] = g2.cubic(x, z) + sm(0.45, 1, s) * 2.4 * ridged(x / 13, z / 13, 3); }
const b1 = blur(h, N, 7), b2 = blur(h, N, 28), aoN = (i, j) => { const id = Math.min(N - 1, (j + 1) >> 1) * N + Math.min(N - 1, (i + 1) >> 1); return 1 - sat((b1[id] - h[id]) * 0.07) * 0.5 - sat((b2[id] - h[id]) * 0.022) * 0.5; };
await surface([[F('surf.webp'), 2048], [F('surf-low.webp'), 1024]], 2048, 1, (i, j) => fine[Math.min(2047, Math.max(0, j)) * 2048 + Math.min(2047, Math.max(0, i))], aoN);
const u16 = new Uint16Array(FN * FN); far.forEach((y, k) => { u16[k] = Math.max(0, Math.min(65535, Math.round((y + 40) * 25))); });
fs.writeFileSync(F('mask.rgba'), mask); await sharp(aux, { raw: { width: N, height: N, channels: 3 } }).webp({ lossless: true, effort: 5 }).toFile(F('aux.webp'));
for (const y of h) if (!(y >= -8 && y <= 401)) throw new Error(`height ${y} does not fit height.u16`);
fs.writeFileSync(F('height.u16'), Buffer.from(Uint16Array.from(h, v => Math.round((v + 8) * 160)).buffer)); const stage = new URL('../.cache/terrain/', import.meta.url).pathname; fs.mkdirSync(stage, { recursive: true }); fs.writeFileSync(stage + 'far-base.u16', Buffer.from(u16.buffer));
fs.writeFileSync(F('water.json'), JSON.stringify({ course: course.map(([x, z], k) => [+x.toFixed(1), +z.toFixed(1), +clevel[k].toFixed(2)]).filter((p, k) => k % 3 === 0 && Math.abs(p[1]) < 1300) }));
let lo = 1e9, hi = -1e9; for (const y of h) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
log('baked play area', lo.toFixed(1), hi.toFixed(1), 'steepest road grade', Math.max(...[...roads, ...paths].map(r => Math.max(...r.v.slice(1).map((y, k) => Math.abs(y - r.v[k]) / 2)))).toFixed(2));
if (process.argv[2]) {
  const shade = async (a, n, cell, f) => {
    const px = Buffer.alloc(n * n * 3);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const id = j * n + i, dx = (a[id - 1] - a[id + 1]) / 2 / cell, dz = (a[id - n] - a[id + n]) / 2 / cell, l = Math.max(0.05, (dx * -0.6 + 0.6 + dz * -0.5) / Math.hypot(dx, 1, dz)), t = sat(a[id] / (n === N ? 420 : 1100)), w = a[id] < 0.4, c = w ? [0.2, 0.5, 1.2] : [0.75 + 0.5 * t, 0.95 + 0.3 * t, 0.55 + 0.7 * t]; for (let q = 0; q < 3; q++) px[id * 3 + q] = Math.min(255, 255 * l * c[q]); }
    await sharp(px, { raw: { width: n, height: n, channels: 3 } }).png().toFile(f);
  };
  await shade(h, N, 2, process.argv[2] + '/near.png'); await shade(far, FN, 8, process.argv[2] + '/far.png');
}
