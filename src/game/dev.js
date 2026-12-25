// dev.html?view=sim : the autoplayer runs the café. params: day (fast-forward), at (seconds into the day), staff=0|1, cam=follow|overview, zoom
import { createGame } from './index.js';
import { createView } from './view.js';
import { bus } from '../core/bus.js';
import { createEnvironment } from '../world/environment.js';
export const views = { sim: async ({ engine, params, fx, scene }) => {
  const { createAutoplayer } = await import('../../tests/autoplayer.mjs'); const game = createGame({ bus }); game.newGame({ seed: +(params.seed || 77) }); const bot = createAutoplayer(game, { staff: params.staff !== '0' }); let g = 0;
  while (game.state.time.day < +(params.day || 1) && g++ < 2e6) { game.update(0.1); bot.step(0.1); } if (params.at) for (let i = 0; (i < +params.at * 10 || game.state.time.phase === 'prep') && i < 9000; i++) { game.update(0.1); bot.step(0.1); }
  const env = createEnvironment({ scene, engine, fx }), view = createView({ game, engine, env, fx, bus }); view.setCamera(params.cam || 'follow', { snap: true }); if (params.zoom) view.zoomBy(+params.zoom - 1); let dirty = true; for (const e of ['zone:unlock', 'project:done', 'garden:plant', 'garden:water', 'garden:harvest', 'day:start', 'style']) bus.on(e, () => { dirty = true; });
  return { game, view, env, update(dt) { game.update(dt); bot.step(dt); if (dirty) { dirty = false; env.applyState(game.state); } const s = game.state.time; engine.lighting.set({ hour: +(params.hour ?? s.minutes / 60), weather: s.weather, season: ['spring', 'summer', 'autumn', 'winter'][s.season] }); view.update(dt); env.update(dt, engine.lighting.env); } };
} };
