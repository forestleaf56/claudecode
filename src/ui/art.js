// Hand-painted UI surfaces, generated once on canvas: tiling papers / wood / cloth plus wobbly inked 9-slice frames.
// buildArt() returns CSS text. Classes .s-<name> draw a frame on ::before so the art can bleed outside the layout box.
import { rng } from '../core/rng.js';
import { mix, shade, light, INK } from './icons.js';

const K = 2; // pixel density of the painted art
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w * K); c.height = Math.round(h * K); const g = c.getContext('2d'); g.scale(K, K); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
const a = (c, o) => c + Math.round(o * 255).toString(16).padStart(2, '0');

/** closed wobbly rounded rectangle as Path2D */
function wob(x, y, w, h, r, amp, R, step = 9) {
  const pts = [], P = (px, py, nx, ny) => { const k = (R() - 0.5) * 2 * amp; pts.push([px + nx * k, py + ny * k]); };
  r = Math.min(r, w / 2, h / 2);
  const side = (x0, y0, x1, y1, nx, ny) => { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / step)); for (let i = 0; i < n; i++) P(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, nx, ny); };
  const arc = (cx, cy, a0) => { const n = Math.max(2, Math.round((r * 1.57) / step)); for (let i = 0; i < n; i++) { const t = a0 + (i / n) * 1.5708; P(cx + Math.cos(t) * r, cy + Math.sin(t) * r, Math.cos(t), Math.sin(t)); } };
  side(x + r, y, x + w - r, y, 0, -1); arc(x + w - r, y + r, -1.5708); side(x + w, y + r, x + w, y + h - r, 1, 0); arc(x + w - r, y + h - r, 0);
  side(x + w - r, y + h, x + r, y + h, 0, 1); arc(x + r, y + h - r, 1.5708); side(x, y + h - r, x, y + r, -1, 0); arc(x + r, y + r, 3.1416);
  return smooth(pts);
}
function smooth(pts) { const p = new Path2D(), n = pts.length, m = (i) => { const u = pts[(i + n) % n], v = pts[(i + 1) % n]; return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; }; p.moveTo(...m(-1)); for (let i = 0; i < n; i++) p.quadraticCurveTo(...pts[i], ...m(i)); p.closePath(); return p; }
const clip = (g, p, fn) => { g.save(); g.clip(p); fn(); g.restore(); };
/** dry-brush streaks */
function brush(g, x, y, w, h, col, n, R, { len = [20, 80], th = [0.6, 2.4], al = [0.05, 0.22], dir = 0, wave = 1.5 } = {}) {
  for (let i = 0; i < n; i++) { const L = R.range(...len), px = x + R() * w - L / 2, py = y + R() * h; g.strokeStyle = a(col, R.range(...al)); g.lineWidth = R.range(...th); g.beginPath(); if (dir) { g.moveTo(px + L / 2, py - L / 2); g.quadraticCurveTo(px + L / 2 + R.range(-wave, wave), py, px + L / 2, py + L / 2); } else { g.moveTo(px, py); g.quadraticCurveTo(px + L / 2, py + R.range(-wave, wave), px + L, py + R.range(-wave, wave) * 0.4); } g.stroke(); }
}
function speck(g, w, h, col, n, R, s = [0.3, 1.1], al = [0.06, 0.25]) { for (let i = 0; i < n; i++) { g.fillStyle = a(col, R.range(...al)); g.beginPath(); g.arc(R() * w, R() * h, R.range(...s), 0, 7); g.fill(); } }
/** draw things wrapped so a tile repeats seamlessly */
const tile = (S, fn) => { const [c, g] = mk(S, S); fn(g, (d) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); d(g); g.restore(); } }); return c; };

const C = { parch: '#f5e6c2', parchD: '#e4cb98', cream: '#fff5dc', wood: '#a9693a', woodD: '#7a4525', woodL: '#c98d52', red: '#c64f3b', teal: '#2f8577', gold: '#e2a838', green: '#7ea243', plum: '#7a4c72', slate: '#5b6b72', night: '#41304a' };

