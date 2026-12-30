// Second stage of the terrain bake: everything outside the play area. Run after bake-terrain.mjs: node tools/bake-peaks.mjs [pictureDir]
// Reads .cache/terrain/far-base.u16 (the plain landscape simulation), raises and carves the ranges with drainage-aligned gullies and
// cliff bands, and paints them once, so that no shader has to. The play area (height.u16) is read and never written.
//   far.u16      1281^2, 8 m cells   far.webp  normal xz, occlusion
//   peaks.webp   2560^2 (peaks-low.webp 1280^2) colour of rock, scree, snow, alp and forest, form shading included
//   suntime.webp 640^2, r: hour the sun first reaches the ground, g: hour it leaves it, both (hour - 5) / 15
import fs from 'node:fs';
import sharp from 'sharp';
const N = 2561, C = 4, FAR = 5120, H = 1024, GN = 1025, FN = 1281, T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);
const F = f => new URL('../public/assets/terrain/' + f, import.meta.url).pathname, base = new URL('../.cache/terrain/far-base.u16', import.meta.url).pathname;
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

// 1. Large form. The simulated ranges stand up to twice as high the farther out they are; the south gets hills, then blue ranges of its own.
const h = new Float32Array(N * N), edge = new Float32Array(N * N), rock = new Float32Array(N * N);
each((k, x, z) => {
  const o = out(x, z), b = cubic(far, FN, (x + FAR) / 8, (z + FAR) / 8); if (o <= 0) { h[k] = b; edge[k] = 0; return; }
  const e = edge[k] = sm(0, 150, o) * (z > -1500 ? Math.max(sm(70, 260, river(x, z)), sm(-1400, -1900, z)) : 1), mt = sm(60, 260, b);
  let y = b + Math.min(b, 420 + (b - 420) * 0.55) * mt * (0.32 * sm(40, 700, o) + 0.46 * sm(900, 2600, o)) * (0.85 + 0.9 * fbm(x / 1900 + 60, z / 1900, 2)) * (z > -1500 ? sm(90, 420, river(x, z)) : mix(sm(60, 500, river(x, z)), 1, 0.35));
  if (z > 900) { // south and south-east: wooded steps, then ridges that close the valley, with a gap where the river leaves
    const wx = x + 420 * fbm(x / 1100 + 3, z / 1100, 3), wz = z + 420 * fbm(x / 1100, z / 1100 + 9, 3), r = river(x, z), open = sm(150, 900, r + 260 * fbm(x / 500, z / 500 + 5, 3));
    const R = ridged(wx / 1500 + 1.7, wz / 1050 + 0.4, 6), steps = 105 * sm(1350, 2050, wz) * sm(0.33, 0.62, ridged(wx / 900 + 6, wz / 620, 4)), back = (60 + 430 * sm(0.30, 1.0, R)) * sm(2700, 4600, wz + 0.12 * Math.abs(wx));
    const add = (steps * (1 - sm(2800, 3800, wz)) + back) * open; y = Math.max(y, y * 0.6 + add);
  }
  h[k] = mix(b, y, e);
}); log('raised');
const slopeAt = (a, k, i, j) => [(a[k + (i < N - 1 ? 1 : 0)] - a[k - (i ? 1 : 0)]) / (2 * C), (a[k + (j < N - 1 ? N : 0)] - a[k - (j ? N : 0)]) / (2 * C)];
{ // 2. Crests sharpen, feet stay broad: the difference to a smooth copy is strengthened only where it stands out of it
  const s = blur(h, N, 14); each((k, x, z) => { if (!edge[k]) return; const d = h[k] - s[k], m = sm(90, 260, h[k]); if (d > 0) h[k] += d * 0.24 * m * edge[k]; }); }
