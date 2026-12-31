// One settlement or landmark. Placement runs at load for every place, so colliders, decks, clearings, doors and people exist from the start;
// geometry is fetched and uploaded only while the camera is within range.
import * as THREE from 'three';
import { WATER_LEVEL } from '../heightfield.js';
import { loadKit, Site } from './batch.js';
import { LiteSite } from '../smooth/site.js';
import { createRoofGrass, createSmoke, createDirt, createFires } from './effects.js';
import { createProps } from './props.js';
const SWAY = { bell_s: 'bell', windbell: 'bell', bell_t: 'heavy', eels: 'cloth', net: 'cloth', cloth: 'cloth', strand: 'cloth', bunting: 'cloth' };
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), PV = new THREE.Vector3(), S = new THREE.Vector3();
export const mat = (x, y, z, yaw = 0, s = 1, pitch = 0, roll = 0) => new THREE.Matrix4().compose(PV.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), typeof s === 'number' ? S.setScalar(s) : S.fromArray(s));
export const local = (m, p) => new THREE.Vector3(...p).applyMatrix4(m);
const RAISED = /^(stilt|ringhall|boat|perch|lamphouse|weirhut)/, frame = () => new Promise(r => setTimeout(r, 0));
export class Place {
  constructor(ctx, meta, mats, id, x, z, radius) {
    Object.assign(this, { ctx, meta, mats, id, x, z, radius, ground: ctx.ground, low: ctx.quality === 'low', items: [], doors: [], lamps: [], smoke: [], dirt: [], props: [], roofs: [], clears: [], spots: [], decks: [], colliders: [], hub: null, rooms: {}, state: 'idle' });
    let rs = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xffffff, 7) + 5; this.rnd = (a = 0, b = 1) => { rs = (rs * 16807) % 2147483647; return a + (b - a) * rs / 2147483647; };
    this.Y = (px, pz) => ctx.ground.heightAt(px, pz); this.top = (px, pz) => Math.max(this.Y(px, pz), WATER_LEVEL + .12);
  }
  add(kind, m) { if (!this.meta[kind]) throw new Error('kit ' + kind); this.items.push([kind, m.clone()]); return m; }
  put(kind, x, z, yaw = 0, s = 1, lift = 0, pitch = 0, roll = 0) { return this.add(kind, mat(x, this.Y(x, z) + lift, z, yaw, s, pitch, roll)); }
  // A yard piece with its colliders, smoke, worn ground and clearing.
  set(kind, x, z, yaw = 0, o = {}) {
    const s = o.s ?? 1, m = this.add(kind, mat(x, o.y ?? this.Y(x, z) + (o.lift ?? 0), z, yaw, s, o.pitch ?? 0, o.roll ?? 0)), M = this.meta[kind], c = Math.cos(yaw), q = Math.sin(yaw); let r = 1;
    for (const [bx, bz, hx, hz] of M.box ?? []) { this.collide({ x: x + (bx * c + bz * q) * s, z: z + (bz * c - bx * q) * s, hx: hx * s, hz: hz * s, yaw }); r = Math.max(r, Math.hypot(Math.abs(bx) + hx, Math.abs(bz) + hz) * s); }
    for (const p of M.smoke ?? []) this.smoke.push(local(m, p).toArray()); if (o.worn !== false) this.worn(x, z, r + 1.4, r + 1.1, yaw, .9); this.clear(x, z, o.clear ?? r + .5);
    for (const p of o.doors === false ? [] : M.doors ?? []) { const l = local(m, p), a = yaw + p[3], out = M.out ?? 2; this.doors.push({ x: l.x + Math.sin(a) * out, y: l.y, z: l.z + Math.cos(a) * out, yaw: a, house: kind, label: o.label ?? null, site: this.id }); } return m;
  }
  hang(m, p, kind = 'bell_s', s = 1) { const q = local(m, p); this.add(kind, mat(q.x, q.y, q.z, this.rnd(0, 6), s)); return q; }
  // Everything placed by fn belongs to one state of one room, e.g. ('forge', false) for the ruin and ('forge', true) once restored.
  when(room, on, fn) { this.rooms[room] ??= false; const lists = ['items', 'smoke', 'dirt', 'props', 'roofs', 'lamps', 'colliders', 'doors'], n = lists.map(k => this[k].length); fn(); lists.forEach((k, i) => { for (const e of this[k].slice(n[i])) e.when = [room, on]; }); }
  shown(e) { return !e.when || this.rooms[e.when[0]] === e.when[1]; }
  collide(c) { this.colliders.push(c); }
  clear(x, z, r) { this.clears.push([x, z, r]); }
  prop(name, x, z, yaw = 0, s = 1, lift = 0, part, big) { this.props.push({ name, part, big, matrix: mat(x, this.Y(x, z) + lift, z, yaw, s) }); }
  lamp(v, size = 1.1, out) { this.lamps.push({ x: v.x, y: v.y, z: v.z, size, out }); }
  lantern(v, yaw = 0, s = 1.05) { this.props.push({ name: 'wooden_lantern_01', matrix: mat(v.x, v.y, v.z, yaw, s) }); this.lamp({ x: v.x, y: v.y + .16, z: v.z }); }
  worn(x, z, rx, rz = rx, yaw = 0, k = 1) { if (rx * rz < 15 && this.yard(x, z, .5)) return this.clear(x, z, Math.min(rx, rz) * .62); this.dirt.push({ x, z, rx, rz, yaw, k }); }
  // Damp, shaded ground round the foot of a building.
  foot(x, z, hx, hz, yaw) { this.dirt.push({ x, z, rx: hx * 1.22 + 1.1, rz: hz * 1.22 + 1.1, yaw, k: 1.72, foot: true }); }
  bellpost(x, z, yaw) { const m = this.put('bellpost', x, z, yaw), h = local(m, this.meta.bellpost.hook); this.add('bell_s', mat(h.x, h.y, h.z, yaw)); this.collide({ x, z, r: .28 }); }
  trodden(x, z, bx, bz, w = 1.5) { const dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz); for (let s = 0; s < d; s += w) this.dirt.push({ x: x + dx / d * s + Math.sin(s * .5 + x) * .4, z: z + dz / d * s + Math.cos(s * .6) * .4, rx: w, rz: w * 1.6, yaw, k: .95 }); }
  // Inside a large trodden patch already.
  yard(px, pz, in_ = .6) { return this.dirt.some(q => { if (q.foot || q.rx * q.rz < 15) return false; const c = Math.cos(q.yaw), s = Math.sin(q.yaw), u = px - q.x, v = pz - q.z; return Math.hypot((u * c - v * s) / q.rx, (u * s + v * c) / q.rz) < in_; }); }
  // Trodden line from a door to the nearest road, or to the hub when that is closer.
  footpath(x, z) {
    const { ground, hub } = this; let bx = hub?.x ?? x, bz = hub?.z ?? z, best = hub ? Math.hypot(bx - x, bz - z) - 4 : 41; for (let r = 3; r < Math.min(best, 34); r += 1.5) for (let a = 0; a < 6.28; a += .26) if (r < best && ground.roadAt(x + Math.cos(a) * r, z + Math.sin(a) * r) > .5) { best = r; bx = x + Math.cos(a) * r; bz = z + Math.sin(a) * r; }
    if (best > 40) return; const dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    for (let s = 1.5; s < d; s += 1.7) if (!this.yard(x + dx / d * s, z + dz / d * s)) this.dirt.push({ x: x + dx / d * s + Math.sin(s * .7 + x) * .35, z: z + dz / d * s + Math.cos(s * .6 + z) * .35, rx: 1.15, rz: 2.3, yaw, k: .85 });
  }
  // len stretches a house along its ridge, so that two of a kind never stand at one length.
  // o: {len, y, bell, clutter, path, nettles, label, lamp, tilt}
  house(kind, x, z, yaw, o = {}) {
    const { meta, Y, rnd, ground } = this, len = o.len ?? 1, M = meta[kind], box = M.box.map(([bx, bz, hx, hz]) => [bx * len, bz, hx * len, hz]), c = Math.cos(yaw), s = Math.sin(yaw), raised = RAISED.test(kind); let y = o.y;
    if (y === undefined) { let sum = 0, lo = 1e9, n = 0; for (const [bx, bz, hx, hz] of box) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const lx = bx + u * hx, lz = bz + v * hz, h = Y(x + lx * c + lz * s, z - lx * s + lz * c); sum += h; n++; lo = Math.min(lo, h); } y = raised ? Math.max(sum / n, WATER_LEVEL - .5) : Math.min(sum / n, lo + .42); }
    const m = this.add(kind, mat(x, y, z, yaw, [len, 1, 1], o.tilt?.[0] ?? 0, o.tilt?.[1] ?? 0)); if (o.grass !== false) this.roofs.push({ kind, yaw, matrix: m, pos: new THREE.Vector3(x, y, z) });
    for (const [bx, bz, hx, hz] of box) { this.collide({ x: x + bx * c + bz * s, z: z - bx * s + bz * c, hx, hz, yaw }); for (let u = -hx; u <= hx + .1; u += Math.max(.8, hz * .9)) this.clear(x + (bx + u) * c + bz * s, z - (bx + u) * s + bz * c, hz * 1.12 + .7); }
    if (!raised) for (const [bx, bz, hx, hz] of box) this.foot(x + bx * c + bz * s, z - bx * s + bz * c, hx, hz, yaw);
    if (o.dead) return m;
    for (const p of M.smoke ?? []) this.smoke.push(local(m, p).toArray());
    for (const p of M.wins ?? []) this.lamp(local(m, [p[0] + Math.sin(p[3]) * .35, p[1] + .35, p[2] + Math.cos(p[3]) * .35]), .75, [Math.sin(yaw + p[3]) * 1.1, Math.cos(yaw + p[3]) * 1.1]);   // the light itself hangs well clear of the wall, which it would bleach
    (M.doors ?? []).forEach((p, i) => {
      const a = yaw + p[3], dx = Math.sin(a), dz = Math.cos(a), sx = dz, sz = -dx, q = local(m, p), out = M.out ?? (raised ? 5.2 : kind === 'hall' ? 3.2 : 2);
      if (kind !== 'byre' && !(kind === 'boat' && i === 0)) {
        this.doors.push({ x: q.x + dx * (out - .6), y: q.y, z: q.z + dz * (out - .6), yaw: a, house: kind, label: o.label ?? (kind === 'hall' ? 'Moot Hall' : null), site: this.id });
        if (o.bell !== false) this.bellpost(q.x + dx * (out + .1) + sx * 1.75, q.z + dz * (out + .1) + sz * 1.75, a);
        if (o.lamp !== false) { const l = local(m, [p[0] + Math.cos(p[3]) * -.85 + Math.sin(p[3]) * .22, p[1] + 1.55, p[2] + Math.sin(p[3]) * .85 + Math.cos(p[3]) * .22]); this.props.push({ name: 'wooden_lantern_01', matrix: mat(l.x, l.y, l.z, a, 1.05) }); this.lamp({ x: l.x + dx * .15, y: l.y + .16, z: l.z + dz * .15 }, 1.1, [dx * .75, dz * .75]); }
        if (!raised && o.clutter !== false) for (const [n, of, f, sc] of [['wine_barrel_01', -1.6, .5, .95], ['wooden_bucket_02', -2.1, .75, 1.1], ['wicker_basket_02', 1.35, .42, 1.1], ['wooden_crate_01', 2., .5, 1.1]]) if (rnd() > .3 && kind !== 'hall') { let u = of; if (kind !== 'ell') for (const r of M.ribs ?? []) { const g = p[0] + u - r; if (Math.abs(g) < .5) u += (g < 0 ? -.5 : .5) - g; } this.prop(n, q.x + sx * u + dx * f, q.z + sz * u + dz * f, rnd(0, 6), sc); }
      }
      this.worn(q.x + dx * (out + .6), q.z + dz * (out + .6), 3.4, 3.9, a); if (o.path !== false) this.footpath(q.x + dx * (out + 1), q.z + dz * (out + 1));
    });
    if (!this.low && o.nettles !== false) for (const [bx, bz, hx, hz] of M.box) for (let i = 0; i < 5; i++) { const side = i % 4, u = rnd(-.95, .95), lx = bx + (side < 2 ? u * hx : (side === 2 ? 1 : -1) * (hx + .7)), lz = bz + (side < 2 ? -(hz + .8) : u * hz), wx = x + lx * c + lz * s, wz = z - lx * s + lz * c; if (ground.roadAt(wx, wz) < .1) this.prop('nettle_plant', wx, wz, rnd(0, 6), rnd(.8, 1.3), -.03, i); }
    return m;
  }
  // Boardwalks follow the ground in 3 m modules and never dip under water. y fixes a level top; kinds swaps the module.
  walk({ pts, rail, y, kinds }) {
    const seg = [], top = y === undefined ? this.top : () => y; let len = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([len, d, i]); len += d; }
    const at = s => { const [a, d, i] = seg.find(q => s <= q[0] + q[1]) ?? seg.at(-1), t = Math.min(1, (s - a) / d); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
    const n = Math.max(1, Math.round(len / 3)); let last;
    for (let i = 0; i < n; i++) { const a = at(len * i / n), b = at(len * (i + 1) / n), ya = i ? last : top(...a), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], yb = y ?? Math.max(top(...b), 2 * top(...mid) - ya - .15); last = yb; const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx);
      this.add(kinds ? kinds[i % kinds.length] : rail ? 'walk_b' : i % 3 === 2 ? 'walk_c' : 'walk_a', mat(mid[0], (ya + yb) / 2 - .06, mid[1], yaw, [d / 3 * 1.01, 1, 1], 0, Math.atan2(yb - ya, d))); this.deck({ x: mid[0], z: mid[1], hx: d / 2, hz: .86, yaw, y0: ya + .4, y1: yb + .4 }); }
    if (rail) for (const [x, z] of pts) this.clear(x, z, 3.2);
  }
  deck(d) { this.decks.push(d); for (const u of [-.75, 0, .75]) this.clear(d.x + Math.cos(d.yaw) * d.hx * u, d.z - Math.sin(d.yaw) * d.hx * u, d.hz + .15); }
  // Modules of `len` metres set end to end along a polyline, following the ground.
  run(kind, line, len, hz = .1, o = {}) { const { rnd, Y } = this; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(d / len)), yaw = Math.atan2(-(bz - az), bx - ax); for (let k = 0; k < n; k++) { if (o.skip?.(i, k, n)) continue; const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = d / n / 2, dx = (bx - ax) / d, dz = (bz - az) / d, kk = typeof kind === 'function' ? kind(i, k, n) : kind; if (!kk) continue;
    if (!(this.low && kind === 'fence' && k % 2)) this.add(kk, mat(x, Y(x, z) + (o.lift ?? 0), z, yaw + (o.flip ? Math.PI : 0), [d / n / len * (o.over ?? 1), rnd(...(o.hs ?? [.85, 1.05])), 1], rnd(-1, 1) * (o.wob ?? .05), (o.flip ? -1 : 1) * Math.atan2(Y(x + dx * h, z + dz * h) - Y(x - dx * h, z - dz * h), h * 2) * (o.slope ?? 1))); this.collide({ x, z, hx: h, hz, yaw }); } } }
  strand(a, b, n) { const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, d = Math.hypot(dx, dz), l = Math.hypot(d, dy); this.add('strand', mat(a.x, a.y, a.z, Math.atan2(-dz, dx), [l / 6, 1, 1], 0, Math.atan2(dy, d))); for (let i = 1; i <= n; i++) { const t = i / (n + 1); this.add('windbell', mat(a.x + dx * t, a.y + dy * t - .75 * 4 * t * (1 - t), a.z + dz * t, this.rnd(0, 6), this.rnd(.85, 1.5))); } }
  chime(x, z, yaw, s = 1, lift = 0, t = 0) { const m = this.put('chime', x, z, yaw, s, lift, t, t), M = this.meta.chime; M.hooks.forEach((h, i) => { const q = local(m, h); this.add('windbell', mat(q.x, q.y, q.z, i, 1.55 - i * .3)); }); this.collide({ x, z, r: .3 }); this.clear(x, z, 2); }
  boulders(list, n = 4) { const { rnd } = this; for (const [x, z, s] of list) for (let i = 0; i < n; i++) this.prop(i % 2 ? 'rock_moss_set_01' : 'rock_moss_set_02', x + rnd(-1.3, 1.3), z + rnd(-1.3, 1.3), rnd(0, 6), s * rnd(.35, .8), -.12, Math.floor(rnd(0, 7)), 2); }
  litter(list) { for (const [n, x, z, yaw = 0, s = 1.1, lift = 0] of list) { this.prop(n, x, z, yaw, s, lift); if (/barrel|crate|table|stump|pit/.test(n) && !lift) this.collide({ x, z, r: .45 * s }); if (!/nettle|rock/.test(n)) this.clear(x, z, .55); } }
  people(list) { for (const [x, z, yaw, activity, id] of list) this.spots.push({ x, z, yaw, activity, site: this.id, ...(id && { id }) }); }
  register() { const { ctx } = this; for (const l of this.lamps) l.fire = this.props.some(q => q.name === 'stone_fire_pit' && Math.hypot(q.matrix.elements[12] - l.x, q.matrix.elements[14] - l.z) < 1.5); this.solid(); (ctx.decks ??= []).push(...this.decks); for (const d of this.dirt) if (!d.foot) this.clear(d.x, d.z, Math.min(d.rx, d.rz) * .62); const c = ctx.vegetation?.clear; if (c) for (const q of this.clears) c(...q); }
  // Swaps this place's colliders for the ones that match its rooms. Physics notices by length, so an even swap adds one far away.
  solid() { const all = this.ctx.colliders ??= [], n = all.length; if (this.live) { const old = new Set(this.live); let j = 0; for (const c of all) if (!old.has(c)) all[j++] = c; all.length = j; } this.live = this.colliders.filter(c => this.shown(c)); if (this.pad) this.live.push(this.pad); all.push(...this.live); if (all.length === n) { this.pad = this.pad ? null : { x: 9e4, z: 9e4, r: .1 }; if (this.pad) { this.live.push(this.pad); all.push(this.pad); } else { all.splice(all.indexOf(this.live.pop()), 1); } } for (const e of [...this.lamps, ...this.doors]) e.off = !this.shown(e); }
  // Raises a room, or with on = false returns it to its ruin. Safe to repeat, and to call again before an earlier change has finished.
  async restore(room, on = true) { if (!(room in this.rooms)) throw new Error(`${this.id} has no ${room}`); on = !!on; if (this.rooms[room] !== on) { this.rooms[room] = on; this.solid(); } return this.rebuild(); }
  // Redraws the place until what stands matches its rooms. Calls made meanwhile share the same run; an unloaded place simply loads right later.
  rebuild() {
    const key = () => JSON.stringify(this.rooms);
    return this.changing ??= (async () => { for (;;) { await this.pending; if (this.state !== 'live' || this.drawn === key()) return; const old = this.parts; this.state = 'idle'; await this.load(); old.forEach(p => p.dispose()); } })().finally(() => { this.changing = null; });
  }
  async load() {
    if (this.state !== 'idle') return this.pending; this.state = 'loading'; this.drawn = JSON.stringify(this.rooms);
    return this.pending = (async () => {
      const { ctx, mats } = this, pick = k => this[k].filter(e => this.shown(e)), items = pick('items'), roofs = pick('roofs'), smoke = pick('smoke'), props = pick('props'), kit = await loadKit([...new Set(items.map(i => i[0]))], this.low), site = new (ctx.lite ? LiteSite : Site)(ctx, kit, mats, SWAY); for (const [k, m] of items) site.add(k, m); if (!ctx.headless) await frame();
      site.build(); const parts = [site, createDirt(ctx, mats, pick('dirt'))]; if (!ctx.headless) await frame();
      if (roofs.length) parts.push(createRoofGrass(ctx, kit, roofs)); if (smoke.length) parts.push(createSmoke(ctx, smoke)); const fires = props.filter(q => q.name === 'stone_fire_pit').map(q => { const e = q.matrix.elements; return [e[12], e[13], e[14], Math.hypot(e[0], e[1], e[2])]; }); if (fires.length) parts.push(createFires(ctx, fires)); if (!ctx.headless) await frame();
      parts.push(await createProps(ctx, this.low ? props.filter(p => !/nettle/.test(p.name)) : props)); this.parts = parts; this.state = 'live'; for (const p of parts) p.update?.(ctx.camera.position);
    })().catch(e => { console.error(`[place ${this.id}]`, e); this.state = 'failed'; });
  }
  unload() { if (this.state !== 'live') return; this.parts.forEach(p => p.dispose()); this.parts = null; this.state = 'idle'; }
  cull() { if (this.state === 'live') for (const p of this.parts) p.cull?.(); }
  update(cam) { if (this.state === 'live') for (const p of this.parts) p.update?.(cam); }
}
