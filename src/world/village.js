// Harrowmere, the Sunken Belfry and Crag Shrine. Geometry is the Blender kit in public/assets/build; this file only places and animates it.
import * as THREE from 'three';
import { WATER_LEVEL } from './heightfield.js';
import { createMaterials, uniforms } from './build/materials.js';
import { loadKit, Site } from './build/batch.js';
import { createRoofGrass, createSmoke, createLamps, createDirt } from './build/effects.js';
import { createProps } from './build/props.js';
import * as L from './build/layout.js';
const SWAY = { bell_s: 'bell', windbell: 'bell', bell_t: 'heavy', eels: 'cloth', net: 'cloth', cloth: 'cloth', strand: 'cloth' };
export async function createVillage(ctx) {
  const { ground } = ctx, low = ctx.quality === 'low', colliders = ctx.colliders ??= [], Y = ground.heightAt;
  const meta = await (await fetch('./assets/build/kit.json')).json(), kit = await loadKit(Object.keys(meta)), mats = await createMaterials(ctx);
  const make = () => new Site(ctx, kit, mats, SWAY), vil = make(), bel = make(), crag = make(), sites = [vil, bel, crag];
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), mat = (x, y, z, yaw = 0, s = 1, pitch = 0, roll = 0) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), typeof s === 'number' ? S.setScalar(s) : S.fromArray(s));
  const clearings = [], doors = [], lamps = [], smoke = [], dirt = [], props = [], roofs = []; let rs = 5; const rnd = (a = 0, b = 1) => { rs = (rs * 16807) % 2147483647; return a + (b - a) * rs / 2147483647; };
  const local = (m, p) => new THREE.Vector3(...p).applyMatrix4(m);
  const prop = (name, x, z, yaw = 0, s = 1, lift = 0, part, big) => props.push({ name, part, big, matrix: mat(x, Y(x, z) + lift, z, yaw, s) });
  function bellpost(site, x, z, yaw) { const m = mat(x, Y(x, z), z, yaw); site.add('bellpost', m); const h = local(m, meta.bellpost.hook); site.add('bell_s', mat(h.x, h.y, h.z, yaw)); colliders.push({ x, z, r: .28 }); }
  // Trodden line from a door to the nearest road, or to the green when that is closer.
  function trodden(x, z, bx, bz) { const dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz); for (let s = 0; s < d; s += 1.5) dirt.push({ x: x + dx / d * s + Math.sin(s * .5 + x) * .4, z: z + dz / d * s + Math.cos(s * .6) * .4, rx: 1.5, rz: 2.4, yaw, k: .95 }); }
  function footpath(x, z) {
    let bx = L.green.x, bz = L.green.z, best = Math.hypot(bx - x, bz - z) - 4; for (let r = 3; r < Math.min(best, 34); r += 1.5) for (let a = 0; a < 6.28; a += .26) if (r < best && ground.roadAt(x + Math.cos(a) * r, z + Math.sin(a) * r) > .5) { best = r; bx = x + Math.cos(a) * r; bz = z + Math.sin(a) * r; }
    if (best > 40) return; const dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz); for (let s = 1.5; s < d; s += 1.7) dirt.push({ x: x + dx / d * s + Math.sin(s * .7 + x) * .35, z: z + dz / d * s + Math.cos(s * .6 + z) * .35, rx: 1.15, rz: 2.3, yaw, k: .85 });
  }
  function house(site, kind, x, z, yaw, y) {
    const M = meta[kind], c = Math.cos(yaw), s = Math.sin(yaw);
    if (y === undefined) { let sum = 0, lo = 1e9, n = 0; for (const [bx, bz, hx, hz] of M.box) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const lx = bx + u * hx, lz = bz + v * hz, h = Y(x + lx * c + lz * s, z - lx * s + lz * c); sum += h; n++; lo = Math.min(lo, h); } y = kind === 'stilt' || kind === 'boat' ? Math.max(sum / n, WATER_LEVEL - .5) : Math.min(sum / n, lo + .42); }
    const m = mat(x, y, z, yaw); site.add(kind, m); roofs.push({ kind, yaw, matrix: m, pos: new THREE.Vector3(x, y, z) });
    for (const [bx, bz, hx, hz] of M.box) colliders.push({ x: x + bx * c + bz * s, z: z - bx * s + bz * c, hx, hz, yaw });
    for (const p of M.smoke) smoke.push(local(m, p).toArray());
    for (const p of M.wins) { const q = local(m, [p[0] + Math.sin(p[3]) * .35, p[1] + .35, p[2] + Math.cos(p[3]) * .35]); lamps.push({ x: q.x, y: q.y, z: q.z, size: .75 }); }
    M.doors.forEach((p, i) => {
      const a = yaw + p[3], dx = Math.sin(a), dz = Math.cos(a), sx = dz, sz = -dx, q = local(m, p), stilt = kind === 'stilt' || kind === 'boat', out = stilt ? 5.2 : kind === 'hall' ? 3.2 : 2;
      if (kind !== 'byre' && !(kind === 'boat' && i === 0)) {
        doors.push({ x: q.x + dx * (out - .6), y: q.y, z: q.z + dz * (out - .6), yaw: a, house: kind, label: kind === 'hall' ? 'Moot Hall' : null });
        bellpost(site, q.x + dx * (out + .1) + sx * 1.75, q.z + dz * (out + .1) + sz * 1.75, a);
        const l = local(m, [p[0] + Math.cos(p[3]) * -.85 + Math.sin(p[3]) * .22, p[1] + 1.55, p[2] + Math.sin(p[3]) * .85 + Math.cos(p[3]) * .22]); props.push({ name: 'wooden_lantern_01', matrix: mat(l.x, l.y, l.z, a, 1.05) }); lamps.push({ x: l.x + dx * .15, y: l.y + .16, z: l.z + dz * .15, size: 1.1 });
        if (!stilt) for (const [n, o, f, sc] of [['wine_barrel_01', -1.6, .5, .95], ['wooden_bucket_02', -2.1, .75, 1.1], ['wicker_basket_02', 1.35, .42, 1.1], ['wooden_crate_01', 2., .5, 1.1]]) if (rnd() > .3 && kind !== 'hall') { let u = o; if (kind !== 'ell') for (const r of M.ribs) { const g = p[0] + u - r; if (Math.abs(g) < .5) u += (g < 0 ? -.5 : .5) - g; } prop(n, q.x + sx * u + dx * f, q.z + sz * u + dz * f, rnd(0, 6), sc); }
      }
      dirt.push({ x: q.x + dx * (out + .6), z: q.z + dz * (out + .6), rx: 3.4, rz: 3.9, yaw: a, k: 1 });
      footpath(q.x + dx * (out + 1), q.z + dz * (out + 1));
    });
    if (!low) for (const [bx, bz, hx, hz] of M.box) for (let i = 0; i < 5; i++) { const side = i % 4, u = rnd(-.95, .95), lx = bx + (side < 2 ? u * hx : (side === 2 ? 1 : -1) * (hx + .7)), lz = bz + (side < 2 ? (side ? -1 : -1) * (hz + .8) : u * hz), wx = x + lx * c + lz * s, wz = z - lx * s + lz * c; if (ground.roadAt(wx, wz) < .1) prop('nettle_plant', wx, wz, rnd(0, 6), rnd(.8, 1.3), -.03, i); }
  }
  for (const [k, x, z, yaw] of L.houses) house(vil, k, x, z, yaw);
  for (const [k, x, z, yaw] of L.yard) {
    const m = mat(x, Y(x, z), z, yaw); vil.add(k, m); if (k === 'eelrack') vil.add('eels', m); if (k === 'netframe') vil.add('net', m); if (k === 'clothline') vil.add('cloth', mat(x, Y(x, z) + 1.88, z, yaw));
    if (k === 'peat') colliders.push({ x, z, r: 1.4 }); else if (k !== 'winch' && k !== 'bench') colliders.push({ x, z, hx: 2, hz: k === 'eelrack' ? .6 : .35, yaw }); if (k === 'peat' || k === 'eelrack') dirt.push({ x, z, rx: 2.9, rz: 2.4, yaw, k: .9 });
  }
  { const { x, z } = L.green, m = mat(x, Y(x, z), z, .35); vil.add('mootbell', m); colliders.push({ x, z, r: 2.6 }); dirt.push({ x, z, rx: 6.5, rz: 6.5, yaw: 0, k: 1 }); }
  { const { x, z, yaw } = L.gate, c = Math.cos(yaw), s = Math.sin(yaw), m = mat(x, Y(x, z), z, yaw); vil.add('gate', m); for (const h of meta.gate.hooks) { const q = local(m, h); vil.add('bell_s', mat(q.x, q.y, q.z, yaw + rnd(0, 3), 1.7)); } for (const u of [-3.1, 3.1]) colliders.push({ x: x + u * c, z: z - u * s, hx: .4, hz: 1.2, yaw }); }
  // Boardwalks follow the ground in 3 m modules and never dip under water.
  const top = (x, z) => Math.max(Y(x, z), WATER_LEVEL + .12), decks = ctx.decks ??= [];
  function walk(site, { pts, rail }) {
    const seg = []; let len = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([len, d, i]); len += d; }
    const at = s => { const [a, d, i] = seg.find(q => s <= q[0] + q[1]) ?? seg.at(-1), t = Math.min(1, (s - a) / d); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
    const n = Math.max(1, Math.round(len / 3)); let last;
    for (let i = 0; i < n; i++) { const a = at(len * i / n), b = at(len * (i + 1) / n), ya = i ? last : top(...a), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], yb = Math.max(top(...b), 2 * top(...mid) - ya - .15); last = yb; const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx); site.add(rail ? 'walk_b' : i % 3 === 2 ? 'walk_c' : 'walk_a', mat(mid[0], (ya + yb) / 2 - .06, mid[1], yaw, [d / 3 * 1.01, 1, 1], 0, Math.atan2(yb - ya, d))); decks.push({ x: mid[0], z: mid[1], hx: d / 2, hz: .86, yaw, y0: ya + .4, y1: yb + .4 }); }
  }
  L.walks.forEach(w => walk(vil, w));
  for (const line of L.fences) for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(d / 2.5)), yaw = Math.atan2(-(bz - az), bx - ax); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = d / n / 2, dx = (bx - ax) / d, dz = (bz - az) / d; vil.add('fence', mat(x, Y(x, z), z, yaw, [d / n / 2.6, rnd(.85, 1.05), 1], rnd(-.05, .05), Math.atan2(Y(x + dx * h, z + dz * h) - Y(x - dx * h, z - dz * h), h * 2))); colliders.push({ x, z, hx: h, hz: .1, yaw }); } }
  for (const [n, x, z, yaw, s, lift] of L.props) { if (n === 'wooden_axe_03') props.push({ name: n, matrix: mat(x, Y(x, z) + lift, z, yaw, s, 0, 2.5) }); else prop(n, x, z, yaw, s, lift); if (/barrel|crate|table|stump|pit/.test(n) && !lift) colliders.push({ x, z, r: .45 * s }); }
  for (const [x, z, s] of L.banks) for (let i = 0; i < 4; i++) prop(i % 2 ? 'rock_moss_set_01' : 'rock_moss_set_02', x + rnd(-1.3, 1.3), z + rnd(-1.3, 1.3), rnd(0, 6), s * rnd(.35, .8), -.12, Math.floor(rnd(0, 7)), 2);
  // Ferry landing: find where the bank meets the water along the landing line.
  { let t = 0; const ax = 84, az = 234.4, dx = -.985, dz = -.17; while (t < 30 && Y(ax + dx * t, az + dz * t) > WATER_LEVEL - .75) t += .5;
    const x = ax + dx * (t + 3.6), z = az + dz * (t + 3.6), yaw = Math.atan2(-dz, dx); vil.add('ferry', mat(x, WATER_LEVEL + .22, z, yaw)); vil.add('punt', mat(x + 1, WATER_LEVEL + .08, z + 6, 1.3)); vil.add('punt', mat(83.5, Y(83.5, 226.5) + .2, 226.5, .5, 1, 0, .05)); if (t > 1) walk(vil, { pts: [[ax, az], [ax + dx * t, az + dz * t]], rail: true });
    clearings.push([x + 4, z, 9], [84, 236, 7], [86, 223, 8]); const l = local(mat(82.6, Y(82.6, 237.4), 237.4, 1.6), [0, 1.35, .55]); lamps.push({ x: l.x, y: l.y + .2, z: l.z, size: 1.1 }); props.push({ name: 'wooden_lantern_01', matrix: mat(l.x, l.y, l.z, 1.6) }); }
  // --- The Sunken Belfry
  { const { x, z } = L.belfry, bed = Math.min(Y(x, z), WATER_LEVEL - .6), m = mat(x, bed - .3, z, 1.02, 1.22, .075, -.085); bel.add('tower', m); const b = local(m, meta.tower.bell); bel.add('bell_t', mat(b.x, b.y, b.z, 1.02, 1.2)); colliders.push({ x, z, r: 5.6 });
    const cx = -246.6, cz = 424.8, dl = Math.hypot(x - cx, z - cz), ux = (x - cx) / dl, uz = (z - cz) / dl, yaw = Math.atan2(-uz, ux); let s = 0;
    // The causeway starts on the bank, sinks to the water line and breaks before the tower door.
    const deck = q => Math.max(WATER_LEVEL, Y(cx + ux * q, cz + uz * q) - .8); for (const ch of 'aaaB.baBr') {
      if (s > dl - 5) break; const px = cx + ux * (s + 3.5), pz = cz + uz * (s + 3.5), y0 = deck(s), y1 = deck(s + 7), roll = Math.atan2(y1 - y0, 7), j = rnd(-.2, .2);
      if (ch === 'a' || ch === 'b' || ch === 'B') { const f = ch === 'b'; bel.add(ch === 'a' ? 'cause_a' : 'cause_b', mat(px - uz * j, (y0 + y1) / 2 + rnd(-.1, .05), pz + ux * j, yaw + (f ? Math.PI : 0) + rnd(-.03, .03), 1, rnd(-.03, .03), (f ? -1 : 1) * roll + rnd(-.02, .02))); decks.push({ x: px, z: pz, hx: 3.4, hz: 1.7, yaw, y0: y0 + 1.06, y1: y1 + 1.06 }); } else bel.add('rubble', mat(px, Math.max(Y(px, pz), WATER_LEVEL - .75), pz, rnd(0, 6), .85)); s += ch === '.' ? 3.2 : ch === 'r' ? 4 : 7; }
    for (const [a, r, k] of [[.4, 7, 1.1], [1.6, 8.5, 1.3], [2.8, 7.2, 1], [4.2, 8, 1.2], [5.2, 10.5, .9], [1.1, 12, .8]]) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; bel.add('rubble', mat(px, Math.max(Y(px, pz), WATER_LEVEL - 1.05), pz, a * 3, k)); }
    const hung = (px, pz, yw, k, t) => { const q = mat(px, Y(px, pz) - .1, pz, yw, k, t, t); bel.add('chime', q); meta.chime.hooks.forEach((h, i) => { const w = local(q, h); bel.add('windbell', mat(w.x, w.y, w.z, i, 1.5 - i * .3)); }); colliders.push({ x: px, z: pz, r: .3 }); };
    hung(-250.3, 439.8, .55, .82, .04); hung(-270, 398, 2.2, 1.1, -.2); hung(-283, 437, .4, 1.1, .16);
    const p0 = [cx - ux * 1.2, cz - uz * 1.2]; for (const [sg, k, sc, t] of [[1, 'stand2', .62, .07], [-1, 'stand0', .5, -.1]]) { const px = p0[0] - uz * 2.7 * sg, pz = p0[1] + ux * 2.7 * sg; bel.add(k, mat(px, Y(px, pz) - .35, pz, Math.atan2(-ux, -uz), sc, t, t)); colliders.push({ x: px, z: pz, r: .7 }); }
    bel.add('punt', mat(-263, WATER_LEVEL + .04, 424, 1.9, 1, .16, .05)); bel.add('walk_a', mat(-264.5, 1., 431, .3)); dirt.push({ x: cx - ux * 2, z: cz - uz * 2, rx: 4, rz: 5, yaw: 0, k: 1 }); trodden(-239, 441.5, cx - ux * 2, cz - uz * 2); trodden(-247, 432, -264, 432);
    for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), r = rnd(36, 42), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (Math.hypot(px + 246, pz - 428) > 8) prop(i % 2 ? 'rock_moss_set_01' : 'rock_moss_set_02', px, pz, a, rnd(.4, 1.1), -.15, i, 3); }
    house(bel, 'stilt', -271, 440, .9); }
  // --- Crag Shrine
  function strand(site, a, b, n) { const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, d = Math.hypot(dx, dz), l = Math.hypot(d, dy), yaw = Math.atan2(-dz, dx); site.add('strand', mat(a.x, a.y, a.z, yaw, [l / 6, 1, 1], 0, Math.atan2(dy, d))); for (let i = 1; i <= n; i++) { const t = i / (n + 1); site.add('windbell', mat(a.x + dx * t, a.y + dy * t - .75 * 4 * t * (1 - t), a.z + dz * t, rnd(0, 6), rnd(.85, 1.5))); } }
  { const { x, z, r } = L.shrine, H = [4.7, 4., 3.4, 5.5], tops = []; const N = 9;
    for (let i = 0; i < N; i++) { const a = i / N * 6.283 + .72, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, k = (i * 3 + 1) % 4, s = rnd(.92, 1.12), yaw = Math.atan2(x - px, z - pz); crag.add('stand' + k, mat(px, Y(px, pz) - .15, pz, yaw, s, rnd(-.05, .05), rnd(-.05, .05))); colliders.push({ x: px, z: pz, r: 1 }); tops.push(new THREE.Vector3(px, Y(px, pz) + H[k] * s * .8, pz)); dirt.push({ x: px, z: pz, rx: 2.4, rz: 2, yaw, k: .85 }); }
    for (let i = 0; i < N; i++) if (i !== 7) strand(crag, tops[i], tops[(i + 1) % N], 3);
    crag.add('altar', mat(x, Y(x, z), z, .4)); colliders.push({ x, z, hx: 1.4, hz: .7, yaw: .4 }); dirt.push({ x, z, rx: 7, rz: 7, yaw: 0, k: .9 }); lamps.push({ x, y: Y(x, z) + 1.5, z, size: 1.3 });
    const chime = (cx, cz, yaw, s = 1) => { const m = mat(cx, Y(cx, cz), cz, yaw, s); crag.add('chime', m); colliders.push({ x: cx, z: cz, r: .3 }); return meta.chime.hooks.map((h, i) => { const q = local(m, h); crag.add('windbell', mat(q.x, q.y, q.z, i, 1.6 - i * .3)); return q; })[0]; };
    // Way-markers down the path and a strung line in the foreground of the overlook.
    const at = (px, pz, k, s, yaw) => { crag.add('stand' + k, mat(px, Y(px, pz) - .3, pz, yaw, s, rnd(-.08, .08), rnd(-.07, .07))); colliders.push({ x: px, z: pz, r: s }); return new THREE.Vector3(px, Y(px, pz) + H[k] * s * .76, pz); };
    const cam = (d, r) => [345 - .527 * d - .85 * r, -520 + .85 * d - .527 * r], A = at(...cam(10, 3.4), 1, .86, 2.75), Bq = at(...cam(18, 10.5), 3, .7, 2.4), C = at(...cam(15.5, -3.4), 0, .5, 2.6);
    strand(crag, A, Bq, 4); strand(crag, C, A, 4); chime(...cam(12.5, -7.2), 2.9, 1); chime(354, -492, 2.2); chime(379, -452, 1.4); chime(390, -422, 1.3); at(371, -468, 2, .7, 2); at(328, -536, 0, .6, 2.4);
    for (const [d, r, k] of [[10.6, 4.9, .55], [9.7, 2.2, .35], [16.4, -4.6, .5], [18.6, 11.8, .6], [17, 9.4, .35], [9.4, -6.2, .4]]) prop(k > .45 ? 'rock_moss_set_01' : 'rock_moss_set_02', ...cam(d, r), d * 7, k, -.1, Math.round(d * 3), 3); }
  // Low tier: thin the clutter that phones cannot afford.
  if (low) for (const s of sites) s.items = s.items.filter((it, i) => it.kind !== 'fence' || i % 2);
  sites.forEach(s => s.build()); const grass = createRoofGrass(ctx, kit, roofs), sm = createSmoke(ctx, smoke), lm = createLamps(ctx, lamps.filter(l => l.size)), dt = createDirt(ctx, mats, dirt), pr = await createProps(ctx, low ? props.filter(p => !/nettle/.test(p.name)) : props);
  ctx.village = { doors, npcSpots: L.npcSpots.map(([x, z, yaw, activity]) => ({ x, z, yaw, activity })), lights: lm.lights.map(o => o.l), lamps, moot: { ...L.green }, decks };
  // Nothing grows through floors, decks or trodden earth.
  const clear = ctx.vegetation?.clear; if (clear) {
    for (const r of roofs) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); for (const [bx, bz, hx, hz] of meta[r.kind].box) for (let u = -hx; u <= hx + .1; u += hz * .9) clear(r.pos.x + (bx + u) * c + bz * s, r.pos.z - (bx + u) * s + bz * c, hz * 1.12 + .7); }
    clear(L.shrine.x, L.shrine.z, L.shrine.r + 5); for (const w of L.walks) if (w.rail) for (const [x, z] of w.pts) clear(x, z, 3.2); for (const it of [...crag.items, ...bel.items]) if (/chime|stand/.test(it.kind)) clear(it.pos.x, it.pos.z, 2);
    for (const [x, z, r] of clearings) clear(x, z, r);
    for (const d of decks) for (const u of [-.75, 0, .75]) clear(d.x + Math.cos(d.yaw) * d.hx * u, d.z - Math.sin(d.yaw) * d.hx * u, d.hz + .15);
    for (const d of dirt) clear(d.x, d.z, Math.min(d.rx, d.rz) * .62); for (const p of props) if (!/nettle|rock/.test(p.name)) clear(p.matrix.elements[12], p.matrix.elements[14], .55); for (const [k, x, z] of L.yard) clear(x, z, k === 'peat' ? 1.7 : 1);
  }
  const cam = ctx.camera.position;
  return { sites, update(dt_, t) {
    uniforms.uTime.value = t; uniforms.uWind.value.set(ctx.wind.dir.x, ctx.wind.strength, ctx.wind.dir.y); const h = ctx.time.hour; uniforms.uGlow.value = Math.max(THREE.MathUtils.smoothstep(h, 16.6, 18.4), 1 - THREE.MathUtils.smoothstep(h, 6.2, 7.6));
    for (const s of sites) s.update(cam); grass.update(cam); sm.update(); lm.update(cam, t); pr.update(cam);
  }, dispose() { sites.forEach(s => s.dispose()); grass.dispose(); sm.dispose(); lm.dispose(); dt.dispose(); pr.dispose(); mats.dispose(); } };
}
