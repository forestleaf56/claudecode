// Drawn ornament: wallpaper, textile and ceramic designs. All draw into a tile of S px and wrap.
import { css, shade, stroke, leaf, wrap, rng, hex, mix } from './paint.js';
const T = 6.28318;
export const mir = (g, fn) => { fn(g); g.save(); g.scale(-1, 1); fn(g); g.restore(); };
const blob = (g, x, y, a, b, rot, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, T); g.fill(); };
/** Teardrop petal pointing up from the origin. */
export function petal(g, l, w, f) { g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w, -l * 0.35, -w * 0.75, -l * 0.95, 0, -l); g.bezierCurveTo(w * 0.75, -l * 0.95, w, -l * 0.35, 0, 0); g.fill(); }
const rot = (g, a, fn) => { g.save(); g.rotate(a); fn(g); g.restore(); };
const to = (g, x, y, a, s, fn) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); fn(g); g.restore(); };
/** Acanthus-like leaf: lobed, curling. unit length 1 */
function acanthus(g, f, hi) {
  g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-0.3, -0.1, -0.38, -0.3, -0.26, -0.38); g.bezierCurveTo(-0.42, -0.42, -0.4, -0.66, -0.2, -0.66); g.bezierCurveTo(-0.28, -0.84, -0.06, -1.02, 0.2, -0.98); g.bezierCurveTo(0.08, -0.86, 0.14, -0.72, 0.2, -0.62); g.bezierCurveTo(0.3, -0.42, 0.2, -0.2, 0, 0); g.fill();
  if (hi) stroke(g, [[0, -0.05, 0.03], [-0.03, -0.35, 0.06], [-0.02, -0.65, 0.05], [0.08, -0.9, 0.01]], hi);
}
/** Thistle flower head, ~1 unit tall, base at origin. */
export function thistle(g, cs, green, dgreen, light) {
  for (let i = -4; i <= 4; i++) rot(g, i * 0.17, (q) => { q.translate(0, -0.34); petal(q, 0.62 - Math.abs(i) * 0.035, 0.05, cs[(i + 4) % cs.length]); });
  g.fillStyle = green; g.beginPath(); g.moveTo(-0.07, 0); g.bezierCurveTo(-0.32, -0.08, -0.3, -0.4, -0.14, -0.48); g.lineTo(0.14, -0.48); g.bezierCurveTo(0.3, -0.4, 0.32, -0.08, 0.07, 0); g.fill();
  g.strokeStyle = dgreen; g.lineWidth = 0.022; for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) { const x = i * 0.1 + (j % 2) * 0.05, y = -0.1 - j * 0.12; g.beginPath(); g.moveTo(x - 0.045, y - 0.06); g.lineTo(x, y); g.lineTo(x + 0.045, y - 0.06); g.stroke(); }
  if (light) stroke(g, [[-0.2, -0.18, 0.02], [-0.19, -0.3, 0.05], [-0.13, -0.42, 0.02]], light);
}
function thistleLeaf(g, f, v) { g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); for (let i = 1; i <= 5; i++) { const y = -i * 0.18, w = 0.26 * Math.sin((i / 6) * 3.14); g.lineTo(-w * 1.25, y + 0.02); g.lineTo(-w * 0.5, y - 0.06); } g.lineTo(0, -1.12); for (let i = 5; i >= 1; i--) { const y = -i * 0.18, w = 0.26 * Math.sin((i / 6) * 3.14); g.lineTo(w * 0.5, y - 0.06); g.lineTo(w * 1.25, y + 0.02); } g.closePath(); g.fill(); if (v) stroke(g, [[0, 0, 0.05], [0, -0.55, 0.035], [0, -1, 0.01]], v); }
export function daisy(g, n, l, w, f, f2, c) { for (let i = 0; i < n; i++) rot(g, (i / n) * T, (q) => petal(q, l, w, i % 2 ? f : f2)); blob(g, 0, 0, l * 0.28, l * 0.28, 0, c); }
export function tulip(g, a, b, c) { petal(g, 1, 0.42, b); rot(g, -0.28, (q) => petal(q, 0.95, 0.34, a)); rot(g, 0.28, (q) => petal(q, 0.95, 0.34, a)); petal(g, 0.72, 0.24, c); }
const half = (g, S, n, m, fn) => { const w = S / n, h = S / m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) wrap(g, S, (i + (j & 1 ? 0.5 : 0) + 0.25) * w, (j + 0.5) * h, Math.max(w, h), () => fn(i, j, w, h)); };

