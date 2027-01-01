// The Sunken Belfry: a leaning, half-drowned bell tower, its broken causeway, and the ringers' yard on the bank:
// a long hall half fallen into the water, the hut that is still lived in, and the cold furnace where the bells were cast.
import { WATER_LEVEL } from '../../heightfield.js';
import { mat, local } from '../place.js';
export default function (P) {
  const { Y, rnd, meta } = P, L = { belfry: { x: -300, z: 400 } };
  { const { x, z } = L.belfry, bed = Math.min(Y(x, z), WATER_LEVEL - .6), m = mat(x, bed - .3, z, 1.02, 1.22, .075, -.085); P.add('tower', m); const b = local(m, meta.tower.bell); P.add('bell_t', mat(b.x, b.y, b.z, 1.02, 1.2)); P.collide({ x, z, r: 5.6 });
    const cx = -246.6, cz = 424.8, dl = Math.hypot(x - cx, z - cz), ux = (x - cx) / dl, uz = (z - cz) / dl, yaw = Math.atan2(-uz, ux); let s = 0;
    // The causeway starts on the bank, sinks to the water line and breaks before the tower door.
    const deck = q => Math.max(WATER_LEVEL, Y(cx + ux * q, cz + uz * q) - .8); for (const ch of 'aaaB.baBr') {
      if (s > dl - 5) break; const px = cx + ux * (s + 3.5), pz = cz + uz * (s + 3.5), y0 = deck(s), y1 = deck(s + 7), roll = Math.atan2(y1 - y0, 7), j = rnd(-.2, .2);
      if (ch === 'a' || ch === 'b' || ch === 'B') { const f = ch === 'b'; P.add(ch === 'a' ? 'cause_a' : 'cause_b', mat(px - uz * j, (y0 + y1) / 2 + rnd(-.1, .05), pz + ux * j, yaw + (f ? Math.PI : 0) + rnd(-.03, .03), 1, rnd(-.03, .03), (f ? -1 : 1) * roll + rnd(-.02, .02))); P.deck({ x: px, z: pz, hx: 3.4, hz: 1.7, yaw, y0: y0 + 1.06, y1: y1 + 1.06 }); } else P.add('rubble', mat(px, Math.max(Y(px, pz), WATER_LEVEL - .75), pz, rnd(0, 6), .85)); s += ch === '.' ? 3.2 : ch === 'r' ? 4 : 7; }
    for (const [a, r, k] of [[.4, 7, 1.1], [1.6, 8.5, 1.3], [2.8, 7.2, 1], [4.2, 8, 1.2], [5.2, 10.5, .9], [1.1, 12, .8]]) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; P.add('rubble', mat(px, Math.max(Y(px, pz), WATER_LEVEL - 1.05), pz, a * 3, k)); }
    const hung = (px, pz, yw, k, t) => { const q = mat(px, Y(px, pz) - .1, pz, yw, k, t, t); P.add('chime', q); meta.chime.hooks.forEach((h, i) => { const w = local(q, h); P.add('windbell', mat(w.x, w.y, w.z, i, 1.5 - i * .3)); }); P.collide({ x: px, z: pz, r: .3 }); };
    hung(-250.3, 439.8, .55, .82, .04); hung(-270, 398, 2.2, 1.1, -.2); hung(-283, 437, .4, 1.1, .16);
    const p0 = [cx - ux * 1.2, cz - uz * 1.2]; for (const [sg, k, sc, t] of [[1, 'stand2', .62, .07], [-1, 'stand0', .5, -.1]]) { const px = p0[0] - uz * 2.7 * sg, pz = p0[1] + ux * 2.7 * sg; P.add(k, mat(px, Y(px, pz) - .35, pz, Math.atan2(-ux, -uz), sc, t, t)); P.collide({ x: px, z: pz, r: .7 }); }
    P.add('punt', mat(-263, WATER_LEVEL + .04, 424, 1.9, 1, .16, .05)); P.add('walk_a', mat(-264.5, 1., 431, .3)); P.dirt.push({ x: cx - ux * 2, z: cz - uz * 2, rx: 4, rz: 5, yaw: 0, k: 1 }); P.trodden(-239, 441.5, cx - ux * 2, cz - uz * 2); P.trodden(-247, 432, -264, 432);
    for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), r = rnd(36, 42), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (Math.hypot(px + 246, pz - 428) > 8) P.prop(i % 2 ? 'rock_moss_set_01' : 'rock_moss_set_02', px, pz, a, rnd(.4, 1.1), -.15, i, 3); }
    P.house('stilt', -271, 440, .9);
    // The ringers' hall runs out from the bank towards the tower; a covered way and a lean-to tie it to the hut.
    P.house('ringhall', -278.6, 427.4, 1.62, { y: WATER_LEVEL - .3, tilt: [.012, -.02] }); P.set('passage', -275.8, 437.6, .5, { y: .75, worn: false }); P.set('annex', -267.3, 435.5, 2.47);
    P.worn(-261.5, 433.4, 8.5, 5, .35, .95); P.trodden(-243.5, 438.4, -256, 434.4, 1.05); P.worn(-252.4, 408.4, 6, 5, .3, .95); P.trodden(-247.4, 421, -251, 411);
    P.walk({ pts: [[-265.4, 430.4], [-272.9, 429.4]] }); P.walk({ pts: [[-272.9, 430.6], [-272.8, 419]] });
    for (const [px, pz, yw, k, t] of [[-270.3, 424.6, 1.45, 1, .03], [-269.8, 419.6, 1.9, .95, -.04]]) P.add('punt', mat(px, WATER_LEVEL + .04, pz, yw, k, t, .02)); P.put('punt', -259.6, 428.4, .5, 1, .5, 0, 2.7); P.collide({ x: -259.6, z: 428.4, hx: 1.9, hz: .6, yaw: .5 });
    for (const [k, px, pz, yw] of [['logpile', -262.2, 439.2, .9], ['netframe', -258.6, 438.9, .75], ['netframe', -266.6, 428.6, 2.5], ['eelrack', -256.2, 436.7, .8], ['logpile', -249.2, 404.6, 1.5], ['peat', -255.6, 404.8, .4]]) P.set(k, px, pz, yw, { worn: false });
    // Bell-founding gear: furnace, lifting beam, and a cracked casting nobody carried down to the water.
    { const kx = -252.6, kz = 409.2; P.put('kiln', kx, kz, .7, .92, -.1); P.collide({ x: kx, z: kz, r: 2.4 }); P.foot(kx, kz, 2.2, 2.2, 0); P.set('crane', -257.4, 411.2, 1.1, { s: .9, worn: false }); P.put('bell_f', -255.6, 414.4, .6, .82, -.05, .03, -.02); P.collide({ x: -255.6, z: 414.4, r: .8 }); }
    P.put('bell_f', -253.6, 437.3, .3, .8, -.05, -.02, .03); P.collide({ x: -253.6, z: 437.3, r: .7 }); P.set('cart', -262.2, 430.6, 2.6, { worn: false }); P.set('logpile', -256.6, 434.9, 2.2, { worn: false });
    P.litter([['wooden_crate_01', -254.9, 435.9, .3, 1.2], ['wicker_basket_01', -252.9, 435.7, 1, 1.2], ['rusted_spade_01', -252.2, 436.9, 1, 1.2], ['wine_barrel_01', -262.8, 435.3, .3, 1], ['wine_barrel_01', -262, 434.6, 1.4, .95], ['wooden_crate_01', -263.6, 431.9, .5, 1.2], ['wicker_basket_02', -263.6, 432.9, .4, 1.2], ['wooden_bucket_02', -260.8, 436.4, 0, 1.2], ['wooden_crate_01', -254.8, 406.4, .9, 1.2], ['wooden_bucket_01', -250.3, 412.2, 0, 1.2], ['tree_stump_01', -261.4, 438, 0, .85]]);
  }
  if (!P.ctx.lite) { // The founders' way down to the water: boards laid over the soft places, a lamp to come home by, and the yard they worked in.
    const board = (px, pz, dx, dz, l = .8, w = .74) => { const yw = Math.atan2(-dz, dx), h = Math.hypot(dx, dz), a = Y(px - dx / h * 1.2, pz - dz / h * 1.2), b = Y(px + dx / h * 1.2, pz + dz / h * 1.2); P.add('walk_a', mat(px, (a + b) / 2 - .37, pz, yw + rnd(-.07, .07), [l, 1, w], rnd(-.02, .02), Math.atan2(b - a, 2.4))); P.clear(px, pz, .9); };
    for (const [px, pz] of [[-246.6, 437.6], [-249.1, 436.7], [-253.1, 435.3]]) board(px, pz, -12.5, -4); for (const [px, pz] of [[-242.1, 434.3], [-243.5, 430.9]]) board(px, pz, -5.4, -12.4);
    // The casting floor between the two ways, kept low so that the tower and the water stand clear behind it: a melting fire, a bell that cracked and
    // was let lie, one still half in its pit, a small one mouth up for a ladle, and one that came out well, hung to be tried.
    for (const [px, pz, yw, k, lift, pt, rl] of [[-248.9, 432.2, .5, .66, .22, 1.38, .1], [-248.7, 428.8, 1.9, .72, -.44, .34, -.12], [-246.8, 431.6, .8, .30, -.02, .04, -.05], [-250.3, 430.2, 2.2, .26, .27, 3.05, .08]]) { P.put('bell_f', px, pz, yw, k, lift, pt, rl); P.collide({ x: px, z: pz, r: .9 * k }); }
    P.bellpost(-247.6, 426.8, 2.4); P.clear(-248.6, 431, 3.4); P.worn(-248.6, 430.8, 4.6, 3.6, .5, .95); P.worn(-248.7, 428.8, 1.5, 1.4, .3, 1.5);
    P.litter([['stone_fire_pit', -251.3, 431.6, 0, 1.15], ['wooden_bucket_01', -250.2, 432.7, .4, 1.1], ['rusted_spade_01', -247.6, 429.4, 1.4, 1.15], ['tree_stump_01', -247.4, 433.1, .8, .75], ['wooden_axe_03', -247.4, 433.1, 1.2, 1]]); P.lamp({ x: -251.3, y: Y(-251.3, 431.6) + .35, z: 431.6 });
    P.run(() => 'fence', [[-246.2, 430.4], [-248.6, 425.6]], 2.6);
    const post = (px, pz, yw) => { const q = P.put('streetlamp', px, pz, yw, .86, -.1, .03, .02), h = local(q, meta.streetlamp.hook); P.lantern(new h.constructor(h.x, h.y - .36, h.z), yw); P.collide({ x: px, z: pz, r: .18 }); };
    post(-244.6, 432.2, .4); if (P.ctx.quality !== 'low') post(-254.4, 421.6, 1.9);
    if (P.ctx.quality !== 'low') {
    P.set('logpile', -241.8, 425.9, 2.2, { s: .9, worn: false }); P.put('bell_f', -243.9, 426.9, 1.1, .46, -.03, .05, .03); P.collide({ x: -243.9, z: 426.9, r: .45 }); P.put('bell_f', -243.2, 428, 2.4, .34, .1, 1.35, .2);
    P.litter([['wooden_crate_01', -245.4, 427.9, .5, 1.25], ['wooden_crate_01', -245.1, 429, 1.2, 1.05], ['wicker_basket_02', -244.4, 429.6, .3, 1.15], ['wooden_bucket_02', -246.2, 428.8, 1, 1.15], ['wine_barrel_01', -241.2, 428.2, .7, 1], ['wine_barrel_01', -240.5, 427.4, 2.1, .95], ['rusted_spade_01', -244.7, 427.6, 2, 1.2], ['wooden_bucket_01', -252.2, 433.6, .4, 1.15]]);
    P.worn(-243.6, 428.6, 4.2, 3.4, .5, .95); for (const [px, pz, k] of [[-238.4, 432.6, .8], [-247.9, 439.9, .55], [-240.6, 424.2, 1], [-246.4, 441.6, .7]]) P.prop('rock_moss_set_02', px, pz, px * 3, k, -.12, 1, 3);
    }
  }
  for (const [k, m] of P.items) if (/chime|stand/.test(k)) P.clear(m.elements[12], m.elements[14], 2);
}
