import { createEnvironment } from './environment.js';
export const views = { world: async ({ scene, engine, fx, params }) => { const env = createEnvironment({ scene, engine, fx }); engine.rig.look(+(params.x ?? 6), +(params.z ?? 5), { dist: +(params.dist ?? 21), snap: true }); return { env, update: (dt) => env.update(dt, engine.lighting.env) }; } };
