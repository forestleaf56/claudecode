// The Eelweirs: hurdle fences drawn across the pond in long vees, fished from platforms.
import { WATER_LEVEL } from '../../heightfield.js';
import { mat, local } from '../place.js';
export default function (P) {
  const { Y, rnd } = P, W = WATER_LEVEL, y = W + .35; P.hub = { x: 398, z: 602 };
  P.house('perch', 385.6, 611, 1.2, { y: W - .1, nettles: false }); P.house('perch', 413.6, 613.6, -.6, { y: W - .1, nettles: false }); P.house('boat', 394, 590, .3, { nettles: false }); P.house('smoke', 411, 592, -.7, { nettles: false });
  const weir = pts => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], d = Math.hypot(bx - ax, bz - az), n = Math.round(d / 5), yaw = Math.atan2(az - bz, bx - ax); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; P.add('weir', mat(x, W, z, yaw, [d / n / 5, rnd(.85, 1.1), 1])); P.collide({ x, z, hx: d / n / 2, hz: .15, yaw }); } } };
  weir([[372, 634], [388, 648], [399, 662], [399, 672]]); weir([[430, 634], [417, 648], [405, 662], [405, 672]]); weir([[380, 662], [386, 672], [387, 682]]); weir([[404, 690], [394, 682], [391, 688]]); weir([[424, 664], [418, 674], [417, 684]]);
  P.walk({ pts: [[401, 606.6], [402, 620], [402, 634], [402, 658]], rail: true, y }); P.walk({ pts: [[402, 634], [391, 643]], y }); P.walk({ pts: [[402, 634], [414, 643]], y });
  for (const [x, z, yaw] of [[398.6, 607.4, .3], [404.6, 607.6, 1.2], [406, 606.4, 2]]) P.put('eeltrap', x, z, yaw); for (const [x, z, yaw] of [[403.4, 660, 1.57], [388, 645, .8], [416.4, 645, 2.4]]) P.add('eeltrap', mat(x, W + .02, z, yaw));
  for (const [x, z, yaw] of [[391, 602.6, .4], [406, 599.6, -.5], [399.6, 594, .1], [418, 603, 1.2]]) { P.set('eelrack', x, z, yaw); P.put('eels', x, z, yaw); } P.set('netframe', 387, 600, 1.1); P.put('net', 387, 600, 1.1); P.set('winch', 403.8, 604.4, 1.4); P.set('floodpost', 397.6, 605.6, 0); P.set('peat', 404, 588, 0); P.set('logpile', 416, 597, -.7);
  for (const [x, z, yaw] of [[407, 621, 1.3], [394, 634, 2], [420, 655, .4]]) P.add('punt', mat(x, W + .08, z, yaw)); const m = P.put('streetlamp', 400, 604.6, .2, .95); P.lantern(local(m, [0, 3.28, .8]), 0, 1.2); P.worn(398, 600, 7, 6); P.trodden(372, 595, 396, 601, 2);
  P.litter([['wicker_basket_01', 393, 604.4, 0, 1.2], ['wicker_basket_02', 394, 603.6, 1, 1.2], ['wine_barrel_01', 408.6, 601, 0, 1], ['wine_barrel_01', 409.4, 601.8, 1, 1], ['wooden_bucket_02', 407.6, 602, 0, 1.2], ['wooden_crate_01', 389.6, 604.6, .5, 1.2], ['stone_fire_pit', 401.4, 598.4, 0, 1.2]]); P.lamp({ x: 401.4, y: Y(401.4, 598.4) + .6, z: 598.4 }, 1.4);
  P.people([[392.4, 604.4, 2.8, 'gut-eels'], [407, 601.4, -.6, 'gut-eels'], [388.4, 601.4, 1.1, 'mend-nets'], [400.4, 600, 2.4, 'cook'], [402.4, 645, 2.9, 'ferry']]);
}
