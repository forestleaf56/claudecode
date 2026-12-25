// The people of the Reach: the named cast, and villagers at work. ctx.npcs = [{ id, name, position, yaw, talking, lookAt(position) }].
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { actorAssets, outfitMaterial, skinMaterial, eyeMaterial, hairMaterial, hairDepth } from './materials.js';
import { loadActor, Rig } from './rig.js';
import { HumanMotion, pose, SIZE, P, wrap, clamp, sm } from './motion.js';
import { makePhysics } from './physics.js';
import { createWildlife } from './wildlife.js';
import { cast } from '../game/cast.js';
const { sin, cos, max, min, abs, exp, hypot, atan2, PI } = Math;
const REST = { lcurl: .3, rcurl: .3, rhand: 1, r: [-.13, -.93, .08], l: [.13, -.93, .08] };
// Each job: a base pose, a moving part written into p at time t, and what is in hand.
const JOBS = {
  greet: { p: pose({ ...REST, hpit: -2 }), move: () => {} },
  talk: { p: pose({ ...REST, prol: 2, srol: -3, l: [-.12, -.62, .32], lpole: .3 }), move: (p, t) => { const g = max(0, sin(t * .7) * sin(t * .31 + 1)); p[P.rx] += -.08 * g; p[P.ry] += (.46 + .06 * sin(t * 3.1)) * g; p[P.rz] += (.38 + .06 * sin(t * 2.3)) * g; p[P.hrol] += 4 * sin(t * .9); p[P.hpit] += 3 * sin(t * 1.7); } },
  smith: { tool: 'hammer', p: pose({ ...REST, spit: 14, hpit: 8, pyaw: -12, r: [-.12, -.35, .55], rs: [.1, .2, 1], re: [0, -1, .2], rhand: 0, rcurl: 1, l: [.02, -.52, .56], lcurl: .8 }), move: (p, t) => { const c = t % 1.35 / 1.35, up = c < .55 ? sm(c / .55) : 1 - sm((c - .55) / .13); p[P.ry] += .62 * up; p[P.rz] -= .18 * up; p[P.rsy] += 1.1 * up; p[P.rsz] -= .9 * up; p[P.spit] -= 7 * up; p[P.syaw] -= 9 * up; } },
  chop: { tool: 'axe', p: pose({ ...REST, spit: 16, hpit: 10, py: -.05, r: [.02, -.55, .68], rs: [.06, -.1, 1], re: [0, -1, 0], rhand: 0, rcurl: 1, l: [-.04, -.60, .52], lcurl: 1 }), move: (p, t) => { const c = t % 3.4 / 3.4, up = c < .45 ? sm(c / .45) : 1 - sm((c - .5) / .07), low = c > .5 ? exp(-(c - .5) * 9) : 0; p[P.ry] += 1.18 * up; p[P.rz] -= .52 * up; p[P.rsy] += 1.1 * up; p[P.rsz] -= 1.6 * up; p[P.ly] += 1.0 * up; p[P.lz] -= .15 * up; p[P.spit] += -26 * up + 14 * low; p[P.py] -= .07 * low; } },
  'gut-eels': { tool: 'knife', p: pose({ ...REST, spit: 22, hpit: 14, r: [.02, -.56, .52], rs: [.4, -.3, 1], rhand: 0, rcurl: 1, l: [-.02, -.60, .54], lcurl: .8 }), move: (p, t) => { const c = sin(t * 3.4) * (sin(t * .5) > -.5 ? 1 : 0); p[P.rz] += .07 * c; p[P.rx] += .05 * c; p[P.hyaw] += 3 * sin(t * .4); } },
  'mend-nets': { p: pose({ ...REST, spit: 10, hpit: 16, r: [.02, -.40, .50], l: [-.02, -.44, .52], rcurl: .75, lcurl: .85 }), move: (p, t) => { const c = t * 2.1; p[P.rx] -= .10 * max(0, sin(c)); p[P.ry] += .10 * max(0, sin(c)); p[P.rz] += .05 * cos(c); } },
  sit: { p: pose({ ...REST, py: -.44, pz: -.05, ppit: -4, spit: 16, free: 1, hipL: 80, kneeL: 88, hipR: 74, kneeR: 78, splay: 9, r: [-.02, -.66, .56], l: [.04, -.68, .54], rcurl: .5, lcurl: .45 }), move: (p, t) => { p[P.hyaw] += 8 * sin(t * .23); p[P.spit] += 1.5 * sin(t * .4); }, seat: true },
  cook: { tool: 'ladle', p: pose({ ...REST, spit: 22, hpit: 14, r: [-.02, -.45, .62], rs: [.1, -1, .35], re: [0, 0, 1], rhand: 0, rcurl: 1, l: [.04, -.80, .28], lcurl: .5 }), move: (p, t) => { p[P.rx] += .07 * cos(t * 2.2); p[P.rz] += .07 * sin(t * 2.2); } },
  'stack-peat': { p: pose({ ...REST, spit: 34, py: -.12, hpit: -4, r: [.04, -.66, .56], l: [-.04, -.66, .56], rcurl: .6, lcurl: .6 }), move: (p, t) => { const c = sm(.5 + .8 * sin(t * .9)); p[P.spit] -= 30 * c; p[P.py] += .10 * c; p[P.ry] += .26 * c; p[P.ly] += .26 * c; p[P.syaw] += 24 * sin(t * .45); } },
  sweep: { tool: 'broom', p: pose({ ...REST, spit: 12, hpit: 14, r: [-.02, -.36, .44], rs: [.12, -1, .55], re: [0, .4, 1], rhand: 0, rcurl: 1, l: [-.10, -.62, .56], lcurl: 1 }), move: (p, t) => { const c = sin(t * 2.4); p[P.syaw] += 13 * c; p[P.rsx] += .28 * c; p[P.rx] += .05 * c; } },
  ferry: { tool: 'pole', p: pose({ ...REST, r: [-.10, -.18, .50], rs: [.02, -1, .08], re: [0, 0, 1], rhand: 0, rcurl: 1, l: [.10, -.88, .14], lcurl: .4, prol: -2 }), move: (p, t) => { p[P.hyaw] += 14 * sin(t * .19); } },
  'hang-cloth': { p: pose({ ...REST, spit: -6, hpit: -14, r: [-.10, .34, .62], l: [.10, .34, .62], rcurl: .6, lcurl: .6 }), move: (p, t) => { const c = sm(.5 + sin(t * .8)); p[P.ry] -= .62 * c; p[P.ly] -= .62 * c; p[P.spit] += 22 * c; p[P.hpit] += 20 * c; p[P.syaw] += 10 * sin(t * .4); } },
  lamp: { tool: 'lantern', p: pose({ ...REST, spit: 6, r: [-.18, -.42, .44], rs: [1, 0, .1], re: [0, -1, 0], rhand: 0, rcurl: 1, l: [.10, -.80, .30] }), move: (p, t) => { p[P.hyaw] += 12 * sin(t * .27); } },
  pray: { p: pose({ ...REST, spit: 8, hpit: 16, r: [.10, -.42, .46], l: [-.10, -.44, .46], rcurl: .45, lcurl: .45 }), move: (p, t) => { p[P.spit] += 3 * sin(t * .8); } },
  carry: { load: 'creel', p: pose({ ...REST, spit: -4, hpit: 3, r: [-.02, -.50, .50], l: [.02, -.50, .50], rcurl: .7, lcurl: .7, rpole: .3, lpole: .3 }), move: () => {} },
  haul: { load: 'turves', p: pose({ ...REST, spit: 17, hpit: -8, r: [.06, -.16, .30], l: [-.06, -.16, .30], rcurl: 1, lcurl: 1 }), move: () => {} },
  tend: { tool: 'broom', p: pose({ ...REST, spit: 20, hpit: 10, r: [-.04, -.34, .52], rs: [.10, -1, .75], re: [0, .4, 1], rhand: 0, rcurl: 1, l: [-.08, -.60, .62], lcurl: 1 }), move: (p, t) => { const c = sin(t * 1.7); p[P.rz] += .12 * c; p[P.lz] += .12 * c; p[P.spit] += 5 * c; } },
  play: { p: pose({ ...REST, l: [.20, -.88, .05] }), move: (p, t) => { const c = max(0, sin(t * .37)); p[P.px] += .02 * sin(t * 2.6) * c; p[P.prol] += 4 * sin(t * 2.6) * c; p[P.rx] -= .15 * c; p[P.ry] += .35 * c * (.6 + .4 * sin(t * 5)); p[P.rz] += .2 * c; } },
};
// Loads ride on the chest: a creel held in front, or cut turves on the back in a frame.
const LOADS = {
  creel: { at: [0, -.20, .30], g: () => [part(new THREE.CylinderGeometry(.21, .16, .24, 14, 3, true), 9, 0x7d6440, 1.2), part(new THREE.CylinderGeometry(.16, .16, .012, 14), 9, 0x6b5535, .5, at(0, -.115, 0)), part(new THREE.TorusGeometry(.21, .013, 6, 20), 9, 0x8a6f48, .6, at(0, .12, 0, PI / 2)), ...[0, 1, 2, 3, 4, 5, 6].map(i => part(new THREE.SphereGeometry(.068, 8, 6).scale(1.2, .7, 1), 10, [0x4f5a30, 0x6b5a36, 0x58452f][i % 3], .3, at(cos(i * 2.4) * .10, .085 + (i % 3) * .02, sin(i * 2.4) * .10)))] },
  turves: { at: [0, .02, -.27], g: () => [...[...Array(14).keys()].map(i => part(new THREE.BoxGeometry(.34, .062, .13), 9, i % 3 ? 0x2c2119 : 0x382a1e, .5, at((i % 2 - .5) * .03, -.24 + (i >> 1) * .068, (i % 2 - .5) * .135, 0, (i * 7 % 5 - 2) * .05, 0))), part(rod(.013, .78, .02), 8, 0x6f5a40, .6, at(.17, 0, .085)), part(rod(.013, .78, .02), 8, 0x6f5a40, .6, at(-.17, 0, .085))] },
};
// More hands about the place, so the lane and the green are never empty: [x, z, yaw, job, model, tint, far end of a walked route].
const HANDS = [
  [126.2, 248.4, 2.9, 'carry', 'nell', 0xc4b49c, [128.8, 226]], [131.6, 238, -2.9, 'haul', 'peatman', 0xb8b0a4, [129.4, 214]], [123.6, 246.8, 1.0, 'talk', 'wren', 0xb4b8b4, null], [124.9, 247.7, -2.1, 'talk', 'fisher', 0xc0a890, null], [135.4, 246.4, -1.9, 'stack-peat', 'peatman', 0xa8a49c, null],
  [146.0, 199.6, -2.8, 'carry', 'wren', 0xb0a08c, [140.5, 189]], [143.4, 196.2, .5, 'mend-nets', 'fisher', 0xa8b0b0, null], [147.8, 191.6, -2.3, 'tend', 'nell', 0xb0b4a0, null], [134.6, 189.4, -2.6, 'haul', 'peatman', 0xc0b09c, [127, 172]],
];
const ROLE = { edda: 'greet', maud: 'greet', joss: 'smith', wick: 'play', tamsin: 'ferry', luth: 'pray', hob: 'lamp' }, EXTRAS = ['fisher', 'nell', 'peatman', 'wren'], TINTS = [0xffffff, 0xd9c4a8, 0xa9b8c2, 0xc9d0b0];
const JOB_OF = { greet: 'fisher', 'gut-eels': 'nell', 'mend-nets': 'fisher', sit: 'peatman', talk: 'wren', chop: 'peatman', cook: 'nell', 'stack-peat': 'fisher', sweep: 'wren', ferry: 'peatman', 'hang-cloth': 'nell' };

