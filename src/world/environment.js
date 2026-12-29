// The diorama set. See ARCHITECTURE.md for the contract; parts live in sibling modules and are merged per material here.
import { THREE, Parts, Geo, V, U, planGlow, PER_PIXEL, rng } from './kitw.js';
import { initMats } from './mats.js';
import * as TX from '../art/textures.js';
import { hallShell, eastWall, roofs, floorGeo, curtains, WINDOWS, CHIMNEY } from './hall.js';
import { CONS_LAMP, consShell, consOpen, consLocked, terraceLocked, terraceOpen, gardenBase, buildCrop, plotSoilWet } from './outdoors.js';
import { street, PROJECTS, SPOTS, HOUSES, LAMPS } from './town.js';
import { FESTIVALS, FLOOR_LANTERNS, summerDress, terraceLights, LIGHT_POINTS, lanternSpots } from './festivals.js';
import { buildGround, streamX } from './ground.js';
import { buildSky, buildFlats } from './backdrop.js';
import { createLife, fountainWater } from './life.js';
import { tuftGeo, card, CAM } from './foliage.js';
import { toon, shared } from '../render/toon.js';
import { quality } from '../core/quality.js';
import { PLOTS, ZONES } from '../core/layout.js';
const SE = ['spring', 'summer', 'autumn', 'winter'], norm = (k) => String(k).toLowerCase().replace(/[^a-z]/g, '');
const ALIAS = { clock: 'clocktower', tower: 'clocktower', stall: 'market', gate: 'gardengate', lamp: 'lamplights', lantern: 'lamplights', light: 'lamplights', book: 'library', mill: 'windmill' };
const projId = (k) => { const n = norm(k); return PROJECTS[n] ? n : Object.keys(PROJECTS).find((p) => n.includes(p)) || ALIAS[Object.keys(ALIAS).find((a) => n.includes(a))] || null; };
const festId = (k) => { if (!k) return null; const n = norm(typeof k === 'object' ? k.dress || k.id || '' : k); return Object.keys(FESTIVALS).find((f) => n.includes(f)) || null; };
const stage = (g) => (g < 0.15 ? 0 : g < 0.42 ? 1 : g < 0.72 ? 2 : g < 1 ? 3 : 4), clamp01 = (x) => Math.max(0, Math.min(1, x));

