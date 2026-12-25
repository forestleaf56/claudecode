import test from 'node:test'; import assert from 'node:assert/strict'; import { finite } from './checks.mjs'; import { createGame } from '../src/game/index.js'; import { bus } from '../src/core/bus.js';
const make = () => { const g = createGame({ bus }); g.newGame({ seed: 3 }); return g; };
test('every action survives nonsense without throwing or corrupting the save', () => {
  const junk = [undefined, null, NaN, Infinity, -1, 1e9, '', 'nope', '__proto__', 'constructor', {}, [], { id: 'x', kind: 'station' }, true], g = make(); let n = 0;
  for (const phase of ['prep', 'open']) { if (phase === 'open') { while (g.scene) g.act.endDialogue(); g.act.openCafe(); } for (const [name, f] of Object.entries(g.act)) { if (name === 'newGame') continue; for (const a of junk) for (const b of [undefined, NaN, -5, 'x', {}]) { let r; try { r = f(a, b, a, b); } catch (e) { assert.fail(`act.${name}(${String(typeof a === 'object' ? JSON.stringify(a) : a)}, ${String(b)}) threw ${e.stack}`); } if (r && typeof r === 'object' && 'ok' in r) assert.equal(typeof r.ok, 'boolean', name); n++; } } for (let i = 0; i < 100; i++) g.update(0.1); finite(g.state); assert.ok(g.state.money >= 0 && g.state.gems >= 0); }
  assert.ok(n > 1000);
});
test('placement: starter layout is valid, overlaps and outside are refused, stations stay reachable', () => {
  const g = make(); for (const it of g.state.items) { const c = g.canPlace(it.type, it.x, it.z, it.rot, it.uid); assert.ok(c.ok, `${it.type}: ${c.reason}`); } const t = g.state.items.find((i) => i.type.startsWith('table')); assert.equal(g.canPlace(t.type, t.x, t.z, 0).ok, false); assert.equal(g.canPlace(t.type, 60, 60, 0).ok, false); assert.equal(g.canPlace(t.type, NaN, 2, 0).ok, false); assert.ok(g.canPlace(t.type, t.x, t.z, 0).reason);
  assert.ok(g.seats.length >= 4 && g.seats.every((s) => s.ok)); assert.ok(g.world.stations.length >= 3);
});
test('walking counts for the first quest and tapping a table clears its plates', () => {
  const g = make(); const run = (n) => { for (let i = 0; i < n; i++) { while (g.scene) g.act.endDialogue(); g.update(0.1); } }, go = (x, z) => { g.act.moveTo(x, z); run(60); }; run(3); go(3, 7.5); go(9, 7.5); go(3, 7.5); const q = g.query.questList().find((k) => k.id === 'm01'); assert.ok(q.goals[0].done, JSON.stringify(q.goals));
  const s = g.seats.find((k) => k.table); s.dish = { serves: [{ recipe: 'hollowCoffee', left: 0 }], dirty: true }; g.act.interact({ kind: 'item', id: s.table, uid: s.table, x: s.tx, z: s.tz }); run(80); assert.equal(s.dish, null);
});
