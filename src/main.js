// Boot + frame loop. Wires engine, sim, view, UI, input and audio together. Contract: ARCHITECTURE.md.
import { Engine } from './render/engine.js';
import { createFx } from './render/fx.js';
import { setTier } from './core/quality.js';
import { bus } from './core/bus.js';
import { save } from './core/save.js';
import { warmTextures, CORE_TEXTURES } from './art/textures.js';
import { createEnvironment } from './world/environment.js';
import { createGame } from './game/index.js';
import { createView } from './game/view.js';
import { createInput } from './input/index.js';
import { createUI } from './ui/index.js';
import { createAudio } from './audio/index.js';

const AUTOSAVE_SECONDS = 30;
const params = new URLSearchParams(location.search), manual = params.has('manual');
const canvas = document.getElementById('c');

async function boot() {
  const stored = save.read(), settings = stored?.data?.settings || {};
  setTier(params.get('quality') || settings.quality || 'auto');
  const game = createGame({ bus }), input = createInput({ bus, canvas }), audio = createAudio({ bus });
  const ctx = { game, bus, input, audio, save, hasSave: !!stored, savedAt: stored?.at, playing: false };
  const ui = createUI(ctx); ctx.ui = ui;
  let shown = 0; const progress = (p, label) => { shown = Math.min(1, Math.max(shown, p || 0)); ui.loading?.(shown, label); }; // never past the end, never backwards
  const breathe = () => (manual ? null : new Promise((r) => { const go = () => setTimeout(r); document.hidden ? go() : requestAnimationFrame(go); })); // lets the bar repaint first

  progress(0.02, 'Lighting the stove'); await breathe();
  const engine = new Engine(canvas); ctx.engine = engine; if (!manual) engine.adaptive = true;
  await warmTextures(CORE_TEXTURES, (done, total) => progress(0.05 + (done / Math.max(1, total)) * 0.4, 'Mixing the paints'));
  progress(0.46, 'Laying the cobbles'); await breathe();
  const fx = createFx(engine.scene); ctx.fx = fx;
  if (stored) { try { game.load(stored.data); } catch (e) { console.error('save could not be loaded', e); game.newGame({}); ctx.hasSave = false; } } else if (!game.state) game.newGame({});
  const env = createEnvironment({ scene: engine.scene, engine, fx }); ctx.env = env;
  progress(0.58, 'Setting the tables'); await breathe();
  const view = createView({ game, engine, env, fx, bus }); ctx.view = view;
  let dirty = true;
  ['state:replaced', 'zone:unlock', 'project:done', 'season', 'festival:start', 'garden:plant', 'garden:water', 'garden:harvest', 'day:start', 'style'].forEach((e) => bus.on(e, () => { dirty = true; }));

  const store = () => { if (!ctx.playing) return; const ok = save.write(game.serialize()); bus.emit('save', { ok }); };
  ctx.store = store; let sinceSave = 0;
  bus.on('day:start', () => { sinceSave = AUTOSAVE_SECONDS; });
  addEventListener('pagehide', store); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });

  const step = (dt) => {
    input.update?.(dt); ui.update(dt); view.control?.(input);
    if (ctx.playing && !ui.paused) game.update(dt);
    if (dirty) { dirty = false; env.applyState(game.state); }
    const s = game.state, t = s.time, light = engine.lighting.env;
    const hour = ctx.playing ? t.minutes / 60 : 17;
    engine.lighting.set({ hour, weather: t.weather || 'sunny', season: ['spring', 'summer', 'autumn', 'winter'][t.season || 0] }); light.lamp = engine.lighting.lamp;
    view.update(dt); env.update(dt, light); fx.update(dt, light);
    audio.update(dt, { hour, weather: t.weather, season: light.season, phase: ctx.playing ? t.phase : 'title', busy: Math.min(1, (game.entities?.customers.length || 0) / 14) });
    engine.update(dt);
    if (ctx.playing && (sinceSave += dt) >= AUTOSAVE_SECONDS) { sinceSave = 0; store(); }
  };

  window.__ctx = ctx; window.__engine = engine;
  window.__THREE_INFO = () => ({ ...engine.renderer.info.render });
  window.__advance = (sec, dt = 1 / 30) => { for (let k = 0; k < sec; k += dt) step(dt); engine.renderer.info.autoReset = false; engine.renderer.info.reset(); engine.render(); };
  progress(0.68, 'Polishing the cups'); await breathe(); step(1 / 30);
  if (!manual) { progress(0.72, 'Warming the oven'); await breathe(); await engine.precompile((p) => progress(0.72 + p * 0.22, 'Warming the oven')); }
  progress(0.95, 'Opening the shutters'); await breathe(); engine.render(); progress(1, 'Door is open'); ui.ready?.();
  if (!manual) {
    let last = performance.now();
    const frame = (now) => { requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); engine.render(); };
    requestAnimationFrame(frame);
  }
  window.__ready = true;
}
boot().catch((e) => { console.error(e); document.getElementById('ui').innerHTML = '<p style="position:absolute;inset:auto 0 45% 0;text-align:center;color:#f4e6cc;font:18px sans-serif;padding:0 2rem">The café could not open on this device: WebGL 2 is required. Try updating your browser.</p>'; window.__bootError = String(e.stack || e); });
