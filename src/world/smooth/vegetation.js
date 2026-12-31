// The vegetation of the Smooth tier, frozen at the look and cost the player signed off on a Galaxy A15. Change it only when Smooth itself
// is meant to change; everything new for the other tiers goes into ../vegetation.js and ../veg.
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
import { dress } from '../veg/meadow.js';
// lods: mesh LOD end distances; geo: which baked LOD each uses. rock: LOD0 end, range, range per metre of radius.
const G = (tile, r0, r1, fade, density, segs, w, len, grow) => ({ tile, r0, r1, fade, density, segs, w, len, grow });
// Clump cards: the short filler under the blades, and the whole meadow further out.
const K = (...a) => ({ ...G(...a), card: true });
const TIERS = {
  smooth: { low: true, lods: [5, 12], geo: [2, 2], caps: [30, 90], band: 2, shadowR: 14, rock: [6, 110, 34], plantR: 12, plantL: 0, aniso: 1, grass: [K(4, 0, 9, 3, 20, 1, .17, .84, .02), K(8, 9, 28, 9, 4, 1, .26, .95, .018), K(16, 28, 70, 28, .4, 1, .62, 1.0, .010)] },
};
const GUST = { storm: 2, overcast: 1.3, mist: .5 };
export async function createVegetation(ctx) {
  const { scene, camera, ground } = ctx, Q = { ...TIERS.smooth }, B = createBiome(ground), tex = textures(Q.low, Q.aniso), clears = createClears();
  U.tWind.value = windTexture(); opts.taa = !Q.low; const { trees, rocks } = placeAll(ground, B); dress(ground, B, trees, rocks, false); decorate(trees, ground); decorate(rocks, ground);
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