function paperTile(S, base, dark, R) {
  return tile(S, (g, wrap) => { g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = R.range(18, 62), c = R.chance(0.5) ? dark : '#fffaea', al = R.range(0.04, 0.13); wrap((q) => { const G = q.createRadialGradient(x, y, r * 0.2, x, y, r); G.addColorStop(0, a(c, al)); G.addColorStop(0.75, a(c, al * 0.8)); G.addColorStop(1, a(c, 0)); q.fillStyle = G; q.fillRect(x - r, y - r, 2 * r, 2 * r); }); }
    for (let i = 0; i < 190; i++) { const x = R() * S, y = R() * S, l = R.range(3, 15), t = R() * 6.28, al = R.range(0.05, 0.2), c = R.chance(0.6) ? '#a9793f' : '#fffdf2'; wrap((q) => { q.strokeStyle = a(c, al); q.lineWidth = 0.7; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(t) * l * 0.5 + 1.5, y + Math.sin(t) * l * 0.5, x + Math.cos(t) * l, y + Math.sin(t) * l); q.stroke(); }); }
    speck(g, S, S, '#8a5a2c', 130, R, [0.3, 0.8], [0.08, 0.3]); });
}
function woodTile(S, base, dark, lite, planks, R) {
  return tile(S, (g, wrap) => { const ph = S / planks;
    for (let k = 0; k < planks; k++) { const y = k * ph, c = mix(base, k % 2 ? dark : lite, R.range(0.05, 0.22)); g.fillStyle = c; g.fillRect(0, y, S, ph); g.save(); g.beginPath(); g.rect(0, y, S, ph); g.clip();
      for (let i = 0; i < 16; i++) { const yy = y + R() * ph, am = R.range(0.5, 2.5), ph0 = R() * 6.28, col = R.chance(0.65) ? dark : lite; g.strokeStyle = a(col, R.range(0.15, 0.5)); g.lineWidth = R.range(0.6, 2); g.beginPath(); for (let x = -4; x <= S + 4; x += 8) g.lineTo(x, yy + Math.sin((x / S) * 6.283 * 2 + ph0) * am); g.stroke(); }
      const kx = R() * S, ky = y + ph * R.range(0.35, 0.65); if (R.chance(0.6)) for (let r = 5; r > 0; r -= 1.8) { g.strokeStyle = a(dark, 0.7); g.lineWidth = 1.1; g.beginPath(); g.ellipse(kx, ky, r * 1.7, r * 0.8, 0, 0, 7); g.stroke(); }
      g.restore(); g.strokeStyle = a(INK, 0.75); g.lineWidth = 1.8; g.beginPath(); for (let x = 0; x <= S; x += S / 8) g.lineTo(x, y + Math.sin((x / S) * 6.283) * 0.8 + 0.4); g.stroke(); g.strokeStyle = a(lite, 0.5); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, y + 2.4); g.lineTo(S, y + 2.4); g.stroke(); } wrap(() => {}); });
}
function clothTile(S, base, R) { return tile(S, (g) => { g.fillStyle = base; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 2) { g.fillStyle = a(y % 4 ? '#fff3d6' : '#2a1220', R.range(0.03, 0.1)); g.fillRect(0, y, S, 1); } for (let x = 0; x < S; x += 2) { g.fillStyle = a(x % 4 ? '#fff3d6' : '#2a1220', R.range(0.03, 0.09)); g.fillRect(x, 0, 1, S); } }); }