export const WALLPAPERS = {
  damask(g, S, c) { // c = [bg, motif, light, dark]
    const [, m, l, d] = c, scroll = (r0, turns, w, col, dir = 1) => { const p = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = dir * turns * T * t, q = r0 * (1 - t * 0.86); p.push([Math.sin(a) * q, r0 - r0 * 0 - Math.cos(a) * q - r0, w * (0.35 + Math.sin(t * 3.1) * 0.8)]); } stroke(g, p, col); const e = p[20]; blob(g, e[0], e[1], w * 0.95, w * 0.95, 0, col); };
    half(g, S, 3, 4, (i, j, w) => { const u = w * 0.5; g.scale(u, u);
      mir(g, () => { // ogee ribbon: two lines, ties and growing leaves
        const O = (t, k) => [k * (0.5 - 0.5 * Math.cos(t * 3.1416)), -1.5 + 1.5 * t]; for (const [k, wd, col] of [[1, 0.055, m], [0.88, 0.022, l]]) { const p = []; for (let q = 0; q <= 16; q++) { const e = O(q / 16, 1); p.push([e[0] * k, e[1] * (k === 1 ? 1 : 0.95) , wd * (0.7 + 0.5 * Math.sin(q / 16 * 3.14))]); } stroke(g, p, col); stroke(g, p.map(([x, y, z]) => [x, -y, z]), col); }
        for (const s of [1, -1]) { g.save(); g.scale(1, s); to(g, 0.5, -0.78, 0.15, 0.36, () => acanthus(g, m, d)); to(g, 0.78, -0.48, -1.0, 0.27, () => acanthus(g, l, d)); to(g, 0.26, -1.12, 1.3, 0.2, () => petal(g, 1, 0.26, l)); blob(g, 0.52, -0.77, 0.035, 0.035, 0, l); g.restore(); } });
      // palmette
      g.translate(0, 0.12); mir(g, () => { to(g, 0.04, 0.42, 1.25, 0.6, () => acanthus(g, m, d)); to(g, 0.03, 0.36, 0.72, 0.62, () => acanthus(g, m, l)); g.save(); g.translate(0.2, 0.62); g.scale(1, -1); scroll(0.15, 1.15, 0.06, l); g.restore(); to(g, 0.02, 0.62, 2.4, 0.42, () => acanthus(g, m, d)); });
      for (const [n, L, W, col] of [[3, 0.72, 0.13, m], [3, 0.56, 0.085, l], [3, 0.36, 0.045, d]]) for (let k = -n; k <= n; k++) to(g, 0, 0.3, k * 0.36, 1, () => petal(g, L * (1 - Math.abs(k) * 0.12), W, col));
      blob(g, 0, 0.3, 0.12, 0.09, 0, l); blob(g, 0, 0.3, 0.06, 0.045, 0, d); petal(g, -0.0001, 0.01, m); stroke(g, [[0, 0.38, 0.05], [0, 0.66, 0.075], [0, 0.98, 0.02]], m); for (const [y, q, col] of [[-0.55, 0.045, l], [-0.7, 0.034, m], [-0.82, 0.024, m], [1.06, 0.04, l]]) blob(g, 0, y, q, q, 0, col);
    });
  },
  thistle(g, S, c) { // [bg, stem, leaf, leafLight, flower, flowerLight]
    const [, st, lf, ll, f1, f2] = c, n = 2, w = S / n; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) wrap(g, S, (k + 0.5) * w + (j ? w * 0.0 : 0), (j + (k & 1) * 0.5 + 0.5) * w, w, () => {
      const s = j & 1 ? -1 : 1; g.scale(s, 1); const q = w; const a = 0.24;
      const P = (t) => [Math.sin(t * Math.PI) * a * q, (0.5 - t) * q]; const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([...P(t), q * 0.022]); } stroke(g, pts, st);
      const at = (t, ang, sc, fn) => { const p = P(t); to(g, p[0], p[1], ang, q * sc, fn); };
      at(0.12, 1.9, 0.26, () => thistleLeaf(g, lf, st)); at(0.24, -0.9, 0.3, () => thistleLeaf(g, ll, st)); at(0.86, 1.5, 0.27, () => thistleLeaf(g, lf, st)); at(0.74, -1.1, 0.25, () => thistleLeaf(g, ll, st));
      const e = P(0.52); stroke(g, [[e[0], e[1], q * 0.018], [e[0] - q * 0.2, e[1] - q * 0.02, q * 0.016], [-q * 0.13, -q * 0.12, q * 0.015]], st); to(g, -q * 0.13, -q * 0.11, -0.12, q * 0.31, () => thistle(g, [f1, f2, f1], lf, st, ll));
      at(0.6, 1.2, 0.2, () => thistleLeaf(g, lf, st)); const b = P(0.3); stroke(g, [[b[0], b[1], q * 0.014], [b[0] + q * 0.1, b[1] - q * 0.03, q * 0.012], [q * 0.32, q * 0.06, q * 0.01]], st); to(g, q * 0.32, q * 0.07, 0.35, q * 0.17, () => thistle(g, [f2, f1, f2], ll, st)); 
      blob(g, -q * 0.33, q * 0.2, q * 0.014, q * 0.014, 0, f2); blob(g, -q * 0.29, q * 0.26, q * 0.01, q * 0.01, 0, f1); blob(g, -q * 0.36, -q * 0.3, q * 0.012, q * 0.012, 0, f2);
    });
  },
  sprigStripe(g, S, c) { // [bg, stripe, line, leaf, flower, flowerLight]
    const [, sp, ln, lf, f1, f2] = c, n = 5, w = S / n; for (let i = 0; i < n; i++) { g.fillStyle = sp; g.fillRect(i * w, 0, w * 0.5, S); g.fillStyle = ln; g.fillRect(i * w + w * 0.04, 0, w * 0.035, S); g.fillRect(i * w + w * 0.425, 0, w * 0.035, S); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) wrap(g, S, (i + 0.75) * w, (j + (i & 1) * 0.5 + 0.2) * w, w, () => { g.scale(w, w); stroke(g, [[-0.03, 0.36, 0.01], [0.03, 0.1, 0.03], [0, -0.1, 0.02]], lf); mir(g, () => { to(g, 0.02, 0.2, 1.0, 0.2, () => petal(g, 1, 0.3, lf)); to(g, 0.02, 0.06, 0.8, 0.15, () => petal(g, 1, 0.3, lf)); }); to(g, 0, -0.12, 0, 0.17, () => daisy(g, 7, 1, 0.42, f1, f2, ln)); });
    for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) wrap(g, S, (i + 0.25) * w, (j + 0.5) * w * 0.5, w, () => { g.scale(w, w); rot(g, 0.785, () => { g.fillStyle = ln; g.fillRect(-0.025, -0.025, 0.05, 0.05); }); });
  },
  lemons(g, S, c) { // [bg, twig, leaf, leafLight, fruit, fruitLight, blossom]
    const [, tw, lf, ll, f1, f2, bl] = c; half(g, S, 3, 3, (i, j, w) => { const q = w * 0.98; g.scale(q * ((i + j) & 1 ? -1 : 1), q); rot(g, ((i * 7 + j * 3) % 5) * 0.16 - 0.32, () => {
      stroke(g, [[-0.42, -0.2, 0.012], [-0.1, -0.26, 0.026], [0.2, -0.2, 0.02], [0.42, -0.3, 0.008]], tw);
      for (const [x, y, a, s, k] of [[-0.3, -0.22, -0.7, 0.24, 0], [-0.22, -0.24, 2.6, 0.26, 1], [-0.02, -0.25, 0.5, 0.27, 1], [0.16, -0.2, 2.2, 0.25, 0], [0.24, -0.22, 0.6, 0.24, 1], [0.4, -0.29, 1.4, 0.2, 0], [-0.4, -0.2, -1.9, 0.2, 1]]) to(g, x, y, a - 1.57, s, () => leaf(g, 1, 0.26, k ? ll : lf, tw, k ? null : ll));
      const lem = (x, y, s, a) => to(g, x, y, a, s, () => { g.fillStyle = f1; g.beginPath(); g.moveTo(0, -0.6); g.bezierCurveTo(0.5, -0.5, 0.5, 0.35, 0.1, 0.5); g.quadraticCurveTo(0, 0.64, -0.1, 0.5); g.bezierCurveTo(-0.5, 0.35, -0.5, -0.5, 0, -0.6); g.fill(); blob(g, -0.12, -0.12, 0.17, 0.3, 0.25, f2); }); lem(-0.08, 0.02, 0.42, 0.15); lem(0.16, 0.0, 0.34, -0.2);
      to(g, 0.36, 0.1, 0.3, 0.09, () => daisy(g, 5, 1, 0.5, bl, bl, f1)); to(g, -0.34, 0.12, 0.3, 0.075, () => daisy(g, 5, 1, 0.5, bl, bl, f1)); }); });
  },
  birds(g, S, c) { // folk birds & hearts [bg, main, accent, light]
    const [, m, a, l] = c; half(g, S, 2, 3, (i, j, w) => { const q = w * 0.94; g.scale(q, q); mir(g, () => {
      to(g, 0.2, 0.0, 0, 0.95, () => { g.fillStyle = m; g.beginPath(); g.moveTo(-0.13, -0.03); g.bezierCurveTo(-0.11, -0.13, 0.02, -0.12, 0.04, -0.03); g.bezierCurveTo(0.1, 0.0, 0.2, -0.05, 0.27, -0.13); g.bezierCurveTo(0.27, 0.02, 0.2, 0.13, 0.05, 0.13); g.bezierCurveTo(-0.07, 0.13, -0.11, 0.06, -0.1, 0.01); g.lineTo(-0.16, -0.005); g.closePath(); g.fill(); g.fillStyle = a; g.beginPath(); g.moveTo(0.0, 0.05); g.bezierCurveTo(0.03, -0.03, 0.1, 0.01, 0.2, -0.03); g.bezierCurveTo(0.16, 0.08, 0.06, 0.11, 0.0, 0.05); g.fill(); blob(g, -0.055, -0.045, 0.014, 0.014, 0, l); for (let k = 0; k < 3; k++) stroke(g, [[0.03 + k * 0.03, 0.055, 0.004], [0.075 + k * 0.03, 0.03, 0.012], [0.12 + k * 0.02, 0.005, 0.003]], l); });
      stroke(g, [[0, 0.26, 0.02], [0.12, 0.2, 0.016], [0.3, 0.22, 0.014], [0.4, 0.14, 0.006]], a); for (const [x, y, r] of [[0.12, 0.2, 0.5], [0.2, 0.21, 2.4], [0.28, 0.215, 0.6], [0.35, 0.19, 2.2]]) to(g, x, y, r, 0.09, () => petal(g, 1, 0.36, r > 1 ? m : a)); });
      to(g, 0, 0.27, 0, 0.3, () => tulip(g, m, a, l)); to(g, 0, -0.17, 0, 0.1, () => { g.fillStyle = m; g.beginPath(); g.moveTo(0, 0.6); g.bezierCurveTo(-1.1, -0.2, -0.5, -0.9, 0, -0.3); g.bezierCurveTo(0.5, -0.9, 1.1, -0.2, 0, 0.6); g.fill(); }); for (let k = 0; k < 8; k++) rot(g, k * 0.785, () => { }); });
    half(g, S, 2, 3, (i, j, w, h) => { g.scale(w, w); mir(g, () => { stroke(g, [[0.17, 0.4, 0.008], [0.3, 0.33, 0.014], [0.42, 0.4, 0.012], [0.5, 0.36, 0.006]], m); for (const [x, y, e] of [[0.24, 0.355, -0.3], [0.31, 0.335, 0.5], [0.37, 0.37, 2.4], [0.44, 0.395, 0.4]]) to(g, x, y, e, 0.06, () => petal(g, 1, 0.36, e > 1 ? a : m)); }); to(g, 0.5, 0, 0, 0.075, () => daisy(g, 8, 1, 0.3, m, a, l)); for (const [x, y] of [[0.42, -0.2], [0.5, -0.27], [0.58, -0.2], [0.1, -0.27], [-0.1, -0.27]]) blob(g, x, y, 0.012, 0.012, 0, a); });
  },
  trellis(g, S, c) { // [bg, lattice, latLight, leaf, leafLight, flower, flowerLight]
    const [, m, l, lf, ll, f1, f2] = c, n = 4, w = S / n; for (const [col, off, th] of [[m, w * 0.012, 0.075], [l, 0, 0.05]]) { g.strokeStyle = col; g.lineWidth = w * th; for (let i = -n; i <= 2 * n; i++) { g.beginPath(); g.moveTo(i * w + off, -2 + off); g.lineTo(i * w + S + off, S + off); g.stroke(); g.beginPath(); g.moveTo(i * w + off, S + off); g.lineTo(i * w + S + off, off); g.stroke(); } }
    const r = rng('tr'); for (let i = 0; i < n * 2; i++) for (let j = 0; j < n * 2; j++) { if ((i + j) & 1) continue; wrap(g, S, i * w / 2, j * w / 2, w, () => { for (let k = 0; k < 6; k++) to(g, 0, 0, k * 1.05 + r() * 0, w * 0.21, () => leaf(g, 1, 0.24, k & 1 ? lf : ll, null)); to(g, 0, 0, i, w * 0.12, () => { daisy(g, 6, 1, 0.5, f1, f2, l); }); }); }
  },
  moths(g, S, c) { // night: moons, moths and stars [bg, gold, pale, wing, leaf]
    const [, au, pl, wi, lf] = c; half(g, S, 3, 4, (i, j, w) => { const q = w * 0.9; g.scale(q, q); if ((i + j) % 2) { g.fillStyle = au; g.beginPath(); g.arc(0, 0, 0.17, 0.6, 5.2); g.arc(0.075, -0.03, 0.13, 4.95, 0.75, true); g.fill(); mir(g, () => { stroke(g, [[0, 0.3, 0.01], [0.16, 0.24, 0.018], [0.28, 0.08, 0.006]], lf); for (let k = 0; k < 4; k++) to(g, 0.09 + k * 0.055, 0.275 - k * k * 0.017, 0.2 + k * 0.05, 0.11, () => petal(g, 1, 0.34, lf)); }); }
      else { mir(g, () => { to(g, 0.015, 0, 0.95, 0.34, () => petal(g, 1, 0.5, wi)); to(g, 0.015, 0.03, 2.2, 0.22, () => petal(g, 1, 0.5, au)); to(g, 0.03, 0, 1.0, 0.2, () => petal(g, 1, 0.4, pl)); blob(g, 0.2, -0.11, 0.035, 0.035, 0, au); stroke(g, [[0.01, -0.08, 0.008], [0.04, -0.17, 0.012], [0.09, -0.21, 0.004]], au); }); blob(g, 0, 0.02, 0.03, 0.12, 0, pl); } });
    const r = rng('st'); for (let k = 0; k < 46; k++) { const s = S * (0.005 + r() * 0.009); wrap(g, S, r() * S, r() * S, s * 4, () => { g.scale(s, s); for (let a = 0; a < 4; a++) rot(g, a * 1.571, () => petal(g, 1.7, 0.3, k % 3 ? pl : au)); }); }
  },
  mushrooms(g, S, c) { // woodland [bg, cap, cap2, stalk, fern, fernLight, dot]
    const [, c1, c2, st, f1, f2, dt] = c; const fern = (h, a, col) => rot(g, a, () => { stroke(g, [[0, 0, 0.012], [0.01, -h * 0.5, 0.012], [0.04, -h, 0.004]], col); for (let k = 1; k < 9; k++) for (const s of [-1, 1]) to(g, 0.005 + k * 0.004, -h * k / 9, s * 1.05, h * 0.36 * Math.sin((k + 1.5) / 11 * 3), () => petal(g, 1, 0.2, col)); });
    const r = rng('ms'); for (let k = 0; k < 70; k++) { const x = r() * S, y = r() * S, z = S * (0.012 + r() * 0.012); wrap(g, S, x, y, z * 3, () => { g.rotate(r() * 0.8 - 0.4); if (k % 2) { for (const e of [-0.6, 0, 0.6]) rot(g, e, () => petal(g, z * 1.7, z * 0.4, f2)); } else blob(g, 0, 0, z * 0.32, z * 0.32, 0, k % 4 ? c1 : dt); }); }
    half(g, S, 3, 4, (i, j, w) => { const q = w * 0.88, o = (i + j * 2) % 3; g.scale(q * (o & 1 ? -1 : 1), q); fern(0.5, -0.55, f1); fern(0.52, 0.5, f2); fern(0.38, 1.0, f1); const mu = (x, y, s, col, a) => to(g, x, y, a, s, () => { stroke(g, [[0, 0.02, 0.17], [0.02, -0.3, 0.12], [0, -0.62, 0.13]], st); g.fillStyle = col; g.beginPath(); g.moveTo(-0.42, -0.52); g.bezierCurveTo(-0.36, -1.02, 0.36, -1.02, 0.42, -0.52); g.quadraticCurveTo(0, -0.38, -0.42, -0.52); g.fill(); blob(g, -0.14, -0.72, 0.07, 0.05, 0, dt); blob(g, 0.1, -0.8, 0.055, 0.04, 0, dt); blob(g, 0.22, -0.62, 0.05, 0.035, 0, dt); blob(g, -0.28, -0.58, 0.035, 0.03, 0, dt); }); mu(0.02, 0.18, 0.5, o ? c1 : c2, 0.05); mu(-0.17, 0.2, 0.29, o ? c2 : c1, -0.2); mu(0.2, 0.2, 0.22, c1, 0.25); stroke(g, [[-0.32, 0.19, 0.006], [0, 0.215, 0.03], [0.32, 0.19, 0.006]], f1); });
  },
  tulips(g, S, c) { // tall art-nouveau tulips [bg, leaf, leafLight, flower, flowerLight, line]
    const [, lf, ll, f1, f2, ln] = c; half(g, S, 4, 2, (i, j, w, h) => { const q = w; g.scale(q, q); mir(g, () => { stroke(g, [[0.0, 0.98, 0.03], [0.22, 0.6, 0.1], [0.3, 0.1, 0.11], [0.12, -0.3, 0.02]], lf); stroke(g, [[0, 1.0, 0.02], [0.1, 0.65, 0.09], [0.14, 0.35, 0.02]], ll); stroke(g, [[0.44, 0.9, 0.02], [0.47, 0.2, 0.035], [0.36, -0.4, 0.03], [0.1, -0.86, 0.02], [0, -0.95, 0.01]], ln); }); stroke(g, [[0, 1, 0.03], [0, 0.3, 0.035], [0, -0.3, 0.03]], lf); to(g, 0, -0.26, 0, 0.5, () => tulip(g, f1, f2, f2)); blob(g, 0, -0.98, 0.05, 0.05, 0, f1); });
  },
  leaves(g, S, c) { // big painterly foliage [bg, l1, l2, l3, vein, berry]
    const [, a, b, d, v, be] = c, r = rng('lv'); const cols = [a, b, d]; for (let k = 0; k < 170; k++) { const under = k < 90, L = S * (0.13 + r() * 0.09), an = r() * T, col = under ? css(mix(hex(c[0]), hex(a), 0.14 + r() * 0.2)) : cols[k % 3], x = r() * S, y = r() * S; wrap(g, S, x, y, L * 1.2, () => { g.rotate(an); leaf(g, L, L * 0.23, col, under ? null : v, under ? null : css(shade(col, 0.1))); if (!under) for (let q = 1; q < 6; q++) for (const s of [-1, 1]) stroke(g, [[L * q * 0.15, 0, L * 0.012], [L * (q * 0.15 + 0.1), s * L * 0.12 * Math.sin(q / 6 * 3.1), 0.5]], v); }); }
    for (let k = 0; k < 14; k++) { const x = r() * S, y = r() * S; wrap(g, S, x, y, S * 0.05, () => { for (let q = 0; q < 4; q++) { const X = Math.cos(q * 1.9) * S * 0.014, Y = Math.sin(q * 1.9) * S * 0.014; blob(g, X, Y, S * 0.012, S * 0.012, 0, be); blob(g, X - S * 0.003, Y - S * 0.004, S * 0.004, S * 0.004, 0, css(shade(be, 0.5))); } }); }
  },
};

