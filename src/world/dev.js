import { createEnvironment } from './environment.js';
import { foliageAtlas } from './sprites.js';
import { PROJECTS } from './town.js';
const CROPS = ['strawberry', 'mint', 'lemon', 'lavender', 'blueberry', 'rosemary', 'pumpkin', 'tomato', 'vanilla', 'rose', 'carrot', 'chamomile', 'ginger', 'raspberry', 'basil', 'honeyflower'], SE = ['spring', 'summer', 'autumn', 'winter'];
/** ?view=world&x=6&z=5&dist=21&hour=10&season=spring&weather=sunny&zones=all|none|terrace,garden&projects=all|none|fountain&festival=lantern&growth=1&crops=0&floor=&wall=&pitch=&yaw=&cart=x */
export const views = {
  world: async ({ scene, engine, fx, params }) => {
    const f0 = performance.now(); foliageAtlas(); /*BT*/ console.warn('atlas ms', Math.round(performance.now() - f0)); const t0 = performance.now(), env = createEnvironment({ scene, engine, fx }), pick = (v, all) => Object.fromEntries((v === 'all' ? all : !v || v === 'none' ? [] : v.split(',')).map((k) => [k, 1]));
    const time = (st) => { const a = performance.now(); env.applyState({ ...env._last, ...st }); return Math.round(performance.now() - a); };
    const pose = (p) => { // re-poses the same scene, so one page can serve many captures
      engine.lighting.set({ hour: +(p.hour ?? 10), weather: p.weather || 'sunny', season: p.season || 'spring' }); engine.lighting.first = true;
      env.applyState(env._last = { zones: { hall: true, ...pick(p.zones ?? 'all', ['terrace', 'garden', 'conservatory']) }, projects: pick(p.projects ?? 'all', Object.keys(PROJECTS)), festival: p.festival, time: { season: Math.max(0, SE.indexOf(p.season || 'spring')) }, cafe: { name: p.name || 'Thistle & Crumb', style: { floor: p.floor, wall: p.wall } }, garden: Array.from({ length: 12 }, (_, i) => ({ crop: CROPS[(i + +(p.crops || 0)) % 16], growth: p.growth === undefined ? [1, 1, 0.8, 1, 0.5, 1, 1, 1, 0.3, 1, 0.05, 1][i] : +p.growth, watered: i % 3 === 0 })) });
      engine.lighting.setLampPositions?.(env.lampPositions); engine.rig.look(+(p.x ?? 6), +(p.z ?? 5), { dist: +(p.dist ?? 21), snap: true, pitch: +(p.pitch ?? 0.54), yaw: +(p.yaw ?? 0.5) }); if (p.cart) env.showCart(+p.cart); };
    pose(params); console.warn('world built in', Math.round(performance.now() - t0), 'ms', JSON.stringify(env.stats()));
    return { env, pose, time, update: (dt) => env.update(dt, engine.lighting.env) };
  },
};
