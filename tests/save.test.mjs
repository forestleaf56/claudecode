import test from 'node:test'; import assert from 'node:assert/strict'; import { simulate } from './simulate.mjs'; import { finite } from './checks.mjs'; import { createGame } from '../src/game/index.js'; import { bus } from '../src/core/bus.js'; import { createAutoplayer } from './autoplayer.mjs';
const json = (o) => JSON.parse(JSON.stringify(o)), fresh = () => createGame({ bus });
test('round trip at any moment of the day, then keep playing', () => {
  const { game } = simulate({ days: 12 }), bot = createAutoplayer(game, {});
  for (const wait of [0, 40, 150, 330]) {
    for (let i = 0; i < wait * 10; i++) { game.update(0.1); bot.step(0.1); } const a = json(game.serialize()), g = fresh(); g.load(json(a)); const b = json(g.serialize());
    for (const k of ['money', 'gems', 'xp', 'level', 'items', 'storage', 'pantry', 'recipes', 'regulars', 'staff', 'zones', 'projects', 'quests', 'garden', 'cafe', 'hero', 'pets', 'stats', 'settings']) assert.deepEqual(b[k], a[k], k); assert.equal(b.time.day, a.time.day);
    const n = createAutoplayer(g, {}); for (let i = 0; i < 1500; i++) { g.update(0.1); n.step(0.1); } finite(g.state);
  }
});
test('old, partial and damaged saves load; junk is refused', () => {
  const base = json(fresh().serialize()); for (const s of [{}, { version: 1 }, { ...base, money: 'NaN', items: [null, { type: 'ghost' }, ...base.items, base.items[0]] }, { ...base, time: { day: -4, phase: 'dusk', minutes: 1e9 } }, { ...base, recipes: null, pantry: [], regulars: 3, staff: 'x', garden: null, quests: null, settings: null, stats: null }]) { const g = fresh(); g.load(s); for (let i = 0; i < 300; i++) g.update(0.1); finite(g.state); assert.ok(g.state.items.length > 0, 'has furniture'); assert.equal(new Set(g.state.items.map((i) => i.uid)).size, g.state.items.length); }
  for (const s of [null, 7, 'save', []]) assert.throws(() => fresh().load(s));
});
