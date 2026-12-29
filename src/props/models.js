// createItem(type,{style}) -> Group. Templates (geometry) are built once per type+style and shared by every instance.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS, styleOf } from './catalog.js';
import { Builder, instantiate, material, setLamp, seed, setHero, setDetail, box, versions, pickVersion, part, graft, growOne, growLater, AT_ONCE } from './pk.js';
import { Squash } from './physics.js';
import { addOutline } from '../render/outline.js';
import * as parts from './parts.js';
const MODELS = parts.MODELS, cache = new Map();
export const hasModel = (type) => !!MODELS[type];
export function template(type, styleId) {
  const st = styleOf(type, styleId), k = `${type}|${st.id}`; if (cache.has(k)) return cache.get(k);
  const it = ITEMS[type] || { size: [1, 1], styles: [] }, build = (full) => { seed('p' + type); const b = new Builder(); b.mat = material;
  const fn = MODELS[type]; setHero(it.cat === 'station' && !/^(pantry|display|stove3)/.test(type) ? 1 : 0); setDetail(/^(pantry3|display3|flower_arch|bookcase_grand)$/.test(type) ? 0.82 : type === 'stove3' ? 0.9 : 1); if (fn) fn(b, st.colors, it); else b.w(box(it.size[0] * 0.8, 0.6, it.size[1] * 0.8), st.colors[0]); setHero(0); setDetail(1);
  return b.steps(it.cat === 'station' ? 0.62 : 0.68, it.cat === 'station', !!it.wall, full); };
  const T = build(false).next().value, A = T.anchors, D = it.anchors || {}, V = (q) => new THREE.Vector3(q.x, q.y ?? 0, q.z);
  if (!A.seat && D.seat) A.seat = D.seat.map((q) => ({ pos: V(q), rotY: q.rot || 0 })); if (!A.surface && D.surface) A.surface = D.surface.map(V); for (const q of ['work', 'queue']) if (!A[q] && D[q]) A[q] = { pos: V(D[q]), rotY: D[q].rot || 0 };
  T.grow = function* () { T.grow = null; graft(T, yield* build(true)); }; cache.set(k, T); if (AT_ONCE) for (const _ of T.grow()); return T; // the light far versions come later: the model is simply built again from the same seed
}
/**
 * userData: anchors, update(dt, t, {active, progress, lamp}), poke(strength) squash & stretch (collect / place), pop() (just bought), nodes, static[]
 * lamp is global: the last value passed (or setLamp()) drives every shade and bulb.
 */
export function createItem(type, { style } = {}) {
  const T = template(type, style), { root, nodes } = instantiate(T), ups = T.setup.map((f) => f(nodes, nodes.root)).filter(Boolean), sq = new Squash(nodes.root), env = { active: false, progress: 0, lamp: 0.6, poke: 0 }; let poke = 0;
  root.name = 'item:' + type; const u = root.userData; u.type = type; u.anchors = T.anchors; u.animated = ups.length > 0;
  u.poke = (a = 1) => { sq.poke(a); poke = a; }; u.pop = () => { sq.pop(1); poke = 1; };
  u.tpl = T; u.update = (dt, t, e) => { growOne(); if (e?.lamp !== undefined) setLamp(e.lamp); env.active = !!e?.active; env.progress = e?.progress || 0; env.lamp = e?.lamp ?? 0.6; env.poke = poke; poke = 0; for (let i = 0; i < ups.length; i++) ups[i](dt, t, env); sq.step(dt); };
  return root;
}
/** Optional draw-call saver: bakes the static meshes of placed items into one mesh per material and hides the originals. Returns { group, release() }. */
export function bakeItems(items) {
  const by = new Map(), hidden = [], group = new THREE.Group(); group.name = 'baked-items';
  for (const it of items) { it.updateMatrixWorld(true); for (const m of it.userData.static || []) { if (!m.visible) continue; const k = m.material; if (!by.has(k)) by.set(k, []); by.get(k).push({ m, at: m.matrixWorld.clone() }); m.visible = false; hidden.push(m); } }
  const merged = (list) => {
    const gs = list.map(({ m, at }) => { const g = m.geometry.clone().applyMatrix4(at); if (m.userData.isOutline) { const a = g.attributes.aSmooth, n = new THREE.Matrix3().getNormalMatrix(at), v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix3(n).normalize(); a.setXYZ(i, v.x, v.y, v.z); } } return g; });
    const all = Math.min(...gs.map((g) => g.userData.vers?.length || 0)), n = gs.some((g) => g.userData.near) ? Math.min(1, all) : all; /* as long as one model has no far version, all show the near one */ const g = n ? versions(Array.from({ length: n }, (_, i) => gs.map((g) => part(g, g.userData.vers[i])).filter((g) => g.attributes.position.count)), all) : mergeGeometries(gs); gs.forEach((g) => g.dispose()); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  };
  const all = [...by.values()].map((list) => { const src = list[0].m, m = new THREE.Mesh(merged(list), src.material); if (m.geometry.userData.vers) pickVersion(m); m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder; m.userData.isOutline = src.userData.isOutline; m.userData.noOutline = true; if (m.userData.isOutline) m.raycast = () => {}; group.add(m); return [m, list]; });
  const drop = growLater(items.map((it) => it.userData.tpl), function* () { for (const [m, list] of all) { const old = m.geometry; m.geometry = merged(list); old.dispose(); yield; } }); // the light far versions join a moment later
  return { group, release() { drop(); hidden.forEach((m) => { m.visible = true; }); all.length = 0; group.children.forEach((m) => m.geometry.dispose()); group.removeFromParent(); } };
}
/** Lightweight look: transparent ghost used while placing. ok=true green, false red. */
const ghosts = {}; export function ghostify(root, ok = true) { const k = ok ? 'ok' : 'no'; ghosts[k] ||= new THREE.MeshBasicMaterial({ color: ok ? 0xa8f0b4 : 0xf28a7a, transparent: true, opacity: 0.45, depthWrite: false }); root.traverse((o) => { if (o.name === 'warm' || o.name === 'sheen') { o.visible = false; return; } /* light, not substance */ if (o.isMesh && !o.userData.isOutline) { o.userData.mat0 ||= o.material; o.material = ghosts[k]; o.castShadow = false; } }); return root; }
export function unghost(root) { root.traverse((o) => { if (o.name === 'warm' || o.name === 'sheen') o.visible = true; if (o.userData.mat0) { o.material = o.userData.mat0; delete o.userData.mat0; } }); }
export { setLamp, addOutline };
export { createFood, createIngredient, FOOD_KINDS } from './food.js';
