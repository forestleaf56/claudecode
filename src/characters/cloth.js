// Painted garment details: one transparent atlas per character laid over flat vertex colour (folds, seams, prints, buttons).
import * as THREE from 'three';
import { rng } from '../core/rng.js';
export const RECT = { TOR: [0, 0, 1, 0.28], SKR: [0, 0.28, 1, 0.56], SLV: [0, 0.56, 0.5, 0.78], LEG: [0.5, 0.56, 1, 0.78], APR: [0, 0.78, 0.5, 1], MIS: [0.5, 0.78, 1, 1] };
const hx = new THREE.Color(), hs = { h: 0, s: 0, l: 0 };
/** Artist shade: darker = cooler and more saturated, lighter = warmer. k<0 darkens. */
export function shade(c, k) { hx.set(c).getHSL(hs, THREE.SRGBColorSpace); const h = hs.h; let l = hs.l * (1 + k), s = Math.min(1, hs.s * (k < 0 ? 1 - k * 0.1 : 1 - k * 0.2)); if (k > 0) l = hs.l + (1 - hs.l) * k; return `#${hx.setHSL((h + (k < 0 ? k * 0.035 : 0.006) + 1) % 1, s, Math.min(0.97, l), THREE.SRGBColorSpace).getHexString()}`; }
export function mixc(a, b, t) { return `#${hx.set(a).lerp(new THREE.Color(b), t).getHexString()}`; }
const lumOf = (c) => hx.set(c).getHSL(hs, THREE.SRGBColorSpace).l;
/** very dark skin keeps its hue but gets the lit, warm mid tone an ink drawing needs */
export function skinTone(c) { const l = lumOf(c); if (l >= 0.33) return c; const h = hs.h, s = hs.s; return `#${hx.setHSL(h, Math.min(1, s * 1.06 + 0.02), l + (0.33 - l) * 0.72, THREE.SRGBColorSpace).getHexString()}`; }
export const isDark = (c) => lumOf(c) < 0.42;
/** clothes and hair step away from a skin tone they would melt into */
export function apart(c, skin, dir) { const a = new THREE.Color(c), b = new THREE.Color(skin); a.convertLinearToSRGB(); b.convertLinearToSRGB(); const d = Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b); return d > 0.2 ? c : shade(c, dir ?? (isDark(skin) ? 0.34 : -0.26)); }
export const rgba = (c, a) => { hx.set(c); const h = hx.getHexString(); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; };
export const INK = '#3a2230';

export class Cloth {
  constructor(size, seed) { this.size = size; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size; this.g = this.cv.getContext('2d'); this.r = rng(seed); this.used = false; }
  /** Paint inside a rect using METRES: x 0..W around the garment (W/2 = front centre), y 0..H from top to hem. */
  on(name, W, H, fn) {
    const [x0, y0, x1, y1] = RECT[name], S = this.size, g = this.g, w = (x1 - x0) * S, h = (y1 - y0) * S; this.used = true;
    g.save(); g.beginPath(); g.rect(x0 * S + 2, y0 * S + 2, w - 4, h - 4); g.clip(); g.translate(x0 * S, y0 * S); g.scale(w / W, h / H); g.lineCap = g.lineJoin = 'round'; fn(g, W, H, this.r); g.restore();
  }
  texture() { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
}
// brush vocabulary ------------------------------------------------------------------------------------------------------
export const line = (g, pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 4) g.lineTo(pts[2], pts[3]); else if (pts.length === 6) g.quadraticCurveTo(...pts.slice(2)); else g.bezierCurveTo(...pts.slice(2)); g.stroke(); };
/** Calligraphic fold: tapered dark wedge with an ink core. */
export const fold = (g, x0, y0, x1, y1, bend, w, c, a = 0.34) => { const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2; g.fillStyle = rgba(c, Math.min(0.9, a * 1.5)); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx - w, my, x1, y1); g.quadraticCurveTo(mx + w, my, x0, y0); g.fill(); };
export const folds = (g, W, H, r, n, c, { y0 = 0.2, y1 = 1, w = 0.012, slant = 0.05, a } = {}) => { for (let i = 0; i < n; i++) { const x = (i + 0.2 + r() * 0.6) / n * W, l = (y1 - y0) * H * (0.45 + r() * 0.5), top = r() < 0.5; const ya = top ? y0 * H : y1 * H; fold(g, x, ya, x + (r() - 0.5) * slant, ya + (top ? l : -l), (r() - 0.5) * 0.03, w * (0.6 + r() * 0.7), c, a); } };
export const dash = (g, pts, w, c, d = [0.012, 0.009]) => { g.setLineDash(d); g.lineCap = 'butt'; line(g, pts, w, c); g.setLineDash([]); g.lineCap = 'round'; };
export const button = (g, x, y, r, c) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r * 1.3, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = rgba('#fff', 0.55); g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, 7); g.fill(); };
export const stripesV = (g, W, H, n, w, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect((i + 0.5) / n * W - w / 2, 0, w, H); };
export const stripesH = (g, W, H, n, w, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect(0, (i + 0.5) / n * H - w / 2, W, w); };
export const checks = (g, W, H, s, c, a = 0.5) => { g.fillStyle = rgba(c, a); for (let x = 0; x < W; x += s * 2) g.fillRect(x, 0, s, H); for (let y = 0; y < H; y += s * 2) g.fillRect(0, y, W, s); };
export const zig = (g, W, y, amp, n, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n * 2; i++) g.lineTo(i / (n * 2) * W, y + (i % 2 ? amp : -amp)); g.stroke(); };
export const diamonds = (g, W, y, h, n, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * W, k = W / n * 0.36; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + k, y); g.lineTo(x, y + h); g.lineTo(x - k, y); g.fill(); } };
export const dots = (g, W, H, s, r, c) => { g.fillStyle = c; let k = 0; for (let y = s / 2; y < H; y += s, k++) for (let x = (k % 2) * s / 2; x < W; x += s) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
export const flower = (g, x, y, r, c, m = '#f0c35a') => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, 7); g.fill(); } g.fillStyle = m; g.beginPath(); g.arc(x, y, r * 0.36, 0, 7); g.fill(); };
export const pocket = (g, x, y, w, h, c, stitch) => { g.fillStyle = rgba(c, 1); g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 0.005; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2 * 0.94, y + h * 0.75); g.quadraticCurveTo(x + w * 0.4, y + h, x, y + h); g.quadraticCurveTo(x - w * 0.4, y + h, x - w / 2 * 0.94, y + h * 0.75); g.closePath(); g.fill(); g.stroke(); dash(g, [x - w / 2 + 0.008, y + 0.014, x + w / 2 - 0.008, y + 0.014], 0.004, stitch || rgba('#fff', 0.6)); };
export const patch = (g, x, y, r, c) => { g.save(); g.translate(x, y); g.rotate(0.2); g.fillStyle = c; g.strokeStyle = rgba(INK, 0.75); g.lineWidth = 0.004; g.beginPath(); g.ellipse(0, 0, r, r * 1.15, 0, 0, 7); g.fill(); g.stroke(); g.setLineDash([0.008, 0.008]); g.strokeStyle = rgba('#fff2d8', 0.8); g.beginPath(); g.ellipse(0, 0, r * 0.78, r * 0.9, 0, 0, 7); g.stroke(); g.restore(); };
