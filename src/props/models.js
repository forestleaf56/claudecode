// createItem(type,{style}) -> Group. Templates (geometry) are built once per type+style and shared by every instance.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS, styleOf } from './catalog.js';
import { Builder, instantiate, material, setLamp, seed, setHero, setDetail, box } from './pk.js';
import { Squash } from './physics.js';
import { addOutline } from '../render/outline.js';
import * as parts from './parts.js';
const MODELS = parts.MODELS, cache = new Map();
export const hasModel = (type) => !!MODELS[type];
export function template(type, styleId) {
  const st = styleOf(type, styleId), k = `${type}|${st.id}`; if (cache.has(k)) return cache.get(k);
  seed('p' + type); const b = new Builder(), it = ITEMS[type] || { size: [1, 1], styles: [] }; b.mat = material;
  const fn = MODELS[type]; setHero(it.cat === 'station' && !/^(pantry|display|stove3)/.test(type) ? 1 : 0); setDetail(/^(pantry3|display3|flower_arch|bookcase_grand)$/.test(type) ? 0.82 : type === 'stove3' ? 0.9 : 1); if (fn) fn(b, st.colors, it); else b.w(box(it.size[0] * 0.8, 0.6, it.size[1] * 0.8), st.colors[0]); setHero(0); setDetail(1);
  const T = b.compile(it.cat === 'station' ? 0.62 : 0.68, it.cat === 'station'), A = T.anchors, D = it.anchors || {}, V = (q) => new THREE.Vector3(q.x, q.y ?? 0, q.z);
  if (!A.seat && D.seat) A.seat = D.seat.map((q) => ({ pos: V(q), rotY: q.rot || 0 })); if (!A.surface && D.surface) A.surface = D.surface.map(V); for (const q of ['work', 'queue']) if (!A[q] && D[q]) A[q] = { pos: V(D[q]), rotY: D[q].rot || 0 };
  cache.set(k, T); return T;
}
/**
 * userData: anchors, update(dt, t, {active, progress, lamp}), poke(strength) squash & stretch (collect / place), pop() (just bought), nodes, static[]
 * lamp is global: the last value passed (or setLamp()) drives every shade and bulb.
 */
export function createItem(type, { style } = {}) {
  const T = template(type, style), { root, nodes } = instantiate(T), ups = T.setup.map((f) => f(nodes, nodes.root)).filter(Boolean), sq = new Squash(nodes.root), env = { active: false, progress: 0, lamp: 0.6, poke: 0 }; let poke = 0;
  root.name = 'item:' + type; const u = root.userData; u.type = type; u.anchors = T.anchors; u.animated = ups.length > 0;
  u.poke = (a = 1) => { sq.poke(a); poke = a; }; u.pop = () => { sq.pop(1); poke = 1; };
  u.update = (dt, t, e) => { if (e?.lamp !== undefined) setLamp(e.lamp); env.active = !!e?.active; env.progress = e?.progress || 0; env.lamp = e?.lamp ?? 0.6; env.poke = poke; poke = 0; for (let i = 0; i < ups.length; i++) ups[i](dt, t, env); sq.step(dt); };
  return root;
}
/** Optional draw-call saver: bakes the static meshes of placed items into one mesh per material and hides the originals. Returns { group, release() }. */
export function bakeItems(items) {
  const by = new Map(), hidden = [], ink = []; const group = new THREE.Group(); group.name = 'baked-items';
  for (const it of items) { it.updateMatrixWorld(true); for (const m of it.userData.static || []) { if (!m.visible) continue; const o = !!m.userData.isOutline, g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (o) { const a = g.attributes.aSmooth, n = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix3(n).normalize(); a.setXYZ(i, v.x, v.y, v.z); } } const k = m.material; if (!by.has(k)) by.set(k, { src: m, list: [] }); by.get(k).list.push(g); m.visible = false; hidden.push(m); } }
  for (const [mat, { src, list }] of by) { const m = new THREE.Mesh(mergeGeometries(list), mat); list.forEach((g) => g.dispose()); m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder; m.userData.isOutline = src.userData.isOutline; m.userData.noOutline = true; if (m.userData.isOutline) m.raycast = () => {}; group.add(m); }
  return { group, release() { hidden.forEach((m) => { m.visible = true; }); group.children.forEach((m) => m.geometry.dispose()); group.removeFromParent(); } };
}
/** Lightweight look: transparent ghost used while placing. ok=true green, false red. */
const ghosts = {}; export function ghostify(root, ok = true) { const k = ok ? 'ok' : 'no'; ghosts[k] ||= new THREE.MeshBasicMaterial({ color: ok ? 0xa8f0b4 : 0xf28a7a, transparent: true, opacity: 0.45, depthWrite: false }); root.traverse((o) => { if (o.name === 'warm' || o.name === 'sheen') { o.visible = false; return; } /* light, not substance */ if (o.isMesh && !o.userData.isOutline) { o.userData.mat0 ||= o.material; o.material = ghosts[k]; o.castShadow = false; } }); return root; }
export function unghost(root) { root.traverse((o) => { if (o.name === 'warm' || o.name === 'sheen') o.visible = true; if (o.userData.mat0) { o.material = o.userData.mat0; delete o.userData.mat0; } }); }
export { setLamp, addOutline };
export { createFood, createIngredient, FOOD_KINDS } from './food.js';
