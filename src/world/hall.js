// The café hall: thick cut-away walls, timber frame, arched windows, hearth, joists, roofs behind.
import { THREE, Geo, V, beam, beamTo, cbox, rock, vary, xf, lathe, pipe, rng } from './kitw.js';
import { card, blob, bush, clump, ivy, hang, pal } from './foliage.js';
import { C, panel, tiles, houseWindow, lanternBody, drape, jar, plate, mug, books, herb, hangPan, pot } from './bits.js';
export const TH = 0.42, H = 3.4;
const NW = [{ u: 5, w: 1.5 }, { u: 9, w: 1.5 }], WW = [{ u: 2, w: 1.5 }, { u: 7, w: 1.5 }], SILL = 0.98, SPR = 1.98, ARCH = 0.46;
export const WINDOWS = { north: NW, west: WW };
const frame = '#b48d6c', frameD = '#93705a';
/** wall-local frame: u along the wall, y up, d outward depth (0 = interior face). */
const mapper = (side) => (side === 'west' ? (u, y, d = 0) => [-d, y, u] : (u, y, d = 0) => [u, y, -d]);
const flip = (side) => side === 'west';
function wquad(G, P, side, u0, u1, y0, y1, d, c, back = false) { const uv = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], v = [P(u0, y0, d), P(u1, y0, d), P(u1, y1, d), P(u0, y1, d)], q = flip(side) !== back; if (q) G.quad(v[1], v[0], v[3], v[2], [uv[1], uv[0], uv[3], uv[2]], Array.isArray(c[0]) ? [c[1], c[0], c[3], c[2]] : c); else G.quad(...v, uv, c); }
/** Painted skin with rectangular holes, arch spandrels and baked grime/AO in vertex colour. */
function skin(b, mat, side, len, y0, y1, holes, d, { back = false, color = [1, 1, 1], arch = true, cell = 0.3 } = {}) {
  const P = mapper(side), G = new Geo(), us = new Set([0, len]), ys = new Set([y0, y1]); for (let u = 0; u < len; u += cell) us.add(+u.toFixed(3)); for (let y = y0; y < y1; y += cell) ys.add(+y.toFixed(3)); holes.forEach((h) => { us.add(h.u - h.w / 2); us.add(h.u + h.w / 2); ys.add(SILL); ys.add(SPR + ARCH); });
  const U = [...us].sort((a, c) => a - c), Y = [...ys].filter((y) => y >= y0 && y <= y1).sort((a, c) => a - c);
  const ao = (u, y) => { let k = 1; k *= 1 - 0.34 * Math.exp(-u * 2.6) - 0.2 * Math.exp(-(len - u) * 3); k *= 1 - 0.3 * Math.exp(-(H - 0.15 - y) * 3.2) - 0.18 * Math.exp(-(y - 0.95) * 4); let near = 9; holes.forEach((h) => { near = Math.min(near, Math.hypot(Math.max(0, Math.abs(u - h.u) - h.w / 2), Math.max(0, y - SPR - ARCH, SILL - y))); }); k *= 1 + 0.16 * Math.exp(-near * 2.2); return color.map((v, i) => v * k * (i === 2 ? 0.97 + 0.03 * k : 1)); };
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) { const um = (U[i] + U[i + 1]) / 2, ym = (Y[j] + Y[j + 1]) / 2; if (holes.some((h) => Math.abs(um - h.u) < h.w / 2 && ym > SILL && ym < SPR + ARCH)) continue; wquad(G, P, side, U[i], U[i + 1], Y[j], Y[j + 1], d, [ao(U[i], Y[j]), ao(U[i + 1], Y[j]), ao(U[i + 1], Y[j + 1]), ao(U[i], Y[j + 1])], back); }
  if (arch) holes.forEach((h) => { const n = 12; for (let i = 0; i < n; i++) { const a0 = -1 + 2 * i / n, a1 = -1 + 2 * (i + 1) / n, f = (a) => SPR + ARCH * Math.sqrt(Math.max(0, 1 - a * a)), u0 = h.u + a0 * h.w / 2, u1 = h.u + a1 * h.w / 2, t = SPR + ARCH, uv = [[u0, f(a0)], [u1, f(a1)], [u1, t], [u0, t]], v = [P(u0, f(a0), d), P(u1, f(a1), d), P(u1, t, d), P(u0, t, d)], c = [ao(u0, f(a0)), ao(u1, f(a1)), ao(u1, t), ao(u0, t)]; if (flip(side) !== back) G.quad(v[1], v[0], v[3], v[2], [uv[1], uv[0], uv[3], uv[2]], [c[1], c[0], c[3], c[2]]); else G.quad(...v, uv, c); } });
  b.add(mat, G);
}
function windowUnit(b, side, h, r, season) {
  const P = mapper(side), w = h.w / 2, f = (a, c, bw, bh, o = {}) => b.add(o.m || 'wood', beamTo(P(...a), P(...c), bw, bh, { r, seg: 1, ...o }), o.color || frame);
  const G = new Geo(), pt = (a, k = 1) => [h.u + Math.cos(a) * w * k, SPR + Math.sin(a) * ARCH * k]; // reveal
  const rev = [[h.u - w, SILL], [h.u - w, SPR]]; for (let i = 0; i <= 10; i++) rev.push(pt(Math.PI - i * Math.PI / 10)); rev.push([h.u + w, SPR], [h.u + w, SILL], [h.u - w, SILL]);
  for (let i = 0; i < rev.length - 1; i++) { const a = rev[i], c = rev[i + 1], L = Math.hypot(a[0] - c[0], a[1] - c[1]); if (L < 1e-4) continue; const v = [P(a[0], a[1], 0), P(c[0], c[1], 0), P(c[0], c[1], TH), P(a[0], a[1], TH)], uv = [[0, 0], [L, 0], [L, TH], [0, TH]], cc = [[1.05, 1.0, 0.92], [1.05, 1, 0.92], [0.9, 0.85, 0.8], [0.9, 0.85, 0.8]]; if (!flip(side)) G.quad(v[1], v[0], v[3], v[2], [uv[1], uv[0], uv[3], uv[2]], [cc[1], cc[0], cc[3], cc[2]]); else G.quad(...v, uv, cc); } b.add('plaster', G);
  // bright painted outdoors
  const Q = new Geo(); { const v = [P(h.u - w - 0.1, SILL - 0.1, TH + 0.06), P(h.u + w + 0.1, SILL - 0.1, TH + 0.06), P(h.u + w + 0.1, SPR + ARCH + 0.1, TH + 0.06), P(h.u - w - 0.1, SPR + ARCH + 0.1, TH + 0.06)], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; if (flip(side)) Q.quad(v[1], v[0], v[3], v[2], [uv[1], uv[0], uv[3], uv[2]], [1, 1, 1]); else Q.quad(...v, uv, [1, 1, 1]); } b.add('win', Q);
  // muntins
  const dM = 0.26; for (const x of [-1 / 6, 1 / 6]) f([h.u + x * h.w, SILL, dM], [h.u + x * h.w, SPR + ARCH * 0.93, dM], 0.05, 0.045, { color: frameD }); for (const y of [SILL + 0.36, SILL + 0.72, SPR + 0.08]) f([h.u - w, y, dM], [h.u + w, y, dM], 0.05, 0.04, { color: frameD });
  for (const s of [-1, 1]) f([h.u + s * (w - 0.03), SILL, dM - 0.02], [h.u + s * (w - 0.03), SPR, dM - 0.02], 0.08, 0.07, { color: frameD }); f([h.u - w, SILL + 0.05, dM - 0.02], [h.u + w, SILL + 0.05, dM - 0.02], 0.08, 0.09, { color: frameD });
  // interior surround
  for (const s of [-1, 1]) f([h.u + s * (w + 0.07), SILL - 0.02, -0.03], [h.u + s * (w + 0.07), SPR + 0.05, -0.03], 0.1, 0.15, { seg: 2 }); let a = null; for (let i = 0; i <= 7; i++) { const an = Math.PI - i * Math.PI / 7, q = [h.u + Math.cos(an) * (w + 0.07), SPR + 0.03 + Math.sin(an) * (ARCH + 0.07), -0.035]; if (a) f(a, q, 0.1, 0.15, { color: vary(frame, 0.1, r) }); a = q; } f([h.u, SPR + ARCH - 0.0, -0.04], [h.u, SPR + ARCH + 0.24, -0.04], 0.13, 0.2, { color: '#caa27c' });
  f([h.u - w - 0.2, SILL - 0.03, 0.1], [h.u + w + 0.2, SILL - 0.03, 0.1], 0.52, 0.08, { color: '#cfa47c', m: 'woodL', wob: 0.004 }); for (const s of [-1, 1]) f([h.u + s * (w - 0.05), SILL - 0.08, -0.07], [h.u + s * (w - 0.05), SILL - 0.3, -0.02], 0.09, 0.1, { color: frameD });
}
function sillStuff(b, side, h, r, season) {
  const P = mapper(side), put = (du, d, fn) => { const q = P(h.u + du, SILL + 0.012, d); b.at(q[0], q[1], q[2], flip(side) ? 1.571 : 0, fn); };
  put(-0.52, 0.06, () => { pot(b, 0.1, 0.17, C.terra, '#e8c9a0'); const G = new Geo(); bush(G, r, 0, 0.12, 0, 0.26, 0, { kind: 'indoor', cell: 'broad', n: 16, size: 0.2, alt: 'daisy', altP: 0.3 }); b.add('leaf', G); });
  put(0.5, 0.05, () => { pot(b, 0.095, 0.16, r.chance(0.5) ? C.teal : '#e6d3b0', '#c65a4a'); const G = new Geo(); for (let i = 0; i < 3; i++) clump(G, r, 0, 0.12, 0, 0.32, r.pick(['lavender', 'poppy']), { n: 1, wind: 0.02 }); b.add('leaf', G); });
  put(0.12, 0.08, () => (side === 'west' ? books(b, r, 4, 0.8) : mug(b, 0.11, '#e9dcc0')));
}
export function curtains(b, side, h, color) {
  const P = mapper(side), w = h.w / 2 + 0.2, top = SPR + ARCH + 0.2, d0 = -0.13; b.add('vc', beamTo(P(h.u - w - 0.12, top, d0), P(h.u + w + 0.12, top, d0), 0.035, 0.035, { wob: 0, c: 0.01 }), C.brass); for (const s of [-1, 1]) b.add('vc', xf(rock(0.1, 0.1, 0.1, { round: 1, wob: 0 }), ...P(h.u + s * (w + 0.14), top, d0)), '#e3b356');
  for (const s of [-1, 1]) drape(b, (u, v) => { const tie = 0.62, inner = v < tie ? 0.62 - 0.42 * Math.pow(v / tie, 1.6) : 0.2 + 0.1 * Math.sin((v - tie) / (1 - tie) * 2.2), wd = Math.max(0.12, inner) * w * 1.15, x = h.u + s * (w - (1 - u) * 0 - u * wd), pl = Math.sin(u * 26 + v * 1.2) * 0.026 * (0.5 + v * 0.5), drop = v < tie ? u * 0.0 : 0; return P(x, top - 0.015 - v * 1.72 - drop, d0 - 0.01 - pl); }, 18, 12, color, { wind: 0.05, pleat: 0.4 });
  drape(b, (u, v) => P(h.u - w + u * 2 * w, top + 0.02 - v * (0.2 + 0.13 * Math.abs(Math.sin(u * Math.PI * 3))), d0 - 0.045 - Math.sin(u * 44) * 0.018 - v * 0.02), 40, 3, color, { wind: 0.015, pleat: 0.3 });
  for (const s of [-1, 1]) { const q = P(h.u + s * (w - 0.1), top - 1.08, d0 - 0.03); b.add('vc', xf(lathe([[0.13, -0.025], [0.145, 0], [0.13, 0.025]], 10), q[0], q[1], q[2], 0, 0, 0, flip(side) ? [0.5, 1, 1] : [1, 1, 0.5]), C.brass); }
}
/* =============================================================== */
export function hallShell(b, season) {
  const r = rng('hall');
  for (const [side, len, holes] of [['north', 12, NW], ['west', 9, WW]]) {
    const P = mapper(side), f = (a, c, bw, bh, o = {}) => b.add(o.m || 'wood', beamTo(P(...a), P(...c), bw, bh, { r, ...o }), o.color || vary(frame, 0.08, r));
    const breast = side === 'north'; skin(b, 'wall', side, len, 0.9, H, holes, 0); skin(b, 'plaster', side, len, 0, H, holes, TH, { back: true, arch: false }); holes.forEach((h) => { windowUnit(b, side, h, r, season); sillStuff(b, side, h, r, season); });
    // wainscot, with a dark back board so no light shows between the planks
    { const G = new Geo(); for (const [a, c] of breast ? [[0, 0.5], [2.5, len]] : [[0, len]]) wquad(G, P, side, a, c, 0, 0.95, 0.004, [0.3, 0.26, 0.28]); b.add('wood', G); }
    let u = 0.02; while (u < len - 0.05) { const w = 0.17 + r() * 0.09, c = u + w / 2; if (!(breast && c > 0.5 && c < 2.5)) b.add('wood', beamTo(P(c, 0.1, -0.02), P(c, 0.9 + (r() - 0.5) * 0.01, -0.02), 0.05, w - 0.012, { r, seg: 1, c: 0.012, wob: 0.004 }), vary('#a97f60', 0.13, r), { ao: 0.45 }); u += w; }
    const segs = breast ? [[0, 0.5], [2.5, 12]] : [[0, 9]]; for (const [a, c] of segs) { f([a, 0.94, -0.035], [c, 0.94, -0.035], 0.13, 0.1, { color: '#bd9270' }); f([a, 0.08, -0.03], [c, 0.08, -0.03], 0.11, 0.17, { color: '#8d6a54' }); }
    // crown beam, posts and braces
    f([-0.1, 3.26, -0.02], [len + 0.05, 3.26, -0.02], 0.26, 0.28, { wob: 0.02 });
    const posts = side === 'north' ? [3, 7, 11.88] : [4, 8.88]; for (const p of posts) { if (p < 8) { f([p, 2.46, -0.1], [p, 2.46, -0.36], 0.035, 0.05, { m: 'vc', color: C.iron, seg: 1, wob: 0 }); const q = P(p, 2.44, -0.33); b.at(q[0], q[1], q[2], 0, () => lanternBody(b, 0.95)); } f([p, 0.02, -0.02], [p, 3.14, -0.02], 0.2, 0.22, { wob: 0.02 }); b.add('stone', xf(cbox(0.32, 0.22, 0.32, { r }), ...P(p, 0, -0.02)), '#d9cdbb'); for (const s of [-1, 1]) if (p + s * 0.8 < len && !(side === 'north' && p === 3 && s === -1)) f([p + s * 0.06, 2.55, -0.03], [p + s * 0.55, 3.14, -0.03], 0.11, 0.14, { seg: 2, bow: 0.03, color: vary('#a27c5e', 0.06, r) }); }
    // sawn-off joists with hanging things
    for (let i = 0; i < (side === 'north' ? 8 : 6); i++) { const q = side === 'north' ? [0.18, 2.86, 3.95, 5.9, 6.4, 7.9, 10.1, 11.35][i] : [0.55, 1.05 + 2.1, 3.65, 4.9, 5.75, 8.35][i]; if (q === undefined) continue; const L = 0.42 + r() * 0.12; f([q, 3.05, 0.1], [q, 3.05, -L], 0.13, 0.16, { seg: 1, end: 1.7, c: 0.022 }); const at = P(q, 2.97, -L + 0.12); b.at(at[0], at[1], at[2], flip(side) ? 1.1 : 0.3, () => { if (i % 3 === 0) herb(b, r, 0.42, i); else if (i % 3 === 1) hangPan(b, 0.12 + r() * 0.05, i % 2 ? C.copper : '#5a5f6c'); else { herb(b, r, 0.34, i + 1); b.at(0.13, 0, 0.02, 0, () => herb(b, r, 0.28, i + 2)); } }); }
    // plate rail
    const rail = side === 'north' ? [[2.62, 6.86], [7.14, 11.76]] : [[0.14, 3.86], [4.14, 8.76]];
    for (const [a, c] of rail) { f([a, 2.66, -0.09], [c, 2.66, -0.09], 0.22, 0.045, { m: 'woodL', color: '#c79a72', wob: 0.004 }); f([a, 2.75, -0.18], [c, 2.75, -0.18], 0.02, 0.025, { color: frameD, wob: 0.003 }); let q = a + 0.18; while (q < c - 0.15) { const k = r(), at = P(q, 2.684, -0.08); b.at(at[0], at[1], at[2], flip(side) ? 1.571 : 0, () => { if (k < 0.34) { const R = 0.11 + r() * 0.05; b.at(0, R + 0.005, -0.03, 0, () => plate(b, r, R, r.pick(['#f1e6cf', '#dfe9e4', '#f0d9c0', '#8fb8b0']), r.pick(['#b8402f', '#2f6f8f', '#d99a3a', '#4f8f84']))); q += 0.1; } else if (k < 0.62) jar(b, r, 0.17 + r() * 0.1, r.pick(['#a9cdc4', '#d98d4a', '#c25a48', '#e2c878', '#8aa85a', '#8c6aa8'])); else if (k < 0.8) mug(b, 0.12 + r() * 0.04, r.pick(['#e9dcc0', '#2f8f88', '#c65a4a', '#d9a441'])); else if (k < 0.9) { books(b, r, 4, 0.85); q += 0.14; } else pot(b, 0.09, 0.17, r.pick([C.copper, C.teal, '#e6d3b0']), '#e8c9a0'); }); q += 0.2 + r() * 0.09; } }
    // wall head: rubble core, sole plate, moss
    for (let q = 0.1; q < len + 0.2; q += 0.26 + r() * 0.1) b.add('stone', xf(rock(0.34, 0.2, 0.3, { r }), ...P(q, 3.43, 0.24)), vary('#cbbfae', 0.16, r)); f([-0.42, 3.47, 0.02], [len + 0.2, 3.47, 0.02], 0.15, 0.13, { color: '#9d7a5e', wob: 0.025 }); f([-0.42, 3.47, 0.45], [len + 0.1, 3.47, 0.45], 0.14, 0.14, { color: '#8d6d55', wob: 0.02 });
  }
  corner(b, r); hearth(b, r); lowWalls(b, r, season);
  // exposed end of the west wall and of the north wall: quoins + cut timber
  for (let j = 0; j < 9; j++) { b.add('stone', xf(rock(0.56, 0.4, 0.42, { r, round: 0.22, wob: 0.05 }), -0.2, 0.18 + j * 0.375, 9.1 + (j % 2 ? 0.03 : -0.02)), vary('#d8ccba', 0.14, r)); b.add('stone', xf(rock(0.42, 0.4, 0.56, { r, round: 0.22, wob: 0.05 }), 12.1 + (j % 2 ? 0.03 : -0.02), 0.18 + j * 0.375, -0.2), vary('#d8ccba', 0.14, r)); }
}
function corner(b, r) { b.add('wood', beamTo([0.08, 0, 0.08], [0.08, 3.2, 0.08], 0.26, 0.26, { r, wob: 0.02 }), '#a47d60'); b.add('wood', beamTo([0.1, 3.12, 1.0], [1.0, 3.12, 0.1], 0.14, 0.16, { r }), '#a47d60'); }
export const FIRE = V(1.5, 0.32, -0.2);
function hearth(b, r) {
  const x0 = 0.5, x1 = 2.5, z = 0.13, ow = 0.56, oh = 0.72, ar = 0.34, cx = 1.5; const G = new Geo(), c = [1, 0.96, 0.9];
  const q = (a, d, e, f2, zz, cc = c) => G.quad([a, e, zz], [d, e, zz], [d, f2, zz], [a, f2, zz], [[a, e], [d, e], [d, f2], [a, f2]], cc);
  q(x0, cx - ow, 0, 1.35, z); q(cx + ow, x1, 0, 1.35, z); for (let i = 0; i < 10; i++) { const a = Math.PI - i * Math.PI / 10, d = Math.PI - (i + 1) * Math.PI / 10, X = (t) => cx + Math.cos(t) * ow, Y = (t) => oh + Math.sin(t) * ar; G.quad([X(a), Y(a), z], [X(d), Y(d), z], [X(d), 1.35, z], [X(a), 1.35, z], [[X(a), Y(a)], [X(d), Y(d)], [X(d), 1.35], [X(a), 1.35]], c); }
  // tapering upper breast
  const t0 = 1.35, t1 = 3.5, s = 0.18; G.quad([x0, t0, z], [x1, t0, z], [x1 - s, t1, z - 0.02], [x0 + s, t1, z - 0.02], [[x0, t0], [x1, t0], [x1 - s, t1], [x0 + s, t1]], [[1, 0.95, 0.88], [1, 0.95, 0.88], [0.7, 0.66, 0.68], [0.7, 0.66, 0.68]]); G.quad([x1, 0, z], [x1, 0, 0], [x1, t0, 0], [x1, t0, z], [[0, 0], [z, 0], [z, t0], [0, t0]], [0.85, 0.8, 0.8]); G.quad([x1, t0, z], [x1, t0, -0.05], [x1 - s, t1, -0.05], [x1 - s, t1, z - 0.02], [[0, 0], [z, 0], [z, 2], [0, 2]], [0.8, 0.76, 0.78]); G.quad([x0, 0, 0], [x0, 0, z], [x0, t0, z], [x0, t0, 0], [[0, 0], [z, 0], [z, t0], [0, t0]], [0.85, 0.8, 0.8]); G.quad([x0, t0, -0.05], [x0, t0, z], [x0 + s, t1, z - 0.02], [x0 + s, t1, -0.05], [[0, 0], [z, 0], [z, 2], [0, 2]], [0.8, 0.76, 0.78]);
  b.add('stone', G);
  const K = new Geo(), bk = -0.5, sf = [0.42, 0.3, 0.26], sd = [0.2, 0.14, 0.14]; // sooty firebox
  K.quad([cx - ow + 0.08, 0.05, bk], [cx + ow - 0.08, 0.05, bk], [cx + ow - 0.08, 1.2, bk], [cx - ow + 0.08, 1.2, bk], [[0, 0], [1.1, 0], [1.1, 1.2], [0, 1.2]], [sf, sf, sd, sd]); K.quad([cx - ow, 0, z], [cx - ow + 0.08, 0, bk], [cx - ow + 0.08, 1.2, bk], [cx - ow, 1.2, z], [[0, 0], [0.6, 0], [0.6, 1.2], [0, 1.2]], [sf, sf, sd, sd]); K.quad([cx + ow - 0.08, 0, bk], [cx + ow, 0, z], [cx + ow, 1.2, z], [cx + ow - 0.08, 1.2, bk], [[0, 0], [0.6, 0], [0.6, 1.2], [0, 1.2]], [sf, sf, sd, sd]); K.quad([cx - ow, 0.05, z], [cx + ow, 0.05, z], [cx + ow, 0.05, bk], [cx - ow, 0.05, bk], [[0, 0], [1.1, 0], [1.1, 0.6], [0, 0.6]], sf); b.add('brick', K);
  for (let i = 0; i <= 8; i++) { const a = Math.PI - i * Math.PI / 8; b.add('stone', xf(rock(0.2, 0.25, 0.14, { r, round: 0.25, wob: 0.05 }), cx + Math.cos(a) * (ow + 0.09), oh + Math.sin(a) * (ar + 0.1), z + 0.02, 0, 0, a - Math.PI / 2), vary(i === 4 ? '#f1dcb8' : '#d6c7b2', 0.12, r)); } for (const s2 of [-1, 1]) for (let j = 0; j < 3; j++) b.add('stone', xf(rock(0.22 + (j % 2) * 0.06, 0.25, 0.15, { r, round: 0.25, wob: 0.05 }), cx + s2 * (ow + 0.1), 0.13 + j * 0.24, z + 0.02), vary('#d0c1ad', 0.12, r));
  for (const s2 of [0, 1]) for (let j = 0; j < 6; j++) b.add('stone', xf(rock(0.26 + (j % 2) * 0.1, 0.23, 0.12, { r, round: 0.25, wob: 0.05 }), (s2 ? x1 - 0.1 - s * j / 7 : x0 + 0.1 + s * j / 7), 1.72 + j * 0.27, z + 0.0), vary('#c9bba8', 0.14, r));
  for (let i = 0; i < 9; i++) b.add('stone', xf(rock(0.3, 0.2, 0.12, { r, round: 0.3, wob: 0.06 }), cx + (r() - 0.5) * 1.3, 1.75 + r() * 1.4, z - 0.02), vary('#c2b4a2', 0.16, r));
  b.add('wood', beamTo([x0 - 0.12, 1.42, z + 0.08], [x1 + 0.12, 1.42, z + 0.08], 0.36, 0.17, { r, wob: 0.02, bow: 0.015 }), '#b98f6b'); for (const s2 of [-1, 1]) b.add('stone', xf(cbox(0.16, 0.24, 0.22, { r }), cx + s2 * 0.82, 1.1, z + 0.08), '#cdbfaa');
  b.add('slate', xf(cbox(1.7, 0.05, 0.42, { r, wob: 0.02, c: 0.02 }), cx, 0, z + 0.2), '#b9b4ba');
  // mantel story: candles, clock, copper, plates
  const m = (x, zz, ry, fn) => b.at(x, 1.505, zz, ry, fn); m(0.72, 0.2, 0, () => candle(b, 0.2)); m(0.86, 0.26, 0, () => candle(b, 0.13)); m(1.12, 0.16, 0, () => pot(b, 0.1, 0.24, C.teal, '#e8a08a')); m(2.18, 0.18, 0, () => jar(b, r, 0.24, '#d98d4a')); m(2.36, 0.22, 0, () => candle(b, 0.16)); m(1.5, 0.15, 0, () => { b.add('woodL', xf(cbox(0.34, 0.36, 0.13, { r, c: 0.03 }), 0, 0, 0), '#a5653f'); b.add('vc', xf(lathe([[0.12, 0], [0.115, 0.015], [0.001, 0.02]], 16), 0, 0.2, 0.066, 1.571, 0, 0), '#f6ecd2'); b.add('vc', beamTo([0, 0.2, 0.09], [0.05, 0.25, 0.09], 0.01, 0.014, { seg: 1, c: 0.002, wob: 0 }), '#33262c'); b.add('vc', beamTo([0, 0.2, 0.09], [-0.01, 0.285, 0.09], 0.01, 0.01, { seg: 1, c: 0.002, wob: 0 }), '#33262c'); b.add('vc', xf(rock(0.42, 0.09, 0.16, { r, round: 0.7 }), 0, 0.39, 0), '#c0804f'); }); m(1.86, 0.14, 0, () => b.at(0, 0.15, 0, 0, () => plate(b, r, 0.15, '#f1e6cf', '#b8402f')));
  // logs, andirons, embers
  for (let i = 0; i < 4; i++) b.add('bark', beamTo([cx - 0.3 + (i % 2) * 0.1, 0.14 + i * 0.075, -0.2 + (i % 2) * 0.1], [cx + 0.3 - (i % 2) * 0.06, 0.16 + i * 0.07, -0.22 - (i % 2) * 0.08], 0.11, 0.11, { r, c: 0.03, wob: 0.03 }), i % 2 ? '#8a6248' : '#6a4a3a'); for (const s2 of [-1, 1]) { b.add('vc', beamTo([cx + s2 * 0.32, 0.05, -0.02], [cx + s2 * 0.32, 0.4, -0.02], 0.035, 0.035, { wob: 0, c: 0.01 }), C.iron); b.add('vc', xf(rock(0.075, 0.075, 0.075, { r, round: 1, wob: 0 }), cx + s2 * 0.32, 0.43, -0.02), C.brass); }
  for (let i = 0; i < 12; i++) b.add('bulb', xf(rock(0.09, 0.05, 0.08, { r }), cx + (r() - 0.5) * 0.6, 0.075, -0.2 + (r() - 0.5) * 0.25), r.pick(['#ff7a22', '#ff4a12', '#ffb040']));
}
function candle(b, h) { b.add('vc', lathe([[0.05, 0], [0.055, 0.012], [0.02, 0.018], [0.001, 0.019]], 10), C.brass); b.add('vcp', lathe([[0.026, 0.01], [0.026, h], [0.018, h + 0.006], [0.001, h]], 8), '#f7ead0'); b.add('bulb', xf(lathe([[0.001, 0], [0.013, 0.02], [0.009, 0.045], [0.001, 0.075]], 6), 0, h + 0.012, 0), '#ffc05a'); }
function lowRun(b, r, a, c, { h = 0.9, cap = '#c09674', out = 1, season = 0, brick = false } = {}) { // stone low wall from a to c (xz)
  const d = V(c[0] - a[0], 0, c[1] - a[1]), L = d.length(), ry = -Math.atan2(d.z, d.x); b.at(a[0], 0, a[1], ry, () => {
    b.add('plaster', xf(cbox(L, h - 0.1, 0.2, { r }), L / 2, 0, 0), '#e8dac4', { ao: 0.3 });
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let x = (j % 2) * 0.15; x < L - 0.1;) { const w = 0.26 + r() * 0.2; if (s === 1 || j < 4) b.add(brick ? 'brick' : 'stone', xf(rock(Math.min(w, L - x) + 0.02, 0.215, 0.16, { r, round: 0.26, wob: 0.06 }), x + w / 2, 0.1 + j * 0.2, s * 0.11), vary('#cfc2af', 0.17, r), { ao: j ? 0 : 0.35 }); x += w; }
    b.add('wood', beamTo([-0.05, h - 0.01, 0], [L + 0.05, h - 0.01, 0], 0.4, 0.12, { r, wob: 0.018 }), cap);
  });
}
function lowWalls(b, r, season) {
  lowRun(b, r, [0.1, 9.14], [4.8, 9.14], { season }); lowRun(b, r, [7.2, 9.14], [12.0, 9.14], { season });
  // door posts, header, brackets
  for (const x of [4.9, 7.1]) { b.add('wood', beamTo([x, 0.1, 9.12], [x + (x < 6 ? 0.03 : -0.02), 2.55, 9.12], 0.26, 0.24, { r, wob: 0.025 }), '#b58c69'); b.add('stone', xf(cbox(0.42, 0.3, 0.44, { r, c: 0.04 }), x, 0, 9.12), '#d9cdbb'); }
  let p = null; for (let i = 0; i <= 5; i++) { const t = i / 5, q = [4.62 + 2.76 * t, 2.6 + Math.sin(t * Math.PI) * 0.26, 9.12]; if (p) b.add('wood', beamTo(p, q, 0.24, 0.2, { r, seg: 1 }), vary('#a98162', 0.06, r)); p = q; } for (const s of [-1, 1]) b.add('wood', beamTo([6 + s * 1.05, 2.1, 9.12], [6 + s * 0.6, 2.68, 9.12], 0.12, 0.12, { r, bow: 0.03 }), '#a47c5e');
  // doorstep and mat
  b.add('stone', xf(cbox(2.1, 0.06, 0.5, { r, wob: 0.02, c: 0.02 }), 6, -0.02, 9.2), '#d8ccb8');
  // flower boxes outside + on the wall caps
  const G = new Geo(); for (const [x, w] of [[1.2, 1.5], [3.3, 1.5], [8.7, 1.5], [10.8, 1.5]]) { b.add('wood', xf(cbox(w, 0.24, 0.28, { r }), x, 0.62, 9.42), '#c08a62'); b.add('wood', beamTo([x - w / 2 - 0.02, 0.85, 9.55], [x + w / 2 + 0.02, 0.85, 9.55], 0.05, 0.05, { r, seg: 1 }), '#e0ad80'); for (const s of [-1, 1]) b.add('vc', pipe([[x + s * 0.5, 0.45, 9.3], [x + s * 0.5, 0.5, 9.5], [x + s * 0.5, 0.62, 9.52]], 0.016, 5, 5), C.iron); const n = 9; for (let i = 0; i < n; i++) clump(G, r, x - w / 2 + 0.1 + i * (w - 0.2) / (n - 1), 0.82, 9.42 + (r() - 0.5) * 0.12, 0.42 + r() * 0.12, season === 3 ? 'fern' : ['poppy', 'daisy', 'rose', 'meadow', 'hydrangea', 'lavender'][(i + (x | 0)) % 6], { n: 1, wind: 0.05, c: season === 3 ? [0.5, 0.6, 0.55] : [1, 1, 1] }); for (let i = 0; i < 4; i++) hang(G, r, x + (i - 1.5) * 0.36, 0.88, 9.58, 2, 0.36, season, { ry: 0, w: 0.3 }); }
  b.add('leaf', G); b.at(7.2, 1.98, 9.32, 0.0, () => { b.add('vc', pipe([[-0.05, 0.28, -0.1], [0.12, 0.3, 0.02], [0.3, 0.18, 0.1], [0.3, 0.02, 0.1]], 0.02, 8, 6), C.iron); b.at(0.3, 0.02, 0.1, 0, () => lanternBody(b, 1.0)); });
  b.add('vc', pipe([[4.86, 2.3, 9.24], [4.55, 2.36, 9.42], [4.2, 2.3, 9.42], [3.75, 2.3, 9.42]], 0.024, 9, 6), C.iron); b.add('vc', pipe([[4.86, 1.95, 9.24], [4.6, 2.1, 9.36], [4.35, 2.28, 9.42]], 0.018, 6, 5), C.iron);
}
/** wall between hall and conservatory: gap z 3..6 when open, boarded door when not */
export function eastWall(b, open) { const r = rng('east'); lowRun(b, r, [12.0, 3.0], [12.0, 0.1]); lowRun(b, r, [12.0, 9.0], [12.0, 6.0]);
  for (const z of [3, 6]) { b.add('wood', beamTo([12, 0.1, z], [12, 1.5, z], 0.22, 0.22, { r }), '#b58c69'); b.add('stone', xf(cbox(0.38, 0.26, 0.38, { r }), 12, 0, z), '#d9cdbb'); b.add('wood', xf(cbox(0.3, 0.09, 0.3, { r }), 12, 1.48, z), '#caa27c'); }
  if (!open) { let z = 3.16; while (z < 5.85) { const w = 0.2 + r() * 0.08; b.add('wood', beamTo([12, 0.04, z + w / 2], [12 + (r() - 0.5) * 0.05, 0.95 + r() * 0.16, z + w / 2 + (r() - 0.5) * 0.04], w - 0.02, 0.05, { r, seg: 1 }), vary('#9c7a63', 0.18, r)); z += w; } b.add('wood', beamTo([11.93, 0.3, 3.1], [11.93, 0.86, 5.9], 0.05, 0.18, { r }), '#c79d78'); b.add('wood', beamTo([11.92, 0.86, 3.1], [11.92, 0.34, 5.9], 0.05, 0.17, { r }), '#b98f6c'); } else b.add('stone', xf(cbox(0.5, 0.045, 3, { r, wob: 0.02 }), 12, -0.015, 4.5), '#d8ccb8'); }