/** Ceramic motifs, drawn in a unit square centred at the origin (-.5..+.5). c=[bg, main, accent, light] */
export const TILES = {
  star(g, c) { for (let i = 0; i < 4; i++) rot(g, i * T / 4, () => { rot(g, T / 8, () => petal(g, 0.62, 0.17, c[1])); petal(g, 0.42, 0.13, c[2]); }); daisy(g, 8, 0.19, 0.055, c[3], c[3], c[1]); for (let i = 0; i < 4; i++) rot(g, i * T / 4, () => blob(g, 0, -0.47, 0.055, 0.035, 0, c[1])); },
  quatre(g, c) { g.strokeStyle = c[1]; g.lineWidth = 0.06; for (let i = 0; i < 4; i++) rot(g, i * T / 4 + T / 8, () => { g.beginPath(); g.arc(0, -0.707, 0.36, 0, T); g.stroke(); blob(g, 0, -0.66, 0.2, 0.2, 0, c[1]); blob(g, 0, -0.6, 0.075, 0.075, 0, c[3]); }); for (let i = 0; i < 4; i++) rot(g, i * T / 4, () => { petal(g, 0.4, 0.12, c[2]); }); blob(g, 0, 0, 0.1, 0.1, 0, c[1]); blob(g, 0, 0, 0.045, 0.045, 0, c[3]); },
  bloom(g, c) { for (let i = 0; i < 8; i++) rot(g, i * T / 8, () => petal(g, 0.4, 0.13, i & 1 ? c[1] : c[2])); blob(g, 0, 0, 0.12, 0.12, 0, c[3]); blob(g, 0, 0, 0.06, 0.06, 0, c[1]); for (let i = 0; i < 4; i++) rot(g, i * T / 4 + T / 8, () => { g.translate(0, -0.66); rot(g, 3.14, () => { petal(g, 0.2, 0.09, c[1]); }); }); },
  windmill(g, c) { for (let i = 0; i < 4; i++) rot(g, i * T / 4, () => { g.fillStyle = c[1]; g.beginPath(); g.moveTo(0, 0); g.lineTo(-0.5, -0.5); g.quadraticCurveTo(-0.12, -0.42, 0, 0); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.12, -0.38, 0, -0.5); g.quadraticCurveTo(-0.08, -0.3, 0, 0); g.fill(); }); blob(g, 0, 0, 0.09, 0.09, 0, c[3]); },
  sprig(g, c) { for (let i = 0; i < 4; i++) rot(g, i * T / 4 + T / 8, () => { stroke(g, [[0, 0, 0.03], [0.02, -0.3, 0.03], [0, -0.56, 0.02]], c[1]); mir(g, () => { to(g, 0, -0.2, 0.8, 0.17, () => petal(g, 1, 0.36, c[1])); to(g, 0, -0.34, 0.8, 0.14, () => petal(g, 1, 0.36, c[2])); }); }); daisy(g, 6, 0.13, 0.06, c[2], c[2], c[3]); },
};

