import test from 'node:test'; import assert from 'node:assert/strict'; import { finite } from './checks.mjs'; import { createGame } from '../src/game/index.js'; import { bus } from '../src/core/bus.js';
const make = (seed = 3) => { const g = createGame({ bus }); g.newGame({ seed }); return g; };
test('every action survives nonsense without throwing or corrupting the save', () => {
  const junk = [undefined, null, NaN, Infinity, -1, 1e9, '', 'nope', '__proto__', 'constructor', {}, [], { id: 'x', kind: 'station' }, true], g = make(); let n = 0;
  for (const phase of ['prep', 'open']) { if (phase === 'open') { while (g.scene) g.act.endDialogue(); g.act.openCafe(); } for (const [name, f] of Object.entries(g.act)) { if (name === 'newGame') continue; for (const a of junk) for (const b of [undefined, NaN, -5, 'x', {}]) { let r; try { r = f(a, b, a, b); } catch (e) { assert.fail(`act.${name}(${String(typeof a === 'object' ? JSON.stringify(a) : a)}, ${String(b)}) threw ${e.stack}`); } if (r && typeof r === 'object' && 'ok' in r) assert.equal(typeof r.ok, 'boolean', name); n++; } } for (let i = 0; i < 100; i++) g.update(0.1); finite(g.state); assert.ok(g.state.money >= 0 && g.state.gems >= 0); }
  assert.ok(n > 1000);
});
test('placement: starter layout is valid, overlaps and outside are refused, stations stay reachable', () => {
  const g = make(); for (const it of g.state.items) { const c = g.canPlace(it.type, it.x, it.z, it.rot, it.uid); assert.ok(c.ok, `${it.type}: ${c.reason}`); } const t = g.state.items.find((i) => i.type.startsWith('table')); assert.equal(g.canPlace(t.type, t.x, t.z, 0).ok, false); assert.equal(g.canPlace(t.type, 60, 60, 0).ok, false); assert.equal(g.canPlace(t.type, NaN, 2, 0).ok, false); assert.ok(g.canPlace(t.type, t.x, t.z, 0).reason);
  assert.ok(g.seats.length >= 4 && g.seats.every((s) => s.ok)); assert.ok(g.world.stations.length >= 3);
});
test('tapping a table clears its plates', () => {
  const g = make(); const run = (n) => { for (let i = 0; i < n; i++) { while (g.scene) g.act.endDialogue(); g.update(0.1); } }; run(3);   const s = g.seats.find((k) => k.table); s.dish = { serves: [{ recipe: 'hollowCoffee', left: 0 }], dirty: true }; g.act.interact({ kind: 'item', id: s.table, uid: s.table, x: s.tx, z: s.tz }); run(80); assert.equal(s.dish, null);
});
test('someone standing on the exact spot never keeps a guest from arriving', () => {
  const g = make(), G = g._G, h = g.entities.hero; let done = false; h.x = 5.75; h.z = 8.25; const e = G.agent({ kind: 'customer', x: 6, z: 11 }); G.walk(e, 5.7, 8.35, () => { done = true; }); for (let i = 0; i < 300 && !done; i++) { G.moveAgent(e, 0.05); G.separate([e, h], 0.05); } assert.ok(done, `still at ${e.x},${e.z}`);
});
test('a new season waits for the night, other days turn at once', () => {
  const g = make(), t = g.state.time; for (const day of [5, 14]) { t.day = day; t.season = 0; t.phase = 'evening'; while (g.scene) g.act.endDialogue(); assert.ok(g.act.nextDay().ok); assert.equal(t.day, day === 5 ? 6 : 14); for (let i = 0; i < 20; i++) { g.update(0.05); while (g.scene) g.act.endDialogue(); } } assert.equal(t.day, 15); assert.equal(t.season, 1);
});
const calm = (g) => { while (g.scene) g.act.endDialogue(); };
test('day one: the tutorial chains by itself and the first guest is ready to order within 12 s', () => {
  const g = make(), t = g.state.quests, step = (n, f) => { for (let i = 0; i < n; i++) { calm(g); g.update(0.05); if (f?.()) return i * 0.05; } return Infinity; }; step(10); assert.ok(!t.done.includes('m01'), 'm01 is not done on arrival');
  const m = g.world.stations.find((s) => s.id === 'espresso'); g.act.moveTo(m.work.x, m.work.z); step(200, () => t.done.includes('m01')); assert.ok(t.done.includes('m01')); assert.ok(t.active.some((q) => q.id === 'm02')); calm(g); assert.ok(g.act.openCafe().ok);
  const wait = step(600, () => g.entities.customers.some((e) => e.bubble?.kind === 'order')); assert.ok(wait <= 12.5, `first order after ${wait} s`); const e = g.entities.customers.find((q) => q.state === 'ordering');
  assert.ok(g.act.interact({ kind: 'customer', id: e.id, x: e.x, z: e.z }).ok); step(200, () => e.state === 'waiting'); assert.equal(e.state, 'waiting', 'the order is taken on arrival'); assert.ok(Math.hypot(g.entities.hero.x - e.x, g.entities.hero.z - e.z) > 0.45, 'hero stands beside the guest');
});
test('tapping a queued guest: the hero goes behind the till, waits and takes the order', () => {
  let g, G, e = null; for (let seed = 1; seed <= 8 && !e; seed++) { // whether anyone queues on the first morning is up to chance
    g = make(seed); G = g._G; for (let i = 0; i < 5; i++) { g.update(0.05); calm(g); } g.act.openCafe(); for (let i = 0; i < 6000 && !e; i++) { calm(g); g.update(0.05); e = [...G.queues.values()].flat()[0]?.m[0]; } } assert.ok(e, 'someone queues');
  const r = g.act.interact({ kind: 'customer', id: e.id, x: e.x, z: e.z }); assert.ok(r.ok, r.reason); let near = 9; for (let i = 0; i < 500 && !e.wants.length; i++) { calm(g); g.update(0.05); near = Math.min(near, Math.hypot(g.entities.hero.x - e.x, g.entities.hero.z - e.z)); } assert.ok(e.wants.length, 'order taken without a second press'); assert.ok(near > 0.6, `hero kept ${near} m away`);
});
test('furniture set down around the hero never walls them in', () => {
  const g = make(), G = g._G, h = g.entities.hero; while (g.scene) g.act.endDialogue(); h.x = 1.25; h.z = 8.75; assert.ok(G.flood[G.nav.cellAt(h.x, h.z)], 'starts on open floor');
  for (const [type, x, z] of [['plant_fern', 2.5, 8.5], ['plant_fern', 1.5, 7.5]]) { g.state.items.push({ uid: G.uid(), type, x, z, rot: 0, style: 'default' }); G.rebuild(); }
  assert.ok(G.flood[G.nav.cellAt(h.x, h.z)], `trapped at ${h.x},${h.z}`); assert.ok(g.act.moveTo(6, 4.5).ok);
});
test('people who stop on the same spot step apart, the hero is never pushed', () => {
  const g = make(), G = g._G, a = G.agent({ kind: 'staff', x: 6, z: 4.4 }), b = G.agent({ kind: 'customer', x: 6, z: 4.4 }), h = { ...g.entities.hero, x: 6, z: 4.4, sit: null, slide: null, path: null };
  for (let i = 0; i < 120; i++) G.separate([a, b, h], 0.05); const far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  assert.ok(far(a, b) > 0.35 && far(a, h) > 0.35 && far(b, h) > 0.35, [far(a, b), far(a, h), far(b, h)].join(' ')); assert.deepEqual([h.x, h.z], [6, 4.4]); for (const e of [a, b]) assert.ok(G.nav.walkable(e.x, e.z), 'still on open floor');
});
test('pictures and shelves keep the windows clear, garlands may hang above them', async () => {
  const G = make()._G, { WINDOWS } = await import('../src/core/layout.js'), hall = (await import('node:fs')).readFileSync(new URL('../src/world/hall.js', import.meta.url), 'utf8'); G.s.items = [];
  for (const [side, key] of [['north', 'NW'], ['west', 'WW']]) assert.deepEqual([...hall.match(new RegExp(`\\b${key} = \\[(.*?)\\]`))[1].matchAll(/u: ([\d.]+), w: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]), WINDOWS[side], 'the rules know where the hall has its windows');
  assert.equal(G.canPlace('painting_hills', 4.5, 0, 0).reason, 'That would cover the window'); assert.equal(G.canPlace('shelf_jars', 0, 7.5, 1).ok, false);
  assert.ok(G.canPlace('painting_hills', 7.5, 0, 0).ok); assert.ok(G.canPlace('painting_hills', 0, 4.5, 1).ok); assert.ok(G.canPlace('bunting', 9, 0, 0).ok);
  const free = (type) => { const w = 1; let n = 0; for (let x = w / 2; x <= 12 - w / 2; x++) n += G.canPlace(type, x, 0, 0).ok; for (let z = w / 2; z <= 9 - w / 2; z++) n += G.canPlace(type, 0, z, 1).ok; return n; }; assert.ok(free('painting_hills') >= 9, 'plenty of wall left: ' + free('painting_hills'));
});
test('passing guests never share a name with a regular or a member of staff', async () => {
  const { NAMES } = await import('../src/game/customers.js'), { REGULARS } = await import('../src/data/regulars.js'), { STAFF } = await import('../src/data/staff.js');
  const known = [...Object.values(REGULARS), ...Object.values(STAFF)].map((p) => p.name).join(' ').split(' '); assert.deepEqual(NAMES.filter((n) => known.includes(n)), []); assert.ok(NAMES.length >= 45, 'still a village full of names: ' + NAMES.length);
});
