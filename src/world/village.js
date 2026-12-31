// Settlements and landmarks. Every place in build/sites lays itself out at load; its Blender kit is streamed in by distance.
import * as THREE from 'three';
import { createMaterials, uniforms } from './build/materials.js';
import { createLamps } from './build/effects.js';
import { Place } from './build/place.js';
const modules = import.meta.glob('./build/sites/*.js', { eager: true });
// How far off a place starts to load, as a multiple of the tier's base. Landmarks that own the skyline load from further away.
// Places still being built are skipped unless the page is opened with ?wip.
const READY = new Set(['harrowmere', 'sunken-belfry', 'crag-shrine', 'saltmarket', 'tarnhold', 'parish', 'lowreach', 'rookery', 'glassquarry', 'windstair', 'oxbow', 'eelweirs', 'blackmere', 'kilns']), WIP = new URLSearchParams(location.search).has('wip');
const FAR = { harrowmere: 1.9, 'sunken-belfry': 1.5, 'crag-shrine': 1.1, tarnhold: 1.3 };
const WARM = new THREE.Color(1, .95, .85), EARTH = new THREE.Color(1, .84, .62);
export async function createVillage(ctx) {
  const low = ctx.quality === 'low', base = ctx.lite ? 170 : low ? 260 : ctx.quality === 'medium' ? 400 : 520, meta = await (await fetch('./assets/build/kit.json')).json(), mats = await createMaterials(ctx), places = {};
  for (const s of ctx.ground.layout.sites) {
    const build = modules[`./build/sites/${s.id}.js`]?.default; if (!build || !(WIP || READY.has(s.id))) continue; const p = new Place(ctx, meta, mats, s.id, s.x, s.z, s.radius); p.range = base * (FAR[s.id] ?? 1) + s.radius;
    try { build(p, s); p.register(); places[s.id] = p; } catch (e) { console.error(`[place ${s.id}]`, e); ctx.errors.push(`${s.id}: ${e.message}`); }
  }
  const all = Object.values(places), get = k => all.flatMap(p => p[k]), lamps = get('lamps'), lm = createLamps(ctx, lamps), cam = ctx.camera.position, last = new THREE.Vector3(1e9, 0, 0);
  const near = v => all.map(p => [Math.hypot(p.x - v.x, p.z - v.z), p]).sort((a, b) => a[0] - b[0]);
  // One place loads at a time so that arriving somewhere never stalls more than a frame or two.
  function stream() { let busy = all.some(p => p.state === 'loading'); for (const [d, p] of near(cam)) { if (p.state === 'live' && d > p.range + 90) p.unload(); else if (p.state === 'idle' && d < p.range && !busy) { busy = true; p.load().then(() => last.set(1e9, 0, 0)); } } }
  const settle = async (v = cam) => { for (const [d, p] of near(v)) if (d < p.range) await p.load(); };
  ctx.village = { doors: get('doors'), npcSpots: places.harrowmere?.spots ?? [], lights: lm.lights.map(o => o.l), lamps, moot: places.harrowmere?.moot, decks: get('decks'), places, settle, async restore(id, room, on = true) { const p = places[id]; if (!p) throw new Error(`no place ${id}`); const done = p.restore(room, on); lm.refresh(); await done; } };
  await settle(ctx.view ? { x: ctx.view.pos[0], z: ctx.view.pos[2] } : ctx.ground.layout.spawn);
  if (ctx.lite) { const before = ctx.scene.onBeforeRender; ctx.scene.onBeforeRender = function (...a) { before.apply(this, a); for (const p of all) p.cull(); }; }   // what is in sight is settled once she and the camera have moved
  return { places, update(dt_, t) {
    uniforms.uTime.value = t; uniforms.uWind.value.set(ctx.wind.dir.x, ctx.wind.strength, ctx.wind.dir.y); const h = ctx.time.hour; uniforms.uGlow.value = Math.max(THREE.MathUtils.smoothstep(h, 16.6, 18.4), 1 - THREE.MathUtils.smoothstep(h, 6.2, 7.6));
    { const day = THREE.MathUtils.smoothstep(h, 5.8, 8) * (1 - THREE.MathUtils.smoothstep(h, 17.6, 19.4)); uniforms.uBounce.value.copy(ctx.sun?.color ?? WARM).multiplyScalar(Math.min(4, ctx.sun?.intensity ?? 3) * .3 * day).multiply(EARTH); }   // sunlit ground lights the walls that face away from the sun
    if (last.distanceToSquared(cam) > 64) { last.copy(cam); stream(); } for (const p of all) p.update(cam); lm.update(cam, t);
  }, dispose() { all.forEach(p => p.unload()); lm.dispose(); mats.dispose(); } };
}
