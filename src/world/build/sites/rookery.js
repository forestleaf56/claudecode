// The Rookery: camp of the Unlisted. Woven pods hang between leaning poles and brush bowers crouch under the trees.
import { local } from '../place.js';
export default function (P) {
  const { Y, rnd, meta } = P, H = { x: -466.4, z: -15 }; P.hub = H; const heads = [];
  for (const [x, z, yaw] of [[-456, -26.6, -.9], [-484, -24, 1.2], [-460.6, 4.8, 2.9], [-487.4, 3, 1.9], [-448, -6, -1.4]]) { const m = P.set('nest', x, z, yaw, { clear: 3.4 }); P.lantern(local(m, meta.nest.hooks[0]), yaw, 1.2); heads.push(local(m, [0, 9.1, 0])); P.trodden(x + Math.sin(yaw) * 4, z + Math.cos(yaw) * 4, H.x, H.z, 1.1); }
  for (const [x, z, yaw, s] of [[-476.4, -36, .4, 1], [-463, -39, -.2, 1.1], [-493, -10.4, 1.5, .95], [-474.4, 12.6, 2.9, 1.05], [-449.6, 12, -2.3, 1]]) { P.set('bower', x, z, yaw, { s, clear: 3.2 }); P.trodden(x + Math.sin(yaw) * 3, z + Math.cos(yaw) * 3, H.x, H.z, 1.1); }
  P.set('tallywall', -474.8, -27.4, .35, { label: 'The Uncounted' }); P.set('tallywall', -480.6, -14.4, 1.35, { s: .85 }); P.set('crowpole', -444.6, -20, .4); P.set('crowpole', -492.6, 14, 2);
  for (let i = 0; i < heads.length; i++) P.strand(heads[i], heads[(i + 2) % heads.length], 5);
  P.worn(H.x, H.z, 7, 6); P.trodden(-478, 20, H.x, H.z, 1.7); P.trodden(H.x, H.z, -471, -46, 1.7); P.litter([['stone_fire_pit', H.x, H.z, 0, 1.7], ['tree_stump_01', -464, -13.4, 0, .7], ['tree_stump_01', -468.8, -16.8, 1, .75], ['brass_pot_02', -465.4, -16.6, 0, 1.3], ['wicker_basket_01', -470, -11.8, 0, 1.2], ['wicker_basket_02', -481.4, -15.6, 1, 1.2], ['wooden_bucket_01', -462.6, -17.8, 0, 1.1], ['wooden_crate_01', -458.8, -11, .4, 1.2], ['wooden_crate_01', -458, -10, 1, 1.1], ['wine_barrel_01', -478.6, -5.4, 0, 1]]); P.lamp({ x: H.x, y: Y(H.x, H.z) + .7, z: H.z }, 2.2); P.smoke.push([H.x, Y(H.x, H.z) + .5, H.z]);
  for (const [k, x, z, yaw] of [['logpile', -457.4, -16, 1.2], ['clothline', -470.8, 3.6, .5], ['bench', -468.4, -11.6, 2.8], ['netframe', -480, 7, .9], ['peat', -486.4, -34, 0]]) P.set(k, x, z, yaw); P.put('cloth', -470.8, 3.6, .5, 1, 1.88); P.put('net', -480, 7, .9);
  P.run('fence', [[-498, -20], [-496.4, -30], [-489, -40], [-478, -46]], 2.6); P.run('fence', [[-440, -28], [-439, -14], [-440, 2], [-445, 16]], 2.6); P.chime(-481.6, 21.6, .3); P.chime(-476.8, -47, 3, .9);
  P.people([[-464.6, -17.6, -.8, 'cook'], [-468.4, -12, 2.8, 'sit'], [-458.8, -17.4, 1.2, 'chop'], [-479, 5.8, .9, 'mend-nets'], [-476.6, -24.6, 2.9, 'pray'], [-461.6, -8.6, -2.4, 'talk']]);
}
