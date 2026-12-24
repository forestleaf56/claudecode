import { GRID, HALF, CELL } from './heightfield.js';
export async function createTerrain(ctx) {
  const { THREE, ground } = ctx, pos = new Float32Array(GRID * GRID * 3), idx = new Uint32Array((GRID - 1) ** 2 * 6);
  for (let j = 0, p = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { pos[p++] = i * CELL - HALF; pos[p++] = ground.height[j * GRID + i]; pos[p++] = j * CELL - HALF; }
  for (let j = 0, p = 0; j < GRID - 1; j++) for (let i = 0; i < GRID - 1; i++) { const a = j * GRID + i, b = a + 1, c = a + GRID, d = c + 1; idx.set([a, c, b, b, c, d], p); p += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x5d6b3c, roughness: 1 })); ctx.scene.add(mesh); return { mesh, update() {} };
}
