// Crag Shrine: a ring of standing stones strung with wind-bells, and way-markers down the path.
import * as THREE from 'three';
import { mat, local } from '../place.js';
export default function (P) {
  const { Y, rnd, meta } = P, L = { shrine: { x: 330, z: -560, r: 12.5 } }; P.clear(L.shrine.x, L.shrine.z, L.shrine.r + 5);
  { const { x, z, r } = L.shrine, H = [4.7, 4., 3.4, 5.5], tops = []; const N = 9;
    for (let i = 0; i < N; i++) { const a = i / N * 6.283 + .72, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, k = (i * 3 + 1) % 4, s = rnd(.92, 1.12), yaw = Math.atan2(x - px, z - pz); P.add('stand' + k, mat(px, Y(px, pz) - .15, pz, yaw, s, rnd(-.05, .05), rnd(-.05, .05))); P.collide({ x: px, z: pz, r: 1 }); tops.push(new THREE.Vector3(px, Y(px, pz) + H[k] * s * .8, pz)); P.dirt.push({ x: px, z: pz, rx: 2.4, rz: 2, yaw, k: .85 }); }
    for (let i = 0; i < N; i++) if (i !== 7) P.strand(tops[i], tops[(i + 1) % N], 3);
    P.add('altar', mat(x, Y(x, z), z, .4)); P.collide({ x, z, hx: 1.4, hz: .7, yaw: .4 }); P.dirt.push({ x, z, rx: 7, rz: 7, yaw: 0, k: .9 }); P.lamps.push({ x, y: Y(x, z) + 1.5, z, size: 1.3 });
    const chime = (cx, cz, yaw, s = 1) => { const m = mat(cx, Y(cx, cz), cz, yaw, s); P.add('chime', m); P.collide({ x: cx, z: cz, r: .3 }); return meta.chime.hooks.map((h, i) => { const q = local(m, h); P.add('windbell', mat(q.x, q.y, q.z, i, 1.6 - i * .3)); return q; })[0]; };
    // Way-markers down the path and a strung line in the foreground of the overlook.
    const at = (px, pz, k, s, yaw) => { P.add('stand' + k, mat(px, Y(px, pz) - .3, pz, yaw, s, rnd(-.08, .08), rnd(-.07, .07))); P.collide({ x: px, z: pz, r: s }); return new THREE.Vector3(px, Y(px, pz) + H[k] * s * .76, pz); };
    const cam = (d, r) => [345 - .527 * d - .85 * r, -520 + .85 * d - .527 * r], A = at(...cam(10, 3.4), 1, .86, 2.75), Bq = at(...cam(18, 10.5), 3, .7, 2.4), C = at(...cam(15.5, -3.4), 0, .5, 2.6);
    P.strand(A, Bq, 4); P.strand(C, A, 4); chime(...cam(12.5, -7.2), 2.9, 1); chime(354, -492, 2.2); chime(379, -452, 1.4); chime(390, -422, 1.3); at(371, -468, 2, .7, 2); at(328, -536, 0, .6, 2.4);
    for (const [d, r, k] of [[10.6, 4.9, .55], [9.7, 2.2, .35], [16.4, -4.6, .5], [18.6, 11.8, .6], [17, 9.4, .35], [9.4, -6.2, .4]]) P.prop(k > .45 ? 'rock_moss_set_01' : 'rock_moss_set_02', ...cam(d, r), d * 7, k, -.1, Math.round(d * 3), 3); }
  for (const [k, m] of P.items) if (/chime|stand/.test(k)) P.clear(m.elements[12], m.elements[14], 2);
}
