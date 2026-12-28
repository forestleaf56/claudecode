// Procedural hand-painted textures. tex(name, opts) -> cached tiling THREE.CanvasTexture configured so uv in METRES maps 1:1.
//   opts: { size px, seed, tint '#hex', variant, worn 0..1, moss 0..1 }.  Wood grain runs along +u; roof/shingle courses run down -v.
// sprite(name, opts) -> cached non-tiling texture with clean alpha (see sprites.js).
import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { freeScratch } from './paint.js';
import { MATS, renderMaterial } from './materials.js';
import { drawSprite, SPRITES } from './sprites.js';
export { SPRITES };
export { FLOORS, WALLS } from './styles.js';
export const TEX = Object.fromEntries(Object.entries(MATS).map(([k, v]) => [k, { size: v.size, c: v.c }]));
const cache = new Map(), key = (n, o) => n + '|' + Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => k + '=' + JSON.stringify(o[k])).join();
export const stats = {};

let idle = 0; const sweep = () => { clearTimeout(idle); idle = setTimeout(freeScratch, 15000); }; // give scratch memory back once painting stops
/** Raw painted canvas (also usable in UI, e.g. shop swatches). */
export function paintCanvas(name, opts = {}) { const t0 = performance.now(), c = renderMaterial(name, opts, quality.texSize || 1024); stats[name] = performance.now() - t0; sweep(); return c; }
function wrapTex(name, opts, canvas) {
  const size = (MATS[name] || MATS.plaster).size, t = new THREE.CanvasTexture(canvas); t.name = name; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(key(name, opts), t); return t;
}
export function tex(name, opts = {}) {
  const t = cache.get(key(name, opts)); if (t) return t; if (!MATS[name]) console.warn('[textures] unknown name', name);
  return wrapTex(name, opts, paintCanvas(name, opts));
}
/** Low-strength normal map derived from the painted luminance, same mapping as tex(). Use normalScale ~0.4-0.8. */
export function normalOf(name, opts = {}) {
  const k = 'n:' + key(name, opts); if (cache.has(k)) return cache.get(k); const src = tex(name, opts), S = Math.min(512, src.image.width), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src.image, 0, 0, S, S);
  const im = g.getImageData(0, 0, S, S), d = im.data, h = new Float32Array(S * S), M = S - 1; for (let i = 0; i < h.length; i++) h[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const A = ((y - 1) & M) * S, B = ((y + 1) & M) * S, l = (x - 1) & M, r = (x + 1) & M; const dx = (h[A + r] + 2 * h[y * S + r] + h[B + r] - h[A + l] - 2 * h[y * S + l] - h[B + l]) * 0.7, dy = (h[B + l] + 2 * h[B + x] + h[B + r] - h[A + l] - 2 * h[A + x] - h[A + r]) * 0.7, n = 1 / Math.sqrt(dx * dx + dy * dy + 1); d[i * 4] = (-dx * n * 0.5 + 0.5) * 255; d[i * 4 + 1] = (dy * n * 0.5 + 0.5) * 255; d[i * 4 + 2] = (n * 0.5 + 0.5) * 255; d[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(src.repeat); t.anisotropy = 4; cache.set(k, t); return t;
}
const CUTOUT = new Set(['leafCluster', 'flower', 'grassBlades', 'leafScatter', 'mossPatch']);
/** Mip chain for alpha-tested cards: colour averaged by alpha (no dark or pale fringes), alpha rescaled per level so the card keeps its coverage and never thins out or grows pinholes. */
function cutoutMips(im, cut = 0.4) {
  const out = [im]; let w = im.width, h = im.height, s = im.data; const cover = (d, k) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] * k >= cut * 255) n++; return n / (d.length / 4); }, want = cover(s, 1);
  while (w > 1 || h > 1) {
    const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), m = new ImageData(W, H), d = m.data; for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) { let r = 0, g = 0, b = 0, a = 0, t = 0; for (let q = 0; q < 4; q++) { const i = (Math.min(h - 1, y * 2 + (q >> 1)) * w + Math.min(w - 1, x * 2 + (q & 1))) * 4, k = s[i + 3] + 0.5; r += s[i] * k; g += s[i + 1] * k; b += s[i + 2] * k; a += s[i + 3]; t += k; } d[o] = r / t; d[o + 1] = g / t; d[o + 2] = b / t; d[o + 3] = a / 4; }
    s = new Uint8ClampedArray(d); if (W >= 4 && H >= 4) { let lo = 0.5, hi = 4; for (let q = 0; q < 7; q++) { const k = (lo + hi) / 2; if (cover(d, k) < want) lo = k; else hi = k; } for (let i = 3; i < d.length; i += 4) d[i] = d[i] * hi; }
    out.push(m); w = W; h = H;
  }
  return out;
}
const LETTERED = new Set(['chalkMenu', 'poster', 'signboard', 'labels']), redo = []; let fontsIn = false, fontJob = null;
const pixels = (c) => { const im = c.getContext('2d').getImageData(0, 0, c.width, c.height); bleed(c, im); return im; };
/** Loads the lettering fonts; lettered sprites drawn before they arrived are repainted in place. */
export function loadFonts() {
  return (fontJob ||= (typeof document === 'undefined' ? Promise.resolve() : Promise.all(['700 40px "Baloo 2"', '600 40px Caveat'].map((f) => document.fonts.load(f)))).catch(() => {}).then(() => { fontsIn = true; for (const [n, o, k] of redo.splice(0)) { const t = cache.get(k), c = drawSprite(n, o); t.image = pixels(c); t.userData.canvas = c; t.needsUpdate = true; } }));
}
loadFonts();
/** Non-tiling painted sprite with alpha. userData: { aspect (w/h), canvas }. */
export function sprite(name, opts = {}) {
  const k = 's:' + key(name, opts); if (cache.has(k)) return cache.get(k); const t0 = performance.now(), c = drawSprite(name, opts), w = c.width, h = c.height, im = pixels(c); if (LETTERED.has(name) && !fontsIn) redo.push([name, opts, k]); sweep();
  const t = new THREE.Texture(im); t.name = name; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (CUTOUT.has(name)) { t.mipmaps = cutoutMips(im); t.generateMipmaps = false; } else t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.userData = { aspect: w / h, canvas: c }; t.needsUpdate = true; stats['sprite ' + name] = performance.now() - t0; cache.set(k, t); return t;
}
/** Fills colour under transparent and near-transparent texels, finest level first, so filtering never pulls in dark or stray fringes. */
function bleed(c, im) {
  const w = c.width, h = c.height, d = im.data; let any = false; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { any = true; break; } if (!any) return;
  const lv = []; let src = c, W = w, H = h; while (W > 2 && H > 2) { W >>= 1; H >>= 1; const n = document.createElement('canvas'); n.width = W; n.height = H; const f = n.getContext('2d', { willReadFrequently: true }); f.imageSmoothingQuality = 'medium'; f.drawImage(src, 0, 0, W, H); src = n; lv.push({ W, H, d: f.getImageData(0, 0, W, H).data }); }
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { if (d[i + 3] > 40) continue; for (const L of lv) { const j = (Math.min(L.H - 1, ((y / h) * L.H) | 0) * L.W + Math.min(L.W - 1, ((x / w) * L.W) | 0)) * 4; if (L.d[j + 3] > 48) { d[i] = L.d[j]; d[i + 1] = L.d[j + 1]; d[i + 2] = L.d[j + 2]; break; } } }
}
/** Names used by the café on first load. Entries may be 'name', ['name', opts] or ['sprite:name', opts]. */
export const CORE_TEXTURES = ['woodFloor', 'woodDark', 'woodLight', 'plaster', 'plasterRose', 'wallpaper', 'brick', 'stoneWall', 'cobble', 'dirt', 'grass', 'roofTile', 'tileFloor', 'slate', 'metal', 'copper', 'brass', 'linen', 'fabricStripe', 'rug', 'leather', 'wicker', 'bark', 'leaf', 'soil', 'marble', 'chalkboard'];
export async function warmTextures(names = CORE_TEXTURES, onProgress) {
  const total = names.length, pause = () => new Promise((r) => setTimeout(r)); let done = 0; const tick = (n) => onProgress?.(++done, total, n); onProgress?.(0, total, '');
  try { await Promise.race([loadFonts(), new Promise((r) => setTimeout(r, 1500))]); } catch { /* fallback fonts */ }
  const jobs = names.map((e) => (Array.isArray(e) ? e : [e, {}])), flat = jobs.filter(([n]) => n.startsWith('sprite:')), mats = jobs.filter(([n, o]) => !n.startsWith('sprite:') && !cache.has(key(n, o))); done = total - flat.length - mats.length;
  const left = mats.length > 3 ? await paintInWorkers(mats, tick) : mats;
  for (const [n, o] of left) { tex(n, o); tick(n); await pause(); }
  for (const [n, o] of flat) { sprite(n.slice(7), o); tick(n); await pause(); }
}
/** Paints on a few workers; returns the jobs that still need painting (all of them when workers are blocked). */
async function paintInWorkers(jobs, tick) {
  let make; try { make = (await import('./worker.js?worker&inline')).default; } catch { return jobs; }
  const queue = jobs.map((j, id) => ({ id, j, ok: false })), next = [...queue], N = Math.min(4, jobs.length, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
  await Promise.all(Array.from({ length: N }, () => new Promise((end) => {
    let w, cur = null, timer; const stop = () => { clearTimeout(timer); w?.terminate(); end(); }, arm = (ms) => { clearTimeout(timer); timer = setTimeout(stop, ms); };
    const feed = () => { cur = next.shift(); if (!cur) return stop(); arm(30000); w.postMessage({ id: cur.id, name: cur.j[0], opts: cur.j[1], texSize: quality.texSize || 1024 }); };
    try { w = new make(); } catch { return end(); } arm(6000); w.onerror = (e) => { e.preventDefault?.(); stop(); };
    w.onmessage = ({ data }) => { if (data.b) { const c = document.createElement('canvas'); c.width = data.b.width; c.height = data.b.height; c.getContext('2d', { willReadFrequently: true }).drawImage(data.b, 0, 0); data.b.close(); if (!cache.has(key(...cur.j))) wrapTex(cur.j[0], cur.j[1], c); cur.ok = true; stats[cur.j[0]] = data.ms; tick(cur.j[0]); } feed(); };
  })));
  return queue.filter((q) => !q.ok).map((q) => q.j);
}
export { freeScratch };
