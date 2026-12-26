import test from 'node:test'; import assert from 'node:assert/strict'; import { createGame } from '../src/game/index.js'; import { bus } from '../src/core/bus.js';
test('a dialogue on the way does not make the hero forget the tapped station', () => {
  let panel = null; const off = bus.on('panel', (e) => { panel = e.panel; }), g = createGame({ bus }); g.newGame({}); const run = (n) => { for (let i = 0; i < n; i++) { g.update(1 / 15); if (g.scene && i % 10 === 9) bus.emit('dialogue:end'); } };
  run(120); const e = g.state.items.find((i) => i.type === 'espresso'); g.act.moveTo(9.5, 7.5); run(60); assert.ok(g.act.interact({ kind: 'station', id: e.uid }).ok); run(180); off(); assert.equal(panel, 'cook');
});