/** chunky enamel / painted-wood plate used for buttons, chips, tags */
function plate(g, x, y, w, h, r, col, R, { lip = 5, ink = 2.4, amp = 0.7, stitch, grain = 14, shadow = 3, hi = 0.55, edge } = {}) {
  if (shadow) { g.fillStyle = a('#2a1030', 0.28); g.fill(wob(x + 1, y + shadow + 0.5, w - 1, h, r, amp, R)); }
  g.fillStyle = INK; g.fill(wob(x, y, w, h, r, amp, R));
  const i = ink, lo = wob(x + i, y + i, w - 2 * i, h - 2 * i, r - i * 0.7, amp * 0.6, R), top = wob(x + i, y + i, w - 2 * i, h - 2 * i - lip, r - i * 0.7, amp * 0.6, R);
  g.fillStyle = edge || shade(col, 0.42); g.fill(lo); g.fillStyle = col; g.fill(top);
  clip(g, top, () => { brush(g, x, y, w, h, light(col, 0.5), grain, R, { al: [0.06, 0.22] }); brush(g, x, y + h * 0.5, w, h * 0.5, shade(col, 0.5), grain, R, { al: [0.05, 0.16] }); });
  if (hi) { g.strokeStyle = a('#fffaf0', hi); g.lineWidth = 1.8; g.beginPath(); g.moveTo(x + r * 0.75 + i, y + i + 2.6); g.lineTo(x + w - r - i - 6, y + i + 2.4); g.moveTo(x + w - r - i - 1, y + i + 2.6); g.lineTo(x + w - r - i + 1.5, y + i + 2.8); g.stroke(); }
  if (stitch) { g.setLineDash([5, 4]); g.strokeStyle = a(stitch, 0.85); g.lineWidth = 1.5; g.stroke(wob(x + i + 4.5, y + i + 4.5, w - 2 * i - 9, h - 2 * i - lip - 8, Math.max(2, r - 6), 0.3, R)); g.setLineDash([]); }
}
const leafCorner = (g, x, y, s, rot, c) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); for (const [ang, l] of [[0.2, 15], [0.78, 19], [1.37, 15]]) { g.save(); g.rotate(ang); g.fillStyle = INK; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -6.8, l + 1.5, 0); g.quadraticCurveTo(l * 0.5, 6.8, 0, 0); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(l * 0.5, -4.4, l - 1, 0); g.quadraticCurveTo(l * 0.5, 4.4, 2, 0); g.fill(); g.strokeStyle = a(shade(c, 0.5), 0.9); g.lineWidth = 1; g.beginPath(); g.moveTo(3, 0); g.lineTo(l - 4, 0); g.stroke(); g.restore(); } g.fillStyle = INK; g.beginPath(); g.arc(3, 3, 5, 0, 7); g.fill(); g.fillStyle = light(c, 0.35); g.beginPath(); g.arc(2.6, 2.6, 2.9, 0, 7); g.fill(); g.restore(); };

const S = {}; // name -> { c:canvas, sl:[t,r,b,l] css px, out: bleed px, fill }
function slice(name, w, h, sl, out, fn, { fill = true, bg = '' } = {}) { const [c, g] = mk(w, h); fn(g, w, h, rng('ui-' + name)); S[name] = { c, sl, out, fill, bg }; }