// 3. Cliff bands. Beds dip gently across the range; hard ones stand as walls, soft ones lie back as ledges.
const bed = (x, z, y) => (y + 0.16 * x - 0.10 * z + 95 * fbm(x / 1300 + 40, z / 1300, 3)) / 118, BANDS = Float32Array.from({ length: 64 }, (_, i) => 0.25 + 0.75 * hash(i, 501));
const hard = new Float32Array(N * N);
{ const s = blur(h, N, 5, 1); each((k, x, z, i, j) => { const [a, b] = slopeAt(s, k, i, j), sl = Math.hypot(a, b), st = sm(0.42, 0.85, sl) * sm(150, 330, h[k]); rock[k] = st; const t = bed(x, z, h[k]), q = Math.floor(t), f = t - q, w = 0.30 + 0.26 * BANDS[q & 63], g = f < 1 - w ? f / (1 - w) * 0.34 : 0.34 + 0.66 * sm(1 - w, 1, f); hard[k] = f > 1 - w ? BANDS[q & 63] : 0; if (edge[k]) h[k] += (g - f) * 118 * 0.50 * st * edge[k] * BANDS[q & 63] * sat(0.75 + 1.2 * fbm(x / 420, z / 420 + 70, 3)); }); } log('bands');
// 4. Gullies: waves laid across the local fall line, so every furrow runs downhill and side furrows join it.
const cut = new Float32Array(N * N);
for (const [w, amp, r] of [[300, 0.105, 7], [140, 0.115, 4], [66, 0.12, 2], [32, 0.15, 1]]) {
  const s = blur(h, N, r, 2), d = new Float32Array(N * N);
  each((k, x, z, i, j) => {
    if (out(x, z) < -60 && w > 100) return; const [gx, gz] = slopeAt(s, k, i, j), sl = Math.hypot(gx, gz), on = sm(0.24, 0.62, sl) * sm(110, 240, h[k]); if (on <= 0.01) return;
    const nx = -gz / sl * 1024, nz = gx / sl * 1024, X = x / w, Z = z / w, I = Math.floor(X), J = Math.floor(Z); let c = 0, q = 0;
    for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const px = X - I - a + 0.5 * hash(I + a, J + b) - 0.25, pz = Z - J - b + 0.5 * hash(I + a, J + b + 9001) - 0.25, W = Math.exp(-2.2 * (px * px + pz * pz)), p = (px * nx + pz * nz) & 1023; c += COS[p] * W; q += SIN[p] * W; }
    const m = Math.hypot(c, q) + 1e-6, v = 1 - Math.sqrt(Math.max(0, 0.5 - 0.5 * c / m)); // sharp crest, rounded furrow
    d[k] = (v - 0.36) * on * sat(m * 1.4) * (0.6 + 0.8 * sat(0.5 + 1.4 * noise(x / 700 + w, z / 700)));
  });
  each((k, x, z) => { cut[k] += d[k] * (w > 200 ? 0.8 : w > 100 ? 1 : 0.8); if (edge[k]) h[k] += d[k] * w * amp * 1.25 * edge[k]; });
} log('gullies');
// 5. Scree and rubble pile up below the walls: hollows fill, nothing overhangs more than rock would
{ const s = blur(h, N, 9); each((k) => { const d = s[k] - h[k]; if (d < -9 && edge[k]) h[k] += (d + 9) * 0.45 * edge[k]; if (d > 0 && edge[k]) h[k] += d * 0.42 * edge[k] * sm(60, 160, h[k]); }); }
// Woods in the open valley stand a tree's height above the grass, so that their edges draw lines across it.
const woodRule = (x, z, y, sl) => { const s = sm(300, 1300, z), n = fbm(x / 340 + 11, z / 340, 5) * 0.8 + 0.35 * fbm(x / 1500, z / 1500 + 21, 2) + 0.10 * sm(8, 60, y) + 0.22 * sm(60, 150, y) - 0.05 * s; return sm(-0.02, 0.05, n) * sm(330, 262, y + 110 * fbm(x / 260, z / 260 + 33, 3)) * sm(1.75, 1.15, sl) * sm(2.2, 4.5, y); };
const wood = new Float32Array(N * N);
{ const s = blur(h, N, 3); each((k, x, z, i, j) => { const [a, b] = slopeAt(s, k, i, j); wood[k] = woodRule(x, z, h[k], Math.hypot(a, b)) * sm(28, 60, river(x, z)); }); each((k, x, z) => { const o = out(x, z); if (o > 40) h[k] += wood[k] * (9 + 9 * hash(x / C | 0, z / C | 0)) * sm(40, 260, o); }); }
// Inside the play area the painting follows the ground the player walks on.
each((k, x, z, i, j) => { if (out(x, z) <= 0) h[k] = near[Math.min(GN - 1, (z + H) / 2) * GN + Math.min(GN - 1, (x + H) / 2)]; });
const farOut = raw.slice(); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) if (out(i * 8 - FAR, j * 8 - FAR) > 0) farOut[j * FN + i] = Math.max(0, Math.min(65535, Math.round((h[j * 2 * N + i * 2] + 40) * 25)));
fs.writeFileSync(F('far.u16'), Buffer.from(farOut.buffer)); { let hi = 0; for (const y of h) hi = Math.max(hi, y); log('top', hi.toFixed(0)); }

