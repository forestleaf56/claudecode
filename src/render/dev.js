import { THREE, rbox, turned, mesh } from '../core/kit.js';
import { toon } from './toon.js'; import { addOutline } from './outline.js'; import { tex } from '../art/textures.js'; import { createEnvironment } from '../world/environment.js';
export const views = { look: async ({ scene, engine, fx }) => {
  createEnvironment({ scene, engine, fx }); const add = (geo, mat, x, y, z) => { const m = mesh(geo, mat); m.position.set(x, y, z); addOutline(m); scene.add(m); return m; };
  add(new THREE.SphereGeometry(0.6, 32, 24), toon({ color: 0xd9503f, spec: 0.6 }), 4, 0.6, 4); add(new THREE.TorusKnotGeometry(0.4, 0.15, 100, 16), toon({ color: 0x2f8f86, spec: 0.6 }), 6, 0.9, 4);
  add(rbox(1, 0.8, 1, 0.05), toon({ map: tex('woodDark'), mode: 'paint' }), 8, 0, 3); add(turned([[0.01, 0], [0.3, 0.02], [0.45, 0.35], [0.3, 0.7], [0.38, 0.8]]), toon({ color: 0xe6b04a, side: 2 }), 2.5, 0, 6);
  engine.rig.look(6, 4, { dist: 16, snap: true }); return {};
} };
