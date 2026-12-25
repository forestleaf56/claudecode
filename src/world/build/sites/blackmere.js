// Blackmere: an old jetty, offerings left in pairs, and the bones of something that came ashore to die.
import { mat, local } from '../place.js';
export default function (P) {
  const { Y, rnd } = P, C = { x: -742, z: -142 }, T = { x: -806, z: -188 }, lv = P.ground.layout.lakes?.find(l => l.id === 'blackmere')?.level ?? 38.6; P.hub = C;
  const dl = Math.hypot(T.x - C.x, T.z - C.z), u = [(T.x - C.x) / dl, (T.z - C.z) / dl]; let s = 0; while (s < 50 && Y(C.x + u[0] * s, C.z + u[1] * s) > lv + .25) s += .5; const q = t => [C.x + u[0] * t, C.z + u[1] * t];
  P.walk({ pts: [q(s - 3), q(s + 9)], y: lv + .1 }); P.walk({ pts: [q(s + 12), q(s + 18)], y: lv - .12, kinds: ['walk_c'] });
  const b = [-731, -156]; P.set('bigrib', b[0], b[1], .7, { s: 1.5, lift: -.35, clear: 7 }); P.set('bigrib', -726.4, -150.6, .95, { s: 1.05, lift: -.45, clear: 5 });
  for (const [x, z] of [[-749, -139], [-746.4, -134.6], [-738, -133], [-752, -146], [-733.4, -141]]) { const m = P.set('cairn', x, z, rnd(0, 6), { s: rnd(.8, 1.1) }); P.hang(m, [.74, 2.74, 0], rnd() > .5 ? 'windbell' : 'bell_s', 1.5); }
  const j = q(s - 1.5), n = [-u[1], u[0]]; for (const sg of [-1, 1]) { const x = j[0] + n[0] * 2.4 * sg, z = j[1] + n[1] * 2.4 * sg, m = P.put('streetlamp', x, z, Math.atan2(-n[0] * sg, -n[1] * sg), .95, 0, 0, .06 * sg); P.collide({ x, z, r: .25 }); if (sg > 0) P.lantern(local(m, [0, 3.28, .8]), 0, 1.2); }
  P.add('punt', mat(...[q(s + 5)[0] + n[0] * 2.6, lv + .08, q(s + 5)[1] + n[1] * 2.6], Math.atan2(-u[1], u[0]) + .2)); P.set('tent', -713, -124.4, -2.2); P.set('floodpost', -741, -147, 2.4); P.house('hut', -722, -133.6, -2.2, { bell: false, lamp: false, clutter: false, dead: true, tilt: [.05, .06] });
  P.worn(C.x, C.z, 8, 7); P.trodden(-706, -140, C.x, C.z, 1.7); P.litter([['wooden_table_02', -709, -126.6, -1.6, 1.2], ['wooden_stool_02', -711.4, -127.4, 0, 1.1], ['stone_fire_pit', -714.6, -129, 0, 1.2], ['wooden_crate_01', -711, -121.6, .5, 1.2], ['wicker_basket_02', -735, -146.6, 0, 1.2]]); P.lamp({ x: -714.6, y: Y(-714.6, -129) + .6, z: -129 }, 1.4); P.boulders([[-754, -133, 1.5], [-724, -160, 1.3], [-748, -126, 1.2], [-716, -148, 1]], 5);
}
