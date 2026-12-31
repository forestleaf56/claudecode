// Scanned CC0 props, instanced per primitive with two LODs and a distance cut.
import * as THREE from 'three';
import { gltf } from './batch.js';
import { ScanProps, kindOf } from '../smooth/props.js';
// Scans come from many places; pull them into one muted, weathered palette.
function lookOf(name) { const rock = /rock|pit/.test(name), leaf = /nettle/.test(name), wood = /barrel|bucket|crate|basket|stool|table/.test(name); return { rock, leaf, wood, sat: rock ? .28 : leaf ? .85 : .55, k: rock ? [.8, .84, .86] : leaf ? [.75, .8, .7] : [.72, .7, .66] }; }
function tone(m, name) {
  if (m.userData.toned) return; m.userData.toned = true; const { rock, leaf, wood, sat, k } = lookOf(name);
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))), diffuseColor.rgb, ${sat.toFixed(2)}) * vec3(${k.map(v => v.toFixed(2)).join()});`); if (wood) s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse *= .5; reflectedLight.indirectDiffuse *= 1.9; reflectedLight.directSpecular *= .06; reflectedLight.indirectSpecular *= .4;'); }; m.customProgramCacheKey = () => 'tw-prop-' + (rock ? 'r' : leaf ? 'l' : wood ? 'w' : 'm');
  if (wood) { m.roughnessMap = m.metalnessMap = null; m.roughness = 1; m.metalness = 0; m.normalScale.setScalar(.25); }   // old dry wood: the scans' polish turned the low sun into white stripes
}
// Small things are dropped sooner than large ones.
const size = n => /nettle/.test(n) ? .8 : /lantern|basket|bucket|pot|stool|spade|axe/.test(n) ? .55 : .68;
const files = new Map(), model = n => files.get(n) ?? files.set(n, gltf.loadAsync(`./assets/build/props/${n}.glb`)).get(n);
export async function createProps(ctx, items) { // items: {name, matrix, part?}
  const by = new Map(); for (const it of items) (by.get(it.name) ?? by.set(it.name, []).get(it.name)).push(it);
  const group = new THREE.Group(), sets = [], low = ctx.quality === 'low', near = low ? 2.5 : 11, far = low ? 24 : 80, reach = (name, it) => low || it.big ? far : far * size(name), scans = ctx.lite ? new ScanProps(ctx, group, reach, near) : null;
  await Promise.all([...by].map(async ([name, list]) => {
    const g = await model(name); g.scene.updateMatrixWorld(true); const parts = new Map(); let k = 0;
    // Parts of a scanned set are laid out side by side; `part` picks one and recentres it.
    const nodes = []; g.scene.traverse(o => { if (o.isMesh) nodes.push(o); });
    const base = n => { let q = n; while (q.parent && q.parent !== g.scene) q = q.parent; return q.name || n.name; };
    for (const o of nodes) { const b = base(o), lod = /_lod1/.test(b) || /_lod1/.test(o.name) ? 1 : 0, id = b.replace(/_lod1.*/, ''); const e = parts.get(id) ?? parts.set(id, [[], []]).get(id); e[lod].push(o); }
    const keys = [...parts.keys()], use = new Map(); // part index -> items
    for (const it of list) { const p = it.part === undefined ? -1 : it.part % keys.length; (use.get(p) ?? use.set(p, []).get(p)).push(it); }
    for (const [p, its] of use) {
      const src = p < 0 ? [[], []] : parts.get(keys[p]); if (p < 0) for (const e of parts.values()) { src[0].push(...e[0]); src[1].push(...e[1]); }
      const box = new THREE.Box3(), off = new THREE.Matrix4(); if (p >= 0) { src[0].forEach(o => box.expandByObject(o)); const c = box.getCenter(new THREE.Vector3()); off.makeTranslation(-c.x, -box.min.y, -c.z); }
      if (scans && kindOf(name) >= 0) { scans.add(its, name, src.map(L => L.filter(o => !o.material.transparent)), off, lookOf(name)); src.forEach((L, i) => { src[i] = L.filter(o => o.material.transparent); }); if (!src[0].length) continue; }
      const lods = src.map((L, li) => L.map(o => { const m = o.material; tone(m, name); const im = new THREE.InstancedMesh(o.geometry, m, its.length); im.castShadow = !low && li === 0 && name !== 'nettle_plant'; im.userData.shadowCascades = 1; im.receiveShadow = true; im.count = 0; im.frustumCulled = false; im.userData.local = off.clone().multiply(o.matrixWorld); group.add(im); return im; }));
      sets.push({ its, lods, name });
    }
  }));
  scans?.finish(); ctx.scene.add(group); const last = new THREE.Vector3(1e9, 0, 0), P = new THREE.Vector3(), M = new THREE.Matrix4();
  return { update(cam) { if (last.distanceToSquared(cam) < 4) return; last.copy(cam); scans?.update(cam);
    for (const s of sets) { const name = s.name; let a = 0, b = 0; for (const it of s.its) { const d = P.setFromMatrixPosition(it.matrix).distanceTo(cam) / (it.big ?? (name === 'nettle_plant' ? .45 : 1)); if (d > reach(name, it)) continue; const l = d < near ? 0 : 1, i = l ? b++ : a++; for (const im of s.lods[l]) im.setMatrixAt(i, M.multiplyMatrices(it.matrix, im.userData.local)); } s.lods.forEach((L, l) => L.forEach(im => { im.count = l ? b : a; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; })); }
  }, cull() { scans?.cull(); }, dispose() { scans?.dispose(); group.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); group.removeFromParent(); } };
}
