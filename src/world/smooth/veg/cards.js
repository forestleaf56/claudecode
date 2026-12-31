// Grass clump cards, painted at load so they cost no download. Bottom row: fescue, meadow, bent with seed heads, sedge.
// Top row, seen from above and laid on the ground between the clumps: turf with clover, leaf and needle litter, moss, broad-leaved herbs.
// r: tone of the blade, g: 0 left edge .. 1 right edge shading, b: straw (seed heads, dead tips), a: coverage.
import * as THREE from 'three';
export const CARD_CELLS = 4;
export const CUT = .42; // alpha test, and the threshold whose coverage every mipmap keeps
export function grassCards(size = 256) {
  const W = size * CARD_CELLS, H = size * 2, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); }, C = mk(), A = mk(); let q = 9241; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; };
  C.fillStyle = 'rgb(120,128,20)'; C.fillRect(0, 0, W, H); A.fillStyle = '#000'; A.fillRect(0, 0, W, H);
  // A blade along a parabola from (x0, y0) by (dx, h); w is half its width at the foot.
  const blade = (x0, y0, dx, h, lean, w, tone, dry, grow, sag = .1) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([x0 + dx * t * t + lean * t, y0 - h * (t - sag * t * t), w * (t < .2 ? .8 + t : 1.0) * (1 - t ** 2.2)]); }
    for (const [ctx, side] of [[C, -1], [C, 1], [A, 0]]) { const e = ctx === C ? grow : 0; ctx.beginPath(); if (side) { for (const p of pts) ctx.lineTo(p[0], p[1]); for (const p of [...pts].reverse()) ctx.lineTo(p[0] + side * (p[2] + e), p[1] - e * .5); } else { for (const p of pts) ctx.lineTo(p[0] - p[2], p[1]); for (const p of [...pts].reverse()) ctx.lineTo(p[0] + p[2] + .3, p[1]); }
      if (ctx === A) ctx.fillStyle = '#fff'; else { const g = ctx.createLinearGradient(x0, y0, x0 + dx + lean, y0 - h), t = Math.round(tone * 255), s = side < 0 ? 95 : 165; g.addColorStop(0, `rgb(${t},${s},${Math.round(20 + dry * 40)})`); g.addColorStop(1, `rgb(${t},${s},${Math.round(20 + dry * 235)})`); ctx.fillStyle = g; } ctx.closePath(); ctx.fill(); } };
  // A leaf seen from above, with a lit and a shaded half.
  const leaf = (x, y, a, l, w, tone, dry, grow = 1.5) => { for (const [ctx, side] of [[C, 1], [C, -1], [A, 0]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); const e = ctx === C ? grow : 0; ctx.beginPath(); ctx.moveTo(-e, 0); if (side >= 0) ctx.quadraticCurveTo(l * .45, -w * 1.6 - e, l + e, 0); if (side <= 0) { if (side < 0) ctx.lineTo(l + e, 0); ctx.quadraticCurveTo(l * .45, w * 1.6 + e, -e, 0); } ctx.closePath(); ctx.fillStyle = ctx === A ? '#fff' : `rgb(${tone * 255 | 0},${side > 0 ? 170 : 100},${20 + dry * 235 | 0})`; ctx.fill(); ctx.restore(); } };
  const k = size / 256, kinds = [{ n: 76, w: [1.0, 1.7], h: [.40, .95], lean: 58, dry: .12 }, { n: 58, w: [1.7, 3.0], h: [.36, .96], lean: 74, dry: .2 }, { n: 54, w: [1.1, 2.0], h: [.26, .70], lean: 60, dry: .35, heads: 6 }, { n: 36, w: [2.6, 4.2], h: [.42, .97], lean: 58, dry: .06 }];
  const clip = (x, y, f) => { for (const g of [C, A]) { g.save(); g.beginPath(); g.rect(x + 3 * k, y + 3 * k, size - 6 * k, size - 3 * k); g.clip(); } f(); for (const g of [C, A]) g.restore(); };
  // Clumps: several crowns of different height that share one card, with a low skirt that splays over the ground, so no card has a square foot.
  kinds.forEach((K, c) => clip(c * size, size, () => {
    const x = c * size, crowns = [[.50, 1, .17], [.29, .78, .14], [.72, .86, .14], [.17, .52, .09], [.84, .58, .09]];
    for (let i = 0; i < 72; i++) { const o = (i + r()) / 36 - 1, h = H / 2 * (.08 + .24 * r()) * (1.2 - Math.abs(o) * .75); blade(x + size * (.5 + o * .37), H, o * size * (.04 + .10 * r()), h, (r() - .5) * 16 * k, K.w[0] * 1.15 * k, .10 + .6 * r(), r() < .3 ? .8 : .1, 3 * k, .35); }
    for (let i = 0; i < K.n; i++) { const [cx, ch, cw] = crowns[i % 5], o = (r() + r()) - 1, x0 = x + size * (cx + cw * o), side = (cx - .5) * 2.2 + o, h = H / 2 * (K.h[0] + (K.h[1] - K.h[0]) * r()) * ch * (1 - .25 * o * o); blade(x0, H, (side * .8 + (r() - .5) * 1.3) * K.lean * k, h, (r() - .5) * 16 * k, (K.w[0] + (K.w[1] - K.w[0]) * r()) * k, .16 + .82 * r(), r() < K.dry ? .9 : r() * .3, 3 * k); }
    for (let i = 0; i < (K.heads ?? 0); i++) { const x0 = x + size * (.3 + .4 * r()), h = H / 2 * (.76 + .2 * r()), dx = (r() - .5) * 60 * k; blade(x0, H, dx, h, 0, .9 * k, .7, .8, 2 * k); for (let j = 0; j < 8; j++) { const t = .76 + .23 * j / 8, px = x0 + dx * t * t, py = H - h * (t - .1 * t * t); for (const g of [C, A]) { g.fillStyle = g === A ? '#fff' : `rgb(${150 + 90 * r() | 0},130,250)`; g.beginPath(); g.ellipse(px + (j % 2 ? 1 : -1) * 2.2 * k, py, (g === A ? 1.15 : 3) * k, (g === A ? 3.2 : 5) * k, (j % 2 ? .4 : -.4), 0, 7); g.fill(); } } }
  }));
  // Mats: an uneven patch, thick in the middle and thinning out to single leaves, so that no rim shows.
  const spot = (x, p = .6) => { let e = 1; do e = r() ** p; while (r() < e * 1.15 - .15); const a = r() * 6.283, d = e * size * .47 * (.80 + .20 * Math.sin(a * 3 + x) * Math.cos(a * 2)); return [x + size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, a, d / (size * .44)]; };
  clip(0, 0, () => { for (let i = 0; i < 700; i++) { const [x, y, a] = spot(0), b = a + (r() - .5) * 2.6, l = (9 + 20 * r()) * k; blade(x, y, Math.cos(b) * l, -Math.sin(b) * l, 0, (1.0 + r()) * k, i < 300 ? .25 * r() : r(), r() < .16 ? .9 : .08, 1.2 * k); }
    for (let i = 0; i < 60; i++) { const [x, y] = spot(0, .8), t = .45 + .5 * r(), z = (3.5 + 3 * r()) * k, a = r() * 6; for (let j = 0; j < 3; j++) leaf(x, y, a + j * 2.09, z * 1.5, z * .62, t, 0); } });
  clip(size, 0, () => { for (let i = 0; i < 620; i++) { const [x, y] = spot(size, .7), l = (5 + 8 * r()) * k; if (r() < .45) blade(x, y, (r() - .5) * 26 * k, (r() - .5) * 26 * k, 0, .9 * k, .2 + .5 * r(), 1, 2 * k); else leaf(x, y, r() * 6.283, l * 1.5, l * .42, i < 260 ? .3 * r() : .1 + .9 * r(), .55 + .45 * r(), .8); } for (let i = 0; i < 90; i++) { const [x, y, a] = spot(size, .7), l = (8 + 14 * r()) * k; blade(x, y, Math.cos(a) * l, -Math.sin(a) * l, 0, 1.2 * k, .2 + .6 * r(), .1, 2 * k); } });
  clip(size * 2, 0, () => { const pads = Array.from({ length: 17 }, () => { const [x, y, , e] = spot(size * 2, .5); return [x, y, size * (.05 + .10 * r()) * (1.15 - .5 * e)]; }); for (let i = 0; i < 2600; i++) { const P = pads[i % 17], w = r() * 6.283, e = r() ** .6, x = P[0] + Math.cos(w) * P[2] * e, y = P[1] + Math.sin(w) * P[2] * e, z = (1.7 + 2.4 * r()) * k * (1.2 - .5 * e); leaf(x, y, r() * 6.283, z * 1.8, z * .5, (i < 1200 ? .02 + .3 * r() : r()) * (1 - .35 * e), r() < .10 ? .8 : .15 * r(), .8); } });
  clip(size * 3, 0, () => { for (let p = 0; p < 15; p++) { const [x, y] = p ? spot(size * 3, .75) : [size * 3.5, size / 2], n = 6 + Math.floor(5 * r()), z = (20 + 22 * r()) * k, a = r() * 6; for (let j = 0; j < n; j++) leaf(x, y, a + j * 2.4, z * (.6 + .4 * r()), z * .2, .25 + .6 * r(), r() < .1 ? .6 : .04, 2.5); } for (let i = 0; i < 130; i++) { const [x, y, a] = spot(size * 3), l = (8 + 14 * r()) * k; blade(x, y, Math.cos(a) * l, -Math.sin(a) * l, 0, k, .15 + .6 * r(), .1, 2 * k); } });
  const c = C.getImageData(0, 0, W, H).data, a = A.getImageData(0, 0, W, H).data, d = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = (j * W + i) * 4, o = ((H - 1 - j) * W + i) * 4; d[o] = c[s]; d[o + 1] = c[s + 1]; d[o + 2] = c[s + 2]; d[o + 3] = a[s]; }
  const t = new THREE.DataTexture(d, W, H); t.mipmaps = keepCoverage(d, W, H, size); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Mipmaps whose alpha is raised cell by cell until as much of each cell passes the alpha test as at full size: far clumps stay as full as near ones.
