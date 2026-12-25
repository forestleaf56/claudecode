// Oxbow Farm: a farmstead the river has half taken. Hay stands on poles, fences walk into the water.
import { WATER_LEVEL } from '../../heightfield.js';
import { mat } from '../place.js';
export default function (P) {
  const { rnd } = P, W = WATER_LEVEL; P.hub = { x: -552, z: 256 };
  P.house('twin', -563, 243.6, .15, { label: 'Oxbow' }); P.house('byre', -549, 239, -.4); P.house('stilt', -582, 244, 1.3); P.house('smoke', -570.6, 262, 1.9); P.house('hut', -585, 214.6, .6, { y: W - .95, tilt: [.05, -.07], lamp: false, bell: false, dead: true }); P.house('byre', -546, 222, .3, { y: W - .7, tilt: [-.04, .05], dead: true });
  for (const [x, z, s] of [[-541.6, 247, 1], [-538, 254, .9], [-574, 228, 1.05], [-594.6, 240, .95], [-590, 262, 1]]) P.set('haymow', x, z, rnd(0, 6), { s });
  P.run('fence', [[-532, 262], [-531, 246], [-528, 232], [-524, 218]], 2.6); P.run('fence', [[-598, 268], [-601, 252], [-600, 236]], 2.6); P.run('fence', [[-572, 272], [-584, 274], [-596, 270]], 2.6); P.run('fence', [[-560, 228], [-552, 224]], 2.6);
  P.walk({ pts: [[-577.6, 250], [-570, 254], [-560, 255]] }); P.walk({ pts: [[-548, 232], [-546, 226.6]], y: W + .4 }); P.trodden(-532, 262, -556, 254, 2.4); P.worn(-554, 254, 7, 5.5);
  for (const [k, x, z, yaw] of [['cart_hay', -544.6, 260, 2.6], ['logpile', -575, 256.6, .3], ['peat', -558.6, 262.6, 0], ['clothline', -553.6, 266, .2], ['floodpost', -548, 250.6, 2.8], ['bench', -558, 249, .15], ['netframe', -590, 251.6, 1.4]]) P.set(k, x, z, yaw); P.put('cloth', -553.6, 266, .2, 1, 1.88); P.put('net', -590, 251.6, 1.4);
  P.add('punt', mat(-556, W + .08, 215, .7)); P.add('punt', mat(-533, W + .3, 238, 2.2, 1, .05, .12)); P.chime(-530.4, 268, 2.6); P.litter([['wine_barrel_01', -547, 244.6, 0, 1], ['wooden_bucket_02', -545.8, 244, 0, 1.2], ['tree_stump_01', -565.6, 256, 0, .85], ['wooden_axe_03', -565.6, 256, .8, 1, .56], ['wicker_basket_01', -556, 258.6, 0, 1.2], ['wooden_crate_01', -543, 256.4, .4, 1.2]]);
  P.people([[-564, 254.6, -.9, 'chop'], [-551.6, 260, 1, 'stack-peat'], [-558, 249.4, .15, 'sit'], [-546, 246.6, .4, 'tend']]);
}
