import * as THREE from 'three';
import { loadHeightfield } from './world/heightfield.js';
import { createEvents } from './core/events.js';
import { views } from './core/views.js';
import { createPlatform } from './core/platform.js';
// Order matters: later systems read what earlier ones place on ctx. Missing files are skipped, failures are reported.
const order = ['world/sky', 'world/terrain', 'world/water', 'world/vegetation', 'world/village', 'core/input', 'actors/player', 'actors/creatures', 'actors/npcs', 'game/combat', 'game/quests', 'ui/hud', 'audio/audio', 'render/post'];
const modules = import.meta.glob('./{world,core,actors,game,ui,audio,render}/*.js');
const q = new URLSearchParams(location.search), view = views[q.get('view')], only = q.get('only')?.split(',');
// URL beats the saved setting, which beats the device default. Still views ignore saved settings so shots are repeatable.
// 'smooth' is the low tier with everything heavy cut back: ctx.quality stays 'low' and ctx.lite is true.
const TIERS = ['smooth', 'low', 'medium', 'high', 'ultra'];
function pickQuality() {
  let saved = null, auto = null;
  if (!view) try { saved = JSON.parse(localStorage.getItem('thornwake.settings'))?.quality; } catch { /* private mode or damaged data */ }
  if (!view) try { auto = localStorage.getItem('thornwake.light'); if (!auto && localStorage.getItem('thornwake.auto') === 'smooth') { localStorage.setItem('thornwake.light', auto = 'smooth'); localStorage.removeItem('thornwake.auto'); } } catch { /* private mode */ }
  // The hint has a key of its own: it once shared 'thornwake.auto' with the autosave, and each wiped the other.
  // Low was the lightest choice before smooth existed, so on a weak phone an old saved 'low' means 'as light as possible'.
  if (!view && saved === 'low' && platform.weak) try { if (!localStorage.getItem('thornwake.tiers')) saved = 'smooth'; } catch { /* private mode */ }
  if (!view) try { localStorage.setItem('thornwake.tiers', '2'); } catch { /* private mode */ }
  return [q.get('q'), saved, auto].find(v => TIERS.includes(v)) ?? platform.defaultQuality;
}
const platform = createPlatform({ still: !!view });
const tier = pickQuality(), lite = tier === 'smooth';
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById('app').append(renderer.domElement);
const ctx = {
  THREE, renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(55, 1, 0.1, 6000),
  events: createEvents(), quality: lite ? 'low' : tier, tier, lite, platform, view, headless: !!view,
  time: { hour: view?.hour ?? 8.5, dayLength: 1440 }, wind: { dir: new THREE.Vector2(0.8, 0.6), strength: 0.5 },
  sun: null, systems: {}, errors: [], render: null, timeScale: 1, inputLocked: false,
};
window.__game = ctx;
const resize = () => {
  renderer.setPixelRatio(ctx.headless ? 1 : Math.min(devicePixelRatio, platform.maxPixelRatio)); renderer.setSize(innerWidth, innerHeight);
  ctx.camera.aspect = innerWidth / innerHeight; ctx.camera.updateProjectionMatrix(); ctx.events.emit('resize', { width: innerWidth, height: innerHeight });
};
addEventListener('resize', resize); resize();
const bar = document.getElementById('load');
const steps = { sky: 'Lighting the sky', terrain: 'Raising the hills', water: 'Filling the river', vegetation: 'Growing the forest', village: 'Building Harrowmere', input: 'Waking Isaura', creatures: 'Stirring the fen', npcs: 'Gathering the villagers', quests: 'Opening the journal', audio: 'Tuning the bells', post: 'Finishing the light' };
ctx.ground = await loadHeightfield();
for (const [i, name] of order.entries()) {
  const load = modules[`./${name}.js`], id = name.split('/')[1];
  if (!load || (only && !only.includes(id))) continue;
  bar.style.setProperty('--p', (i + 1) / (order.length + 1)); window.bootNote?.(steps[id] ?? 'Loading');
  try {
    const m = await load(), make = Object.entries(m).find(([k]) => k.startsWith('create'))?.[1];
    ctx.systems[id] = await make(ctx);
  } catch (e) { console.error(`[${name}]`, e); ctx.errors.push(`${name}: ${e.message}`); }
}
function placeView() {
  if (!view) return;
  const [x, h, z] = view.pos, [a, b, c] = view.look;
  ctx.camera.position.set(x, ctx.ground.heightAt(x, z) + h, z); ctx.camera.lookAt(a, ctx.ground.heightAt(a, c) + b, c);
}
if (!view) platform.startAutosave(ctx.events);
// Hit-stop and pause slow the simulation; UI, audio and rendering keep real time.
const scaled = new Set(['player', 'creatures', 'npcs']);
let last = performance.now(), t = 0;
function step(dt) {
  t += dt; if (!view) ctx.time.hour = (ctx.time.hour + dt * ctx.timeScale * 24 / ctx.time.dayLength) % 24;
  for (const [id, s] of Object.entries(ctx.systems)) if (!ctx.under?.asleep.has(id)) s?.update?.(scaled.has(id) ? dt * ctx.timeScale : dt, t);
  placeView(); ctx.camera.updateMatrixWorld();
  ctx.render ? ctx.render(dt) : renderer.render(ctx.scene, ctx.camera);
}
if (view) { for (let i = 0; i < 6; i++) step(1 / 30); }
else {
  // Slow frames must not slow the world down: time keeps real pace down to 8 frames a second.
  let n = 0, sum = 0;
  renderer.setAnimationLoop(now => {
    const raw = (now - last) / 1000; last = now; step(Math.min(0.125, raw));
    // A phone that cannot hold 20 frames a second on 'low' starts in 'smooth' next time, unless the player chose a quality.
    if (tier !== 'low' || !platform.touch || raw > 0.5) return;
    sum += raw; if (++n === 600) { if (sum / n > 0.05) try { localStorage.setItem('thornwake.light', 'smooth'); } catch { /* private mode */ } n = sum = 0; }
  });
}
ctx.step = step; document.body.classList.add('ready'); window.__ready = true;
// Quest chapters load when needed; fetch them early so that an update during play cannot take them away.
setTimeout(() => { for (const load of Object.values(import.meta.glob('./game/quests/*.js'))) load().catch(() => {}); }, 8000);
