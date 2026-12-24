// The Sunken Belfry: a leaning, half-drowned bell tower and its broken causeway.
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
    P.house('stilt', -271, 440, .9); }
  for (const [k, m] of P.items) if (/chime|stand/.test(k)) P.clear(m.elements[12], m.elements[14], 2);
}
