// One packed tiling data texture shared by every surface shader. Owner: render agent.
// R = leaf canopy gobo (1 light, 0 leaf)   G = large soft cloud noise   B = brush-stroke break-up   A = fine value noise
import * as THREE from 'three';
import { rng, smooth } from '../core/rng.js';

const N = 512;
/** Tiling value noise fbm, period = cells of the first octave. */
export function fbm(size, cells, oct, seed, sx = 1, sy = 1) {
  const out = new Float32Array(size * size); let amp = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) {
    const cx = cells * sx * 2 ** o, cy = cells * sy * 2 ** o, r = rng(seed * 97 + o), g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * cy, y0 = Math.floor(fy), ty = fy - y0, wy = ty * ty * (3 - 2 * ty), ya = (y0 % cy) * cx, yb = ((y0 + 1) % cy) * cx;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cx, x0 = Math.floor(fx), tx = fx - x0, wx = tx * tx * (3 - 2 * tx), xa = x0 % cx, xb = (x0 + 1) % cx;
        const a = g[ya + xa] + (g[ya + xb] - g[ya + xa]) * wx, b = g[yb + xa] + (g[yb + xb] - g[yb + xa]) * wx;
        out[y * size + x] += (a + (b - a) * wy) * amp;
      }
    }
    tot += amp; amp *= 0.5;
  }
  let lo = 1e9, hi = -1e9; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return out;
}
function canopy() {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), r = rng('canopy');
  g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.fillStyle = '#000';
  const leaf = (x, y, a, l, w) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -40 || x + ox > N + 40 || y + oy < -40 || y + oy > N + 40) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, -w * 1.5, l, 0); g.quadraticCurveTo(-l * 0.1, w * 1.5, -l, 0); g.fill(); g.restore(); } };
  for (let b = 0; b < 15; b++) { // boughs: clumps of leaves around a wandering twig
    let x = r() * N, y = r() * N, dir = r() * 6.28; const len = r.int(7, 13);
    for (let i = 0; i < len; i++) {
      x += Math.cos(dir) * 14; y += Math.sin(dir) * 14; dir += r.range(-0.6, 0.6);
      const fat = 34 * Math.sin(((i + 0.7) / len) * Math.PI) + 9;
      for (let k = 0; k < 12; k++) { const a = r() * 6.28, q = Math.sqrt(r()) * fat; leaf(x + Math.cos(a) * q, y + Math.sin(a) * q, a + r.range(-0.7, 0.7), r.range(9, 17), r.range(4, 7.5)); }
    }
  }
  const d = g.getImageData(0, 0, N, N).data, o = new Float32Array(N * N), idx = (x, y) => (((y + N) % N) * N + ((x + N) % N)) * 4;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += d[idx(x + i, y + j)]; o[y * N + x] = s / (9 * 255); }
  return o;
}
let cached = null;
export function paintMap() {
  if (cached) return cached;
  const leaf = canopy(), cloud = fbm(N, 3, 5, 11), s1 = fbm(N, 6, 3, 23, 1, 4), s2 = fbm(N, 12, 3, 29, 3, 1), blot = fbm(N, 7, 4, 41), fine = fbm(N, 40, 3, 31), out = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    // two crossed families of strokes, chosen by a blotch mask, reads like a loaded brush changing direction
    const m = smooth(0.42, 0.58, blot[i]), b = s1[i] * (1 - m) + s2[i] * m;
    out[i * 4] = leaf[i] * 255; out[i * 4 + 1] = cloud[i] * 255; out[i * 4 + 2] = smooth(0.12, 0.88, b * 0.8 + fine[i] * 0.2) * 255; out[i * 4 + 3] = fine[i] * 255;
  }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (cached = t);
}
