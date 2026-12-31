// Small lives about Harrowmere: goats, a dog, crows on the beams, a heron at the water. Cheap, harmless and quick to startle.
import * as THREE from 'three';
import { outfitMaterial, hairMaterial, hairDepth } from './materials.js';
import { loadActor, Rig } from './rig.js';
import { BeastMotion, clamp, wrap } from './beast.js';
const { sin, cos, max, min, abs, exp, hypot, atan2 } = Math;
const BEAST = { color: 1, mud: .3, gloss: .5, folk: false };
const GAIT = { goat: { scale: .72, walk: 1.0, trot: 2.4, run: 5, stride: [.55, .30], bow: 7, neck: 4, fall: .12, side: 1 }, dog: { scale: .58, walk: 1.1, trot: 2.4, run: 5, stride: [.60, .32], bow: 11, neck: 5, fall: .1, side: 1 } };
const HERD = [['goat', 121.5, 247.5, 1.2, .98], ['goat', 124, 245.2, -2.2, .84], ['goat', 146.5, 187.5, 2.6, 1], ['goat', 135.5, 197.5, 1.1, .9], ['dog', 133.6, 250.6, -2.4, 1]];
const HERONS = [[38.5, 281, .6], [92, 232, -1.9]];
export async function createWildlife(ctx, A, phys, crowd = null) {
  const low = ctx.quality === 'low', group = new THREE.Group(), animals = [], birds = [], cam = new THREE.Vector3(), tmp = new THREE.Vector3(), mat = outfitMaterial(A, { side: THREE.DoubleSide, mud: .3, pelt: true }), hair = hairMaterial(A, { gloss: .5 }), hairD = hairDepth(A), src = {}; group.name = 'wildlife'; ctx.scene.add(group);
  await Promise.all(['goat', 'dog', 'crow', 'heron'].map(async k => { const [n, f] = await Promise.all([low ? null : loadActor('beast_' + k), loadActor(`beast_${k}_far`)]); src[k] = { n, f }; }));
  const rigged = kind => { const s = src[kind], rig = new Rig(s.n ?? s.f), M = s.n ? rig.meshes : null, F = s.n ? rig.addLevel(s.f) : rig.meshes; for (const L of [M, F]) if (L && !crowd) { L.outfit.material = mat; if (L.hair) { L.hair.material = hair; L.hair.customDepthMaterial = hairD; L.hair.castShadow = false; } } return { kind, rig, M, F, lod: -2 }; };
  const free = (x, z, r) => { tmp.set(x, 0, z); tmp.y = phys.height(x, z); phys.collide(tmp, r, tmp.y); return tmp; };
  for (const [kind, x, z, yaw, s] of HERD) { const a = rigged(kind), p = free(x, z, .5); a.m = new BeastMotion(a.rig, phys, GAIT[kind]); a.m.root.set(p.x, phys.height(p.x, p.z), p.z); a.pos = a.m.root; a.home = a.pos.clone(); a.yaw = a.m.yaw = yaw; a.size = s; a.rig.root.scale.setScalar(s); a.t = Math.random() * 5; a.vel = new THREE.Vector3(); a.goal = null; a.graze = Math.random(); a.seed = Math.random() * 9; if (!crowd) group.add(a.rig.root); else a.body = crowd.add(a.rig.root, BEAST, 1.4); animals.push(a); }
  // Crows take the highest points the village offers, with a few on the ground where the eels are gutted.
  const perch = [], heads = ctx.village?.perches ?? []; for (const p of heads) perch.push([p.x, p.y, p.z]);
  if (!perch.length && ctx.village) { const ray = new THREE.Raycaster(), root = ctx.village.group ?? null; if (root) for (const [x, z] of [[128.6, 243.5], [126.6, 243.7], [130.8, 243.2], [131.6, 243.1], [137.2, 181], [138.1, 181.4]]) { ray.set(tmp.set(x, phys.height(x, z) + 14, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObject(root, true).find(h => h.point.y > phys.height(x, z) + 1.5); if (h) perch.push([h.point.x, h.point.y, h.point.z]); } }
  for (const [x, z] of [[122.4, 250.2], [123.1, 250.9], [138.9, 200.6], [134.4, 247.2]]) perch.push([x, null, z]);
  for (const [x, y, z] of perch.slice(0, low ? 6 : 12)) birds.push(Object.assign(rigged('crow'), { x, z, y: y ?? phys.height(x, z), yaw: Math.random() * 6.28, ground: y === null, size: .95 + Math.random() * .2, fly: 0, t: Math.random() * 20 }));
  for (const [x, z, yaw] of HERONS) { let bx = x, bz = z; for (let i = 0; i < 60; i++) { const a = i * .7, r = i * .28, d = phys.depth(x + sin(a) * r, z + cos(a) * r); if (d > .08 && d < .26) { bx = x + sin(a) * r; bz = z + cos(a) * r; break; } } birds.push(Object.assign(rigged('heron'), { x: bx, z: bz, y: phys.height(bx, bz), yaw, size: 1, fly: 0, t: Math.random() * 20 })); }
  for (const b of birds) { b.rig.root.scale.setScalar(b.size); b.rig.root.position.set(b.x, b.y, b.z); b.rig.root.rotation.y = b.yaw; b.wing = 0; if (!crowd) group.add(b.rig.root); else b.body = crowd.add(b.rig.root, BEAST, 1); }
  function lod(a, d) { const N = a.kind === 'crow' ? 5 : 9, F = (a.kind === 'crow' ? 60 : 110) * (low ? .6 : 1), l = d > F ? -1 : a.M && d < N ? 1 : 0; if (l === a.lod) return l; a.lod = l; a.rig.root.visible = l >= 0; if (crowd) { crowd.show(a.body, l >= 0); return l; } if (a.M) for (const m of Object.values(a.M)) m.visible = l === 1; for (const m of Object.values(a.F)) m.visible = l === 0; return l; }
  if (ctx.lite) group.traverse(o => { o.castShadow = false; });
  return { animals, birds, update(dt) {
    ctx.camera.getWorldPosition(cam); const pl = ctx.view && ctx.view !== undefined && !ctx.player?.group.visible ? null : ctx.player?.position;
    for (const a of animals) {
      if (lod(a, hypot(cam.x - a.pos.x, cam.z - a.pos.z)) < 0) continue; a.t += dt; const pd = pl ? hypot(pl.x - a.pos.x, pl.z - a.pos.z) : 99, m = a.m, p = m.p; let want = 0;
      if (a.kind === 'goat' && pd < 1.7) a.goal = { x: a.pos.x + (a.pos.x - pl.x) * 3, z: a.pos.z + (a.pos.z - pl.z) * 3, v: 2.6 };
      else if (a.kind === 'dog' && pl && pd < 11 && pd > 2.4 && hypot(pl.x - a.home.x, pl.z - a.home.z) < 26) a.goal = { x: pl.x, z: pl.z, v: pd > 5 ? 3.4 : 1.4, stop: 2.1 }; // the dog has decided she is interesting
      else if (!a.goal && a.t > 7 && !ctx.view) { a.t = -Math.random() * 6; const r = Math.random() * 6.28; a.goal = { x: a.home.x + sin(r) * 4, z: a.home.z + cos(r) * 4, v: .8 }; }
      if (a.goal) { const dx = a.goal.x - a.pos.x, dz = a.goal.z - a.pos.z, d = hypot(dx, dz); if (d < (a.goal.stop ?? .5) || a.t > 9) a.goal = null; else { want = a.goal.v; a.yaw = wrap(a.yaw + clamp(wrap(atan2(dx, dz) - a.yaw), -3.5 * dt, 3.5 * dt)); } }
      const v = a.speed = (a.speed ?? 0) + clamp(want - (a.speed ?? 0), -5 * dt, 4 * dt), ox = a.pos.x, oz = a.pos.z; a.pos.x += sin(a.yaw) * v * dt; a.pos.z += cos(a.yaw) * v * dt; phys.collide(a.pos, .28, a.pos.y); a.pos.y += (phys.height(a.pos.x, a.pos.z, a.pos.y) - a.pos.y) * (1 - exp(-dt * 14));
      const eat = a.kind === 'goat' && v < .1 && sin(a.t * .35 + a.seed) > -.45 ? 1 : 0; a.graze += (eat - a.graze) * (1 - exp(-dt * 2)); for (const k in p) p[k] = 0; p.neckP = a.graze * 62; p.headP = a.graze * 12; p.jaw = a.graze * 6 * max(0, sin(m.t * 5)); if (a.kind === 'dog') { p.tail = -34; p.neckY = 8 * sin(m.t * .5); } const look = pl && pd < 9 && !a.graze ? clamp(wrap(atan2(pl.x - a.pos.x, pl.z - a.pos.z) - a.yaw) * 57.3, -65, 65) : 16 * sin(m.t * .3 + a.seed); m.lookYaw += (look - m.lookYaw) * (1 - exp(-dt * 4)); m.yaw = a.yaw; m.vel.set((a.pos.x - ox) / max(dt, 1e-4) / a.size, 0, (a.pos.z - oz) / max(dt, 1e-4) / a.size); m.update(dt, min(m.vel.length(), 6)); a.rig.root.position.copy(a.pos); a.rig.root.rotation.y = a.yaw; if (crowd) crowd.pose(a.body);
    }
    for (const b of birds) {
      if (lod(b, hypot(cam.x - b.x, cam.z - b.z)) < 0 && !b.fly) continue; b.t += dt; const r = b.rig.root, B = b.rig.bones, pd = pl ? hypot(pl.x - b.x, pl.z - b.z) : 99, crow = b.kind === 'crow';
      if (!b.fly && pd < (crow ? b.ground ? 4.5 : 0 : 9)) { b.fly = .001; b.dir = atan2(b.x - pl.x, b.z - pl.z) + Math.random() - .5; ctx.events.emit('sfx', { name: 'wings', position: r.position, gain: .5 }); }
      if (b.fly) { // up and away, then back when nobody is looking
        b.fly += dt; const u = b.fly; r.position.set(b.x + sin(b.dir) * u * (3 + u), b.y + u * 2.2 + u * u * .5, b.z + cos(b.dir) * u * (3 + u)); r.rotation.set(-.5 + .12 * sin(u * 22), b.dir, .25 * sin(u * 11)); if (u > 7) { r.visible = false; b.lod = -1; } if (crowd) { crowd.show(b.body, r.visible); crowd.pose(b.body); } if (u > 40 && pd > 25) { b.fly = 0; b.lod = -2; r.position.set(b.x, b.y, b.z); r.rotation.set(0, b.yaw, 0); } continue;
      }
      // Birds move their heads in quick, separate stops.
      const k = Math.floor(b.t * (crow ? 1.7 : .35)), h1 = sin(k * 12.9898) * 43758.5453 % 1, h2 = sin(k * 78.233) * 12543.123 % 1, peck = crow && b.ground && h2 > .55 ? 1 : 0, f = 1 - exp(-dt * (crow ? 18 : 4)); b.hy = (b.hy ?? 0) + (h1 * (crow ? 1.1 : .7) - (b.hy ?? 0)) * f; b.hp = (b.hp ?? 0) + ((peck ? 1.1 : h2 * .15) - (b.hp ?? 0)) * f; B.head.rotation.set(crow ? b.hp * .4 : .12 + h2 * .1, b.hy, 0, 'YXZ'); B.neck.rotation.set(crow ? b.hp * .6 : b.hp * .3, b.hy * .3, 0, 'YXZ'); B.root.rotation.x = peck ? b.hp * .5 : 0; if (crowd) crowd.pose(b.body);
    }
  } };
}
