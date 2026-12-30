// Geometry and texture loading for the vegetation. Node transforms left by quantisation are baked into plain float attributes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export { THREE }; // for the bake page
export const BASE = './assets/veg/';
// Files frozen for this tier; the rest is shared.
const OWN = new Set(['trees.glb']), url = f => (OWN.has(f) ? './assets/veg-smooth/' : BASE) + f;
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
// Alpha-tested atlases bring their own sharpened mipmaps (tools/veg-atlas.py, mipchain). A browser that cannot cut them out uses plain ones.
const OWN_MIPS = new Set(['leaf_d', 'fir_d', 'imp_d']);
async function withMips(L, t, file) {
  try {
    const im = (await L.loadAsync(BASE + file + '_m.webp')).image, n = im.height, cut = [[0, 0, n]]; for (let k = n >> 1, y = 0; y + k <= n && k >= 4; y += k, k >>= 1) cut.push([n, y, k]);
    t.mipmaps = [t.image, ...await Promise.all(cut.map(([x, y, k]) => createImageBitmap(im, x, y, k, k, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })))]; t.generateMipmaps = false;
  } catch (e) { console.warn('vegetation: plain mipmaps for', file, e.message); }
  return t;
}
export function textures(low, aniso) {
  const L = new THREE.TextureLoader(), cache = new Map();
  return (name, srgb, repeat) => { const k = name, file = name + (low ? '_lo' : ''); if (!cache.has(k)) cache.set(k, L.loadAsync(BASE + file + '.webp').then(t => OWN_MIPS.has(name) ? withMips(L, t, file) : t).then(t => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })); return cache.get(k); };
}
