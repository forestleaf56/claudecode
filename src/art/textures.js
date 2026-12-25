// STUB (owner: textures agent). Contract: tex(name, opts) -> cached THREE.CanvasTexture, tiling, 1 repeat = TEX[name].size metres,
// already configured so that uv in metres maps correctly (texture.repeat = 1/size).
import * as THREE from 'three';
import { rng } from '../core/rng.js';
export const TEX = {
  woodFloor: { size: 2, c: ['#a8713f', '#7d4c28'] }, woodDark: { size: 1.5, c: ['#6b4229', '#4a2b1b'] }, woodLight: { size: 1.5, c: ['#c99a62', '#a87843'] },
  plaster: { size: 3, c: ['#e2b06c', '#c98f4d'] }, plasterRose: { size: 3, c: ['#cf6f5c', '#a94e44'] }, wallpaper: { size: 2, c: ['#a63a3a', '#8d2d32'] },
  brick: { size: 2, c: ['#a4533b', '#74382c'] }, stoneWall: { size: 2, c: ['#8d8577', '#5f594f'] }, cobble: { size: 3, c: ['#b39d7a', '#86745a'] },
  dirt: { size: 4, c: ['#dcb879', '#c39a5b'] }, grass: { size: 4, c: ['#8fb84a', '#6a963b'] }, roofTile: { size: 2, c: ['#b0563c', '#833a2e'] },
  tileFloor: { size: 2, c: ['#d9cdb2', '#7fa39b'] }, slate: { size: 2, c: ['#77808a', '#525b67'] }, metal: { size: 1, c: ['#8b8f96', '#6b7078'] },
  copper: { size: 1, c: ['#c9774a', '#9d5434'] }, brass: { size: 1, c: ['#d6a94c', '#a87c2e'] }, linen: { size: 1, c: ['#eee2c8', '#d9c8a6'] },
  fabricStripe: { size: 1, c: ['#f1e6cf', '#c4493d'] }, rug: { size: 2, c: ['#a63a3a', '#e2b06c'] }, leather: { size: 1, c: ['#8a4a2e', '#653420'] },
  wicker: { size: 0.5, c: ['#c79a5b', '#94692f'] }, bark: { size: 1, c: ['#7a5a3c', '#523a28'] }, leaf: { size: 1, c: ['#5d9a3c', '#3c7434'] },
  soil: { size: 1, c: ['#5b3b27', '#452a1c'] }, marble: { size: 2, c: ['#eee7dc', '#cfc4b8'] }, chalkboard: { size: 1, c: ['#2f3b3a', '#27302f'] },
};
const cache = new Map();
export function tex(name, opts = {}) {
  const k = name + JSON.stringify(opts); if (cache.has(k)) return cache.get(k);
  const d = TEX[name] || TEX.plaster, c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(name); g.fillStyle = d.c[0]; g.fillRect(0, 0, 256, 256); g.fillStyle = d.c[1]; g.globalAlpha = 0.25;
  for (let i = 0; i < 60; i++) g.fillRect(r() * 256, r() * 256, 50 * r(), 5 * r());
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / d.size, 1 / d.size); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(k, t); return t;
}