// Hand tools, in the grip's frame: +Y along the shaft, +Z the working edge. layer indexes the shared outfit array.
function part(geo, layer, tint, rep, m) {
  if (m) geo.applyMatrix4(m); geo = geo.index ? geo.toNonIndexed() : geo; const n = geo.attributes.position.count, T = new Uint8Array(n * 4), M = new Uint8Array(n * 4), c = new THREE.Color(tint).convertLinearToSRGB(), uv = geo.attributes.uv; for (let i = 0; i < n; i++) { T.set([(tint >> 16) & 255, (tint >> 8) & 255, tint & 255, 255], i * 4); M.set([layer, 235, 90, 0], i * 4); uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * rep); }
  geo.setAttribute('_tint', new THREE.BufferAttribute(T, 4, true)); geo.setAttribute('_mat', new THREE.BufferAttribute(M, 4)); return geo;
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)), rod = (r, l, y, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, l, 10, 1); g.translate(0, y, 0); return g; };
const TOOLS = {
  hammer: () => [part(rod(.013, .36, .10), 8, 0x7a5a38, .4), part(new THREE.BoxGeometry(.05, .055, .12), 6, 0x6d6c6a, .3, at(0, .27, .01))],
  axe: () => [part(rod(.016, .78, .22, .014), 8, 0x7a5a38, .6), part(new THREE.CylinderGeometry(.035, .10, .16, 4, 1).scale(.22, 1, 1), 6, 0x8f9092, .3, at(0, .56, .09, PI / 2, 0, 0))],
  knife: () => [part(rod(.011, .11, 0), 13, 0xb09a78, .3), part(new THREE.ConeGeometry(.013, .16, 4).scale(.25, 1, 1), 6, 0xa8aaac, .2, at(0, .13, 0))],
  ladle: () => [part(rod(.008, .52, .16), 8, 0x8a6a44, .5), part(new THREE.SphereGeometry(.042, 12, 6, 0, 7, PI / 2, PI / 2), 8, 0x8a6a44, .3, at(0, .43, .03, -PI / 2, 0, 0))],
  broom: () => [part(rod(.013, 1.45, .16), 8, 0x8a6a44, 1), part(new THREE.CylinderGeometry(.03, .11, .34, 9, 2, true), 9, 0x9a7c4c, .8, at(0, 1.02, 0, PI, 0, 0)), part(new THREE.TorusGeometry(.036, .007, 5, 14), 4, 0x3a281b, .3, at(0, .87, 0, PI / 2, 0, 0))],
  pole: () => [part(rod(.021, 3.3, -.35, .018), 8, 0x6f5a40, 2)],
  lantern: () => [part(new THREE.TorusGeometry(.05, .0035, 5, 18), 6, 0x55504a, .3, at(0, 0, .055, 0, PI / 2, 0)), part(new THREE.CylinderGeometry(.02, .055, .035, 6), 6, 0x55504a, .3, at(0, 0, .115, PI / 2 * -1, 0, 0)), part(new THREE.CylinderGeometry(.055, .055, .015, 6), 6, 0x55504a, .3, at(0, 0, .245, PI / 2, 0, 0)), ...[0, 1, 2, 3, 4, 5].map(i => part(new THREE.CylinderGeometry(.003, .003, .12, 4), 6, 0x55504a, .2, at(cos(i * PI / 3) * .046, sin(i * PI / 3) * .046, .185, PI / 2, 0, 0))), (() => { const g = part(new THREE.SphereGeometry(.024, 10, 8).scale(1, 1, 1.6), 13, 0xffffff, .2, at(0, 0, .19)); const a = g.attributes._mat.array; for (let i = 3; i < a.length; i += 4) a[i] = 255; return g; })()],
};
export async function createNpcs(ctx) {
  const A = await actorAssets(ctx), low = ctx.quality === 'low', phys = makePhysics(ctx), group = new THREE.Group(), list = ctx.npcs = [], skins = new Map(), outfits = new Map(), tools = new Map(), stools = []; group.name = 'npcs'; ctx.scene.add(group);
  const hair = hairMaterial(A, { gloss: .8 }), hairD = hairDepth(A), cloth = tint => outfits.get(tint) ?? outfits.set(tint, Object.assign(outfitMaterial(A, { side: THREE.DoubleSide, mud: .7 }), { color: new THREE.Color(tint) })).get(tint);
  const skinOf = async n => { if (!skins.has(n)) skins.set(n, Promise.all([A.tex('skin_' + n, true), A.tex('skinn_' + n, false)]).then(([a, b]) => skinMaterial(A, a, b, { oil: .7 }))); return skins.get(n); }, eyesOf = async n => { const k = 'eye_' + n; if (!skins.has(k)) skins.set(k, A.tex(k, true).then(t => eyeMaterial(A, t))); return skins.get(k); };
  const spots = ctx.village?.npcSpots ?? ['mend-nets', 'gut-eels', 'sit', 'sweep', 'chop', 'cook'].map((activity, i) => ({ x: 122 + i * 3, z: 268, yaw: 3, activity })), jobs = [];
  for (const [id, c] of Object.entries(cast)) { const s = spots.find(o => o.id === id); jobs.push({ id, model: id, name: c.name, x: s?.x ?? c.x, z: s?.z ?? c.z, yaw: s?.yaw ?? c.yaw, job: ROLE[id] ?? 'greet', tint: 0xffffff }); }
  const used = {}; let taken = 0; for (const s of spots) { if (s.id || low && taken >= 7 || jobs.some(j => hypot(j.x - s.x, j.z - s.z) < 1.4)) continue; const kind = JOBS[s.activity] ? s.activity : 'greet'; let model = JOB_OF[kind] ?? EXTRAS[taken % 4]; if (jobs.some(j => j.model === model && hypot(j.x - s.x, j.z - s.z) < 14)) model = EXTRAS.reduce((a, b) => (used[a] ?? 0) <= (used[b] ?? 0) && !jobs.some(j => j.model === a && hypot(j.x - s.x, j.z - s.z) < 14) ? a : b); const u = used[model] = (used[model] ?? 0) + 1; taken++; jobs.push({ model, name: 'Villager', x: s.x, z: s.z, yaw: s.yaw, job: kind, tint: TINTS[(u - 1) % 4] }); }
  const roomy = (x, z) => { const p = { x, z, y: phys.height(x, z) }; phys.collide(p, .4, p.y); return p; };
  for (const [x, z, yaw, job, model, tint, to] of HANDS.slice(0, low ? 5 : HANDS.length)) { if (jobs.some(j => hypot(j.x - x, j.z - z) < 1)) continue; const p = roomy(x, z); jobs.push({ model, name: 'Villager', x: p.x, z: p.z, yaw, job, tint, to }); }
  async function person(j) {
    const [near, far] = await Promise.all([low ? null : loadActor('folk_' + j.model), loadActor(`folk_${j.model}_far`)]), rig = new Rig(near ?? far), M = near ? rig.meshes : null, F = near ? rig.addLevel(far) : rig.meshes, [skin, eye] = await Promise.all([skinOf(rig.meta.skin), eyesOf(rig.meta.eye)]);
    for (const [L, n] of [[M, 1], [F, 0]]) { if (!L) continue; L.skin.material = skin; L.hair.material = hair; L.hair.customDepthMaterial = hairD; L.outfit.material = cloth(j.tint); if (L.eyes) { L.eyes.material = eye; L.eyes.castShadow = false; } if (n) L.hair.castShadow = false; }
    const col = { x: j.x, z: j.z, r: .32, h: 1.8, kind: 'person' }, J = JOBS[j.job] ?? JOBS.greet, m = new HumanMotion(rig, phys), y = phys.height(j.x, j.z); m.yaw = j.yaw; m.root.set(j.x, y, j.z); m.swingR = m.swingL = .9; if (J.tool) { const s = m.side.R; m.grip.shaft.copy(s.ax); m.grip.edge.copy(s.fd); }
    const n = { id: j.id, name: j.name, model: j.model, job: j.job, position: m.root, yaw: j.yaw, home: j.yaw, talking: false, look: null, rig, motion: m, M, F, level: -1, group: rig.root, col, wake: 0, seed: Math.random() * 60, buf: new Float32Array(SIZE), busy: 1, lookAt(p) { n.look = p ?? null; }, remove() { n.gone = true; rig.root.removeFromParent(); for (const a of [list, ctx.colliders]) { const i = a.indexOf(a === list ? n : col); if (i >= 0) a.splice(i, 1); } phys.dirty(); }, moveTo(x, z, yaw) { m.root.set(x, phys.height(x, z), z); n.home = n.yaw = m.yaw = yaw ?? n.home; col.x = x; col.z = z; rig.root.position.copy(m.root); rig.root.rotation.y = n.yaw; m.settle(); phys.dirty(); } }; rig.root.position.copy(m.root); rig.root.rotation.y = j.yaw; group.add(rig.root); m.settle();
    if (J.tool) { let g = tools.get(J.tool); if (!g) tools.set(J.tool, g = mergeGeometries(TOOLS[J.tool]())); const t = new THREE.Mesh(g, cloth(0xffffff)), s = m.side.R, x = new THREE.Vector3().crossVectors(s.ax, s.fd), R = rig.rest; t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, s.ax, s.fd)); t.position.copy(R.f31R).sub(R.handR).multiplyScalar(.82).addScaledVector(s.nr, .024); if (J.tool === 'lantern') { t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, s.ax, s.fd)); } t.castShadow = true; rig.bones.handR.add(t); }
    if (J.load) { const L = LOADS[J.load]; let g = tools.get(J.load); if (!g) tools.set(J.load, g = mergeGeometries(L.g())); const t = new THREE.Mesh(g, cloth(0xffffff)); t.position.fromArray(L.at); t.castShadow = true; rig.bones.chest.add(t); }
    if (j.to) { n.route = [{ x: j.x, z: j.z }, { x: j.to[0], z: j.to[1] }]; n.leg = 1; n.pause = Math.random() * 3; n.pace = .95 + Math.random() * .25; if (ctx.view) { const k = Math.random() * .4; m.root.x += (j.to[0] - j.x) * k; m.root.z += (j.to[1] - j.z) * k; } }
    if (J.seat && !(ctx.colliders ?? []).some(c => hypot(c.x - j.x, c.z - j.z) < .9)) stools.push([j.x - sin(j.yaw) * .06, y, j.z - cos(j.yaw) * .06, j.yaw]);
    (ctx.colliders ??= []).push(col); list.push(n); return n;
  }
  /** Add someone after load: { id, name, x, z, yaw, model, tint, job }. Resolves to the npc object once its model has arrived. */
  ctx.addNpc = o => person({ yaw: 0, job: 'greet', tint: 0xffffff, name: 'Villager', ...o, model: [...EXTRAS, ...Object.keys(cast)].includes(o.model) ? o.model : 'fisher' });
  for (const j of jobs) await person(j); // one at a time keeps the memory peak low on phones
  if (stools.length) { const legs = [0, 1, 2].map(i => part(rod(.022, .40, .20, .026), 8, 0x5a432c, .4, at(cos(i * 2.09) * .13, 0, sin(i * 2.09) * .13, sin(i * 2.09) * .12, 0, -cos(i * 2.09) * -.12))), g = mergeGeometries([part(new THREE.CylinderGeometry(.21, .20, .055, 18), 8, 0x7a5f40, .5, at(0, .415, 0)), ...legs]), s = new THREE.InstancedMesh(g, cloth(0xffffff), stools.length); stools.forEach(([x, y, z, r], i) => s.setMatrixAt(i, at(x, y, z, 0, r))); s.castShadow = s.receiveShadow = true; group.add(s); }
  const wild = await createWildlife(ctx, A, phys).catch(e => { console.error('[wildlife]', e); ctx.errors.push('wildlife: ' + e.message); return null; });
  const cam = new THREE.Vector3(), NEAR = low ? 0 : 9, FAR = low ? 70 : 130, v = new THREE.Vector3(); let frame = 0;
  function level(n, l) { if (n.level === l) return; n.level = l; n.group.visible = l >= 0; if (n.M) for (const m of Object.values(n.M)) m.visible = l === 1; if (n.M || l < 0) for (const m of Object.values(n.F)) m.visible = l === 0; else for (const m of Object.values(n.F)) m.visible = true; }
  return {
    update(dt) {
      wild?.update(dt); ctx.camera.getWorldPosition(cam); frame++; const pl = ctx.player?.position;
      for (let i = 0; i < list.length; i++) {
        const n = list[i], m = n.motion, d = hypot(cam.x - m.root.x, cam.z - m.root.z); level(n, n.pin && n.M ? 1 : d > FAR ? -1 : d < (n.level === 1 ? NEAR + 1.5 : NEAR) ? 1 : 0); if (n.level < 0) continue;
        n.wake += dt; const every = d < 18 ? 1 : d < 45 ? 2 : 5; if (m.t0 !== undefined && (frame + i) % every) continue; const h = min(n.wake, .2); n.wake = 0; m.t0 = 1;
        // People stop work, turn and meet your eye when you come close.
        const J = JOBS[n.job] ?? JOBS.greet, pd = pl ? hypot(pl.x - m.root.x, pl.z - m.root.z) : 99, tgt = n.look ?? (pd < 4.5 ? pl : null), heed = n.talking || pd < 2.6 && !J.seat; n.busy += ((heed ? 0 : 1) - n.busy) * (1 - exp(-h * 3)); m.talk = n.talking ? max(0, sin(m.t * .9) + .45) : n.job === 'talk' ? .5 * max(0, sin(m.t * .6)) : 0;
        let pace = 0; if (n.route && !heed) { const g = n.route[n.leg], gx = g.x - m.root.x, gz = g.z - m.root.z; if (hypot(gx, gz) < .5) { n.leg = 1 - n.leg; n.pause = 3 + Math.random() * 5; } if ((n.pause -= h) < 0) { const e = wrap(atan2(gx, gz) - m.yaw); n.home = wrap(atan2(gx, gz)); pace = n.pace * clamp(1.2 - abs(e)); } }
        n.v = (n.v ?? 0) + clamp(pace - (n.v ?? 0), -2.5 * h, 1.8 * h); if (n.v > .02) { const ox = m.root.x, oz = m.root.z; m.root.x += sin(m.yaw) * n.v * h; m.root.z += cos(m.yaw) * n.v * h; phys.collide(m.root, .3, m.root.y, n.col); n.col.x = m.root.x; n.col.z = m.root.z; m.root.y += (phys.height(m.root.x, m.root.z, m.root.y) - m.root.y) * (1 - exp(-h * 14)); if (hypot(m.root.x - ox, m.root.z - oz) < n.v * h * .3) { if ((n.stuck = (n.stuck ?? 0) + h) > 1.5) { n.leg = 1 - n.leg; n.stuck = 0; } } else n.stuck = 0; m.vel.set((m.root.x - ox) / h, 0, (m.root.z - oz) / h); } else m.vel.set(0, 0, 0);
        const want = heed && tgt && !J.seat ? atan2(tgt.x - m.root.x, tgt.z - m.root.z) : n.home; m.yaw = n.yaw = wrap(m.yaw + clamp(wrap(want - m.yaw), -2.6 * h, 2.6 * h)); if (tgt) { v.copy(tgt); m.look.yaw = wrap(atan2(v.x - m.root.x, v.z - m.root.z) - m.yaw) * 57.3; m.look.pitch = -atan2((v.y ?? m.root.y) + 1.55 - m.root.y - n.rig.meta.height * .93, max(pd, .6)) * 57.3; m.look.w = abs(m.look.yaw) < 95 ? 1 : 0; } else { m.look.w = .35; m.look.yaw = 0; m.look.pitch = 0; }
        const sp = m.vel.length(); m.feet(h, sp, true, m.pose); m.locomotion(n.buf, h, sp, 0, 1, J.seat ? J.p : JOBS.greet.p); const T = JOBS.greet.p; if (!J.seat) { const w = n.busy, b = work; b.set(J.p); J.move(b, m.t + n.seed); if (n.talking) { talk.set(JOBS.talk.p); JOBS.talk.move(talk, m.t); for (let k = 0; k < SIZE; k++) n.buf[k] += (talk[k] - T[k]) * (1 - w); } for (let k = 0; k < SIZE; k++) n.buf[k] += (b[k] - T[k]) * w; if (J.tool) { n.buf[P.rhand] = 0; n.buf[P.rcurl] = 1; if (w < 1) for (let k = P.rsx; k <= P.rez; k++) n.buf[k] = b[k]; } } else J.move(n.buf, m.t + n.seed);
        m.pose.set(n.buf); m.solve(h, m.pose, true); n.rig.root.position.copy(m.root); n.rig.root.rotation.y = m.yaw;
      }
    },
  };
}
const work = new Float32Array(SIZE), talk = new Float32Array(SIZE);
