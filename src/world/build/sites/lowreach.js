// Lowreach: the lamp-keepers' hamlet. Everything stands on legs, and the great light leans over the pool.
import { WATER_LEVEL } from '../../heightfield.js';
import { mat, local } from '../place.js';
export default function (P) {
  const { Y, rnd, meta } = P, W = WATER_LEVEL, y = W + .5; P.hub = { x: 118, z: 768 };
  const L = P.set('lamphouse', 95.4, 780, 1.45, { y: 1.95, label: "Keeper's light", worn: false, clear: 7 }), top = local(L, meta.lamphouse.lamp); P.lamp(top, 4); P.lamp(local(L, [1.4, 8.6, 1.4]), 2.4); for (const w of meta.lamphouse.wins) P.lamp(local(L, w), .8);
  for (const [x, z, yaw] of [[84.6, 797.6, 2.5], [76.4, 785.6, 1.7], [96.4, 803.4, 2.9], [114.4, 746.8, .3], [132.4, 751, -.35], [135, 777.4, -2.2], [118.6, 787.6, 2.7]]) P.house('perch', x, z, yaw, { nettles: x > 100, path: x > 100, clutter: false, y: x > 100 ? undefined : W - .1 });
  P.walk({ pts: [[105.4, 789.6], [98, 791.4], [91.6, 789.4], [84.6, 786.4], [80, 778]], rail: true, y }); P.walk({ pts: [[98, 791.4], [94, 796.6]], y }); P.walk({ pts: [[84.6, 786.4], [87.4, 791.4]], y });
  P.trodden(158, 763, 118, 767, 2.1); P.trodden(118, 768, 102.6, 780, 1.7); P.trodden(118, 768, 105.6, 789, 1.7); P.worn(118, 768, 7, 6);
  const heads = []; for (const [x, z, yaw] of [[126, 760.4, .4], [109.8, 762.6, -.9], [112, 777, 2.2], [146, 766.4, 3], [104.4, 785, 2], [127, 772.4, -2.4]]) { const m = P.put('streetlamp', x, z, yaw, 1.05); P.collide({ x, z, r: .25 }); P.lantern(local(m, [0, 3.28, .8]), yaw, 1.25); heads.push(local(m, [0, 3.72, .3])); }
  P.strand(heads[0], heads[1], 5); P.strand(heads[1], heads[2], 5); P.strand(heads[2], heads[5], 5); P.strand(heads[5], heads[0], 4); P.strand(heads[2], local(L, [2.2, 7.4, 2]), 5);
  P.set('floodpost', 116.6, 766.4, .4); P.set('eelrack', 107.6, 795.6, .3); P.put('eels', 107.6, 795.6, .3); P.set('netframe', 124.4, 779.6, .7); P.put('net', 124.4, 779.6, .7); P.set('peat', 131, 762.6, 0); P.set('logpile', 122.6, 752.4, .3); P.set('bench', 121.4, 764, -.8); P.set('clothline', 106.8, 756.4, .9); P.put('cloth', 106.8, 756.4, .9, 1, 1.88);
  for (const [x, z, yaw] of [[87.6, 779, .6], [72, 795, 2.1], [101.6, 795.6, 1.2]]) P.add('punt', mat(x, W + .08, z, yaw));
  P.litter([['wine_barrel_01', 113, 770.6, 0, 1], ['wine_barrel_01', 113.8, 771.4, 1, 1], ['wooden_crate_01', 111.6, 771.8, .5, 1.2], ['ceramic_pot', 119.8, 770, 0, 1.6], ['ceramic_pot', 120.4, 770.6, 1, 1.4], ['wicker_basket_02', 109.4, 794, 0, 1.2], ['stone_fire_pit', 122.4, 768.4, 0, 1.3], ['wooden_stool_02', 124, 768, 1, 1.1], ['wooden_stool_02', 121.8, 770, 2, 1.1]]); P.lamp({ x: 122.4, y: Y(122.4, 768.4) + .6, z: 768.4 }, 1.5);
  P.people([[123.6, 769.6, -2, 'cook'], [101, 789.4, 2.4, 'lamp'], [126, 778.4, .7, 'mend-nets'], [121.4, 764.4, -.8, 'sit'], [109, 794, .4, 'gut-eels'], [114.6, 764.6, 1.4, 'talk']]);
}
