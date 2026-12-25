import test from 'node:test'; import assert from 'node:assert/strict'; import { simulate } from './simulate.mjs'; import { finite, watcher } from './checks.mjs';
test('forty days with staff: steady growth and something new every day', (t) => {
  const w = watcher(), r = simulate({ days: 40, onStep: w }), last = r.rows.at(-1); finite(r.game.state); assert.equal(r.rows.length, 40); for (const q of r.rows.filter((_, i) => i % 5 === 4)) t.diagnostic(`day ${q.day} money ${q.money} level ${q.lvl} stars ${q.stars} served ${q.served} lost ${q.lost} staff ${q.staff} recipes ${q.recipes} hours ${q.hours}`);
  for (const q of r.rows.slice(0, 30)) assert.ok(q.news > 0, `nothing new on day ${q.day}`); for (let i = 1; i < r.rows.length; i++) assert.ok(r.rows[i].lvl >= r.rows[i - 1].lvl); assert.ok(last.lvl >= 15 && last.lvl < 45, `level ${last.lvl} on day 40`); assert.ok(last.staff >= 3); assert.ok(r.game.state.quests.done.length >= 9);
  const s = r.rows.reduce((a, q) => a + q.served, 0), l = r.rows.reduce((a, q) => a + q.lost, 0); assert.ok(l < s * 0.15, `lost ${l} of ${s}`); t.diagnostic(`peak entities ${w.peak()}`);
});
test('another seed holds up', () => { const r = simulate({ days: 20, seed: 4242, onStep: watcher() }); finite(r.game.state); assert.equal(r.rows.length, 20); });
