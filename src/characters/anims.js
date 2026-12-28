// Procedural animation clips. Every clip writes a full pose (root space, metres) so any two can be cross-faded before IK.
import { P, A, L } from './rig.js';
import { clamp, lerp, smooth } from '../core/rng.js';
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, ease = (t) => t * t * (3 - 2 * t), bump = (a, b, x) => { const t = clamp((x - a) / (b - a)); return sin(t * Math.PI); };
const back = (t) => { const s = 1.9; t -= 1; return t * t * ((s + 1) * t + s) + 1; };

export class Poser {
  constructor(d) { this.d = d; this.p = new Float32Array(P.N); this.seat = 0.45; this.table = 0.72; this.v = 1.6; }
  add(i, x = 0, y = 0, z = 0) { const p = this.p; p[i] += x; p[i + 1] += y; p[i + 2] += z; return this; }
  hand(s, x, y, z, sp = 0) { const o = s ? P.armR : P.armL, p = this.p; p[o] = s ? -x : x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = sp; return this; }
  /** shoulder-relative, in arm lengths */
  rel(s, x, y, z, sp = 0) { const d = this.d; return this.hand(s, d.sw * 0.94 + x * d.arm, d.shY + y * d.arm, z * d.arm, sp); }
  pole(s, x, y, z) { const o = (s ? P.armR : P.armL) + A.pole, p = this.p; p[o] = x; p[o + 1] = y; p[o + 2] = z; return this; }
  wrist(s, x, y = 0, z = 0) { const o = (s ? P.armR : P.armL) + A.eul, p = this.p; p[o] = x; p[o + 1] = y; p[o + 2] = z; return this; }
  /** explicit hand frame: finger direction + palm normal (x mirrored per side) */
  frame(s, g, fx, fy, fz, nx, ny, nz) { const o = s ? P.armR : P.armL, p = this.p; p[o + 10] = g; p[o + 11] = fx; p[o + 12] = fy; p[o + 13] = fz; p[o + 14] = nx; p[o + 15] = ny; p[o + 16] = nz; return this; }
  grip(s, c, th = c * 0.8) { const o = s ? P.armR : P.armL; this.p[o + A.curl] = c; this.p[o + A.th] = th; return this; }
  foot(s, x, y, z, pitch = 0, yaw = 0.12, toe = 0, out = 0.12) { const o = s ? P.legR : P.legL, p = this.p; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = pitch; p[o + 4] = yaw; p[o + 5] = toe; p[o + 6] = out; return this; }
  rest(t = 0) {
    this.p.fill(0); const br = sin(t * 1.9), h = this.d.H / 1.7; // breathing drives chest, shoulders and arms with a lag
    this.add(P.chest, -0.012 * br, 0, 0).add(P.head, 0.008 * sin(t * 1.9 - 0.7)); this.p[P.shrug] = 0.02 + 0.025 * br;
    for (let s = 0; s < 2; s++) { this.rel(s, 0.115 + this.d.belly * 0.6, -0.955 + 0.006 * sin(t * 1.9 - 0.5), 0.07 + 0.008 * sin(t * 1.1 + s)).pole(s, 0.3, -0.1, -1).wrist(s, 0.05, 0.15, -0.06).frame(s, 0, 0, -1, 0, -1, 0, 0).grip(s, 0.24 + 0.05 * sin(t * 0.7 + s * 2), 0.2); this.foot(s, 0.012 * h, 0, s ? -0.012 : 0.016, 0, s ? 0.26 : 0.18, 0, 0.16); } return this;
  }
  sitBase(t) {
    this.rest(t); const d = this.d, a = d.hipY - d.kneeY, b = d.kneeY - d.ank, hy = this.seat + 0.072 * d.g, gap = Math.max(0, hy - b - d.ank + 0.01), drop = Math.min(0.075, gap), toes = gap - drop > 0 && gap - drop < d.foot * 0.45 ? gap - drop : 0, dy = gap - drop, perch = drop * 1.1; this.add(P.hipP, 0, hy - d.hipY, -0.03 + perch); this.add(P.hipR, -0.04).add(P.spine, 0.05).add(P.chest, 0.03);
    const rest = toes || dy < 0.03, pit = toes ? Math.asin(Math.min(0.75, toes / (d.foot * 0.6))) : rest ? 0 : 0.35, dang = !rest ? 0.05 * sin(t * 2.6) : 0; for (let s = 0; s < 2; s++) this.foot(s, 0.012, dy, Math.sqrt(a * a - drop * drop) * 0.98 - 0.03 + perch * 0.6 + (s ? 0.02 : -0.02) + (s ? dang : -dang), pit, 0.12, toes ? -pit * 0.6 : 0, 0.12); this.sitY = hy - d.hipY; return this;
  }
  onTable(s, x, z, y = 0.02) { return this.hand(s, x, this.table + y, z, 1).pole(s, 0.9, -0.5, -0.45); }
  get mouthY() { return this.d.chinY + this.d.hd * 0.1; }
}
const flat = (P0, s, g = 1) => P0.frame(s, g, -0.35, -0.05, 1, 0, -1, 0).grip(s, 0.12, 0.1);

