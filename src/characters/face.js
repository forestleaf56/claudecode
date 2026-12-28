// Hand-drawn faces painted as a transparent decal (skin shows through). Units: head heights, x right, y up from the chin.
import * as THREE from 'three';
import { shade, rgba, isDark } from './cloth.js';
import { FACE } from './head.js';
const INK = '#2f1a24', PI = Math.PI;
// eye style: [half width, half height, outer corner lift, lash weight, iris scale]
const EYES = { round: [0.066, 0.083, 0.004, 1, 1], almond: [0.073, 0.07, 0.014, 1.05, 1], wide: [0.071, 0.094, 0, 1, 1.02], droopy: [0.07, 0.073, -0.016, 1, 1], sharp: [0.073, 0.062, 0.022, 1.15, 0.98], calm: [0.071, 0.063, -0.002, 1.1, 1], sparkle: [0.073, 0.095, 0.008, 1.1, 1.06], narrow: [0.063, 0.05, 0.004, 1.1, 1] };
const BROW = { soft: [0.02, 0.012, 0.075], thick: [0.03, 0.01, 0.082], thin: [0.013, 0.018, 0.075], arched: [0.017, 0.028, 0.08], straight: [0.023, 0.002, 0.08], bushy: [0.037, 0.012, 0.09] };
// expression: lid (1 open), lower lid, brow angle (+ = worried), brow height, mouth, eye override
const EX = {
  neutral: { lid: 1, low: 0, ba: 0.1, bh: 0.008, m: 'soft' }, happy: { lid: 0.95, low: 0.14, ba: 0.06, bh: 0.016, m: 'smile' }, joy: { eye: 'arc', ba: 0.08, bh: 0.034, m: 'grin', blush: 1 }, sad: { lid: 0.72, low: 0, ba: 0.42, bh: 0.012, m: 'frown', wet: 1 },
  angry: { lid: 0.7, low: 0.16, ba: -0.46, bh: -0.026, m: 'grit' }, surprised: { lid: 1.14, low: 0, ba: 0.08, bh: 0.056, m: 'o', small: 0.84 }, sleepy: { lid: 0.34, low: 0, ba: 0.16, bh: 0.008, m: 'tiny' }, love: { eye: 'heart', ba: 0.12, bh: 0.032, m: 'grin', blush: 1 },
  shy: { lid: 0.7, low: 0.1, ba: 0.26, bh: 0.012, m: 'wobble', blush: 1.4, look: [-0.35, -0.3] }, smug: { lid: 0.56, low: 0.12, ba: -0.12, bh: 0.014, m: 'smirk', one: 1 },
};
export function eyeMetrics(body, t) { const m = eyeBase(body); return t ? { x: m.x + t.ex, y: m.y + t.ey, k: m.k * t.eye } : m; }
function eyeBase(body) { const adult = body === 'adult' || body === 'stout' || body === 'elder'; return { x: adult ? 0.15 : body === 'child' ? 0.168 : 0.16, y: adult ? 0.425 : body === 'child' ? 0.375 : 0.395, k: body === 'elder' ? 0.98 : adult ? 1.16 : body === 'child' ? 1.28 : 1.26 }; }

/**
 * What makes one face not the next: a family per seed, on top of the chosen eyes, brows, nose and mouth. Same look, same face, always.
 * eye size, eye spacing, eye height, brow weight, brow height, brow tilt (+ = gentle), mouth width, mouth height, heavy upper lid
 */
