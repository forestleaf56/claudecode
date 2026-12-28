// Grass clump cards, painted at load so they cost no download. Four cells in a row: fescue, meadow, bent with seed heads, sedge.
// r: tone of the blade, g: 0 left edge .. 1 right edge shading, b: straw (seed heads, dead tips), a: coverage.
import * as THREE from 'three';
export const CARD_CELLS = 4;
export function grassCards(size = 256) {
  const W = size * CARD_CELLS, H = size, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); }, C = mk(), A = mk(); let q = 9241; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; };
  C.fillStyle = 'rgb(120,128,20)'; C.fillRect(0, 0, W, H); A.fillStyle = '#000'; A.fillRect(0, 0, W, H);
  const blade = (x0, x1, h, lean, w, tone, dry, grow) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([x0 + (x1 - x0) * t * t + lean * t, H - h * (t - .10 * t * t), w * (t < .2 ? .8 + t : 1.0) * (1 - t ** 2.2)]); }
    for (const [ctx, side] of [[C, -1], [C, 1], [A, 0]]) { const e = ctx === C ? grow : 0; ctx.beginPath(); if (side) { for (const p of pts) ctx.lineTo(p[0], p[1]); for (const p of [...pts].reverse()) ctx.lineTo(p[0] + side * (p[2] + e), p[1] - e * .5); } else { for (const p of pts) ctx.lineTo(p[0] - p[2], p[1]); for (const p of [...pts].reverse()) ctx.lineTo(p[0] + p[2] + .3, p[1]); }
      if (ctx === A) ctx.fillStyle = '#fff'; else { const g = ctx.createLinearGradient(0, H, 0, H - h), t = Math.round(tone * 255), s = side < 0 ? 95 : 165; g.addColorStop(0, `rgb(${t},${s},${Math.round(20 + dry * 40)})`); g.addColorStop(1, `rgb(${t},${s},${Math.round(20 + dry * 235)})`); ctx.fillStyle = g; } ctx.closePath(); ctx.fill(); } };
  const k = size / 256, kinds = [{ n: 46, w: [1.0, 1.7], h: [.45, .95], lean: 46, dry: .12 }, { n: 30, w: [1.8, 3.1], h: [.42, .96], lean: 60, dry: .2 }, { n: 32, w: [1.1, 2.0], h: [.30, .72], lean: 48, dry: .35, heads: 6 }, { n: 20, w: [2.8, 4.4], h: [.5, .97], lean: 44, dry: .06 }];
  kinds.forEach((K, c) => {
    const x = c * size; for (const g of [C, A]) { g.save(); g.beginPath(); g.rect(x + 3 * k, 2 * k, size - 6 * k, H); g.clip(); }
    for (let i = 0; i < K.n; i++) { const u = (i + r()) / K.n, x0 = x + size * (.21 + .58 * u), o = (u - .5) * 2, h = H * (K.h[0] + (K.h[1] - K.h[0]) * r()) * (1 - .22 * o * o); blade(x0, x0 + (o * .7 + (r() - .5) * 1.5) * K.lean * 1.25 * k, h, (r() - .5) * 14 * k, (K.w[0] + (K.w[1] - K.w[0]) * r()) * k, .18 + .8 * r(), r() < K.dry ? .9 : r() * .3, 3 * k); }
    for (let i = 0; i < (K.heads ?? 0); i++) { const x0 = x + size * (.3 + .4 * r()), h = H * (.76 + .2 * r()), dx = (r() - .5) * 50 * k; blade(x0, x0 + dx, h, 0, .9 * k, .7, .8, 2 * k); for (let j = 0; j < 8; j++) { const t = .76 + .23 * j / 8, px = x0 + dx * t * t, py = H - h * (t - .1 * t * t); for (const g of [C, A]) { g.fillStyle = g === A ? '#fff' : `rgb(${150 + 90 * r() | 0},130,250)`; g.beginPath(); g.ellipse(px + (j % 2 ? 1 : -1) * 2.2 * k, py, (g === A ? 1.15 : 3) * k, (g === A ? 3.2 : 5) * k, (j % 2 ? .4 : -.4), 0, 7); g.fill(); } } }
    for (const g of [C, A]) g.restore();
  });
  const c = C.getImageData(0, 0, W, H).data, a = A.getImageData(0, 0, W, H).data, d = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = (j * W + i) * 4, o = ((H - 1 - j) * W + i) * 4; d[o] = c[s]; d[o + 1] = c[s + 1]; d[o + 2] = c[s + 2]; d[o + 3] = a[s]; }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
