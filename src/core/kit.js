// Shared modelling kit. UVs are in METRES (1 uv = 1 m) so painted textures keep constant texel density.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, mergeGeometries };

/** Rewrites uv by dominant-normal box projection. rot=true swaps u/v (wood grain direction). */
export function boxUV(geo, { scale = 1, rot = false, ox = 0, oy = 0 } = {}) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = -p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    if (rot) [u, v] = [v, u];
    uv[i * 2] = u * scale + ox; uv[i * 2 + 1] = v * scale + oy;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
/** Bevelled box, base-centred at y=0 unless center=true. */
export function rbox(w, h, d, r = 0.02, { seg = 2, center = false, uv } = {}) {
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2));
  boxUV(g, uv); if (!center) g.translate(0, h / 2, 0); return g;
}
/** Lathe from [[radius,y],...]. */
export function turned(profile, seg = 24, { uvScale = 1 } = {}) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const uv = g.attributes.uv, R = Math.max(...profile.map((q) => q[0])), H = profile.at(-1)[1] - profile[0][1];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R * 6.283 * uvScale, uv.getY(i) * Math.abs(H || R) * uvScale);
  return g;
}
export function tube(points, r = 0.02, seg = 20, rad = 8) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)))), seg, r, rad);
}
/** at(geo, x,y,z, rx,ry,rz, scale) – bake a transform; chainable for merging. */
export function at(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  geo.applyMatrix4(m); return geo;
}
/** Solid vertex colour, multiplied by a bottom-up AO gradient (ao 0..1). */
export function tint(geo, color = 0xffffff, { ao = 0, y0, y1 } = {}) {
  const c = new THREE.Color(color), p = geo.attributes.position, a = new Float32Array(p.count * 3);
  geo.computeBoundingBox(); const lo = y0 ?? geo.boundingBox.min.y, hi = y1 ?? geo.boundingBox.max.y;
  for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - lo) / (hi - lo || 1))), k = 1 - ao * (1 - t) ** 2; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
/** Merge geometries safely (drops attributes that are not common, de-indexes). */
export function merge(list) {
  const gs = list.flat(9).filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g));
  const common = Object.keys(gs[0].attributes).filter((k) => gs.every((g) => g.attributes[k]));
  gs.forEach((g) => Object.keys(g.attributes).forEach((k) => common.includes(k) || g.deleteAttribute(k)));
  return mergeGeometries(gs);
}
export function mesh(geo, mat, { cast = true, receive = true, name } = {}) {
  const m = new THREE.Mesh(Array.isArray(geo) ? merge(geo) : geo, mat); m.castShadow = cast; m.receiveShadow = receive; if (name) m.name = name; return m;
}
export function disposeTree(root) { root.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); root.removeFromParent(); }