const CAST = [[1, 0, 0, 1, 0, 0, 1, 0, 1], [0.76, -0.022, -0.006, 1.55, -0.006, -0.12, 1.2, -0.012, 1], [1.1, 0.016, -0.014, 0.8, 0.014, 0.16, 0.8, 0.01, 1], [0.94, 0.002, 0.014, 1.1, 0.024, 0.1, 1.35, -0.008, 0.8], [0.84, 0.008, 0.002, 1.4, -0.014, -0.17, 1.02, -0.016, 0.92], [0.8, 0.02, -0.024, 0.95, 0.012, 0.12, 0.72, 0.014, 1]];
/** jaw families: cheeks, jaw, chin drop, temples, chin forward */
export const JAWS = { oval: [0, 0, 0, 0, 0], square: [0.03, 0.42, 0.006, -0.03, 0.01], heart: [0.03, -0.22, 0.036, 0.05, 0.01], lean: [-0.09, -0.02, 0.066, -0.035, 0.02], round: [0.1, 0.24, -0.016, -0.02, -0.012], heavy: [0.09, 0.56, 0.008, -0.05, 0], chin: [-0.04, 0.1, 0.05, 0, 0.045] };
const JAW_OF = { child: ['round', 'oval', 'round'], teen: ['oval', 'heart', 'round', 'lean', 'oval'], adult: ['square', 'heart', 'lean', 'round', 'chin', 'oval'], stout: ['heavy', 'round', 'square', 'heavy'], elder: ['lean', 'chin', 'round', 'heart', 'square'] };
export function traits(look) {
  const b = look.body, h = (n) => { let x = Math.imul((look.seed | 0) + n * 7919, 0x9e3779b1); x ^= x >>> 15; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; }, young = b === 'teen' ? 0.55 : b === 'child' ? 0.4 : 1, set = b === 'child' ? [0, 2, 5] : [0, 1, 2, 3, 4, 5];
  const c = CAST[set[Math.floor(h(1) * set.length)]].map((v, i) => { const n = i === 0 || i === 3 || i === 6 || i === 8 ? 1 : 0; return n + (v - n) * young; }), J = JAW_OF[b] || JAW_OF.adult;
  return { eye: c[0], ex: c[1], ey: c[2], bw: c[3], by: c[4], tilt: c[5], mw: c[6], my: c[7], lid: c[8], jaw: JAWS[J[Math.floor(h(2) * J.length)]], nose: b === 'child' ? 0.8 + h(3) * 0.35 : 0.88 + h(3) * 0.42, noseY: (h(4) - 0.5) * 0.03, variant: h(5) };
}

/** nose families in profile: [height, how far it stands out, half width] from the brow down; between the rows it runs straight */
const NOSE = {
  button: [[0.4, 0.004, 0.022], [0.335, 0.016, 0.026], [0.285, 0.05, 0.036], [0.244, 0.03, 0.034], [0.206, 0, 0.03]],
  small: [[0.4, 0.004, 0.02], [0.335, 0.014, 0.022], [0.285, 0.036, 0.028], [0.244, 0.02, 0.026], [0.206, 0, 0.026]],
  pointed: [[0.46, 0.004, 0.02], [0.36, 0.034, 0.022], [0.285, 0.082, 0.027], [0.244, 0.03, 0.028], [0.206, 0, 0.026]],
  round: [[0.43, 0.004, 0.028], [0.36, 0.03, 0.034], [0.285, 0.078, 0.056], [0.244, 0.056, 0.054], [0.206, 0.002, 0.04]],
  long: [[0.5, 0.004, 0.022], [0.44, 0.02, 0.022], [0.36, 0.056, 0.026], [0.285, 0.092, 0.03], [0.244, 0.082, 0.031], [0.206, 0.006, 0.028]],
  hook: [[0.5, 0.006, 0.022], [0.44, 0.04, 0.023], [0.36, 0.088, 0.028], [0.285, 0.092, 0.03], [0.244, 0.08, 0.03], [0.206, 0.004, 0.026]],
};
export const noseRows = (kind, t, body) => { const adult = body === 'adult' || body === 'stout' || body === 'elder', k = (adult ? 1.22 : body === 'teen' ? 0.9 : 0.72) * t.nose; return NOSE[kind === 'long' && t.variant >= 0.5 ? 'hook' : kind].map(([y, z, w]) => [y, z * k, w * (0.6 + 0.4 * k)]); };
/** what the face surface does besides the skull: brow ridge, eye sockets, bridge and nose, lips, the dip under them, chin */
export function faceRelief(kind, t, body) {
  const N = noseRows(kind, t, body), g = (x, m, w) => Math.exp(-(((x - m) / w) ** 2)), k = body === 'child' ? 0.45 : body === 'teen' ? 0.75 : 1;
  return (x, y) => {
    const ax = Math.abs(x); let z = 0; for (let i = 0; i < N.length - 1; i++) { const A = N[i], B = N[i + 1]; if (y <= A[0] && y >= B[0]) { const f = (A[0] - y) / (A[0] - B[0]), w = A[2] + (B[2] - A[2]) * f; z = (A[1] + (B[1] - A[1]) * f) * Math.exp(-((ax / w) ** 2.4)); } }
    const mid = g(ax, 0, 0.09); return z + k * (0.016 * g(y, 0.55, 0.05) * g(ax, 0.09, 0.16) - 0.014 * g(y, 0.44, 0.05) * g(ax, 0.15, 0.08) + 0.02 * g(y, 0.166, 0.024) * mid - 0.012 * g(y, 0.112, 0.024) * mid + 0.014 * g(y, 0.052, 0.04) * mid);
  };
}

