// Loads the kit and draws each site with one BatchedMesh per material; every object picks its own LOD and is frustum culled on its own.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const f32 = a => { if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) return a; const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) o[i * a.itemSize + k] = a.getComponent(i, k); return new THREE.BufferAttribute(o, a.itemSize); };
export function plain(g, matrix) {
  const o = new THREE.BufferGeometry(); o.setAttribute('position', f32(g.attributes.position)); o.setAttribute('normal', f32(g.attributes.normal)); o.setAttribute('uv', f32(g.attributes.uv));
  const c = g.attributes.color, d = new Uint8Array(o.attributes.position.count * 4).fill(255); if (c) for (let i = 0; i < c.count; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = Math.round(c.getComponent(i, k) * 255);
  o.setAttribute('aData', new THREE.BufferAttribute(d, 4, true)); o.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1)); if (matrix) o.applyMatrix4(matrix); return o;
}
const pieces = new Map();   // decoded once, shared by every place that uses the piece
export async function loadKit(names, low) {
  const kit = {}; await Promise.all(names.map(async n => { kit[n] = await (pieces.get(n) ?? pieces.set(n, loadPiece(n, low)).get(n)); })); return kit;
}
async function loadPiece(n, low) {
    const lods = []; for (const g of await Promise.all((low ? ['.glb'] : ['.hi.glb', '.glb']).map(f => gltf.loadAsync(`./assets/build/${n}${f}`)))) { g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => { if (!o.isMesh) return; let q = o; while (q.parent && q.parent !== g.scene) q = q.parent; const i = +(q?.name.match(/_(\d)$/)?.[1] ?? 0); (lods[i] ??= {})[o.material.name] = plain(o.geometry, o.matrixWorld); o.geometry.dispose(); }); }
    const b = new THREE.Box3(); for (const x of Object.values(lods[0] ?? lods[1])) { x.computeBoundingBox(); b.union(x.boundingBox); } lods.reach = Math.min(2.6, Math.max(1, 5200 / Object.values(lods[1] ?? lods[0]).reduce((a, g) => a + g.index.count / 3, 0))); lods.size = b.getSize(new THREE.Vector3()).length(); return lods;
}
// Metres within which the low tier keeps a landmark's middle detail level, so it never turns to boxes where people stand.
const HERO = [[/^tower/, 110], [/^(nave|windgate|adit|undercroft|mootbell|lamphouse)/, 62], [/^hold_/, 40], [/^hold/, 26], [/^sallow/, 24]], hero = k => HERO.find(h => h[0].test(k))?.[1] ?? 0;
const p = new THREE.Vector3(), last = new THREE.Vector3();
export { hero };
export class Site {
  constructor(ctx, kit, mats, sway) { Object.assign(this, { ctx, kit, mats, sway, items: [], batches: new Map(), last: new THREE.Vector3(1e9, 0, 0), group: new THREE.Group() }); }
  add(kind, matrix) { if (!this.kit[kind]) throw new Error('kit ' + kind); this.items.push({ kind, matrix: matrix.clone(), pos: new THREE.Vector3().setFromMatrixPosition(matrix), lod: -1, ids: [] }); return this; }
  build() {
    const low = this.ctx.quality === 'low', need = new Map();
    for (const it of this.items) this.kit[it.kind].forEach((L, li) => { if (!L) return; if (low && li === 0 && this.kit[it.kind].length > 1) return; for (const m in L) { if (li === 2 && m === 'rope' && it.kind !== 'strand') continue; const key = m + '|' + (this.sway[it.kind] ?? ''); const n = need.get(key) ?? need.set(key, { inst: new Set(), geos: new Map() }).get(key); n.inst.add(it); n.geos.set(it.kind + li, L[m]); } });
    for (const [key, n] of need) {
      const [m, sw] = key.split('|'); let v = 0, i = 0; for (const g of n.geos.values()) { v += g.attributes.position.count; i += g.index.count; }
      const mat = this.mats.get(m, sw || undefined), b = new THREE.BatchedMesh(n.inst.size, v, i, mat); b.sortObjects = false; b.castShadow = !/glass|dark|net|rope|iron|soil/.test(m) && !(low && /eel|stone|bronze|wood|peat/.test(m)); b.receiveShadow = true; b.userData.shadowCascades = /stone|eel|soil|iron|bronze|brush/.test(m) ? 1 : /wood|peat|lichen|cloth|salt/.test(m) ? 2 : /pale|tar|sail/.test(m) ? 3 : 4; b.name = 'build-' + key; if (mat.userData.depth) b.customDepthMaterial = mat.userData.depth;
      const id = new Map(); for (const [k, g] of n.geos) id.set(k, b.addGeometry(g));
      const any = id.values().next().value; for (const it of n.inst) { const h = b.addInstance(any); b.setMatrixAt(h, it.matrix); b.setVisibleAt(h, false); it.ids.push({ b, h, id }); }
      this.batches.set(key, b); this.group.add(b);
    }
    this.ctx.scene.add(this.group); for (const L of this.items) L.size = this.kit[L.kind].size * L.matrix.getMaxScaleOnAxis(); return this;
  }
  update(cam) {
    if (this.last.distanceToSquared(cam) < 4) return; this.last.copy(cam); const low = this.ctx.quality === 'low', q = this.ctx.lite ? .3 : low ? .45 : this.ctx.quality === 'medium' ? .75 : 1;
    for (const it of this.items) {
      const reach = low ? 1 : this.kit[it.kind].reach, d = it.pos.distanceTo(cam) - it.size * .4, s = it.size; const big = it.kind === 'tower' || it.kind[0] === 'c' && s > 6; let l = d < (6 + s * 1.05) * q * (big ? 2.4 : 1) ? 0 : d < (low ? (s > 7 ? 3 + s * 1.1 : 2.5) : 11 + s * 2.2) * q * reach ? 1 : d < (low ? 12 + s * 70 : 30 + s * 75) * q ? 2 : 3; if (low && (l === 0 || l === 2 && d < (it.hero ??= hero(it.kind)))) l = 1; if (l === it.lod) continue; it.lod = l;
      for (const { b, h, id } of it.ids) { const g = id.get(it.kind + l); if (g === undefined) b.setVisibleAt(h, false); else { b.setGeometryIdAt(h, g); b.setVisibleAt(h, true); } }
    }
  }
  dispose() { for (const b of this.batches.values()) b.dispose(); this.group.removeFromParent(); }
}