/** Back wing: big tiled roof with dormers rising behind the north wall, chimney, ivy, west eave. */
export const CHIMNEY = V(1.45, 6.75, -1.1);
export function roofs(b, season) {
  const r = rng('roofs'), x0 = -0.7, x1 = 12.5, W = x1 - x0; b.at(x0, 3.56, -0.36, 0, () => { tiles(b, W, 3.1, 2.35, { r, color: '#ffffff', alt: '#8fb0a4', skip: (x, t, q) => (x > 1.55 && x < 2.75 && t < 0.42) || (t < 0.45 && t > 0.0 && (Math.abs(x - 5.5) < 0.55 || Math.abs(x - 9.9) < 0.55)) }); const G = new Geo(); G.quad([0, -0.06, 0], [W, -0.06, 0], [W, 2.29, -3.1], [0, 2.29, -3.1], [[0, 0], [W, 0], [W, 3.9], [0, 3.9]], [0.4, 0.3, 0.3]); b.add('wood', G); });
  b.add('wood', beamTo([x0 - 0.05, 3.5, -0.4], [x1 + 0.05, 3.5, -0.4], 0.12, 0.2, { r, wob: 0.03 }), '#9b775c'); for (let x = x0; x < x1; x += 0.36) b.add('roof', xf(cbox(0.36, 0.14, 0.26, { r, c: 0.05 }), x + 0.18, 5.93, -3.45), vary('#e8c0ae', 0.14, r));
  for (const x of [x0 - 0.04, x1 + 0.04]) b.add('wood', beamTo([x, 3.5, -0.2], [x, 5.98, -3.5], 0.1, 0.26, { r, wob: 0.03 }), '#b08a69');
  // dormers
  for (const x of [4.8, 9.2]) b.at(x, 3.62, -0.42, 0, () => { const G = new Geo(); G.quad([-0.55, 0, 0], [0.55, 0, 0], [0.55, 0.92, 0], [-0.55, 0.92, 0], [[0, 0], [1.1, 0], [1.1, 0.92], [0, 0.92]], [1.05, 1, 0.95]); G.tri([-0.62, 0.9, 0], [0.62, 0.9, 0], [0, 1.55, 0], [0, 0.9], [1.2, 0.9], [0.6, 1.5], [0.95, 0.9, 0.85]); for (const s of [-1, 1]) G.quad(...(s > 0 ? [[0.55, 0, 0], [0.55, 0, -1.6], [0.55, 0.95, -1.6], [0.55, 0.95, 0]] : [[-0.55, 0, -1.6], [-0.55, 0, 0], [-0.55, 0.95, 0], [-0.55, 0.95, -1.6]]), [[0, 0], [1.6, 0], [1.6, 0.95], [0, 0.95]], [0.85, 0.82, 0.85]); b.add('plaster', G);
    b.at(0, 0.16, 0.02, 0, () => houseWindow(b, 0.62, 0.68, { r, shut: '#5a9a8c', season })); for (const s of [-1, 1]) { b.add('wood', beamTo([s * 0.56, 0, 0.04], [s * 0.56, 0.95, 0.04], 0.1, 0.12, { r }), frame); b.add('wood', beamTo([s * 0.86, 0.74, 0.12], [0, 1.72, 0.12], 0.08, 0.13, { r }), frame); b.at(s * 0.86, 0.7, s > 0 ? 0.2 : -1.6, s * 1.571, () => tiles(b, 1.8, 0.86, 0.96, { r, tw: 0.3 })); } });
  // chimney stack
  b.at(1.45, 3.4, -0.85, 0, () => { for (let j = 0; j < 12; j++) for (const [sx, sz, ry] of [[0, 0.36, 0], [0.42, 0, 1.571], [-0.42, 0, 1.571]]) for (let i = 0; i < 2; i++) b.add('stone', xf(rock(0.44, 0.245, 0.2, { r, round: 0.25, wob: 0.06 }), sx + (ry ? 0 : (i - 0.5) * 0.42 + (j % 2 ? 0.05 : -0.05)), 0.12 + j * 0.235, sz + (ry ? (i - 0.5) * 0.36 : 0), 0, ry, 0), vary(j % 3 ? '#cbbca8' : '#c49a86', 0.16, r)); b.add('stone', xf(cbox(1.1, 0.16, 0.96, { r, c: 0.04, wob: 0.03 }), 0, 2.86, 0), '#d8cab4'); for (const s of [-0.24, 0.24]) b.add('vc', xf(lathe([[0.13, 0], [0.15, 0.05], [0.12, 0.1], [0.105, 0.34], [0.14, 0.38], [0.12, 0.42], [0.09, 0.4]], 10), s, 3.0, 0), vary(C.terra, 0.1, r)); });
  // west eave: three rows of tile sloping outward
  b.at(-0.9, 3.24, -0.45, -1.571, () => tiles(b, 9.9, 0.66, 0.32, { r }));
  // moss + ivy spilling over the wall heads
  const G = new Geo();
  for (const [x, w, d] of [[-0.3, 1.0, 0.5], [2.9, 1.3, 0.5], [6.6, 1.0, 0.35], [10.9, 1.7, 0.8]]) { for (let i = 0; i < 26 * w; i++) { const q = V(x + r() * w, 3.56 + r() * 0.12, -0.25 + r() * 0.3); ivy(G, r, q, V(1, 0, 0), V(0, 1, 0), V(0, 0.7, 0.7), 0.05, 0.01, season, { dens: 2000 }); } hang(G, r, x + w / 2, 3.58, 0.13, Math.round(6 * w), d, season, { w: 0.5, wind: 0.05 }); }
  for (const [z, w, d] of [[-0.2, 1.1, 0.7], [3.6, 0.9, 0.4], [8.2, 1.1, 0.8]]) { for (let i = 0; i < 26 * w; i++) ivy(G, r, V(-0.3 + r() * 0.35, 3.56 + r() * 0.12, z + r() * w), V(1, 0, 0), V(0, 1, 0), V(0.7, 0.7, 0), 0.05, 0.01, season, { dens: 2000 }); hang(G, r, 0.12, 3.58, z + w / 2, Math.round(6 * w), d, season, { ry: 1.2, w: 0.5, wind: 0.05 }); }
  ivy(G, r, V(8.0, 3.7, -0.4), V(1, 0, 0), V(0, 0.6, -0.8), V(0, 0.8, 0.6), 3.2, 1.6, season, { dens: 34, shape: (a, c, q) => c < 0.25 + 0.6 * Math.sin(a * 3.1) * (0.6 + q() * 0.6) }); ivy(G, r, V(-0.7, 3.7, -0.4), V(1, 0, 0), V(0, 0.6, -0.8), V(0, 0.8, 0.6), 1.6, 1.9, season, { dens: 34, shape: (a, c, q) => c < 0.9 - a * (0.6 + q() * 0.5) });
  // ivy on the west wall end and posts
  ivy(G, r, V(-0.44, 0, 9.36), V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), 0.6, 3.5, season, { dens: 60, shape: (a, c, q) => q() < 0.9 - c * 0.35 }); ivy(G, r, V(11.95, 0, 0.12), V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), 0.4, 3.4, season, { dens: 45, shape: (a, c, q) => q() < 0.9 - c * 0.5 }); b.add('leaf', G);
}
/** Floor with worn paths and baked contact shade. */
export function floorGeo(b, mat, x0, z0, w, d, y, { walls = [1, 1, 0, 0], c = [1, 1, 1], cell = 0.5 } = {}) { const G = new Geo(), nx = Math.round(w / cell), nz = Math.round(d / cell), k = (x, z) => { const s = 1 - 0.42 * walls[0] * Math.exp(-(x - x0) * 2.2) - 0.42 * walls[1] * Math.exp(-(z - z0) * 2.2) - 0.25 * walls[2] * Math.exp(-(x0 + w - x) * 3) - 0.25 * walls[3] * Math.exp(-(z0 + d - z) * 3); return c.map((v) => v * s); }; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + i * w / nx, e = x0 + (i + 1) * w / nx, f = z0 + j * d / nz, g = z0 + (j + 1) * d / nz; G.quad([a, y, g], [e, y, g], [e, y, f], [a, y, f], [[a, -g], [e, -g], [e, -f], [a, -f]], [k(a, g), k(e, g), k(e, f), k(a, f)], [0, 1, 0]); } b.add(mat, G); }
