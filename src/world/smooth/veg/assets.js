// Geometry and texture loading for the vegetation. Node transforms left by quantisation are baked into plain float attributes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export { THREE }; // for the bake page
export const BASE = './assets/veg/';
// Files frozen for this tier; the rest is shared.
const OWN = new Set(['trees.glb', 'leaf_d_lo.webp', 'leaf_n_lo.webp', 'imp_d_lo.webp', 'imp_n_lo.webp']), url = f => (OWN.has(f) ? './assets/veg-smooth/' : BASE) + f;
export async function loadParts(name) {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url(`${name}.glb`)), out = {}; g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => {
    if (!o.isMesh) return; const s = o.geometry, d = new THREE.BufferGeometry(), n = s.attributes.position.count, get = (a, k, w) => { const f = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) f[i * w + c] = a.getComponent(i, c); return new THREE.BufferAttribute(f, w); };
    d.setAttribute('position', get(s.attributes.position, 0, 3)); d.setAttribute('normal', get(s.attributes.normal, 0, 3)); d.setAttribute('uv', get(s.attributes.uv, 0, 2)); d.applyMatrix4(o.matrixWorld);
    const c = s.attributes.color, u = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) u[i * 4 + k] = Math.round(c.getComponent(i, k) * 255); d.setAttribute('aC', new THREE.BufferAttribute(u, 4, true));
    const ix = s.index.array; d.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(ix) : new Uint32Array(ix), 1)); d.computeBoundingBox(); d.computeBoundingSphere();
    // A one-primitive node keeps its own name; several primitives hang under a group with it.
    const id = o.parent && o.parent !== g.scene && /_\d$/.test(o.parent.name) ? o.parent.name : o.name.replace(/(_\d)_\d$/, '$1'); (out[id] ??= []).push({ mat: o.material.name, geo: d });
  }); return out;
}
export function textures(low, aniso) {
  const L = new THREE.TextureLoader(), cache = new Map();
  return (name, srgb, repeat) => { const k = name; if (!cache.has(k)) cache.set(k, L.loadAsync(url(`${name}${low ? '_lo' : ''}.webp`)).then(t => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })); return cache.get(k); };
}
