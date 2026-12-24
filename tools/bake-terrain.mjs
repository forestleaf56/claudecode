// Bakes the Sallow Reach: height (metres, float32) and masks (road, water, village, wetness) to public/assets/terrain.
import fs from 'node:fs';
const N = 1025, SIZE = 2048, H = SIZE / 2, CELL = SIZE / (N - 1);
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}
const fbm = (x, y, o) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); [x, y] = [x * 1.6 - y * 1.2 + 13.7, x * 1.2 + y * 1.6 + 7.1]; a *= 0.5; } return s; };
const ridged = (x, y, o) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y)); n = n * n * w; w = Math.min(1, n * 2); s += a * n; [x, y] = [x * 1.6 - y * 1.2 + 3.1, x * 1.2 + y * 1.6 + 9.2]; a *= 0.5; } return s; };
const layout = JSON.parse(fs.readFileSync(new URL('../src/world/layout.json', import.meta.url)));
// Centripetal-ish smoothing of a polyline by Catmull-Rom.
function curve(p, step = 4) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  }
  out.push(p.at(-1)); return out;
}
// Distance to a polyline within `reach`, plus parameter along it.
function distField(lines, reach) {
  const d = new Float32Array(N * N).fill(1e4), par = new Float32Array(N * N);
  for (const l of lines) l.forEach(([x, z], k) => {
    const ci = (x + H) / CELL, cj = (z + H) / CELL, r = Math.ceil(reach / CELL);
    for (let j = Math.max(0, Math.floor(cj - r)); j <= Math.min(N - 1, cj + r); j++) for (let i = Math.max(0, Math.floor(ci - r)); i <= Math.min(N - 1, ci + r); i++) {
      const q = Math.hypot((i - ci) * CELL, (j - cj) * CELL), id = j * N + i;
      if (q < d[id]) { d[id] = q; par[id] = k / (l.length - 1); }
    }
  });
  return { d, par };
}
const river = distField([curve(layout.river)], 120), road = distField(layout.roads.map(r => curve(r)), 24);
const h = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i * CELL - H, z = j * CELL - H, id = j * N + i;
  const wx = x + 60 * fbm(x / 300, z / 300, 3), wz = z + 60 * fbm(x / 300 + 40, z / 300, 3);
  const up = sm(250, -950, wz);                       // north is -Z and high
  let y = 3 + 9 * fbm(wx / 260, wz / 260, 5) + up * 70;
  y += Math.pow(sm(-250, -980, wz), 1.4) * 330 * ridged(wx / 520, wz / 520, 7);
  y += Math.pow(sm(560, 1020, Math.abs(x)), 1.6) * 150 * ridged(wx / 380 + 9, wz / 380, 6) * (0.35 + up);
  h[id] = y;
}
// Droplet erosion gives gullies and fans that noise alone cannot.
let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let n = 0; n < 420000; n++) {
  let px = rnd() * (N - 3) + 1, py = rnd() * (N - 3) + 1, dx = 0, dy = 0, v = 1, w = 1, s = 0;
  for (let k = 0; k < 48; k++) {
    const i = px | 0, j = py | 0, u = px - i, t = py - j, id = j * N + i;
    const a = h[id], b = h[id + 1], c = h[id + N], e = h[id + N + 1];
    const gx = (b - a) * (1 - t) + (e - c) * t, gy = (c - a) * (1 - u) + (e - b) * u;
    dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92; const L = Math.hypot(dx, dy); if (L < 1e-5) break; dx /= L; dy /= L;
    const nx = px + dx, ny = py + dy; if (nx < 1 || ny < 1 || nx > N - 3 || ny > N - 3) break;
    const old = a * (1 - u) * (1 - t) + b * u * (1 - t) + c * (1 - u) * t + e * u * t;
    const i2 = nx | 0, j2 = ny | 0, u2 = nx - i2, t2 = ny - j2, q = j2 * N + i2;
    const dh = h[q] * (1 - u2) * (1 - t2) + h[q + 1] * u2 * (1 - t2) + h[q + N] * (1 - u2) * t2 + h[q + N + 1] * u2 * t2 - old;
    const cap = Math.max(-dh, 0.01) * v * w * 5; let m;
    if (s > cap || dh > 0) { m = dh > 0 ? Math.min(dh, s) : (s - cap) * 0.3; s -= m; } else { m = -Math.min((cap - s) * 0.3, -dh); s -= m; }
    h[id] += m * (1 - u) * (1 - t); h[id + 1] += m * u * (1 - t); h[id + N] += m * (1 - u) * t; h[id + N + 1] += m * u * t;
    v = Math.sqrt(Math.max(0.01, v * v - dh * 0.4)); w *= 0.985; px = nx; py = ny;
  }
}
const mask = new Uint8Array(N * N * 4), rl = layout.riverLevels;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i * CELL - H, z = j * CELL - H, id = j * N + i; let y = h[id], vill = 0;
  for (const s of layout.sites) { const k = sm(s.radius * 1.7, s.radius * 0.7, Math.hypot(x - s.x, z - s.z)); y = mix(y, s.y + 0.8 * fbm(x / 30, z / 30, 3), k * 0.94); vill = Math.max(vill, k); }
  const lvl = mix(rl[0], rl[1], Math.pow(river.par[id], 0.6)), wd = river.d[id] + 5 * noise(x / 24, z / 24);
  y = mix(y, Math.min(y, lvl + 1.4 + Math.max(0, wd - 14) * 0.45), sm(110, 20, wd));
  y = mix(y, lvl - 2.2, sm(17, 5, wd));
  h[id] = y;
  mask[id * 4] = 255 * sm(4.2, 1.6, road.d[id] + noise(x / 5, z / 5));
  mask[id * 4 + 1] = 255 * sm(16, 9, wd); mask[id * 4 + 2] = 255 * vill;
  mask[id * 4 + 3] = 255 * Math.max(sm(60, 12, wd), sm(4, 0.5, y));
}
// Grade roads: blur height along the road bed only.
for (let p = 0; p < 14; p++) { const c = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const id = j * N + i, k = sm(7, 2, road.d[id]); if (k && river.d[id] > 20) h[id] = mix(c[id], (c[id - 1] + c[id + 1] + c[id - N] + c[id + N]) / 4, k); } }
const out = new URL('../public/assets/terrain/', import.meta.url); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(new URL('height.f32', out), Buffer.from(h.buffer)); fs.writeFileSync(new URL('mask.rgba', out), mask);
let lo = 1e9, hi = -1e9; for (const y of h) { lo = Math.min(lo, y); hi = Math.max(hi, y); } console.log('baked', N, 'range', lo.toFixed(1), hi.toFixed(1));
