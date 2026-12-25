// Tarnhold: the last warden house. It stands as a ruin until the player rebuilds it, room by room:
// ctx.village.restore('tarnhold', room) for hall, forge, maproom, beds, belloft, garden and walls.
import { mat, local } from '../place.js';
const ROOMS = [ // room, kit piece, x, z, yaw, label
  ['hall', 'hold_hall', -573, -352, 0, 'Tarnhold'], ['belloft', 'hold_loft', -587, -351, .0, 'Bell loft'], ['forge', 'hold_forge', -553, -345, -.95, 'Forge'],
  ['beds', 'hold_beds', -590.5, -332, 1.42, 'Guest beds'], ['maproom', 'hold_maproom', -550.5, -329.5, -1.42, 'Map room'], ['garden', 'hold_garden', -578, -318.6, .06],
];
export default function (P) {
  const { Y, rnd, meta } = P, G = { x: -555, z: -312, yaw: .49 }, court = { x: -571, z: -337 }; P.hub = court;
  for (const [room, kind, x, z, yaw, label] of ROOMS) {
    P.when(room, false, () => { P.set(kind + '_r', x, z, yaw, { doors: false, clear: 6, lift: -.1 }); if (!P.low) for (let i = 0; i < 9; i++) P.prop('nettle_plant', x + rnd(-4, 4), z + rnd(-3, 3), rnd(0, 6), rnd(.8, 1.4), -.03, i); });
    P.when(room, true, () => { const m = P.set(kind, x, z, yaw, { label, lift: -.05 }); for (const p of meta[kind].wins ?? []) P.lamp(local(m, [p[0] + Math.sin(p[3]) * .5, p[1] + .5, p[2] + Math.cos(p[3]) * .5]), .8); });
    const M = meta[kind], r = Math.max(...M.box.map(b => Math.hypot(Math.abs(b[0]) + b[2], Math.abs(b[1]) + b[3]))); P.clear(x, z, r * .92); if (room !== 'garden') P.trodden(x + Math.sin(yaw) * (r * .6), z + Math.cos(yaw) * (r * .6), court.x, court.z, 1.8);
  }
  P.when('belloft', true, () => { const q = local(mat(-587, Y(-587, -351) - .05, -351, 0), meta.hold_loft.bell); P.add('bell_t', mat(q.x, q.y, q.z, 0, .8)); });
  P.when('belloft', false, () => { P.put('bell_t', -580.6, -345.6, .7, .8, 1.25, 1.35, .3); P.collide({ x: -580.6, z: -345.6, r: 1.1 }); });   // the fallen bell lies in the court
  // Precinct wall: broken courses, sound once "walls" is done
  const n = [Math.cos(G.yaw), -Math.sin(G.yaw)], A = [G.x + n[0] * 3.1, G.z + n[1] * 3.1], B = [G.x - n[0] * 3.1, G.z - n[1] * 3.1], ring = [A, [-542.6, -322], [-541.6, -343], [-549, -357], [-564, -362], [-584, -362.4], [-598, -354], [-601, -336], [-596, -318], [-584, -310.4], [-568, -308.6], B];
  P.when('walls', false, () => P.run((i, k) => (i * 7 + k * 3) % 5 === 4 ? null : (i * 5 + k) % 3 ? 'holdwall_r' : 'holdwall_s', ring, 5, .5, { hs: [.85, 1.05], wob: .015, slope: .6, over: 1.02 }));
  P.when('walls', true, () => P.run('holdwall', ring, 5, .5, { hs: [.98, 1.02], wob: .004, slope: .8, over: 1.02 }));
  for (const [x, z] of ring) P.clear(x, z, 2);
  const g = P.set('holdgate', G.x, G.z, G.yaw, { clear: 5 }); P.hang(g, [0, 4.0, 0], 'bell_s', 1.8); P.trodden(-548, -299, court.x, court.z, 2.4); P.worn(court.x, court.z, 8, 7); P.worn(-560, -322, 6, 7, .5);
  // The court: a founder's stone, the well of the house, and what the last wardens left
  P.put('stand1', -566.6, -335.6, 2.4, .62, -.2, .1, .05); P.collide({ x: -566.6, z: -335.6, r: .8 }); P.set('floodpost', -558.6, -317.6, .5); P.chime(-547.4, -304.8, 2.4, 1, -.1, .08); P.chime(-582.4, -340, .8, .8);
  P.put('altar', -573.6, -333.4, .3, .8, -.15); P.collide({ x: -573.6, z: -333.4, hx: 1.1, hz: .6, yaw: .3 }); P.set('logpile', -561.4, -350.6, .4); P.set('bench', -565.8, -345.4, 0, { worn: false }); P.set('bench', -580, -345.6, .1, { worn: false });
  P.when('hall', true, () => { P.set('clothline', -583, -338.6, 1.2); P.put('cloth', -583, -338.6, 1.2, 1, 1.88); P.set('peat', -563.4, -354, 0); P.set('noticeboard', -567.2, -341.4, .2); for (const [x, z] of [[-569.2, -346.6], [-577.4, -346.6]]) { const p = P.put('streetlamp', x, z, x < -573 ? 1.57 : -1.57, .8); P.lantern(local(p, [0, 3.3, .8]), 0, 1.2); P.collide({ x, z, r: .25 }); } P.litter([['wine_barrel_01', -566.4, -346.2, 0, 1], ['wooden_crate_01', -565.4, -346.6, .4, 1.2]]); });
  P.when('forge', true, () => { P.litter([['stone_fire_pit', -558.8, -341.6, 0, 1.1], ['tree_stump_01', -557.4, -339.4, 0, .75], ['wooden_bucket_01', -556.6, -338.4, 0, 1.2], ['wine_barrel_01', -555.8, -350.6, 0, 1]]); P.lamp({ x: -555.6, y: Y(-555.6, -343.2) + 1.2, z: -343.2 }, 1.8); });
  P.when('beds', true, () => { P.set('clothline', -583.6, -326.4, .2); P.put('cloth', -583.6, -326.4, .2, 1, 1.88); P.set('logpile', -585.6, -339.4, 1.42); P.set('bench', -584.8, -329.4, 1.42, { worn: false }); P.litter([['wooden_bucket_01', -584.6, -334.6, 0, 1.2], ['wicker_basket_02', -582.4, -327.4, 0, 1.2]]); });
  P.when('maproom', true, () => { P.litter([['wooden_table_02', -557, -331.6, -1.4, 1.2], ['wooden_stool_02', -558.4, -331, 0, 1.1], ['wooden_crate_01', -555.6, -325.2, .4, 1.2], ['wooden_crate_01', -555.8, -324, 1, 1.1]]); const m = P.put('streetlamp', -557, -334.4, -1.4, .8); P.lantern(local(m, [0, 3.3, .8]), 0, 1); P.collide({ x: -557, z: -334.4, r: .25 }); });
  P.when('belloft', true, () => { P.set('logpile', -588.4, -344.6, .1); P.litter([['wine_barrel_01', -583, -346.2, 0, 1], ['wooden_crate_01', -584, -345.8, .5, 1.1]]); });
  P.when('garden', true, () => P.litter([['rusted_spade_01', -573.6, -314.6, 1, 1.2], ['wicker_basket_01', -575, -313.6, 1, 1.2], ['wooden_bucket_02', -579.4, -313.6, 0, 1.1]]));
  P.litter([['wooden_crate_01', -560.6, -326.4, .5, 1.2], ['tree_stump_01', -563, -324.6, 0, .9]]); P.boulders([[-545, -314, 1.1], [-602.6, -326, 1.2], [-552, -304, .9], [-592, -306, 1], [-538.6, -335, 1.2]]);
  P.people([[-569.6, -343.4, .2, 'talk'], [-558, -340.4, -2, 'smith'], [-577, -319, 1.2, 'tend'], [-583.6, -331.6, 1.4, 'sweep'], [-565.4, -334, -.8, 'pray']]);
}
