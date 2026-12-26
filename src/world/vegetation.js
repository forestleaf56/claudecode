// THORNWAKE vegetation: trees, understorey, meadow, rocks and dead wood.
// ctx.vegetation: { forestAt(x, z) 0..1, treeline(x, z), group, counts, clear(x, z, r) }: clear records a circle and all
// circles recorded in a frame are applied together on the next update. ctx.colliders gets { x, z, r, h, kind } for trunks and big rocks.
import * as THREE from 'three';
import { createBiome, placeAll } from './veg/biome.js';
import { loadParts, textures } from './veg/assets.js';
import { U, opts, windTexture } from './veg/shader.js';
import { decorate, viewFrustum } from './veg/scatter.js';
import { TRUNK_R } from './veg/catalog.js';
import { createTrees } from './veg/trees.js';
import { createRocks } from './veg/rocks.js';
import { createPlants } from './veg/plants.js';
import { createClears } from './veg/clears.js';
import { createGrass, groundTextures } from './veg/grass.js';
// lods: mesh LOD end distances; geo: which baked LOD each uses. rock: LOD0 end, range, range per metre of radius.
const G = (tile, r0, r1, fade, density, segs, w, len, grow) => ({ tile, r0, r1, fade, density, segs, w, len, grow });
// Clump cards: the short filler under the blades, and the whole meadow further out.
const K = (...a) => ({ ...G(...a), card: true });
const TIERS = {
  low: { low: true, lods: [9, 21], geo: [1, 2], caps: [60, 260], band: 3, shadowR: 20, rock: [9, 260, 60], plantR: 20, plantL: 0, aniso: 2, grass: [K(4, 0, 11, 4, 40, 2, .12, .84, .02), K(8, 11, 38, 10, 7.5, 1, .19, .95, .018), K(16, 38, 120, 45, .55, 1, .55, 1.0, .010)] },
  smooth: { low: true, lods: [5, 12], geo: [2, 2], caps: [30, 90], band: 2, shadowR: 14, rock: [6, 110, 34], plantR: 12, plantL: 0, aniso: 1, grass: [K(4, 0, 9, 3, 20, 1, .17, .84, .02), K(8, 9, 28, 9, 4, 1, .26, .95, .018), K(16, 28, 70, 28, .4, 1, .62, 1.0, .010)] },
  medium: { lods: [9, 24, 48], geo: [0, 1, 2], caps: [60, 200, 600], band: 4, shadowR: 26, rock: [16, 600, 110], plantR: 30, plantL: 5, aniso: 4, grass: [G(3, 0, 8, 4, 170, 3, .0052, 1.05, .05), K(4, 0, 20, 8, 17, 2, .15, .72, .02), K(8, 20, 75, 14, 4.5, 1, .22, .95, .016)] },
  high: { lods: [11, 28, 72], geo: [0, 1, 2], caps: [100, 300, 900], band: 5, shadowR: 26, rock: [15, 1000, 170], plantR: 38, plantL: 5, plantShadow: true, aniso: 8, grass: [G(3, 0, 12, 6, 300, 3, .0042, 1.08, .055), K(4, 0, 26, 9, 34, 2, .15, .70, .014), K(12, 26, 115, 22, 6, 1, .20, .95, .015)] },
};
const GUST = { storm: 2, overcast: 1.3, mist: .5 };
TIERS.ultra = { ...TIERS.high, lods: [20, 50, 100], caps: [200, 600, 1800] };
export async function createVegetation(ctx) {
  const { scene, camera, ground } = ctx, Q = { ...(TIERS[ctx.tier ?? ctx.quality] ?? TIERS.high) }, B = createBiome(ground), tex = textures(Q.low, Q.aniso), clears = createClears();
  U.tWind.value = windTexture(); opts.taa = !Q.low; opts.flat = !!ctx.lite; const { trees, rocks } = placeAll(ground, B); decorate(trees, ground); decorate(rocks, ground);
  const [tp, pp] = await Promise.all([loadParts('trees'), loadParts('props')]), group = new THREE.Group(); group.name = 'vegetation';
  const parts = await Promise.all([createTrees(ctx, tp, tex, trees, Q), createRocks(ctx, pp, tex, rocks, Q), createPlants(ctx, pp, tex, B, Q, clears)]); parts.push(createGrass(ctx, groundTextures(ground, B), Q, clears));
  for (const p of parts) group.add(p.group); group.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); scene.add(group);
  const col = ctx.colliders ??= [], owner = new Map(), solid = (o, e) => { col.push(e); owner.set(e, o); }; for (const t of trees) if (!t.t.startsWith('sallow') && TRUNK_R[t.t] * t.s > .05) solid(t, { x: t.x, z: t.z, r: TRUNK_R[t.t] * t.s + .08, h: 8, kind: 'tree' });
  for (const r of rocks) { const b = pp[`${r.t}_0`][0].geo.boundingBox, w = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * .5 * r.s, h = b.max.y * r.s; if (h > .55 && w > .3) solid(r, { x: r.x, z: r.z, r: w * .9, h, kind: 'rock' }); }
  const radius = {}; for (const r of rocks) radius[r.t] ??= pp[`${r.t}_0`][0].geo.boundingSphere.radius;
  function applyClears() {
    clears.apply(); let n = 0; for (const t of trees) if (!t.dead && clears.hits(t.x, t.z, .4 + (TRUNK_R[t.t] ?? .2) * t.s * 2)) { t.dead = true; n++; } for (const r of rocks) if (!r.dead && clears.hits(r.x, r.z, radius[r.t] * r.s * .7)) { r.dead = true; n++; }
    if (n) { let k = 0; for (const c of col) { const o = owner.get(c); if (o?.dead) owner.delete(c); else col[k++] = c; } col.length = k; } for (const p of parts) p.recleared?.(); eye.x = 1e9;
  }
  ctx.vegetation = { clear: clears.add, forestAt: B.forest, treeline: B.treeline, group, counts: { trees: trees.length, rocks: rocks.length } };
  const eye = new THREE.Vector3(1e9, 0, 0), dir = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3(); let fov = 0, gust = 1, time = 0, frame = 0;
  const cam = camera.clone(false);
  return { group, update(dt, t) {
    time += dt; U.uTime.value = time % 3600; const storm = GUST[ctx.sky?.weather] ?? 1; gust += (storm - gust) * Math.min(1, dt * .3); U.uWind.value.set(ctx.wind.dir.x, ctx.wind.dir.y, Math.min(1.6, ctx.wind.strength * gust), 0).multiplyScalar(1); U.uFrame.value = Q.low ? 0 : (frame = (frame + 1) % 64);
    if (ctx.player?.position) U.uPlayer.value.set(ctx.player.position.x, ctx.player.position.y, ctx.player.position.z, 1); if (ctx.sun) U.uSunDir.value.copy(ctx.sun.position).normalize();
    if (clears.dirty) applyClears(); camera.updateMatrixWorld(); p.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(d); U.uEye.value.copy(p);
    if (p.distanceToSquared(eye) < 1.2 && d.dot(dir) > .9992 && fov === camera.fov) return; eye.copy(p); dir.copy(d); fov = camera.fov;
    // A slightly wider frustum hides the refresh threshold.
    cam.copy(camera, false); cam.fov = camera.fov + 7; cam.updateProjectionMatrix(); cam.position.copy(p); cam.matrixAutoUpdate = false; cam.matrix.copy(camera.matrixWorld); cam.matrixWorld.copy(camera.matrixWorld); cam.matrixWorldInverse.copy(camera.matrixWorld).invert(); const fr = viewFrustum(cam); for (const s of parts) s.refresh(p, fr);
  }, dispose() { scene.remove(group); } };
}