const SCONCE = [[3, 2.1, 0.4], [7, 2.1, 0.4], [0.4, 2.1, 4]]; // hall post lanterns
export function createEnvironment({ scene, engine, fx }) {
  const group = new THREE.Group(); group.name = 'world'; scene.add(group);
  const live = initMats(), sky = buildSky(group), flats = buildFlats(group), ground = buildGround(group, HOUSES), parts = new Parts(group), life = createLife(group);
  live.win.onBeforeRender = () => { live.flash.value = engine?.lighting?.flashK || 0; }; // lightning on the panes: read at draw time, so it lands on the same frame as the room
  let season = 0, zones = { hall: true }, done = new Set(), fest = null, garden = [], sig = '', name = null, t = 0, smoke = null; const style = {}, S = () => season, FIXED = ['floor', 'curtains', 'halos', 'east-open', 'east-closed', 'crops', 'fountain-water'];
  parts.def('hall', (b) => hallShell(b, S())).def('roofs', (b) => roofs(b, S())).def('street', (b) => street(b, S())).def('floor', (b) => floorGeo(b, 'floor', 0, 0, 12, 9, 0)).def('curtains', (b) => { for (const s of ['north', 'west']) WINDOWS[s].forEach((w) => curtains(b, s, w, '#d99a3c')); })
    .def('east-open', (b) => eastWall(b, true)).def('east-closed', (b) => eastWall(b, false)).def('cons-open', (b) => { consShell(b, true, S(), !!zones.garden); consOpen(b, S()); }).def('cons-closed', (b) => { consShell(b, false, S()); consLocked(b, S()); })
    .def('terrace-open', (b) => { terraceOpen(b, S()); terraceLights(b); }).def('terrace-closed', (b) => terraceLocked(b, S())).def('garden-open', (b) => gardenBase(b, true, S())).def('garden-closed', (b) => gardenBase(b, false, S()))
    .def('crops', (b) => { plotSoilWet(b, garden); garden.forEach((g, i) => { if (g?.crop && PLOTS[i]) buildCrop(b, norm(g.crop), g.growth ?? 0, PLOTS[i].x, PLOTS[i].z, i); }); }).def('fountain-water', (b) => fountainWater(b)).def('halos', (b) => halos(b)).def('summer', (b) => summerDress(b)).def('summer-lines', (b) => summerDress(b, true));
  for (const k of Object.keys(PROJECTS)) parts.def(`${k}-old`, (b) => PROJECTS[k](b, false, S())).def(`${k}-new`, (b) => PROJECTS[k](b, true, S())); for (const k of Object.keys(FESTIVALS)) parts.def(`fest-${k}`, (b) => FESTIVALS[k](b, S()));

  const lampList = () => { const L = [{ p: [7.5, 1.9, 9.6], r: 3.2, h: 0.9, k: 0.5, g: [7.5, 1.0, 9.9], gr: 2.4 }]; if (done.has('lamplights')) LAMPS.forEach(([x, z], i) => L.push({ p: [x, i > 4 ? 2.4 : 2.95, z], r: 3.8, h: 1.3, k: 0.5, pool: 2.5 })); if (zones.terrace) LIGHT_POINTS.forEach((p) => L.push({ p, r: 4.2, h: 0, k: 0.6, gr: 4 })); if (zones.conservatory) L.push({ p: CONS_LAMP, r: 3.4, h: 1.1, k: 0.35, gr: 4.4, pool: 3.1, dim: 0.58 }); if (done.has('bridge')) for (const x of [20.15, 24.35]) for (const z of [13.75, 18.75]) L.push({ p: [x, 1.4, z], r: 3.2, h: 0.9, k: 0.8, gr: 2.8 }); return L; };
  function halos(b) { const G = new Geo(); if (done.has('clocktower')) { const [x, z] = SPOTS.clocktower; card(G, x + 0.1, 3.6, z + 1.25, 3.4, 2.6, 'broad', { c: [0.4, 0.24, 0.09] }); } SCONCE.forEach((p) => card(G, p[0] + CAM.x * 0.3, p[1] + CAM.y * 0.3, p[2] + CAM.z * 0.3, 1.5, 1.5, 'broad', { c: [0.4, 0.21, 0.07] })); lampList().forEach((l) => { if (l.h) card(G, l.p[0] + CAM.x * 0.3, l.p[1] + CAM.y * 0.3, l.p[2] + CAM.z * 0.3, l.h * 1.6, l.h * 1.6, 'broad', { c: [0.5, 0.27, 0.09] }); }); if (fest === 'lantern') for (const l of lanternSpots()) { const k = new THREE.Color(l.c), c = [k.r, k.g, k.b]; card(G, l.p[0] + CAM.x * 0.25, l.p[1] + CAM.y * 0.25, l.p[2] + CAM.z * 0.25, 2.5, 2.5, 'broad', { c: c.map((v) => v * 0.62) }); if (l.ground) { const [x, , z] = l.p, R = 1.9 * l.ground, y = 0.062; G.quad([x - R, y, z + R * 0.9], [x + R, y, z + R * 0.9], [x + R, y, z - R * 0.9], [x - R, y, z - R * 0.9], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.5 * l.ground, 0.2 * l.ground, 0.05 * l.ground], [0, 1, 0]); } } if (fest === 'lantern') { const F = new Geo(); for (const [x, z] of FLOOR_LANTERNS) { const R = 0.95, y = 0.05; F.quad([x - R, y, z + R], [x + R, y, z + R], [x + R, y, z - R], [x - R, y, z - R], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, 0], [0, 1, 0]); } b.add('foot', F); }
    const g = G.build(), uv = g.attributes.uv, q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...q[i % 6]); b.add('halo', g); }

  /* grass: one instanced draw for the whole set */
  const MAXG = Math.round(1500 * quality.foliage), tuft = new THREE.InstancedMesh(tuftGeo(quality.name === 'low' ? 5 : 7), toon({ mode: 'paint', vertexColors: true, side: THREE.DoubleSide, wind: 0.2, foliage: 1, key: 'w:tuft' }), MAXG), all = { n: 0, m: new Float32Array(MAXG * 16), c: new Float32Array(MAXG * 3), on: new Uint8Array(MAXG), pv: new THREE.Matrix4() }; // only tufts near the picture are drawn
  tuft.setColorAt(0, new THREE.Color()); tuft.material.userData.uniforms.uFol.value = 0; tuft.receiveShadow = true; tuft.castShadow = false; tuft.frustumCulled = false; tuft.name = 'world:grass'; group.add(tuft);
  const PV = new THREE.Matrix4(), FR = new THREE.Frustum(), ball = new THREE.Sphere(new THREE.Vector3(), 1.7);
  function cullGrass(force) {
    const cam = engine?.camera; if (cam) { PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!force && PV.equals(all.pv)) return; all.pv.copy(PV); FR.setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth); } let diff = force, k = 0;
    for (let i = 0; i < all.n; i++) { let on = 1; if (cam) { ball.center.set(all.m[i * 16 + 12], 0.4, all.m[i * 16 + 14]); on = FR.intersectsSphere(ball) ? 1 : 0; } if (all.on[i] !== on) { all.on[i] = on; diff = true; } } if (!diff) return;
    const M = tuft.instanceMatrix, C = tuft.instanceColor; for (let i = 0; i < all.n; i++) if (all.on[i]) { for (let e = 0; e < 16; e++) M.array[k * 16 + e] = all.m[i * 16 + e]; for (let e = 0; e < 3; e++) C.array[k * 3 + e] = all.c[i * 3 + e]; k++; }
    tuft.count = k; tuft.visible = k > 0; for (const [a, s] of [[M, 16], [C, 3]]) { a.clearUpdateRanges(); if (k) a.addUpdateRange(0, k * s); a.needsUpdate = true; }
  }
  function plantGrass() {
    const r = rng('grass' + season), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color(), base = [['#a8d84a', '#7fbf3c', '#d3ea62'], ['#74b034', '#4f9430', '#a2cc44'], ['#d8b24a', '#b98a34', '#e8d070'], ['#a9b59a', '#8a9a86', '#d6dfe0']][season]; let n = 0;
    const put = (x, z, s) => { if (n >= MAXG || (!(z > 13.2 && z < 19.2) && Math.abs(x - streamX(z)) < 1.3)) return; Q.setFromAxisAngle(up, (r() - 0.5) * 0.9); M.compose(V(x, -0.04, z), Q, V(s * 1.05, s * (0.8 + r() * 0.5), s * 1.05)); M.toArray(all.m, n * 16); c.set(r.pick(base)).multiplyScalar(0.85 + r() * 0.3).toArray(all.c, n * 3); n++; };
    const patchy = (n0, fn) => { for (let i = 0; i < n0 * quality.foliage; i++) { const [x, z, s, k = 5, w = 0.5] = fn(); for (let q = 0; q < k; q++) put(x + (r() - 0.5) * w * 2, z + (r() - 0.5) * w * 0.8, s * (0.7 + r() * 0.6)); } };
    LAMPS.forEach(([x, z]) => { for (let i = 0; i < 26 * quality.foliage; i++) { const a = r() * 6.283, q = 0.36 + r() * 0.36; put(x + Math.sin(a) * q, z + Math.cos(a) * q * 0.9, 0.6 + r() * 0.35); } });
    patchy(34, () => [-15 + r() * 14.2, 12.9 + r() * 0.8, 0.62]); patchy(20, () => [18.4 + r() * 1.6, r() * 12.6, 0.6]); patchy(56, () => { const x = -13 + r() * 46; return [x, 19.7 + r() * 2.2, x > 1 && x < 13 ? 0.52 : 0.8]; }); patchy(12, () => [24.6 + r() * 5, 11.6 + r(), 0.6]); patchy(10, () => [-0.95 + r() * 0.3, r() * 9, 0.6, 4, 0.25]); patchy(20, () => [12 + r() * 9, -1 - r() * 4, 0.7]); patchy(14, () => [-16 + r() * 15, -5 - r() * 2, 0.7]);
    if (!zones.terrace) patchy(30, () => { let x = r() * 12; if (x > 4.6 && x < 7.4) x += 3 * (x < 6 ? -1 : 1); return [x, 9.8 + r() * 3.9, 0.55, 5, 0.4]; }); if (!zones.garden) patchy(18, () => [12.4 + r() * 5.2, 9.8 + r() * 3.9, 0.55, 5, 0.4]); if (!zones.conservatory) patchy(14, () => [12.5 + r() * 5, 0.5 + r() * 8, 0.5, 4, 0.4]);
    all.n = n; cullGrass(true);
  }
  function rebuild() {
    const list = ['hall', 'roofs', 'street', 'floor', 'curtains', 'halos', zones.conservatory ? 'east-open' : 'east-closed', zones.conservatory ? 'cons-open' : 'cons-closed', zones.terrace ? 'terrace-open' : 'terrace-closed', zones.garden ? 'garden-open' : 'garden-closed'];
    if (zones.garden && garden.some((g) => g?.crop || g?.watered)) list.push('crops'); for (const k of Object.keys(PROJECTS)) list.push(`${k}-${done.has(k) ? 'new' : 'old'}`); if (done.has('fountain')) list.push('fountain-water'); if (fest) list.push(`fest-${fest}`); if (season === 1) { list.push('summer'); if (!fest) list.push('summer-lines'); } parts.compose(list); life.sails.visible = done.has('windmill');
    const L = lampList(), GL = [...SCONCE.map((p) => ({ p, gr: 5 })), ...L, ...(done.has('clocktower') ? [{ p: [SPOTS.clocktower[0] + 0.5, 3.4, SPOTS.clocktower[1] + 1.7], gr: 2 }] : [])];
    planGlow([...L.filter((l) => l.pool).map((l) => ({ p: l.p, r: l.pool, dim: l.dim })), ...(fest === 'lantern' ? FLOOR_LANTERNS.map(([x, z], i) => ({ p: [x, 0.5, z], r: 1.25, soft: i === 1 ? 0.42 : 0 })) : [])], GL.filter((l) => l.gr).map((l) => ({ p: l.g || l.p, r: l.gr }))); // the door lantern shares its spot with the sign lamp: a softer pool
    const P = (p, o) => Object.assign(V(...p), o); env.lampPositions = [P([1.5, 0.75, 0.75], { radius: 4.2, power: 0.9 }), P([3.2, 2.4, 3.4]), P([9, 2.4, 3.2]), P([6, 2.4, 6.8]), ...L.map((l) => P(l.p, { radius: l.r, power: l.k }))]; plantGrass();
  }
  function setSeason(n) { if (n === season || n < 0) return false; season = n; live.win.map = live.winMaps[n]; for (const k of [...parts.built.keys()]) if (!FIXED.includes(k)) parts.invalidate(k); ground.uniforms.uGrassC.value.set(['#ffffff', '#c4e892', '#f6cf86', '#c9cfc0'][n]); flats.tint.value.set(['#f6ffe0', '#e6f7d0', '#ffb468', '#cdd8dc'][n]); return true; }
  function setStyle(st = {}) { const F = TX.FLOORS || {}, W = TX.WALLS || {}, f = F[st.floor] || F[Object.keys(F)[0]], w = W[st.wall] || W[Object.keys(W)[0]]; if (f && style.floor !== f) { live.floor.map = TX.tex(f.tex, f.opts || {}); style.floor = f; } if (w && style.wall !== w) { live.wall.map = TX.tex(w.tex, w.opts || {}); style.wall = w; } }
  function applyState(st = {}) {
    let dirty = !sig; const z = { hall: true, ...(st.zones || {}) }, d = new Set(Object.entries(st.projects || {}).filter(([, v]) => (v && typeof v === 'object' ? v.progress ?? (v.done ? 1 : 0) : +v) >= 1).map(([k]) => projId(k)).filter(Boolean)), fs = festId(st.festival ?? st.time?.festival ?? st.flags?.festival), se = st.time?.season ?? st.season, g = (st.garden || []).map((q) => q && { crop: q.crop, growth: q.growth || 0, watered: !!q.watered });
    const s1 = JSON.stringify([z, [...d].sort(), fs]); if (s1 !== sig) { if (!z.garden !== !zones.garden) parts.invalidate('cons-open'); sig = s1; zones = z; done = d; fest = fs; parts.invalidate('halos'); dirty = true; }
    const key = (l) => l.map((q) => q && `${q.crop}${q.crop ? stage(q.growth) : ''}${q.watered}`).join(); if (key(g) !== key(garden)) { garden = g; parts.invalidate('crops'); dirty = true; }
    if (se !== undefined && setSeason(typeof se === 'number' ? se : SE.indexOf(se))) dirty = true; setStyle(st.cafe?.style || st.style); if (st.cafe?.name && st.cafe.name !== name) life.drawSign(name = st.cafe.name); if (dirty) rebuild();
  }
  const hc = new THREE.Color(), hero = { x: 0, z: 0, on: false };
  function update(dt, e = {}) {
    t += dt; const li = engine?.lighting, h = e.hour ?? 10, lamp = li?.lamp ?? e.lamp ?? 0, wx = e.weather || 'sunny', dry = !/rain|storm|snow/.test(wx); if (!sig) applyState({}); if (e.season && setSeason(SE.indexOf(e.season))) rebuild();
    const s = li?.sky; if (s) { sky.uHor.value.copy(s.horizon); sky.uTop.value.copy(s.top); sky.uCloudC.value.copy(s.sun).multiplyScalar(0.85).add(hc.copy(s.top).multiplyScalar(0.3)); flats.haze.value.copy(s.horizon); flats.day.value.copy(s.sun).multiplyScalar(0.75).add(hc.copy(s.top).multiplyScalar(0.38)); }
    sky.uTime.value = t; sky.uNight.value = Math.max(0, lamp - 0.7) * 3; flats.lamp.value = lamp; flats.snow.value = shared.uSnowfall.value; live.paneK.value = lamp; U.uGlowK.value = lamp * 0.75; U.uGlowN.value = quality.name === 'low' ? 0 : PER_PIXEL; U.uGreen.value = zones.conservatory ? 0.32 : 0; live.halo.color.setScalar(lamp * 0.8); live.halo.visible = lamp > 0.02; live.fall.map.offset.y = (t * 0.9) % 1;
    { const k = clamp01(1 - Math.max(clamp01((h - 17.5) / 2.5), clamp01((6.5 - h) / 1.5))); hc.setRGB(0.2, 0.25, 0.4).lerp(live.white, k); live.glass.color.copy(hc); live.fall.color.setRGB(0.34, 0.42, 0.62).lerp(live.white, k); } // unlit surfaces: moonlit at night, not self-lit
    live.win.color.setRGB(2.15, 1.98, 1.6).multiplyScalar(0.6 + 0.4 * clamp01(shared.uSun.value.r / 0.7));
    { const v = live.view.value, s = (a, b) => { const k = clamp01((h - a) / (b - a)); return k * k * (3 - 2 * k); }, am = h < 12, k = Math.min(1, dt * 1.5); v.x = am ? 0.7 * (1 - s(6.2, 7.6)) : s(16.2, 17.8); v.y = am ? 1 - s(5, 6.4) : s(18.5, 19.7); v.z = am ? 1 - s(4, 5.2) : s(20.1, 21.5); v.w += ((wx === 'snow' ? 1 : 0) - v.w) * k; live.mist.value += (({ fog: 1, snow: 0.45, rain: 0.25, storm: 0.3 }[wx] || 0) - live.mist.value) * k; } // window view: sunset, dusk, night, falling snow
    { const d = shared.uSunDir.value, k = clamp01((0.9 - Math.hypot(d.x, d.z) / Math.max(d.y, 0.05)) / 0.1), to = h > 8 && h < 17 ? k * k * (3 - 2 * k) * ({ sunny: 1, cloudy: 0.45, fog: 0.25, snow: 0.2 }[wx] || 0) : 0; live.noon.value += (to - live.noon.value) * Math.min(1, dt * 1.5); } // noon window light takes over where the real sun patch lets go
    const fl = 1 + 0.1 * Math.sin(t * 7.1) * Math.sin(t * 2.3) + 0.06 * Math.sin(t * 13.7 + 1) + 0.05 * Math.sin(t * 3.1); U.uFire.value.w = (1.7 + 0.5 * lamp) * fl; U.uFire.value.x = 1.5 + 0.05 * Math.sin(t * 5.3); const dull = { rain: 1, storm: 1, cloudy: 0.55, fog: 0.6, snow: 0.3 }[wx] || 0; live.dull.value += (dull - live.dull.value) * Math.min(1, dt * 1.5);
    cullGrass(); const wind = shared.uWind.value.length(); life.updBirds(dt, h > 6 && h < 19.2 && dry, hero.on ? hero : null); life.updButter(t, season < 2 && h > 7 && h < 18.8 && dry && wx !== 'fog'); life.updCart(dt, h > 7 && h < 20); life.updClock(h, done.has('clocktower')); life.updSign(t, wind); if (life.sails.visible) life.sails.rotation.z -= dt * 0.35 * (0.5 + wind);
    if (fx?.attach && !smoke) smoke = fx.attach('smoke', CHIMNEY, { rate: 0.6 });
  }
  const env = { group, update, applyState, lampPositions: [], spots: SPOTS, setHero(x, z) { hero.x = x; hero.z = z; hero.on = true; }, showCart: (x) => life.showCart(x), stats(full) { let tri = 0, n = 0; const by = {}; group.traverseVisible((o) => { if (o.isMesh && !o.userData.shade) { n++; const g = o.geometry; tri += (g.index && !g.userData.off ? g.index.count : g.attributes.position?.count || 0) / 3 * (o.isInstancedMesh ? o.count : 1); by[o.name] = Math.round((g.index && !g.userData.off ? g.index.count : g.attributes.position?.count || 0) / 3 * (o.isInstancedMesh ? o.count : 1)); } }); return { meshes: n, tris: Math.round(tri), ...(full ? { by, parts: Object.fromEntries([...parts.built].map(([k, m]) => [k, Object.fromEntries([...m].map(([q, g]) => [q, Math.round(g.attributes.position.count / 3)]).filter((q) => q[1] > 900))])) } : {}) }; },
    walkSurfaces: [{ ...ZONES.hall, surface: 'wood' }, { ...ZONES.conservatory, surface: 'tile' }, { ...ZONES.terrace, surface: 'stone' }, { ...ZONES.garden, surface: 'dirt' }, { x0: -10, x1: 28, z0: 14, z1: 18.5, surface: 'stone' }] };
  return env;
}
