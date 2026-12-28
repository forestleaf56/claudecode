import test from 'node:test'; import assert from 'node:assert/strict'; import { createGame } from '../src/game/index.js'; import { serviceStep } from '../src/game/objective.js'; import { bus } from '../src/core/bus.js';
const make = () => { const g = createGame({ bus }); g.newGame({ seed: 3 }); return g; }, calm = (g) => { while (g.scene) g.act.endDialogue(); }, run = (g, n, f) => { for (let i = 0; i < n; i++) { calm(g); g.update(0.05); if (f?.()) return true; } return false; };
test('the live step follows a guest from order to table', () => {
  const g = make(); run(g, 5); assert.equal(g.query.objective(), null, 'nothing to serve before opening'); assert.ok(g.act.openCafe().ok); assert.ok(run(g, 900, () => g.query.objective()?.kind === 'order'), 'points at the first guest'); const o = g.query.objective(), e = g.entities.customers.find((c) => c.id === o.id); assert.ok(Math.hypot(o.target.x - e.x, o.target.z - e.z) < 0.01);
  g.act.interact({ kind: 'customer', id: e.id, x: e.x, z: e.z }); assert.ok(run(g, 400, () => g.query.objective()?.kind === 'cook'), 'then at the machine'); const c = g.query.objective(); assert.equal(c.recipe, e.wants[0].recipe); assert.ok(g.state.items.some((i) => i.uid === c.uid && i.x === c.target.x));
});
test('hands full goes before anything else, a ready dish before a new order', () => {
  const e = { id: 'a', name: 'Ada', x: 1, z: 2, state: 'waiting', wants: [{ recipe: 'hollowCoffee', got: null }], bubble: { kind: 'wait', patience: 0.4 } }, b = { id: 'b', name: 'Bea', x: 4, z: 2, state: 'ordering', bubble: { kind: 'order', patience: 0.9 } }, items = [{ uid: 'm', type: 'espresso_pip', x: 6, z: 1 }];
  const G = (held, jobs) => ({ phase: 'open', items, jobs, entities: { hero: { held }, customers: [e, b] } }); assert.equal(serviceStep(G([{ recipe: 'hollowCoffee' }], [])).kind, 'serve'); assert.equal(serviceStep(G([], [{ uid: 'm', recipe: 'hollowCoffee', state: 'ready' }])).kind, 'collect'); assert.equal(serviceStep(G([], [{ uid: 'm', recipe: 'hollowCoffee', state: 'cooking' }])).kind, 'order'); assert.equal(serviceStep({ ...G([], []), phase: 'evening' }), null);
});
test('opening before the coffee lesson never strands the tutorial', () => {
  const g = make(), s = g.state; run(g, 5); g.act.openCafe(); s.stats.cooked = 1; s.stats.served = 1; g._G.questsDirty = true; run(g, 40); assert.ok(s.quests.done.includes('m01') && s.quests.done.includes('m02')); const q = g.query.questList()[0]; assert.equal(q.id, 'm03'); assert.ok(q.goals[0].done, 'the sign is already turned');
});
test('the arrow always looks at its target, on screen, off screen or under a panel', async () => {
  const { aimMarker } = await import('../src/ui/hud.js'), rects = [{ left: 0, top: 150, right: 180, bottom: 225 }];
  for (const p of [{ x: 125, y: 245 }, { x: 60, y: 190 }, { x: -200, y: 400 }, { x: 200, y: 900 }, { x: 300, y: 300 }]) { const m = aimMarker(p, { w: 390, h: 780, rects }), a = ((m.a + 90) * Math.PI) / 180, d = Math.hypot(p.x - m.x, p.y - m.y); assert.ok(Math.hypot(m.x + Math.cos(a) * d - p.x, m.y + Math.sin(a) * d - p.y) < 1); assert.ok(m.x > 0 && m.y > 0 && m.x < 390 && m.y < 780); assert.ok(!(m.x < 180 && m.y > 150 && m.y < 225), 'not under the card'); }
});
