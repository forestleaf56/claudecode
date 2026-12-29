import test from 'node:test'; import assert from 'node:assert/strict';
import { RECIPES } from '../src/data/recipes.js'; import { INGREDIENTS } from '../src/data/ingredients.js';
import * as R from '../src/ui/recipe-stage.js';
const by = (kind) => Object.values(RECIPES).filter((r) => r.minigame === kind), own = (r, id) => assert.ok(r.ingredients[id], `${r.id} does not contain ${id}`);
test('chopping shows something the recipe contains, and bread for bread', () => {
  for (const r of by('chop')) { const s = R.chopSubject(r); own(r, s.id); assert.ok(INGREDIENTS[s.id]); if (['toast', 'sandwich'].includes(r.serve.kind)) assert.equal(s.shape, 'loaf', r.id); if (s.shape === 'loaf' || s.shape === 'wrap') assert.ok(r.ingredients.flour, r.id); else assert.equal(R.CUTS[s.id], s.shape); }
  assert.equal(R.chopSubject(RECIPES.honeyToast).shape, 'loaf'); assert.equal(R.chopSubject(RECIPES.onionSoup).shape, 'onion');
});
test('decorating offers three different toppings from the recipe on the right kind of cake', () => { for (const r of by('decorate')) { const t = R.toppings(r); assert.equal(t.length, 3, r.id); assert.equal(new Set(t.map((k) => k.form + k.id)).size, 3); t.forEach((k) => own(r, k.id)); assert.ok(R.DECOR_BASE[r.serve.kind], `${r.id}: no base for ${r.serve.kind}`); } });
test('mixing, steeping, pouring and steaming use the recipe\'s own ingredients', () => {
  for (const r of by('mix')) { const c = R.mixChunks(r); assert.ok(c.length, r.id); c.forEach((k) => own(r, k.id)); }
  for (const r of by('steep')) { const p = R.steepParts(r); assert.ok(p.length, r.id); p.forEach((k) => own(r, k)); if (r.cat !== 'tea') assert.equal(R.steepVessel(r), 'pan', r.id); }
  for (const r of by('pour')) { const e = R.pourExtras(r); for (const k of [e.rim, e.sprig]) if (k) own(r, k); if (e.ice) own(r, 'ice'); }
  for (const r of by('steam')) own(r, R.steamMilk(r));
});
test('the knife only ever meets food', async () => {
  const { cutMarks, piecesOf } = await import('../src/ui/recipe-stage.js'); for (const s of ['loaf', 'onion', 'potato', 'tomato', 'fig', 'fish', 'apple']) for (const r of [0, 0.5, 1]) { const p = piecesOf(s), c = cutMarks(s, () => r); assert.equal(c.length, 5); for (const x of c) assert.ok(p.at.some((a) => Math.abs(x - a) <= p.half), `${s} at ${x}`); for (let i = 1; i < 5; i++) assert.ok(c[i] - c[i - 1] >= 34); }
});
