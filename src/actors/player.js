// Isaura Venn: body, controller, camera and animation state. Combat rules live in game/combat.js and call play().
import * as THREE from 'three';
import { actorAssets, outfitMaterial, skinMaterial, eyeMaterial, hairMaterial, hairDepth } from './materials.js';
import { loadActor, Rig } from './rig.js';
import { HumanMotion, sample, pose, SIZE, P, wrap, sm, clamp } from './motion.js';
import { Dangles } from './cloth.js';
import { makePhysics } from './physics.js';
import { U as veg } from '../world/veg/shader.js';
import { CLIPS, CARRY, GUARD, BLOCK, JUMP_UP, FALL, SWIM } from './clips.js';
const { sin, cos, exp, hypot, max, min, abs, atan2, PI } = Math, WALK = 1.65, RUN = 4.3, SPRINT = 6.7, GRAVITY = 21, RADIUS = .34;
// How far she is carried by each clip and when: [metres, start, end].
const LUNGE = { light1: [.75, .16, .46], light2: [.70, .16, .46], light3: [.95, .22, .52], heavy: [1.35, .30, .60], parry: [.18, 0, .3], hurt: [-.35, 0, .4], cast: [.10, .2, .5] };
// Standing easy: weight on the left leg, right knee loose, shoulders dropped, axe hanging by her side.
const EASE = [['px', .086], ['py', -.052], ['pz', -.006], ['prol', -10], ['srol', 14], ['hrol', -7], ['pyaw', -13], ['syaw', 10], ['hyaw', 9], ['spit', 6], ['hpit', 3], ['rclav', -8], ['lclav', -2], ['rx', -.05], ['ry', .03], ['rz', .02], ['rsx', -.04], ['rsy', -.05], ['lx', .02], ['ly', -.06], ['lz', -.08]].map(([k, x]) => [P[k], x]);
export async function createPlayer(ctx) {
  const low = ctx.quality === 'low', A = await actorAssets(ctx), scene = await loadActor(ctx.lite ? 'isaura_lite' : low ? 'isaura_low' : 'isaura'), rig = new Rig(scene, { share: false }), M = rig.meshes, phys = makePhysics(ctx); if (!low) for (const m of Object.values(M)) m.userData.shadowCascades = 2; // the wide cascades are for places
  const [skin, skinN, eye] = await Promise.all([A.tex('skin_isaura', true), A.tex('skinn_isaura', false), A.tex('eye_brownlight', true)]);
  M.skin.material = skinMaterial(A, skin, skinN, ctx.lite ? { tint: 0x8c8b84, scatter: .10, oil: .7 } : { tint: 0x918f88, scatter: .42, oil: .28, level: rig.meta.eye }); M.eyes.material = eyeMaterial(A, eye, { level: rig.meta.eye, iris: 0x43291a }); M.hair.material = hairMaterial(A, { tint: 0xc8ccd0, gloss: .6, blend: low && !ctx.lite }); M.hair.customDepthMaterial = hairDepth(A);
  M.outfit.material = outfitMaterial(A, { side: THREE.DoubleSide, mud: 1.15, ...(!M.cloak && { mark: [.90, .20] }) }); if (M.gear) M.gear.material = outfitMaterial(A, { mud: 0 }); if (M.cloak) M.cloak.material = outfitMaterial(A, { side: THREE.DoubleSide, mud: 1.5, mark: [.90, .20] }); M.eyes.castShadow = false;
  const mats = [M.skin, M.hair, M.outfit, M.gear, M.cloak].filter(Boolean).map(m => m.material.userData.u);
  const group = new THREE.Group(); group.name = 'isaura'; group.userData.below = true; group.add(rig.root); ctx.scene.add(group); if (ctx.lite) rig.root.traverse(o => { o.renderOrder = -10; }); // nearest of all, so first
  // The rune-lantern: a small warm pool that breathes, and a steady hue once the sun is low.
  const lamp = new THREE.PointLight(0xffa552, 0, 9, 1.7); rig.bones.lantern.add(lamp); lamp.position.set(-.05, -.12, .08);
  // The shield hand closes on its grip and the axe is carried further out. Smooth keeps its earlier hold and its earlier model.
  const easy = ctx.lite ? [...EASE, [P.lcurl, -.12]] : EASE; if (!ctx.lite) { CARRY[P.rx] = -.30; CARRY[P.ry] = -.80; CARRY[P.rz] = .25; for (const p of [CARRY, GUARD, BLOCK]) p[P.lcurl] = 1; }
  const motion = new HumanMotion(rig, phys), sway = new Dangles(rig, motion, phys, ctx.wind, ctx.lite), spawn = ctx.ground.layout.spawn, pos = group.position; motion.swingR = .55; motion.swingL = .30;
  const buf = new Float32Array(SIZE), act = new Float32Array(SIZE), v = new THREE.Vector3(), w = new THREE.Vector3(), dir = new THREE.Vector3(), vel = motion.vel;
  let vy = 0, grounded = true, airT = 0, action = null, guard = 0, block = 0, airW = 0, landing = 0, swim = 0, fade = null, sprinting = false, wetT = 0, combatIdle = 0, lampOn = true, lastX = 0, lastZ = 0;
  const player = ctx.player = {
    position: pos, yaw: spawn.yaw, velocity: vel, health: 100, stamina: 100, maxHealth: 100, maxStamina: 100, state: 'idle', group, rig, motion, blocking: false, lockTarget: null, dead: false, speed: 0, grounded: true, radius: RADIUS,
    hitFraction: { light1: .38, light2: .38, light3: .45, heavy: .55, cast: .42 }, lantern: out => rig.bones.lantern.getWorldPosition(out ?? v), camera: null,
    axeTip: out => out.fromArray(rig.meta.axeTip).sub(rig.rest.handR).applyMatrix4(rig.bones.handR.matrixWorld), axeHeel: out => out.fromArray(rig.meta.axeHeel).sub(rig.rest.handR).applyMatrix4(rig.bones.handR.matrixWorld),
    play(name, { duration = .5, dir: d } = {}) {
      const c = CLIPS[name]; if (!c) return false; if (name === 'die') player.dead = true; if (name === 'revive') player.dead = false;
      action = { name, c, t: 0, dur: duration, w: 0, x: d?.x ?? sin(player.yaw), z: d?.z ?? cos(player.yaw), done: 0 }; fade = null;
      if (d && name !== 'dodge' && LUNGE[name]) action.face = atan2(d.x, d.z); if (name === 'dodge') { const back = cos(atan2(d.x, d.z) - player.yaw) < -.3; if (!player.lockTarget && !back) action.face = atan2(d.x, d.z); } return true;
    },
    teleport(x, z, yaw = player.yaw) { pos.set(x, phys.height(x, z), z); player.yaw = motion.yaw = yaw; vel.set(0, 0, 0); vy = 0; grounded = true; action = null; player.dead = false; motion.settle(); sway.fresh = true; cam.yaw = yaw; cam.pitch = .16; cam.snap = true; for (const s of 'LR') motion.side[s].ready = false; },
    setGear({ axe, coat } = {}) { const u = M.gear?.material.userData.u; if (axe && u) u.uGlow.value.set(axe === 'marrowaxe' ? 0x6fc3b0 : 0xff9a3c); const t = { hidecoat: 0x8a7058, scalecoat: 0x7f8890 }[coat]; M.outfit.material.color.set(t ?? 0xffffff); },
    setLantern(on) { lampOn = on; }, flash() { for (const u of mats) if (u.uFlash) u.uFlash.value = 1; },
  };
  ctx.events.on('equip', e => e && player.setGear(e)); ctx.events.on('hurt', () => player.flash());
  motion.onStep = (s, p, speed) => { ctx.events.emit('footstep', { surface: phys.surface(p.x, p.z, pos.y), position: w.set(p.x, pos.y, p.z), gain: clamp(.25 + speed / SPRINT * .85, .2, 1.1) }); };
  const cam = player.camera = { yaw: spawn.yaw, pitch: .14, dist: 3.5, want: 3.5, focus: new THREE.Vector3(), arm: 3.5, snap: true, side: .42, fov: 55, bob: 0 };

  function control(dt) {
    const I = ctx.input, demo = player.demo, still = !I || ctx.inputLocked || player.dead || ctx.view, mx = demo ? demo.x : still ? 0 : I.move.x, my = demo ? demo.y : still ? 0 : I.move.y, mag = min(1, hypot(mx, my)), lock = player.lockTarget && player.lockTarget.health > 0 ? player.lockTarget : null;
    if (I && !ctx.view) { cam.yaw = wrap(cam.yaw - (still ? 0 : I.look.x)); cam.pitch = clamp(cam.pitch + (still ? 0 : I.look.y), -.75, 1.15); cam.want = clamp(cam.want + (I.zoomDelta || 0) * .35, 2.1, 6); if (!still && I.pressed('zoom')) cam.want = cam.want > 3 ? 2.3 : 4.2; if (!still && I.pressed('lantern')) lampOn = !lampOn; }
    const heading = mag > .05 ? cam.yaw - atan2(mx, my) : player.yaw, depth = waterDepth(), swimming = depth > 1.22;
    if (!still && I.held('sprint') && mag > .6 && !player.blocking && !swimming && grounded) sprinting = ctx.combat?.spendStamina && !ctx.combat.act ? (action ? sprinting : drain(dt)) : true; else sprinting = !!demo?.sprint;
    const busy = action && action.t < action.dur * .82 && action.name !== 'drink', root = action && LUNGE[action.name];
    let target = mag < .05 ? 0 : sprinting ? SPRINT : mag < .55 ? WALK * (.5 + mag) : WALK + (RUN - WALK) * sm((mag - .5) / .45); if (lock && !sprinting) target = min(target, 3.1); if (player.blocking) target = min(target, 1.5); if (swimming) target = min(target, ctx.game?.buffs.eelease ? 3.2 : 1.9); else if (depth > .25 && !ctx.game?.buffs.eelease) target *= 1 - .5 * clamp((depth - .25) / .9);
    if (action?.name === 'drink') target = min(target, WALK); const slope = phys.ground.slopeAt(pos.x, pos.z); if (slope > .55 && grounded) { phys.ground.normalAt(pos.x, pos.z, w); const up = -(sin(heading) * w.x + cos(heading) * w.z) / max(w.y, .2); if (up > .2) target *= clamp(1.35 - up * .75, .12, 1); }
    let ax = sin(heading) * target, az = cos(heading) * target, rate = grounded ? (target > hypot(vel.x, vel.z) ? 13 : 17) : 3.2;
    if (busy || player.dead) { ax = az = 0; rate = 16; }
    // Accelerate toward the wish velocity at a bounded rate, so starts and stops carry weight.
    const dx = ax - vel.x, dz = az - vel.z, d = hypot(dx, dz), k = d > 0 ? min(1, rate * dt / d) : 0; vel.x += dx * k; vel.z += dz * k;
    let face = player.yaw, turn = 11; if (action?.face !== undefined && action.t < action.dur * .5) { face = action.face; turn = 22; } else if (lock && !sprinting) face = atan2(lock.position.x - pos.x, lock.position.z - pos.z); else if (player.blocking) { face = cam.yaw; turn = 9; } else if (mag > .05 && !busy) { face = heading; turn = sprinting ? 7 : 10.5; }
    if (!player.dead) { const e = wrap(face - player.yaw); player.yaw = wrap(player.yaw + e * (1 - exp(-dt * turn))); player.turn = e; }
    if (!still && I.pressed('jump') && grounded && !busy && !swimming && (ctx.combat?.spendStamina?.(8) ?? true)) { vy = 6.6; grounded = false; airT = 0; ctx.events.emit('jump'); }
    let mvx = vel.x, mvz = vel.z;
    if (action) {
      const q = action.t / action.dur; if (action.name === 'dodge') { const e = q < .75 ? cos(q / .75 * PI * .5) * 4.1 * (PI / 2) / (.75 * action.dur) : 0; mvx = action.x * e; mvz = action.z * e; } else if (root) { const [m, a, b] = root, u = clamp((q - a) / (b - a)), step = m * sm(u); const g = (step - action.done) / max(dt, 1e-4); action.done = step; let fwd = g; if (lock || action.name.startsWith('l') || action.name === 'heavy') { const c = near(); if (c && m > 0 && hypot(c.position.x - pos.x, c.position.z - pos.z) < (c.radius ?? .45) + 1.25) fwd = 0; } mvx += sin(player.yaw) * fwd; mvz += cos(player.yaw) * fwd; }
    }
    lastX = pos.x; lastZ = pos.z; const steps = max(1, Math.ceil(hypot(mvx, mvz) * dt / .22));
    for (let i = 0; i < steps; i++) { pos.x += mvx * dt / steps; pos.z += mvz * dt / steps; phys.collide(pos, RADIUS, pos.y); }
    for (const c of ctx.creatures ?? []) { if (c.health <= 0) continue; const ex = pos.x - c.position.x, ez = pos.z - c.position.z, R = RADIUS + (c.radius ?? .45), q = hypot(ex, ez); if (q < R && q > .01 && abs(c.position.y - pos.y) < 2.5) { pos.x += ex / q * (R - q); pos.z += ez / q * (R - q); } }
    pos.x = clamp(pos.x, -1000, 1000); pos.z = clamp(pos.z, -1000, 1000); const g = phys.height(pos.x, pos.z, pos.y), wh = phys.water(pos.x, pos.z);
    if (swimming && wh !== null) { vy = 0; grounded = true; pos.y += (max(g, wh - 1.32) - pos.y) * (1 - exp(-dt * 6)); }
    else if (grounded) { if (pos.y - g > .45) { grounded = false; vy = 0; airT = 0; } else pos.y += (g - pos.y) * (1 - exp(-dt * (g > pos.y ? 20 : 26))); }
    else { airT += dt; vy -= GRAVITY * dt; pos.y += vy * dt; if (pos.y <= g && vy <= 0) { const hard = -vy; pos.y = g; grounded = true; landing = clamp(hard / 13, .25, 1); vy = 0; ctx.events.emit('footstep', { surface: phys.surface(pos.x, pos.z, pos.y), position: pos, gain: 1.2 }); if (hard > 15 && ctx.combat?.damagePlayer) { player.health = max(1, player.health - (hard - 15) * 7); ctx.events.emit('hurt', (hard - 15) * 7); } } }
    // The gait must see the speed she really travelled, or feet would run in place against a wall.
    if (dt > 1e-4) { const rx = (pos.x - lastX) / dt, rz = (pos.z - lastZ) / dt; motion.vel.x = vel.x; motion.vel.z = vel.z; real.set(rx, 0, rz); if (hypot(rx, rz) < hypot(vel.x, vel.z) * .7 && !action) { vel.x = rx; vel.z = rz; } }
    player.grounded = grounded; swim += ((swimming ? 1 : 0) - swim) * (1 - exp(-dt * 6)); player.swimming = swimming; return lock;
  }
  const real = new THREE.Vector3(); let nearC = null;
  const near = () => { let b = 9, r = null; for (const c of ctx.creatures ?? []) { if (c.health <= 0) continue; const d = hypot(c.position.x - pos.x, c.position.z - pos.z); if (d < b) { b = d; r = c; } } return r; };
  const waterDepth = () => phys.depth(pos.x, pos.z, pos.y);
  const drain = dt => { if (ctx.game?.buffs.cordial && !ctx.combat.engaged) return true; if (player.stamina < 2) return false; player.stamina = max(0, player.stamina - 11 * dt); if ((drain.t = (drain.t ?? 0) + dt) > .3) { drain.t = 0; return ctx.combat.spendStamina(.5); } return true; };

  function animate(dt, lock) {
    motion.root.copy(pos); motion.yaw = player.yaw; const sp = hypot(real.x, real.z), dodge = action?.name === 'dodge', eff0 = dodge ? min(sp, 3.6) : sp; player.speed = sp; const c = cos(-player.yaw), s = sin(-player.yaw), lx = sp > .05 ? (real.x * c + real.z * s) / sp : 0, lz = sp > .05 ? (-real.x * s + real.z * c) / sp : 1;
    if (!ctx.systems?.vegetation) veg.uFrame.value = (veg.uFrame.value + 1) % 64; // the meadow normally turns the dither frame
    const saved = v.copy(vel); vel.copy(real); const lunge = action && LUNGE[action.name] && action.t < action.dur * .8, left = lunge ? (LUNGE[action.name][0] - action.done) * .92 : 0; motion.advance = lunge ? adv.set(sin(player.yaw) * left, 0, cos(player.yaw) * left) : null; const eff = lunge ? 0 : eff0; motion.feet(dt, eff, grounded && swim < .5, motion.pose); vel.copy(saved); motion.locomotion(buf, dt, grounded ? eff : 0, lx, lz, CARRY);
    combatIdle += ((ctx.combat?.engaged || lock ? 1 : 0) - combatIdle) * (1 - exp(-dt * 5)); guard = combatIdle * (1 - sm((eff - 3.4) / 1.6)); block += ((player.blocking ? 1 : 0) - block) * (1 - exp(-dt * 20));
    const ease = (1 - clamp(eff / .5)) * (1 - guard) * (1 - block) * (grounded ? 1 : 0); motion.easy = ease > .5 && eff < .1 ? 1 : 0; if (ease > .01) for (const [k, x] of easy) buf[k] += x * ease;
    if (guard > .01) blendFrom(buf, GUARD, guard * .92); if (block > .01) blendFrom(buf, BLOCK, block);
    airW += ((grounded ? 0 : 1) - airW) * (1 - exp(-dt * 14)); if (airW > .01) { const f = sm((-vy + 1.5) / 6); for (let k = 0; k < SIZE; k++) act[k] = JUMP_UP[k] + (FALL[k] - JUMP_UP[k]) * f; motion.overlay(buf, act, airW); }
    landing *= exp(-dt * 7); buf[P.py] -= landing * .17; buf[P.spit] += landing * 16; buf[P.hpit] -= landing * 6;
    if (swim > .01) { const t = motion.t * (1.6 + sp), a = sin(t); act.set(SWIM); act[P.rz] += .22 * a; act[P.lz] += .22 * a; act[P.rx] -= .32 * (1 - a) * .5; act[P.lx] += .32 * (1 - a) * .5; act[P.ry] += -.25 * (1 - a) * .5; act[P.ly] += -.25 * (1 - a) * .5; act[P.hipL] += 22 * sin(t * 2.2); act[P.hipR] -= 22 * sin(t * 2.2); act[P.ppit] *= .25 + .75 * clamp(sp); act[P.py] += .03 * sin(t * .8); motion.overlay(buf, act, swim); }
    // Lean into turns and acceleration.
    lean += (clamp(wrap((player.turn ?? 0)) * -7 * clamp(sp / RUN), -9, 9) - lean) * (1 - exp(-dt * 6)); buf[P.prol] += lean; 
    if (action) {
      action.t += dt; const q = min(1, action.t / action.dur), over = action.t - action.dur; sample(action.c, q, act); const inn = sm(action.t / action.c.fadeIn), out = action.c.hold ? 1 : 1 - sm(over / action.c.fadeOut); action.w = inn * out;
      if (dodge) { const cs = cos(player.yaw), sn = sin(player.yaw), fx = action.x * sn + action.z * cs, rx = action.x * cs - action.z * sn, k = sin(PI * min(1, q * 1.15)); act[P.prol] += -26 * rx * k; act[P.ppit] += 20 * fx * k; act[P.spit] -= fx < 0 ? 26 * k : 0; }
      motion.overlay(buf, act, action.w, action.c.upper); if (over > action.c.fadeOut && !action.c.hold) action = null;
    }
    if (dt > .5 || first) motion.pose.set(buf); else { const k = 1 - exp(-dt * (action ? 60 : 16)); for (let i = 0; i < SIZE; i++) motion.pose[i] += (buf[i] - motion.pose[i]) * k; }
    look(lock); motion.lids = player.dead ? min(1, (motion.lids ?? 0) + dt) : 0; motion.solve(dt, motion.pose, grounded || !!action?.c.hold); rig.root.rotation.y = player.yaw; first = false;
  }
  const adv = new THREE.Vector3(); let first = true, lean = 0; const blendFrom = (p, to, k) => { for (let i = 0; i < SIZE; i++) p[i] += (to[i] - CARRY[i]) * k; };
  function look(lock) {
    const L = motion.look; let t = lock?.position, w0 = lock ? 1 : 0; if (!t && player.lookAt) { t = player.lookAt; w0 = 1; } if (!t) { L.w = .75; L.yaw = clamp(wrap(cam.yaw - player.yaw) * 57.3, -60, 60) * (ctx.view ? 0 : 1); if (abs(wrap(cam.yaw - player.yaw)) > 1.9) L.yaw = 0; L.pitch = ctx.view ? 0 : cam.pitch * 14; return; }
    const dx = t.x - pos.x, dz = t.z - pos.z, d = hypot(dx, dz); L.w = w0; L.yaw = wrap(atan2(dx, dz) - player.yaw) * 57.3; L.pitch = -atan2((t.y ?? pos.y) + 1.2 - pos.y - 1.6, d) * 57.3; if (abs(L.yaw) > 100) L.w = 0;
  }
  const LIFTS = [.25, .5, .75, 1.1];
  function camera(dt, lock) {
    if (ctx.view) { group.visible = hypot(ctx.camera.position.x - pos.x, ctx.camera.position.z - pos.z) > .3; return; } const C = ctx.camera, k = r => cam.snap ? 1 : 1 - exp(-dt * r), sp = player.speed;
    if (lock) { const y = atan2(lock.position.x - pos.x, lock.position.z - pos.z); cam.yaw = wrap(cam.yaw + wrap(y - cam.yaw) * k(5)); cam.pitch += (.20 - cam.pitch) * k(3); }
    else if (ctx.input?.device !== 'keyboard' && sp > 2 && abs(ctx.input?.look.x ?? 0) < 1e-4) cam.yaw = wrap(cam.yaw + clamp(wrap(player.yaw - cam.yaw), -1.2, 1.2) * dt * .55); // thumbs get a gentle follow
    const shoulder = 1.48 + motion.pose[P.py] * .5; v.set(pos.x, pos.y + shoulder, pos.z); if (cam.snap) cam.focus.copy(v); else { cam.focus.x += (v.x - cam.focus.x) * k(18); cam.focus.z += (v.z - cam.focus.z) * k(18); cam.focus.y += (v.y - cam.focus.y) * k(9); }
    const want = cam.want + (sprinting ? .5 : 0) + (lock ? .7 + clamp(hypot(lock.position.x - pos.x, lock.position.z - pos.z) - 3, 0, 3) * .25 : 0) + (lock?.kind === 'stag' ? 1.6 : 0), cp = cos(cam.pitch), side = cam.side * clamp(want / 3.5, .6, 1.2);
    // First slide to the shoulder, then pull back, stopping each move at the first solid thing.
    dir.set(-cos(cam.yaw), 0, sin(cam.yaw)); const s1 = phys.clear(cam.focus, dir, side, .15); v.copy(cam.focus).addScaledVector(dir, s1); dir.set(-sin(cam.yaw) * cp, sin(cam.pitch), -cos(cam.yaw) * cp); let free = phys.clear(v, dir, want, .20);
    if (ctx.under) { // below ground there is often a wall at her back: then look over her from higher up instead of closing in on her
      let up = 0, best = free; if (free < 1.25) for (const e of LIFTS) { const p = min(1.3, cam.pitch + e), q = cos(p), f = phys.clear(v, w.set(-sin(cam.yaw) * q, sin(p), -cos(cam.yaw) * q), 1.9, .20); if (f > best + .15) { best = f; up = p - cam.pitch; } if (f > 1.3) break; }
      cam.lift = cam.snap ? up : (cam.lift ?? 0) + (up - (cam.lift ?? 0)) * k(7); if (cam.lift > .01) { const p = cam.pitch + cam.lift, q = cos(p); dir.set(-sin(cam.yaw) * q, sin(p), -cos(cam.yaw) * q); free = phys.clear(v, dir, want, .20); }
    }
    cam.arm = cam.snap || free < cam.arm ? cam.arm + (free - cam.arm) * k(30) : cam.arm + (free - cam.arm) * k(3.5); C.position.copy(v).addScaledVector(dir, max(.35, cam.arm)); const wh = phys.water(C.position.x, C.position.z); C.position.y = max(C.position.y, phys.height(C.position.x, C.position.z, C.position.y - .6) + .2, wh === null ? -1e9 : wh + .15);
    if (lock) w.copy(lock.position).setY(lock.position.y + 1).lerp(v, .55); else w.copy(v).addScaledVector(dir, -6); w.y += lock ? .1 : 0; C.lookAt(w); const f = 55 + (sprinting ? 5 : 0); cam.fov += (f - cam.fov) * k(4); if (abs(C.fov - cam.fov) > .01) { C.fov = cam.fov; C.updateProjectionMatrix(); } cam.snap = false;
    // Too close to frame her: fade by hiding what would fill the lens.
    const tight = cam.arm < .75; if (group.visible === tight) group.visible = !tight;
  }
  player.teleport(spawn.x, spawn.z, spawn.yaw);
  return {
    update(dt) {
      const lock = dt > 0 || !ctx.view ? control(dt) : null; animate(max(dt, 1e-5), lock); if (group.visible) sway.update(dt, player.speed); camera(ctx.rawDt ?? max(dt, 1 / 240), lock);
      const depth = waterDepth(), wh = phys.water(pos.x, pos.z), lvl = wh !== null && depth > .02 ? wh - pos.y : -10; for (const u of mats) { if (u.uFlash) u.uFlash.value *= exp(-dt * 7); if (u.uWet) u.uWet.value = max(lvl, u.uWet.value - dt * .04 - (u.uWet.value < 0 ? 10 : 0)); }
      const h = ctx.under ? 0 : ctx.time.hour, night = sm((h - 17) / 2.5) + sm((7.5 - h) / 2), fl = .92 + .06 * sin(motion.t * 9.1) + .04 * sin(motion.t * 23); const owl = ctx.game?.buffs.owleye ? 1 : 0; lamp.distance = 9 + 11 * owl; lamp.intensity = lampOn ? (.05 + 4.2 * min(1, night)) * fl * (1 + 2.2 * owl) : 0; M.outfit.material.userData.u.uGlowPower.value = lampOn ? (.55 + 3.4 * min(1, night)) * fl : .05;
      player.state = player.dead ? 'dead' : action ? action.name : !grounded ? (vy > 0 ? 'jump' : 'fall') : player.swimming ? 'swim' : player.blocking ? 'block' : player.speed > 5.2 ? 'sprint' : player.speed > 2.4 ? 'run' : player.speed > .15 ? 'walk' : 'idle';
    },
  };
}