/** Folk textile bands, repeated down the tile. c = [bg, a, b, light, dark] */
export function folkBands(g, S, c, x0 = 0, w = S, plan = null) {
  const [, a, b, l, d] = c, U = S / 16; const P = plan || [['line', a, 0.25], ['zig', l, 1.4], ['line', b, 0.3], ['bloom', a, 3.6], ['line', b, 0.3], ['zig', l, 1.4], ['line', a, 0.25], ['gap', 0, 0.5], ['dia', d, 2.4], ['gap', 0, 0.5]];
  const tot = P.reduce((s, q) => s + q[2], 0), k = S / tot; let y = 0; g.save(); g.beginPath(); g.rect(x0, 0, w, S); g.clip();
  for (const [t, col, hh] of P) { const h = hh * k, cy = y + h / 2; g.fillStyle = col || '#000';
    if (t === 'line') g.fillRect(x0, y, w, h);
    if (t === 'zig') { const n = Math.round(w / (U * 0.8)), s = w / n; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(x0 + i * s, y + h * 0.85); g.lineTo(x0 + (i + 0.5) * s, y + h * 0.12); g.lineTo(x0 + (i + 1) * s, y + h * 0.85); g.closePath(); g.fill(); } }
    if (t === 'dia') { const n = Math.round(w / (h * 1.15)), s = w / n; for (let i = 0; i < n; i++) { const cx = x0 + (i + 0.5) * s; for (const [q, f] of [[0.5, col], [0.34, l], [0.2, a]]) { g.fillStyle = f; g.beginPath(); g.moveTo(cx - s * q, cy); g.lineTo(cx, cy - h * q); g.lineTo(cx + s * q, cy); g.lineTo(cx, cy + h * q); g.fill(); } } }
    if (t === 'bloom') { const n = Math.max(1, Math.round(w / (h * 1.05))), s = w / n; for (let i = 0; i < n; i++) { g.save(); g.translate(x0 + (i + 0.5) * s, cy); g.scale(h, h); if (i & 1) { mir(g, () => { to(g, 0, 0.42, 0.75, 0.52, () => petal(g, 1, 0.26, b)); to(g, 0, 0.42, 1.35, 0.42, () => petal(g, 1, 0.26, l)); }); stroke(g, [[0, 0.44, 0.05], [0, 0.05, 0.05]], b); to(g, 0, 0.14, 0, 0.58, () => tulip(g, col, l, d)); } else { daisy(g, 8, 0.4, 0.13, l, col, b); blob(g, 0, 0, 0.05, 0.05, 0, d); } g.restore(); } }
    if (t === 'dots') { const n = Math.round(w / (h * 1.2)), s = w / n; for (let i = 0; i < n; i++) blob(g, x0 + (i + 0.5) * s, cy, h * 0.3, h * 0.3, 0, col); }
    y += h; }
  g.restore();
}
export { blob, rot, to, acanthus };
