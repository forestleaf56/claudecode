// Skeleton, body proportions, pose solver (FK torso + IK limbs) and verlet spring bones.
import * as THREE from 'three';
import { clamp } from '../core/rng.js';
import { buildIndex } from './looks.js';
import { depth, ready } from './guard.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();

export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, clavL: 5, upL: 6, foreL: 7, handL: 8, f1L: 9, f2L: 10, thL: 11, clavR: 12, upR: 13, foreR: 14, handR: 15, f1R: 16, f2R: 17, thR: 18, legL: 19, shinL: 20, footL: 21, toeL: 22, legR: 23, shinR: 24, footR: 25, toeR: 26, sway: 27, hb1: 28, hb2: 29, hb3: 30, hl1: 31, hl2: 32, hr1: 33, hr2: 34, sc1: 35, sc2: 36, hat: 37, cape: 38, drL: 39, drR: 40 };
export const BONES = 41;
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 9, 8, 2, 12, 13, 14, 15, 16, 15, 0, 19, 20, 21, 0, 23, 24, 25, 0, 4, 28, 29, 4, 31, 4, 33, 2, 35, 4, 2, 5, 12];

//             H     head  neck  hipY  waist shoulder arms        hand  limb girth, belly, foot
const TABLE = {
  child: { H: 1.12, hd: 0.375, nk: 0.028, hipY: 0.375, sw: 0.108, hw: 0.092, U: 0.150, F: 0.140, hand: 0.118, g: 0.80, belly: 0.012, foot: 0.185, ank: 0.062, stoop: 0 },
  teen: { H: 1.46, hd: 0.392, nk: 0.040, hipY: 0.650, sw: 0.136, hw: 0.105, U: 0.215, F: 0.200, hand: 0.152, g: 0.92, belly: 0, foot: 0.25, ank: 0.078, stoop: 0 },
  adult: { H: 1.70, hd: 0.362, nk: 0.056, hipY: 0.800, sw: 0.158, hw: 0.12, U: 0.272, F: 0.250, hand: 0.166, g: 1.05, belly: 0, foot: 0.272, ank: 0.088, stoop: 0 },
  stout: { H: 1.60, hd: 0.372, nk: 0.020, hipY: 0.655, sw: 0.212, hw: 0.196, U: 0.258, F: 0.236, hand: 0.176, g: 1.44, belly: 0.198, foot: 0.278, ank: 0.088, stoop: 0 },
  elder: { H: 1.56, hd: 0.364, nk: 0.040, hipY: 0.700, sw: 0.148, hw: 0.118, U: 0.246, F: 0.226, hand: 0.158, g: 0.94, belly: 0.022, foot: 0.255, ank: 0.08, stoop: 0.36 },
};
export const ARM_A = 0.42; // bind arm angle from vertical
/** Builds inside each body: factors on the table above; belly, stoop are added. Read as silhouettes first: a crowd must not share one outline. */
const BUILD = {
  child: [{}, { H: 1.05, sw: 0.94, g: 0.9 }, { sw: 1.08, hw: 1.12, g: 1.12, belly: 0.03 }, { H: 0.93, hd: 1.02, g: 1.05 }],
  teen: [{}, { H: 1.045, hipY: 1.03, sw: 0.95, hw: 0.94, g: 0.9, nk: 1.25 }, { H: 0.97, sw: 1.12, hw: 1.08, g: 1.1, nk: 0.85 }, {}],
  adult: [
    { H: 1.05, sw: 1.34, hw: 1.08, g: 1.26, nk: 0.55, hd: 0.97, hand: 1.1, belly: 0.03, stoop: -0.07 }, // dock worker: a wedge with fists
    {},
    { H: 1.075, hipY: 1.05, sw: 0.86, hw: 0.84, g: 0.76, nk: 1.6, hd: 0.95, stoop: 0.13 }, // beanpole with a slouch
    { H: 0.9, hipY: 0.93, sw: 0.98, hw: 1.36, g: 1.2, nk: 0.75, belly: 0.05 }, // short pear
    { H: 0.95, sw: 0.88, hw: 0.98, g: 0.86, nk: 1.2, stoop: -0.05 }, // small and upright
    { sw: 1.12, hw: 1.14, g: 1.14, nk: 0.55, belly: 0.095, stoop: 0.06 }, // comfortable middle
  ],
  stout: [
    { H: 1.13, hipY: 1.12, hd: 0.94, sw: 1.32, hw: 0.98, g: 1.1, belly: 0.78, hand: 1.12, stoop: -0.05 }, // barrel-chested giant
    { sw: 0.96, hw: 1.1, belly: 1.16 }, { H: 1.03, sw: 1.12, stoop: 0.05 }, { H: 0.9, hipY: 0.86, sw: 1.0, hw: 1.16, belly: 1.2, g: 1.06 }, // a dumpling
    { H: 1.08, hipY: 1.1, hd: 0.96, sw: 1.22, belly: 0.94, stoop: 0.09 },
  ],
  elder: [{ sw: 0.9, g: 0.86, nk: 1.3, stoop: 0.18 }, { H: 1.04, sw: 1.1, hw: 1.2, g: 1.16, belly: 0.085, stoop: -0.12 }, { stoop: 0.05, hw: 1.1, belly: 0.03 }, { H: 0.9, sw: 0.86, hw: 0.95, g: 0.82, stoop: 0.2 }, { H: 1.05, sw: 1.24, g: 1.16, nk: 0.8, belly: 0.05, stoop: -0.16 }],
};
export function dims(body, seed = 1) {
  const t = TABLE[body], v = ((seed * 2654435761) >>> 0) / 4294967296, v2 = ((seed * 1597334677 + 77) >>> 0) / 4294967296, k = body === 'teen' ? 1 : 0.98 + v * 0.04, d = { body, ...t }, L = BUILD[body], m = L[buildIndex(seed, L.length)], f = (q) => m[q] ?? 1;
  const tall = f('H') * k; for (const q of ['nk', 'U', 'F']) d[q] *= tall; d.H *= tall; d.hipY *= (m.hipY ?? f('H')) * k; d.nk *= f('nk'); d.hd *= f('hd') * (1 + (tall - 1) * 0.3); d.hand *= f('hand') * (1 + (tall - 1) * 0.5); d.foot *= 1 + (tall - 1) * 0.5;
  d.wide = body === 'teen' ? 1 : 0.96 + v2 * 0.08; d.sw *= d.wide * f('sw'); d.hw *= d.wide * f('hw'); d.g *= (0.5 + 0.5 * d.wide) * f('g'); d.belly = body === 'stout' ? d.belly * f('belly') : d.belly + (m.belly || 0); d.stoop += m.stoop || 0;
  d.chinY = d.H - d.hd; d.neckY = d.chinY - d.nk; d.shY = d.neckY - 0.032 * (d.H / 1.6); d.legX = d.hw * 0.56; d.kneeY = d.ank + (d.hipY - d.ank) * 0.51;
  const T = d.neckY - d.hipY; d.T = T; d.hipsY = d.hipY + T * 0.06; d.spineY = d.hipY + T * 0.26; d.chestY = d.hipY + T * 0.56; d.arm = d.U + d.F;
  d.dirL = [Math.sin(ARM_A), -Math.cos(ARM_A), 0]; d.headC = d.chinY + d.hd * 0.55;
  d.side = Math.max(0, d.hw * 1.06 + d.belly * 0.34 + 0.062 - d.sw * 0.94) / d.arm; return d; // how far out the hands hang to clear hips and belly, in arm lengths
}
/** Bind-pose joint positions. */
function joints(d, dyn) {
  const p = [], s = (b, x, y, z = 0) => (p[b] = V(x, y, z)), [dx, dy] = d.dirL;
  s(0, 0, d.hipsY); s(1, 0, d.spineY); s(2, 0, d.chestY); s(3, 0, d.neckY - 0.01, -0.012); s(4, 0, d.chinY + 0.02, -0.006);
  for (const [k, m] of [[0, 1], [7, -1]]) { const S = [d.sw * 0.92 * m, d.shY - d.g * 0.034]; s(5 + k, 0.03 * m, d.shY); s(6 + k, S[0], S[1]); s(7 + k, S[0] + dx * d.U * m, S[1] + dy * d.U); const h = [S[0] + dx * d.arm * m, S[1] + dy * d.arm]; s(8 + k, ...h); const f = (l, x = 0, z = 0) => [h[0] + dx * l * m + x * m, h[1] + dy * l, z]; s(9 + k, ...f(d.hand * 0.5)); s(10 + k, ...f(d.hand * 0.74)); s(11 + k, ...f(d.hand * 0.16, 0, d.hand * 0.14)); }
  for (const [k, m] of [[0, 1], [4, -1]]) { s(19 + k, d.legX * m, d.hipY); s(20 + k, d.legX * m, d.kneeY, 0.004); s(21 + k, d.legX * m, d.ank, -0.01); s(22 + k, d.legX * m, d.ank * 0.35, d.foot * 0.3); }
  p[B.drL] = p[B.upL].clone(); p[B.drR] = p[B.upR].clone(); s(27, 0, d.hipY + 0.02); for (let b = 28; b < B.drL; b++) { const q = dyn[b]; s(b, ...(q?.at || [0, d.headC, 0])); } return p;
}

