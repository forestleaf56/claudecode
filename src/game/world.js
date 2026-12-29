// Furniture: derived world cache (stations, seats, queue line), placement rules, cosiness, starter layout.
import { ITEMS, footprint } from '../props/catalog.js';
import { ZONES, DOOR, WINDOWS } from '../core/layout.js';
import { ZONE_UNLOCKS } from '../data/economy.js';
import { Nav, CELL } from './nav.js';
import { clamp } from '../core/rng.js';

const QT = Math.PI / 2;
export const rotXZ = (x, z, rot) => { const r = ((rot % 4) + 4) % 4; return r === 0 ? [x, z] : r === 1 ? [z, -x] : r === 2 ? [-x, -z] : [-z, x]; };
export const FUNCTIONAL = ['register', 'display', 'sink', 'pantry'];
const solid = (d) => !d.walkable && !d.hang && !d.wall;
const band = (d) => (d.h >= 2.75 ? 1 : 0);
export const boxOf = (type, x, z, rot) => { const [w, d] = footprint(type, rot); return { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; };
const hit = (a, b) => a.x0 < b.x1 - 0.01 && a.x1 > b.x0 + 0.01 && a.z0 < b.z1 - 0.01 && a.z1 > b.z0 + 0.01;

export const STARTER = [
  // 1.5 and 2.5 stay free: the hearth burns there and must be seen from the front right
  ['pantry', 0.5, 0.5, 0], ['espresso', 3.5, 0.5, 0], ['kettle', 4.5, 0.5, 0], ['prep', 5.5, 0.5, 0], ['oven', 6.5, 0.5, 0], ['sink', 7.5, 0.5, 0],
  ['barrels', 0.5, 3.5, 0], ['counter', 1.5, 3.5, 0], ['counter', 2.5, 3.5, 0], ['display', 3.5, 3.5, 0], ['register', 4.5, 3.5, 0],
  ['table_round', 8.5, 3.5, 0, 'walnut'], ['chair_ladder', 7.5, 3.5, 1], ['chair_ladder', 9.5, 3.5, 3],
  ['table_square', 10.5, 6.5, 0], ['chair_ladder', 10.5, 5.5, 0], ['chair_ladder', 10.5, 7.5, 2],
  ['table_round', 2.5, 6.5, 0], ['chair_ladder', 1.5, 6.5, 1], ['chair_ladder', 3.5, 6.5, 3],
  ['rug_round', 8, 4, 0, 'teal'], ['rug_braid', 3, 7, 0], ['rug_mat', 5.5, 8.5, 0], ['rug_mat', 6.5, 8.5, 0],
  ['plant_fern', 0.5, 8.5, 0], ['plant_snake', 11.5, 0.5, 0], ['plant_fern', 11.5, 8.5, 0, 'teal'], ['bookcase', 8.5, 0.5, 0], ['lamp_floor', 9.5, 0.5, 0], ['easel_menu', 8.5, 8.5, 2], ['sacks', 0.5, 2.5, 0],
  ['herb_rack', 3.5, 0, 0], ['clock_round', 7.5, 0, 0], ['painting_hills', 10.5, 0, 0], ['bunting', 9, 0, 0],
];

export function installWorld(G) {
  G.nav = new Nav(); const probe = new Nav();
  const boxes = (skip) => G.s.items.filter((i) => i.uid !== skip && solid(ITEMS[i.type])).map((i) => boxOf(i.type, i.x, i.z, i.rot));
  const seen = (fl, nav, x, z) => { const c = nav.cellAt(x, z); return c >= 0 && fl[c] === 1; };
  /** nearest flooded cell centre around a box, preferring the wanted point */
  const access = (nav, fl, b, wx, wz) => {
    if (seen(fl, nav, wx, wz)) return { x: wx, z: wz }; let best = null, bd = 1e9;
    for (let x = b.x0 - 0.25; x <= b.x1 + 0.26; x += CELL) for (let z = b.z0 - 0.25; z <= b.z1 + 0.26; z += CELL) {
      const edge = x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1, corner = (x < b.x0 || x > b.x1) && (z < b.z0 || z > b.z1);
      if (!edge || corner || !seen(fl, nav, x, z)) continue; const inX = clamp(x, b.x0 + 0.2, b.x1 - 0.2), inZ = clamp(z, b.z0 + 0.2, b.z1 - 0.2);
      if (wallBetween(nav, x, z, inX, inZ)) continue; const d = Math.hypot(x - wx, z - wz); if (d < bd) { bd = d; best = { x, z }; }
    }
    return best;
  };
  const wallBetween = (nav, x, z, x2, z2) => (Math.floor(z / 9) !== Math.floor(z2 / 9) || (x > 12) !== (x2 > 12) || z > 14 !== z2 > 14 || x < 0 !== x2 < 0);
  const toWorld = (it, a) => { const [dx, dz] = rotXZ(a.x, a.z, it.rot); return { x: it.x + dx, z: it.z + dz, h: (a.rot || 0) + it.rot * QT, y: a.y }; };

  G.rebuild = () => {
    const s = G.s, nav = G.nav; nav.build(s.zones, boxes()); const fl = (G.flood = nav.flood(6, 16));
    const w = (G.world = { stations: [], byUid: new Map(), registers: [], displays: [], sinks: [], pantries: [], seats: [], tables: [], lamps: [], beds: [] });
    for (const it of s.items) {
      const d = ITEMS[it.type]; if (!d) continue; w.byUid.set(it.uid, it); const b = boxOf(it.type, it.x, it.z, it.rot), an = d.anchors || {};
      if (d.cat === 'station') {
        const wk = an.work ? toWorld(it, an.work) : { x: it.x, z: it.z + 1, h: Math.PI }, a = access(nav, fl, b, wk.x, wk.z), rec = { uid: it.uid, type: it.type, id: d.station, x: it.x, z: it.z, speed: d.speed || 1, slots: d.slots || 1, tier: d.tier || 1, work: a && { ...a, h: Math.atan2(it.x - a.x, it.z - a.z) }, ok: !!a };
        if (d.station === 'register') { const q = an.queue ? toWorld(it, an.queue) : { x: it.x, z: it.z + 1 }, qa = access(nav, fl, b, q.x, q.z); rec.front = qa && { ...qa, h: Math.atan2(it.x - qa.x, it.z - qa.z) }; rec.ok = !!(a && qa); w.registers.push(rec); }
        else if (d.station === 'display') { rec.cap = (d.surface || 6) * (d.tier || 1); w.displays.push(rec); } else if (d.station === 'sink') w.sinks.push(rec); else if (d.station === 'pantry') w.pantries.push(rec); else w.stations.push(rec);
      }
      if (d.places || (d.cat === 'counter' && d.surface)) w.tables.push({ uid: it.uid, b, x: it.x, z: it.z, y: d.h && d.h < 1 ? d.h : 0.74 });
      if (d.light) { const [dx, dz] = d.wall ? rotXZ(0, 0.3, it.rot) : [0, 0]; w.lamps.push({ x: it.x + dx, y: d.hang ? 2.2 : d.wall ? 2 : Math.min(2, (d.h || 1.5) * 0.85), z: it.z + dz, uid: it.uid }); }
      if (d.cat === 'pet') w.beds.push({ uid: it.uid, x: it.x, z: it.z, type: it.type, y: { cat_tree: 1.1, cat_bed: 0.12, dog_bed: 0.12 }[it.type] });
    }
    const old = G.seatMap || new Map(); G.seatMap = new Map();
    for (const it of s.items) {
      const d = ITEMS[it.type]; if (!d?.seats) continue; const list = d.anchors?.seat || [{ x: 0, y: 0.45, z: 0, rot: 0 }], b = boxOf(it.type, it.x, it.z, it.rot);
      list.forEach((a, i) => {
        const p = toWorld(it, a), fx = Math.sin(p.h), fz = Math.cos(p.h); let tb = null, bx = 0, bz = 0;
        if (d.places) tb = w.tables.find((t) => t.uid === it.uid); else for (const [ox, oz] of [[fx, fz], [fx * 1.3, fz * 1.3]]) { tb ||= w.tables.find((t) => t.uid !== it.uid && p.x + ox * 0.75 > t.b.x0 - 0.01 && p.x + ox * 0.75 < t.b.x1 + 0.01 && p.z + oz * 0.75 > t.b.z0 - 0.01 && p.z + oz * 0.75 < t.b.z1 + 0.01); }
        if (tb) { bx = clamp(p.x + fx * 0.72, tb.b.x0 + 0.24, tb.b.x1 - 0.24); bz = clamp(p.z + fz * 0.72, tb.b.z0 + 0.24, tb.b.z1 - 0.24); if (d.places) { bx = p.x + fx * 0.45; bz = p.z + fz * 0.45; } }
        const ap = access(nav, fl, b, p.x, p.z), key = it.uid + ':' + i, prev = old.get(key);
        const seat = { key, uid: it.uid, i, x: p.x, z: p.z, y: a.y ?? 0.45, h: p.h, table: tb?.uid || null, tx: bx, tz: bz, ty: tb?.y || 0, ap, ok: !!ap, comfy: d.cozy || 0, who: prev?.who || null, dish: prev?.dish || null };
        if (!seat.ok && seat.who) { G.standUp?.(seat.who); }
        w.seats.push(seat); G.seatMap.set(key, seat);
      });
    }
    for (const [k, o] of old) if (!G.seatMap.has(k) && o.who) G.seatLost?.(o.who); // furniture moved from under someone
    w.queueLines = w.registers.filter((r) => r.ok).map((r) => ({ reg: r, slots: queueSlots(r) }));
    G.freeTrapped(); G.computeCozy(); G.worldChanged?.(); G.emit('dirty:items', {});
  };
  /** furniture set down around someone must never wall them in: they step out to the nearest reachable floor */
  G.freeTrapped = () => {
    const nav = G.nav, fl = G.flood, E = G.entities; for (const e of [E?.hero, ...(E?.staff || [])]) {
      if (!e || e.sit) continue; const c = nav.cellAt(e.x, e.z); if (c >= 0 && fl[c]) continue; let best = -1, bd = 1e9;
      for (let i = 0; i < fl.length; i++) if (fl[i]) { const d = Math.hypot(nav.px(i) - e.x, nav.pz(i) - e.z); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { e.x = nav.px(best); e.z = nav.pz(best); e.path = null; }
    }
  };
  const queueSlots = (r) => {
    const nav = G.nav, out = [{ x: r.front.x, z: r.front.z }], path = nav.path(r.front.x, r.front.z, DOOR.x, DOOR.z - 0.6) || []; let px = r.front.x, pz = r.front.z, need = 0.78;
    for (const p of path) { let L = Math.hypot(p.x - px, p.z - pz); while (L >= need && out.length < 12) { const t = need / L; px += (p.x - px) * t; pz += (p.z - pz) * t; out.push({ x: px, z: pz }); L -= need; need = 0.78; } need -= L; px = p.x; pz = p.z; }
    return out;
  };

  G.computeCozy = () => {
    const n = {}, cats = new Set(), sets = {}; let pts = 0, plants = 0, lights = 0;
    for (const it of G.s.items) {
      const d = ITEMS[it.type], base = d.base || it.type, k = (n[base] = (n[base] || 0) + 1); pts += (d.cozy || 0) * Math.max(0.12, (d.cat === 'seat' || d.cat === 'table' || d.cat === 'counter' ? 0.86 : 0.62) ** (k - 1)); cats.add(d.cat);
      if (d.cat === 'plant') plants++; if (d.light) lights++; if (['table', 'seat', 'counter', 'station'].includes(d.cat)) { const st = it.style || d.styles[0]?.id; sets[st] = (sets[st] || 0) + 1; }
    }
    const variety = Object.keys(n).length * 0.5, catBonus = cats.size, set = Object.values(sets).filter((c) => c >= 5).length * 4, green = plants >= 4 ? 4 : 0, glow = lights >= 4 ? 4 : 0;
    const pets = G.s.pets.length * 5, extra = G.eff('cozy'), dirt = Math.min(10, (G.dirt?.length || 0) * 1.0 + (G.world?.seats.filter((q) => q.dish?.dirty).length || 0) * 0.7);
    const raw = Math.round(pts + variety + catBonus + set + green + glow + pets + extra), cozy = Math.max(0, Math.round(raw - dirt));
    G.cozyParts = { items: Math.round(pts), variety: Math.round(variety + catBonus), sets: set, green, glow, pets, bonus: Math.round(extra), dirt: -Math.round(dirt) };
    G.cozyRaw = raw; G.cozy = cozy; G.cozyNorm = 1 - Math.exp(-cozy / 220); G.statMax('cozy', raw); // 0..1, about 0.2 at the start, 0.9 for a lavish café
    return cozy;
  };

  G.snap = (type, x, z, rot = 0) => {
    const d = ITEMS[type]; if (!d) return { x, z, rot }; const near = (v, size) => (Math.round(size) % 2 ? Math.floor(v) + 0.5 : Math.round(v));
    if (d.wall) { const w = Math.round(d.size[0]); return x < z || (rot % 2 && x < 3) ? { x: 0, z: clamp(near(z, w), w / 2, 9 - w / 2), rot: 1 } : { x: clamp(near(x, w), w / 2, 12 - w / 2), z: 0, rot: 0 }; }
    const [w, dd] = footprint(type, rot); return { x: near(x, w), z: near(z, dd), rot };
  };
  G.canPlace = (type, x, z, rot = 0, ignore) => {
    const d = ITEMS[type], no = (reason) => ({ ok: false, reason }); if (!d) return no('Unknown item'); if (![x, z, rot].every(Number.isFinite)) return no('Pick a spot'); rot = ((Math.round(rot) % 4) + 4) % 4;
    const others = G.s.items.filter((i) => i.uid !== ignore);
    if (d.wall) {
      const w = Math.round(d.size[0]), along = rot === 0 ? x : z, max = rot === 0 ? 12 : 9; if (rot > 1) return no('Hangs on the north or west wall');
      if (Math.abs(rot === 0 ? z : x) > 0.01) return no('Needs a wall'); if (along - w / 2 < -0.01 || along + w / 2 > max + 0.01) return no('Off the end of the wall');
      for (const o of others) { const q = ITEMS[o.type]; if (!q.wall || o.rot !== rot || band(q) !== band(d)) continue; const a2 = rot === 0 ? o.x : o.z; if (Math.abs(a2 - along) < (w + Math.round(q.size[0])) / 2 - 0.01) return no(`${q.name} already hangs here`); }
      if (!band(d) && WINDOWS[rot === 0 ? 'north' : 'west'].some(([u, l]) => Math.abs(u - along) < (w + l) / 2 - 0.01)) return no('That would cover the window'); // garlands hang above the curtains
      return { ok: true };
    }
    const b = boxOf(type, x, z, rot); if (Math.abs(b.x0 - Math.round(b.x0)) > 0.01 || Math.abs(b.z0 - Math.round(b.z0)) > 0.01) return no('Line it up with the grid');
    const zone = Object.keys(ZONES).find((k) => { const q = ZONES[k]; return b.x0 >= q.x0 - 0.01 && b.x1 <= q.x1 + 0.01 && b.z0 >= q.z0 - 0.01 && b.z1 <= q.z1 + 0.01; });
    if (!zone) return no('Outside the café'); if (!G.s.zones[zone]) return no(`${ZONE_UNLOCKS[zone]?.name || 'This area'} is not open yet`); if (zone === 'garden') return no('The garden beds need this space');
    if (d.hang && zone === 'terrace') return no('Needs a ceiling');
    for (const o of others) { const q = ITEMS[o.type]; if (q.wall) continue; const layer = (i) => (i.hang ? 2 : i.walkable ? 1 : 0); if (layer(q) !== layer(d)) continue; if (hit(b, boxOf(o.type, o.x, o.z, o.rot))) return no(`${q.name} is in the way`); }
    if (!solid(d)) return { ok: true };
    if (hit(b, { x0: 5, x1: 7, z0: 8, z1: 14 })) return no('Keep the doorway clear');
    probe.build(G.s.zones, [...boxes(ignore), b]); const fl = probe.flood(6, 16);
    if (!seen(fl, probe, 6.25, 8.25)) return no('That would block the way in');
    const ends = (it) => { const q = ITEMS[it.type], bb = boxOf(it.type, it.x, it.z, it.rot), an = q.anchors || {}, need = []; if (q.station === 'register') { const f = toWorld(it, an.queue || { x: 0, z: 1 }); need.push([bb, f.x, f.z]); } if (q.cat === 'station') { const f = toWorld(it, an.work || { x: 0, z: 1 }); need.push([bb, f.x, f.z]); } else if (q.seats) need.push([bb, it.x, it.z]); return need; };
    for (const [bb, wx, wz] of ends({ type, x, z, rot })) if (!access(probe, fl, bb, wx, wz)) return no(d.seats ? 'Nobody could reach that seat' : 'Nobody could reach it there');
    for (const it of others) { if (!solid(ITEMS[it.type])) continue; for (const [bb, wx, wz] of ends(it)) if (!access(probe, fl, bb, wx, wz) && access(G.nav, G.flood, bb, wx, wz)) return no(`That would shut off the ${ITEMS[it.type].name}`); }
    return { ok: true };
  };
  G.addStarter = () => { for (const [type, x, z, rot, style] of STARTER) if (ITEMS[type]) G.s.items.push({ uid: G.uid(), type, x, z, rot, style: style || ITEMS[type].styles[0]?.id || 'default', ...(ITEMS[type].wall ? { wall: true } : {}) }); };
}
