// Bodies and wardrobes: smooth lofts sharing one skeleton; clothes are offset shells with real hems, plus painted detail.
import { hor, sag, smooth, lerp, clamp, norm } from './geo.js';
import { B } from './rig.js';
import { Seat } from './seat.js';
import * as C from './cloth.js';
const { shade, mixc, RECT, INK } = C, PI = Math.PI, FRONT = PI / 2;
const spline = (P, t) => { const f = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, g = (q) => P[clamp(q, 0, P.length - 1)]; return [0, 1, 2].map((j) => { const a = g(i - 1)[j], b = g(i)[j], c = g(i + 1)[j], d = g(i + 2)[j]; return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k); }); };
const interp = (tab, y) => { // smooth interpolation of [y,...values] rows (descending y)
  if (y >= tab[0][0]) return tab[0].slice(1); for (let i = 0; i < tab.length - 1; i++) if (y >= tab[i + 1][0]) { let t = (tab[i][0] - y) / (tab[i][0] - tab[i + 1][0]); t = t * t * (3 - 2 * t) * 0.5 + t * 0.5; return tab[i].slice(1).map((v, j) => lerp(v, tab[i + 1][j + 1], t)); } return tab.at(-1).slice(1);
};

/** the inside of a garment: its own colour deep in shadow */
const lining = (c) => mixc(c, '#33242f', 0.72);
export class BodyKit {
  constructor(b, d, look, cloth) {
    this.b = b; this.d = d; this.look = look; this.cloth = cloth; const zf = (d.sw / 0.168) ** 0.55, be = d.belly, g = d.g; this.zf = zf; this.dyn = {}; this.k = d.H / 1.7;
    const fem = ['dress', 'pinafore'].includes(look.outfit.style) ? 0.012 : 0; this.fem = fem;
    this.prof = [ // y, half width, front z, back z
      [d.neckY + 0.012, 0.052 * g ** 0.5, 0.036, -0.066], [d.neckY - 0.012, 0.082 * zf, 0.056 * zf, -0.078 * zf], [d.shY + 0.018, d.sw * 0.56, 0.075 * zf, -0.088 * zf], [d.shY + 0.002, d.sw * 0.8, 0.086 * zf + be * 0.06, -0.094 * zf], [d.shY - 0.03, d.sw * 0.95, 0.1 * zf + be * 0.22, -0.099 * zf],
      [lerp(d.shY, d.spineY, 0.38), d.sw * 0.86 + be * 0.08, 0.116 * zf + fem + be * 0.66, -0.1 * zf], [d.spineY + 0.02, d.hw * (fem ? 0.84 : 0.95) + be * 0.42, 0.098 * zf + be * 0.98, -0.082 * zf], [d.hipsY, d.hw * 1.06 + be * 0.34, 0.102 * zf + be * 0.9, -0.106 * zf], [d.hipY - 0.05, d.hw * 1.08, 0.098 * zf + be * 0.4, -0.112 * zf],
    ];
    // seated, a belly settles back and out instead of reaching through the table
    if (be > 0.03) b.sitAll = (p, tor) => { if (p[2] <= 0 || tor < 0.02) return p; const y = clamp(p[1], d.hipY - 0.05, d.neckY), f = interp(this.prof, y)[1], bump = f - lerp(0.1, 0.116, smooth(d.hipsY, d.chestY, y)) * zf, low = smooth(d.hipY + 0.19, d.hipY + 0.05, p[1]), q = lerp(1, (f - Math.max(0, bump) * lerp(0.26, 0, low)) / f, tor), B1 = smooth(0, 0.1, bump) * tor; return [p[0] * (1 + 0.07 * B1), p[1] - 0.03 * B1 * smooth(d.hipY - 0.02, d.hipY + 0.12, p[1]), p[2] * q]; }; // it sinks onto the lap: full below the table top, slimmer where the table edge is
    const pal = ['#4b4f63', '#6a4a3c', '#57604a', '#7a6248', '#574458'], bo = ['#8a4a3a', '#6b4030', '#4f3b46', '#9a623c', '#5b4a3a'], s = look.seed | 0;
    this.trouser = pal[s % 5]; this.boot = bo[(s >> 3) % 5]; this.skin = look.skin; this.angs = b.detail ? 26 : be > 0.04 ? 16 : 13;
  }
  /** heights between shoulders and waist; a belly gets more of them so it reads as round, not as a wedge */
  trunk(o) { const d = this.d, y = (t) => lerp(d.shY, d.spineY, t); return d.belly > 0.04 ? [y(0.3), y(0.6), y(0.84), d.spineY - 0.01] : [y(0.42), d.spineY + o]; }
  // --- weights ---
  wTor = (p) => {
    const d = this.d, y = p[1], a = smooth(d.spineY - 0.07, d.spineY + 0.05, y), b = smooth(d.chestY - 0.08, d.chestY + 0.06, y), n = smooth(d.neckY - 0.012, d.neckY + 0.03, y), c = smooth(d.sw * 0.4, d.sw, Math.abs(p[0])) * smooth(d.chestY + 0.02, d.shY, y) * 0.7;
    return [0, 1 - a, 1, a * (1 - b), 2, a * b * (1 - n) * (1 - c), 3, n, p[0] > 0 ? B.clavL : B.clavR, a * b * (1 - n) * c];
  };
  /** garments over the legs; sway = secondary motion share */
  /** cloth over the legs when seated: flat on the thighs, flat on the seat, sides draped */
  sitMap = (p) => { const d = this.d; if (p[1] > d.hipY + 0.02) return p; const k = smooth(d.hipY + 0.02, d.hipY - 0.1, p[1]), g = d.g, zf = 0.1 * g, zb = -0.088 * g, X = d.legX + 0.1 * g, ax = Math.abs(p[0]); const z = p[2] > zf ? zf + Math.min(0.03, (p[2] - zf) * 0.22) : p[2] < zb ? zb + (p[2] - zb) * 0.06 : p[2], x = ax > X ? X + (ax - X) * 0.35 : ax; return [lerp(p[0], Math.sign(p[0]) * x, k), p[1], lerp(p[2], z, k)]; };
  wGar = (sway = 0.18, hard = 1) => (p) => {
    const d = this.d; if (p[1] > d.hipY + d.T * 0.12) return this.wTor(p);
    const k = smooth(d.hipY + d.T * 0.1, d.hipY - (d.hipY - d.kneeY) * 0.45, p[1]) * hard * (1 - Math.min(0.75, d.belly * 4) * smooth(0.09, 0.12 + d.belly * 0.7, p[2])), f = smooth(-0.075, 0.075, p[0]), kn = smooth(d.kneeY + 0.06, d.kneeY - 0.09, p[1]) * 0.8, s = sway * 0.55 * smooth(d.hipY, d.kneeY, p[1]);
    const L = k * f * (1 - s), R = k * (1 - f) * (1 - s); return kn > 0.02 ? [B.sway, s * k + 1 - k, B.legL, L * (1 - kn), B.legR, R * (1 - kn), f > 0.5 ? B.shinL : B.shinR, kn * k * (1 - s)] : [0, 1 - k, B.sway, s * k, B.legL, L, B.legR, R];
  };
  /** one soft panel over both thighs: it is pushed by whichever leg leads, the rest follows on the swing bone and lags behind */
  wApron = (y1) => (p) => { const d = this.d; if (p[1] > d.hipY + d.T * 0.12) return this.wTor(p); const k = smooth(d.hipY + d.T * 0.1, lerp(d.hipY, y1, 0.7), p[1]), low = smooth(d.kneeY + 0.14, y1, p[1]), leg = k * (0.62 + 0.36 * smooth(0.06, 0, d.belly) - (0.1 + d.belly) * low), x = Math.max(0.055, d.legX * 1.1), f = smooth(-x, x, p[0]); return [0, 1 - k, B.sway, k - leg, B.legL, leg * f, B.legR, leg * (1 - f)]; };
  wArm = (s, o = 0) => (p, t, j, l) => { const d = this.d, S = this.sh(s), al = l ?? Math.hypot(p[0] - S[0], p[1] - S[1]) * Math.sign((p[0] - S[0]) * d.dirL[0] * (s ? -1 : 1) + (p[1] - S[1]) * d.dirL[1]), k = s * 7, a = smooth(-0.07, 0.05, al), e = smooth(d.U - 0.045, d.U + 0.045, al), h = smooth(d.arm - 0.012, d.arm + 0.018, al) * (o ? 0 : 1); return [B.clavL + k, 1 - a, B.upL + k, a * (1 - e), B.foreL + k, a * e * (1 - h), B.handL + k, h]; };
  sh(s) { const d = this.d; return [d.sw * 0.92 * (s ? -1 : 1), d.shY - d.g * 0.034, 0]; }
  /** cloth below the waist falls straight from the belly instead of tucking back in under it */
  hang(y, q = 0, o) { const d = this.d, g = this.ring(Math.max(y, d.hipY - 0.05), q, o); g.c[1] = y; if (d.belly > 0.04 && y < d.hipsY) { const H = interp(this.prof, d.hipsY), t = smooth(d.hipsY, d.hipY - 0.22, y), f = Math.max(g.c[2] + g.v[2], H[1] + q - d.belly * 0.55 * t * t), b = g.c[2] - g.v[2]; g.c[2] = (f + b) / 2; g.v[2] = (f - b) / 2; g.u[0] = Math.max(g.u[0], H[0] + q - d.belly * 0.16 * t); g.e = 2.05; } return g; }
  /** torso ring sampled at height y, inflated by q */
  ring(y, q = 0, o = {}) { const [w, f, b] = interp(this.prof, y); return hor(y, w + q, f + q, b - q, { e: this.d.belly > 0.04 ? 2.25 - 0.2 * smooth(this.d.shY, this.d.chestY, y) : 2.25, ...o }); }
  rings(ys, q, o) { return ys.map((y) => this.ring(y, typeof q === 'function' ? q(y) : q, o)); }
  armRing(s, l, rz, rn, o = {}) { const S = this.sh(s), [dx, dy] = this.d.dirL, m = s ? -1 : 1, n = o.off || 0, nx = -dy * m, ny = dx; return { c: [S[0] + dx * l * m + nx * n, S[1] + dy * l + ny * n - (o.dy || 0), o.z || 0], u: [0, 0, rz * (s ? 1 : -1)], v: [nx * rn, ny * rn, 0], e: 2, ...o }; }
  // --- anatomy ---
  _neck() { const d = this.d, r = 0.043 * d.g ** 0.6; this.b.loft([hor(d.neckY - 0.03, r * 1.3, 0.04, -0.075), hor(d.neckY + 0.012, r, 0.034, -0.06), hor(d.chinY + 0.02, r * 0.95, 0.034, -0.064), hor(d.chinY + d.hd * 0.16, r * 0.95, 0.03, -0.07)], { seg: 10, sub: 1, col: this.skin, w: (p) => { const n = smooth(d.neckY - 0.02, d.neckY + 0.02, p[1]), h = smooth(d.chinY - 0.01, d.chinY + 0.04, p[1]); return [2, 1 - n, 3, n * (1 - h), 4, h]; } }); }
  torso(o) { // {col, q, y1 (hem height), flare, rowCols, hemCol, top}
    const d = this.d, y1 = o.y1 ?? d.hipY + d.T * 0.15, q = o.q ?? 0.008, top = o.top ?? d.neckY + 0.006, ys = [top, d.neckY - 0.014, d.shY + 0.016, d.shY - 0.004, d.shY - 0.036, ...this.trunk(0.03)].filter((y) => y <= top);
    const rr = this.rings(ys, q); if (y1 < d.spineY) { if (y1 < d.hipsY - 0.04) rr.push(this.ring(d.hipsY, q + (o.flare || 0) * 0.35)); if (d.belly > 0.04 && y1 < d.hipsY - 0.05) rr.push(this.hang(lerp(d.hipsY, y1, 0.5), q + (o.flare || 0) * 0.7)); if (o.hemCol) rr.push(this.hang(y1 + (o.hemH || 0.03), q + (o.flare || 0) * 0.95, { col: o.hemCol, hard: 1 })); rr.push(this.hang(y1, q + (o.flare || 0))); }
    const n = rr.length; rr.forEach((r) => (r.col ??= null)); if (o.hemCol) rr[n - 1].col = o.hemCol;
    this.b.easy(() => this.b.loft(rr, { seg: this.angs, sub: 2, col: o.col, w: o.w || this.wGar(0, 0.85), sit: this.sitMap, rect: o.rect === undefined ? RECT.TOR : o.rect, capA: 'flat', lipB: 0.014, lipCol: y1 < d.hipsY - 0.05 ? lining(o.hemCol || o.col) : undefined, mod: o.mod })); if (y1 < d.hipsY - 0.05 && !o.w) this.lapHem(y1, 0);
    const c = this.circ(d.chestY, q); if (o.paint) this.cloth.on('TOR', c, top - y1, (g, W, H, r) => o.paint(g, W, H, r)); return { W: c, H: top - y1 };
  }
  circ(y, q = 0) { const [w, f, b] = interp(this.prof, y); return PI * 2 * Math.sqrt(((w + q) ** 2 + ((f - b) / 2 + q) ** 2) / 2); }
  /** flared skirt / coat tail / tunic skirt */
  skirt({ y0, y1, flare = 0.12, col, hemCol, hemH = 0.05, pleats = 0, depth = 0.012, q = 0.014, paint, rect = RECT.SKR, sway = 0.25, arc, mis = 0, zk = 0.8 }) {
    this.sk = { y0, y1, flare, q, zk }; const d = this.d, n = 5, rr = [], v0 = this.b.n, at = (t) => { const y = lerp(y0, y1, t), base = y1 < d.kneeY + 0.06 ? this.ring(Math.max(y, d.hipY - 0.05), q) : this.hang(y, q), k = flare * (t ** 0.8); return hor(y, base.u[0] + k, base.c[2] + base.v[2] + k * zk, base.c[2] - base.v[2] - k * zk, { e: 2.1 }); };
    for (let i = 0; i <= n; i++) rr.push(at(i / n)); if (hemCol) { const h = 1 - hemH / (y0 - y1); rr.splice(n, 0, at(h)); if (rr[n].c[1] > rr[n - 1].c[1]) rr.splice(n - 1, 1); const i = rr.length - 2; rr[i].col = hemCol; rr[i].hard = 1; rr[i + 1].col = hemCol; }
    const mod = pleats ? (a, t) => 1 + Math.cos(a * pleats + mis) * depth * 6 * (t ** 1.3) : undefined, W = this.circ(d.hipY, q + flare * 0.5);
    if (paint) this.cloth.on('SKR', W, y0 - y1, paint);
    if (arc) this.b.shell(rr, { arc, seg: 16, sub: 1, col, w: this.wGar(sway), rect, sit: this.sitMap, mod: pleats ? (a, t) => Math.cos(a * pleats + mis) * depth * (t ** 1.3) : undefined, lipA: null }); else this.b.loft(rr, { seg: pleats ? Math.max(20, Math.min(this.b.detail ? 30 : 22, pleats * 3)) : 20, sub: 1, col, w: this.wGar(sway), rect, mod, sit: y1 > d.kneeY - 0.1 ? (p, t) => { const q = this.sitMap(p); if (t < 0.999) return q[1] > d.kneeY + 0.1 ? q : [q[0] * 1.04, q[1], q[2] > 0 ? q[2] + 0.016 : q[2]]; return [q[0] * 0.45, q[1] + 0.03, q[2] * 0.2]; } : this.sitMap, capA: 'flat', lipB: 0.02, lipCol: lining(col) });
    if (!arc) { this.lapHem(y1, hemCol ? hemH : 0); this.sk.v = [v0, this.b.n]; }
  }
  /** an apron on a chair lies on the seated skirt, not through it */
  lapOver(from) {
    if (!this.sk?.v) return; const b = this.b, d = this.d, seat = (this.seat ||= new Seat(d)), w = (v) => [0, 1, 2, 3].flatMap((k) => [b.si[v * 4 + k], b.sw[v * 4 + k]]), now = (v) => seat.at(b.sit.get(v) || b.pos.slice(v * 3, v * 3 + 3), w(v)), memo = new Map(), at = (v) => { let q = memo.get(v); if (!q) memo.set(v, (q = now(v))); return q; }, knee = seat.rig.pos[B.shinL];
    const S = b.surface(...this.sk.v).map(([a, c, e]) => { const A = at(a), C = at(c), E = at(e); return [a, c, e, ...A, C[0] - A[0], C[1] - A[1], C[2] - A[2], E[0] - A[0], E[1] - A[1], E[2] - A[2]]; });
    for (let v = from; v < b.n; v++) { if (b.pos[v * 3 + 1] > d.hipsY) continue; const q = now(v), o = [q[0], knee.y, clamp(q[2] - 0.1, 0.02, knee.z - 0.03)], n = norm([0, Math.max(0.05, q[1] - o[1]), q[2] - o[2]]), h = b.hit(S, o, n, 0.6); if (!h) continue; const p = seat.back([0, 1, 2].map((j) => o[j] + n[j] * (h.t + 0.012)), w(v)); if (p) b.sit.set(v, p); }
  }
  /** on a chair the hem keeps its width: it is shaped where it will lie, hanging from the row above it, and the lining closes in around the legs */
  lapHem(y1, h) {
    const b = this.b, R = b.rowAt.slice(), d = this.d, seat = (this.seat ||= new Seat(d)), w = (v) => [0, 1, 2, 3].flatMap((k) => [b.si[v * 4 + k], b.sw[v * 4 + k]]), now = (v) => seat.at(b.sit.get(v) || b.pos.slice(v * 3, v * 3 + 3), w(v)), put = (v, q) => { const p = seat.back(q, w(v)); if (p) b.sit.set(v, p); };
    const knee = seat.rig.pos[B.shinL], lip = R.pop(), C = lip.C, yOf = (r) => b.pos[r.start * 3 + 1], at = (r) => Array.from({ length: C }, (_, j) => now(r.start + j)); if (y1 < d.kneeY - 0.12) { const H = at(R.at(-1)), m = [0, 1, 2].map((k) => H.reduce((a, q) => a + q[k] / C, 0)); H.forEach((q, j) => put(lip.start + j, m.map((v, k) => lerp(v, q[k], 0.12)))); return; } // long robes hang by themselves, only the lining closes
    const y0 = yOf(R.at(-1)), hem = R.filter((r) => Math.abs(yOf(r) - y0) < 1e-3), rest = R.slice(0, -hem.length), yb = yOf(rest.at(-1)), band = rest.filter((r) => Math.abs(yOf(r) - yb) < 1e-3), over = rest.slice(0, -band.length);
    const lapY = (x, z) => lerp(seat.hipY, knee.y, clamp(z / knee.z)) + 0.1 * d.g * Math.sqrt(Math.max(0.02, 1 - (Math.max(0, Math.abs(x) - Math.abs(knee.x)) / (0.12 * d.g)) ** 2)); // top of the thighs: the cloth in between lies on it
    let zF = knee.z + 0.075 * d.g, xF = Math.abs(knee.x) + 0.095 * d.g;
    for (const r of over) for (let j = 0; j < C; j++) { const v = r.start + j, p1 = b.pos[v * 3 + 1]; if (p1 > d.hipY + 0.1 || b.pos[v * 3 + 2] < 0.02) continue; const q = now(v), y = lapY(q[0], q[2]); if (d.belly > 0.04) { zF = Math.max(zF, q[2] - 0.012); xF = Math.max(xF, Math.abs(q[0]) * 0.94); } if (p1 < d.hipY && q[2] > 0.06 && Math.abs(q[0]) < Math.abs(knee.x) + 0.11 * d.g && q[1] < y) { q[1] = lerp(q[1], y, smooth(0.06, 0.14, q[2])); put(v, q); } }
    const T = at(band.at(-1)), mid = [0, 0, 0], L = h || 0.04; T.forEach((q) => q.forEach((x, k) => (mid[k] += x / C)));
    for (let j = 0; j < C; j++) {
      const q = T[j], fr = smooth(-0.1 * d.g, 0.1 * d.g, b.pos[(band[0].start + j) * 3 + 2]), front = fr, side = Math.min(1, Math.abs(q[0]) / (Math.abs(knee.x) + 0.085 * d.g)), f = fr * smooth(Math.min(knee.z, zF - 0.06) - 0.14 * d.g, Math.min(knee.z, zF - 0.06), q[2]), y = knee.y + 0.1 * d.g * Math.sqrt(1 - 0.6 * side ** 4);
      q[1] = lerp(q[1], Math.min(q[1], y), f); q[2] = lerp(Math.min(q[2], lerp(knee.z * 0.6, 9, fr)), d.belly > 0.04 ? Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(q[0]) / xF) ** 2.4)) * (zF - mid[2]) + mid[2] : Math.min(q[2], zF), f); q[0] = lerp(q[0], Math.sign(q[0]) * Math.min(Math.abs(q[0]), xF), f); const yh = Math.max(q[1] - L, lerp(seat.hipY - 0.1 * d.g, knee.y + 0.02 * d.g - L, front)); q[1] = Math.max(q[1], yh + L); for (const r of band) put(r.start + j, q); over.slice().reverse().forEach((r, i) => { const v = r.start + j; if (b.pos[v * 3 + 1] > d.hipY) return; const p = now(v), lo = q[1] + 0.02 * (i + 1); if (p[1] < lo) put(v, [p[0], lo, p[2]]); }); // no fold hangs below the hem
      const out = [q[0] * (1 + 0.02 * front), yh, q[2] + 0.006 * front]; for (const r of hem) put(r.start + j, out);
      put(lip.start + j, [q[0] * 0.1, knee.y + 0.015, lerp(mid[2], q[2], 0.1)]); // a flat dark lining closes the opening around the legs
    }
  }
  /** legs: kind trousers|breeches|shorts|tights */
  legs(o) { this.b.easy(() => this._legs(o)); }
  feet(o) { this.b.easy(() => this._feet(o)); }
  arms(o) { this.b.easy(() => this._arms(o)); }
  _legs({ kind = 'trousers', col, loose = 0.94, tuck, under, paint, cuffCol, cover, boot }) {
    const d = this.d, g = d.g * (d.hipY / 0.8) ** 0.35, hi = d.hipY, kn = d.kneeY, an = d.ank, tight = kind === 'tights', r = (t, x) => (tight ? t : x * loose) * g;
    const hide = cover === undefined ? undefined : (p) => { const k = smooth(cover + 0.0, cover + 0.05, p[1]) * 0.34; if (k < 0.01) return p; const x = d.legX * Math.sign(p[0]); return [lerp(p[0], x, k), p[1], p[2] * (1 - k)]; };
    const yW = d.hipY + d.T * 0.15, belt = shade(col, -0.3); this.b.loft([...(tuck ? [this.ring(yW + 0.016, 0.01, { col: belt, hard: 1 }), this.ring(yW - 0.012, 0.011, { hard: 1 }), this.ring(d.hipsY - 0.01, 0.01)] : [this.ring(d.hipsY, -0.012)]), this.ring(hi - 0.04, tuck ? 0.004 : -0.01), hor(hi - 0.085 * this.k, d.hw * 0.72, 0.06 * this.zf, -0.075 * this.zf, { e: 2.4 })], { seg: tuck ? this.angs : this.b.detail ? 16 : 12, sub: tuck ? 1 : 2, col, w: this.wGar(0, 0.55), capA: 'flat', bulge: 0.35 });
    const end = kind === 'shorts' ? kn + 0.03 : kind === 'breeches' ? kn - 0.055 : an + 0.05;
    for (let s = 0; s < 2; s++) {
      const m = s ? -1 : 1, x = d.legX * m, R = (y, w, f, b, o) => hor(y, w, f, b, { x: x + (o?.dx || 0) * m, e: 2, ...o }), rr = [R(hi + 0.03, r(0.058, 0.068), r(0.062, 0.072), -r(0.07, 0.082)), R(hi - 0.09, r(0.062, 0.08), r(0.064, 0.082), -r(0.07, 0.09), { dx: 0.004 }), R(lerp(hi, kn, 0.62), r(0.052, 0.074), r(0.056, 0.076), -r(0.054, 0.076), { dx: 0.004 })];
      if (kind === 'shorts') rr.push(R(end + 0.03, 0.083 * g * loose, 0.084 * g * loose, -0.086 * g * loose, { col: cuffCol || col, hard: 1 }), R(end, 0.086 * g * loose, 0.087 * g * loose, -0.088 * g * loose, { col: cuffCol || col }));
      else { rr.push(R(kn, r(0.043, 0.066), r(0.05, 0.072), -r(0.044, 0.068))); if (kind === 'breeches') rr.push(R(kn - 0.03, 0.073 * g, 0.076 * g, -0.076 * g), R(end, 0.047 * g, 0.05 * g, -0.052 * g)); else rr.push(R(lerp(kn, an, 0.35), r(0.043, boot ? 0.05 : 0.068), r(0.04, boot ? 0.046 : 0.068), -r(0.053, boot ? 0.056 : 0.07)), R(lerp(kn, an, 0.72), r(0.033, boot ? 0.036 : 0.078), r(0.034, boot ? 0.036 : 0.076), -r(0.038, boot ? 0.04 : 0.076)), R(end, r(0.03, boot ? 0.034 : 0.05), r(0.032, boot ? 0.034 : 0.05), -r(0.034, boot ? 0.038 : 0.054))); }
      const w = (p) => { const a = smooth(hi + 0.05, hi - 0.05, p[1]), k = smooth(kn + 0.05, kn - 0.05, p[1]); return [0, 1 - a, B.legL + s * 4, a * (1 - k), B.shinL + s * 4, a * k]; };
      this.b.loft(rr, { seg: this.b.detail ? 16 : 9, sub: kind === 'trousers' || tight ? 2 : 1, col, w, sit: hide, rect: tight ? undefined : RECT.LEG, lipB: kind === 'shorts' ? 0.016 : 0, capB: kind === 'shorts' ? undefined : null });
      if (kind !== 'trousers' && !tight) this.b.loft([R(kn + 0.09, 0.05 * g, 0.054 * g, -0.052 * g), R(kn, 0.043 * g, 0.049 * g, -0.043 * g), R(lerp(kn, an, 0.35), 0.042 * g, 0.038 * g, -0.054 * g), R(an + 0.03, 0.029 * g, 0.031 * g, -0.036 * g)], { seg: 10, sub: 1, col: under || this.skin, w });
    }
    if (kind === 'breeches') this.stocking = under || this.skin;
    if (!tight) this.cloth.on('LEG', 0.46 * g, hi - end, paint || ((G, W, H, rn) => { C.folds(G, W, H * 0.2, rn, 5, INK, { y0: 0, w: 0.01 }); for (let i = 0; i < 3; i++) { C.fold(G, W * (0.2 + 0.3 * i), H * 0.56, W * (0.36 + 0.3 * i), H * 0.6, 0.0, 0.01, INK, 0.3); C.fold(G, W * (0.1 + 0.3 * i), H * 0.86, W * (0.3 + 0.3 * i), H * 0.9, 0, 0.012, INK, 0.36); } }));
  }
  /** footwear built from sagittal sections: shaft, ankle, instep, toe */
  _feet({ kind = 'boot', col = this.boot, cuffCol, sole = '#3f2c2c', h }) {
    const d = this.d, F = d.foot, K = F / 0.25, a = d.ank, top = h ?? (kind === 'boot' ? a + 0.085 * K : kind === 'wellies' ? d.kneeY - 0.05 : kind === 'shoe' ? a + 0.012 : a), g = d.g ** 0.5, cc = cuffCol || shade(col, 0.16);
    for (let s = 0; s < 2; s++) {
      const x = d.legX * (s ? -1 : 1), f = s * 4, S = (z1, y1, z2, y2, w, o) => sag([z1 * K, y1 * K], [z2 * K, y2 * K], w * K, { x, e: 2.3, ...o }), yT = top / K, rr = [];
      if (kind === 'boot') rr.push(S(0.071, yT + 0.012, -0.08, yT + 0.006, 0.069 * g, { col: cc, hard: 1 }), S(0.07, yT - 0.034, -0.077, yT - 0.038, 0.069 * g, { col, hard: 1 }), S(0.05, 0.135, -0.062, 0.12, 0.047 * g)); else if (kind === 'wellies') rr.push(S(0.084, yT, -0.094, yT, 0.083 * g, { col: cc, hard: 1 }), S(0.082, yT - 0.03, -0.091, yT - 0.03, 0.08 * g, { col, hard: 1 }), S(0.05, 0.14, -0.064, 0.13, 0.05 * g)); else rr.push(S(0.04, yT, -0.056, yT, 0.04 * g));
      rr.push(S(0.062, 0.1, -0.076, 0.06, 0.047), S(0.085, 0.09, -0.078, 0.022, 0.05), S(0.108, 0.08, -0.03, 0.008, 0.054, { e: 2.6 }), S(0.14, 0.072, 0.06, 0.006, 0.06, { e: 2.6 }), S(0.17, 0.056, 0.12, 0.008, 0.058, { e: 2.5 }), S(0.185, 0.036, 0.165, 0.012, 0.04));
      const w = (p) => { const z = p[2] / K, y = p[1], sh = smooth(a - 0.015, a + 0.035, y) * smooth(0.12, 0.05, z), t = smooth(0.06, 0.1, z) * (1 - sh); return [B.shinL + f, sh, B.footL + f, 1 - sh - t, B.toeL + f, t]; };
      if (kind === 'shoe') this.b.loft([hor(a + 0.11 * K, 0.036 * g, 0.036 * g, -0.042 * g, { x }), hor(a + 0.045 * K, 0.034 * g, 0.035 * g, -0.041 * g, { x }), hor(a - 0.012, 0.036 * g, 0.036 * g, -0.046 * g, { x })], { seg: this.b.detail ? 10 : 6, sub: 1, col: this.stocking || '#e6d8bd', w, capA: 'flat', capB: null }); // sock, or the end of the stocking: the ankle stays joined when the foot rolls
      this.b.loft(rr, { seg: this.b.detail ? 14 : 7, sub: 2, col, w, capA: 'flat', bulge: 0.35 });
      // welt + heel
      const so = (y) => { const m = [[-0.082, 0.035], [-0.06, 0.049], [-0.01, 0.047], [0.05, 0.057], [0.1, 0.066], [0.15, 0.06], [0.186, 0.035]]; const L = m.map(([z, q]) => [x + q * K, y, z * K]), R = m.map(([z, q]) => [x - q * K, y, z * K]).reverse(); return [...L, ...R]; };
      this.b.tier = 2; this.b.grid([so(0.024 * K).map((p) => [lerp(p[0], x, 0.4), p[1], p[2] * 0.8]), so(0.024 * K), so(0.001)], { col: sole, w }); this.b.tier = 0;
    }
  }
  /** a round shoulder: rings of a half ball that ends with radius r at l along the arm */
  dome(s, l, r, o) { const L = l + 0.068 * this.d.g; return [0.2, 0.52, 0.86, 1.2, PI / 2].map((a) => this.armRing(s, l - L * Math.cos(a), r * Math.sin(a) ** 0.62, r * Math.sin(a) ** 0.62, { off: -0.013 * Math.cos(a), ...o })); }
  /** sleeve + bare forearm. len 0..1 of the arm */
  _arms({ from = 0, len = 1, col, cuff, cuffH = 0.035, loose = 1, puff = 0, wide = 0, roll = false, skin = this.skin, rowPaint, under, glove, gauntlet }) {
    const d = this.d, g = d.g, arm = d.arm, E = len * arm, K = d.arm / 0.52;
    for (let s = 0; s < 2; s++) {
      const R = (l, r, o) => this.armRing(s, l, r * (o?.zk || 1), r, o), rr = [], w = this.wArm(s);
      const b = (t) => lerp(0.056, 0.046, smooth(0, d.U, t)) * g * loose; const f = (t) => t < d.U ? b(t) : lerp(0.047, 0.038, (t - d.U) / d.F) * g * loose;
      if (puff) rr.push(...this.dome(s, 0.055 * K, (0.061 + puff * 1.05) * g), R(0.085 * K, (0.061 + puff) * g), R(0.12 * K, (0.059 + puff * 0.84) * g)); else rr.push(R(-0.05 * g, 0.044 * g, { off: -0.012 }), R(-0.022 * g, 0.056 * g, { off: -0.011 }), R(0.014, 0.061 * g, { off: -0.007 }), R(0.08 * K, 0.058 * g));
      if (wide) rr.push(R(E * 0.5, 0.064 * g + wide * 0.35, { dy: wide * 0.2 }), R(E * 0.8, 0.066 * g + wide * 0.8, { dy: wide * 0.55 }), R(E - cuffH, 0.064 * g + wide, { dy: wide * 0.7, col: cuff, hard: 1 }), R(E, 0.066 * g + wide, { dy: wide * 0.72, col: cuff }));
      else {
        for (const l of [...(this.b.detail ? [d.U * 0.55] : []), d.U - 0.04 * K, d.U + 0.03 * K, lerp(d.U, arm, 0.55), lerp(d.U, arm, 0.82)]) if (l < E - 0.05) rr.push(R(l, f(l) + puff * 0.4 * g + (l > d.U && loose > 1 ? 0.004 : 0)));
        const e = f(E) + puff * 0.4 * g; if (cuff) { rr.push(R(E - cuffH, e + (roll ? 0.01 : 0.006) * g, { col: cuff, hard: 1 }), R(E, e + (roll ? 0.01 : 0.003) * g, { col: cuff })); if (puff) { rr.at(-1).u = rr.at(-1).u.map((v) => v * 0.72); rr.at(-1).v = rr.at(-1).v.map((v) => v * 0.72); } } else rr.push(R(E, e));
      }
      if (from) { const S = this.sh(s), al = (r) => (r.c[0] - S[0]) * d.dirL[0] * (s ? -1 : 1) + (r.c[1] - S[1]) * d.dirL[1]; while (rr.length > 2 && al(rr[0]) < from * d.U) rr.shift(); }
      const full = puff || d.belly > 0.04; this.b.loft(rr, { seg: this.b.detail ? 16 : puff ? 14 : full ? 12 : 8, sub: this.b.detail ? 3 : 2, fine: full, col, w, rect: RECT.SLV, capA: 'round', lipB: 0.012 });
      const c = under || skin, u0 = Math.min(E - 0.04, arm - 0.05); if (len < 0.99 || wide) { const ks = [u0, d.U, lerp(d.U, arm, 0.4), arm + 0.012].filter((l, i) => i === 0 || l > u0 + 0.02); this.b.loft(ks.map((l) => R(l, (l < d.U ? 0.041 : lerp(0.038, 0.026, (l - d.U) / d.F)) * g)), { seg: this.b.detail ? 12 : 6, sub: 3, col: c, w, capA: 'flat', capB: 'flat' }); }
      if (gauntlet) this.b.loft([R(arm - 0.07 * K, 0.06 * g, { col: gauntlet, hard: 1 }), R(arm - 0.052 * K, 0.055 * g, { col: glove, hard: 1 }), R(arm - 0.015, 0.034 * g), R(arm + 0.02, 0.036 * g)], { seg: 8, sub: 1, col: glove, w, lipA: 0.012, capB: null });
      this.hand(s, glove || skin);
    }
    const H = E + 0.045; this.cloth.on('SLV', 0.34 * g * loose, H, (G, W, h, r) => { rowPaint?.(G, W, h, r); for (let i = 0; i < 4; i++) if (E > d.U * 0.9) { const y = d.U + 0.045 + (i % 2) * 0.02; C.fold(G, W * (i / 4 + 0.02), y - 0.012, W * (i / 4 + 0.2), y + 0.012 * (i % 2 ? 1 : -1), 0, 0.01, INK, 0.32); } if (E > arm * 0.8) for (let i = 0; i < 3; i++) C.fold(G, W * (i / 3 + 0.05), h - cuffH - 0.03, W * (i / 3 + 0.25), h - cuffH - 0.018, 0, 0.008, INK, 0.3); });
  }
  hand(s, col) { this.b.easy(() => this.b.at(1, () => this._hand(s, col)), 0); }
  _hand(s, col) {
    const d = this.d, h = d.hand, S = this.sh(s), m = s ? -1 : 1, [dx, dy] = d.dirL, W0 = [S[0] + dx * d.arm * m, S[1] + dy * d.arm], n = [dy * m, -dx * 1], k = s * 7, b = this.b; // n = palm normal (towards the body)
    const at = (l, z, q) => [W0[0] + dx * l * m + n[0] * q, W0[1] + dy * l + n[1] * q, z], ring = (l, z, q, rz, rn, o) => ({ c: at(l, z, q), u: [0, 0, rz], v: [n[0] * rn, n[1] * rn, 0], e: 2.4, ...o });
    b.loft([ring(-0.012, 0, 0, h * 0.17, h * 0.14), ring(h * 0.12, 0.002, 0, h * 0.22, h * 0.15), ring(h * 0.34, 0.002, 0.002, h * 0.29, h * 0.145), ring(h * 0.52, 0, 0.002, h * 0.27, h * 0.115)], { seg: b.detail ? 8 : 6, sub: 1, col, w: (p, t) => (t < 0.2 ? [B.foreL + k, 0.5, B.handL + k, 0.5] : [B.handL + k, 1]), bulge: 0.4 });
    const F = b.detail ? [[0.21, 0.42, 0.98], [0.072, 0.47, 1.06], [-0.068, 0.45, 1], [-0.2, 0.39, 0.86]] : [[0.185, 0.42, 1.25], [0, 0.47, 1.32], [-0.18, 0.41, 1.2]], r = h * 0.077;
    for (const [z, l, r1] of F) b.lock([at(h * 0.4, z * h, 0.001), at(h * 0.64, z * h * 1.05, 0.002), at(h * (0.5 + l * 0.6), z * h * 1.06, 0.006), at(h * (0.52 + l), z * h * 1.0, 0.016)], r * r1 * 1.02, r * r1, { n: b.detail ? 4 : 3, seg: b.detail ? 5 : 4, e: 2, under: 1, out: () => [n[0], n[1], 0], col, prof: (t) => (t > 0.98 ? 0.55 : 1 - t * 0.16), w: (p, t) => { const a = smooth(0.12, 0.34, t), c = smooth(0.5, 0.72, t); return [B.handL + k, 1 - a, B.f1L + k, a * (1 - c), B.f2L + k, a * c]; } });
    b.lock([at(h * 0.08, h * 0.12, 0.004), at(h * 0.26, h * 0.3, 0.012), at(h * 0.44, h * 0.42, 0.018), at(h * 0.58, h * 0.44, 0.024)], r * 1.25, r * 1.15, { n: b.detail ? 4 : 3, seg: b.detail ? 5 : 4, e: 2, under: 1, out: () => [n[0], n[1], 0], col, prof: (t) => (t > 0.98 ? 0.55 : 1 - t * 0.12), w: (p, t) => { const a = smooth(0.05, 0.4, t); return [B.handL + k, 1 - a, B.thL + k, a]; } });
  }
  // --- garment parts (small ones never reach the shadow map) ---
  collar(...a) { this.b.at(1, () => this._collar(...a)); }
  band(...a) { this.b.at(1, () => this._band(...a)); }
  strap(...a) { this.b.at(1, () => this._strap(...a)); }
  bow(...a) { this.b.at(1, () => this._bow(...a)); }
  scarf(...a) { this.b.at(1, () => this._scarf(...a)); }
  neck(...a) { this.b.at(2, () => this._neck(...a)); }
  blob(...a) { this.b.easy(() => this.b.at(1, () => this._blob(...a)), this.b.free === 2 ? 2 : 0); }
  buckle(...a) { this.b.at(1, () => this._buckle(...a)); }
  /** folded shirt collar with points */
  _collar({ col, h = 0.045, spread = 0.36, q = 0.012, drop = 0.03, seg = 12 }) {
    const d = this.d, k = this.k ** 0.5, y = d.neckY, r = 0.052 * d.g ** 0.5, A = [FRONT + spread * 0.35, FRONT + 2 * PI - spread * 0.35];
    this.b.shell([hor(y + 0.034 * k, r + q * 0.6, 0.04 + q, -0.072), hor(y + 0.03 * k, r + q + 0.006, 0.05 + q, -0.08), hor(y - h * k * 0.55, r + q + 0.032 * k, 0.07 * this.zf + q + 0.004, -0.094 * this.zf - 0.006)], { arc: A, seg, sub: 1, col, edge0: (t) => t * spread * 0.55, edge1: (t) => -t * spread * 0.55, drop: (s, t) => -drop * k * t * Math.max(0, 1 - Math.min(s, 1 - s) * 6), w: this.wTor, lipA: null });
  }
  /** a belt round a big belly sinks at the front */
  dip(y) { return this.d.belly > 0.04 ? this.d.belly * 0.3 : 0; }
  /** the cloth a flat piece of belt has to clear: at its corner and half way to the next ones */
  wrap(S, c, n, roomy) { const a = PI / this.angs, m = this.b.hit(S, c, n, 0.9); if (!m) return m; let u = 0; const at = (s) => { const C = Math.cos(s), D = Math.sin(s); return this.b.hit(S, c, [n[0] * C - n[2] * D, 0, n[0] * D + n[2] * C], 0.9)?.t; }; for (const s of [-a, a]) { const h = at(s), e = at(2 * s); if (roomy) { if (h && h < m.t * 1.12) u = Math.max(u, h / Math.cos(a) - m.t); } else if (h && e && Math.abs(e / m.t - 1) < 0.3) u = Math.max(u, h / Math.cos(a) - (m.t + e) / 2); } return { ...m, t: m.t + Math.min(u, roomy ? 0.04 : 0.02) }; }
  _band({ y, h = 0.04, col, q = 0.02, w, lift = 0.0105 }) {
    const D = this.dip(y), rr = [this.ring(y + h / 2, q - 0.004), this.ring(y + h / 4, q), this.ring(y - h / 4, q), this.ring(y - h / 2, q - 0.004)], o = { seg: this.angs, sub: 1, col, capA: null, lipA: 0.008, lipB: 0.008 }; if (!D) { this.b.loft(rr, { ...o, w: w || this.wGar(0, 0.8) }); return; }
    const S = this.cloths(), W = new Map(), key = (p) => p.map((v) => v.toFixed(5)).join(), xf = (p) => { // every point of the belt finds the cloth it presses on and moves with it
      const A = this.ring(p[1]), k = smooth(-0.02, A.c[2] + A.v[2], p[2]), y1 = p[1] - D * k, c = [0, y1, A.c[2]], n = norm([p[0], 0, p[2] - A.c[2]]), own = Math.hypot(p[0], p[2] - A.c[2]), base = this.ring(y1), a = Math.hypot(n[0] / base.u[0], n[2] / base.v[2]), H = this.wrap(S, c, n), up = own - Math.hypot(p[0] / (A.u[0] + q) * A.u[0], (p[2] - A.c[2]) / (A.v[2] + q) * A.v[2]), r = H ? H.t + up - q + lift : 1 / a + up * 0.6, P = [c[0] + n[0] * r, y1, c[2] + n[2] * r]; if (H && !w) W.set(key(P), H.w); return P; };
    this.b.loft(rr, { ...o, xf, sit: this.sitMap, w: (p) => W.get(key(p)) || (w || this.wGar(0, 0.8))(p) }); this.lapBand([h / 2 + 0.002, h / 2, h / 4, -h / 4, -h / 2, -h / 2 - 0.002], q);
  }
  /** seated, a belt stays one level hoop around the cloth as it lies then */
  lapBand(dy, q) {
    const b = this.b, R = b.rowAt.slice(), d = this.d, C = R[0].C, n = C - 1, seat = (this.seat ||= new Seat(d)), wt = (v) => [0, 1, 2, 3].flatMap((k) => [b.si[v * 4 + k], b.sw[v * 4 + k]]), now = (v) => seat.at(b.sit.get(v) || b.pos.slice(v * 3, v * 3 + 3), wt(v)), memo = new Map(), at = (v) => { let p = memo.get(v); if (!p) memo.set(v, (p = now(v))); return p; };
    const S = this.cloths(R[0].start).map(([a, c, e]) => { const A = at(a), D = at(c), E = at(e); return [a, c, e, ...A, D[0] - A[0], D[1] - A[1], D[2] - A[2], E[0] - A[0], E[1] - A[1], E[2] - A[2]]; }), M = Array.from({ length: n }, (_, j) => { const u = now(R[2].start + j), v = now(R[3].start + j); return u.map((x, k) => (x + v[k]) / 2); });
    const mz = M.reduce((s, p) => s + p[2], 0) / n, my = M.reduce((s, p) => s + p[1], 0) / n; let sz = 0, zz = 0; for (const p of M) { sz += (p[2] - mz) * (p[1] - my); zz += (p[2] - mz) ** 2; } const slope = clamp(sz / zz, -0.22, 0.22), dir = M.map((p) => norm([p[0], 0, p[2] - mz])), own = M.map((p) => Math.hypot(p[0], p[2] - mz));
    const at3 = [dy[1], 0, dy[4]].map((y) => dir.map((n0, j) => (this.wrap(S, [0, my + slope * n0[2] * own[j] + y, mz], n0, 1)?.t || own[j]) + 0.009)); for (let k = 1; k < 3; k++) at3[k] = at3[k].map((r, j) => clamp(r, at3[k - 1][j] - 0.02, at3[k - 1][j] + 0.045)); // each edge finds the cloth at its own height; where the skirt spreads over the lap the belt lies down on it
    const lift = (l) => l.map((r, j) => (l[(j + n - 1) % n] + 2 * r + l[(j + 1) % n]) / 4); const rad3 = at3.map((l) => { const s = lift(l); return s.map((r, j) => clamp(r, l[j] - 0.002, l[j] + 0.006)); });
    R.forEach((r, i) => { for (let j = 0; j < C; j++) { const k = j % n, t = (i < 2 ? rad3[0][k] : i > 3 ? rad3[2][k] : (rad3[1][k] + rad3[i === 2 ? 0 : 2][k]) / 2) + (i === 0 || i === 5 ? -0.012 : i === 1 || i === 4 ? -0.002 : 0), p = seat.back([dir[k][0] * t, my + slope * dir[k][2] * own[k] + dy[i], mz + dir[k][2] * t], wt(r.start + j)); if (p) b.sit.set(r.start + j, p); } });
  }
  /** small solid ornaments stuck to the torso surface at angle a, height y */
  stud(a, y, q, r, col, w) { const g = this.ring(y, q), c = [g.u[0] * Math.cos(a), y, g.c[2] + g.v[2] * Math.sin(a)], n = norm([Math.cos(a), 0, Math.sin(a)]); this.blob(c, [r, r, r * 0.55], n, col, w || this.wGar(0, 0.8)); }
  _blob(c, r, n, col, w, seg = 8) { if (!this.b.detail) seg = Math.max(5, seg - 1); const f = norm(n), s = norm([f[2], 0, -f[0]]), u = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]], R = (h, k) => ({ c: [0, 1, 2].map((j) => c[j] + f[j] * h * r[2]), u: s.map((v) => v * r[0] * k), v: u.map((v) => v * r[1] * k), e: 2 }); this.b.loft(this.b.detail ? [R(-0.35, 0.93), R(0.15, 1), R(0.56, 0.84), R(0.86, 0.5)] : [R(-0.3, 0.95), R(0.28, 0.98), R(0.76, 0.66)], { seg, sub: 1, col, w, capA: 'flat', bulge: 0.24 }); }
  _buckle(y, q, col = '#e2b04c') { y -= this.dip(y); const g = this.ring(y, q), H = this.d.belly > 0.04 && this.b.hit(this.cloths(), [0, y, 0], [0, 0, 1], 0.9), z = H ? H.t + 0.004 : g.c[2] + g.v[2]; this.blob([0, y, z], [0.026, 0.022, 0.014], [0, 0, 1], col, this.wGar(0, 0.8), 6); }
  /** apron: bib + waist + skirt panel that follows the legs */
  apron({ col, bib = true, y1, trim, paint, q = 0.02, wide = 1.15, strap = true, ruffle = 0 }) {
    const d = this.d, yT = lerp(d.shY, d.chestY, 0.35), yW = d.spineY + 0.015, wt = this.wTor, W = 0.42 * (d.sw / 0.168), H = (bib ? yT : yW) - y1; const sk = (y, f) => { const t = Math.max(0, (d.hipY - 0.02 - y) / 0.3), g = this.ring(Math.max(y, d.hipY - 0.05), q + f); g.c[1] = y; g.v[2] += t * 0.03; g.u[0] += t * 0.03; if (this.sk && y < this.sk.y0) { const S = this.sk, k = S.flare * Math.min(1, (S.y0 - y) / (S.y0 - S.y1)) ** 0.8, b = this.ring(Math.max(y, d.hipY - 0.05), S.q + 0.016); b.c[1] = y; b.u[0] += k; b.v[2] += k * S.zk; b.e = 2.1; return b; } if (y < d.hipsY) { const H = this.ring(d.hipsY, q + f), fz = H.c[2] + H.v[2] - d.belly * (0.12 + 0.34 * smooth(d.hipsY, y1, y)), bk = g.c[2] - g.v[2], fr = Math.max(g.c[2] + g.v[2], fz); g.c[2] = (fr + bk) / 2; g.v[2] = (fr - bk) / 2; } return g; }; // hangs straight down from the belly
    const fall = [d.hipY - 0.04, lerp(d.hipY - 0.04, y1, 0.3), lerp(d.hipY - 0.04, y1, 0.6), y1 + 0.03, y1];
    const ys = bib ? [yT, lerp(yT, yW, 0.5), yW + 0.03, yW, d.hipsY, ...fall] : [yW, d.hipsY, ...fall], rr = ys.map((y) => sk(y, y < d.hipY ? 0.006 : 0)), n = ys.length - 1;
    if (trim) { rr[n - 1].col = trim; rr[n].col = trim; } const half = (y) => (y > yW + 0.025 ? lerp(0.62, 0.8, (yT - y) / (yT - yW)) : wide * (y > yW - 0.01 ? 1 : 1)), hf = ys.map(half), hw = (t) => { const f = t * n, i = Math.min(n - 1, Math.floor(f)); return lerp(hf[i], hf[i + 1], f - i); };
    const v0 = this.b.n; this.b.shell(rr, { arc: [FRONT - 1, FRONT + 1], edge0: (t) => 1 - hw(t), edge1: (t) => hw(t) - 1, seg: 10, sub: 1, col, w: this.sk ? this.wGar(0.34) : this.wApron(y1), drop: (s, t) => 0.05 * this.k * smooth(0.6, 1, t) * Math.abs(s * 2 - 1) ** 3, sit: (p) => { const q = this.sitMap(p); return q === p ? p : [q[0], q[1], q[2] + 0.012]; }, rect: RECT.APR, mod: ruffle ? (a, t) => (t > 0.8 ? Math.cos(a * 11) * ruffle : 0) : undefined }); this.lapOver(v0);
    this.cloth.on('APR', W, H, (g, w, h, r) => { C.dash(g, [w * 0.05, h * 0.97, w * 0.95, h * 0.97], 0.004, C.rgba('#fff', 0.5)); paint?.(g, w, h, r, (y) => (ys[0] - y)); });
    this.band({ y: yW, h: 0.026, col: trim || shade(col, -0.18), q: q + 0.003, w: wt });
    if (bib && strap) for (const m of [1, -1]) { const P = (y, a, k) => { const g = this.ring(y, q + k); return [g.u[0] * Math.cos(a) * 1, y, g.c[2] + g.v[2] * Math.sin(a)]; }; const a = FRONT - 0.55 * m; this.strap([P(yT - 0.012, a, 0.002), P(d.shY - 0.004, FRONT - 0.72 * m, 0.006), [m * d.sw * 0.54, d.shY + 0.034 * this.k + 0.008, -0.01], P(d.shY - 0.01, -FRONT + 0.62 * m, 0.006), P(yW, -FRONT - 0.12 * m, 0.002)], 0.017, 0.007, trim || shade(col, -0.1), wt); }
    if (strap) this.bow([0, yW, this.ring(yW, q).c[2] - this.ring(yW, q).v[2] - 0.006], 0.062 * this.k, [0, 0, -1], trim || shade(col, 0.05), wt, true);
  }
  /** cloth of the body without the sleeves: what a strap can rest on */
  cloths(to) { const [o0, o1] = this.over || [-1, -1], arm = (b) => (b >= B.upL && b <= B.thL) || (b >= B.upR && b <= B.thR); return this.b.surface(0, to ?? this.b.n, (i, w, v) => { if (v >= o0 && v < o1) return true; let s = 0; for (let k = 0; k < 4; k++) if (arm(i[k])) s += w[k]; return s > 0.3; }); }
  _strap(pts, w, t, col, wt, S = this.cloths(), tuck = false) {
    const y0 = this.d.shY, long = pts.length > 6 || tuck, n = Math.round((pts.length - 1) * (this.b.detail ? 3 : long ? 1.9 : 2)), Q = []; // follow the rough path, then let every point fall on the real cloth
    for (let i = 0; i <= n; i++) { const p = spline(pts, i / n), g = this.ring(clamp(p[1], this.d.hipY, y0)), z = p[2] - g.c[2], up = smooth(y0 - 0.055, y0 + 0.02, p[1]) * 0.3; Q.push({ p, n: norm([p[0] * 0.75 * (1 - Math.min(1, up * 3.2)), up, z]), free: (i === 0 || i === n) && long, tuck: tuck && i === n }); }
    this.b.drape(Q, w, t, { S, col, reach: this.ponchoOn ? 0.3 : 0.1, w0: wt([0, this.d.chestY, 0]), kind: 'strap' });
  }
  _bow(c, r, n, col, w, tails = true) {
    const f = norm(n), sl = this.sk && n[2] < 0 ? 0.55 : 0, sx = [f[2], 0, -f[0]], P = (x, y, z) => [c[0] + sx[0] * x + f[0] * z, c[1] + y + f[1] * z, c[2] + sx[2] * x + f[2] * z];
    for (const m of [1, -1]) { this.b.lock([P(0, 0, 0.004), P(r * 0.62 * m, r * 0.2, r * 0.25), P(r * 1.15 * m, r * 0.12, r * 0.1), P(r * 1.2 * m, -r * 0.05, 0.0)], r * 0.46, r * 0.26, { n: 4, seg: 6, out: () => f, prof: (t) => 0.4 + 0.75 * Math.sin(Math.min(1, t * 1.25) * 1.9), col, w, e: 2 }); if (tails) this.b.lock([P(0, 0, 0), P(r * 0.3 * m, -r * 0.7, r * (0.22 + sl * 0.7)), P(r * 0.62 * m, -r * 1.55, r * (0.12 + sl * 1.55))], r * 0.26, r * 0.08, { n: 3, seg: 4, out: () => f, prof: (t) => 0.6 + t * 0.6, col: shade(col, -0.06), w }); }
    this.blob(P(0, 0, r * 0.12), [r * 0.26, r * 0.3, r * 0.3], f, shade(col, -0.05), w);
  }
  /** thick knitted scarf: loop + hanging tail on spring bones */
  _scarf(col, stripe) {
    const d = this.d, zf = Math.max(0.86, this.zf), k = 0.9 * zf, R = this.b.detail ? 24 : 16, S = this.b.detail ? 7 : 6, y = d.neckY + 0.006, w = (p) => [2, 0.55, 3, 0.45];
    for (const [yy, rr, th, tilt, c] of [[y - 0.004, 0.092 * k, 0.034 * k, 0.24, col], [y + 0.03 * k, 0.075 * k, 0.029 * k, 0.1, shade(col, -0.05)]]) {
      const rows = []; for (let i = 0; i <= R; i++) { const a = -PI / 2 + (i / R) * PI * 2, cx = Math.cos(a), sz = Math.sin(a), lump = 1 + 0.1 * Math.sin(a * 5 + yy * 50) + 0.06 * Math.sin(a * 3); rows.push(Array.from({ length: S }, (_, j) => { const q = (j / S) * PI * 2, rad = rr + Math.cos(q) * th * lump * 0.8, h = Math.sin(q) * th * lump * 0.95; return [cx * rad * 1.05, yy + h - sz * tilt * rr * 0.9, sz * rad - 0.012]; })); }
      this.b.grid(rows, { col: c, w, uv: (i, j, t, s) => [RECT.MIS[0] + 0.01 + t * 0.48, 1 - (RECT.MIS[1] + 0.02 + s * 0.09)] });
    }
    const x = 0.05 * k, z = 0.088 * zf + 0.018 + d.belly * 0.15, y0 = y - 0.03, len = 0.24 * d.H / 1.6, zB = z + 0.012 + d.belly * 0.75; this.dyn[B.sc1] = { at: [x, y0, z], tail: [0.004, -len * 0.5, 0.01], k: 22, drag: 5, grav: 1.5, max: 0.6 }; this.dyn[B.sc2] = { at: [x + 0.004, y0 - len * 0.5, z + 0.01], tail: [0.004, -len * 0.5, 0.004], k: 16, drag: 4, grav: 1.5, max: 0.7 };
    const wt = (p) => { const a = smooth(y0 + 0.01, y0 - 0.04, p[1]), b = smooth(y0 - len * 0.35, y0 - len * 0.65, p[1]); return [2, 1 - a, B.sc1, a * (1 - b), B.sc2, a * b]; };
    this.b.lock([[x - 0.01, y0 + 0.03, z - 0.02], [x, y0 - 0.02, z + 0.012], [x + 0.008, y0 - len * 0.5, zB + 0.012], [x + 0.014, y0 - len, zB + 0.01]], 0.041 * k, 0.017, { n: 6, seg: 8, e: 2.3, out: () => [0.15, 0, 1], prof: (t) => 0.5 + t * 0.55 + 0.06 * Math.sin(t * 9), col, w: wt, uv: (i, j, t) => [RECT.MIS[0] + 0.02 + 0.44 * (j / 6), 1 - (RECT.MIS[1] + 0.11 + t * 0.1)] });
    this.blob([x - 0.006, y0 + 0.004, z + 0.004], [0.032 * k, 0.03 * k, 0.03 * k], [0.1, 0, 1], shade(col, -0.05), w);
    this.cloth.on('MIS', 1, 1, (g, W, H) => { const c = C.rgba(stripe, 0.95); for (let i = 0; i < 12; i++) { g.fillStyle = C.rgba(INK, 0.22); g.save(); g.translate((i + 0.5) / 12, 0.24); g.rotate(0.35); g.fillRect(-0.004, -0.2, 0.008, 0.4); g.restore(); } g.fillStyle = c; g.fillRect(0, 0.82, 1, 0.05); g.fillRect(0, 0.9, 1, 0.05); });
  }
}