// pose vector layout -----------------------------------------------------------------------------------------------
export const P = { hipP: 0, hipR: 3, spine: 6, chest: 9, head: 12, shrug: 15, armL: 17, armR: 36, legL: 55, legR: 62, N: 69 };
export const A = { pos: 0, space: 3, pole: 4, eul: 7, g: 10, dir: 11, pal: 14, curl: 17, th: 18 };
const KEEP = [0.25, 0.5, 0.75, 1];
export const L = { pos: 0, pitch: 3, yaw: 4, toe: 5, out: 6 };

const t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = Q(), q2 = Q(), q3 = Q(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), m1 = new THREE.Matrix4(), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const euler = (q, p, i, k = 1) => q.setFromEuler(eu.set(p[i] * k, p[i + 1] * k, p[i + 2] * k, 'YXZ'));
const basis = (q, d, n) => { t1.copy(d).normalize(); t2.copy(n).addScaledVector(t1, -n.dot(t1)).normalize(); t3.crossVectors(t1, t2); m1.makeBasis(t1, t2, t3); return q.setFromRotationMatrix(m1); };

export class Rig {
  /** dyn: { boneIndex: {at:[x,y,z], tail:[x,y,z], k, drag, grav, max} } */
  constructor(d, dyn) {
    this.d = d; this.bind = joints(d, dyn); this.bones = []; this.pos = []; this.q = [];
    for (let i = 0; i < BONES; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = true; this.bones.push(b); this.pos.push(this.bind[i].clone()); this.q.push(Q()); if (i) { this.bones[PARENT[i]].add(b); b.position.copy(this.bind[i]).sub(this.bind[PARENT[i]]); } else b.position.copy(this.bind[0]); }
    const inv = this.bind.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); this.skeleton = new THREE.Skeleton(this.bones, inv);
    this.off = this.bind.map((p, i) => (i ? p.clone().sub(this.bind[PARENT[i]]) : p.clone()));
    this.side = [1, -1].map((m) => { const dir = V(d.dirL[0] * m, d.dirL[1], 0), n = V().crossVectors(dir, V(0, 0, -1)).normalize(); return { m, dir, inv: basis(Q(), dir, n).invert(), pal: basis(Q(), dir, V(-Math.cos(ARM_A) * m, -Math.sin(ARM_A), 0)).invert() }; });
    const ld = V(0, -1, 0); this.legInv = basis(Q(), ld, V().crossVectors(ld, Z)).invert();
    this.springs = Object.entries(dyn).filter(([, v]) => v.tail).map(([b, v]) => ({ b: +b, tail: V(...v.tail), len: V(...v.tail).length(), cur: V(), prev: V(), k: v.k ?? 60, drag: v.drag ?? 6, grav: v.grav ?? 0, max: v.max ?? 0.9, live: false }));
    this.look = { x: 0, y: 0 }; this.handW = [V(), V()]; this.wp = V(); this.wq = Q(); this.last = V(1e9); this.legQ = Q(); this.hull = null; this.sitK = 0; this.shift = [V(), V()]; this.swing = [V(), V()]; this.free = { on: false, shift: [V(), V()], swing: [V(), V()] }; // free: the same, eased over time
  }
  set(b, q) { this.q[b].copy(q); const p = PARENT[b]; if (p < 0) this.bones[b].quaternion.copy(q); else this.bones[b].quaternion.copy(this.q[p]).invert().multiply(q); }
  place(b) { const p = PARENT[b]; this.pos[b].copy(this.off[b]).applyQuaternion(this.q[p]).add(this.pos[p]); }
  fk(b, e) { this.place(b); this.set(b, q3.copy(this.q[PARENT[b]]).multiply(e)); }
  /** p: pose Float32Array in root space */
  solve(p, dt = 0) {
    const { d, pos, bind } = this; pos[0].copy(bind[0]); pos[0].x += p[0]; pos[0].y += p[1]; pos[0].z += p[2]; this.bones[0].position.copy(pos[0]); this.set(0, euler(q1, p, P.hipR));
    this.fk(1, euler(q1, p, P.spine)); this.fk(2, euler(q1, p, P.chest));
    eu.set(p[12] * 0.4 + this.look.x * 0.35, p[13] * 0.4 + this.look.y * 0.35, p[14] * 0.4, 'YXZ'); this.fk(3, q1.setFromEuler(eu)); eu.set(p[12] * 0.6 + this.look.x * 0.65, p[13] * 0.6 + this.look.y * 0.65, p[14] * 0.6, 'YXZ'); this.fk(4, q1.setFromEuler(eu));
    for (let s = 0; s < 2; s++) this.leg(p, s); if (this.hull) ready(this); for (let s = 0; s < 2; s++) this.reach(p, s, dt); this.free.on = true; this.legQ.copy(this.q[B.legL]).slerp(this.q[B.legR], 0.5);
    this.fk(B.hat, q1.identity());
  }
  /** an arm that hangs free is solved once; one that touches the clothes is tried out roughly first and drawn once at the end */
  reach(p, s, dt) {
    const A = this.shift[s], C = this.swing[s], F = this.free, fa = F.shift[s], fc = F.swing[s]; A.set(0, 0, 0); C.set(0, 0, 0); if (!this.hull) return this.arm(p, s);
    const calm = F.on && !fa.x && !fa.z && !fc.x && !fc.z; this.arm(p, s, calm ? 0 : 1); let n = 0; while (n < 5 && this.clear(s)) { this.arm(p, s, 2); n++; } if (calm && !n) return;
    const k = dt > 0 && F.on ? 1 - Math.exp(-20 * dt) : 1; fa.lerp(A, k); fc.lerp(C, k); if (!n && fa.lengthSq() + fc.lengthSq() < 1e-9) { fa.set(0, 0, 0); fc.set(0, 0, 0); } A.copy(fa); C.copy(fc); this.arm(p, s);
  }
  /** pushes hand and elbow out of the clothes they would sink into; false once the arm lies free */
  clear(s) {
    const k = s * 7, g = this.d.g ** 0.5, E = this.pos[7 + k], W = this.pos[8 + k], out = this._o ||= V(), e = this._e ||= V(), h = this._h ||= V(); e.set(0, 0, 0); h.set(0, 0, 0); let ew = 0, hw = 0;
    for (const f of KEEP) { const x = depth(this, E.x + (W.x - E.x) * f, E.y + (W.y - E.y) * f, E.z + (W.z - E.z) * f, 0.03 * g, out); if (x <= 0) continue; e.addScaledVector(out, (1 - f) * x); ew += x; h.addScaledVector(out, f * x); hw += x; }
    for (let b = 8; b < 11; b++) { const P = this.pos[b + k], x = depth(this, P.x, P.y, P.z, b === 8 ? 0.028 * g : 0.02, out); if (x > 0) { h.addScaledVector(out, x); hw += x; } }
    if (!ew && !hw) return false; if (ew) this.swing[s].addScaledVector(e, 1.3 / ew / 0.14); if (hw) this.shift[s].addScaledVector(h, 0.9 / hw).clampLength(0, 0.3); return true;
  }
  /** rough: only where elbow, wrist and fingers are; 2 = the shoulder has not moved since */
  arm(p, s, rough = 0) {
    const o = s ? P.armR : P.armL, k = s * 7, S = this.side[s], m = S.m, { U, F } = this.d, sh = p[P.shrug] * 1, fw = p[P.shrug + 1];
    if (rough < 2) { this.fk(5 + k, q1.setFromEuler(eu.set(0, -fw * m, sh * m, 'YXZ'))); this.place(6 + k); } const a = this.pos[6 + k];
    const T = t4.set(p[o], p[o + 1], p[o + 2]).sub(this.bind[2]).applyQuaternion(this.q[2]).add(this.pos[2]), sp = p[o + 3];
    T.x += (p[o] - T.x) * sp; T.y += (p[o + 1] - T.y) * sp; T.z += (p[o + 2] - T.z) * sp; T.add(this.shift[s]).sub(a);
    let l = T.length(); const l1 = clamp(l, Math.abs(U - F) + 0.02, (U + F) * 0.995); T.multiplyScalar(l1 / (l || 1)); l = l1;
    const dir = this._d ||= V(), pole = this._p ||= V(), n = this._n ||= V(), up = this._u ||= V(), fo = this._f ||= V();
    dir.copy(T).normalize(); pole.set(p[o + 4] * m, p[o + 5], p[o + 6]).applyQuaternion(q1.copy(this.q[2]).slerp(q2.identity(), sp)); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); if (this.hull) { pole.add(this.swing[s].clampLength(0, 0.85)); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); }
    const ca = clamp((U * U + l * l - F * F) / (2 * U * l), -1, 1), sa = Math.sqrt(1 - ca * ca); up.copy(dir).multiplyScalar(ca).addScaledVector(pole, sa); fo.copy(T).addScaledVector(up, -U).normalize(); n.crossVectors(dir, pole);
    // loose cloth over the arm: follows where the upper arm points but never its twist, and slides back towards the shoulder as the arm goes up
    if (!rough) { const b = B.drL + s, d0 = this.d.belly, c = this.q[5 + k]; this.place(b); t1.copy(up).applyQuaternion(q1.copy(c).invert()); let el = Math.atan2(t1.x * m, -t1.y); if (el < -1) el += 2 * Math.PI; el = clamp(el, -0.3, 2.25); const lift = clamp((el - ARM_A) / 2.4), fz = clamp(t1.z * (1 - Math.min(0.75, 0.25 + d0 * 2.6)) * (1 - 0.7 * lift), -0.6, 0.6); q2.setFromAxisAngle(Z, (el - ARM_A) * m); /* round the shoulder first, then a little forward: never through the unstable straight-up case */ q2.premultiply(q1.setFromAxisAngle(X, -Math.asin(fz))); this.set(b, q3.copy(c).multiply(q2)); this.bones[b].scale.setScalar(1 - 0.2 * lift); }
    basis(q2, up, n).multiply(S.inv); if (rough) this.q[6 + k].copy(q2); else this.set(6 + k, q2); this.place(7 + k); const qf = this._qf ||= Q(); basis(qf, fo, n).multiply(S.inv);
    // hand: relative to the forearm, blended to an explicit world (root space) fingers/palm frame
    const qh = this._qh ||= Q(); qh.copy(qf).multiply(q1.setFromEuler(eu.set(p[o + 7], p[o + 8] * m, p[o + 9] * m, 'YXZ')));
    if (p[o + 10] > 0.001) { t4.set(p[o + 11] * m, p[o + 12], p[o + 13]); up.set(p[o + 14] * m, p[o + 15], p[o + 16]); basis(q2, t4, up).multiply(S.pal); qh.slerp(q2, Math.min(1, p[o + 10])); }
    // spread half of the twist into the forearm so the wrist never pinches
    q1.copy(qf).invert().multiply(qh); const dt = q1.x * S.dir.x + q1.y * S.dir.y; let ang = 2 * Math.atan2(dt, q1.w); if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI; qf.multiply(q2.setFromAxisAngle(S.dir, clamp(ang, -1.8, 1.8) * 0.5));
    if (rough) { this.q[7 + k].copy(qf); this.place(8 + k); this.q[8 + k].copy(qh); this.place(9 + k); this.q[9 + k].copy(qh).multiply(q1.setFromAxisAngle(Z, -p[o + 17] * 1.25 * m)); this.place(10 + k); return; }
    this.set(7 + k, qf); this.place(8 + k); this.set(8 + k, qh); this.handW[s].copy(this.off[9 + k]).multiplyScalar(0.9).applyQuaternion(qh).add(this.pos[8 + k]);
    // fingers curl towards the palm around the z axis (palm faces inwards at rest)
    const c = p[o + 17]; q1.setFromAxisAngle(Z, -c * 1.25 * m); this.fk(9 + k, q1); q1.setFromAxisAngle(Z, -c * 1.35 * m); this.fk(10 + k, q1); const th = p[o + 18]; q1.setFromEuler(eu.set(th * 0.45, 0, -th * 0.7 * m, 'YXZ')); this.fk(11 + k, q1);
  }
  leg(p, s) {
    const o = s ? P.legR : P.legL, k = s * 4, m = s ? -1 : 1, d = this.d, a = d.hipY - d.kneeY, b = d.kneeY - d.ank; this.place(19 + k); const H = this.pos[19 + k], bi = this.bind[21 + k];
    const T = t4.set(bi.x + p[o] * m, bi.y + p[o + 1], bi.z + p[o + 2]).sub(H); let l = T.length(); const l1 = clamp(l, 0.08, (a + b) * 0.9985); T.multiplyScalar(l1 / (l || 1)); l = l1;
    const dir = this._d ||= V(), pole = this._p ||= V(), n = this._n ||= V(), up = this._u ||= V(), fo = this._f ||= V(); dir.copy(T).normalize(); pole.set(p[o + 6] * m, 0.12, 1).applyQuaternion(q1.copy(this.q[0]).slerp(q2.identity(), 0.4)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const ca = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1), sa = Math.sqrt(1 - ca * ca); up.copy(dir).multiplyScalar(ca).addScaledVector(pole, sa); fo.copy(T).addScaledVector(up, -a).normalize(); n.crossVectors(dir, pole);
    this.set(19 + k, basis(q2, up, n).multiply(this.legInv)); this.place(20 + k); this.set(20 + k, basis(q2, fo, n).multiply(this.legInv)); this.place(21 + k);
    this.set(21 + k, q2.setFromEuler(eu.set(p[o + 3], p[o + 4] * m, 0, 'YXZ'))); q1.setFromAxisAngle(X, p[o + 5]); this.fk(22 + k, q1);
  }
  /** world-space verlet springs for hair, scarf, skirts and hats */
  spring(root, dt) {
    root.updateWorldMatrix(true, false); root.matrixWorld.decompose(this.wp, this.wq, t1); const sc = t1.x, jump = this.wp.distanceToSquared(this.last) > 1; this.last.copy(this.wp); const h = Math.min(dt, 1 / 20);
    for (const s of this.springs) {
      this.place(s.b); const pq = s.b === B.sway ? this.legQ : this.q[PARENT[s.b]], hd = t2.copy(this.pos[s.b]).multiplyScalar(sc).applyQuaternion(this.wq).add(this.wp), rest = t3.copy(s.tail).applyQuaternion(pq).applyQuaternion(this.wq), len = s.len * sc; rest.normalize();
      if (!s.live || jump || h <= 0) { if (h > 0 || !s.live) { s.cur.copy(rest).multiplyScalar(len).add(hd); s.prev.copy(s.cur); s.live = true; } }
      else { const n = Math.ceil(h / 0.017), e = h / n; for (let i = 0; i < n; i++) { const dr = Math.exp(-s.drag * e); t1.copy(s.cur).sub(s.prev).multiplyScalar(dr); s.prev.copy(s.cur); s.cur.add(t1); t1.copy(rest).multiplyScalar(len).add(hd).sub(s.cur); s.cur.addScaledVector(t1, Math.min(0.9, s.k * e * e * 4)); s.cur.y -= s.grav * e * e; t1.copy(s.cur).sub(hd).normalize(); const c = t1.dot(rest); if (c < Math.cos(s.max)) { t4.copy(t1).addScaledVector(rest, -c).normalize(); t1.copy(rest).multiplyScalar(Math.cos(s.max)).addScaledVector(t4, Math.sin(s.max)); } s.cur.copy(t1).multiplyScalar(len).add(hd); } }
      t1.copy(s.cur).sub(hd).normalize(); q1.setFromUnitVectors(rest, t1); // world delta -> root space
      q2.copy(this.wq).invert(); q3.copy(q2).multiply(q1).multiply(this.wq).multiply(pq); this.set(s.b, q3);
    }
  }
}
