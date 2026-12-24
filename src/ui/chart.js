// The Reach as an inked chart, drawn from the same height and mask data the ground uses.
import { GRID, SIZE, HALF } from '../world/heightfield.js';
export function drawChart(ground, px = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), img = x.createImageData(px, px), d = img.data, { height: H, mask: M } = ground, n = Math.min(GRID, Math.sqrt(H.length) | 0);
  const hash = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (u, v) => { const i = Math.floor(u), j = Math.floor(v); let f = u - i, g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };
  const h = new Float32Array(px * px), k = (n - 1) / (px - 1); for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) h[j * px + i] = H[Math.round(j * k) * n + Math.round(i * k)];
  // Smooth once so contour lines read as drawn strokes.
  for (let p = 0; p < 2; p++) { const s = h.slice(); for (let j = 1; j < px - 1; j++) for (let i = 1; i < px - 1; i++) { const o = j * px + i; h[o] = (s[o] * 4 + s[o - 1] + s[o + 1] + s[o - px] + s[o + px]) / 8; } }
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
    const o = j * px + i, q = (Math.round(j * k) * n + Math.round(i * k)) * 4, a = h[o], b = h[o + (i < px - 1 ? 1 : 0)], e = h[o + (j < px - 1 ? px : 0)], sx = (b - a) * px / SIZE, sz = (e - a) * px / SIZE, slope = Math.hypot(sx, sz);
    const paper = 0.9 + noise(i / 90, j / 90) * 0.09 + noise(i / 7, j / 7) * 0.035 + hash(i, j) * 0.022; let r = 219 * paper, g = 201 * paper, l = 164 * paper, ink = 0;
    const water = a < 0.42 ? 1 : M[q + 1] / 255, wet = M[q + 3] / 255;
    if (water > 0.45) { const w = 0.75 + noise(i / 26, j / 9) * 0.3; r = r * 0.62 * w + 26; g = g * 0.72 * w + 28; l = l * 0.86 * w + 26; if (Math.sin(j * 0.9 + noise(i / 14, j / 14) * 7) > 0.93) ink = 0.18; }
    else {
      const minor = Math.floor(a / 8) !== Math.floor(b / 8) || Math.floor(a / 8) !== Math.floor(e / 8), major = Math.floor(a / 40) !== Math.floor(b / 40) || Math.floor(a / 40) !== Math.floor(e / 40);
      if (major) ink = 0.62; else if (minor) ink = 0.24 + noise(i / 20, j / 20) * 0.12;
      // Hatching runs down the fall line on the side away from a north-west light.
      const shade = Math.max(0, (sx + sz) * 0.7), run = sx * j - sz * i; if (slope > 0.25 && Math.sin((sx * i * -0.2 + (i - j) * 0.55) + noise(i / 9, j / 9) * 2.4 + run * 0) > 1.35 - shade * 1.5) ink = Math.max(ink, Math.min(0.55, shade * 0.6));
      if (wet > 0.45 && a < 8 && hash(i >> 1, j >> 2) > 0.985) ink = 0.45; // fen marks
      const high = Math.min(1, Math.max(0, (a - 60) / 180)); r += high * 14; g += high * 15; l += high * 24;
    }
    const bank = Math.abs(M[q + 1] - 115) < 38 && M[q + 1] > 0; if (bank) ink = 0.8; const road = M[q] / 255; if (road > 0.5 && water < 0.4) { r = r * 0.62 + 52; g = g * 0.5 + 34; l = l * 0.42 + 20; ink = 0; }
    r = r * (1 - ink) + 46 * ink; g = g * (1 - ink) + 35 * ink; l = l * (1 - ink) + 25 * ink; const ex = Math.min(i, j, px - i, px - j) / px, v = 0.72 + 0.28 * Math.min(1, ex * 14 + noise(i / 40, j / 40) * 0.25); d[o * 4] = r * v; d[o * 4 + 1] = g * v; d[o * 4 + 2] = l * v * 0.98; d[o * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0); const s = px / 1024; x.strokeStyle = '#2e2319b0'; x.lineWidth = 1.4 * s; x.strokeRect(22 * s, 22 * s, px - 44 * s, px - 44 * s); x.lineWidth = 0.7 * s; x.strokeRect(28 * s, 28 * s, px - 56 * s, px - 56 * s);
  // North mark: a bell with a needle for a clapper.
  x.save(); x.translate(px - 92 * s, 100 * s); x.scale(s, s); x.fillStyle = '#2e2319'; x.strokeStyle = '#2e2319'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-19, 22); x.quadraticCurveTo(-13, 12, -12, -4); x.quadraticCurveTo(-10, -18, 0, -18); x.quadraticCurveTo(10, -18, 12, -4); x.quadraticCurveTo(13, 12, 19, 22); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(0, -48); x.lineTo(4, 26); x.lineTo(0, 34); x.lineTo(-4, 26); x.fill(); x.font = '20px Grenze'; x.textAlign = 'center'; x.fillText('N', 0, -54); x.restore();
  const w = x.createRadialGradient(170 * s, px - 62 * s, 20 * s, 170 * s, px - 62 * s, 190 * s); w.addColorStop(0, '#d8c69fee'); w.addColorStop(0.6, '#d8c69fbb'); w.addColorStop(1, '#d8c69f00'); x.fillStyle = w; x.fillRect(30 * s, px - 130 * s, 380 * s, 100 * s);
  x.fillStyle = '#2e2319'; x.font = `${34 * s}px Grenze`; x.fillText('The Sallow Reach', 46 * s, px - 66 * s); x.font = `italic ${16 * s}px Alegreya`; x.fillText('from the river stones to the crag, as walked', 48 * s, px - 44 * s);
  return c;
}
export const toSheet = v => (v + HALF) / SIZE; // world metres to 0..1 on the sheet
