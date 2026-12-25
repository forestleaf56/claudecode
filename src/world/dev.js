import { createEnvironment } from './environment.js';
import { PROJECTS } from './town.js';
const CROPS = ['strawberry', 'mint', 'lemon', 'lavender', 'blueberry', 'rosemary', 'pumpkin', 'tomato', 'vanilla', 'rose', 'carrot', 'chamomile', 'ginger', 'raspberry', 'basil', 'honeyflower'], SE = ['spring', 'summer', 'autumn', 'winter'];
/** ?view=world&x=6&z=5&dist=21&hour=10&season=spring&weather=sunny&zones=all|none|terrace,garden&projects=all|none|fountain&festival=lantern&growth=1&crops=0&floor=&wall=&pitch=&yaw=&cart=x */
export const views = {
  world: async ({ scene, engine, fx, params: p }) => {
    const t0 = performance.now(), env = createEnvironment({ scene, engine, fx }), pick = (v, all) => Object.fromEntries((v === 'all' ? all : !v || v === 'none' ? [] : v.split(',')).map((k) => [k, 1]));
    env.applyState({ zones: { hall: true, ...pick(p.zones ?? 'all', ['terrace', 'garden', 'conservatory']) }, projects: pick(p.projects ?? 'all', Object.keys(PROJECTS)), festival: p.festival, time: { season: Math.max(0, SE.indexOf(p.season || 'spring')) }, cafe: { name: p.name || 'Thistle & Crumb', style: { floor: p.floor, wall: p.wall } }, garden: Array.from({ length: 12 }, (_, i) => ({ crop: CROPS[(i + +(p.crops || 0)) % 16], growth: p.growth === undefined ? [1, 1, 0.8, 1, 0.5, 1, 1, 1, 0.3, 1, 0.05, 1][i] : +p.growth, watered: i % 3 === 0 })) });
    engine.lighting.setLampPositions?.(env.lampPositions); engine.rig.look(+(p.x ?? 6), +(p.z ?? 5), { dist: +(p.dist ?? 21), snap: true, ...(p.pitch ? { pitch: +p.pitch } : {}), ...(p.yaw ? { yaw: +p.yaw } : {}) });
    if (p.cart) env.showCart(+p.cart); console.warn('world built in', Math.round(performance.now() - t0), 'ms', JSON.stringify(env.stats()));
    return { env, update: (dt) => env.update(dt, engine.lighting.env) };
  },
};
