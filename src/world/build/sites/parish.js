// Nether Sallow: the drowned parish. House fronts stand to their sills in black water along a raised lane that ends at the nave.
import { WATER_LEVEL } from '../../heightfield.js';
import { mat, local } from '../place.js';
export default function (P) {
  const { Y, rnd } = P, W = WATER_LEVEL, lane = [[-484, 510], [-460, 570], [-450, 585]], d = [.371, .928], n = [.928, -.371]; P.hub = { x: -460, z: 570 };
  const drown = (k, x, z, yaw, sink = 1.05, t = [0, 0]) => P.set(k, x, z, yaw, { y: W - sink, pitch: t[0], roll: t[1], doors: false, worn: false, clear: 7 });
  // Two rows of houses facing the lane, each settled its own way
  const row = [['sallow_a', -50, 1, 11, .02, .015], ['sallow_c', -47, -1, 11.5, -.02, .03], ['sallow_b', -37, 1, 10.5, .03, -.04], ['sallow_a', -33, -1, 12, -.015, -.02], ['sallow_c', -24, 1, 11.5, .02, .02], ['sallow_b', -20, -1, 11, -.05, .02], ['sallow_a', -8, 1, 15, .01, -.03], ['sallow_c', -7, -1, 14, -.03, -.03]];
  for (const [k, s, side, off, a, b] of row) { const x = -460 + d[0] * s + n[0] * off * side, z = 570 + d[1] * s + n[1] * off * side; drown(k, x, z, Math.atan2(-n[0] * side, -n[1] * side) + rnd(-.09, .09), rnd(.85, 1.35), [a, b]); }
  for (const [k, x, z, yaw, s] of [['sallow_b', -425, 556, 2.2, 1.6], ['sallow_c', -500, 588, .6, 1.4], ['sallow_a', -418, 610, -1.2, 1.7], ['sallow_b', -486, 612, 1.5, 1.5], ['sallow_c', -510, 556, 1.9, 1.8], ['sallow_a', -424, 526, 2.6, 1.9]]) drown(k, x, z, yaw, s, [rnd(-.05, .05), rnd(-.05, .05)]);
  drown('nave', -441, 607, 2.04, 1.1, [.012, -.02]); P.set('undercroft', -423, 585.6, -1.56, { label: 'The Undercroft', clear: 6 });
  P.walk({ pts: [[-450, 588.6], [-446.4, 597], [-443.6, 602.4]], y: W + .1 }); P.walk({ pts: [[-466.6, 553.6], [-457.6, 549.6]], y: W + .12 }); P.walk({ pts: [[-474.6, 533], [-483.6, 536.6]], y: W + .12 });
  P.trodden(...lane[0], ...lane[1], 2.1); P.trodden(...lane[1], ...lane[2], 2.1); P.trodden(-450, 585.4, -427, 585.6, 2); P.lamp({ x: -425.6, y: W + 1.9, z: 585.6 }, 1.6);
  for (let i = 0; i <= 24; i++) P.clear(-484 + i, 510 + i * 2.5, 4.2); for (let i = 0; i < 9; i++) { P.clear(-460 + i * 4.2, 585.6, 4); P.clear(-457 + i * 1.8, 574 + i * 3.2, 4.4); }
  // Street lamps still tended by nobody anyone will name
  for (let i = 0; i < 6; i++) { const s = -56 + i * 13, sg = i % 2 ? 1 : -1, x = -460 + d[0] * s + n[0] * 3.3 * sg, z = 570 + d[1] * s + n[1] * 3.3 * sg, yaw = Math.atan2(-n[0] * sg, -n[1] * sg), m = P.put('streetlamp', x, z, yaw, 1, 0, rnd(-.07, .07), rnd(-.07, .07)); P.collide({ x, z, r: .25 }); if (i !== 2) P.lantern(local(m, [0, 3.28, .8]), yaw, 1.2); }
  for (const [x, z, yaw, s, a, b] of [[-436, 580.6, .4, 1, 0, 0], [-470.6, 585, 1.1, 1, .1, .2], [-446, 553, 2, 1, 0, .04]]) P.add('punt', mat(x, W + .08, z, yaw, s, a, b));
  P.set('floodpost', -455.6, 577.6, 2.4); P.chime(-492.4, 498.4, .5, 1, -.1, -.1); for (const [x, z, a] of [[-489.6, 507.4, .06], [-482.4, 504.4, -.08]]) { P.put('floodpost', x, z, .4, 1.15, -.3, 0, a); P.collide({ x, z, r: .4 }); }
  for (const [x, z] of [[-436, 598], [-452, 601], [-466, 592], [-431, 612], [-474, 560], [-446, 544]]) P.add('rubble', mat(x, Math.max(Y(x, z), W - .7), z, rnd(0, 6), rnd(.6, 1)));
  P.bellpost(-464.4, 571.4, 1.2); P.litter([['wine_barrel_01', -463.6, 566, 1, 1], ['wooden_crate_01', -456.4, 566.4, .5, 1.2], ['wicker_basket_01', -455.6, 573.6, 0, 1.2]]); P.boulders([[-479.4, 516, .9], [-430, 584.6, .8], [-468.4, 577.6, .7]]);
}