// 6. Occlusion at three scales, then normals and occlusion for the far mesh. Mountain normals lean half as much again: haze flattens them.
const ao = new Float32Array(N * N).fill(1); for (const [r, g, a] of [[3, 0.10, 0.48], [12, 0.036, 0.50], [48, 0.0095, 0.45]]) { const s = blur(h, N, r); for (let k = 0; k < N * N; k++) ao[k] *= 1 - sat((s[k] - h[k]) * g) * a; }
{ const px = Buffer.alloc(FN * FN * 3); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const q = (j * FN + i) * 3, I = Math.min(N - 3, Math.max(2, i * 2)), J = Math.min(N - 3, Math.max(2, j * 2)), k = J * N + I, m = 1 + 0.5 * sm(130, 330, h[k]), dx = m * ((h[k - 1] - h[k + 1]) * 0.5 + (h[k - 2] - h[k + 2]) * 0.25), dz = m * ((h[k - N] - h[k + N]) * 0.5 + (h[k - 2 * N] - h[k + 2 * N]) * 0.25), L = Math.hypot(dx, 2 * C, dz), b = v => Math.max(0, Math.min(255, Math.round(v))); px[q] = b(127.5 + 127.5 * dx / L); px[q + 1] = b(127.5 + 127.5 * dz / L); px[q + 2] = Math.round(ao[k] * 63) * 4; }
  await sharp(px, { raw: { width: FN, height: FN, channels: 3 } }).webp({ nearLossless: true, quality: 40, effort: 5 }).toFile(F('far.webp')); } log('normals');
{ // 7. When the sun reaches each place, by the sun path of src/world/sky.js
  const DEG = Math.PI / 180, sl = Math.sin(52 * DEG), cl = Math.cos(52 * DEG), sd = Math.sin(11.4 * DEG), cd = Math.cos(11.4 * DEG), S = 640, A = new Float32Array(S * S), B = new Float32Array(S * S), g = new Float32Array(FN * FN); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) g[j * FN + i] = h[j * 2 * N + i * 2];
  const sun = hour => { const Q = (hour - 12.4) / 12 * Math.PI, y = sl * sd + cl * cd * Math.cos(Q), a = Math.atan2(-cd * Math.sin(Q), -(cl * sd - sl * cd * Math.cos(Q))), b = a + 0.52 * Math.sin(a), c = Math.sqrt(1 - y * y); return [Math.sin(b) * c, y, Math.cos(b) * c]; };
  const lit = (x, z, y, d) => { const L = Math.hypot(d[0], d[2]), ux = d[0] / L, uz = d[2] / L, t = d[1] / L; for (let r = 24, q = 0; q < 60; q++) { const X = x + ux * r, Z = z + uz * r, Y = y + t * r; if (Y > 1500 || Math.abs(X) > FAR || Math.abs(Z) > FAR) return true; if (lin(g, FN, 8, X, Z) > Y) return false; r = r * 1.08 + 6; } return true; };
  const am = [], pm = []; for (let t = 12.4; t > 5.4; t -= 0.35) am.push([t, sun(t)]); for (let t = 12.4; t < 19.3; t += 0.35) pm.push([t, sun(t)]);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i * 16 + 8 - FAR, z = j * 16 + 8 - FAR, y = lin(g, FN, 8, x, z) + 5; const run = l => { let last = 12.4; for (const [t, d] of l) { if (!lit(x, z, y, d)) return last; last = t; } return l === am ? 5 : 20; }; A[j * S + i] = run(am); B[j * S + i] = run(pm); }
  const a = blur(A, S, 1, 1), b = blur(B, S, 1, 1), px = Buffer.alloc(S * S * 3); for (let k = 0; k < S * S; k++) { px[k * 3] = Math.round((a[k] - 5) / 15 * 85) * 3; px[k * 3 + 1] = Math.round((b[k] - 5) / 15 * 85) * 3; } await sharp(px, { raw: { width: S, height: S, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(F('suntime.webp')); log('sun');
}
// 8. The painting: linear albedo, form shading in it, stored as sRGB
const enc = v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.min(1, v), 1 / 2.4) - 0.055)), W = N - 1, col = Buffer.alloc(W * W * 3), soft = blur(h, N, 10), wide = blur(h, N, 34), hs = blur(h, N, 1, 1);
each((k, x, z, i, j) => {
  if (i >= W || j >= W) return; const y = h[k], [a, b] = slopeAt(hs, k, i, j), sl = Math.hypot(a, b), hollow = soft[k] - y, big = wide[k] - y, n1 = fbm(x / 95, z / 95, 4), n2 = fbm(x / 640 + 5, z / 640, 3), g = cut[k], c = [0, 0, 0], put = (r, gr, bl, t) => { c[0] = mix(c[0], r, t); c[1] = mix(c[1], gr, t); c[2] = mix(c[2], bl, t); };
  // Grass and heath: green in the valley, straw and heather towards the alp, sour ground by the water
  const alp = sm(60, 330, y + 90 * n2), straw = sat(0.5 + 1.5 * n2 + 0.9 * n1); c[0] = mix(0.062, 0.104, straw); c[1] = mix(0.076, 0.084, straw); c[2] = mix(0.026, 0.036, straw); put(0.098, 0.088, 0.050, alp * 0.75); put(0.074, 0.050, 0.046, 0.5 * sm(0.18, 0.42, n1 + 0.5 * n2) * sm(6, 40, y)); put(0.060, 0.062, 0.030, sm(4.5, 1.2, y)); put(0.13, 0.112, 0.062, 0.7 * sm(3.4, 1.5, y) * sm(0.02, 0.2, n1)); put(0.055, 0.046, 0.032, sm(1.1, 0.4, y));
  // Rock by bed: dark slate walls, pale ledges, a rusty course now and then
  const t = bed(x, z, y - 8 * n1), q = Math.floor(t), tone = hash(q, 77), fine = 0.5 + 0.5 * Math.sin(t * 6.283 * 5 + 5 * n1), wall = hard[k];
  const R = mix(0.046, 0.108, tone) * (0.88 + 0.22 * fine), rust = hash(q, 78) > 0.72 ? 0.5 : 0.08, rk = [R * mix(1.0, 1.26, rust), R * mix(0.985, 0.98, rust), R * mix(1.07, 0.80, rust)], streak = 0.50 + 1.02 * sat(0.5 + g * 1.2), m = streak * mix(1.10, 0.62, wall) * (0.86 + 0.5 * sat(0.5 + n1));
  const scree = sm(0.36, 0.60, sl + 0.25 * n1) * sm(110, 210, y), bare = sat(sm(0.72, 1.0, sl + 0.35 * n1 + 0.10 * alp + 0.30 * sm(205, 290, y)) * sm(18, 70, y) + 0.9 * sm(430, 560, y + 130 * n1)); put(0.108 * (0.8 + 0.5 * sat(0.5 + n1)), 0.104 * (0.8 + 0.5 * sat(0.5 + n1)), 0.094 * (0.8 + 0.5 * sat(0.5 + n1)), scree * 0.75); put(rk[0] * m, rk[1] * m, rk[2] * m, bare * sm(-6, 10, 14 + sl * 14 - hollow));
  // Forest climbs the ribs and leaves the gullies and rockfalls open
  const w = wood[k] * sm(-0.5, -0.1, g + 0.3 * n1) * (1 - 0.85 * bare * sm(200, 320, y)); const cr = 0.7 + 0.6 * hash(i, j) * (0.6 + 0.8 * sat(0.5 + n1)); put(0.026 * cr, 0.039 * cr, 0.019 * cr, w);
  // Snow lies by height and slope and ends sharply; gullies hold it lower, ribs and walls stay dark
  const line = 500 + 110 * n2 + 60 * n1 - 95 * sat(-g * 1.6) - 26 * sat(hollow / 14) + 45 * sat(g), hold = mix(0.92, 1.9, sm(line, line + 300, y)) - 0.30 * wall + 0.25 * n1 + 0.22 * sat(-g), snow = sm(-12, 14, y - line) * sm(0.10, -0.08, sl - hold); put(0.66, 0.70, 0.76, snow);
  // Form shading: hollows and valley sides sink, crests catch light. Snow shade is blue.
  const lift = 1 + 0.30 * sat(-big / 90) + 0.14 * sat(g) * (1 - snow), s = mix(1, ao[k], mix(0.95, 0.60, snow)) * lift, p = (j * W + i) * 3; for (let e = 0; e < 3; e++) col[p + e] = enc(sat(c[e] * Math.pow(s, [1.10, 1.0, 0.84][e])));
}); log('painted');
const img = () => sharp(col, { raw: { width: W, height: W, channels: 3 } }); await img().webp({ quality: 78, smartSubsample: true, effort: 6 }).toFile(F('peaks.webp')); await img().resize(1280, 1280, { kernel: 'lanczos3' }).sharpen({ sigma: 1.1, m1: 0.7, m2: 1.1 }).webp({ quality: 70, smartSubsample: true, effort: 6 }).toFile(F('peaks-low.webp')); log('done');
for (const f of ['far.webp', 'suntime.webp', 'peaks.webp', 'peaks-low.webp']) console.log(f, fs.statSync(F(f)).size);
if (process.argv[2]) { await img().png().toFile(process.argv[2] + '/col.png'); const px = Buffer.alloc(FN * FN * 3); for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) { const k = j * 2 * N + i * 2, dx = (h[k - 1] - h[k + 1]) / 8, dz = (h[k - N] - h[k + N]) / 8, l = Math.max(0.12, (-0.7 * dx + 0.7 + 0.1 * dz) / Math.hypot(dx, 1, dz)); for (let e = 0; e < 3; e++) px[(j * FN + i) * 3 + e] = Math.min(255, 215 * l * (0.6 + h[k] / 1500)); } await sharp(px, { raw: { width: FN, height: FN, channels: 3 } }).png().toFile(process.argv[2] + '/form.png'); }
