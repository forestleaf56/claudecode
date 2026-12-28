// Instance scheduling: static items sit in cells; on camera movement the visible ones are sorted into per-LOD instance buffers.
import * as THREE from 'three';
const sphere = new THREE.Sphere(), frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
export class InstanceSet {
  // One geometry with its own instance buffer. extra: size of the optional iC attribute.
  constructor(geo, mat, cap, extra = 0) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.cap = cap; this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b);
    if (extra) { this.c = new THREE.InstancedBufferAttribute(new Float32Array(cap * extra), extra).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iC', this.c); }
    g.instanceCount = 0; this.g = g; this.n = 0; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.receiveShadow = true;
  }
  share(geo, mat) { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); if (this.c) g.setAttribute('iC', this.c); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; (this.others ??= []).push(m); return m; }
  push(o) { const n = this.n; if (n >= this.cap) return; this.n = n + 1; const a = this.a.array, b = this.b.array, i = n * 4; a[i] = o.x; a[i + 1] = o.y; a[i + 2] = o.z; a[i + 3] = o.s; b[i] = o.cos; b[i + 1] = o.sin; b[i + 2] = o.tint; b[i + 3] = o.seed; if (this.c) { this.c.array[n * 2] = o.ux; this.c.array[n * 2 + 1] = o.uz; } }
  flush() {
    const n = this.n; for (const [t, w] of [[this.a, 4], [this.b, 4], [this.c, 2]]) if (t) { t.clearUpdateRanges(); if (n) { t.addUpdateRange(0, n * w); t.needsUpdate = true; } }
    if (!this.shadowOnly) { this.g.instanceCount = n; this.mesh.visible = n > 0; if (this.others) for (const m of this.others) { m.geometry.instanceCount = n; m.visible = n > 0; } }
  }
  // Drawn only into shadow cascades whose radius lies in [lo, hi).
  asShadow(lo, hi) { this.shadowOnly = true; for (const m of [this.mesh, ...(this.others ?? [])]) { m.castShadow = true; m.receiveShadow = false; m.customDepthMaterial = m.material.userData.depth; const g = m.geometry; g.instanceCount = 0; m.onBeforeShadow = (r, o, c, sc) => { g.instanceCount = sc.right >= lo && sc.right < hi ? this.n : 0; }; m.onAfterShadow = () => { g.instanceCount = 0; }; } return this; }
}
export function decorate(list, ground) {
  const v = new THREE.Vector3(); for (const o of list) { o.cos = Math.cos(o.a); o.sin = Math.sin(o.a); if (o.tilt) { ground.normalAt(o.x, o.z, v); o.ux = v.x / v.y * o.tilt; o.uz = v.z / v.y * o.tilt; } else o.ux = o.uz = 0; } return list;
}
export class Cells {
  constructor(size, list, radiusOf) {
    this.size = size; this.map = new Map();
    for (const o of list) { const k = Math.floor(o.x / size) * 1024 + Math.floor(o.z / size); let c = this.map.get(k); if (!c) this.map.set(k, c = { items: [], y0: 1e9, y1: -1e9, r: 0 }); c.items.push(o); c.y0 = Math.min(c.y0, o.y); c.y1 = Math.max(c.y1, o.y); c.r = Math.max(c.r, radiusOf(o)); }
    for (const [k, c] of this.map) { const i = Math.floor(k / 1024 + .5), j = k - i * 1024; c.i = i; c.j = j; c.x = (i + .5) * size; c.z = (j + .5) * size; c.y = (c.y0 + c.y1) / 2 + c.r * .5; c.rad = Math.hypot(size * .71, (c.y1 - c.y0) / 2 + c.r * .5) + c.r * .5; }
  }
  // visit(cell, inView, dist)
  each(eye, R, fr, visit) {
    const s = this.size, n = Math.ceil(R / s), ci = Math.floor(eye.x / s), cj = Math.floor(eye.z / s);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const c = this.map.get((ci + i) * 1024 + cj + j); if (!c) continue; const d = Math.max(0, Math.hypot(c.x - eye.x, c.z - eye.z) - s * .71); if (d > R) continue; sphere.center.set(c.x, c.y, c.z); sphere.radius = c.rad; visit(c, fr.intersectsSphere(sphere), d); }
  }
}
export function viewFrustum(camera) { pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); return frustum.setFromProjectionMatrix(pv); }
