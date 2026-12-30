// Human motion. A pose is a flat vector of body parameters; clips, gaits and idles all write that vector, so any of
// them blend. Limbs are solved afterwards: feet hold world positions through each stance, so they cannot slide.
import * as THREE from 'three';
const { sin, cos, abs, min, max, PI, exp, hypot, sqrt, acos, sign } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, D = PI / 180, sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// Hand positions are measured from the shoulder in arm lengths, in the turning frame of the chest. +X is her left, +Z forward.
const NAMES = ['px', 'py', 'pz', 'pyaw', 'ppit', 'prol', 'syaw', 'spit', 'srol', 'hyaw', 'hpit', 'hrol', 'rx', 'ry', 'rz', 'rsx', 'rsy', 'rsz', 'rex', 'rey', 'rez', 'lx', 'ly', 'lz', 'lnx', 'lny', 'lnz', 'rpole', 'lpole', 'rcurl', 'lcurl', 'rclav', 'lclav', 'jaw', 'free', 'hipL', 'kneeL', 'hipR', 'kneeR', 'splay', 'lhand', 'rhand', 'foot'];
// At rest one leg carries: [outward, forward, extra toe-out] for the free leg, then the standing one. Set motion.easy (0..1) and motion.lead (+1: left carries).
const STANCE = [[.030, .115, .26], [-.030, -.030, -.02]];
export const P = Object.fromEntries(NAMES.map((n, i) => [n, i])), SIZE = NAMES.length;
export const pose = (o, from) => { const a = new Float32Array(from ?? SIZE); for (const k in o) { const v = o[k]; if (k === 'r') [a[P.rx], a[P.ry], a[P.rz]] = v; else if (k === 'rs') [a[P.rsx], a[P.rsy], a[P.rsz]] = v; else if (k === 're') [a[P.rex], a[P.rey], a[P.rez]] = v; else if (k === 'l') [a[P.lx], a[P.ly], a[P.lz]] = v; else if (k === 'ln') [a[P.lnx], a[P.lny], a[P.lnz]] = v; else if (k in P) a[P[k]] = v; else throw new Error('pose ' + k); } return a; };
export const REST = pose({ r: [-.10, -.93, .10], rs: [0, .15, 1], re: [0, -1, .15], l: [.13, -.92, .08], ln: [1, 0, 0], rcurl: .25, lcurl: .25 });
/** keys: [[time 0..1, poseObject], ...]. Missing fields carry over from the key before. */
export function clip(keys, opt = {}) { let last = opt.base ?? REST; const K = keys.map(([t, o]) => { last = pose(o, last); return { t, p: last }; }); return { K, fadeIn: .08, fadeOut: .28, ...opt }; }
export function sample(c, t, out) {
  const K = c.K; let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const a = K[max(0, i - 1)], b = K[i], d = K[min(K.length - 1, i + 1)], e = K[min(K.length - 1, i + 2)], h = max(d.t - b.t, 1e-5), u = clamp((t - b.t) / h), u2 = u * u, u3 = u2 * u;
  for (let k = 0; k < SIZE; k++) {
    // Monotone tangents: a held key really holds and nothing overshoots.
    const s = (d.p[k] - b.p[k]) / h, s0 = b === a ? 0 : (b.p[k] - a.p[k]) / max(b.t - a.t, 1e-5), s1 = e === d ? 0 : (e.p[k] - d.p[k]) / max(e.t - d.t, 1e-5), m0 = s * s0 <= 0 ? 0 : 2 * s * s0 / (s + s0), m1 = s * s1 <= 0 ? 0 : 2 * s * s1 / (s + s1);
    out[k] = (2 * u3 - 3 * u2 + 1) * b.p[k] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * d.p[k] + (u3 - u2) * h * m1;
  }
  return out;
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), q1 = Q(), q2 = Q(), q3 = Q(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const basis = (out, a, b) => { v5.copy(a).normalize(); v6.crossVectors(b, v5).normalize(); v4.crossVectors(v5, v6); return out.makeBasis(v6, v5, v4); }; // Y along a, Z near b

export class HumanMotion {
  constructor(rig, ground, { height = 1 } = {}) {
    this.rig = rig; this.ground = ground; this.b = rig.bones; const R = this.R = rig.rest;
    this.root = new THREE.Vector3(); this.yaw = 0; this.vel = new THREE.Vector3(); this.pose = new Float32Array(REST); this.tmp = new Float32Array(SIZE); this.world = {}; for (const n in this.b) this.world[n] = Q();
    this.pos = {}; for (const n in this.b) this.pos[n] = V();
    this.armL = {}; this.phase = 0; this.air = 0; this.t = Math.random() * 40; this.sink = 0; this.look = { yaw: 0, pitch: 0, w: 0 }; this.lookYaw = this.lookPitch = 0; this.blinkAt = 2; this.blink = 0; this.talk = 0; this.stride = 0; this.onStep = null;
    this.legLen = R.thighL.distanceTo(R.calfL) + R.calfL.distanceTo(R.footL); this.scale = this.legLen / .80; this.ankle = R.footL.y; this.side = {};
    for (const s of 'LR') {
      const u = R['upperarm' + s], f = R['forearm' + s], h = R['hand' + s], k = s === 'L' ? 1 : -1; this.armL[s] = u.distanceTo(f) + f.distanceTo(h);
      const ax = V().subVectors(R['f21' + s], R['f51' + s]).normalize(), fd = V().subVectors(R['f31' + s], h).normalize(), nr = V().crossVectors(ax, fd).normalize(); v1.subVectors(R['f33' + s], R['f31' + s]); if (v1.addScaledVector(fd, -v1.dot(fd)).dot(nr) < 0) nr.negate();
      const curl = V().crossVectors(fd, nr).normalize(), th = V().subVectors(R['f13' + s], R['f11' + s]).normalize(), tc = V().crossVectors(th, nr).normalize();
      this.side[s] = { k, ax, fd, nr, curl, tc, armDir: V().subVectors(h, f).normalize(), upDir: V().subVectors(f, u).normalize(), up: u.distanceTo(f), fore: f.distanceTo(h), hip: V().set(R['foot' + s].x * .92, 0, R['foot' + s].z), ball: V().subVectors(R['toe' + s], R['foot' + s]), pos: V(), from: V(), to: V(), yaw: 0, fromYaw: 0, sw: -1, lift: 0, pitch: 0, dur: .3, ground: 0, planted: true, n: V().set(0, 1, 0) };
    }
    const M = rig.meta; this.grip = M.gripAxis ? { shaft: V().fromArray(M.gripAxis), edge: V().subVectors(V().fromArray(M.axeHeel), V().fromArray(M.grip)) } : { shaft: this.side.R.ax.clone(), edge: this.side.R.fd.clone() };
    this.grip.edge.addScaledVector(this.grip.shaft, -this.grip.edge.dot(this.grip.shaft)).normalize(); this.shieldOut = M.shieldOut ? V().fromArray(M.shieldOut) : null; this.gripRest = basis(new THREE.Matrix4(), this.grip.shaft, this.grip.edge).invert().clone();
    this.plantNow = true;
  }
  /** Snap the feet under the body after a teleport. */
  settle() { this.plantNow = true; }
  /** Write walking, running and idling into p. gait: 0 stand, 1 walk, 2 run, 3 sprint. */
  locomotion(p, dt, speed, dirX, dirZ, style) {
    const t = this.t, ph = this.phase * 2 * PI, S = this.scale, w = clamp(speed / (1.2 * S)), run = sm((speed / S - 2.1) / 1.7), spr = sm((speed / S - 5.0) / 1.5), walk = w * (1 - run), idle = 1 - w;
    p.set(style ?? REST); const s1 = sin(ph), c1 = cos(ph), c2 = cos(ph * 2 + .5), br = sin(t * 1.55), sway = sin(t * .43) + .4 * sin(t * .91 + 1);
    // phase 0: her left foot lands. Pelvis vaults over the stance leg in a walk, sinks into it in a run.
    p[P.px] += (.020 * walk * sin(ph + .6) + .012 * run * sin(ph + .4)) * S + .012 * idle * sway * S; p[P.py] += (-.020 * w - .018 * walk * cos(ph * 2) + run * (-.045 + .040 * -cos(ph * 2 - .9)) - .02 * spr) * S - .003 * idle * abs(sway); p[P.pz] += .01 * run;
    p[P.pyaw] += -(6 * walk + 9 * run) * c1 * dirZ; p[P.prol] += (3.2 * walk + 3 * run) * sin(ph + .5) + idle * sway * .9; p[P.ppit] += 1.5 * walk + 6 * run * dirZ + 5 * spr * dirZ; p[P.syaw] += (9 * walk + 17 * run + 5 * spr) * c1 * dirZ; p[P.spit] += 1.5 * walk + (6 * run + 9 * spr) * dirZ + 1.2 * c2 * run + idle * br * .7; p[P.srol] += -(2.6 * walk + 2.5 * run) * sin(ph + .5) - (4 * run) * dirX - idle * sway * 1.1;
    p[P.hpit] += -(2 * run + 4 * spr) * dirZ - c2 * .8 * w; p[P.hyaw] += idle * 5 * sin(t * .21) * (sin(t * .13) > 0 ? 1 : .2);
    // Arms: the loaded hand swings less than a free one.
    const sr = this.swingR ?? .6, sl = this.swingL ?? .35, bend = .30 * run + .10 * spr;
    p[P.rz] += (-(.30 * walk) * c1 * sr - .42 * run * c1 * sr + .20 * run); p[P.ry] += .05 * walk * abs(c1) * sr + bend * .9 + .10 * run * -c1 * sr; p[P.rx] += -.05 * run + .10 * run * -c1 * sr;
    p[P.lz] += ((.30 * walk) * c1 * sl + .42 * run * c1 * sl + .20 * run); p[P.ly] += .05 * walk * abs(c1) * sl + bend * .9 + .10 * run * c1 * sl; p[P.lx] += .04 * run - .10 * run * c1 * sl;
    p[P.rclav] += 2 * run + br * idle * .8; p[P.lclav] += 2 * run + br * idle * .8; p[P.rsy] += .35 * run + .15 * walk * -c1 * sr;
  }
  /** action: {c, t} sampled over the locomotion pose by weight w; upper limits it to the arms and chest. */
  overlay(p, src, w, upper = false) { if (w <= 0) return; for (let k = 0; k < SIZE; k++) { if (upper && (k < 6 || k >= P.free && k <= P.splay)) continue; p[k] += (src[k] - p[k]) * w; } }

  feet(dt, speed, grounded, p) {
    const S = this.scale, v = this.vel, run = sm((speed / S - 2.1) / 1.7), spr = sm((speed / S - 5.0) / 1.5), duty = .62 - .30 * run - .07 * spr, free = speed > .25, cy = cos(this.yaw), sy = sin(this.yaw);
    // Cadence rises with speed the way people's does: about 1.7 steps a second at a walk, 3.3 at a sprint.
    const step = (.36 + .235 * speed / S + .10 * run) * S, freq = free ? speed / (2 * max(step, .3)) : 1.1; this.freq = freq; const old = this.phase; if (free) this.phase = (this.phase + dt * freq) % 1; const T = 1 / freq;
    for (const s of 'LR') {
      const F = this.side[s], ph = ((this.phase - (s === 'L' ? 0 : .5)) % 1 + 1) % 1, ux = F.hip.x * cy + F.hip.z * sy, uz = -F.hip.x * sy + F.hip.z * cy, narrow = 1 - .35 * run, ease = free ? 0 : this.easy ?? 0, st = STANCE[(this.lead ?? 1) * F.k > 0 ? 1 : 0], sx = st[0] * F.k * ease * S, sz = st[1] * ease * S, toe = .16 + st[2] * ease; // running feet land near the midline
      const homeX = this.root.x + ux * narrow + sx * cy + sz * sy, homeZ = this.root.z + uz * narrow - sx * sy + sz * cy;
      if (this.plantNow) { F.pos.set(homeX, 0, homeZ); F.yaw = this.yaw + F.k * toe; F.sw = -1; F.pitch = 0; F.lift = 0; }
      if (!grounded) { F.sw = -1; F.pos.x = homeX; F.pos.z = homeZ; F.yaw = this.yaw + F.k * .1; F.wasAir = true; continue; }
      if (free) {
        const swing = ph > duty, k = (ph - duty) / (1 - duty);
        if (swing && !(F.sw >= 0) ) { F.from.copy(F.pos); F.fromYaw = F.yaw; F.sw = 0; F.lift0 = F.pitch; }
        if (swing) {
          F.sw = k; const left = (1 - k) * (1 - duty) * T, ahead = left + duty * T * .5; F.to.set(homeX + v.x * ahead, 0, homeZ + v.z * ahead); const e = sm(k) * .7 + k * .3; F.pos.x = F.from.x + (F.to.x - F.from.x) * e; F.pos.z = F.from.z + (F.to.z - F.from.z) * e;
          F.yaw = F.fromYaw + wrap(this.yaw + F.k * (.12 - .08 * run) - F.fromYaw) * sm(k); F.lift = (sin(PI * min(1, k * 1.08)) * (.055 + .03 * (1 - run)) + run * .20 * sin(PI * clamp(k * 1.25)) ** 1.5 + .05 * spr * sin(PI * k)) * S;
          F.pitch = F.lift0 * (1 - sm(k * 2.2)) + (30 + 25 * run) * D * sin(PI * clamp(k * 1.6)) * (k < .62 ? 1 : 0) - 17 * D * sm((k - .55) / .4) * (1 - .55 * run); 
        } else {
          if (F.sw >= 0) { F.sw = -1; F.lift = 0; this.onStep?.(s, F.pos, speed); }
          const q = ph / duty; F.pitch = q < .16 ? -17 * D * (1 - .55 * run) * (1 - q / .16) : (34 + 18 * run) * D * sm((q - .58) / .42); F.lift = 0;
        }
      } else {
        // Standing: hold the plant; step back under the body one foot at a time when it drifts or turns too far.
        const lead = s === 'L', A = lead ? this.advance : null, dx = homeX + (A ? A.x : 0) - F.pos.x, dz = homeZ + (A ? A.z : 0) - F.pos.z, dy = wrap(this.yaw + F.k * toe - F.yaw), other = this.side[s === 'L' ? 'R' : 'L'], spread = p[P.foot];
        if (F.sw < 0 && other.sw < 0 && !this.lock && (hypot(dx, dz) > (this.advance && !lead ? .38 : .075) * S || abs(dy) > .5)) { F.sw = 0; F.from.copy(F.pos); F.fromYaw = F.yaw; F.dur = A ? .17 : .30; }
        if (F.sw >= 0) { F.sw += dt / (F.dur || .3); const k = clamp(F.sw), e = sm(k); if (F.dur === undefined) F.dur = .3; F.pos.x = F.from.x + (homeX + (A ? A.x : 0) - F.from.x) * e; F.pos.z = F.from.z + (homeZ + (A ? A.z : 0) - F.from.z) * e; F.yaw = F.fromYaw + wrap(this.yaw + F.k * toe - F.fromYaw) * e; F.lift = sin(PI * k) * .05 * S; F.pitch = 14 * D * sin(PI * k); if (k >= 1) { F.sw = -1; F.lift = F.pitch = 0; this.onStep?.(s, F.pos, .4); } } else { F.pitch *= exp(-dt * 14); F.lift = 0; }
      }
      if (F.wasAir) { F.wasAir = false; F.sw = -1; F.lift = 0; }
    }
    if (!free) this.phase = this.side.R.sw >= 0 ? .1 : this.phase; this.plantNow = false;
  }
  /** Solve the skeleton for the current pose vector. root is the ground point under her. */
  solve(dt, p, grounded = true) {
    const { b, R, world: W, pos: T } = this, S = this.scale; this.t += dt; const setQ = (n, q) => W[n].copy(q); const free = clamp(p[P.free] + (grounded ? 0 : 1));
    // Ground under each foot, then drop the pelvis so the lower leg still reaches.
    let low = 0, sum = 0; for (const s of 'LR') { const F = this.side[s]; const h = this.ground.height(F.pos.x, F.pos.z, this.root.y) - this.root.y; F.ground += (clamp(h, -.55, .55) - F.ground) * (F.ready ? 1 - exp(-dt * 22) : 1); F.ready = true; low = min(low, F.ground); sum += F.ground; this.ground.normal(F.pos.x, F.pos.z, F.n, this.root.y); }
    const target = grounded ? low * .86 + max(0, sum * .5) * .25 : 0; this.sink += (target - this.sink) * (1 - exp(-dt * 12)); if (dt > .5) this.sink = target;
    q1.setFromEuler(e1.set(p[P.ppit] * D, p[P.pyaw] * D, p[P.prol] * D, 'YXZ')); setQ('hips', q1);
    T.hips.set(R.hips.x + p[P.px], R.hips.y + p[P.py] + this.sink * (1 - p[P.free]), R.hips.z + p[P.pz]);
    // Keep the standing leg inside its reach: lower the hips rather than letting the foot leave the ground.
    const cy = cos(-this.yaw), sy = sin(-this.yaw);
    for (const s of 'LR') {
      const F = this.side[s], dx = F.pos.x - this.root.x, dz = F.pos.z - this.root.z; F.lx = dx * cy + dz * sy; F.lz = -dx * sy + dz * cy; F.ly = F.ground + F.lift; const yw = F.yaw - this.yaw, pt = F.pitch;
      // pivot on the ball when the heel is up, on the heel when the toe is up
      const bz = F.ball.z, by = -this.ankle; let ax = 0, ay = this.ankle, az = 0; if (pt > 0) { ay = this.ankle * cos(pt) + bz * sin(pt); az = bz - bz * cos(pt) + this.ankle * sin(pt); } else if (pt < 0) { ay = this.ankle * cos(pt) - .05 * sin(pt); az = -.05 + .05 * cos(pt) + this.ankle * sin(pt); }
      F.ax = F.lx + sin(yw) * az; F.az = F.lz + cos(yw) * az; F.ay = F.ly + ay; F.yw = yw;
    }
    let drop = .16 * S; if (free < .99) for (let it = 0; it < 2; it++) for (const s of 'LR') {
      const F = this.side[s]; v1.subVectors(R['thigh' + s], R.hips).applyQuaternion(W.hips).add(T.hips); const h = hypot(F.ax - v1.x, F.az - v1.z), L = this.legLen * .992, mx = F.sw >= 0 ? L * .985 : L; if (h < mx) { const need = v1.y - F.ay - sqrt(mx * mx - h * h); if (need > 0) T.hips.y -= min(need, max(0, drop)) * (1 - free) * (F.sw >= 0 ? .6 : 1); drop -= max(0, need); }
    }
    b.hips.position.copy(T.hips); b.hips.quaternion.copy(W.hips);
    // Spine: spread the bend, then let the head keep its own aim.
    const fk = (n, parent, yaw, pit, rol) => { q1.setFromEuler(e1.set(pit * D, yaw * D, rol * D, 'YXZ')); b[n].quaternion.copy(q1); W[n].multiplyQuaternions(W[parent], q1); T[n].subVectors(R[n], R[parent]).applyQuaternion(W[parent]).add(T[parent]); };
    fk('spine1', 'hips', p[P.syaw] * .25, p[P.spit] * .3, p[P.srol] * .3); fk('spine2', 'spine1', p[P.syaw] * .35, p[P.spit] * .4, p[P.srol] * .4); fk('chest', 'spine2', p[P.syaw] * .4, p[P.spit] * .3, p[P.srol] * .3);
    const L = this.look, k = 1 - exp(-dt * 6); this.lookYaw += (clamp(L.yaw, -75, 75) * L.w - this.lookYaw) * k; this.lookPitch += (clamp(L.pitch, -35, 40) * L.w - this.lookPitch) * k;
    const bodyYaw = p[P.pyaw] + p[P.syaw], hy = p[P.hyaw] + this.lookYaw * 1 - bodyYaw * .85, hp = p[P.hpit] + this.lookPitch - (p[P.ppit] + p[P.spit]) * .72, hr = p[P.hrol] - (p[P.prol] + p[P.srol]) * .6; fk('neck', 'chest', hy * .4, hp * .4, hr * .4); fk('head', 'neck', hy * .6, hp * .6, hr * .6);
    this.arm('R', p, dt); this.arm('L', p, dt); this.legs(p, free); this.face(p, dt);
  }
  arm(s, p, dt) {
    const { b, R, world: W, pos: T } = this, A = this.side[s], r = s === 'R', o = r ? P.rx : P.lx, len = this.armL[s], C = 'clavicle' + s, U = 'upperarm' + s, F = 'forearm' + s, H = 'hand' + s;
    // The collarbone lifts with a raised arm.
    const raise = clamp((p[o + 1] + .45) * 24, 0, 24) + (r ? p[P.rclav] : p[P.lclav]), fwd = clamp(p[o + 2] * 14, -10, 14); q1.setFromEuler(e1.set(0, -A.k * fwd * D, A.k * raise * D)); b[C].quaternion.copy(q1); W[C].multiplyQuaternions(W.chest, q1); T[C].subVectors(R[C], R.chest).applyQuaternion(W.chest).add(T.chest); T[U].subVectors(R[U], R[C]).applyQuaternion(W[C]).add(T[C]);
    const tgt = v1.set(p[o], p[o + 1], p[o + 2]).multiplyScalar(len).applyQuaternion(W.chest), hold = this.hold; if (hold && hold.w > .01) tgt.lerp(v2.subVectors(hold[s], T[U]), hold.w); /* a hand on a prop: hold = { w, L, R } in body space */ const d = clamp(tgt.length(), abs(A.up - A.fore) + .04, len * .995); if (hold) hold.miss = max(hold.miss, tgt.length() - len * .99); tgt.normalize();
    // Pole: elbows point back, down and out.
    const pole = v2.set(A.k * (.45 + (r ? p[P.rpole] : p[P.lpole])), -.55, -.75).applyQuaternion(W.chest); pole.addScaledVector(tgt, -pole.dot(tgt)).normalize();
    const c = clamp((A.up * A.up + d * d - A.fore * A.fore) / (2 * A.up * d), -1, 1), sn = sqrt(1 - c * c), elbow = v3.copy(tgt).multiplyScalar(c * A.up).addScaledVector(pole, sn * A.up).add(T[U]), hand = T[H].copy(tgt).multiplyScalar(d).add(T[U]);
    T[F].copy(elbow);
    // Bend axis fixes the roll of both segments, so the elbow crease faces the right way.
    aim(q2, A.upDir, v6.subVectors(elbow, T[U]).normalize(), W[C]); W[U].copy(q2); b[U].quaternion.copy(q1.copy(W[C]).invert().multiply(W[U]));
    aim(q2, A.armDir, v6.subVectors(hand, elbow).normalize(), W[U]); W[F].copy(q2);
    if (r) {
      if (p[P.rhand] < .5) { // orient the tool: shaft along rs, edge along re
        const sh = v3.set(p[P.rsx], p[P.rsy], p[P.rsz]).applyQuaternion(W.chest), ed = v2.set(p[P.rex], p[P.rey], p[P.rez]).applyQuaternion(W.chest); basis(m1, sh, ed); m1.multiply(this.gripRest); W[H].setFromRotationMatrix(m1);
        const lim = q1.copy(W[F]).invert().multiply(W[H]), an = 2 * acos(clamp(abs(lim.w))); if (an > 1.9) { W[H].slerp(W[F], 1 - 1.9 / an); }
      } else W[H].copy(W[F]);
    } else {
      if (this.shieldOut) { // roll the forearm until the shield faces ln
        const dir = v2.copy(A.armDir).applyQuaternion(W[F]), cur = v3.copy(this.shieldOut).applyQuaternion(W[F]), want = v4.set(p[P.lnx], p[P.lny], p[P.lnz]).applyQuaternion(W.chest); cur.addScaledVector(dir, -cur.dot(dir)); want.addScaledVector(dir, -want.dot(dir)); const a = Math.atan2(v5.crossVectors(cur, want).dot(dir), cur.dot(want)); W[F].premultiply(q1.setFromAxisAngle(dir, a));
      }
      W[H].copy(W[F]);
    }
    // Share the hand's roll with the twist bone so the wrist never wrings.
    b[F].quaternion.copy(q1.copy(W[U]).invert().multiply(W[F])); q1.copy(W[F]).invert().multiply(W[H]); const ax = A.armDir, tw = q2.set(ax.x * (q1.x * ax.x + q1.y * ax.y + q1.z * ax.z), ax.y * (q1.x * ax.x + q1.y * ax.y + q1.z * ax.z), ax.z * (q1.x * ax.x + q1.y * ax.y + q1.z * ax.z), q1.w).normalize(); q3.identity().slerp(tw, r ? .7 : 0); b['twist' + s].quaternion.copy(q3); W['twist' + s].multiplyQuaternions(W[F], q3); b[H].quaternion.copy(q1.copy(W['twist' + s]).invert().multiply(W[H]));
    const cu = r ? p[P.rcurl] : p[P.lcurl]; for (let i = 2; i <= 5; i++) { const g = 1 + (i - 3) * .06; b[`f${i}1${s}`].quaternion.setFromAxisAngle(A.curl, cu * 1.05 * g); b[`f${i}2${s}`].quaternion.setFromAxisAngle(A.curl, cu * 1.45 * g + .08); b[`f${i}3${s}`].quaternion.setFromAxisAngle(A.curl, cu * .9 * g + .05); }
    b['f11' + s].quaternion.setFromAxisAngle(A.tc, cu * .45); b['f12' + s].quaternion.setFromAxisAngle(A.tc, cu * .5); b['f13' + s].quaternion.setFromAxisAngle(A.tc, cu * .7);
  }
  legs(p, free) {
    const { b, R, world: W, pos: T } = this;
    for (const s of 'LR') {
      const F = this.side[s], H = 'thigh' + s, K = 'calf' + s, A = 'foot' + s, l1 = R[H].distanceTo(R[K]), l2 = R[K].distanceTo(R[A]); T[H].subVectors(R[H], R.hips).applyQuaternion(W.hips).add(T.hips);
      // Free pose: hip and knee angles, used in the air, on the ground and when seated.
      const hp = (s === 'L' ? p[P.hipL] : p[P.hipR]) * D, kn = (s === 'L' ? p[P.kneeL] : p[P.kneeR]) * D; v1.set(F.k * sin(p[P.splay] * D), -cos(hp) * 1, sin(hp)).normalize().applyQuaternion(W.hips); v2.set(F.k * sin(p[P.splay] * D) * .3, -cos(hp - kn), sin(hp - kn)).normalize().applyQuaternion(W.hips);
      v3.copy(T[H]).addScaledVector(v1, l1).addScaledVector(v2, l2); const tg = v4.set(F.ax, F.ay, F.az).lerp(v3, free); v1.subVectors(tg, T[H]); const far = v1.length(), over = clamp((far - (l1 + l2) * .99) / (.16 * this.scale)) * (1 - free), d = clamp(far, .12, (l1 + l2) * .9985); v1.normalize();
      const yw = F.yw * (1 - free), pole = v2.set(sin(yw * .7) + F.k * .06, .05, cos(yw * .7)); if (free > 0) pole.lerp(v3.set(F.k * .15, .1, 1).applyQuaternion(W.hips), free); pole.addScaledVector(v1, -pole.dot(v1)).normalize();
      const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sn = sqrt(1 - c * c); T[K].copy(v1).multiplyScalar(c * l1).addScaledVector(pole, sn * l1).add(T[H]); T[A].copy(v1).multiplyScalar(d).add(T[H]);
      // Orient each segment by its direction and the knee's forward.
      seg(W[H], v5.subVectors(R[K], R[H]), v6.subVectors(T[K], T[H]), pole); seg(W[K], v5.subVectors(R[A], R[K]), v6.subVectors(T[A], T[K]), pole);
      b[H].quaternion.copy(q1.copy(W.hips).invert().multiply(W[H])); b[K].quaternion.copy(q1.copy(W[H]).invert().multiply(W[K]));
      q2.setFromEuler(e1.set(F.pitch + over * .75, F.yw, 0, 'YXZ')); if (F.sw < 0 || F.lift < .06) { const n = v3.copy(F.n).applyAxisAngle(Y, -this.yaw); n.lerp(Y, F.sw < 0 ? .1 : .5).normalize(); q2.premultiply(q3.setFromUnitVectors(Y, n)); }
      if (free > 0) q2.slerp(q3.copy(W[K]).multiply(q1.setFromAxisAngle(X, 25 * D * clamp(p[P.free] < .5 ? 1 : .3))), free);
      W[A].copy(q2); b[A].quaternion.copy(q1.copy(W[K]).invert().multiply(W[A])); b['toe' + s].quaternion.setFromAxisAngle(X, -clamp(F.pitch + over * .75, 0, .75) * (1 - free));
    }
  }
  face(p, dt) {
    const { b } = this; this.blinkAt -= dt; if (this.blinkAt < 0) { this.blink = 1; this.blinkAt = 1.6 + Math.random() * 4; } this.blink = max(0, this.blink - dt * 6.5); const bl = sin(PI * min(1, this.blink)) + (this.lids ?? 0), t = this.t;
    // Eyes lead the head and dart in small saccades.
    const sx = (Math.floor(t * 1.3) * 12.9898 % 1 - .5) * 5, ex = clamp(this.look.yaw * this.look.w - this.lookYaw, -22, 22) + sx * .7, ey = clamp(this.look.pitch * this.look.w - this.lookPitch, -14, 14); q1.setFromEuler(e1.set(ey * D, ex * D, 0)); b.eyeL.quaternion.slerp(q1, 1 - exp(-dt * 30)); b.eyeR.quaternion.copy(b.eyeL.quaternion);
    q1.setFromAxisAngle(X, clamp(bl, 0, 1.1) * .50 + ey * D * .5); b.lidUL.quaternion.copy(q1); b.lidUR.quaternion.copy(q1); q1.setFromAxisAngle(X, -clamp(bl, 0, 1) * .10); b.lidDL.quaternion.copy(q1); b.lidDR.quaternion.copy(q1);
    const talk = this.talk ? max(0, sin(t * 13) * .5 + sin(t * 21.7) * .4 + .2) * 5 * this.talk : 0; b.jaw.quaternion.setFromAxisAngle(X, (p[P.jaw] + talk) * D);
  }
}
const wrap = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }; export { wrap, sm, clamp };
// Shortest rotation from the parent's frame that points a rest direction along dir.
const a1 = V(), a2 = V(), aq = Q(); function aim(out, rest, dir, parent) { a1.copy(rest).applyQuaternion(parent); aq.setFromUnitVectors(a1, dir); return out.multiplyQuaternions(aq, parent); }
const s1 = V(), s2 = V(), s3 = V(), sA = new THREE.Matrix4(), sB = new THREE.Matrix4(); function seg(out, rest, dir, fwd) { s1.copy(rest).normalize(); s2.crossVectors(s1, Z).normalize(); s3.crossVectors(s2, s1); sA.makeBasis(s2, s1, s3); s1.copy(dir).normalize(); s2.crossVectors(s1, fwd).normalize(); s3.crossVectors(s2, s1); sB.makeBasis(s2, s1, s3); return out.setFromRotationMatrix(sB.multiply(sA.transpose())); }