function gait(K, t, v, run) {
  const d = K.d, p = K.p, leg = d.hipY - d.ank, S = (run ? 0.62 + 1.55 * leg : 0.36 + 1.22 * leg) * Math.sqrt(Math.max(0.25, v / (run ? 3 : 1.6))), T = S / v; let D = run ? 0.36 : 0.58, Am = Math.min(v * D * T / 2, leg * 0.62); D = 2 * Am / (v * T); const ph = (t / T) % 1, h = d.H / 1.6; K.T = T;
  for (let s = 0; s < 2; s++) {
    const u = (ph + s * 0.5) % 1; let z, y = 0, pi, toe = 0;
    if (u < D) { const k = u / D; z = Am * (1 - 2 * k); const off = smooth(0.55, 1, k); pi = (run ? -0.12 : -0.34) * (1 - smooth(0, 0.16, k)) + off * 0.85; y = off * d.foot * 0.36 + (1 - smooth(0, 0.14, k)) * (run ? 0 : 0.02); toe = -off * 0.8; }
    else { const k = (u - D) / (1 - D), e = ease(k); z = lerp(-Am, Am, run ? e : lerp(k, e, 0.75)); y = lerp(d.foot * 0.36, run ? 0 : 0.02, k) + sin(Math.pow(k, 0.8) * Math.PI) * (run ? 0.24 : 0.075) * h; pi = lerp(0.85, run ? -0.12 : -0.34, smooth(0, 0.8, k)) + (run ? bump(0, 0.7, k) * 0.45 : 0); toe = -0.8 * (1 - smooth(0, 0.3, k)); }
    K.foot(s, run ? -0.035 * h : -0.02 * h, y, z, pi, 0.07, toe, 0.06);
  }
  const c2 = cos(ph * TAU * 2), sw = sin(ph * TAU + 0.35), cw = cos(ph * TAU); // body: two bobs per stride, hips and shoulders counter-rotate
  if (run) { p[P.hipP + 1] = -0.055 * h - 0.04 * h * cos(ph * TAU * 2 - 0.9); K.add(P.hipR, 0.1, 0.16 * cw, 0.03 * sw).add(P.spine, 0.12, -0.12 * cw, 0).add(P.chest, 0.08 + 0.03 * c2, -0.24 * cw, 0).add(P.head, -0.2 - 0.03 * c2, 0.18 * cw, 0); }
  else { p[P.hipP + 1] = -0.03 * h - 0.022 * h * c2; p[P.hipP] = 0.018 * h * sw; K.add(P.hipR, 0.03, 0.14 * cw, -0.045 * sw).add(P.spine, 0.03 + 0.012 * c2, -0.08 * cw, 0.03 * sw).add(P.chest, 0.01, -0.17 * cw, 0.03 * sw).add(P.head, -0.03 - 0.02 * c2, 0.11 * cw, -0.012 * sw); }
  for (let s = 0; s < 2; s++) { const a = -cos((ph + s * 0.5) * TAU - 0.25), f = clamp(a), an = run ? a * 0.95 : a * 0.52 + 0.04, el = run ? 0.62 : 0.94 - 0.12 * f; K.rel(s, run ? 0.1 : 0.15 - 0.06 * f, -cos(an) * el + (run ? 0.1 : 0) + (run ? 0.14 * f : 0), sin(an) * el + (run ? 0.12 : 0)).pole(s, 0.35, -0.2, -1).wrist(s, -0.1 * a, 0.1, 0).grip(s, run ? 0.75 : 0.34, run ? 0.6 : 0.25); }
  p[P.shrug] = 0.03 + 0.02 * c2;
}

