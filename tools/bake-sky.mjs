// Bakes the tileable noise volumes and maps used by the clouds and moon. Usage: node tools/bake-sky.mjs
// shape.r8 128^3 perlin-worley, detail.r8 32^3 worley fbm, weather.rg8 512^2 (coverage, type), cirrus.r8 1024^2
import fs from 'node:fs';
const out = new URL('../public/assets/sky/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const hash = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2145843119) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 16), 1597334677); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const table = (f, s, nz = f) => { const t = new Float32Array(f * f * nz * 3); let p = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { t[p++] = hash(i, j, k, s); t[p++] = hash(i, j, k, s + 1); t[p++] = hash(i, j, k, s + 2); } return t; };
const wrap = (a, f) => ((a % f) + f) % f;
// 1 at feature points, 0 far from them
const worley = (f, s, flat) => { const nz = flat ? 1 : f, t = table(f, s, nz); return (x, y, z = 0) => { x *= f; y *= f; z *= f; const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let m = 9;
  for (let c = flat ? 0 : -1; c <= (flat ? 0 : 1); c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = ((flat ? 0 : wrap(iz + c, f)) * f * f + wrap(iy + b, f) * f + wrap(ix + a, f)) * 3;
    const dx = ix + a + t[p] - x, dy = iy + b + t[p + 1] - y, dz = flat ? 0 : iz + c + t[p + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return Math.max(0, 1 - Math.sqrt(m)); }; };
const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + (b - a) * t;
// Gradient noise, tiling on a grid of fx by fy by 8 cells at most
const perlin = (f, s, fy = f) => { const Z = Math.min(f, 32); const G = new Float32Array(f * fy * Z * 3); for (let k = 0, p = 0; k < Z; k++) for (let j = 0; j < fy; j++) for (let i = 0; i < f; i++) { const a = hash(i, j, k, s) * 6.28318, c = hash(i, j, k, s + 1) * 2 - 1, r = Math.sqrt(1 - c * c); G[p++] = r * Math.cos(a); G[p++] = r * Math.sin(a); G[p++] = c; }
  const g = (i, j, k, x, y, z) => { const p = (wrap(k, Z) * fy * f + wrap(j, fy) * f + wrap(i, f)) * 3; return G[p] * x + G[p + 1] * y + G[p + 2] * z; };
  return (x, y, z = 0) => { x *= f; y *= fy; z *= f; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); x -= i; y -= j; z -= k; const u = fade(x), v = fade(y), w = fade(z);
    return lerp(lerp(lerp(g(i, j, k, x, y, z), g(i + 1, j, k, x - 1, y, z), u), lerp(g(i, j + 1, k, x, y - 1, z), g(i + 1, j + 1, k, x - 1, y - 1, z), u), v), lerp(lerp(g(i, j, k + 1, x, y, z - 1), g(i + 1, j, k + 1, x - 1, y, z - 1), u), lerp(g(i, j + 1, k + 1, x, y - 1, z - 1), g(i + 1, j + 1, k + 1, x - 1, y - 1, z - 1), u), v), w); }; };
const fbm = (make, freqs, s, gain = .5) => { const o = freqs.map((f, i) => make(f, s + i * 7)); let n = 0, a = 1; const w = o.map(() => { const r = a; n += a; a *= gain; return r; }); return (x, y, z) => { let v = 0; for (let i = 0; i < o.length; i++) v += o[i](x, y, z) * w[i]; return v / n; }; };
const remap = (v, a, b, c, d) => c + (v - a) / (b - a) * (d - c);
// Stretch to 0..1 between the 1st and 99.5th percentile so shader thresholds mean the same thing after a rebake
const save = (name, a) => { const s = Float32Array.from(a).sort(), lo = s[s.length * .01 | 0], hi = s[s.length * .995 | 0], b = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) b[i] = Math.max(0, Math.min(255, (a[i] - lo) / (hi - lo) * 255 + .5)); if (name) fs.writeFileSync(out + name, b); return b; };
{ const N = 128, a = new Float32Array(N ** 3), p = fbm(perlin, [4, 8, 16, 32], 11, .55), w0 = fbm(worley, [5, 10, 20], 51, .5), w1 = fbm(worley, [8, 16, 32], 91, .5);
  for (let k = 0, q = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, z = k / N, pf = .5 + p(x, y, z) * .95, pw = remap(pf, 0, 1, w0(x, y, z), 1); a[q++] = remap(pw, w1(x, y, z) - 1, 1, 0, 1); }
  save('shape.r8', a); }
{ const N = 32, a = new Float32Array(N ** 3), w = fbm(worley, [3, 6, 12], 151, .55); for (let k = 0, q = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a[q++] = w(i / N, j / N, k / N); save('detail.r8', a); }
{ const N = 512, a = new Float32Array(N * N), b = new Float32Array(N * N), p = fbm(perlin, [3, 6, 12, 24], 201, .55), w = fbm((f, s) => worley(f, s, true), [9, 18, 36], 231, .55), t = fbm(perlin, [2, 5, 11], 261, .5);
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) { const x = i / N, y = j / N; a[q] = w(x, y) * .75 + p(x, y, .037) * .9; b[q] = t(x, y, .071); }
  const A = save(null, a), B = save(null, b), o = new Uint8Array(N * N * 2); for (let i = 0; i < N * N; i++) { o[i * 2] = A[i]; o[i * 2 + 1] = B[i]; } fs.writeFileSync(out + 'weather.rg8', o); }
{ // Cirrus: ridged streaks combed along x and bent by a slow warp, with broken patches
  const N = 1024, a = new Float32Array(N * N), wx = fbm(perlin, [2, 4, 9], 301), wy = fbm(perlin, [2, 5, 10], 331), m = fbm(perlin, [2, 4, 8], 361), st = [[3, 14], [6, 32], [12, 70], [24, 128]].map(([f, g], i) => perlin(f, 401 + i * 9, g));
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, u = x + wx(x, y, .2) * .10, v = y + wy(x, y, .6) * .16; let s = 0, g = 1, n = 0; for (const o of st) { s += (1 - Math.abs(o(u, v, .05)) * 2.1) * g; n += g; g *= .62; } const mask = Math.max(0, .42 + m(x, y, .1) * 1.7); a[q++] = Math.pow(Math.max(0, s / n), 2.2) * Math.min(1, mask * mask * 2); }
  save('cirrus.r8', a); }
