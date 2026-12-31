// The fen's own: husks, gale-hounds and the mire-stag. ctx.spawnCreature(kind, x, z) adds one to ctx.creatures; combat.js decides what blows do.
import * as THREE from 'three';
import { actorAssets, outfitMaterial, skinMaterial, eyeMaterial, hairMaterial, hairDepth } from './materials.js';
import { loadActor, Rig } from './rig.js';
import { HumanMotion, pose, clip, sample, SIZE, P } from './motion.js';
import { BeastMotion, sm, clamp, wrap } from './beast.js';
import { makePhysics } from './physics.js';
const { sin, cos, max, min, abs, exp, hypot, atan2, PI } = Math;
const KIND = {
  husk: { hp: 62, walk: 1.0, speed: 2.7, dmg: 13, reach: 1.75, wind: .72, rest: 1.35, r: .42, see: 19, stun: .9, turn: 4.5, accel: 7, fade: 16 },
  hound: { hp: 44, walk: 1.3, speed: 7.6, dmg: 10, reach: 2.6, wind: .42, rest: 1.5, r: .48, see: 26, stun: .85, turn: 6, accel: 15, fade: 16, scale: 1, beast: { scale: 1, walk: 1.2, trot: 2.6, run: 5.4, stride: [.55, .30], bow: 13, neck: 6, fall: .17, side: 1 } },
  stag: { big: 1, hp: 520, walk: 1.5, speed: 6.6, dmg: 26, reach: 4.0, wind: 1.0, rest: 1.5, r: 1.35, see: 34, stun: .4, turn: 2.0, accel: 5, fade: 40, beast: { scale: 1, walk: 1.9, trot: 4.2, run: 6.4, stride: [1.7, .32], bow: 6, neck: 8, fall: .62, side: 1 } },
  // The rarer ones load after the game has started; until then their hunts use the stand-ins that the quests name.
  wight: { man: 1, late: 1, hp: 72, walk: .9, speed: 2.9, dmg: 18, reach: 2.0, wind: .80, rest: 1.3, r: .5, see: 20, stun: .7, turn: 3.6, accel: 6, fade: 16, look: { mud: 0, glow: 0xff4208, power: 2.6 } },
  unrung: { man: 1, armed: 1, late: 1, hp: 78, walk: 1.15, speed: 3.2, dmg: 18, reach: 2.45, wind: .76, rest: 1.05, r: .48, see: 22, stun: .8, turn: 4, accel: 8, fade: 16, look: { mud: .45, glow: 0x9fd0cc, power: 1.1 } },
  ringer: { man: 1, armed: 1, big: 1, late: 1, hp: 70, walk: 1.0, speed: 3.3, dmg: 24, reach: 2.75, wind: .92, rest: .95, r: .6, see: 34, stun: .5, turn: 3.2, accel: 7, fade: 40, push: 3.4, look: { mud: .5, slick: .5, glow: 0xa8dcd2, power: 1.4 } },
  widow: { late: 1, hp: 62, walk: 1.1, speed: 4.2, dmg: 13, reach: 2.9, wind: .55, rest: 1.4, r: .62, see: 24, stun: .85, turn: 4.2, accel: 9, fade: 16, deep: 1.2, push: 4.5, at: [0, 1.4, 0, 2.6], look: { mud: .7, glow: 0xd8e0a0, power: 1.6 }, beast: { scale: 1.3, walk: 1.1, trot: 2.4, run: 5.8, stride: [.85, .30], bow: 2, neck: 0, fall: .42, roll: .55, side: 1 } },
  ram: { big: 1, late: 1, hp: 500, walk: 1.2, speed: 7.2, dmg: 25, reach: 3.0, wind: .85, rest: 1.4, r: .95, see: 32, stun: .45, turn: 2.3, accel: 6, fade: 40, push: 8, at: [0, 1.0, .2, 2.6], look: { mud: .35 }, beast: { scale: 1, walk: 1.4, trot: 3.2, run: 5.8, stride: [.95, .32], bow: 7, neck: 4, fall: .40, side: 1 } },
  eel: { late: 1, hp: 48, walk: .9, speed: 5.4, dmg: 12, reach: 2.7, wind: .5, rest: 1.5, r: .55, see: 20, stun: .85, turn: 4.5, accel: 13, fade: 16, deep: .45, push: 7, at: [0, .5, -.6, 3.2], look: { mud: .2, slick: 1, glow: 0xffb54a, power: 2.4 }, beast: { scale: .6, walk: .9, trot: 2.2, run: 5.0, stride: [.42, .26], bow: 4, neck: 6, fall: .20, roll: 1.2, wag: 3, side: 1 } },
  tarn: { big: 1, late: 1, hp: 150, walk: 1.0, speed: 4.3, dmg: 28, reach: 4.3, wind: 1.05, rest: 1.7, r: 1.55, see: 36, stun: .5, turn: 1.5, accel: 4, fade: 40, deep: 1.3, push: 4.2, at: [0, 1.4, -.5, 5.2], look: { mud: .25, slick: 1, glow: 0xb9e08c, power: .9 }, beast: { scale: 1, walk: 1.5, trot: 3.2, run: 5.6, stride: [1.35, .30], bow: 3, neck: 0, fall: 1.02, roll: .10, side: 1 } },
};
// ---------- husk poses: a body that remembers walking only roughly ----------
const LURCH = pose({ py: -.07, spit: 25, ppit: 6, hpit: -16, hrol: 11, srol: -5, rhand: 1, r: [-.20, -.80, .34], l: [.06, -.62, .58], rcurl: .28, lcurl: .22, lpole: .2, jaw: 7 }), back = { py: -.07, pz: 0, pyaw: 0, spit: 25, ppit: 6, syaw: 0, srol: -5, hpit: -16, hrol: 11, r: [-.20, -.80, .34], l: [.06, -.62, .58], rcurl: .28, lcurl: .22, jaw: 7 };
const HC = {
  rake: clip([[0, {}], [.42, { syaw: -44, pyaw: -14, spit: 6, py: -.04, pz: -.06, r: [-.66, .42, -.05], l: [.10, -.30, .72], rcurl: .12, jaw: 22, hpit: -6 }], [.50, { syaw: -40, r: [-.62, .50, .05] }], [.60, { syaw: 30, pyaw: 10, spit: 36, py: -.14, pz: .14, r: [.24, -.22, .84], l: [.30, -.66, .20], jaw: 26 }], [.74, { syaw: 40, spit: 40, r: [.46, -.52, .56] }], [1, back]], { base: LURCH }),
  grasp: clip([[0, {}], [.40, { spit: -4, py: -.02, pz: -.08, r: [-.52, .46, .36], l: [.52, .50, .36], rcurl: .1, lcurl: .1, jaw: 26, hpit: -14 }], [.52, { spit: -6, r: [-.50, .54, .36], l: [.50, .56, .36] }], [.62, { spit: 44, py: -.20, pz: .18, r: [-.10, -.24, .88], l: [.10, -.20, .88], rcurl: .7, lcurl: .7 }], [.78, { spit: 46 }], [1, back]], { base: LURCH }),
  stagger: clip([[0, {}], [.18, { spit: -22, srol: 16, syaw: 26, pz: -.12, py: -.10, hpit: 24, hrol: -16, r: [-.62, -.30, -.10], l: [.62, -.24, .18], jaw: 24 }], [.5, { spit: 10, srol: 8, py: -.14 }], [1, back]], { base: LURCH }),
  die: clip([[0, {}], [.20, { spit: -26, syaw: 20, hpit: 30, py: -.10, r: [-.6, .05, .1], l: [.6, .1, .2], jaw: 28 }], [.50, { py: -.46, spit: 4, free: 1, hipL: 30, kneeL: 112, hipR: 12, kneeR: 100, splay: 9, hpit: 10, r: [-.4, -.7, .2], l: [.4, -.7, .2] }], [.80, { py: -.80, pz: .10, ppit: 74, spit: 8, hpit: -10, hipL: 6, kneeL: 34, hipR: -4, kneeR: 22, r: [-.40, .30, .62], l: [.42, -.30, .46], jaw: 14 }], [.88, { py: -.835, ppit: 82 }], [1, { py: -.83, ppit: 81, spit: 5, hipL: 3, kneeL: 16, hipR: -4, kneeR: 10, jaw: 10 }]], { base: LURCH, hold: true }),
};
// ---------- the armed dead: upright, slow, and still holding what they held ----------
const MARCH = pose({ py: -.035, spit: 9, hpit: 2, hrol: 3, r: [-.24, -.80, .30], rs: [.10, -.42, .90], re: [0, -.92, -.38], l: [.22, -.88, .16], rcurl: 1, lcurl: .5 }), rest = { py: -.035, pz: 0, pyaw: 0, spit: 9, ppit: 0, syaw: 0, srol: 0, hpit: 2, hrol: 3, r: [-.24, -.80, .30], rs: [.10, -.42, .90], re: [0, -.92, -.38], l: [.22, -.88, .16], lcurl: .5, rclav: 0 };
const TC = {
  rake: clip([[0, {}], [.40, { pyaw: -30, syaw: -44, spit: 2, py: -.06, pz: -.08, r: [-.72, .10, -.20], rs: [-.72, .10, -.68], re: [-.68, .05, .72], l: [.10, -.34, .56] }], [.50, { pyaw: -20, syaw: -34, r: [-.72, .12, .24], rs: [-.92, .14, .30], re: [.30, 0, .95] }], [.59, { pyaw: 12, syaw: 24, spit: 16, py: -.12, pz: .12, r: [-.02, -.16, .92], rs: [-.05, .02, 1], re: [1, -.1, .05], l: [.40, -.60, -.10] }], [.72, { pyaw: 24, syaw: 44, spit: 18, r: [.52, -.28, .60], rs: [.85, -.12, .42], re: [.42, -.1, -.9] }], [1, rest]], { base: MARCH }),
  grasp: clip([[0, {}], [.42, { pyaw: -22, syaw: -20, spit: -12, py: -.01, pz: -.10, r: [-.24, .80, -.04], rs: [.04, .50, -1], re: [0, 1, .45], rclav: 18, l: [-.05, -.04, .64] }], [.50, { spit: -4, r: [-.16, .72, .40], rs: [.02, .95, .10], re: [0, -.08, 1] }], [.59, { pyaw: 6, syaw: 10, spit: 32, ppit: 8, py: -.18, pz: .14, r: [.06, -.20, .92], rs: [.02, -.10, 1], re: [0, -1, -.1], l: [.42, -.56, -.10] }], [.76, { spit: 36, py: -.20, r: [.08, -.46, .80], rs: [.04, -.42, .92], re: [0, -.92, -.4] }], [1, rest]], { base: MARCH }),
  stagger: clip([[0, {}], [.18, { spit: -16, srol: 12, syaw: 24, pz: -.12, py: -.08, hpit: 18, hrol: -12, r: [-.60, -.40, .05], rs: [-.5, .3, .8], re: [0, -.9, .3], l: [.62, -.24, .18] }], [.5, { spit: 14, srol: 6, py: -.12 }], [1, rest]], { base: MARCH }),
  die: clip([[0, {}], [.18, { spit: -14, syaw: 16, hpit: 20, py: -.06, r: [-.5, -.2, .2], rs: [-.3, .4, .8], re: [0, -.9, .4], l: [.5, -.1, .2] }], [.52, { py: -.48, spit: 14, free: 1, hipL: 32, kneeL: 114, hipR: 12, kneeR: 102, splay: 8, hpit: 26, r: [-.30, -.76, .34], rs: [0, .1, 1], re: [0, -1, 0], l: [.4, -.7, .2] }], [.70, { spit: 22 }], [.90, { py: -.80, pz: .10, ppit: 72, spit: 10, hpit: -8, hipL: 6, kneeL: 34, hipR: -4, kneeR: 22, r: [-.42, .20, .62], rs: [-.3, 0, 1], re: [1, 0, .3], l: [.42, -.30, .46], rcurl: .4 }], [1, { py: -.83, ppit: 81, spit: 5, hipL: 3, kneeL: 16, hipR: -4, kneeR: 10 }]], { base: MARCH, hold: true }),
};
class Husk {
  constructor(rig, phys, armed = false) { this.armed = armed; this.base = armed ? MARCH : LURCH; this.set = armed ? TC : HC; this.m = new HumanMotion(rig, phys); this.m.swingL = .3; this.m.swingR = .7; this.buf = new Float32Array(SIZE); this.act = new Float32Array(SIZE); this.root = this.m.root; this.lean = Math.random() * 6; }
  set yaw(v) { this.m.yaw = v; } settle() { this.m.settle(); }
  set onStep(f) { this.m.onStep = (s, p, v) => f(p, v); }
  start(name, dur) { if (name === 'attack') name = Math.random() < .6 ? 'rake' : 'grasp'; this.a = { c: this.set[name] ?? this.set.rake, t: 0, dur }; }
  look(y, p, w) { const L = this.m.look; L.yaw = y; L.pitch = p; L.w = w; }
  update(dt, speed, vel) {
    const m = this.m, b = this.buf; m.vel.copy(vel); m.feet(dt, speed, true, m.pose); m.locomotion(b, dt, speed, 0, 1, this.base); const ph = m.phase * 2 * PI, w = clamp(speed / 1.2) * (this.armed ? .3 : 1), t = m.t;
    // One leg drags: the trunk drops and swings over it, the arms hang late.
    b[P.py] -= .05 * w * max(0, sin(ph + .4)); b[P.srol] += 9 * w * sin(ph + .7); b[P.hrol] -= 9 * w * sin(ph + .2); b[P.syaw] += 7 * w * sin(ph - .5); b[P.spit] += 3 * sin(t * .7 + this.lean) + 5 * clamp(speed / 3); b[P.lz] += .12 * w * sin(ph - .8); b[P.hyaw] += 9 * sin(t * .37 + this.lean) * (sin(t * 1.9) > .6 ? 1.8 : 1); if (!this.armed) b[P.jaw] += 4 * max(0, sin(t * 1.3));
    const a = this.a; if (a) { a.t += dt; const over = a.t - a.dur; sample(a.c, min(1, a.t / a.dur), this.act); m.overlay(b, this.act, sm(a.t / .1) * (a.c.hold ? 1 : 1 - sm(over / .3))); if (over > .3 && !a.c.hold) this.a = null; }
    const k = 1 - exp(-dt * (a ? 40 : 14)); for (let i = 0; i < SIZE; i++) m.pose[i] += (b[i] - m.pose[i]) * k; m.solve(dt, m.pose, true);
  }
}
class Beast {
  constructor(rig, phys, kind) { this.kind = kind; this.m = new BeastMotion(rig, phys, { ...KIND[kind].beast, side: Math.random() < .5 ? 1 : -1 }); this.root = this.m.root; this.dead = 0; this.k = 0; this.base = {}; }
  set yaw(v) { this.m.yaw = v; } settle() { this.m.settle(); } set onStep(f) { this.m.onStep = f; }
  start(name, dur) { this.a = { name, t: 0, dur, v: Math.random() }; }
  look(y, p, w) { this.m.lookYaw += (y * w - this.m.lookYaw) * .12; this.m.lookPitch += (p * w - this.m.lookPitch) * .12; }
  update(dt, speed, vel) {
    const m = this.m, p = m.p, a = this.a, T = this.kind === 'tarn', S = this.kind === 'stag' || T; m.vel.copy(vel); for (const k in p) p[k] = 0; m.rearLift = 0; const graze = this.calm ?? 0; this.graze = (this.graze ?? 0) + ((graze && speed < .1 && sin(m.t * .23) > 0 ? 1 : 0) - (this.graze ?? 0)) * (1 - exp(-dt * 1.5)); p.neckP += this.graze * (T ? 5 : S ? 48 : 40); p.headP += this.graze * (T ? 0 : S ? 8 : 6); p.jaw += this.graze * 5 * max(0, sin(m.t * 4)); if (this.alert) { p.neckP += S ? 4 : 9; p.jaw += S ? 0 : 6; p.spine += S ? 0 : -3; }
    if (a) {
      a.t += dt; const q = min(1, a.t / a.dur), up = (x, y) => sm((q - x) / (y - x)), out = a.name === 'die' ? 1 : 1 - sm((a.t - a.dur) / .25);
      if (a.name === 'attack' && !S) { const c = up(0, .42) * (1 - up(.42, .56)), l = up(.42, .58) * (1 - up(.70, 1)); p.y += (-.15 * c + .16 * sin(PI * clamp((q - .42) / .36))) * out; p.z += -.10 * c + .10 * l; p.pitch += (-3 * c - 9 * l) * out; p.neckP += (14 * c - 16 * l) * out; p.headP += (-6 * c - 4 * l) * out; p.headR += 16 * l * (a.v > .5 ? 1 : -1); p.jaw += (12 * c + 34 * l * (q < .64 ? 1 : .2)) * out; p.spine += (10 * c - 8 * l) * out; p.tail += -20 * c; }
      else if (a.name === 'attack') { const c = up(0, .48) * (1 - up(.50, .60)), l = up(.50, .62) * (1 - up(.74, 1)), s = a.v > .5 ? 1 : -1; if (T && a.v < .6) { p.z += (-.55 * c + 1.0 * l) * out; p.y -= (.26 * c + .05 * l) * out; p.pitch += (-5 * c + 3 * l) * out; p.neckP += (-14 * c + 8 * l) * out; p.headP += -8 * c * out; p.jaw += (30 * c + 12 * up(.50, .56) * (1 - up(.60, .64))) * out; p.tail += -14 * c + 10 * l; } else if (a.v < .62) { p.neckP += (30 * c + 14 * l - 34 * up(.60, .72) * (1 - up(.78, 1))) * out; p.headP += (22 * c + 6 * l) * out; p.neckY += s * (-26 * c + 34 * l) * out; p.headR += s * (-12 * c + 20 * l) * out; p.z += (-.35 * c + .5 * l) * out; p.y -= (.16 * c + .08 * l) * out; p.pitch += (3 * c + 5 * l) * out; } else { p.rear = 27 * c * out; m.rearLift = c * out; p.neckP -= 12 * c; p.headP += 14 * c; p.y -= .22 * l * out; p.pitch += 7 * l * out; } p.jaw += 14 * (c + l) * out; }
      else if (a.name === 'stagger') { const c = sin(PI * min(1, q * 1.2)) * out; p.neckY += 26 * c * (a.v > .5 ? 1 : -1); p.neckP -= 12 * c; p.headR += 22 * c * (a.v > .5 ? 1 : -1); p.roll += 7 * c * (a.v > .5 ? 1 : -1); p.y -= .06 * m.len * c; p.jaw += 20 * c; }
      else if (a.name === 'howl') { const c = up(0, .25) * (1 - up(.8, 1)); p.neckP -= (S ? 26 : 34) * c; p.headP -= (S ? 14 : 22) * c; p.jaw += 26 * c; }
      else if (a.name === 'die') { const f = q * q * (3 - 2 * q); this.dead = clamp(f * 1.06 - .06 * sin(PI * clamp((q - .8) / .2))); p.neckP -= 20 * sin(PI * q); p.jaw += 18 * (1 - q * .5); p.neckY += 14 * q; }
      if (a.t > a.dur + .25 && a.name !== 'die') this.a = null;
    }
    m.update(dt, speed, this.dead);
  }
}
export async function createCreatures(ctx) {
  const A = await actorAssets(ctx), low = ctx.quality === 'low', phys = makePhysics(ctx), list = ctx.creatures = [], group = new THREE.Group(), src = {}, pool = Object.fromEntries(Object.keys(KIND).map(k => [k, []])); group.name = 'creatures'; group.userData.below = true; ctx.scene.add(group);
  for (const k of Object.keys(KIND)) { if (KIND[k].late) continue; const [n, f] = await Promise.all([low && k !== 'stag' ? null : loadActor('beast_' + k), loadActor(`beast_${k}_far`)]); src[k] = { near: n, far: f }; }
  const [ds, dn, de] = await Promise.all([A.tex('skin_drowned', true), A.tex('skinn_drowned', false), A.tex('eye_grey', true)]), hair = hairMaterial(A, { gloss: .45 }), hairD = hairDepth(A), eye = eyeMaterial(A, de); eye.color.set(0xcfd8c4); const tmp = new THREE.Vector3();
  function dressed(L, mat, sk) { L.outfit.material = mat; if (L.skin) L.skin.material = sk; if (L.eyes) L.eyes.material = eye; if (L.hair) { L.hair.material = hair; L.hair.customDepthMaterial = hairD; } }
  function bound(L, [x, y, z, r]) { for (const m of Object.values(L)) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); m.boundingBox = new THREE.Box3(new THREE.Vector3(x - r, y - r, z - r), new THREE.Vector3(x + r, y + r, z + r)); } }
  function make(kind) {
    const s = src[kind], look = KIND[kind].look, rig = new Rig(s.near ?? s.far), M = s.near ? rig.meshes : null, F = s.near ? rig.addLevel(s.far) : rig.meshes, mat = outfitMaterial(A, { side: kind === 'husk' || KIND[kind].man ? THREE.DoubleSide : THREE.FrontSide, mud: kind === 'stag' ? .35 : .8, ...look }), sk = kind === 'husk' ? skinMaterial(A, ds, dn, { scatter: .35, oil: 1.6 }) : null, us = [mat.userData.u]; if (sk) us.push(sk.userData.u);
    for (const L of [M, F]) if (L) { L.outfit.material = mat; if (L.skin) L.skin.material = sk; if (L.eyes) L.eyes.material = eye; if (L.hair) { L.hair.material = hair; L.hair.customDepthMaterial = hairD; L.hair.castShadow = L === M && kind !== 'husk'; } }
    if (kind === 'stag') for (const L of [M, F]) if (L) for (const m of Object.values(L)) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.2, .3), 3.8); m.boundingBox = new THREE.Box3(new THREE.Vector3(-3.6, -.6, -3.8), new THREE.Vector3(3.6, 5.6, 4.2)); }
    if (KIND[kind].at) for (const L of [M, F]) if (L) bound(L, KIND[kind].at);
    return { rig, M, F, us, mat, sk, mats: sk ? [mat, sk] : [mat], anim: kind === 'husk' || KIND[kind].man ? new Husk(rig, phys, !!KIND[kind].armed) : new Beast(rig, phys, kind) };
  }
  const body = kind => { const b = pool[kind].pop() ?? make(kind); return b; };
  for (const k of ['husk', 'hound', 'stag']) pool[k].push(make(k)); // so the first fight never waits on a shader
  const voice = (c, type) => ctx.events.emit('creature:voice', { kind: c.kind, type, position: c.position });
  ctx.creatureKinds = Object.keys(KIND).filter(k => !KIND[k].late);
  async function late(k) { src[k] = { near: null, far: await loadActor(`beast_${k}_far`) }; pool[k].push(make(k)); if (!ctx.creatureKinds.includes(k)) ctx.creatureKinds.push(k); }
  ctx.creatureKindsLate = Object.keys(KIND).filter(k => KIND[k].late);
  ctx.loadCreature = async k => { if (KIND[k]?.late && !src[k]) await late(k); };
  if (!ctx.lite && !ctx.view) setTimeout(async () => { for (const k of Object.keys(KIND)) if (KIND[k].late) await ctx.loadCreature(k).catch(e => console.warn('[creatures]', k, e)); }, 9000);
  // Smooth gets the light bosses of the story only: fetched on the way to the fight, offered while she is near it, and never put on the hunting board.
  let look = 0; const offered = new Set();
  function ahead(dt) {
    if ((look -= dt) > 0) return; look = .7; const Q = ctx.quest, p = ctx.player?.position, want = new Set(); if (!Q?.g || !p) return;
    for (const id in ctx.game?.data?.quests ?? {}) { const f = !Q.g.done(id) && Q.g.spec(id)?.foes; if (!f || !KIND[f.kind]?.late || f.kind === 'unrung' && f.n > 4) continue; /* six of them cost more than their stand-ins */ const o = Q.at(f.at, id); if (hypot(o.x - p.x, o.z - p.z) < 170) want.add(f.kind); }
    for (const k of want) { if (!src[k]) { if (!asked.has(k)) { asked.add(k); late(k).then(() => { offered.add(k); }, e => { asked.delete(k); console.warn('[creatures]', k, e); }); } } else if (!ctx.creatureKinds.includes(k)) { ctx.creatureKinds.push(k); offered.add(k); } }
    for (const k of offered) if (!want.has(k)) { offered.delete(k); ctx.creatureKinds.splice(ctx.creatureKinds.indexOf(k), 1); }
  }
  const asked = new Set();
  /** The close model of a rarer kind is fetched the first time one stands near. */
  async function nearer(c) { const B = c.B; B.asked = true; try { const L = B.rig.addLevel(await loadActor('beast_' + c.kind)); dressed(L, B.mat, B.sk); if (c.K.at) bound(L, c.K.at); B.M = L; c.lod = -2; } catch (e) { console.warn('[creatures] close model', e); } }
  /** opt: { yaw, passive } and the multipliers { scale, health, damage, speed }, plus tint (hex) laid over the whole hide. */
  ctx.spawnCreature = (kind, x, z, opt = {}) => {
    if (!KIND[kind] || !src[kind]) kind = 'husk'; const base = KIND[kind], size = opt.scale ?? 1, K = { ...base, hp: Math.round(base.hp * (opt.health ?? 1)), dmg: base.dmg * (opt.damage ?? 1), walk: base.walk * (opt.speed ?? 1), speed: base.speed * (opt.speed ?? 1), r: base.r * size, reach: base.reach * (.4 + .6 * size) }, B = body(kind), an = B.anim, pos = an.root; pos.set(x, phys.height(x, z), z); an.a = null; if (an.dead !== undefined) an.dead = 0; for (const u of B.us) { u.uFlash.value = 0; u.uWet.value = -10; } B.rig.root.scale.setScalar(size); for (const m of B.mats) m.color.set(opt.tint ?? 0xffffff); group.add(B.rig.root);
    const c = { kind, K, size, position: pos, yaw: opt.yaw ?? Math.random() * 6.28, health: K.hp, maxHealth: K.hp, radius: K.r, state: 'idle', slow: 1, passive: !!opt.passive, group: B.rig.root, home: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), t: Math.random() * 3, stun: 0, gone: 0, lod: -1, goal: null, struck: false, circ: Math.random() < .5 ? 1 : -1, say: 2 + Math.random() * 6, B, an, height: B.rig.meta.height * size,
      hit(n, d, o = {}) { if (c.health <= 0) return; c.health -= n; for (const u of B.us) u.uFlash.value = 1; if (d) { c.vel.x += d.x * (K.big ? .4 : 1.8); c.vel.z += d.z * (K.big ? .4 : 1.8); } if (c.health <= 0) { c.health = 0; die(c); return; } voice(c, 'hurt'); if (c.state === 'idle' || c.state === 'patrol') alert(c); if (o.stagger || !K.big && c.state !== 'attack' && Math.random() < .5) { set(c, 'stagger'); c.stun = o.source === 'parry' ? K.stun * 1.6 : o.stagger ? K.stun : .3; an.start('stagger', c.stun + .1); } },
      remove() { const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); B.rig.root.removeFromParent(); if (!c.freed) { c.freed = true; pool[kind].push(B); } } };
    an.yaw = c.yaw; an.settle(); an.onStep = (p, v) => { if (v > .3) ctx.events.emit('footstep', { surface: phys.surface(p.x, p.z, pos.y), position: tmp.set(p.x, pos.y, p.z), gain: K.big ? 1.6 : kind === 'husk' ? .5 : K.man ? .8 : .3, creature: kind }); }; list.push(c); return c;
  };
  const set = (c, s) => { c.state = s; c.t = 0; };
  function alert(c) { set(c, 'alert'); voice(c, 'alert'); if (c.kind !== 'husk' && !c.K.man) c.an.start('howl', c.K.big ? 1.5 : .8); for (const o of list) if (o !== c && o.kind === c.kind && !o.passive && (o.state === 'idle' || o.state === 'patrol') && hypot(o.position.x - c.position.x, o.position.z - c.position.z) < 14) { set(o, 'alert'); o.t = -.2 - Math.random() * .5; } }
  function die(c) { set(c, 'dead'); voice(c, 'die'); c.an.start('die', c.K.big ? 2.1 : c.kind === 'husk' || c.K.man ? 1.5 : .8); }
  let attackers = 0;
  function think(c, dt) {
    const K = c.K, p = ctx.player, pp = p?.position, pos = c.position, dx = pp ? pp.x - pos.x : 99, dz = pp ? pp.z - pos.z : 99, d = hypot(dx, dz) || 1, calm = !pp || p.dead || c.passive; let wx = 0, wz = 0, face = null; c.t += dt;
    if (calm && c.state !== 'idle' && c.state !== 'patrol' && c.state !== 'stagger') set(c, 'idle');
    switch (c.state) {
      case 'idle': case 'patrol':
        if (!calm && !ctx.inputLocked && d < K.see * (ctx.notice ?? 1) && (d < K.see * .45 * (ctx.notice ?? 1) || (dx * sin(c.yaw) + dz * cos(c.yaw)) / d > -.2)) { alert(c); break; }
        if (c.state === 'idle') { if (c.t > 4 && !ctx.view) { const a = Math.random() * 6.28, r = 2 + Math.random() * (c.K.big ? 12 : 7); c.goal = { x: c.home.x + sin(a) * r, z: c.home.z + cos(a) * r }; set(c, 'patrol'); } }
        else { const gx = c.goal.x - pos.x, gz = c.goal.z - pos.z, g = hypot(gx, gz); if (g < .7 || c.t > 12) { set(c, 'idle'); c.t = -Math.random() * 5; } else { wx = gx / g * K.walk; wz = gz / g * K.walk; face = atan2(gx, gz); } }
        break;
      case 'alert': face = atan2(dx, dz); if (c.t > (K.big ? 1.3 : .55)) set(c, 'chase'); break;
      case 'chase': {
        face = atan2(dx, dz); if (hypot(pos.x - c.home.x, pos.z - c.home.z) > 70 || d > K.see * 2.2 || ctx.notice === 0) { c.goal = c.home; set(c, 'patrol'); break; }
        const near = K.reach * .82 + (K.big ? .3 : 0); // only two press at a time; the rest circle and wait their turn
        if (attackers >= 2 && d < near + 3.2 && !K.big) { const s = c.circ, r = near + 2.4, pull = clamp((d - r) * .8, -1, 1); wx = (dz / d * s * .8 + dx / d * pull) * K.speed * .42; wz = (-dx / d * s * .8 + dz / d * pull) * K.speed * .42; if (c.t > 4) { c.circ *= -1; c.t = 0; } break; }
        if (d > near) { const v = c.kind === 'husk' || K.man ? K.speed * (d < 6 ? 1 : .8) : d < 5 ? K.speed * .75 : K.speed; wx = dx / d * v; wz = dz / d * v; } else if (abs(wrap(face - c.yaw)) < .6) { set(c, 'attack'); c.struck = false; c.an.start('attack', K.wind / .58 ); ctx.events.emit('creature:attack', { creature: c }); voice(c, 'attack'); }
        break; }
      case 'attack': { const dur = K.wind / .58, q = c.t / dur; if (q < .5) face = atan2(dx, dz); if (q > .44 && q < .62 && d > K.r + .75) { const v = K.push ?? (c.kind === 'hound' ? 7.5 : c.kind === 'stag' ? 5 : 2.4); c.vel.x = sin(c.yaw) * v; c.vel.z = cos(c.yaw) * v; }
        if (!c.struck && c.t >= K.wind) { c.struck = true; const f = (dx * sin(c.yaw) + dz * cos(c.yaw)) / d; if (d < K.reach + .35 && f > .3 && abs(pp.y - pos.y) < 2.4) { const r = ctx.combat?.damagePlayer?.(K.dmg, pos, c); if (r === 'parried' && c.state !== 'stagger' && c.health > 0) { set(c, 'stagger'); c.stun = K.stun * 1.6; c.an.start('stagger', c.stun); } } if (K.big) { ctx.combat?.shake?.(.35 * clamp(1.4 - d / 14)); ctx.fx?.dust?.(pos, 10, 1.4); } }
        if (c.state === 'attack' && c.t > dur) set(c, 'recover'); break; }
      case 'recover': face = atan2(dx, dz); if (d < K.reach * .75 && !K.big) { wx = -dx / d * K.walk; wz = -dz / d * K.walk; } if (c.t > K.rest) set(c, 'chase'); break;
      case 'stagger': if (c.t > c.stun) set(c, 'chase'); break;
    }
    if (c.state === 'attack' || c.state === 'recover') attackers++;
    if (c.state !== 'dead' && face !== null) { const e = wrap(face - c.yaw); c.yaw = wrap(c.yaw + clamp(e, -K.turn * dt, K.turn * dt)); }
    const ex = wx - c.vel.x, ez = wz - c.vel.z, e = hypot(ex, ez), a = K.accel * dt; if (e > 1e-4) { const k = min(1, a / e); c.vel.x += ex * k; c.vel.z += ez * k; }
    if (c.state !== 'idle' && c.state !== 'patrol') { c.an.look(wrap(atan2(dx, dz) - c.yaw) * 57.3, clamp(atan2(pos.y + c.height * .85 - (pp?.y ?? 0) - 1.4, max(d, 1)) * 57.3, -30, 35), abs(wrap(atan2(dx, dz) - c.yaw)) < 1.7 ? 1 : 0); } else c.an.look(sin(c.t * .5) * 25, 0, .6);
    if ((c.say -= dt) < 0) { c.say = 5 + Math.random() * 9; if (d < 45 && c.state !== 'dead') voice(c, 'idle'); }
  }
  function step(c, dt) {
    const K = c.K, pos = c.position, x0 = pos.x, z0 = pos.z; if (c.state !== 'dead') think(c, dt); else { c.vel.multiplyScalar(exp(-dt * 6)); c.gone += dt; }
    pos.x += c.vel.x * dt; pos.z += c.vel.z * dt; phys.collide(pos, K.r * .8, pos.y); if (c.state !== 'dead') for (const o of list) { if (o === c || o.health <= 0) continue; const ax = pos.x - o.position.x, az = pos.z - o.position.z, l = hypot(ax, az), m = K.r + o.radius + .25; if (l < m && l > 1e-3) { pos.x += ax / l * (m - l) * .5; pos.z += az / l * (m - l) * .5; } }
    const g = phys.height(pos.x, pos.z, pos.y), w = phys.depth(pos.x, pos.z, pos.y), deep = K.deep ? K.deep : c.kind === 'stag' ? 1.9 : c.kind === 'hound' ? .62 : 1.2, y = w > deep ? g + w - deep : g; pos.y += (y - pos.y) * (1 - exp(-dt * 16)); if (c.gone > K.fade) pos.y = g - (c.gone - K.fade) * .28 * K.r; if (c.gone > K.fade + 4) { c.remove(); return; }
    let vx = (pos.x - x0) / max(dt, 1e-4), vz = (pos.z - z0) / max(dt, 1e-4); const sp = min(hypot(vx, vz), K.speed * 1.2), an = c.an; tmp.set(vx, 0, vz); const back = vx * sin(c.yaw) + vz * cos(c.yaw) < -.1; an.yaw = c.yaw; an.calm = c.state === 'idle'; an.alert = c.state === 'alert' || c.state === 'chase'; tmp.divideScalar(c.size); an.update(dt, (c.state === 'attack' || c.state === 'dead' ? min(sp, .05) : sp) / c.size, tmp);
    const r = c.group; r.position.copy(pos); r.rotation.y = c.yaw; for (const u of c.B.us) { u.uFlash.value *= exp(-dt * 8); if (K.look?.power && u.uGlowPower) u.uGlowPower.value = K.look.power * (.72 + .28 * sin(c.an.m.t * 1.3)) * (c.state === 'dead' ? exp(-c.gone * .5) : 1); if (w > .02) u.uWet.value = max(u.uWet.value, w); else u.uWet.value -= dt * .05; } if (back) c.back = true;
  }
  const cam = new THREE.Vector3();
  function detail(c) { const d = c.pin ? 0 : hypot(cam.x - c.position.x, cam.z - c.position.z), N = (c.K.big ? 26 : 12) * (low ? .5 : 1), l = d > (low ? 90 : 170) ? -1 : c.B.M && d < (c.lod === 1 ? N * 1.15 : N) ? 1 : 0; if (c.K.late && !low && !c.B.M && !c.B.asked && d < N * 1.6) nearer(c); if (l === c.lod) return; c.lod = l; c.group.visible = l >= 0; if (c.B.M) { for (const m of Object.values(c.B.M)) m.visible = l === 1; } for (const m of Object.values(c.B.F)) m.visible = l === 0; }
  // Still views show the fen inhabited, far enough off to read as shapes in the mist.
  if (ctx.view && !ctx.view.noCreatures && ctx.view.creatures) for (const [k, x, z, yaw] of ctx.view.creatures) ctx.spawnCreature(k, x, z, { yaw, passive: true });
  return { update(dt) { if (ctx.lite && !ctx.view) ahead(dt); ctx.camera.getWorldPosition(cam); attackers = 0; for (let i = list.length - 1; i >= 0; i--) { const c = list[i]; if (!c) continue; const h = min(dt * (c.slow ?? 1), .1); step(c, h); if (!c.freed) detail(c); } } };
}
