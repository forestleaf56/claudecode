// The Glass Quarry: a cut face of black columns, a walking-wheel crane and the mouth of the delve.
import { local } from '../place.js';
export default function (P) {
  const { Y, rnd } = P, C = { x: 660, z: -282 }; P.hub = C;
  P.set('adit', 660, -306.4, 0, { label: 'Glass delve', clear: 8 }); P.lantern({ x: 658.6, y: Y(658.6, -304) + 2.5, z: -304.4 }, 0, 1.3); P.lantern({ x: 661.4, y: Y(661.4, -304) + 2.5, z: -304.4 }, 0, 1.3);
  for (let i = 0; i < 17; i++) { const a = -2.75 + i * .16, x = 660 + Math.cos(a) * 37 * 1.02, z = -276 + Math.sin(a) * 34; if (Math.abs(x - 660) < 9) continue; P.set('columns', x, z, Math.atan2(660 - x, -276 - z) + rnd(-.3, .3), { s: rnd(1.05, 1.75), lift: -.4, worn: false, clear: 4 }); }
  for (const [x, z, s, yaw] of [[641, -291, .8, 1], [679.6, -266, .7, 2], [636.6, -270, .9, .4], [686, -284, 1, 3]]) P.set('columns', x, z, yaw, { s, lift: -.5, worn: false });
  P.set('crane', 672, -291, 2.7, { clear: 4 }); for (const [x, z, yaw] of [[666, -283.6, .3], [668.6, -278, 1.9], [650.6, -289, -.4], [646, -276.4, 1.2]]) P.set('glasstack', x, z, yaw);
  P.set('wagon', 655.4, -258.6, 1.7); P.house('lean', 643.6, -258.6, 1.2, { nettles: false, label: "Glass-cutter's shop" }); P.set('stall_b', 652.4, -270.4, .2); P.set('tent', 681, -272.6, -1.9); P.set('tent', 677, -261, -2.4); P.set('logpile', 683, -280, 1.2);
  P.trodden(657, -240, C.x, C.z, 2.6); P.trodden(C.x, C.z, 660, -301, 2.6); P.worn(C.x, C.z, 11, 9); P.worn(655, -268, 6, 5); P.litter([['stone_fire_pit', 674.4, -270, 0, 1.4], ['tree_stump_01', 672.6, -269, 0, .7], ['wooden_crate_01', 664, -292.6, .3, 1.2], ['wooden_crate_01', 663, -293.6, 1, 1.2], ['wine_barrel_01', 654.8, -300, 0, 1], ['wooden_bucket_01', 653.8, -299, 0, 1.2], ['wooden_table_02', 650, -273.4, .4, 1.2], ['rusted_spade_01', 656, -301, 1, 1.2]]); P.lamp({ x: 674.4, y: Y(674.4, -270) + .6, z: -270 }, 1.7);
  P.chime(653.4, -243, .3); P.people([[665.4, -281, .4, 'stack-peat'], [673, -286, 2.6, 'carry'], [674.6, -268.2, 3, 'sit'], [656.6, -298.6, .4, 'greet']]);
}