/** state: { expr, blink 0..1, gx, gy (-1..1), talk 0..1 } */
export function drawFace(g, S, look, body, st) {
  const f = look.face, E = EX[st.expr] || EX.neutral, tr = traits({ ...look, body }), m = eyeMetrics(body, tr), skin = look.skin, deep = isDark(skin), dark = deep ? shade(skin, 0.3) : shade(skin, -0.42), lum = new THREE.Color(skin).getHSL({}).l, lineC = deep ? '#1d0d14' : INK, far = S <= 256, bold = far ? 2.3 : 1, eyeFar = far ? 1.07 : 1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.setTransform(S, 0, 0, -S / FACE.yh, S / 2, S * (1 + FACE.y0 / FACE.yh)); g.lineCap = g.lineJoin = 'round';
  const path = (pts, close) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; p.length === 2 ? g.lineTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p); } if (close) g.closePath(); }, stroke = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; path(pts); g.stroke(); }, fill = (pts, c) => { g.fillStyle = c; path(pts, 1); g.fill(); };
  const taper = (x0, y0, cx, cy, x1, y1, w0, w1, c) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; fill([[x0 + nx * w0 / 2, y0 + ny * w0 / 2], [cx + nx * (w0 + w1) * 0.4, cy + ny * (w0 + w1) * 0.4, x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2], [cx - nx * (w0 + w1) * 0.4, cy - ny * (w0 + w1) * 0.4, x0 - nx * w0 / 2, y0 - ny * w0 / 2]], c); };
  const hairy = !['none', 'stubble', 'goatee'].includes(f.beard), loud = hairy ? 1.55 : 1.15;
  // cheeks: flat cel blush with hatch marks, or freckles
  const bl = Math.max(f.blush === 'rosy' ? 0.55 : f.blush === 'none' ? 0 : 0.3, (E.blush || 0) * 0.55, hairy && E.m === 'smile' ? 0.6 : 0), rose = deep ? '#d2603f' : '#ef7d6b'; if (deep) for (const s of [-1, 1]) { g.fillStyle = rgba(shade(skin, 0.16), 0.55); g.beginPath(); g.ellipse(s * m.x, m.y - 0.01, 0.118 * m.k / 1.16, 0.122 * m.k / 1.16, 0, 0, 7); g.fill(); } void lum;
  for (const s of [-1, 1]) { if (bl) { g.fillStyle = rgba(rose, bl); g.beginPath(); g.ellipse(s * (m.x + 0.092), m.y - 0.145, 0.062, 0.036, 0, 0, 7); g.fill(); if (E.blush || f.blush === 'rosy') for (let i = -1; i <= 1; i++) stroke([[s * (m.x + 0.092) + i * 0.026 - 0.008, m.y - 0.163], [s * (m.x + 0.092) + i * 0.026 + 0.008, m.y - 0.127]], 0.007, rgba('#c9402f', bl)); } if (f.blush === 'freckles') { g.fillStyle = rgba(shade(skin, deep ? -0.5 : -0.35), 0.75); for (const [x, y] of [[0.03, -0.125], [0.065, -0.142], [0.1, -0.122], [0.05, -0.165], [0.088, -0.17]]) { g.beginPath(); g.ellipse(s * (m.x - 0.01 + x), m.y + y, 0.0085, 0.008, 0, 0, 7); g.fill(); } } }
  if (body === 'elder') for (const s of [-1, 1]) { stroke([[s * (m.x - 0.05), m.y - 0.095], [s * m.x, m.y - 0.12, s * (m.x + 0.055), m.y - 0.092]], 0.0095, rgba(dark, 0.8)); stroke([[s * 0.115, 0.265], [s * 0.155, 0.225, s * 0.142, 0.155]], 0.0105, rgba(dark, 0.9)); stroke([[s * 0.25, 0.2], [s * 0.285, 0.16, s * 0.262, 0.105]], 0.007, rgba(dark, 0.6)); stroke([[s * 0.02, 0.665], [s * 0.1, 0.682, s * 0.19, 0.66]], 0.0075, rgba(dark, 0.6)); stroke([[s * 0.03, 0.71], [s * 0.09, 0.722, s * 0.15, 0.708]], 0.006, rgba(dark, 0.45)); stroke([[s * (m.x + 0.09), m.y + 0.01], [s * (m.x + 0.12), m.y + 0.02]], 0.006, rgba(dark, 0.7)); stroke([[s * (m.x + 0.09), m.y - 0.012], [s * (m.x + 0.12), m.y - 0.02]], 0.006, rgba(dark, 0.7)); }
  if (f.beard !== 'none') { g.fillStyle = rgba(look.hair.color, f.beard === 'stubble' ? 0.34 : 0.0); if (f.beard === 'stubble') { path([[-0.3, 0.3], [-0.24, 0.2, -0.12, 0.23], [0, 0.262, 0.12, 0.23], [0.24, 0.2, 0.3, 0.3], [0.3, 0.02], [0, -0.05], [-0.3, 0.02]], 1); g.fill(); } }
  // nose: a flat shadow plane down one side and under the tip, plus one short mark; the shape itself is modelled
  { const N = noseRows(f.nose, tr, body), top = N[0][0] - 0.05, tip = N.find((r) => r[0] < 0.3), w = tip[2] * 1.15, base = 0.232, c = rgba(shade(skin, deep ? -0.42 : -0.2), deep ? 0.8 : 0.85), rosy = f.nose === 'round' || f.nose === 'button';
    if (rosy) { g.fillStyle = rgba(rose, deep ? 0.3 : 0.34); g.beginPath(); g.ellipse(0, 0.28, w * 1.05, 0.04, 0, 0, 7); g.fill(); }
    const x0 = 0.3 * w; fill([[x0 * 0.5, top], [x0 * 1.3, lerpN(top, 0.28, 0.5), x0, 0.285], [w * 0.5, 0.262, -w * 0.75, base + 0.012], [0, base - 0.014, w * 1.05, base + 0.01], [w * 1.5, 0.27, w * 1.05, 0.3], [w * 0.8, lerpN(top, 0.28, 0.6), x0 * 0.5, top]], c);
    stroke([[-w * 0.8, base + 0.008], [0, base - 0.018, w * 0.95, base + 0.008]], far ? 0.017 : 0.009, rgba(far ? shade(skin, deep ? -0.62 : -0.52) : dark, 0.95)); }
  // eyes
  const [ew0, eh0, lift, lash, ir] = EYES[f.eyes], ew = ew0 * m.k * eyeFar, eh = eh0 * m.k * eyeFar, gx = clampN(st.gx + (E.look?.[0] || 0)), gy = clampN(st.gy + (E.look?.[1] || 0));
  for (const s of [-1, 1]) {
    const x = s * m.x, y = m.y, ins = x - s * ew, out = x + s * ew * 1.02, L = lift * m.k; let lid = (E.lid ?? 1) * (E.lid > 0.9 && E.lid < 1.1 ? tr.lid : 1) * (1 - st.blink), one = E.one && s > 0 ? 1.25 : 1; lid *= one;
    if (E.eye === 'arc' || (st.blink > 0.8 && E.eye !== 'heart')) { const up = E.eye === 'arc'; if (up) { taper(ins, y - 0.022, x, y + eh * 1.05, out, y - 0.018, 0.017, 0.026 * lash, lineC); } else { taper(ins, y - eh * 0.42, x, y - eh * 0.82, out, y - eh * 0.36 + L, 0.012, 0.024 * lash, lineC); } if (up || f.eyes === 'sparkle' || f.eyes === 'wide') stroke([[out - s * 0.004, up ? y - 0.012 : y - eh * 0.36 + L], [out + s * 0.022, up ? y + 0.004 : y - eh * 0.5 + L]], 0.013, lineC); }
    else if (E.eye === 'heart') { g.save(); g.translate(x, y); const h = ew * 1.05; g.fillStyle = lineC; for (const k of [1.22, 1]) { g.fillStyle = k > 1 ? lineC : '#e2485a'; g.beginPath(); g.moveTo(0, -h * k); g.bezierCurveTo(-h * 1.9 * k, h * 0.25 * k, -h * 0.75 * k, h * 1.5 * k, 0, h * 0.5 * k); g.bezierCurveTo(h * 0.75 * k, h * 1.5 * k, h * 1.9 * k, h * 0.25 * k, 0, -h * k); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-h * 0.42, h * 0.45, h * 0.2, h * 0.24, 0, 0, 7); g.fill(); g.restore(); }
    else {
      const top = y + eh * (2 * Math.min(1.1, lid) - 1), bot = y - eh * (1 - 2 * (E.low || 0) * (hairy ? 1.7 : 1)), midY = y - eh * 0.1, tOut = lerpN(bot, midY + L + eh * 0.3, Math.min(1, lid)), tIn = lerpN(bot, midY + eh * 0.12, Math.min(1, lid)), sm = E.small || 1;
      const shape = [[ins, tIn], [ins + s * ew * 0.12, top, x + s * ew * 0.12, top + eh * 0.03], [out - s * ew * 0.05, top - eh * 0.02, out, tOut], [out - s * ew * 0.1, bot - eh * 0.02, x, bot - eh * 0.04], [ins + s * ew * 0.12, bot, ins, tIn]];
      g.save(); fill(shape, '#fffaf2'); path(shape, 1); g.clip();
      const iw = ew * 0.68 * ir * sm, ih = Math.min(eh * 0.93, ew * 1.16) * ir * sm, ix = x + gx * ew * 0.34 - s * ew * 0.04, iy = y + eh * 0.1 * (sm < 1 ? 0 : 1) + gy * eh * 0.24, base = f.eyeColor; // iris: ink ring, dark crown, lit lower crescent
      const el = (cx, cy, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); };
      el(ix, iy, iw * 1.13, ih * 1.1, lineC); const gr = g.createLinearGradient(0, iy + ih, 0, iy - ih); gr.addColorStop(0, shade(base, -0.45)); gr.addColorStop(0.5, base); gr.addColorStop(1, shade(base, 0.42)); el(ix, iy, iw, ih, gr); el(ix, iy + ih * 0.06, iw * 0.46, ih * 0.52, '#24131c');
      g.fillStyle = rgba('#3a1f38', 0.32); g.fillRect(x - ew * 1.2, top - eh * 0.42, ew * 2.4, eh * 0.6); // lid shadow on the eyeball
      const hs = f.eyes === 'sparkle' ? 1.3 : 1; el(ix - iw * 0.36, iy + ih * 0.42, iw * 0.33 * hs, ih * 0.3 * hs, '#fff'); el(ix + iw * 0.42, iy - ih * 0.48, iw * 0.16 * hs, ih * 0.15 * hs, 'rgba(255,255,255,.9)'); g.restore();
      // lashes: calligraphic upper line, light lower line
      const w = 0.028 * m.k * lash; g.fillStyle = lineC; path([[ins - s * 0.002, tIn - 0.004], [ins + s * ew * 0.1, top + w * 0.7, x + s * ew * 0.12, top + eh * 0.03 + w * 0.75], [out - s * ew * 0.02, top + w * 0.95, out + s * 0.013, tOut + 0.004 + L * 0.4], [out - s * ew * 0.08, top - w * 0.15, x + s * ew * 0.12, top + eh * 0.03 - w * 0.35], [ins + s * ew * 0.16, top - w * 0.1, ins - s * 0.002, tIn - 0.004]], 1); g.fill();
      if (f.eyes === 'sparkle' || f.eyes === 'almond' || f.eyes === 'wide') { stroke([[out - s * 0.002, tOut + 0.004], [out + s * 0.026, tOut + 0.016 + L * 0.6]], 0.013, lineC); if (f.eyes === 'sparkle') stroke([[out - s * 0.012, tOut + 0.022], [out + s * 0.014, tOut + 0.04 + L * 0.6]], 0.01, lineC); }
      stroke([[x - s * ew * 0.35, bot - eh * 0.035], [x + s * ew * 0.3, bot - eh * 0.06, out - s * ew * 0.16, bot + eh * 0.16]], 0.0085, rgba(dark, 0.95)); if (body !== 'child' && E.lid > 0.6) stroke([[ins + s * ew * 0.35, top + w * 1.5], [x + s * ew * 0.4, top + w * 2.1, out - s * ew * 0.1, tOut + eh * 0.34 + w]], 0.005, rgba(dark, 0.5));
      if (E.wet) { el(x + s * ew * 0.45, bot + eh * 0.14, ew * 0.2, eh * 0.12, 'rgba(190,226,246,.95)'); }
    }
    // brow
    const [bt0, arch, bw0] = BROW[f.brows], bare = look.hair.style === 'bald' || look.hair.style === 'balding', bt = Math.min(0.04, Math.max(bt0 * tr.bw, bare ? 0.022 : 0.012)), bw = bw0 * (1 + (tr.bw - 1) * 0.35), a = (E.ba - 0.1) * loud + 0.1 + tr.tilt, by = m.y + eh * 1.0 + 0.056 + tr.by + E.bh * loud * (E.one && s < 0 ? -0.3 : 1), bi = x - s * bw * 0.86, bo = x + s * bw * 1.05; taper(bi, by + a * 0.075 - arch * 0.2, x + s * bw * 0.1, by + arch * 1.7, bo, by - a * 0.075 - 0.012, bt * 1.15 * (far ? 1.75 : 1), bt * 0.5 * (far ? 2.4 : 1), shade(look.hair.color, body === 'elder' ? (far ? -0.42 : -0.25) : bare ? -0.6 : -0.5));
  }
  if (deep) stroke([[-0.026, far ? 0.118 : 0.128], [0, far ? 0.108 : 0.119, 0.026, far ? 0.118 : 0.128]], far ? 0.02 : 0.011, rgba(shade(skin, 0.34), 0.9)); // light on the lower lip
  // mouth
  const my = (body === 'child' ? 0.158 : 0.162) + tr.my, mk = tr.mw * { smile: 1.2, small: 0.9, wide: 1.5, cat: 1.15, smirk: 1.2 }[f.mouth] * (far ? 1.42 : 1), lw = 0.0145 * (far ? 2.6 : 1), red = '#a8393f', tongue = '#ea8378'; let mt = E.m; const T = st.talk;
  if (T > 0.12 && mt !== 'grit') { const o = T, w = (0.034 + 0.018 * (1 - o)) * mk + 0.012, h = 0.014 + 0.05 * o; fill([[-w, my + 0.01], [-w * 0.5, my + 0.018, 0, my + 0.014], [w * 0.5, my + 0.018, w, my + 0.01], [w * 0.8, my - h * 1.2, 0, my - h * 1.2], [-w * 0.8, my - h * 1.2, -w, my + 0.01]], red); g.save(); path([[-w, my + 0.01], [0, my + 0.02], [w, my + 0.01], [w * 0.8, my - h * 1.2, 0, my - h * 1.2], [-w * 0.8, my - h * 1.2, -w, my + 0.01]], 1); g.clip(); g.fillStyle = tongue; g.beginPath(); g.ellipse(0, my - h * 1.15, w * 0.7, h * 0.55, 0, 0, 7); g.fill(); g.restore(); stroke([[-w * 1.1, my + 0.012], [0, my + 0.021, w * 1.1, my + 0.012]], lw, lineC); stroke([[-w * 0.5, my - h * 1.05], [0, my - h * 1.32, w * 0.5, my - h * 1.05]], lw * 0.7, lineC); return; }
  switch (mt) {
    case 'soft': if (f.mouth === 'cat') { stroke([[-0.045, my + 0.008], [-0.025, my - 0.014, 0, my + 0.004], [0.025, my - 0.014, 0.045, my + 0.008]], lw, lineC); break; } { const w = 0.045 * mk, up = f.mouth === 'smirk' ? 0.02 : 0.008; stroke([[-w, my + (f.mouth === 'smirk' ? 0.002 : 0.014)], [0, my - 0.022, w, my + up + 0.007]], lw, lineC); if (mk > 0.9) stroke([[-0.012, my - 0.032], [0, my - 0.036, 0.012, my - 0.032]], lw * 0.6, rgba(dark, 0.8)); } break;
    case 'smile': { const w = 0.066 * mk; if (f.mouth === 'cat') { stroke([[-w, my + 0.018], [-w * 0.5, my - 0.026, 0, my + 0.006], [w * 0.5, my - 0.026, w, my + 0.018]], lw, lineC); break; } stroke([[-w, my + 0.017], [0, my - 0.037, w, my + 0.017]], lw * 1.08, lineC); for (const s of [-1, 1]) stroke([[s * w - 0.006 * s, my + 0.024], [s * w + 0.008 * s, my + 0.012]], lw * 0.75, lineC); } break;
    case 'grin': { const w = 0.078 * mk; const P = [[-w, my + 0.024], [0, my + 0.006, w, my + 0.024], [w * 0.86, my - 0.075, 0, my - 0.078], [-w * 0.86, my - 0.075, -w, my + 0.024]]; fill(P, red); g.save(); path(P, 1); g.clip(); g.fillStyle = tongue; g.beginPath(); g.ellipse(0, my - 0.075, w * 0.62, 0.036, 0, 0, 7); g.fill(); g.fillStyle = '#fffaf2'; path([[-w, my + 0.03], [w, my + 0.03], [w * 0.8, my + 0.004], [0, my - 0.012, -w * 0.8, my + 0.004]], 1); g.fill(); g.restore(); g.strokeStyle = lineC; g.lineWidth = lw; path(P, 1); g.stroke(); } break;
    case 'frown': stroke([[-0.044 * mk, my - 0.018], [0, my + 0.024, 0.044 * mk, my - 0.018]], lw, lineC); stroke([[-0.012, my - 0.036], [0.012, my - 0.036]], lw * 0.6, rgba(dark, 0.8)); break;
    case 'grit': { const w = 0.055 * mk, P = [[-w, my - 0.018], [-w * 0.6, my + 0.026, 0, my + 0.022], [w * 0.6, my + 0.026, w, my - 0.018], [0, my - 0.012, -w, my - 0.018]]; fill(P, '#fffaf2'); g.strokeStyle = lineC; g.lineWidth = lw; path(P, 1); g.stroke(); stroke([[-w * 0.35, my + 0.018], [-w * 0.35, my - 0.012]], lw * 0.5, lineC); stroke([[w * 0.35, my + 0.018], [w * 0.35, my - 0.012]], lw * 0.5, lineC); } break;
    case 'o': g.fillStyle = red; g.strokeStyle = lineC; g.lineWidth = lw; g.beginPath(); g.ellipse(0, my - 0.012, 0.027, 0.037, 0, 0, 7); g.fill(); g.stroke(); break;
    case 'tiny': g.fillStyle = red; g.strokeStyle = lineC; g.lineWidth = lw * 0.9; g.beginPath(); g.ellipse(0.004, my - 0.004, 0.017, 0.013, 0, 0, 7); g.fill(); g.stroke(); break;
    case 'wobble': stroke([[-0.042, my], [-0.02, my + 0.018, 0, my], [0.02, my - 0.018, 0.042, my + 0.004]], lw, lineC); break;
    case 'smirk': stroke([[-0.05, my - 0.004], [0.02, my - 0.022, 0.062, my + 0.026]], lw * 1.05, lineC); stroke([[0.058, my + 0.034], [0.072, my + 0.018]], lw * 0.7, lineC); break;
    default:
  }
}
const clampN = (x) => Math.max(-1, Math.min(1, x)), lerpN = (a, b, t) => a + (b - a) * t; void PI;
export class Face {
  constructor(look, body, size) { this.look = look; this.body = body; this.S = size; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size; this.g = this.cv.getContext('2d'); this.tex = new THREE.CanvasTexture(this.cv); const t = this.tex; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; this.key = ''; this.draw({ expr: 'neutral', blink: 0, gx: 0, gy: 0, talk: 0 }); }
  /** redraws only when the quantised state changes */
  draw(s) { const b = s.blink > 0.75 ? 2 : s.blink > 0.3 ? 1 : 0, gx = Math.round(s.gx * 3) / 3, gy = Math.round(s.gy * 2) / 2, tk = Math.round(s.talk * 3) / 3, k = `${s.expr}${b}${gx}${gy}${tk}`; if (k === this.key) return false; this.key = k; drawFace(this.g, this.S, this.look, this.body, { expr: s.expr, blink: b === 2 ? 1 : b ? 0.5 : 0, gx, gy, talk: tk }); this.tex.needsUpdate = true; return true; }
  dispose() { this.tex.dispose(); }
}
