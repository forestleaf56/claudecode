// The buildings of the lightest tier, handed to the driver in as few steps as possible. Everything that stands still is baked into one
// mesh per material, in world space, with its pieces laid out by neighbourhood: what is in sight then forms a few long runs of triangles,
// and nothing is uploaded when the view turns. All of it throws its shadow in a single draw. Only what sways keeps its own batch.
import * as THREE from 'three';
import { Site, hero } from '../build/batch.js';
import { Pieces, attach, Sight } from './runs.js';
const N3 = new THREE.Matrix3(), v = new THREE.Vector3(), sphere = new THREE.Sphere(), CASTER = 1 << 24;
const spread = n => { n &= 1023; n = (n | n << 8) & 0xff00ff; n = (n | n << 4) & 0xf0f0f0f; n = (n | n << 2) & 0x33333333; return (n | n << 1) & 0x55555555; };
// The same material, reading each piece's origin from its vertices instead of from a batch.
const bakedOf = mats => mats.baked ??= new Map();
function still(mats, name) {
  const all = bakedOf(mats); if (all.has(name)) return all.get(name); const from = mats.get(name), m = from.clone(); m.name = from.name;
  m.onBeforeCompile = (s, r) => { from.onBeforeCompile(s, r); const t = s.vertexShader.replace('twO = twM[3].xyz;', 'twO = aO;'); if (t === s.vertexShader) console.error('[smooth site] no origin in', name); s.vertexShader = 'attribute vec3 aO;\n' + t; };
  m.customProgramCacheKey = () => from.customProgramCacheKey() + '-still'; all.set(name, m); return m;
}
function bake(list, full) { // list: [{ it, lod, geo }] in drawing order
  let nv = 0, ni = 0; for (const e of list) { nv += e.geo.attributes.position.count; ni += e.geo.index.count; }
  const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni), nor = full && new Int16Array(nv * 4), uv = full && new Float32Array(nv * 2), dat = full && new Uint8Array(nv * 4), org = full && new Float32Array(nv * 3); let b = 0, k = 0;
  for (const e of list) {
    const a = e.geo.attributes, m = e.it.matrix, n = a.position.count, ix = e.geo.index.array, P = a.position.array; N3.getNormalMatrix(m); const E = m.elements;
    for (let i = 0; i < n; i++) {
      v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m).toArray(pos, (b + i) * 3);
      if (full) { v.fromArray(a.normal.array, i * 3).applyMatrix3(N3).normalize(); nor[(b + i) * 4] = v.x * 32767; nor[(b + i) * 4 + 1] = v.y * 32767; nor[(b + i) * 4 + 2] = v.z * 32767; org[(b + i) * 3] = E[12]; org[(b + i) * 3 + 1] = E[13]; org[(b + i) * 3 + 2] = E[14]; }
    }
    if (full) { uv.set(a.uv.array, b * 2); dat.set(a.aData.array, b * 4); }
    e.start = k; e.count = ix.length; for (let i = 0; i < ix.length; i++) idx[k + i] = ix[i] + b; k += ix.length; b += n;
    if (!e.geo.boundingSphere) e.geo.computeBoundingSphere(); e.sphere = e.geo.boundingSphere.clone().applyMatrix4(m); delete e.geo;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (full) { g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aData', new THREE.BufferAttribute(dat, 4, true)); g.setAttribute('aO', new THREE.BufferAttribute(org, 3)); }
  g.boundingSphere = new THREE.Sphere(); return g;
}
export class LiteSite extends Site {
  build() {
    const moving = [], fixed = [], sizeOf = L => { L.size = this.kit[L.kind].size * L.matrix.getMaxScaleOnAxis(); };
    for (const it of this.items) (this.sway[it.kind] ? moving : fixed).push(it);
    const all = this.items; this.items = moving; super.build(); this.items = all; fixed.forEach(sizeOf); this.swaying = new Map(); for (const it of moving) for (const { b, id } of it.ids) (this.swaying.get(b) ?? this.swaying.set(b, []).get(b)).push({ it, id, sphere: new THREE.Sphere(it.pos, it.size * 1.3 + (b.castShadow ? 5 : 1)) }); this.fixed = fixed; this.moving = moving; this.still = []; this.sight = new Sight(); this.stale = true; this.caster = null;
    let lx = 1e9, lz = 1e9; for (const it of fixed) { lx = Math.min(lx, it.pos.x); lz = Math.min(lz, it.pos.z); } for (const it of fixed) it.at = spread((it.pos.x - lx) / 6 | 0) | spread((it.pos.z - lz) / 6 | 0) << 1; const order = [...fixed].sort((a, b) => a.at - b.at);
    const by = new Map(), cast = []; for (const lod of [2, 1]) for (const it of order) { const L = this.kit[it.kind][lod]; if (!L) continue; for (const m in L) { if (lod === 2 && m === 'rope' && it.kind !== 'strand') continue; (by.get(m) ?? by.set(m, []).get(m)).push({ it, lod, geo: L[m] }); if (!/glass|dark|net|rope|iron|soil|eel|stone|bronze|wood|peat/.test(m)) cast.push({ it, lod, geo: L[m] }); } }
    for (const [m, list] of by) {
      const P = new Pieces(list), mesh = new THREE.Mesh(bake(list, true), still(this.mats, m)); mesh.name = 'still-' + m; mesh.receiveShadow = true; mesh.castShadow = false; this.put(mesh); mesh.onAfterRender = attach(mesh, P); this.still.push(mesh);
    }
    if (cast.length) {
      const P = new Pieces(cast), mesh = new THREE.Mesh(bake(cast, false), new THREE.MeshBasicMaterial({ side: by.has('sail') || by.has('cloth') ? THREE.DoubleSide : THREE.FrontSide })); mesh.name = 'still-shadow'; mesh.castShadow = true; mesh.layers.mask = CASTER; this.put(mesh); const rest = attach(mesh, P), sun = this.ctx.sun, last = new Float64Array(9); let seenAt = -1; this.caster = mesh;
      mesh.onBeforeShadow = (r, o, cam) => { // the caster list changes only when she, the sun or the detail level does
        const e = cam.matrixWorld.elements, p = sun.position; let same = seenAt === this.version; for (let i = 0; i < 9; i++) { const x = i < 3 ? e[8 + i] * 20 : i < 6 ? e[9 + i] : (i === 6 ? p.x : i === 7 ? p.y : p.z) * .1; if (Math.abs(x - last[i]) > .03) { same = false; break; } }
        if (!same) { seenAt = this.version; for (let i = 0; i < 9; i++) last[i] = i < 3 ? e[8 + i] * 20 : i < 6 ? e[9 + i] : (i === 6 ? p.x : i === 7 ? p.y : p.z) * .1; const f = sun.shadow.getFrustum(0); P.runs(q => f.intersectsSphere(q.sphere)); }
        if (P.n) mesh.userData.first(); else mesh.geometry.setDrawRange(0, 0);
      }; mesh.onAfterShadow = rest;
    }
    this.version = 0; return this;
  }
  put(mesh) { mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.matrixWorldAutoUpdate = false; mesh.renderOrder = -8; /* before the grass, which then spends nothing behind a wall */ this.group.add(mesh); }
  update(cam) {
    const near = this.last.distanceToSquared(cam) < 4, all = this.items; if (!near) {
      for (const it of this.fixed) {
        const s = it.size, d = it.pos.distanceTo(cam) - s * .4, big = it.kind === 'tower' || it.kind[0] === 'c' && s > 6; let l = d < (6 + s * 1.05) * .3 * (big ? 2.4 : 1) || d < (s > 7 ? 3 + s * 1.1 : 2.5) * .3 ? 1 : d < (12 + s * 70) * .3 ? 2 : 3; if (l === 2 && d < (it.hero ??= hero(it.kind))) l = 1; if (l !== it.lod) { it.lod = l; this.stale = true; }
      }
      if (this.stale) this.version++; this.items = this.moving; super.update(cam); this.items = all; this.stale = true;
    }
  }
  cull() { if (!this.sight.moved(this.ctx.camera, this.stale)) return; this.stale = false; for (const m of this.still) { m.visible = m.userData.pieces.runs(this.sight.seen) > 0; m.userData.first(); } for (const [b, list] of this.swaying) b.visible = list.some(q => q.it.lod >= 0 && q.id.has(q.it.kind + q.it.lod) && this.sight.seen(q)); }
  dispose() { for (const m of this.still) m.geometry.dispose(); this.caster?.geometry.dispose(); this.caster?.material.dispose(); super.dispose(); }
}