function keepCoverage(d, W, H, cell) {
  const out = [{ data: d, width: W, height: H }], share = (m, x0, y0, n, k) => { let s = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (m.data[((y0 + j) * m.width + x0 + i) * 4 + 3] * k > CUT * 255) s++; return s / (n * n); };
  const full = []; for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) full.push(share(out[0], x, y, cell, 1));
  let src = Float32Array.from(d), w = W, h = H;
  while (w > 1 || h > 1) {
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), sx = w > 1 ? 1 : 0, sy = h > 1 ? 1 : 0, f = new Float32Array(nw * nh * 4);
    for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) { let r = 0, g = 0, b = 0, a = 0, q = 0; for (let v = 0; v < 4; v++) { const p = ((j * (1 + sy) + (v >> 1) * sy) * w + i * (1 + sx) + (v & 1) * sx) * 4, e = src[p + 3] + 6; r += src[p] * e; g += src[p + 1] * e; b += src[p + 2] * e; a += src[p + 3]; q += e; } const o = (j * nw + i) * 4; f[o] = r / q; f[o + 1] = g / q; f[o + 2] = b / q; f[o + 3] = a / 4; }
    src = f; w = nw; h = nh; const m = { data: new Uint8Array(f), width: w, height: h }, n = cell * w / W;
    if (n >= 2) for (let y = 0, q = 0; y < h; y += n) for (let x = 0; x < w; x += n, q++) { let lo = .5, hi = 6; for (let s = 0; s < 9; s++) { const k = (lo + hi) / 2; if (share(m, x, y, n, k) < full[q]) lo = k; else hi = k; } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = ((y + j) * w + x + i) * 4 + 3; m.data[o] = Math.min(255, m.data[o] * hi); } }
    else for (let o = 3; o < m.data.length; o += 4) m.data[o] = Math.min(255, m.data[o] * 1.6);
    out.push(m);
  } return out;
}
