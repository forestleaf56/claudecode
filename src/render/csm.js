// Cascaded shadows on three's built-in SunLight path: one light, one depth atlas, one sampler, whatever the cascade count.
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
const v = new THREE.Vector3(), c = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), zero = new THREE.Vector3(), rot = new THREE.Matrix4(), inv = new THREE.Matrix4();
const CEIL = 420; // metres of caster room towards the light
// Rejects casters that cannot matter to a cascade: too small for its texels, or never sweeping into the visible slice along the light.
class CasterFrustum extends THREE.Frustum {
  constructor() { super(); this.view = [0, 1, 2, 3, 4, 5].map(() => new THREE.Plane()); this.travel = new THREE.Vector3(); this.minRadius = 0; this.active = false; }
  intersectsSphere(s) {
    if (s.radius < this.minRadius) return false;
    if (this.active) for (const p of this.view) { const d = p.distanceToPoint(s.center) + s.radius; if (d < 0) { const k = p.normal.dot(this.travel); if (k < 1e-4 || -d / k > CEIL) return false; } }
    return super.intersectsSphere(s);
  }
}
// Layer bits 24.. select cascades, so a mesh can be kept out of the far ones: mesh.userData.shadowCascades = how many, counted from the nearest.
// Terrain defaults to two: past those, the far shadow map traced through the heightfield is both cheaper and longer.
const BIT = 24;
export function tagCaster(o, cascades) { const n = Math.min(cascades, o.userData.shadowCascades ?? (o.name.startsWith('terrain') ? 2 : cascades)); let m = 0; for (let i = 0; i < n; i++) m |= 1 << (BIT + i); o.layers.mask = (o.layers.mask & 0xffffff) | m; }
const viewF = new THREE.Frustum(), vp = new THREE.Matrix4(), eye = new THREE.Vector3(), look = new THREE.Vector3(), q = new THREE.Vector3();
class CascadeShadow extends THREE.LightShadow {
  constructor(splits, size, owner) {
    super(new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 2000)); const n = splits.length, order = [3, 0, 1, 2].filter(i => i < n); // one row: far cascades sit at the ends, so near ones plus either end form one rectangle
    this.isSunLightShadow = true; this.splits = splits; this.owner = owner; this.mapSize.set(size, size); this._frameExtents.set(n, 1); this.n = n; this.size = size; this.slot = splits.map((_, i) => order.indexOf(i)); this.list = splits.map((_, i) => i); this.pass = false; this.frame = 0; this.everyFrame = true;
    this._cams = splits.map(() => new THREE.OrthographicCamera()); this._mats = splits.map(() => new THREE.Matrix4()); this._fr = splits.map(() => new CasterFrustum()); this.camera.layers.mask = 1 << BIT;
    this._cascadeData = splits.map(() => new THREE.Vector4());
    const p = 6 / size; this._viewports = splits.map((_, i) => new THREE.Vector4(this.slot[i] + p, p, 1 - 2 * p, 1 - 2 * p)); this.res = size - 12; this.ready = false;
  }
  // Half-rate far cascades. three clears the atlas once per shadow pass, so the clear is confined to the tiles redrawn this frame.
  schedule() {
    const n = this.n, k = this.frame++; this.pass = true; this.list.length = 0; for (let i = 0; i < n; i++) if (this.everyFrame || !this.ready || i < (n > 2 ? 2 : 1) || (n === 4 ? i === 2 + k % 2 : k % 2 === 0)) this.list.push(i);
    if (this.map) { let a = n, b = 0; for (const i of this.list) { a = Math.min(a, this.slot[i]); b = Math.max(b, this.slot[i] + 1); } const m = this.map; m.scissor.set(a * this.size, 0, (b - a) * this.size, this.size); m.scissorTest = true; }
  }
  // The shadow pass sees only the scheduled cascades; the light setup afterwards sees all of them.
  getViewportCount() { return this.pass ? this.list.length : this.n; }
  getViewport(f) { return this._viewports[this.list[f]]; }
  getCamera(f = 0) { const i = this.list[f]; this.camera.layers.mask = 1 << (BIT + i); return this._cams[i]; }
  getMatrix(i = 0) { return this._mats[i]; }
  getFrustum(f = 0) { return this._fr[this.list[f]]; }
  // Cascades always follow the player camera, so a reflection or probe render cannot disturb them.
  updateMatrices(light, view) {
    const cam = this.owner ?? view; if (!cam) return; if (!this.pass) { this.list.length = 0; for (let i = 0; i < this.n; i++) this.list.push(i); }
    fwd.setFromMatrixPosition(light.matrixWorld).normalize().negate(); up.set(0, 1, 0); if (Math.abs(fwd.y) > .995) up.set(0, 0, 1);
    rot.lookAt(zero, fwd, up); inv.copy(rot).transpose();
    const ty = Math.tan(cam.fov * Math.PI / 360), tan2 = ty * ty * (1 + cam.aspect * cam.aspect);
    viewF.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); eye.setFromMatrixPosition(cam.matrixWorld); look.set(0, 0, -1).transformDirection(cam.matrixWorld);
    for (let i = 0, near = cam.near; i < this.splits.length; i++) {
      const far = this.splits[i]; if (!this.list.includes(i)) { near = far; continue; }
      const start = i ? near * .85 : near; // overlap for the blend band
      // Smallest sphere around the frustum slice, centred on the view axis: constant under rotation
      let z = Math.min(far, (far + start) / 2 * (1 + tan2)), r = Math.sqrt((far - z) ** 2 + far * far * tan2); r = Math.max(r, Math.sqrt((z - start) ** 2 + start * start * tan2)); r = Math.ceil(r * 16) / 16;
      const texel = 2 * r / this.res;
      c.set(0, 0, -z).applyMatrix4(cam.matrixWorld).applyMatrix4(inv); c.x = Math.round(c.x / texel) * texel; c.y = Math.round(c.y / texel) * texel; c.z = Math.round(c.z / 8) * 8;
      v.copy(c); v.z += r + CEIL; v.applyMatrix4(rot);
      const s = this._cams[i]; s.position.copy(v); s.quaternion.setFromRotationMatrix(rot); s.left = s.bottom = -r; s.right = s.top = r; s.near = .5; s.far = 2 * r + CEIL + 60; s.updateProjectionMatrix(); s.updateMatrixWorld();
      this._updateMatrix(s, this._mats[i], this._fr[i], this._viewports[i]);
      this._cascadeData[i].set(near, far, far - (far - near) * .15, texel);
      const f = this._fr[i]; f.minRadius = i ? texel * 2.5 : 0; f.travel.copy(fwd); f.active = true; for (let k = 0; k < 4; k++) f.view[k].copy(viewF.planes[k]);
      f.view[4].setFromNormalAndCoplanarPoint(look, q.copy(eye).addScaledVector(look, start)); f.view[5].setFromNormalAndCoplanarPoint(q.copy(look).negate(), c.copy(eye).addScaledVector(look, far)); near = far;
    }
    if (this.pass) this.ready = true; this.pass = false;
  }
}
export function createSunLight(camera, { splits, size }) {
  const sun = new SunLight(0xffffff, 1); sun.shadow = new CascadeShadow(splits, size, camera); sun.castShadow = true; return sun;
}
