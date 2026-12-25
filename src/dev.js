// Isolated viewer: dev.html?view=name&... Views are declared in src/*/dev.js.
import { Engine } from './render/engine.js';
import { setTier } from './core/quality.js';
const params = Object.fromEntries(new URLSearchParams(location.search));
setTier(params.quality || 'high');
const mods = import.meta.glob('./*/dev.js'); const errors = (window.__errors = []);
addEventListener('error', (e) => errors.push(e.message)); addEventListener('unhandledrejection', (e) => errors.push(String(e.reason?.stack || e.reason)));
let make = null;
for (const p in mods) { try { const m = await mods[p](); if (m.views[params.view]) make = m.views[params.view]; } catch (e) { console.warn('skipping', p, e.message); } }
if (!make) throw new Error('no view ' + params.view);
const engine = new Engine(document.getElementById('c'));
engine.lighting.set({ hour: +(params.hour ?? 10), weather: params.weather || 'sunny', season: params.season || 'spring' });
let fx = null; try { fx = (await import('./render/fx.js')).createFx(engine.scene); } catch (e) { console.warn('fx', e.message); }
const view = (await make({ engine, params, fx, scene: engine.scene })) || {};
const step = (dt) => { view.update?.(dt); fx?.update(dt, engine.lighting.env); engine.update(dt); };
window.__engine = engine; window.__view = view; window.__THREE_INFO = () => ({ ...engine.renderer.info.render });
window.__advance = (sec, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) step(dt); engine.renderer.info.autoReset = false; engine.renderer.info.reset(); engine.render(); };
if (!params.manual) { let last = performance.now(); requestAnimationFrame(function f(n) { step(Math.min(0.05, (n - last) / 1000)); last = n; engine.render(); requestAnimationFrame(f); }); }
window.__ready = true;