function frames() {
  // carved wooden frame around parchment
  slice('board', 200, 200, [38, 38, 42, 38], 16, (g, w, h, R) => {
    g.fillStyle = a('#2a1030', 0.3); g.fill(wob(7, 12, w - 12, h - 14, 20, 1, R)); g.fillStyle = INK; const o = wob(4, 4, w - 8, h - 12, 20, 1.1, R); g.fill(o);
    const wd = wob(7, 7, w - 14, h - 18, 17, 0.8, R); clip(g, wd, () => { g.fillStyle = C.wood; g.fillRect(0, 0, w, h);
      for (const [x, y, ww, hh, d] of [[0, 0, w, 27, 0], [0, h - 34, w, 34, 0], [0, 0, 27, h, 1], [w - 27, 0, 27, h, 1]]) { g.save(); g.beginPath(); if (d) { g.moveTo(x ? w : 0, 0); g.lineTo(x ? x : ww, 27); g.lineTo(x ? x : ww, h - 34); g.lineTo(x ? w : 0, h); } else g.rect(x, y, ww, hh); g.clip(); if (d) { g.fillStyle = mix(C.wood, C.woodD, 0.12); g.fillRect(x, y, ww, hh); } brush(g, x, y, ww, hh, C.woodD, 26, R, { dir: d, len: [40, 150], al: [0.2, 0.55], th: [0.7, 2.2] }); brush(g, x, y, ww, hh, C.woodL, 18, R, { dir: d, len: [30, 110], al: [0.2, 0.6], th: [0.7, 2] }); g.restore(); }
      g.strokeStyle = a(C.woodL, 0.95); g.lineWidth = 2; g.beginPath(); g.moveTo(16, 9.5); g.lineTo(w - 20, 9.5); g.moveTo(9.5, 18); g.lineTo(9.5, h - 40); g.stroke(); g.fillStyle = a(shade(C.woodD, 0.3), 0.75); g.fillRect(0, h - 17, w, 8); });
    g.strokeStyle = INK; g.lineWidth = 1.6; for (const [x0, y0, x1, y1] of [[8, 8, 26, 26], [w - 8, 8, w - 26, 26], [9, h - 15, 26, h - 33], [w - 9, h - 15, w - 26, h - 33]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    g.fillStyle = INK; g.fill(wob(24, 24, w - 48, h - 56, 8, 0.9, R)); g.fillStyle = shade(C.parchD, 0.22); g.fill(wob(26.5, 26.5, w - 53, h - 61, 6.5, 0.6, R)); const ip = wob(29.5, 31, w - 57, h - 66, 5, 0.5, R); g.fillStyle = C.parch; g.fill(ip);
    leafCorner(g, 9, 9, 1.05, 0, C.gold); leafCorner(g, w - 9, 9, 1.05, 1.5708, C.gold); leafCorner(g, w - 9, h - 16, 1.05, 3.1416, C.gold); leafCorner(g, 9, h - 16, 1.05, -1.5708, C.gold);
  }, { bg: 'paper' });
  // loose parchment sheet
  const sheet = (name, base, o = {}) => slice(name, 120, 120, [20, 20, 24, 20], 7, (g, w, h, R) => { g.fillStyle = a('#2a1030', 0.25); g.fill(wob(6, 9, w - 10, h - 13, 8, 1.4, R, 7)); g.fillStyle = INK; g.fill(wob(4, 4, w - 8, h - 11, 9, 1.2, R, 7)); g.fillStyle = shade(mix(base, C.parchD, 0.75), 0.12); g.fill(wob(6, 6, w - 12, h - 15, 7.5, 1, R, 7)); const p = wob(8, 7.6, w - 17, h - 20, 7, 1.5, R, 7); g.fillStyle = base; g.fill(p); if (o.line) { g.strokeStyle = a(o.line, 0.55); g.lineWidth = 1.3; g.stroke(wob(12, 12, w - 24, h - 28, 5, 0.6, R)); } }, { bg: o.bg || 'paper' });
  sheet('sheet', C.parch); sheet('note', '#fff2cf', { bg: 'none' }); sheet('page', '#f8ebcb', { line: '#c79a5a' });
  // hanging planks for menus / plaques
  const plank = (name, base, o = {}) => slice(name, 150, 64, [22, 26, 26, 26], 5, (g, w, h, R) => { g.fillStyle = a('#2a1030', 0.3); g.fill(wob(4, 8, w - 7, h - 11, 11, 1.2, R)); g.fillStyle = INK; g.fill(wob(2, 2, w - 4, h - 9, 11, 1.3, R)); const p = wob(4.8, 4.6, w - 9.6, h - 14.5, 9, 1, R); g.fillStyle = shade(base, 0.45); g.fill(p); const q = wob(4.8, 4.6, w - 9.6, h - 19, 9, 1, R); g.fillStyle = base; g.fill(q); clip(g, q, () => { brush(g, 0, 0, w, h, shade(base, 0.45), 34, R, { len: [40, 140], al: [0.15, 0.5], th: [0.7, 2] }); brush(g, 0, 0, w, h, light(base, 0.4), 20, R, { len: [30, 100], al: [0.15, 0.5], th: [0.7, 2] }); });
    g.strokeStyle = a('#fff0cc', 0.6); g.lineWidth = 1.7; g.beginPath(); g.moveTo(14, 7.3); g.lineTo(w - 24, 7.2); g.moveTo(w - 19, 7.4); g.lineTo(w - 15, 7.6); g.stroke();
    if (o.nails !== false) for (const x of [12.5, w - 12.5]) { g.fillStyle = INK; g.beginPath(); g.arc(x, h * 0.44, 4, 0, 7); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.arc(x, h * 0.44, 2.6, 0, 7); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x - 0.8, h * 0.44 - 0.9, 0.9, 0, 7); g.fill(); } });
  plank('plank', C.wood); plank('plankhi', '#c98545'); plank('plankdark', '#6b3d26', { nails: false });
  // buttons
  const btn = (name, col, o = {}) => { slice('btn-' + name, 90, 52, [20, 22, 24, 22], 4, (g, w, h, R) => plate(g, 2, 2, w - 4, h - 7, 14, col, R, { lip: 6, ...o })); slice('btn-' + name + '-down', 90, 52, [22, 22, 22, 22], 4, (g, w, h, R) => plate(g, 2, 6, w - 4, h - 10, 14, shade(col, 0.08), R, { lip: 2, shadow: 1, ...o, hi: 0.25 })); };
  btn('red', C.red); btn('green', C.green); btn('teal', C.teal); btn('gold', C.gold); btn('cream', '#f7e7c1', { hi: 0.9, edge: '#cfa566' }); btn('grey', '#c9b892', { edge: '#9b8763', hi: 0.4 }); btn('plum', C.plum);
  // sockets, cards
  slice('slot', 76, 76, [18, 18, 18, 18], 2, (g, w, h, R) => { g.fillStyle = a('#8a5a2c', 0.85); g.fill(wob(2, 2, w - 4, h - 4, 12, 0.7, R)); g.fillStyle = '#d4b57c'; g.fill(wob(3.8, 3.8, w - 7.6, h - 7.6, 10.5, 0.5, R)); g.fillStyle = '#ead39e'; g.fill(wob(6, 7.5, w - 10, h - 11.5, 9, 0.5, R)); });
  slice('card', 90, 90, [20, 20, 24, 20], 4, (g, w, h, R) => plate(g, 2, 2, w - 4, h - 7, 13, '#fdf1d3', R, { lip: 5, edge: '#d3a865', hi: 0.9, ink: 2 }));
  slice('card-on', 90, 90, [20, 20, 24, 20], 4, (g, w, h, R) => plate(g, 2, 2, w - 4, h - 7, 13, '#fff6da', R, { lip: 5, edge: C.teal, hi: 0.9, ink: 2, stitch: C.teal }));
  slice('card-off', 90, 90, [20, 20, 24, 20], 4, (g, w, h, R) => plate(g, 2, 2, w - 4, h - 7, 13, '#dcc698', R, { lip: 4, edge: '#b99c66', hi: 0, ink: 1.6, shadow: 0 }));
  slice('chip', 60, 34, [14, 16, 16, 16], 3, (g, w, h, R) => plate(g, 2, 2, w - 4, h - 6, 12, '#f3deac', R, { lip: 3, ink: 1.8, edge: '#cda060', shadow: 1.5 }));
  slice('dark', 80, 48, [18, 20, 20, 20], 3, (g, w, h, R) => plate(g, 2, 2, w - 4, h - 6, 14, '#4a2f33', R, { lip: 3, edge: '#331d25', hi: 0.18, shadow: 2 }));
  for (const [n, c] of [['red', C.red], ['teal', C.teal], ['gold', C.gold], ['plum', C.plum], ['green', C.green]]) {
    // cloth ribbon with swallow tails
    slice('ribbon-' + n, 170, 54, [24, 46, 28, 46], 0, (g, w, h, R) => { const tail = (s) => { const X = (v) => (s > 0 ? v : w - v); const poly = (ps, col) => { g.fillStyle = col; g.beginPath(); ps.forEach(([x, y]) => g.lineTo(X(x), y)); g.closePath(); g.fill(); }; poly([[1, 12], [40, 10], [40, 51], [1, 53], [12, 32]], INK); poly([[6.5, 15], [38, 13], [38, 48.5], [6.5, 49.5], [16, 32]], shade(c, 0.32)); poly([[28, 41], [42, 41], [42, 52]], INK); }; tail(1); tail(-1);
      const b = (i, am) => { const p = new Path2D(); p.moveTo(27 + i, 5 + i); p.quadraticCurveTo(w / 2, 1 + i + am, w - 27 - i, 5 + i); p.lineTo(w - 27 - i, 43 - i); p.quadraticCurveTo(w / 2, 39 - i + am, 27 + i, 43 - i); p.closePath(); return p; };
      g.fillStyle = INK; g.fill(b(0, 0)); const p = b(2.5, 0.4); g.fillStyle = c; g.fill(p); clip(g, p, () => { g.fillStyle = a(shade(c, 0.5), 0.55); g.fillRect(0, 35, w, 12); brush(g, 0, 0, w, 42, light(c, 0.5), 22, R, { al: [0.08, 0.22] }); g.fillStyle = a(shade(c, 0.5), 0.35); g.fillRect(27, 0, 7, 50); g.fillRect(w - 34, 0, 7, 50); }); g.setLineDash([5, 4]); g.lineWidth = 1.4; g.strokeStyle = a('#fff3d6', 0.8); g.beginPath(); g.moveTo(33, 9.5); g.quadraticCurveTo(w / 2, 6, w - 33, 9.5); g.moveTo(33, 38); g.quadraticCurveTo(w / 2, 34.5, w - 33, 38); g.stroke(); });
    // bookmark tab
    slice('tab-' + n, 66, 60, [20, 20, 12, 20], 0, (g, w, h, R) => { g.fillStyle = INK; g.fill(wob(1.5, 2, w - 3, h + 16, 13, 0.7, R)); const p = wob(4, 4.5, w - 8, h + 16, 11, 0.6, R); g.fillStyle = c; g.fill(p); clip(g, p, () => { g.fillStyle = a(shade(c, 0.5), 0.4); g.fillRect(w - 12, 0, 12, h); g.fillRect(0, h - 8, w, 8); brush(g, 0, 0, w, h, light(c, 0.5), 10, R); }); g.setLineDash([4.5, 3.5]); g.lineWidth = 1.4; g.strokeStyle = a('#fff3d6', 0.75); g.stroke(wob(8, 8.5, w - 16, h + 16, 8, 0.2, R)); });
  }
  slice('tab-on', 66, 60, [20, 20, 12, 20], 0, (g, w, h, R) => { g.fillStyle = INK; g.fill(wob(1.5, 2, w - 3, h + 16, 13, 0.7, R)); g.fillStyle = C.parch; g.fill(wob(4, 4.5, w - 8, h + 16, 11, 0.6, R)); });
  // grooves and speech
  slice('groove', 60, 20, [9, 10, 9, 10], 0, (g, w, h, R) => { g.fillStyle = INK; g.fill(wob(0.5, 0.5, w - 1, h - 1, 9.5, 0.5, R)); g.fillStyle = '#5a3a35'; g.fill(wob(2.5, 2.5, w - 5, h - 5, 7.5, 0.3, R)); g.fillStyle = '#3f262b'; g.fill(wob(2.5, 2.5, w - 5, 6, 3, 0.3, R)); });
  slice('bubble', 70, 60, [20, 20, 22, 20], 3, (g, w, h, R) => plate(g, 2, 2, w - 4, h - 6, 17, '#fffaea', R, { lip: 3, edge: '#dcc190', hi: 0, ink: 2.4, shadow: 1.5, grain: 3 }));
  slice('ticket', 80, 96, [16, 14, 22, 14], 2, (g, w, h, R) => { const p = (o) => { const q = new Path2D(); q.moveTo(3 + o, 3 + o); q.lineTo(w - 3 - o, 3.5 + o); q.lineTo(w - 3.5 - o, h - 9 - o); const n = 9, s = (w - 7 - 2 * o) / n; for (let i = 0; i < n; i++) { q.lineTo(w - 3.5 - o - s * (i + 0.5), h - 3.5 - o); q.lineTo(w - 3.5 - o - s * (i + 1), h - 9 - o); } q.closePath(); return q; }; g.save(); g.translate(1.5, 3); g.fillStyle = a('#2a1030', 0.28); g.fill(p(0)); g.restore(); g.fillStyle = INK; g.fill(p(0)); g.fillStyle = '#fffbee'; g.fill(p(2.2)); clip(g, p(2.2), () => { g.fillStyle = '#ecd9ae'; g.fillRect(0, h - 17, w, 20); g.fillRect(w - 8, 0, 8, h); g.fillStyle = '#fffbee'; g.fillRect(0, 0, w - 7, h - 15); brush(g, 0, 0, w, h, '#d9b87a', 8, R); }); });
  slice('chalk', 110, 110, [26, 26, 30, 26], 6, (g, w, h, R) => { g.fillStyle = a('#2a1030', 0.3); g.fill(wob(5, 9, w - 8, h - 12, 9, 1, R)); g.fillStyle = INK; g.fill(wob(3, 3, w - 6, h - 10, 9, 1, R)); const p = wob(5.5, 5.5, w - 11, h - 16, 7, 0.8, R); g.fillStyle = C.wood; g.fill(p); clip(g, p, () => { brush(g, 0, 0, w, h, C.woodD, 40, R, { len: [30, 90], al: [0.2, 0.5] }); g.fillStyle = a(C.woodD, 0.7); g.fillRect(0, h - 15, w, 8); }); g.fillStyle = INK; g.fill(wob(14, 14, w - 28, h - 33, 5, 0.7, R)); g.fillStyle = '#34453f'; g.fill(wob(16, 16.5, w - 32, h - 38, 4, 0.5, R)); }, { bg: 'chalkbg' });
  slice('focus', 90, 60, [22, 22, 22, 22], 0, (g, w, h) => { for (const [x, y, sx, sy] of [[3, 3, 1, 1], [w - 3, 3, -1, 1], [3, h - 3, 1, -1], [w - 3, h - 3, -1, -1]]) { g.save(); g.translate(x, y); g.scale(sx, sy); for (const [lw, c] of [[8.5, INK], [4.5, '#ffd24a'], [1.5, '#fff6cf']]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(3.5, 17); g.quadraticCurveTo(2.5, 2.5, 17, 3.5); g.stroke(); } g.restore(); } }, { fill: false });
}

/** where a frame's plain middle begins on each side (css px) and its mean colour, read back from the painted canvas */
function middle({ c, sl }) {
  const g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data, at = (x, y) => (y * W + x) * 4, cx = Math.round((sl[3] * K + W - sl[1] * K) / 2), cy = Math.round((sl[0] * K + H - sl[2] * K) / 2), m = [0, 0, 0]; let n = 0;
  for (let y = sl[0] * K; y < H - sl[2] * K; y += 2) for (let x = sl[3] * K; x < W - sl[1] * K; x += 2) { const i = at(x, y); for (let k = 0; k < 3; k++) m[k] += d[i + k]; n++; } if (!n) { const i = at(cx, cy); for (let k = 0; k < 3; k++) m[k] = d[i + k]; n = 1; } for (let k = 0; k < 3; k++) m[k] /= n;
  const run = (dx, dy, lim) => { let miss = 0, k = 0; for (; k < lim; k++) { const i = at(cx + dx * k, cy + dy * k); miss = d[i + 3] < 250 || Math.abs(d[i] - m[0]) + Math.abs(d[i + 1] - m[1]) + Math.abs(d[i + 2] - m[2]) > 84 ? miss + 1 : 0; if (miss > 5) return k - 5; } return k; };
  const edge = [cy - run(0, -1, cy), W - cx - run(1, 0, W - cx), H - cy - run(0, 1, H - cy), cx - run(-1, 0, cx)].map((v, i) => Math.min(sl[i], Math.ceil(v / K) + 3)); return { edge, col: `rgb(${m.map(Math.round).join()})` };
}
/** papers show through: the painted middle fades out instead of stopping at a line */
function feather({ c, sl }, edge) { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; const N = 10; for (let i = 1; i <= N; i++) { const f = i / N, q = sl.map((v, k) => (edge[k] + (v - edge[k]) * f) * K); g.globalAlpha = i === N ? 1 : 0.3; g.fillRect(q[3], q[0], c.width - q[3] - q[1], c.height - q[0] - q[2]); } g.restore(); }

export function buildArt() {
  frames();
  const R = rng('ui-tiles'), url = (c) => `url(${c.toDataURL('image/png')})`;
  const T = { paper: paperTile(192, C.parch, '#d3aa66', R), wood: woodTile(192, '#8d5530', '#52301f', '#b9793f', 4, R), cloth: clothTile(48, '#8d3f39', R), clothteal: clothTile(48, '#2c6f66', R), chalkbg: tile(192, (g) => { g.fillStyle = '#34453f'; g.fillRect(0, 0, 192, 192); brush(g, -30, 0, 250, 192, '#dfe9dc', 60, R, { len: [40, 130], th: [2, 9], al: [0.01, 0.05], wave: 10 }); }) };
  let css = ':root{'; for (const k in T) css += `--t-${k}:${url(T[k])};`; css += '}\n';
  for (const [n, s] of Object.entries(S)) {
    const [t, r, b, l] = s.sl, px = s.sl.map((v) => Math.round(v * K));
    const tiled = s.bg && s.bg !== 'none', mid = s.fill ? middle(s) : null; if (tiled) feather(s, mid.edge);
    // The border itself ends where the plain middle begins, so the backing (paper tile or the mean colour) lies under every slice boundary and no hairline can show.
    const bw = mid ? mid.edge : s.sl, bg = tiled ? `background:var(--t-${s.bg}) 0 0/192px padding-box;` : mid ? `background:${mid.col} padding-box;` : '';
    css += `.s-${n}::before,.fx-${n}{border:0 solid transparent;border-width:${bw.map((v) => v + 'px').join(' ')};border-radius:${Math.max(...bw) + 4}px;border-image:${url(s.c)} ${px.join(' ')}${s.fill && !tiled ? ' fill' : ''} / ${t}px ${r}px ${b}px ${l}px stretch;${bg}}\n.s-${n}::before{content:"";position:absolute;inset:${-s.out}px;z-index:-1;pointer-events:none;box-sizing:border-box}\n:where(.s-${n}){position:relative}.s-${n}{isolation:isolate}\n`;
  }
  for (const n of ['red', 'green', 'teal', 'gold', 'cream', 'plum', 'grey']) { const s = S[`btn-${n}-down`]; css += `.s-btn-${n}.down::before,.s-btn-${n}:active::before{border-image-source:${url(s.c)}}\n`; }
  const st = document.createElement('style'); st.textContent = css; document.head.append(st); return css.length;
}
