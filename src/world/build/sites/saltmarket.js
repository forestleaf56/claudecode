// Saltmarket: a traders' camp behind a ring of brine-fed thorn-works, built round the great balance.
import { mat, local } from '../place.js';
export default function (P) {
  const { Y, rnd, meta } = P, C = { x: 732, z: 210 }, R = 37.5, G = { x: 699.4, z: 192.3 }, d = [.865, .502], n = [.502, -.865], face = (x, z, tx = 731, tz = 211) => Math.atan2(tx - x, tz - z);
  P.hub = { x: 731, z: 211 };
  // Thorn wall, gate and watch towers
  const a0 = Math.atan2(G.z - C.z, G.x - C.x), N = 12, ring = Array.from({ length: N + 1 }, (_, i) => { const a = a0 + .175 + (6.2832 - .35) * i / N; return [C.x + Math.cos(a) * R, C.z + Math.sin(a) * R]; });
  P.run((i, k) => ['thornwall', 'thornwall_b', 'thornwall', 'thornwall_c', 'thornwall_b'][(i * 3 + k) % 5], ring, 5, 1.4, { over: 1.03, hs: [.95, 1.07], wob: .012 }); for (const [x, z] of ring) P.clear(x, z, 3); for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) P.clear(ring[i][0] + (ring[i + 1][0] - ring[i][0]) * k / 6, ring[i][1] + (ring[i + 1][1] - ring[i][1]) * k / 6, 2.6);
  const tower = (x, z, yaw) => { const m = P.put('thorntower', x, z, yaw, 1, -.1); P.collide({ x, z, hx: 2, hz: 2, yaw }); P.clear(x, z, 3.4); return local(m, meta.thorntower.top); }, gy = Math.atan2(d[0], d[1]);
  const t1 = tower(G.x + n[0] * 5.1, G.z + n[1] * 5.1, gy), t2 = tower(G.x - n[0] * 5.1, G.z - n[1] * 5.1, gy), t3 = tower(ring[4][0], ring[4][1], .4), t4 = tower(ring[8][0], ring[8][1], 1.9);
  const g = mat(G.x, Y(G.x, G.z), G.z, gy); P.add('saltgate', g); for (const h of meta.saltgate.hooks) { const q = local(g, h); P.add('bell_s', mat(q.x, q.y, q.z, gy, 1.6)); P.lantern(local(g, [h[0] * 2.05, 3.6, .9]), gy); } P.clear(G.x, G.z, 6);
  // The balance on its salt plinth
  const scale = P.put('scales', 731, 211, .62); P.collide({ x: 731, z: 211, r: 3.1 }); P.worn(731, 211, 9, 9); P.worn(724, 206.5, 6, 8, gy); P.trodden(702, 194, 726, 208, 2.6);
  // Moot under sail, with the clerk's board before it
  const hall = mat(738, Y(738, 186), 186, .06); P.house('sailhall', 738, 186, .06, { grass: false, bell: false, lamp: false, clutter: false, nettles: false, label: 'The Sail Moot' }); for (const h of meta.sailhall.hooks) P.lantern(local(hall, h), .3, 1.3); P.trodden(738, 193, 733, 207, 2.2);
  P.put('noticeboard', 731.6, 194.6, .55); P.collide({ x: 731.6, z: 194.6, hx: 1.3, hz: .3, yaw: .55 }); P.worn(733, 197, 4, 3.4);
  const box = (k, x, z, yaw, s = 1) => P.set(k, x, z, yaw, { s });
  for (const [k, x, z, yaw] of [['stall_c', 721.4, 198.6, -.5], ['stall_a', 711.4, 191.4, -.5], ['stall_a', 708.4, 204.6, 2.62], ['stall_c', 717.2, 209.2, 2.62], ['stall_b', 711.2, 216.4, 1.3], ['stall_a', 745.6, 201.6, -2.3], ['stall_c', 741.8, 224.4, 3.5], ['stall_b', 729.6, 224.6, 3.0]]) { const m = box(k, x, z, yaw); P.lantern(local(m, [1.4, 1.02, .8]), yaw); for (const h of meta[k].hooks ?? []) { const q = local(m, h); P.add('bell_s', mat(q.x, q.y, q.z, yaw, rnd(.8, 1.35))); } }
  // Stores, pans and heaps
  for (const [x, z] of [[755.5, 229.5], [746.6, 236.6], [761.4, 219.4], [703.2, 215.4]]) P.house('salthouse', x, z, face(x, z), { grass: false, nettles: false, label: 'Salt store', bell: x < 750 });
  for (const [k, x, z, yaw] of [['saltpan', 717.6, 229.4, .3], ['saltpan', 723.6, 236.2, .5], ['saltpan', 711.4, 233.4, .1], ['saltstack', 743.4, 216.2, .5], ['saltstack', 740.6, 231.6, 1.1], ['saltstack', 726.4, 221.6, 0], ['saltstack', 750.6, 223.6, 2], ['wagon', 747.6, 211.4, -.35], ['wagon', 752.2, 217, 2.5], ['wagon', 706.6, 184.2, 1.9], ['tent', 757.8, 200.6, 1.9], ['tent', 754.2, 190, 2.4], ['tent', 763.6, 208.8, 1.7], ['tent', 718.4, 183.4, -1.1], ['tent', 725.6, 178.2, -1.6]]) box(k, x, z, yaw);
  for (const [x, z, s] of [[729.8, 232.4, 1.1], [716.6, 239, 1.25], [724.2, 242.4, .9], [736.4, 239.8, 1.15], [706, 227.4, 1]]) { P.put('saltheap', x, z, rnd(0, 6), s); P.collide({ x, z, r: 2 * s }); P.clear(x, z, 3 * s); P.worn(x, z, 3.6 * s); }
  // Pennant lines
  const line = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, h = Math.hypot(dx, dz); P.add('bunting', mat(a.x, a.y, a.z, Math.atan2(-dz, dx), [Math.hypot(h, dy) / 6, 1.5, 1.2], 0, Math.atan2(dy, h))); }, top = local(scale, [0, 9.8, 0]), up = (x, z, h) => ({ x, y: Y(x, z) + h, z });
  line(top, { ...t1, y: t1.y - .3 }); line(top, { ...t2, y: t2.y - .3 }); line(top, local(hall, [-2.4, 7.2, 0])); line(top, up(746.6, 236.6, 5.3)); line(top, up(761.4, 219.4, 5.3)); line(top, up(703.2, 215.4, 5.3));
  P.people([[739, 212, -2.4, 'sit'], [712.4, 193.8, -.4, 'talk'], [709.8, 202.4, -.6, 'greet'], [719.4, 231.2, -2.6, 'cook'], [730.6, 230, 2.7, 'stack-peat'], [741.4, 222, .3, 'talk'], [753.4, 226.6, .9, 'carry'], [703.6, 189.2, -2.1, 'greet'], [736, 190, .2, 'sit'], [756, 202.6, -1.2, 'mend-nets']]);
  P.litter([['wooden_table_02', 738.1, 211, .9, 1.1], ['wooden_stool_02', 737.2, 210.2, .4, 1.1], ['wooden_crate_01', 724.6, 197.4, .3, 1.2], ['wooden_crate_01', 725.5, 196.8, 1.1, 1.1], ['wine_barrel_01', 719, 196.4, 0, 1], ['wine_barrel_01', 714.4, 189.4, 1, 1], ['wicker_basket_01', 713.6, 194.2, 0, 1.2], ['wicker_basket_02', 709.8, 189.8, 2, 1.2], ['ceramic_pot', 706.6, 207.2, 0, 1.6], ['ceramic_pot', 706.1, 206.5, 1, 1.3], ['wine_barrel_01', 719.6, 211.6, 0, 1], ['wicker_basket_01', 714.6, 211, 1, 1.2], ['stone_fire_pit', 712.6, 221.4, 0, 1.3], ['tree_stump_01', 716.6, 215.4, 0, .7], ['wooden_bucket_01', 716, 218.8, 0, 1.1], ['brass_pot_02', 743.6, 199.2, 0, 1.3], ['wooden_crate_01', 748.4, 204, .6, 1.2], ['wine_barrel_01', 749.4, 203, 0, 1], ['wooden_bucket_02', 720.2, 227.6, 0, 1.1], ['rusted_spade_01', 726.8, 233, 1, 1.2], ['stone_fire_pit', 750.4, 197.2, 0, 1.3], ['wooden_stool_02', 748.8, 196, 0, 1.1], ['wicker_basket_02', 744.6, 226.4, 0, 1.2], ['wooden_crate_01', 733.6, 226.8, .8, 1.2]]);
  P.lamp({ x: 712.6, y: Y(712.6, 221.4) + .7, z: 221.4 }, 1.6); P.lamp({ x: 750.4, y: Y(750.4, 197.2) + .7, z: 197.2 }, 1.6);
  P.boulders([[693.6, 199.4, .9], [705.6, 180.6, .8]]);
}
