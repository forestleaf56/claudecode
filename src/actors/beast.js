// Four-legged motion: footfall patterns locked to ground speed, three-segment legs solved to the ground, a spine that flexes with the gait.
import * as THREE from 'three';
const { sin, cos, max, min, abs, exp, hypot, sqrt, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = x => { x = clamp(x); return x * x * (3 - 2 * x); }, wrap = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), q1 = Q(), q2 = Q(), e1 = new THREE.Euler(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4();
// phase offsets for LF, RF, LH, RH
const GAITS = { walk: [.25, .75, 0, .5], trot: [0, .5, .5, 0], gallop: [.08, .22, .55, .68] };
export class BeastMotion {
  constructor(rig, phys, opt) {
    this.rig = rig; this.phys = phys; this.b = rig.bones; this.o = opt; const R = this.R = rig.rest; this.root = V(); this.yaw = 0; this.vel = V(); this.W = {}; this.T = {}; for (const n in this.b) { this.W[n] = Q(); this.T[n] = V(); }
    this.phase = Math.random(); this.t = Math.random() * 50; this.pitch = this.roll = this.sink = 0; this.gather = 0; this.legs = [];
    for (const [i, [a, b, c, d]] of [['armL', 'foreL', 'pawL', 'scapL'], ['armR', 'foreR', 'pawR', 'scapR'], ['shinL', 'hockL', 'padL', 'thighL'], ['shinR', 'hockR', 'padR', 'thighR']].entries()) {
      const L = { a, b, c, d, hind: i > 1, k: i % 2 ? -1 : 1, home: R[c].clone().setY(0), foot: R[c].y, pos: V(), from: V(), sw: -1, lift: 0, curl: 0, g: 0, l1: 0, l2: 0, l3: 0, bendF: V(), n: V().set(0, 1, 0) };
      // front: shoulder blade fixed; upper arm, forearm, cannon+paw. hind: thigh, shin, cannon.
      const top = L.hind ? R[d] : R[a], k1 = L.hind ? R[a] : R[b], k2 = L.hind ? R[b] : R[c]; L.top = L.hind ? d : a; L.mid = L.hind ? a : b; L.low = L.hind ? b : c; L.l1 = top.distanceTo(k1); L.l2 = k1.distanceTo(k2); L.l3 = L.hind ? k2.distanceTo(R[c]) : 0; L.cannon = L.hind ? V().subVectors(R[c], k2) : null; L.reach = L.l1 + L.l2; this.legs.push(L);
    }
    this.len = R.hips.y; this.plant = true;
    // pose channels an action may write
    this.p = { y: 0, z: 0, pitch: 0, roll: 0, spine: 0, twist: 0, neckP: 0, neckY: 0, headP: 0, headY: 0, headR: 0, jaw: 0, tail: 0, rear: 0, limp: 0 }; this.pawL = 0; this.lookYaw = this.lookPitch = 0;
  }
  settle() { this.plant = true; }
  update(dt, speed, dead = 0) {
    const { b, R, W, T, o, p, root } = this, S = o.scale; this.t += dt; const t = this.t, moving = speed > .15 * S ? 1 : 0, run = sm((speed / S - o.trot) / (o.run - o.trot)), trot = sm((speed / S - o.walk) / (o.trot - o.walk));
    const duty = .66 - .22 * trot - .14 * run, stride = (o.stride[0] + o.stride[1] * speed / S) * S, freq = moving ? speed / stride : .5; this.phase = (this.phase + dt * freq * moving) % 1; const cy = cos(this.yaw), sy = sin(this.yaw), TT = 1 / freq;
    for (const [i, L] of this.legs.entries()) {
      const off = GAITS.walk[i] * (1 - trot) + (trot > 0 ? GAITS.trot[i] * trot * (1 - run) + GAITS.gallop[i] * run : 0), ph = ((this.phase + (trot < .5 ? GAITS.walk[i] : run < .5 ? GAITS.trot[i] : GAITS.gallop[i])) % 1 + 1) % 1, hx = L.home.x * (1 - .3 * run), hz = L.home.z, wx = root.x + hx * cy + hz * sy, wz = root.z - hx * sy + hz * cy;
      if (this.plant) { L.pos.set(wx, 0, wz); L.sw = -1; L.lift = 0; L.curl = 0; }
      if (moving) {
        if (ph > duty) { const k = (ph - duty) / (1 - duty); if (L.sw < 0) L.from.copy(L.pos); L.sw = k; const ahead = (1 - k) * (1 - duty) * TT + duty * TT * .5, e = sm(k) * .7 + k * .3; L.pos.x = L.from.x + (wx + this.vel.x * ahead - L.from.x) * e; L.pos.z = L.from.z + (wz + this.vel.z * ahead - L.from.z) * e; L.lift = sin(PI * k) * (.10 + .10 * trot + .10 * run) * this.len; L.curl = sin(PI * clamp(k * 1.25)) * (.9 + .5 * run); }
        else { if (L.sw >= 0) { L.sw = -1; L.lift = 0; this.onStep?.(L.pos, speed); } const q = ph / duty; L.curl = -.25 * sm((q - .7) / .3); if (hypot(L.pos.x - wx, L.pos.z - wz) > stride * .8) { L.pos.x = wx; L.pos.z = wz; } }
      } else { const d = hypot(L.pos.x - wx, L.pos.z - wz), busy = this.legs.some(o2 => o2 !== L && o2.sw >= 0); if (L.sw < 0 && d > .10 * S && !busy) { L.sw = 0; L.from.copy(L.pos); } if (L.sw >= 0) { L.sw += dt / .32; const k = clamp(L.sw), e = sm(k); L.pos.x = L.from.x + (wx - L.from.x) * e; L.pos.z = L.from.z + (wz - L.from.z) * e; L.lift = sin(PI * k) * .09 * this.len; L.curl = sin(PI * k) * .6; if (k >= 1) { L.sw = -1; L.lift = L.curl = 0; this.onStep?.(L.pos, .4); } } else L.curl *= exp(-dt * 10); }
      const h = clamp(this.phys.height(L.pos.x, L.pos.z, root.y + .3) - root.y, -.7 * S, .7 * S); L.g += (h - L.g) * (this.plant ? 1 : 1 - exp(-dt * 18)); this.phys.normal(L.pos.x, L.pos.z, L.n, root.y + .3);
    }
    this.plant = false; const [a0, a1, h0, h1] = this.legs, front = (a0.g + a1.g) / 2, back = (h0.g + h1.g) / 2, span = a0.home.z - h0.home.z, k = 1 - exp(-dt * 8); this.pitch += (-Math.atan2(front - back, span) - this.pitch) * k; this.sink += ((front + back) / 2 - this.sink) * k; this.roll += (Math.atan2((a0.g + h0.g - a1.g - h1.g) / 2, .5 * S) * .4 - this.roll) * k;
    // Body: in a gallop the back bows and opens once a stride; in slower gaits it only sways.
    const ph = this.phase * 2 * PI, g = run * moving, w = moving * (1 - run), br = sin(t * 1.7) * (1 - moving), bow = g * sin(ph - 1.1) * o.bow, bob = -g * .045 * sin(ph + .3) * this.len + w * .014 * cos(ph * 2) * this.len - .02 * run * this.len;
    const setY = R.hips.y + bob + this.sink + p.y - dead * (R.hips.y - o.fall), sway = w * sin(ph) * 3.2;
    q1.setFromEuler(e1.set(this.pitch + (p.pitch + g * 7 * sin(ph + 1.9) - p.rear) * D, 0, this.roll + (p.roll + sway * .5) * D + dead * o.side * (o.roll ?? 1.45), 'YXZ')); W.hips.copy(q1); T.hips.set(sin(this.t * .5) * .004 + (dead && !(o.roll < 1) ? o.side * -dead * .25 * S : 0), setY + (p.rear > 0 ? -.10 * p.rear / 30 * this.len : 0), R.hips.z + p.z); b.hips.position.copy(T.hips); b.hips.quaternion.copy(W.hips);
    const fk = (n, par, x, y, z) => { q1.setFromEuler(e1.set(x * D, y * D, z * D, 'YXZ')); b[n].quaternion.copy(q1); W[n].multiplyQuaternions(W[par], q1); T[n].subVectors(R[n], R[par]).applyQuaternion(W[par]).add(T[par]); };
    fk('spine1', 'hips', bow * .9 + p.spine * .3 + br * .3, sway * .5 + p.twist * .3, 0); fk('spine2', 'spine1', bow + p.spine * .4 + br * .4, -sway * .3 + p.twist * .4, 0); fk('chest', 'spine2', -bow * 1.3 + p.spine * .3, -sway * .5 + p.twist * .3, 0);
    const ly = clamp(this.lookYaw, -70, 70), lp = clamp(this.lookPitch, -30, 35), lift = o.neck * (1 - .8 * run) + dead * 25; fk('neck1', 'chest', -lift * .5 + p.neckP * .5 + lp * .3 - bow * .4, ly * .35 + p.neckY * .5, 0); fk('neck2', 'neck1', -lift * .3 + p.neckP * .5 + lp * .3 + sin(t * .9) * 1.2, ly * .35 + p.neckY * .5, 0); fk('head', 'neck2', lift * .8 + p.headP + lp * .3 + bow * .3, ly * .3 + p.headY, p.headR + sin(t * .6) * 1.5); fk('jaw', 'head', p.jaw + br * .5 + 2 + run * 9 * (.6 + .4 * sin(ph * 2)), 0, 0);
    for (let i = 0; i < 4; i++) fk('tail' + i, i ? 'tail' + (i - 1) : 'hips', (i ? 3 : 0) + p.tail * (i ? .35 : 1) - run * (i ? 5 : -22) * 1 + sin(t * 1.9 - i * .7) * 4, sin(t * (o.wag ? 3.6 : 1.3) - i * .8) * (6 + 5 * moving) * (o.wag ?? 1), 0);
    for (const L of this.legs) this.leg(L, dead, cy, sy);
  }
  leg(L, dead, cy, sy) {
    const { b, R, W, T, root, o } = this, S = o.scale, top = L.top, par = L.hind ? 'hips' : 'scap' + (L.k > 0 ? 'L' : 'R');
    const dx = L.pos.x - root.x, dz = L.pos.z - root.z, tx = dx * cy - dz * sy, tz = dx * sy + dz * cy; v1.set(tx, L.foot + L.g + L.lift, tz);
    if (!L.hind) { // the shoulder blade swings with the reach of the foot
      const sw = clamp((tz - L.home.z) / (this.len * .5), -1, 1); q1.setFromAxisAngle(X, -sw * .30 * (1 - dead)); b[par].quaternion.copy(q1); W[par].multiplyQuaternions(W.chest, q1); T[par].subVectors(R[par], R.chest).applyQuaternion(W.chest).add(T.chest);
    }
    T[top].subVectors(R[top], R[par]).applyQuaternion(W[par]).add(T[par]); if (this.rearLift && !L.hind || dead > 0) { v2.subVectors(R[L.c], R[top]); if (dead > 0) v2.applyAxisAngle(X, (L.hind ? .5 : -.35) + L.k * .12); else v2.multiplyScalar(.62).add(v3.set(0, 0, this.len * .32)); v2.applyQuaternion(W[par]).add(T[top]); v1.lerp(v2, max(dead, L.hind ? 0 : this.rearLift || 0)); }
    let tgt = v1; if (L.hind) { // hold the cannon near its standing angle, folding it as the leg lifts
      v3.copy(L.cannon).applyAxisAngle(X, clamp(L.curl, -.3, 1.3) * .75 + clamp((tz - L.home.z) / this.len, -.6, .6) * -.55); if (dead > 0) v3.applyQuaternion(q1.copy(W.hips).slerp(q2.identity(), 1 - dead)); tgt = v4.subVectors(v1, v3); }
    v2.subVectors(tgt, T[top]); const d = clamp(v2.length(), abs(L.l1 - L.l2) + .02 * S, L.reach * .998); v2.normalize(); v5.set(0, .1, L.hind ? 1 : -1).applyQuaternion(W[par]); v5.addScaledVector(v2, -v5.dot(v2)).normalize(); // knee forward behind, elbow back in front
    const c = clamp((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1), s = sqrt(1 - c * c), kn = T[L.mid].copy(v2).multiplyScalar(c * L.l1).addScaledVector(v5, s * L.l1).add(T[top]), an = T[L.low].copy(v2).multiplyScalar(d).add(T[top]);
    seg(W[top], R[L.mid], R[top], kn, T[top]); seg(W[L.mid], R[L.low], R[L.mid], an, kn); b[top].quaternion.copy(q1.copy(W[par]).invert().multiply(W[top])); b[L.mid].quaternion.copy(q1.copy(W[top]).invert().multiply(W[L.mid]));
    if (L.hind) { v6.copy(an).add(v3); seg(W[L.low], R[L.c], R[L.low], v6, an); b[L.low].quaternion.copy(q1.copy(W[L.mid]).invert().multiply(W[L.low])); }
    q2.setFromAxisAngle(X, clamp(L.curl, -.5, 1.4) * (L.hind ? .9 : 1.15)); if (L.sw < 0) { v3.copy(L.n).applyAxisAngle(Y, -this.yaw).lerp(Y, .3).normalize(); q2.premultiply(q1.setFromUnitVectors(Y, v3)); } if (dead > 0) q2.slerp(W[L.hind ? L.low : L.mid], dead); W[L.c].copy(q2); b[L.c].quaternion.copy(q1.copy(W[L.hind ? L.low : L.mid]).invert().multiply(q2));
  }
}
const D = PI / 180, s1 = V(), s2 = V(), s3 = V(), t1 = V(), t2 = V(), SX = new THREE.Vector3(1, 0, 0);
// Rotation taking a rest segment to its posed direction while keeping the leg's side axis near model X.
function seg(out, restB, restA, b, a) { s1.subVectors(restB, restA).normalize(); s3.crossVectors(SX, s1).normalize(); s2.crossVectors(s1, s3); mA.makeBasis(s2, s1, s3); t1.subVectors(b, a).normalize(); t2.crossVectors(SX, t1).normalize(); s2.crossVectors(t1, t2); mB.makeBasis(s2, t1, t2); return out.setFromRotationMatrix(mB.multiply(mA.transpose())); }
export { sm, clamp, wrap };
