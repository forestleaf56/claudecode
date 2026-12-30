// createItem(type,{style}) -> Group. Templates (geometry) are built once per type+style and shared by every instance.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS, styleOf } from './catalog.js';
import { Builder, instantiate, material, setLamp, seed, setHero, setDetail, box, pickVersion, pickMany, joinVersions, graft, growOne, growLater, AT_ONCE } from './pk.js';
import { Squash } from './physics.js';
import { addOutline } from '../render/outline.js';
import { shared } from '../render/toon.js';
import * as parts from './parts.js';
const MODELS = parts.MODELS, cache = new Map(), waiting = [];
export const hasModel = (type) => !!MODELS[type];
export function template(type, styleId) {
  const st = styleOf(type, styleId), k = `${type}|${st.id}`; if (cache.has(k)) return cache.get(k);
  const it = ITEMS[type] || { size: [1, 1], styles: [] }, build = () => { seed('p' + type); const b = new Builder(); b.mat = material;
  const fn = MODELS[type]; setHero(it.cat === 'station' && !/^(pantry|display|stove3)/.test(type) ? 1 : 0); setDetail(/^(pantry3|display3|flower_arch|bookcase_grand)$/.test(type) ? 0.82 : type === 'stove3' ? 0.9 : 1); if (fn) fn(b, st.colors, it); else b.w(box(it.size[0] * 0.8, 0.6, it.size[1] * 0.8), st.colors[0]); setHero(0); setDetail(1);
  return b.steps(it.cat === 'station' ? 0.62 : 0.68, it.cat === 'station', !!it.wall); };
  let rest = build(); const T = rest.next().value, A = T.anchors, D = it.anchors || {}, V = (q) => new THREE.Vector3(q.x, q.y ?? 0, q.z);
  if (!A.seat && D.seat) A.seat = D.seat.map((q) => ({ pos: V(q), rotY: q.rot || 0 })); if (!A.surface && D.surface) A.surface = D.surface.map(V); for (const q of ['work', 'queue']) if (!A[q] && D[q]) A[q] = { pos: V(D[q]), rotY: D[q].rot || 0 };
  T.grow = function* () { T.grow = null; if (!rest) { rest = build(); rest.next(); } graft(T, yield* rest); rest = null; T.forget = null; }; cache.set(k, T); if (AT_ONCE) for (const _ of T.grow()); else { T.forget = () => { rest = null; }; waiting.push(T); if (waiting.length > 48) waiting.shift().forget?.(); } return T; // grow() picks up where the first step stopped; of models waiting long (shop pictures) the parts are let go and made again
}
/**
 * userData: anchors, update(dt, t, {active, progress, lamp}), poke(strength) squash & stretch (collect / place), pop() (just bought), nodes, static[]
 * lamp is global: the last value passed (or setLamp()) drives every shade and bulb.
 */
