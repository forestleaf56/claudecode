// Fetches the CC0 Poly Haven ground scans, grades them to one palette and writes 1024 and 512 webp sets.
//   <name>_c albedo   <name>_n normal x, normal y, roughness   <name>_h height
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import sharp from 'sharp';
// [name, asset, target linear albedo, saturation kept, albedo contrast]
const sets = [
  ['grass', 'forrest_ground_01', [0.074, 0.083, 0.030], 0.85, 1.5], ['forest', 'forest_leaves_03', [0.052, 0.040, 0.024], 0.75, 1], ['mud', 'brown_mud_03', [0.058, 0.044, 0.030], 1, 1], ['road', 'rocky_trail', [0.135, 0.108, 0.078], 0.8, 1],
  ['cliff', 'marble_cliff_02', [0.150, 0.145, 0.135], 0.28, 1.1], ['scree', 'rocks_ground_09', [0.155, 0.148, 0.136], 0.7, 1], ['snow', 'snow_02', [0.72, 0.75, 0.80], 0.5, 0.35], ['bed', 'river_small_rocks', [0.105, 0.092, 0.070], 0.8, 1.1],
];
const cache = new URL('../.cache/ground/', import.meta.url).pathname, out = new URL('../public/assets/terrain/', import.meta.url).pathname, lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, srgb = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055), S = 1024;
const get = (url, file) => { if (!fs.existsSync(file)) execFileSync('curl', ['-sfL', '-A', 'asset-fetch', '-o', file, url]); return file; };
const raw = async (f, ch) => { let s = sharp(f).resize(S, S, { kernel: 'lanczos3' }); s = ch === 1 ? s.greyscale() : s.removeAlpha().toColourspace('srgb'); return (await s.raw().toBuffer({ resolveWithObject: true })).data; };
for (const [name, id, target, keep, con] of sets) {
  const dir = cache + id + '/'; fs.mkdirSync(dir, { recursive: true }); const m = JSON.parse(fs.readFileSync(get(`https://api.polyhaven.com/files/${id}`, dir + 'files.json'))), u = k => get(m[k]['2k'].jpg.url, dir + k + '.jpg');
  const c = await raw(u('Diffuse'), 3), n = await raw(u('nor_gl'), 3), arm = await raw(u('arm'), 3), d = await raw(u('Displacement'), 1), px = S * S, mean = [0, 0, 0], L = new Float32Array(px * 3);
  for (let k = 0; k < px; k++) { const r = lin(c[k * 3]), g = lin(c[k * 3 + 1]), b = lin(c[k * 3 + 2]), y = 0.3 * r + 0.6 * g + 0.1 * b; [r, g, b].forEach((v, q) => { v = y + (v - y) * keep; L[k * 3 + q] = v; mean[q] += v / px; }); }
  // Large-scale brightness is flattened so the tile carries no landmark that would betray repetition.
  const lum = Buffer.alloc(px); for (let k = 0; k < px; k++) lum[k] = Math.min(255, srgb((L[k * 3] + L[k * 3 + 1] + L[k * 3 + 2]) / 3));
  const tile = await sharp(lum, { raw: { width: S, height: S, channels: 1 } }).extend({ top: 256, bottom: 256, left: 256, right: 256, extendWith: 'repeat' }).toColourspace('b-w').raw().toBuffer(), wide = await sharp(tile, { raw: { width: S + 512, height: S + 512, channels: 1 } }).blur(70).extract({ left: 256, top: 256, width: S, height: S }).toColourspace('b-w').raw().toBuffer();
  let wm = 0; for (const v of wide) wm += lin(v) / px;
  const lo = [], C = Buffer.alloc(px * 3), Nn = Buffer.alloc(px * 3), sorted = Uint8Array.from(d).sort(), a = sorted[px * 0.01 | 0], b = sorted[px * 0.99 | 0], Hh = Buffer.alloc(px);
  for (let k = 0; k < px; k++) { const flat = (wm / Math.max(0.004, lin(wide[k]))) ** 0.75, ao = 0.55 + 0.45 * arm[k * 3] / 255; for (let q = 0; q < 3; q++) C[k * 3 + q] = Math.max(0, Math.min(255, srgb(target[q] * Math.pow(Math.max(1e-4, L[k * 3 + q] * flat / mean[q]), con) * ao))); Nn[k * 3] = n[k * 3]; Nn[k * 3 + 1] = n[k * 3 + 1]; Nn[k * 3 + 2] = arm[k * 3 + 1]; Hh[k] = Math.max(0, Math.min(255, (d[k] - a) / Math.max(1, b - a) * 255)); }
  for (const s of [1024, 512]) { const R = (buf, ch) => sharp(buf, { raw: { width: S, height: S, channels: ch } }).resize(s, s), t = s === 512 ? '-low' : ''; await R(C, 3).webp({ quality: 88, smartSubsample: true }).toFile(`${out}${name}_c${t}.webp`); await R(Nn, 3).webp({ quality: 90, smartSubsample: true }).toFile(`${out}${name}_n${t}.webp`); await R(Hh, 1).webp({ quality: 88 }).toFile(`${out}${name}_h${t}.webp`); }
  console.log(name, id, 'mean', mean.map(v => v.toFixed(3)).join(' '));
}
