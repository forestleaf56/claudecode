// The undercroft of Nether Sallow as plain data: rooms, floors, gates, lamps and bells. No rendering here, so tests can read it.
// Metres from the way in: x runs in under the parish (east), z is south, y is up from the doorstep. ORIGIN puts it on the map.
// The rooms lie side by side and never over each other, so one height per point is enough for everybody's footing.
export const ORIGIN = [-423, 20, 585.6];
const { min, max, abs, hypot } = Math, T8 = Math.SQRT1_2;
const box = (x0, x1, z0, z1) => (x, z) => { const a = max(x0 - x, x - x1), b = max(z0 - z, z - z1); return a > 0 && b > 0 ? hypot(a, b) : max(a, b); };
const oct = (cx, cz, r) => (x, z) => { const a = abs(x - cx), b = abs(z - cz); return max(a, b, (a + b) * T8) - r; };
const disc = (cx, cz, r) => (x, z) => hypot(x - cx, z - cz) - r;
const way = (ax, az, bx, bz, r) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; return (x, z) => { const t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / l)); return hypot(x - ax - dx * t, z - az - dz * t) - r; }; };
const ramp = (v, a, b, ya, yb) => { const t = min(1, max(0, (v - a) / (b - a))); return ya + (yb - ya) * t; };
export const HUB = [36, 0], BREATH = [68, -28.5, 12.5], NECK = { s: [41.9, -6], a: [44.2, -8.3], b: [59, -20.9] }; NECK.len = hypot(NECK.b[0] - NECK.a[0], NECK.b[1] - NECK.a[1]); NECK.d = [(NECK.b[0] - NECK.a[0]) / NECK.len, (NECK.b[1] - NECK.a[1]) / NECK.len]; NECK.yaw = Math.atan2(-NECK.d[1], NECK.d[0]);
const along = (x, z) => (x - NECK.a[0]) * NECK.d[0] + (z - NECK.a[1]) * NECK.d[1];
const basin = oct(...HUB, 9.7), hubStair = box(25.5, 31.8, -1.7, 1.7), pit = box(31.6, 40.4, -27, -20), neck = way(...NECK.a, ...NECK.b, 1.4), cut = way(...NECK.s, ...NECK.a, 1.4), gallery = box(57.5, 70.5, 3.4, 6.5);
// Corridors come first: where a corridor runs into a room, its floor and the room's agree.
export const regions = [
  { id: 'throat', chunk: 'throat', body: 'main', sd: box(0.4, 12.2, -1.45, 1.45), y: x => ramp(x, 2.2, 11.6, 0, -2.4) },
  { id: 'landing', chunk: 'throat', body: 'main', sd: box(12, 19.6, -3.9, 3.9), y: () => -2.4 },
  { id: 'hallIn', chunk: 'throat', body: 'main', sd: box(19.4, 24.2, -1.35, 1.35), y: x => ramp(x, 20.6, 23.2, -2.4, -3) },
  { id: 'hallN', chunk: 'lamp', body: 'main', sd: box(34.7, 37.3, -17.4, -12.2), y: () => -3 },
  { id: 'hallE', chunk: 'shaft', body: 'main', sd: box(44.4, 58.3, -1.35, 1.35), y: x => ramp(x, 48.4, 50.6, -6, -5.2) },
  { id: 'hallS', chunk: 'beds', body: 'shaft', sd: box(62.7, 65.3, 5.8, 10.3), y: () => -1.2 },
  { id: 'hallW', chunk: 'beds', body: 'main', sd: box(34.8, 50.3, 13.8, 16.2), y: x => ramp(x, 47.6, 39.6, -1.2, -3) },
  { id: 'hallW2', chunk: 'beds', body: 'main', sd: box(34.8, 37.2, 12.2, 15), y: () => -3 },
  { id: 'neck', chunk: 'breath', body: 'main', sd: (x, z) => min(neck(x, z), cut(x, z)), y: (x, z) => ramp(along(x, z), 3, 14.5, -6, -8.6) },
  { id: 'back', chunk: 'breath', body: 'main', sd: box(42.8, 56.6, -26.4, -23.6), y: x => ramp(x, 44.4, 55, -3, -8.6) },
  { id: 'hub', chunk: 'hub', body: 'main', sd: oct(...HUB, 12.5), y: (x, z) => basin(x, z) > 0 ? -3 : hubStair(x, z) < 0 ? ramp(x, 26.3, 31.6, -3, -6) : -6 },
  { id: 'lamp', chunk: 'lamp', body: 'main', sd: box(29, 43, -30, -17), y: (x, z) => pit(x, z) < 0 ? -3.5 : -3 },
  { id: 'alcove', chunk: 'lamp', body: 'main', sd: box(34.6, 37.4, -33.2, -29.8), y: () => -3 },
  { id: 'shaft', chunk: 'shaft', body: 'shaft', sd: box(58, 70, -6, 6), y: (x, z) => gallery(x, z) < 0 ? -1.2 : -5.2 },
  { id: 'beds', chunk: 'beds', body: 'main', sd: box(50, 70, 10, 20), y: () => -1.2 },
  { id: 'breath', chunk: 'breath', body: 'breath', sd: disc(...BREATH), y: (x, z) => hypot(x - BREATH[0], z - BREATH[1]) > 8.6 ? -8.6 : -8.95 },
];
// Doorways as volumes of their own, so that nobody is pushed back where one room only just touches the next.
const doors = [[10.5, 13.5, -1.45, 1.45], [18.4, 20.6, -1.35, 1.35], [22.5, 25.2, -1.35, 1.35], [34.7, 37.3, -13.4, -10.8], [34.7, 37.3, -18.2, -16], [34.6, 37.4, -31, -28.8], [41.5, 44.2, -26.4, -23.6], [54.4, 58, -26.4, -23.6], [56.8, 59.6, -1.35, 1.35], [62.7, 65.3, 4.6, 7.4], [62.7, 65.3, 9, 11.3], [48.8, 51.4, 13.8, 16.2], [34.8, 37.2, 11.2, 13.5]].map(b => box(...b));
export const region = Object.fromEntries(regions.map(r => [r.id, r]));
// The great pool's ledge is cut through where the two lower ways leave it.
// Raised ground that cannot be walked up from below, only stepped down from: [region, what is raised, its height].
export const raised = [[(x, z) => max(-basin(x, z), region.hub.sd(x, z), -region.hallE.sd(x, z), -region.neck.sd(x, z)), -3, 'hub'], [hubStair, x => ramp(x, 26.3, 31.6, -3, -6), 'hub'], [(x, z) => max(gallery(x, z), region.shaft.sd(x, z)), -1.2, 'shaft'], [disc(...HUB, 1.75), -5.35, 'hub']];
export const pillars = [
  ...[[31.2, -27.4], [40.8, -27.4], [31.2, -19.6], [40.8, -19.6]].map(([x, z]) => ({ x, z, r: 0.52, room: 'lamp', y: -3, top: 0.1 })),
  ...[55, 60, 65].flatMap(x => [13.1, 16.9].map(z => ({ x, z, r: 0.45, room: 'beds', y: -1.2, top: 1.4 }))),
  { x: HUB[0], z: HUB[1], r: 1.75, room: 'hub', y: -6, top: -5.35, plinth: true },
];
export const regionAt = (x, z) => { let best = null, bd = 1e9; for (const r of regions) { const d = r.sd(x, z); if (d <= 0) return r; if (d < bd) { bd = d; best = r; } } return best; };
export const floorAt = (x, z) => { const y = regionAt(x, z).y(x, z); for (const p of pillars) if (p.plinth && hypot(x - p.x, z - p.z) < p.r) return max(y, p.top); return y; };
/** Below zero inside the rooms: metres to the nearest wall or pillar. */
export const solidAt = (x, z) => { let d = 1e9; for (const r of regions) { const v = r.sd(x, z); if (v < d) d = v; } for (const f of doors) { const v = f(x, z); if (v < d) d = v; } for (const p of pillars) { if (p.plinth) continue; const v = p.r - hypot(x - p.x, z - p.z); if (v > d) d = v; } return d; };
// Height of the vault, for the camera and the lamplight.
export const roofs = { throat: x => ramp(x, 2, 11.6, 2.5, 0.95), landing: 1.5, hallIn: 0, hallN: 0, hallE: x => x < 48.4 ? 3.75 : ramp(x, 48.4, 50.6, -2.95, -2.3), hallS: 1.6, hallW: x => ramp(x, 47.6, 39.6, 1.7, 0), hallW2: 0, neck: (x, z) => along(x, z) < 0.9 ? 3.75 : ramp(along(x, z), 3, 14.5, -3, -5.6), back: x => ramp(x, 44.4, 55, 0.35, -5.15), hub: 2.6, alcove: 0, lamp: 1.7, shaft: 3.6, beds: 2.6, breath: -4.4 };
// The wall ends and the vault begins at `roofs`; `rise` is how far the vault climbs from there.
export const rise = { throat: 1.1, landing: 1.5, hallIn: 1, hallN: 1, hallE: 1, hallS: 1, hallW: 1, hallW2: 1, neck: 1, back: 1, alcove: 1, hub: 3.6, lamp: 2.1, shaft: 1.8, beds: 1.7, breath: 8 };
export const narrow = new Set(['throat', 'hallIn', 'hallN', 'hallE', 'hallS', 'hallW', 'hallW2', 'neck', 'back', 'alcove']); // their vaults start a metre lower
const heads = [...doors, box(47.6, 49.6, -1.35, 1.35), (x, z) => max(abs(along(x, z) - 0.9) - 0.9, neck(x, z))]; // where the way is no higher than its arch
export const roofAt = (x, z) => { const r = regionAt(x, z), t = roofs[r.id]; for (const f of heads) if (f(x, z) < 0) return r.y(x, z) + 2.72; const y = typeof t === 'function' ? t(x, z) : t; if (!narrow.has(r.id)) return y; const u = max(0, 1 + r.sd(x, z) / 1.35); return y - 1.15 + 1.35 * Math.sqrt(max(0, 1 - u ** 2.4)); };
// ---- water. Main: the pool under the great bell and everything joined to it. Shaft and breath have their own.
export const LEVEL = { high: -3.32, mid: -5.45, low: -6.6, shaftDry: -5.32, shaftHalf: -4.3, shaftFull: -1.55, breathDry: -8.72, breathFull: -8.15 };
// The wheel in the shaft lifts the water out again until something slows it, or until it stands so deep that it cannot turn.
export const WHEEL = { x: 69.2, y: -2.9, z: -1.2, r: 2.1, drowned: -2.35 };
// ---- things that open. half: [along x, along z] before turning.
export const gates = [
  { id: 'grate', kind: 'grate', x: 19.9, z: 0, yaw: 0, w: 2.7, y: -2.4, h: 2.7 },
  { id: 'roots', kind: 'roots', x: 36, z: -15, yaw: Math.PI / 2, w: 2.6, y: -3, h: 2.8 },
  { id: 'cell', kind: 'grate', x: 36, z: -30.3, yaw: Math.PI / 2, w: 2.8, y: -3, h: 2.7 },
  { id: 'fall1', kind: 'slab', x: 51.8, z: 0, yaw: 0, w: 2.7, y: -5.2, h: 2.7 },
  { id: 'fall2', kind: 'slab', x: 55.2, z: 0, yaw: 0, w: 2.7, y: -5.2, h: 2.7 },
  { id: 'shut', kind: 'slab', x: 57.7, z: 0, yaw: 0, w: 2.7, y: -5.2, h: 2.7 },
  { id: 'south', kind: 'grate', x: 36, z: 13.2, yaw: Math.PI / 2, w: 2.4, y: -3, h: 2.7 },
  { id: 'float', kind: 'slab', x: NECK.a[0] + NECK.d[0] * 1.6, z: NECK.a[1] + NECK.d[1] * 1.6, yaw: NECK.yaw, w: 2.8, y: -6, h: 2.8 },
  { id: 'hold', kind: 'bars', x: NECK.b[0] - NECK.d[0] * 0.6, z: NECK.b[1] - NECK.d[1] * 0.6, yaw: NECK.yaw, w: 2.8, y: -8.6, h: 2.8 },
  { id: 'door', kind: 'door', x: 55.1, z: -25, yaw: 0, w: 2.8, y: -8.6, h: 2.8 },
  { id: 'panel', kind: 'panel', x: 43.4, z: -25, yaw: 0, w: 2.8, y: -3, h: 2.8 },
];
// ---- light. A key is a switch; each chunk of rooms may be lit by four of them.
const W = 0xffc48c, D = 0xffd6a8;
const ring = (n, r, y, key, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return { x: BREATH[0] + Math.cos(a) * r, z: BREATH[1] + Math.sin(a) * r, y, key: key(i), kind: 'stand', c: W, i: 9 }; });
export const lamps = [
  { key: 'mouth', kind: 'sky', x: 0.7, y: 2.1, z: 0, i: 9 },
  { key: 'landing', kind: 'hang', x: 15.8, y: 0.1, z: 0, c: W, i: 8 },
  { key: 'step', kind: 'niche', x: 7.6, y: 0.2, z: -1.25, c: W, i: 2.4 },
  { key: 'eye', kind: 'sky', x: 36, y: 6.4, z: 0, i: 34 },
  { key: 'hubA', kind: 'stand', x: 25.2, y: -1.25, z: 3.6, c: W, i: 9 }, { key: 'hubA', kind: 'stand', x: 25.2, y: -1.25, z: -3.6, c: W, i: 9 },
  { key: 'hubB', kind: 'stand', x: 32.4, y: -1.25, z: -10.9, c: W, i: 9 }, { key: 'hubB', kind: 'stand', x: 39.6, y: -1.25, z: -10.9, c: W, i: 9 },
  { key: 'hubC', kind: 'stand', x: 46.9, y: -1.25, z: 3.6, c: W, i: 9 }, { key: 'hubC', kind: 'stand', x: 46.9, y: -1.25, z: -3.6, c: W, i: 9 }, { key: 'hubC', kind: 'stand', x: 32.4, y: -1.25, z: 10.9, c: W, i: 9 }, { key: 'hubC', kind: 'stand', x: 39.6, y: -1.25, z: 10.9, c: W, i: 9 },
  { key: 'bowl1', kind: 'bowl', x: 30.6, y: -1.7, z: -23.5, c: W, i: 13 }, { key: 'bowl2', kind: 'bowl', x: 41.4, y: -1.7, z: -21.6, c: W, i: 13 }, { key: 'bowl3', kind: 'bowl', x: 39.2, y: -1.7, z: -28.6, c: W, i: 13 }, // dark until Ember finds them
  { key: 'watch', kind: 'niche', x: 36, y: -0.9, z: -32.95, c: D, i: 2.6 }, 
  { key: 'race', kind: 'niche', x: 53.5, y: -3.5, z: -1.2, c: W, i: 2.4 }, { key: 'race', kind: 'niche', x: 49.6, y: -3.6, z: 1.2, c: W, i: 2.4 },
  { key: 'shaftA', kind: 'hang', x: 61, y: 1.2, z: 1.6, c: W, i: 11 }, { key: 'shaftB', kind: 'niche', x: 64, y: -2.8, z: -5.7, c: D, i: 4 },
  { key: 'bedsA', kind: 'hang', x: 57.5, y: 0.75, z: 15, c: W, i: 6 }, { key: 'bedsA', kind: 'hang', x: 64, y: 0.75, z: 11.6, c: W, i: 5 }, { key: 'bedsB', kind: 'niche', x: 42.5, y: -0.3, z: 14, c: W, i: 2.4 },
  { key: 'bedsC', kind: 'niche', x: 69.7, y: 0.5, z: 15, c: D, i: 3 },
  ...ring(6, 10.7, -6.85, i => i % 2 ? 'ringA' : 'ringB', 0.52), 
  { key: 'nine', kind: 'nine', x: 57.2, y: -8.0, z: -28.6, c: D, i: 3.4 },
];
export const chunkKeys = { throat: ['mouth', 'landing', 'step', 'hubA'], hub: ['eye', 'hubA', 'hubB', 'hubC'], lamp: ['bowl1', 'bowl2', 'bowl3', 'watch'], shaft: ['race', 'shaftA', 'shaftB', 'hubC'], beds: ['bedsA', 'bedsB', 'bedsC', 'hubC'], breath: ['ringA', 'ringB', 'nine', 'hubC'] };
// ---- bells that answer the Toll. The great bell has no tongue, and does not answer until it has one.
export const bells = [
  { id: 'latch', x: 18.6, y: -0.5, z: -2.6, s: 0.42, hang: 1.5 },
  { id: 'sluice', x: 36, y: -1.05, z: -31.8, s: 0.5, hang: 1.4 },
  { id: 'race', x: 64, y: -3.1, z: -4.9, s: 0.5, hang: 1.2 },
  { id: 'first', x: 52.2, y: 0.55, z: 18.2, s: 0.55, hang: 2.0 }, { id: 'second', x: 67.8, y: 0.55, z: 18.2, s: 0.55, hang: 2.0 },
  { id: 'north', x: 68, y: -6.0, z: -36, s: 0.75, hang: 0.4 }, { id: 'east', x: 74.5, y: -6.0, z: -24.8, s: 0.75, hang: 0.4 }, { id: 'west', x: 61.5, y: -6.0, z: -24.4, s: 0.75, hang: 0.4 },
  { id: 'great', x: 36, y: -1.9, z: 0, s: 1.55, hang: 4.5 },
];
export const bell = Object.fromEntries(bells.map(b => [b.id, b]));
// Where she wakes after a death, by how far she has come.
export const rests = [[14.4, 0, Math.PI / 2], [36, -13.2, Math.PI], [36, -13.6, Math.PI], [49.2, 0, Math.PI / 2], [64, 8.4, 0], [64, 8.4, 0], [47.4, -11, 2.3], [36, 9.9, 0], [36, 9.9, 0]];
export const BOUNDS = [-1, 82, -42, 21.5];