/** clip(K: Poser, t: seconds, o) */
export const CLIPS = {
  idle(K, t) { // slow weight shift between legs, tiny look-arounds
    K.rest(t); const w = sin(t * 0.55) * 0.6 + sin(t * 0.23 + 1) * 0.4, h = K.d.H / 1.7; K.add(P.hipP, 0.028 * w * h, -0.004 - 0.006 * Math.abs(w), 0).add(P.hipR, 0, 0.03 * w, -0.045 * w).add(P.spine, 0.01, -0.02 * w, 0.05 * w).add(P.chest, 0, -0.02 * w, 0.02 * w).add(P.head, 0.02 * sin(t * 0.7), 0.24 * sin(t * 0.37) * sin(t * 0.21 + 2), -0.03 * w); if (K.iv !== undefined) stance(K, t); },
  walk(K, t) { K.rest(t); gait(K, t, K.v, false); },
  run(K, t) { K.rest(t); gait(K, t, K.v * 1.875, true); },
  carry(K, t) { K.iv = undefined; CLIPS.idle(K, t); trayArms(K, t); },
  carryWalk(K, t) { K.rest(t); gait(K, t, K.v, false); K.add(P.chest, -0.05, 0, 0); trayArms(K, t); },
  sit(K, t) { K.sitBase(t); const w = sin(t * 0.4); K.add(P.chest, 0, 0.05 * w, 0.02 * w).add(P.head, 0.03, 0.14 * sin(t * 0.33 + 1), 0.03 * w); lap(K, t); },
  sitTalk(K, t) { K.sitBase(t); const n = sin(t * 3.1) * sin(t * 0.9), g = 0.5 + 0.5 * sin(t * 1.35), q = ease(clamp(g * 1.5 - 0.25)); K.add(P.spine, 0.07).add(P.chest, 0.02 * sin(t * 1.35), 0.1 * sin(t * 0.8), 0.03 * n).add(P.head, 0.05 * sin(t * 3.4), 0.1 * sin(t * 0.8 + 0.5), 0.07 * n); K.onTable(0, 0.15, 0.3); flat(K, 0); K.hand(1, lerp(0.15, 0.24, q), K.table + 0.03 + q * 0.2, 0.3 + 0.02 * n, 1).pole(1, 1, -0.6, -0.4).frame(1, 1, lerp(-0.35, 0.3, q), lerp(-0.05, 0.6, q), 1, lerp(0, -0.4, q), lerp(-1, 0.9, q), 0.2).grip(1, 0.2 + 0.1 * n, 0.1); },
  sitEat(K, t) { K.sitBase(t); const T = 2.7, u = (t % T) / T, up = ease(clamp(u / 0.24)) * (1 - ease(clamp((u - 0.46) / 0.26))), chew = smooth(0.42, 0.5, u) * (1 - smooth(0.88, 0.98, u)); K.add(P.spine, 0.08 + 0.03 * (1 - up)).add(P.chest, 0.03 * (1 - up)).add(P.head, 0.0 - 0.04 * up + 0.028 * chew * sin(t * 13), 0, 0.02); K.onTable(0, 0.17, 0.27); flat(K, 0); const d = K.d, sy = K.sitY; K.hand(1, lerp(0.15, 0.105, up), lerp(K.table + 0.135, K.mouthY + sy - 0.085, up), lerp(0.33, 0.235 * d.hd / 0.34, up), 1).pole(1, 1, lerp(-0.6, -0.35, up), -0.3).frame(1, 1, lerp(-0.5, -0.9, up), lerp(-0.3, 0.25, up), lerp(0.8, -0.05, up), 0.25, -0.75, lerp(0.3, -0.55, up)).grip(1, 0.62, 0.7); K.chew = chew; },
  sitDrink(K, t) { K.sitBase(t); const T = 5.2, u = (t % T) / T, up = ease(clamp(u / 0.17)) * (1 - ease(clamp((u - 0.5) / 0.18))), tip = smooth(0.17, 0.27, u) * (1 - smooth(0.42, 0.5, u)), sat = bump(0.6, 0.95, u), d = K.d, sy = K.sitY; K.add(P.spine, 0.05 - 0.04 * tip).add(P.chest, -0.05 * tip - 0.03 * sat).add(P.head, 0.03 - 0.17 * tip + 0.05 * sat, 0, 0.05 * sat); p_shrug(K, 0.08 * sat); const y = lerp(K.table + 0.06, K.mouthY + sy - 0.075 + 0.03 * tip, up), z = lerp(0.31, 0.215 * d.hd / 0.34 + 0.02, up); K.hand(1, lerp(0.15, 0.085, up), y, z - 0.02 * up, 1).pole(1, 1, -0.55, -0.35).frame(1, 1, -0.3, 0.1 + 0.25 * tip, 0.95, -1, 0, -0.25).grip(1, 0.55, 0.45); K.onTable(0, 0.17, 0.27); flat(K, 0); K.tip = tip; },
  sitRead(K, t) { K.sitBase(t); const T = 7, u = (t % T) / T, turn = bump(0.8, 0.95, u); K.add(P.spine, 0.07).add(P.chest, 0.06).add(P.head, 0.27, 0.1 * sin(u * TAU), 0.02); for (let s = 0; s < 2; s++) K.hand(s, 0.115 - (s ? turn * 0.09 : 0), K.table + 0.13 + (s ? turn * 0.07 : 0), 0.27 + (s ? turn * 0.02 : 0), 1).pole(s, 1, -0.6, -0.3).frame(s, 1, -0.25, 0.65, 0.7, -0.35, 0.6, -0.7).grip(s, 0.3, 0.5); K.turn = turn; },
  sleep(K, t) { K.sitBase(t); const b = sin(t * 1.25); K.add(P.hipR, 0.05).add(P.spine, 0.24 + 0.02 * b).add(P.chest, 0.24 + 0.025 * b).add(P.head, 0.3 + 0.02 * sin(t * 1.25 - 0.6), 0.12, 0.2); for (let s = 0; s < 2; s++) K.hand(s, s ? 0.02 : 0.04, K.table + 0.03, s ? 0.3 : 0.26, 1).pole(s, 1, -0.3, -0.1).frame(s, 1, -1, 0, 0.2, 0, -1, 0).grip(s, 0.3, 0.2); },
  wave(K, t) { K.iv = undefined; CLIPS.idle(K, t); const k = back(clamp(t / 0.28)) * (1 - ease(clamp((t - 1.35) / 0.3))), w = sin((t - 0.2) * 13) * smooth(0.2, 0.35, t); K.add(P.spine, -0.02, 0, 0.06 * k).add(P.chest, -0.04 * k, 0.06 * k, 0.07 * k).add(P.head, -0.05 * k, 0, -0.1 * k + 0.02 * w); K.p[P.shrug] += 0.06 * k; blendHand(K, 1, k, (s) => K.rel(s, 0.56 + 0.07 * w, 0.42, 0.12).pole(s, 0.9, -1, -0.1).frame(s, 1, 0.3 + 0.42 * w, 1, 0.12, 0, 0.05, 1).grip(s, 0.02, 0)); },
  cheer(K, t) { K.rest(t); const T = 0.62, u = (t % T) / T, j = t < 0.16 ? 0 : sin(clamp((u - 0.12) / 0.76) * Math.PI), q = u < 0.12 || u > 0.88 ? 1 : 0.0, h = K.d.H / 1.6, in_ = ease(clamp(t / 0.16)), sq = lerp(0.1, 0, j) * in_ * (0.4 + 0.6 * q); K.add(P.hipP, 0, -sq * h * 0.7 + j * 0.15 * h, 0).add(P.spine, 0.12 * sq * 5 - 0.06 * j).add(P.chest, -0.1 * j).add(P.head, 0.06 - 0.05 * j + sq, 0, 0.05 * sin(t * 5)); for (let s = 0; s < 2; s++) { K.foot(s, 0.01, j * 0.15 * h, 0.01 - j * 0.03, j * 0.55, 0.2, 0, 0.3); blendHand(K, s, in_, () => K.rel(s, 0.32 + 0.08 * sin(t * 9 + s), 0.66 + 0.22 * j, 0.18).pole(s, 1, -0.6, -0.2).frame(s, 1, 0.12, 1, 0.1, -0.35, 0, 0.9).grip(s, 0.85, 0.7)); } K.p[P.shrug] += 0.16 * in_; },
  dance(K, t) { K.rest(t); const b = t * 2.05, s1 = sin(b * Math.PI), c2 = Math.abs(sin(b * Math.PI)), h = K.d.H / 1.6; K.add(P.hipP, 0.055 * s1 * h, -0.045 * h * (1 - c2), 0).add(P.hipR, 0, 0.16 * s1, -0.1 * s1).add(P.spine, 0.03, -0.1 * s1, 0.1 * s1).add(P.chest, 0, -0.14 * s1, 0.07 * s1).add(P.head, 0.06 * (1 - c2), 0.1 * s1, 0.13 * s1); for (let s = 0; s < 2; s++) { const m = s ? -1 : 1, lift = clamp(-s1 * m); K.foot(s, 0.03, lift * 0.075 * h, lift * 0.05, -lift * 0.2, 0.3, 0, 0.35); const a = s1 * m; K.rel(s, 0.32 + 0.12 * a, -0.18 + 0.26 * a, 0.34).pole(s, 1, -0.8, -0.2).frame(s, 1, 0.1, 0.9, 0.3, -0.6, 0, 0.5).grip(s, 0.4, 0.2); } },
  talk(K, t) { K.iv = undefined; CLIPS.idle(K, t); const n = sin(t * 3.3) * sin(t * 0.8), a = ease(clamp(0.5 + 0.9 * sin(t * 1.5))), b = ease(clamp(0.2 + 0.9 * sin(t * 1.1 + 2.2))); K.add(P.chest, 0.02, 0.06 * sin(t * 0.9), 0.02 * n).add(P.head, 0.045 * sin(t * 3.7), 0.05 * sin(t * 0.9), 0.05 * n); const g = (s, q, e) => blendHand(K, s, q, () => K.rel(s, 0.14 + 0.1 * e, -0.36 + 0.06 * e, 0.6).pole(s, 0.7, -1, -0.3).frame(s, 1, 0.25, 0.35, 0.9, -0.55, 0.75, 0).grip(s, 0.18, 0.1)); g(1, a, n); g(0, b * 0.9, -n); },
  think(K, t) { K.iv = undefined; CLIPS.idle(K, t); const q = 0.5 + 0.5 * sin(t * 0.9); K.add(P.chest, 0.02, 0.05, 0.03).add(P.head, -0.08 - 0.03 * q, 0.16 + 0.05 * q, -0.1); const d = K.d; K.hand(1, 0.035, d.chinY - 0.035, 0.15 * d.hd / 0.34 + 0.03, 0).pole(1, 0.7, -1, 0.2).frame(1, 1, -0.45, 0.85, 0.05, -0.1, 0.2, -1).grip(1, 0.55 + 0.1 * sin(t * 4) * q, 0.1); K.hand(0, -0.045, d.chestY - 0.02, 0.175 * d.sw / 0.168 + d.belly * 0.9 + 0.02, 0).pole(0, 0.9, -0.6, 0.1).frame(0, 1, -1, 0.1, 0.05, 0, 0.2, -1).grip(0, 0.35, 0.2); },
  sad(K, t) { K.rest(t); const b = sin(t * 1.3); K.add(P.hipP, 0, -0.012, 0).add(P.spine, 0.13).add(P.chest, 0.16 + 0.02 * b).add(P.head, 0.3 + 0.02 * b, 0.05 * sin(t * 0.5), 0.04); K.p[P.shrug] = -0.07 + 0.03 * b; K.p[P.shrug + 1] = 0.2; for (let s = 0; s < 2; s++) K.rel(s, -0.12, -0.8, 0.36).pole(s, 0.7, -0.2, -1).frame(s, 0.6, -0.6, -1, 0.2, -0.3, 0, -1).grip(s, 0.4, 0.3); },
  angry(K, t) { K.rest(t); const st = (t % 1.5) / 1.5, up = bump(0.0, 0.24, st), hit = smooth(0.24, 0.27, st) * (1 - smooth(0.27, 0.5, st)); K.add(P.hipP, 0, -0.018 * hit, 0).add(P.spine, 0.08, 0, 0.0).add(P.chest, 0.05 + 0.05 * hit, 0.05 * sin(t * 21) * 0.2, 0).add(P.head, 0.05 + 0.05 * hit, 0.05 * sin(t * 8) * (1 - hit), 0); K.p[P.shrug] = 0.14; K.foot(1, 0.03, up * 0.11, up * 0.05, -up * 0.3, 0.3, 0, 0.3); K.foot(0, 0.03, 0, 0, 0, 0.3, 0, 0.2); const d = K.d; for (let s = 0; s < 2; s++) K.hand(s, d.hw + 0.055 + d.belly * 0.3, d.hipsY + 0.035, 0.03, 0).pole(s, 1, 0.05, -0.55).frame(s, 0.9, -0.75, -0.25, 0.75, -0.8, 0, -0.6).grip(s, 0.7, 0.5); },
  point(K, t) { K.iv = undefined; CLIPS.idle(K, t); const k = back(clamp(t / 0.26)); K.add(P.chest, 0.02, 0.14 * k, 0).add(P.head, 0, -0.06, 0); blendHand(K, 1, k, (s) => K.rel(s, 0.02, -0.02 + 0.015 * sin(t * 4), 0.93).pole(s, 0.6, -1, 0).frame(s, 1, -0.05, 0.05, 1, -0.5, -0.85, 0).grip(s, 0.75, 0.6)); },
  // --- work at a 0.95 m counter ---
  brew(K, t) { const w = work(K, t, 0.03), u = (t % 4) / 4, press = bump(0, 0.36, u), pour = smooth(0.42, 0.55, u) * (1 - smooth(0.86, 0.96, u)); K.add(P.chest, 0.05 * press, -0.12 * press + 0.08 * pour, 0).add(P.head, 0.12, 0.08 * pour - 0.1 * press, 0.05 * pour).add(P.hipP, 0, -0.012 * press, 0.01); K.hand(1, 0.14 - 0.02 * pour, w + 0.13 + 0.09 * pour - 0.02 * press, 0.35, 1).pole(1, 1, -0.5, -0.3).frame(1, 1, -0.55, 0.05, 0.8, -0.65, 0.05, -0.4).grip(1, 0.62, 0.5); K.hand(0, 0.12 - 0.05 * pour, w + 0.05 + 0.12 * press - 0.02 * pour, 0.35, 1).pole(0, 1, -0.6, -0.3).frame(0, 1, -0.5, 0.05, 0.85, -0.6, 0.2, -0.4).grip(0, 0.55, 0.5); K.tip = pour; },
  knead(K, t) { const w = work(K, t, 0.1), u = (t * 1.05) % 1, push = ease(clamp(u / 0.42)) * (1 - ease(clamp((u - 0.5) / 0.45))), tw = sin(Math.floor(t * 1.05) * 2.4); K.add(P.hipP, 0, -0.02 * push, 0.03 * push).add(P.spine, 0.1 * push).add(P.chest, 0.1 * push, 0.08 * tw * push, 0).add(P.head, 0.1 - 0.08 * push); K.p[P.shrug] = 0.05 * push; for (let s = 0; s < 2; s++) K.hand(s, 0.065, w + 0.085 - 0.045 * push, 0.27 + 0.13 * push + (s ? 0.02 : -0.02) * tw, 1).pole(s, 1, -0.2, -0.6).frame(s, 1, -0.45, lerp(-0.5, -0.05, push), 0.85, 0, -1, lerp(-0.5, 0.1, push)).grip(s, lerp(0.55, 0.12, push), 0.1); K.push = push; },
  chop(K, t) { const w = work(K, t, 0.1), u = (t * 2.6) % 1, up = Math.pow(sin(u * Math.PI), 0.7), sl = ((t * 0.32) % 1); K.add(P.chest, 0.03, -0.08, 0.01).add(P.head, 0.16 + 0.015 * up, -0.05, 0.05); K.hand(1, 0.1 - 0.08 * sl, w + 0.05 + 0.075 * up, 0.32, 1).pole(1, 1, -0.35, -0.6).frame(1, 1, -0.35, -0.12 + 0.3 * up, 0.95, -0.95, 0.0, -0.3).grip(1, 0.8, 0.6); K.hand(0, 0.1 + 0.03 * sl, w + 0.045, 0.3, 1).pole(0, 1, -0.35, -0.5).frame(0, 1, -0.75, -0.55, 0.45, 0, -1, -0.3).grip(0, 0.55, 0.2); },
  wipe(K, t) { const w = work(K, t, 0.12), a = t * 4.4, x = cos(a), y = sin(a) * 0.6; K.add(P.chest, 0.05, 0.1 * x, 0.02 * y).add(P.head, 0.16, 0.06 * x, 0.03).add(P.hipP, -0.012 * x, 0, 0).add(P.hipR, 0, 0.04 * x, 0); K.hand(1, 0.09 - 0.11 * x, w + 0.012, 0.35 + 0.07 * y, 1).pole(1, 1, -0.2, -0.5).frame(1, 1, -0.2, -0.05, 1, 0, -1, 0).grip(1, 0.06, 0); K.hand(0, 0.2, w + 0.012, 0.25, 1).pole(0, 1, -0.2, -0.6); flat(K, 0); },
  sweep(K, t) { // broom held across the body, brush well out to the left; hips and shoulders drive the stroke
    K.rest(t); const T = 1.35, u = (t % T) / T, e = u < 0.42 ? lerp(-1, 1, ease(u / 0.42)) : lerp(1, -1, ease((u - 0.42) / 0.58)), lift = bump(0.46, 0.98, u), d = K.d, h = d.H / 1.6;
    K.add(P.hipP, 0.055 * e * h, -0.045 * h, 0.01).add(P.hipR, 0.06, 0.2 * e, -0.05 * e).add(P.spine, 0.12, 0.16 * e, -0.05 * e).add(P.chest, 0.1, 0.26 * e, 0).add(P.head, 0.1, 0.12 - 0.3 * e, 0.04 * e);
    K.foot(0, 0.09 * h, 0, 0.12 * h, 0, 0.4, 0, 0.4); K.foot(1, 0.07 * h, 0.02 * h * clamp(e), -0.1 * h, 0.12 + 0.3 * clamp(e), 0.55, -0.2 * clamp(e), 0.4);
    K.hand(1, 0.1 - 0.06 * e, d.chestY + 0.02 * h, 0.27 * h + 0.02 * e, 0.85).pole(1, 1, -0.3, -0.25).frame(1, 1, -0.6, 0.1, 0.7, -0.5, -0.6, -0.5).grip(1, 0.88, 0.8);
    K.hand(0, 0.17 * h + 0.11 * e * h, d.hipsY + 0.02 + 0.03 * lift, 0.27 * h + 0.03 * e, 0.85).pole(0, 1, -0.5, -0.35).frame(0, 1, -0.7, -0.2, 0.65, -0.5, 0.55, -0.55).grip(0, 0.88, 0.8); K.lift = lift; },
  water(K, t) { K.rest(t); const u = (t % 3.4) / 3.4, x = sin(u * TAU), tip = 0.75 + 0.25 * sin(u * TAU * 2), d = K.d; K.add(P.hipP, 0.01 * x, -0.02, 0.01).add(P.hipR, 0.08, 0.1 * x, 0).add(P.spine, 0.12, 0.04 * x, 0.02).add(P.chest, 0.08, 0.1 * x, 0).add(P.head, 0.18, 0.08 * x, 0.03); K.foot(0, 0.03, 0, 0.09, 0, 0.2, 0, 0.2); K.foot(1, 0.03, 0, -0.06, 0.05, 0.4, 0, 0.2); K.hand(1, 0.09 - 0.05 * x, d.chestY - 0.04, 0.34, 0.6).pole(1, 1, -0.7, -0.3).frame(1, 1, -0.2, 0, 1, -1, -0.1, 0).grip(1, 0.88, 0.7); K.hand(0, 0.04 + 0.05 * x, d.chestY - 0.13, 0.33, 0.6).pole(0, 1, -0.8, -0.3).frame(0, 1, -0.75, 0, 0.7, -0.3, 0.9, 0).grip(0, 0.35, 0.3); K.tip = tip; },
  pickup(K, t) { K.rest(t); const u = clamp(t / 0.95), dn = ease(clamp(u / 0.4)) * (1 - ease(clamp((u - 0.52) / 0.42))), d = K.d, leg = d.hipY - d.ank; K.add(P.hipP, 0, -leg * 0.46 * dn, -0.1 * dn).add(P.hipR, 0.4 * dn).add(P.spine, 0.28 * dn).add(P.chest, 0.18 * dn - 0.05 * bump(0.55, 1, u)).add(P.head, -0.25 * dn); K.foot(0, 0.02, 0, 0.07 * dn, 0, 0.25, 0, 0.35); K.foot(1, 0.02, d.foot * 0.2 * dn, -0.09 * dn, 0.5 * dn, 0.25, -0.5 * dn, 0.35); for (let s = 0; s < 2; s++) blendHand(K, s, Math.max(dn, ease(clamp((u - 0.4) / 0.2)) * (1 - ease(clamp((u - 0.85) / 0.15)))), () => K.hand(s, 0.13, lerp(d.chestY - 0.08, 0.14, dn), 0.3, 1).pole(s, 0.8, -0.2, -0.8).frame(s, 1, -0.3, lerp(0, -0.7, dn), 0.8, -0.9, 0.2, 0).grip(s, 0.35, 0.3)); },
};
/** asymmetrical standing attitudes: contrapposto on one leg plus a hand gesture; changes every few seconds */
function stance(K, t) {
  const d = K.d, h = d.H / 1.7, a = K.mir ? 1 : 0, b = 1 - a, m = a ? -1 : 1, z = 0.12 * d.sw / 0.158 + d.belly * 1.1, br = 0.004 * sin(t * 1.9 - 0.5); // a = standing side
  K.add(P.hipP, 0.034 * m * h, -0.012 * h, 0).add(P.hipR, 0, -0.1 * m, 0.085 * m).add(P.spine, 0, 0.05 * m, -0.075 * m).add(P.chest, 0, 0.09 * m, -0.05 * m).add(P.head, 0, -0.04 * m, 0.09 * m);
  K.foot(a, -0.012 * h, 0, -0.01, 0, 0.16, 0, 0.1); K.foot(b, 0.055 * h, 0.012 * h, 0.075 * h, 0.13, 0.62, -0.12, 0.45);
  K.rel(a, 0.17 + d.belly * 0.5, -0.93, 0.02).rel(b, 0.09 + d.belly * 0.6, -0.95, 0.14);
  const hip = (s) => K.hand(s, d.hw + 0.05 + d.belly * 0.3, d.hipsY + 0.045 + br, 0.035, 0).pole(s, 1, 0.05, -0.6).frame(s, 0.9, -0.75, -0.3, 0.7, -0.8, 0, -0.6).grip(s, 0.55, 0.4);
  switch (K.iv >> 1) {
    case 1: hip(a); break;
    case 2: K.hand(0, -0.02, d.hipsY + 0.05 + br, z + 0.075, 0).pole(0, 0.9, -0.2, -0.6).frame(0, 1, -0.95, -0.25, 0.2, 0, 0, -1).grip(0, 0.4, 0.2).hand(1, 0.035, d.hipsY + 0.035 + br, z + 0.1, 0).pole(1, 0.9, -0.2, -0.6).frame(1, 1, -0.95, -0.25, 0.2, 0, 0, -1).grip(1, 0.45, 0.2); break; // hands clasped
    case 3: K.hand(b, 0.055, d.chestY + 0.05 + br, z + 0.095, 0).pole(b, 0.7, -1, -0.3).frame(b, 1, -0.8, 0.5, 0.05, 0, 0, -1).grip(b, 0.5, 0.3); hip(a); break; // hand on the heart / strap
    default:
  }
}
function p_shrug(K, v) { K.p[P.shrug] += v; }
function work(K, t, lean) { K.rest(t); const d = K.d; K.add(P.hipP, 0.01 * sin(t * 1.1), -0.01, 0).add(P.hipR, lean * 0.5).add(P.spine, lean * 0.6).add(P.chest, lean * 0.4).add(P.head, 0.1); K.foot(0, 0.02, 0, 0.05, 0, 0.2, 0, 0.15); K.foot(1, 0.02, 0, -0.05, 0, 0.35, 0, 0.15); return K.counter ?? 0.95; }
function lap(K, t) { const d = K.d; for (let s = 0; s < 2; s++) K.hand(s, 0.075, d.hipY + K.sitY + 0.1 * d.g + 0.018, 0.2 + d.belly * 0.6 + 0.004 * sin(t + s), 1).pole(s, 0.8, -0.2, -0.8).frame(s, 1, -0.5, -0.12, 0.85, 0, -1, 0).grip(s, 0.3, 0.2); }
/** arms for a level tray held in front */
export function trayArms(K, t, w = 1, mode = 'tray') {
  const d = K.d, h = d.H / 1.6, y = lerp(d.spineY, d.chestY, 0.72) + 0.02 * h, z = 0.25 * h + d.belly * 0.8 + 0.03; void t;
  if (mode === 'tray') for (let s = 0; s < 2; s++) blendHand(K, s, w, () => K.hand(s, 0.165, y, z, 0.25).pole(s, 0.75, -1, -0.5).frame(s, 1, -0.3, 0.02, 1, -0.25, 1, 0).grip(s, 0.12, 0.0));
  else if (mode === 'both') for (let s = 0; s < 2; s++) blendHand(K, s, w, () => K.hand(s, 0.15, y - 0.05, z + 0.02, 0.25).pole(s, 0.9, -0.8, -0.5).frame(s, 1, -0.35, 0.0, 1, -0.85, 0.55, 0).grip(s, 0.25, 0.1));
  else blendHand(K, 1, w, () => K.hand(1, 0.13, y + 0.02, z - 0.01, 0.2).pole(1, 0.7, -1, -0.5).frame(1, 1, -0.45, 0.08, 0.9, -0.85, 0.1, -0.35).grip(1, 0.55, 0.45));
}
const tmp = new Float32Array(19);
function blendHand(K, s, k, fn) { const o = s ? P.armR : P.armL, p = K.p; for (let i = 0; i < 19; i++) tmp[i] = p[o + i]; fn(s); for (let i = 0; i < 19; i++) p[o + i] = lerp(tmp[i], p[o + i], k); }
void L;
/** length of one-shot clips; others loop */
export const ONESHOT = { wave: 1.7, cheer: 1.9, pickup: 0.95 };
