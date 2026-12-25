import { THREE, rbox, mesh } from '../core/kit.js';
import { toon } from '../render/toon.js';
import { tex } from '../art/textures.js';
export function createEnvironment({ scene }) {
  const g = new THREE.Group(); scene.add(g);
  const box = (w, h, d, x, y, z, t) => { const m = mesh(rbox(w, h, d, 0.04), toon({ map: tex(t), mode: 'paint' })); m.position.set(x, y, z); g.add(m); };
  box(12, 0.2, 9, 6, -0.2, 4.5, 'woodFloor'); box(12, 3.4, 0.2, 6, 0, -0.1, 'plaster'); box(0.2, 3.4, 9, -0.1, 0, 4.5, 'wallpaper'); box(60, 0.2, 40, 6, -0.42, 10, 'cobble');
  return { group: g, update() {}, applyState() {} };
}
