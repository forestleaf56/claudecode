import test from 'node:test'; import assert from 'node:assert/strict'; import { createGame } from '../src/game/index.js'; import { serviceStep } from '../src/game/objective.js'; import { bus } from '../src/core/bus.js'; import { RECIPES } from '../src/data/recipes.js';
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
test('whatever the early quest is about, a waiting guest comes first', async () => {
  const { QUESTS } = await import('../src/data/quests.js'), { guideStep, GUIDED } = await import('../src/game/objective.js'), early = Object.values(QUESTS).filter((q) => (q.level || 1) <= GUIDED), types = new Set(early.flatMap((q) => q.goals.map((g) => g.type))); for (const t of ['visit', 'cook', 'openCafe', 'serve', 'buyItem', 'buyIngredient', 'endDay', 'talk', 'menu', 'level']) assert.ok(types.has(t), t + ' is an early goal');
  const g = make(); run(g, 5); g.act.openCafe(); assert.ok(run(g, 900, () => g.query.objective()?.kind === 'order')); const step = g.query.objective();
  for (const q of early) for (const goal of q.goals) { g.state.quests.active = [{ id: q.id, progress: q.goals.map((x) => (x === goal ? 0 : x.n || 1)) }]; const info = g.query.questList()[0]; assert.equal(guideStep(g.query.objective(), g.state.level, info)?.id, step.id, `${q.id} ${goal.type}`); }
  assert.equal(guideStep(null, 1, { id: 'm05' }), null, 'nobody waits: the quest leads'); assert.equal(guideStep(step, GUIDED + 1, { id: 'm09' }), null, 'a grown café is left alone'); assert.ok(guideStep(step, GUIDED + 1, { id: 'm03' }), 'an open lesson is not');
});
test('no guest is left without a next step: missing goods, full hands, a stocked case, dirty tables', () => {
  const guest = { id: 'a', name: 'Dr Ines Marrow', x: 1, z: 2, state: 'waiting', wants: [{ recipe: 'hollowCoffee', got: null }], bubble: { kind: 'wait', patience: 0.5 } }, items = [{ uid: 'm', type: 'espresso', x: 6, z: 1 }, { uid: 'c', type: 'display', x: 4, z: 3 }], G = (o = {}, held = []) => ({ phase: 'open', items, entities: { hero: { held }, customers: [guest] }, ...o });
  const s = serviceStep(G(), () => false); assert.equal(s.kind, 'stock'); assert.equal(s.target.ui, 'pantry'); assert.match(serviceStep(G()).label, /for Dr Ines$/); assert.equal(serviceStep(G({}, [{ recipe: 'hillTea' }, { recipe: 'hillTea' }])).kind, 'stow'); assert.equal(serviceStep(G({ display: [{ recipe: 'hollowCoffee', n: 1 }] })).kind, 'collect');
  const late = { id: 'b', name: 'Bea', x: 4, z: 8, state: 'walk', party: { state: 'waitSeat' } }; assert.equal(serviceStep({ phase: 'open', items, entities: { hero: { held: [] }, customers: [late] }, dirty: [{ x: 2, z: 5 }] }).kind, 'clear');
});
test('morning and evening have a next step too', async () => {
  const { dayStep } = await import('../src/game/objective.js'), { QUESTS } = await import('../src/data/quests.js'), items = [{ uid: 'r', type: 'register', x: 3, z: 4 }], q = (id) => ({ id, quest: QUESTS[id], goals: QUESTS[id].goals.map(() => ({ done: false })) });
  assert.equal(dayStep('prep', 3, q('m06'), items).kind, 'open', 'talking to regulars needs guests'); assert.equal(dayStep('prep', 2, q('m04'), items), null, 'furniture can be bought before opening'); assert.equal(dayStep('prep', 1, q('m01'), items), null); assert.equal(dayStep('evening', 3, q('m06'), items).target.ui, 'sign'); assert.equal(dayStep('open', 3, q('m06'), items), null); assert.equal(dayStep('prep', 9, q('m06'), items), null);
});
test('a quest about bakes first asks for a bake on the menu', async () => {
  const { dayStep } = await import('../src/game/objective.js'), { QUESTS } = await import('../src/data/quests.js'), { RECIPES } = await import('../src/data/recipes.js'), items = [{ uid: 'r', type: 'register', x: 3, z: 4 }], quest = { id: 'm07', quest: QUESTS.m07, goals: [{ done: false }] }, bake = Object.values(RECIPES).find((r) => r.cat === 'bakery').id;
  assert.equal(dayStep('prep', 3, quest, items, { [bake]: { known: true, onMenu: false } }).kind, 'menu'); assert.equal(dayStep('prep', 3, quest, items, { [bake]: { known: true, onMenu: true } }).kind, 'open'); assert.equal(dayStep('prep', 3, quest, items, {}).kind, 'open');
  assert.equal(dayStep('prep', 3, quest, items, { oatCookie: { known: true, onMenu: false }, morningScone: { known: true, onMenu: false } }).recipe, 'morningScone', 'the newest bake is suggested');
});
test('floating words stay on the screen and beside the panels', async () => {
  const { keepIn } = await import('../src/ui/hud.js'), o = { w: 390, h: 780, rects: [{ left: 5, right: 175, top: 155, bottom: 237 }] };
  for (const x of [-60, 0, 200, 389, 500]) for (const y of [-40, 100, 200, 400, 900]) { const q = keepIn({ x, y }, { w: 90, h: 90 }, o); assert.ok(q.x >= 45 && q.x <= 345 && q.y >= 45 && q.y <= 735, `${x},${y}`); assert.ok(!(q.x - 45 < 175 && q.y + 45 > 155 && q.y - 45 < 237), `under the card at ${x},${y}`); }
});
test('queues are served at the till, and an empty pantry is noticed before guests turn away', () => {
  const items = [{ uid: 'r', type: 'register', x: 3, z: 4 }, { uid: 'e', type: 'espresso', x: 1, z: 1 }], c = { id: 'g', name: 'Percy', state: 'queue', x: 3, z: 6, party: { queue: 'r' }, bubble: { kind: 'order', patience: 1 } }, live = { phase: 'open', items, entities: { customers: [c] }, menu: ['hollowCoffee', 'morningCloud'] };
  const s = serviceStep(live); assert.equal(s.uid, 'r'); assert.deepEqual([s.target.x, s.target.z], [3, 4]); assert.equal(s.id, undefined);
  assert.equal(serviceStep(live, () => false).kind, 'stock'); assert.equal(serviceStep(live, (id) => id === 'hollowCoffee').kind, 'order'); assert.equal(serviceStep({ ...live, entities: { customers: [] } }, (id) => id === 'hollowCoffee').kind, 'stock');
});
test('past the guided levels a hint only comes back for someone standing still', async () => {
  const { reminder } = await import('../src/game/objective.js'), r = reminder(6), a = { kind: 'cook', uid: 'e' }, b = { kind: 'order', id: 'g' };
  assert.equal(r.pick(a), null); r.tick(7, true); assert.equal(r.pick(a), a); r.tick(1, false); assert.equal(r.pick(a), a, 'stays while the player walks there'); assert.equal(r.pick(b), null, 'the next one has to be waited for again'); r.tick(7, true); assert.equal(r.pick(b), b); assert.equal(r.pick(null), null);
});
test('the pantry is filled before the doors open', async () => {
  const { dayStep } = await import('../src/game/objective.js'), { QUESTS } = await import('../src/data/quests.js'), items = [{ uid: 'r', type: 'register', x: 3, z: 4 }], quest = { id: 'm07', quest: QUESTS.m07, goals: [{ done: false }] }, menu = { hollowCoffee: { known: true, onMenu: true }, oatCookie: { known: true, onMenu: true } }, bake = Object.keys(menu).at(-1);
  const s = dayStep('prep', 4, quest, items, menu, (id) => id !== bake); assert.equal(s.kind, 'stock'); assert.equal(s.recipe, bake); assert.equal(dayStep('prep', 4, quest, items, menu).kind, 'open'); assert.equal(dayStep('open', 4, quest, items, menu, () => false), null);
});
test('a full oven is never offered: a free one, a dish to lift out, the next order, or a wait without a target', () => {
  const need = Object.values(RECIPES).find((r) => r.station === 'oven').id, items = [{ uid: 'o1', type: 'oven', x: 1, z: 1 }, { uid: 'o2', type: 'oven', x: 2, z: 1 }, { uid: 'e', type: 'espresso', x: 5, z: 1 }];
  const guest = (id, recipe) => ({ id, name: 'Maud', state: 'waiting', x: 3, z: 6, wants: [{ recipe, got: null }], bubble: { kind: 'wait', patience: 1 } }), run = (jobs, list, guests) => serviceStep({ phase: 'open', items: list, jobs, slots: () => 1, entities: { hero: { held: [] }, customers: guests } }), one = [items[0], items[2]], other = { recipe: 'applePocket', slot: 0 }, g = [guest('a', need)];
  assert.equal(run([{ uid: 'o1', state: 'cooking', ...other }], items, g).uid, 'o2');
  const wait = run([{ uid: 'o1', state: 'cooking', ...other }], one, g); assert.equal(wait.kind, 'wait'); assert.equal(wait.target.x, undefined); assert.equal(wait.uid, undefined); assert.match(wait.label, /is next/);
  const out = run([{ uid: 'o1', state: 'ready', ...other }], one, g); assert.equal(out.kind, 'collect'); assert.equal(out.uid, 'o1');
  assert.equal(run([{ uid: 'o1', state: 'cooking', ...other }], one, [...g, guest('b', 'hollowCoffee')]).uid, 'e');
});
test('an empty pantry is named at every level and whatever the goal', async () => {
  const { dayStep, lacks } = await import('../src/game/objective.js'), menu = { hollowCoffee: { known: true, onMenu: true }, morningCloud: { known: true, onMenu: true } }, q = { id: 'm09', quest: { goals: [{ type: 'zone', zone: 'garden' }] }, goals: [{ done: false }] };
  assert.equal(lacks('hollowCoffee', {}), true); assert.equal(lacks('hollowCoffee', RECIPES.hollowCoffee.ingredients), false);
  const s = dayStep('prep', 9, q, [], menu, (id) => !lacks(id, {})); assert.equal(s.kind, 'stock'); assert.match(s.label, /2 dishes/); assert.equal(dayStep('prep', 9, q, [], menu), null); assert.equal(dayStep('open', 9, q, [], menu, () => false), null);
});
