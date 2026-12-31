import { WATER_LEVEL } from '../../heightfield.js';
import { mat, local } from '../place.js';
// Where everything stands: kind, x, z, yaw, length along the ridge. yaw turns local +Z (the front) to (sin yaw, cos yaw). Heights always come from ctx.ground.
// Four clusters round the square, their eaves close enough to share a yard: the hall end, the street row, the smithy yard and the reed end.
const houses = [
  ['hall', 102, 151, 0.94], ['hut', 112, 133.6, 1.3, .92], ['hall_low', 97, 169.8, .13], ['hut', 88.5, 157.5, 1.5, 1.05],
  ['hut', 108, 180.4, 1.52, 1.15], ['round', 109, 190.6, 1.62], ['stilt', 106.4, 200.6, 1.5], ['smoke', 109, 210.2, 1.6, 1.1], ['long', 111.4, 223.2, 1.47], ['hut', 95.6, 186.4, .1],
  ['smoke', 128.4, 143, -0.1, 1.18], ['round', 139.4, 136.4, -.7], ['ell', 137.4, 149.6, .14], ['byre', 150, 150, -0.62, 1.12], ['hall_tall', 153.4, 136.6, -.35], ['stilt', 168.4, 150, -1.2],
  ['hut', 162, 176.4, -1.5, 1.1], ['lean', 159.5, 189, -1.25], ['byre', 174, 178.6, -1.45, .88],
  ['hut', 133.4, 168.2, .3], ['round', 153, 168.2, -.55],
  ['smoke', 139.6, 210.6, -1.35], ['twin', 143.4, 227.6, -1.2], ['lean', 159, 226.4, -.2, 1.1], ['stilt', 90, 256, -1.65], ['boat', 86, 223, 2.95],
];
// What joins them. Lean-tos stand with their backs to a gable; the covered ways bridge two houses.
const joins = [
  ['annex', 107.8, 175.2, 3.09], ['annex', 157.6, 183.3, -2.82], ['annex', 161.4, 194.8, .32], ['annex', 155.3, 153.8, .95], ['annex', 90.6, 226.6, 1.38],
  ['passage', 109.6, 185.7, 1.52], ['passage', 110, 214.5, 1.5], ['passage', 143.8, 146.3, .14],
  ['stall_a', 141.6, 167.4, .25], ['stall_b', 146.4, 171.2, -.4], ['cart_hay', 158.6, 165.4, .9], ['wagon', 117.6, 171.8, 1.3], ['cart', 119.4, 206.4, 1.7], ['haymow', 170.6, 164, .4], ['haymow', 97.6, 219.6, 1.2], ['stall_b', 117.4, 187.4, 1.55], ['cart_hay', 146.6, 214.2, 1.1],
];
// Ground trodden bare where people work: x, z, half sizes, yaw.
const yards = [[149, 159, 8.5, 5, -.6], [113, 163, 6, 8, .5], [153.4, 182, 5, 8, 0], [137.2, 175, 11, 8, 0], [140, 142.4, 8, 4, 0], [103.4, 185.8, 4, 6, .1], [141.6, 196, 6, 7, .5], [165.4, 186, 4, 7, .2]];
const green = { x: 137.2, z: 181 };
const gate = { x: 128.6, z: 243.5, yaw: 0.14 };
// Boardwalk centre lines; rail marks a roped stretch.
const walks = [
  { pts: [[121.8, 190], [128, 185.4], [134, 182.6]] }, { pts: [[150.6, 206.6], [146.6, 197.6], [140.6, 185.2]] }, { pts: [[140.6, 182.6], [147, 184.6], [155, 187]] },
  { pts: [[131.5, 219.4], [146, 218.6], [152, 219.6]] },
  { pts: [[121.6, 240.6], [109, 241], [97, 239], [84, 234.4]], rail: true },
  { pts: [[116, 223.6], [123.4, 223.2]] }, { pts: [[134.4, 178.6], [124, 169], [113.6, 160.6]] },
];
const yard = [ // kind, x, z, yaw, 1 = behind the houses, left out on the lightest tier
  ['eelrack', 118.6, 250.5, 0.55], ['eelrack', 115.5, 246.2, 0.4], ['netframe', 139.4, 251, -0.5], ['peat', 141.8, 242.6, 0.3], ['peat', 145.4, 243.6, 1.2],
  ['eelrack', 138.4, 198.4, 2.0], ['netframe', 124.8, 200, 1.2], ['peat', 158, 158.6, 0], ['peat', 146.4, 154.6, 1], ['peat', 160.6, 143.4, 2, 1], ['peat', 101.4, 214.4, 2, 1], ['peat', 167.6, 171.2, 0.4, 1], ['peat', 106.8, 130, 1, 1],
  ['logpile', 108.4, 164.6, 0.94], ['logpile', 166.6, 197.6, -1.2, 1], ['logpile', 113, 195.6, 1.6], ['logpile', 152, 232.2, .4, 1], ['logpile', 132.6, 145.4, .9], ['clothline', 146.6, 166, 0.5], ['clothline', 99.4, 197.4, 1.4, 1], ['clothline', 164, 200.4, 0.3], ['clothline', 101.6, 138.4, 0.9, 1],
  ['bench', 131.4, 175.6, 0.7], ['bench', 143.2, 176, -0.8], ['bench', 143.6, 186.8, -2.2], ['bench', 116, 219, 1.47], ['bench', 155.6, 196, -1.25], ['clothline', 126.5, 189.5, 0.5], ['netframe', 133.4, 193.2, 0.9], ['peat', 122.8, 176.6, 1], ['logpile', 129.8, 163, -0.4], ['eelrack', 126.4, 160, 1.2],
  ['winch', 82.6, 237.4, 1.6], ['floodpost', 86.4, 231.6, 1.9], ['floodpost', 131.6, 187.4, 0.5], ['netframe', 95, 231.6, -1.2], ['netframe', 100, 251.5, 0.3], ['eelrack', 101.4, 232.8, 0.25, 1], ['netframe', 163, 160, 0.4, 1], ['eelrack', 97, 209.6, 0.2, 1],
];
const fences = [ // polylines of 2.5 m wattle panels
  [[133.6, 246], [136.2, 238], [142.8, 234.6]], [[123.4, 244.5], [119.4, 238.2], [116.5, 234]], [[117.6, 175.4], [117.4, 181]], [[165.6, 174], [170.4, 172.6]],
  [[91, 192], [99, 193.6]], [[133.6, 134], [132.6, 139.4]], [[160.4, 137.6], [166, 142.6]], [[117.8, 209.6], [118.2, 214.4]], [[165.4, 221.4], [166.8, 229.4]], [[88.4, 176], [89, 184.6]],
];
// Scanned props: name, x, z, yaw, scale, lift
const props = [
  ['wine_barrel_01', 133.2, 240.6, 0.3, 1], ['wine_barrel_01', 134.3, 240.1, 1.4, 1], ['wooden_bucket_01', 133.6, 241.7, 0, 1.1], ['wicker_basket_02', 120.4, 248.3, 0.5, 1.15], ['wicker_basket_01', 121.4, 249.2, 1.2, 1.2], ['wooden_bucket_02', 119.3, 247.9, 0, 1.2],
  ['wooden_crate_01', 137.6, 246.4, 0.5, 1.2], ['wooden_crate_01', 138.5, 245.7, 1.1, 1.1], ['wicker_basket_01', 139.4, 247.6, 2, 1.2],
  ['wine_barrel_01', 141.6, 198.2, 0.2, 1], ['wine_barrel_01', 142.4, 197.4, 2, 1], ['wooden_crate_01', 142.9, 199, 0.4, 1.2], ['wicker_basket_02', 141.4, 196.6, 0.8, 1.1], ['wicker_basket_01', 140.2, 196.4, 1.8, 1.2], ['wooden_bucket_02', 142.9, 196.2, 1, 1.2],
  ['tree_stump_01', 111, 166.6, 0, 0.85], ['wooden_axe_03', 111, 166.6, 0.8, 1, 0.55], ['wooden_table_02', 112.2, 151.8, 1, 1.25], ['wooden_stool_02', 113.4, 152.8, 0.4, 1.1], ['ceramic_pot', 112, 151.6, 0.4, 1.2, 1.02], ['brass_pot_02', 112.5, 152.1, 0.4, 1.1, 1.02],
  ['wine_barrel_01', 134.4, 164.4, 0, 1], ['wine_barrel_01', 135.3, 164.9, 1, .95], ['wooden_crate_01', 136.4, 164.2, .4, 1.2], ['wicker_basket_02', 124.6, 190.6, 1, 1.2], ['wicker_basket_01', 145.6, 202, 1, 1.2], ['wooden_bucket_01', 144.9, 201, 1, 1.15], ['rusted_spade_01', 124.2, 177.4, 1, 1.2], ['stone_fire_pit', 150.6, 191.4, 0, 1.4], ['wooden_stool_02', 152.3, 191.6, 0.4, 1.1], ['wooden_stool_02', 150, 193.2, 1.7, 1.1], ['brass_pot_02', 149.2, 190.6, 0.3, 1.2],
  ['wooden_crate_01', 88.4, 231.6, 0.3, 1.2], ['wine_barrel_01', 87.2, 230.8, 0, 1], ['wicker_basket_02', 89.6, 232.4, 0, 1.2],
];
const banks = [ // extra scanned boulders grounding the edges
  [122.2, 241.8, 0.9], [135.4, 243.9, 1.1], [117.2, 236.4, 0.8], [141, 247.8, 0.7], [116.8, 141.8, 0.9], [153.4, 199.6, 0.6], [178, 204, 1], [83.6, 242.4, 1.1], [80.6, 228.4, 1.2],
];
const npcSpots = [
  [130.4, 252, 3.0, 'greet'], [120.8, 251.6, -2.3, 'gut-eels'], [138, 249.8, 0.6, 'mend-nets'], [131.8, 176.4, 0.7, 'sit'], [142.8, 176.8, -0.8, 'sit'], [140.8, 184.8, -2.4, 'talk'], [141.8, 186, 0.8, 'talk'], [112.2, 167.4, -1.2, 'chop'],
  [151.9, 192.9, -2.2, 'cook'], [113.4, 153.6, -2.4, 'talk'], [147.6, 156.6, -0.8, 'stack-peat'], [154.6, 184.6, -1.3, 'sweep'], [84.4, 236.4, -1.5, 'ferry'], [139.8, 199.4, 2.6, 'gut-eels'], [146.4, 167.4, 0.5, 'hang-cloth'],
];
export default function (P) {
  const { Y, rnd, meta } = P; P.hub = green; P.moot = { ...green };
  for (const [x, z, rx, rz, yaw] of yards) P.worn(x, z, rx, rz, yaw, .95);
  for (const [k, x, z, yaw, len] of houses) P.house(k, x, z, yaw, { len });
  for (const [k, x, z, yaw] of joins) if (!P.ctx.lite || !/cart|wagon|haymow/.test(k)) P.set(k, x, z, yaw, { worn: !/annex|passage/.test(k) });
  for (const [k, x, z, yaw, back] of yard) {
    if (back && P.ctx.lite) continue;
    const m = P.put(k, x, z, yaw); if (k === 'eelrack') P.add('eels', m); if (k === 'netframe') P.add('net', m); if (k === 'clothline') P.put('cloth', x, z, yaw, 1, 1.88);
    if (k === 'peat') P.collide({ x, z, r: 1.4 }); else if (k === 'floodpost') P.collide({ x, z, r: .4 }); else if (k !== 'winch' && k !== 'bench') P.collide({ x, z, hx: 2, hz: k === 'eelrack' ? .6 : .35, yaw }); if (k === 'peat' || k === 'eelrack') P.worn(x, z, 2.9, 2.4, yaw, .9); P.clear(x, z, k === 'peat' ? 1.7 : 1);
  }
  { const { x, z } = green, m = mat(x, Y(x, z), z, .35); P.add('mootbell', m); P.collide({ x, z, r: 2.6 }); P.dirt.push({ x, z, rx: 6.5, rz: 6.5, yaw: 0, k: 1 }); }
  { const { x, z, yaw } = gate, c = Math.cos(yaw), s = Math.sin(yaw), m = mat(x, Y(x, z), z, yaw); P.add('gate', m); for (const h of meta.gate.hooks) { const q = local(m, h); P.add('bell_s', mat(q.x, q.y, q.z, yaw + rnd(0, 3), 1.7)); } for (const u of [-3.1, 3.1]) P.collide({ x: x + u * c, z: z - u * s, hx: .4, hz: 1.2, yaw }); }
  for (const w of walks) P.walk(w); for (const line of fences) P.run('fence', line, 2.6);
  for (const [n, x, z, yaw, s, lift] of props) if (n === 'wooden_axe_03') P.props.push({ name: n, matrix: mat(x, Y(x, z) + lift, z, yaw, s, 0, 2.5) }); else P.litter([[n, x, z, yaw, s, lift]]);
  P.lamp({ x: 150.6, y: Y(150.6, 191.4) + .35, z: 191.4 });   // the cooking fire lights the people round it
  P.boulders(banks); P.people(npcSpots);
  // Ferry landing: find where the bank meets the water along the landing line.
  { let t = 0; const ax = 84, az = 234.4, dx = -.985, dz = -.17; while (t < 30 && Y(ax + dx * t, az + dz * t) > WATER_LEVEL - .75) t += .5;
    const x = ax + dx * (t + 3.6), z = az + dz * (t + 3.6), yaw = Math.atan2(-dz, dx); P.add('ferry', mat(x, WATER_LEVEL + .22, z, yaw)); P.add('punt', mat(x + 1, WATER_LEVEL + .08, z + 6, 1.3)); P.add('punt', mat(83.5, Y(83.5, 226.5) + .2, 226.5, .5, 1, 0, .05)); if (t > 1) P.walk({ pts: [[ax, az], [ax + dx * t, az + dz * t]], rail: true });
    P.clear(x + 4, z, 9); P.clear(84, 236, 7); P.clear(86, 223, 8); const l = local(mat(82.6, Y(82.6, 237.4), 237.4, 1.6), [0, 1.35, .55]); P.lamps.push({ x: l.x, y: l.y + .2, z: l.z, size: 1.1 }); P.props.push({ name: 'wooden_lantern_01', matrix: mat(l.x, l.y, l.z, 1.6) }); }
  if (!P.ctx.lite) { // The hay meadow on the way north: ricks and a loaded cart inside a gappy fence, and a cairn with a bell where the trodden line turns for the hills.
    for (const [x, z, yaw, s] of [[152.4, -80.6, .4, .92], [158.8, -89.4, 1.3, .8], [138.8, -104.5, .9, .86]]) P.set('haymow', x, z, yaw, { s, worn: false });
    P.set('cart_hay', 145.6, -91.6, 2.5, { worn: false }); const c = P.set('cairn', 127.4, -92.4, 2.6, { s: 1.15, worn: false }); P.hang(c, [.74, 2.74, 0], 'bell_s', 1.5); P.chime(159.6, -79.2, 1.1);
    for (const line of [[[167.5, -69], [156.5, -73.6], [147.5, -73]], [[139.4, -71.6], [131, -66.4], [126.5, -58]], [[134, -106], [122, -113], [111, -124]]]) P.run(() => 'fence', line, 2.6);
  }
}