export function createItem(type, { style } = {}) {
  const T = template(type, style), { root, nodes } = instantiate(T), ups = T.setup.map((f) => f(nodes, nodes.root)).filter(Boolean), sq = new Squash(nodes.root), env = { active: false, progress: 0, lamp: 0.6, poke: 0 }; let poke = 0;
  root.name = 'item:' + type; const u = root.userData; u.type = type; u.anchors = T.anchors; u.animated = ups.length > 0;
  u.poke = (a = 1) => { sq.poke(a); poke = a; }; u.pop = () => { sq.pop(1); poke = 1; };
  u.tpl = T; let ticks = 0; u.update = (dt, t, e) => { if (T.grow && ++ticks === 20) growLater([T]); /* in use, not just posing for a picture */ growOne(); if (e?.lamp !== undefined) setLamp(e.lamp); env.active = !!e?.active; env.progress = e?.progress || 0; env.lamp = e?.lamp ?? 0.6; env.poke = poke; poke = 0; for (let i = 0; i < ups.length; i++) ups[i](dt, t, env); sq.step(dt); };
  return root;
}
/** Optional draw-call saver: bakes the static meshes of placed items into one mesh per material and hides the originals. Returns { group, release() }. */
const atOnce = (it) => { let q; do q = it.next(); while (!q.done); return q.value; };
export function bakeItems(items) {
  const by = new Map(), hidden = [], group = new THREE.Group(); group.name = 'baked-items';
  for (const it of items) { it.updateMatrixWorld(true); for (const m of it.userData.static || []) { if (!m.visible) continue; const k = m.material; if (!by.has(k)) by.set(k, []); by.get(k).push({ m, at: m.matrixWorld.clone() }); m.visible = false; hidden.push(m); } }
  const merged = function* (list) {
    const gs = []; for (const { m, at } of list) { const g = m.geometry.clone(); g.setIndex(null); g.applyMatrix4(at); if (m.userData.isOutline) { const a = g.attributes.aSmooth, n = new THREE.Matrix3().getNormalMatrix(at), v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix3(n).normalize(); a.setXYZ(i, v.x, v.y, v.z); } } gs.push(g); yield; }
    const all = Math.min(...gs.map((g) => g.userData.vers?.length || 0)), n = gs.some((g) => g.userData.near) ? Math.min(1, all) : all; /* as long as one model has no far version, all show the near one */ let g; if (n) { g = yield* joinVersions(Array.from({ length: n }, (_, i) => gs.map((q) => [q, ...q.userData.vers[i]])), all); const b = g.boundingBox = new THREE.Box3(); for (const q of gs) { if (!q.boundingBox) q.computeBoundingBox(); b.union(q.boundingBox); } g.userData.boxes = gs.map((q) => q.boundingBox); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); } else { g = mergeGeometries(gs); g.computeBoundingBox(); g.computeBoundingSphere(); } gs.forEach((q) => q.dispose()); return g;
  };
  const choose = (m, list) => { const u = m.geometry.userData; if (u.places) pickMany(m, list.map((q, i) => ({ g: q.m.geometry, at: q.at, box: u.boxes[i] })), u.places); };
  const all = [...by.values()].map((list) => { const src = list[0].m, m = new THREE.Mesh(atOnce(merged(list)), src.material);  m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder; m.userData.isOutline = src.userData.isOutline; m.userData.noOutline = true; choose(m, list); if (m.userData.isOutline) m.raycast = () => {}; group.add(m); return [m, list]; });
  const drop = growLater(items.map((it) => it.userData.tpl), function* () { for (const [m, list] of all) { const old = m.geometry; const g = yield* merged(list); if (!all.length) { g.dispose(); return; } m.geometry = g; choose(m, list); old.dispose(); yield; } }); // the light far versions join a moment later
  return { group, release() { drop(); hidden.forEach((m) => { m.visible = true; }); all.length = 0; group.children.forEach((m) => m.geometry.dispose()); group.removeFromParent(); } };
}
/** Lightweight look: transparent ghost used while placing. ok=true green, false red. */
const ghosts = {};
/** Placement ghosts: a plain green veil when it fits; when it does not, a strong red with slanting stripes that breathes, so no furniture style can be mistaken for it and colour is not the only sign. */
function ghostMat(ok) {
  const m = new THREE.MeshBasicMaterial({ color: ok ? 0xa8f0b4 : 0xff2f2a, transparent: true, opacity: ok ? 0.45 : 0.6, depthWrite: false }); if (ok) return m;
  m.customProgramCacheKey = () => 'ghost-no'; m.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHatch;').replace('#include <project_vertex>', '#include <project_vertex>\n vHatch = dot((modelMatrix * vec4(transformed, 1.)).xyz, vec3(.7, 1., -.7)) * 6.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHatch; uniform float uTime;').replace('#include <color_fragment>', `#include <color_fragment>
      float f = abs(fract(vHatch) - .5), e = fwidth(vHatch) + .02, h = smoothstep(.25 - e, .25 + e, f), p = .5 + .5 * sin(uTime * 5.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .0, .03), h * .75); diffuseColor.a *= mix(.82, 1.12, p) + h * .25;`); };
  return m;
}
export function ghostify(root, ok = true) { const k = ok ? 'ok' : 'no'; ghosts[k] ||= ghostMat(ok); root.traverse((o) => { if (o.name === 'warm' || o.name === 'sheen') { o.visible = false; return; } /* light, not substance */ if (o.isMesh && !o.userData.isOutline) { o.userData.mat0 ||= o.material; o.material = ghosts[k]; o.castShadow = false; } }); return root; }
export function unghost(root) { root.traverse((o) => { if (o.name === 'warm' || o.name === 'sheen') o.visible = true; if (o.userData.mat0) { o.material = o.userData.mat0; delete o.userData.mat0; } }); }
export { setLamp, addOutline };
export { createFood, createIngredient, FOOD_KINDS } from './food.js';
