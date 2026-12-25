// The Windstair: a broken pass-house, and three bell arches going into the hill.
import { local } from '../place.js';
export default function (P) {
  const { Y, rnd } = P, C = { x: 120, z: -720 }, G = { x: 137.4, z: -716 }; P.hub = C;
  P.set('windgate', G.x, G.z, -1.57, { label: 'The Windstair', clear: 9, lift: -.1 }); P.worn(128, -717, 7, 6); P.trodden(150, -744, 126, -722, 1.9); P.trodden(C.x, C.z, 104, -706, 1.8);
  for (const line of [[[100, -734], [106, -741], [116, -743]], [[99, -712], [101, -701], [110, -697]], [[122, -697.6], [131, -698.6]]]) P.run((i, k) => (i + k) % 3 ? 'holdwall_r' : 'holdwall_s', line, 5, .5, { hs: [.9, 1.3], wob: .02, slope: .7 });
  P.set('hold_loft_r', 106, -729, .8, { doors: false }); P.set('hold_forge_r', 111.6, -704, 2.9, { doors: false }); for (const [x, z] of [[131.6, -741], [137, -735.6]]) P.set('cairn', x, z, rnd(0, 6), { s: 1.3 });
  const H = [4.7, 4., 3.4, 5.5], tops = []; for (const [x, z, k, s] of [[125, -706, 0, .7], [116.6, -711.4, 2, .8], [107.6, -720.4, 3, .62], [113, -729.6, 1, .75], [126.6, -731.4, 0, .66]]) { P.put('stand' + k, x, z, Math.atan2(C.x - x, C.z - z), s, -.2, rnd(-.07, .07), rnd(-.07, .07)); P.collide({ x, z, r: .9 * s }); P.clear(x, z, 2); tops.push({ x, y: Y(x, z) + H[k] * s * .78, z }); }
  for (let i = 1; i < tops.length; i++) P.strand(tops[i - 1], tops[i], 4); P.chime(108, -714, 1.2, 1.1, 0, .1); P.chime(131.6, -707.4, 3.4, 1, 0, -.1); P.chime(131, -726, 5, 1.1); for (const [x, z] of [[104, -721], [121, -741], [97, -724]]) { const m = P.set('cairn', x, z, rnd(0, 6)); P.hang(m, [.74, 2.74, 0], 'windbell', 1.6); }
  P.put('altar', 119.6, -720.6, .5, .85, -.1); P.collide({ x: 119.6, z: -720.6, hx: 1.2, hz: .6, yaw: .5 }); P.lamp({ x: 119.6, y: Y(119.6, -720.6) + 1.3, z: -720.6 }, 1.2); P.boulders([[131, -699, 1.4], [99, -741, 1.5], [138, -728, 1.5], [96, -706, 1.3], [128, -742, 1.1]], 5); P.litter([['stone_fire_pit', 114, -714.6, 0, 1.2]]);
}
