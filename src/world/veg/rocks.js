// Rocks, outcrops and dead wood: two LODs, culled by size on screen.
import * as THREE from 'three';
import { InstanceSet, Cells } from './scatter.js';
import { vegMaterial } from './shader.js';
const LOOK = { rock_moss_set_01: { moss: 1, sat: .75, tint: [.95, .97, 1] }, rock_moss_set_02: { moss: .9, sat: .85, tint: [1.05, 1.05, 1.06] }, boulder_01: { moss: .9, sat: 1, tint: [.85, .87, .88] }, rock_face_01: { moss: .75, sat: .8, tint: [.9, .92, .94] }, rock_face_02: { moss: .75, sat: .8, tint: [.88, .9, .92] }, dead_tree_trunk: { moss: .85, sat: .8, tint: [.9, .9, .9] }, dead_tree_trunk_02: { moss: .9, sat: .8, tint: [.9, .9, .9] }, tree_stump_01: { moss: .8, sat: .85, tint: [1, 1, 1] }, tree_stump_02: { moss: .8, sat: .85, tint: [1, 1, 1] } };
export async function createRocks(ctx, parts, tex, list, Q) {
  const group = new THREE.Group(), types = [...new Set(list.map(o => o.t))], sets = {}, mats = {}, V4 = (...a) => new THREE.Vector4(...a), D0 = Q.rock[0], R = Q.rock[1];
  for (const m of new Set(types.map(t => parts[`${t}_0`][0].mat))) { const [map, nrm] = await Promise.all([tex(m + '_d', 1), tex(m + '_n')]); mats[m] = [vegMaterial('rock', { map, nrm, ...LOOK[m], grain: Q.low ? null : ctx.terrain?.noise, fade: V4(-2, -1, D0 - 4, D0) }), vegMaterial('rock', { map, nrm, ...LOOK[m], fade: V4(D0 - 4, D0, 1e6, 1e6) })]; }
  const size = {}; for (const t of types) { const p = parts[`${t}_0`][0], b = p.geo.boundingSphere; size[t] = b.radius; const n = list.reduce((a, o) => a + (o.t === t), 0); sets[t] = [new InstanceSet(p.geo, mats[p.mat][0], Math.min(n, 160), 2), new InstanceSet(parts[`${t}_1`][0].geo, mats[p.mat][1], Math.min(n, 900), 2)];
    for (const [i, s] of sets[t].entries()) { group.add(s.mesh); s.mesh.castShadow = i === 0 || !Q.low; s.mesh.customDepthMaterial = s.mesh.material.userData.depth; if (!i) { const g = s.g; s.mesh.onBeforeShadow = (r, o, c, sc) => { g.instanceCount = sc.right < 40 ? s.n : 0; }; s.mesh.onAfterShadow = () => { g.instanceCount = s.n; }; } if (i) { const g = s.g; s.mesh.onBeforeShadow = (r, o, c, sc) => { g.instanceCount = sc.right < 150 && sc.right > 12 ? s.near : 0; }; s.mesh.onAfterShadow = () => { g.instanceCount = s.n; }; } } }
  const cells = new Cells(40, list, o => size[o.t] * o.s), all = Object.values(sets).flat(), far = [];
  return { group, count: list.length, refresh(eye, fr) {
    for (const s of all) { s.n = 0; s.near = 0; } far.length = 0;
    cells.each(eye, R, fr, (c, seen) => { for (const o of c.items) { if (o.dead) continue; const q = Math.hypot(o.x - eye.x, o.z - eye.z), r = size[o.t] * o.s; if (!seen && q > 8 + r * 5) continue; if (q > r * Q.rock[2]) continue; if (q < D0 + 1.5) sets[o.t][0].push(o); if (q > D0 - 5.5) { if (q < 80) sets[o.t][1].push(o); else far.push(o); } } });
    for (const s of all) s.near = s.n; for (const o of far) sets[o.t][1].push(o); for (const s of all) s.flush();
  } };
}
