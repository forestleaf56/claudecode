import test from 'node:test'; import assert from 'node:assert/strict'; import { simulate } from './simulate.mjs'; import { finite, watcher } from './checks.mjs';
test('ten days alone: quick first unlock, nobody stuck, tutorial moves on', () => {
  const r = simulate({ days: 10, staff: false, onStep: watcher() }); finite(r.game.state); assert.equal(r.rows.length, 10); assert.ok(r.firsts['recipe:learned'] < 180, `first recipe at ${r.firsts['recipe:learned']} s`);
  assert.ok(r.game.state.quests.done.includes('m04'), 'tutorial quests ' + r.game.state.quests.done); const s = r.rows.reduce((a, q) => a + q.served, 0), l = r.rows.reduce((a, q) => a + q.lost, 0); assert.ok(s > 60, `served ${s}`); assert.ok(l < s * 0.2, `lost ${l} of ${s}`);
});
test('a careless player still never fails', () => { const r = simulate({ days: 8, staff: false, skill: 0.2, seed: 5, onStep: watcher() }); finite(r.game.state); assert.equal(r.rows.length, 8); assert.ok(r.rows.every((q) => q.money >= 0 && q.served > 0)); });
