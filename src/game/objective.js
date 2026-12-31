// What the player should do this very moment while guests are about. Pure: reads the live game, touches nothing.
// The goal card and the arrow both read it, so words and pointer can never disagree.
import { ITEMS } from '../props/catalog.js';
import { RECIPES } from '../data/recipes.js';

export const LESSONS = ['m01', 'm02', 'm03'], GUIDED = 4; // up to this level a café is led guest by guest
/** what people are called to their face: "Maud", but "Dr Ines" */
export const callName = (n) => { const w = String(n || '').trim().split(/\s+/); return (/^(dr|mr|mrs|ms|prof|sir|old|the)\.?$/i.test(w[0]) && w[1] ? w.slice(0, 2) : w.slice(0, 1)).join(' '); };
// goals that only move while the doors are open; before that, the next thing to do is to open them
const NEEDS_GUESTS = ['serve', 'talk', 'gift', 'hearts', 'perfect', 'earn', 'stars', 'level', 'master', 'endDay'];
/** the pantry cannot make even one of these; a missing machine is another matter */
export const lacks = (id, pantry = {}) => Object.entries(RECIPES[id]?.ingredients || {}).some(([k, n]) => (pantry[k] || 0) < n);
/** the hinge of the day for a young café: open up in the morning when the goal needs guests (or nothing else is asked), go to bed when the last one has left */
export const dayStep = (phase, level, quest, items = [], recipes = {}, canServe = () => true) => {
  if (LESSONS.includes(quest?.id)) return null; const g = quest && !quest.ready ? quest.quest?.goals?.[quest.goals.findIndex((k) => !k.done)] : null, goal = g?.type;
  // a dish on the menu that the pantry cannot make sends its guests home: shop before the doors open, whatever the level or the goal, the goal's own dishes first
  const out = phase === 'prep' && goal !== 'buyIngredient' ? Object.keys(recipes).filter((id) => recipes[id].onMenu && RECIPES[id] && !canServe(id)).sort((a, b) => (RECIPES[b].cat === g?.cat) - (RECIPES[a].cat === g?.cat)) : [], shop = out.length ? { kind: 'stock', recipe: out[0], label: out.length > 1 ? `Restock: ${out.length} dishes cannot be made` : `Buy what ${RECIPES[out[0]].name} needs`, target: { ui: 'pantry' } } : null;
  if (level > GUIDED) return shop;
  // a quest about bakes goes nowhere while no bake is on the menu, and nothing else in the café says so; the one learned last is suggested
  if (phase === 'prep' && goal === 'serve' && (g.cat || g.recipe)) { const fits = Object.keys(recipes).filter((id) => recipes[id].known !== false && RECIPES[id] && (g.recipe ? id === g.recipe : RECIPES[id].cat === g.cat)); if (fits.length && !fits.some((id) => recipes[id].onMenu)) return { kind: 'menu', recipe: fits.at(-1), label: `Put ${RECIPES[fits.at(-1)].name} on the menu`, target: { ui: 'recipes' } }; }
  if (shop) return shop;
  if (goal && !NEEDS_GUESTS.includes(goal)) return null; const till = items.find((i) => ITEMS[i.type]?.station === 'register');
  return phase === 'prep' && till ? { kind: 'open', label: 'Open the café', target: spot(till, 1.2) } : phase === 'evening' ? { kind: 'sleep', label: 'End the day', target: { ui: 'sign' } } : null;
};
/** from the next level on the player knows the trade: the same words only come back for someone who has stood still for a while, and stay until that one thing is done */
export function reminder(wait = 6) {
  let still = 0, key = null;
  return { tick(dt, idle) { still = idle ? still + dt : 0; }, get idle() { return still > wait; }, pick(step) { const k = step && step.kind !== 'wait' ? step.kind + (step.id || step.uid || '') : null; if (k !== key) { if (key) still = 0; key = null; } if (k && still > wait) key = k; return key ? step : null; } };
}
/** the service step wins over whatever the quest is about for as long as the café is young, or a lesson is still open */
export const guideStep = (step, level, quest) => (step && (level <= GUIDED || LESSONS.includes(quest?.id)) ? step : null);
const spot = (o, y) => ({ x: o.x, y, z: o.z }), person = (e) => ({ x: e.x, y: 0.55, z: e.z, guest: true }); // guests are ringed low, so face and bubble stay clear

/**
 * -> null when nobody needs anything, else { kind, label, uid?, id?, recipe?, target:{x,y,z} | {ui:'pantry'} }
 * Order of care: carry what is in hand, fetch what is ready, take orders, cook what is still missing, and shop for what cannot be cooked.
 * `display` is what stands in the case, `dirty` the places nobody can sit at, `clean` how many are free and ready, `carry` how many dishes fit in two hands.
 */
export function serviceStep({ phase, items = [], entities = {}, jobs = [], display = [], dirty = [], clean = 9, carry = 2, menu = [], slots = () => 1 }, canServe = () => true) {
  if (phase !== 'open' && phase !== 'closing') return null;
  const held = entities.hero?.held || [], guests = (entities.customers || []).filter((c) => !c.gone && c.state !== 'leaving'), urgent = (a, b) => (a.bubble?.patience ?? 1) - (b.bubble?.patience ?? 1);
  const open = (c) => (c.state === 'waiting' ? (c.wants || []).filter((w) => !w.got) : []), machine = (st) => items.find((i) => ITEMS[i.type]?.station === st), nm = (id) => RECIPES[id]?.name || 'the order', who = (c) => callName(c.name) || 'your guest';
  const want = guests.filter((c) => open(c).length).sort(urgent);
  const to = want.find((c) => open(c).some((w) => held.some((k) => k.recipe === w.recipe))); if (to) return { kind: 'serve', id: to.id, label: `Carry the ${nm(open(to).find((w) => held.some((k) => k.recipe === w.recipe)).recipe)} to ${who(to)}`, target: person(to) };
  const spare = !held.some((k) => want.some((c) => open(c).some((w) => w.recipe === k.recipe))), full = held.length >= carry && spare, box = items.find((i) => ITEMS[i.type]?.station === 'display');
  if (full && want.length && box) return { kind: 'stow', uid: box.uid, label: `Put the ${nm(held[0].recipe)} on the display`, target: spot(box, 1.2) };
  const shown = box && display.find((d) => d.n > 0 && want.some((c) => open(c).some((w) => w.recipe === d.recipe))); if (shown) return { kind: 'collect', uid: box.uid, recipe: shown.recipe, label: `Take the ${nm(shown.recipe)} from the display`, target: spot(box, 1.2) };
  const ready = jobs.find((j) => j.state === 'ready' && want.some((c) => open(c).some((w) => w.recipe === j.recipe))), at = ready && items.find((i) => i.uid === ready.uid); if (at) return { kind: 'collect', uid: at.uid, recipe: ready.recipe, label: `Pick up the ${nm(ready.recipe)}`, target: spot(at, 1.2) };
  const ask = guests.filter((c) => c.bubble?.kind === 'order' && (c.state === 'ordering' || c.state === 'queue')).sort(urgent)[0]; const till = ask?.state === 'queue' && items.find((i) => i.uid === ask.party?.queue);
  // with nothing left to sell the next guest turns round at the door, so shopping then comes before the next order; one dish short of that it waits its turn
  const out = menu.filter((id) => !canServe(id) && !display.some((d) => d.recipe === id && d.n > 0)), shop = out.length && menu.length - out.length < 2 ? { kind: 'stock', recipe: out[0], label: `Buy what ${nm(out[0])} needs`, target: { ui: 'pantry' } } : null; if (shop && out.length === menu.length) return shop;
  if (ask) return till ? { kind: 'order', uid: till.uid, label: `Take ${who(ask)}’s order at the till`, target: spot(till, 1.2) } : { kind: 'order', id: ask.id, label: `Take ${who(ask)}’s order`, target: person(ask) }; // whoever queues is served across the counter
  const pool = jobs.flatMap((j) => Array(j.count || 1).fill(j.recipe)).concat(held.map((k) => k.recipe)); let brewing = null, short = null, busy = null;
  const free = (st) => items.find((i) => ITEMS[i.type]?.station === st && jobs.filter((j) => j.uid === i.uid).length < slots(i.uid)); // a full oven takes nothing more, however it is tapped
  for (const c of want) for (const w of open(c)) { const i = pool.indexOf(w.recipe); if (i >= 0) { pool.splice(i, 1); brewing ||= jobs.find((j) => j.recipe === w.recipe); continue; } const st = RECIPES[w.recipe]?.station, m = machine(st); if (!m) continue; if (!canServe(w.recipe)) { short ||= w.recipe; continue; } const f = free(st); if (!f) { busy ||= { st, recipe: w.recipe }; continue; } return { kind: 'cook', uid: f.uid, recipe: w.recipe, label: `Make ${nm(w.recipe)} for ${who(c)}`, target: spot(f, 1.2) }; }
  // every machine of that kind is taken: a finished dish nobody claims can be lifted out to make room, otherwise there is only waiting, and nothing worth a tap
  const mine = busy ? jobs.filter((j) => items.some((i) => i.uid === j.uid && ITEMS[i.type]?.station === busy.st)) : [], done = held.length < carry && mine.find((j) => j.state === 'ready'), oven = done && items.find((i) => i.uid === done.uid); if (oven) return { kind: 'collect', uid: oven.uid, recipe: done.recipe, label: `Take out the ${nm(done.recipe)}`, target: spot(oven, 1.2) };
  if (short) return { kind: 'stock', recipe: short, label: `Buy what ${nm(short)} needs`, target: { ui: 'pantry' } };
  if (shop) return shop;
  const waits = guests.some((c) => c.party?.state === 'waitSeat'); if (dirty.length && (waits || clean < 2 && phase === 'open')) { const q = dirty.find((d) => d.table) || dirty[0]; return { kind: 'clear', seat: q.key, label: 'Clear a table for the next guest', target: q.table ? { x: q.tx, y: (q.ty || 0.75) + 0.1, z: q.tz } : spot(q, 0.8) }; } // the ring goes round the dishes, not the chair
  if (busy) return { kind: 'wait', recipe: busy.recipe, label: mine[0] ? `${nm(busy.recipe)} is next, after ${mine[0].recipe === busy.recipe ? 'this one' : `the ${nm(mine[0].recipe)}`}` : `${nm(busy.recipe)} is next`, target: {} };
  if (brewing) { const m = items.find((i) => i.uid === brewing.uid); if (m) return { kind: 'wait', uid: m.uid, recipe: brewing.recipe, label: `${nm(brewing.recipe)} is nearly ready`, target: spot(m, 1.2) }; }
  return null;
}

/** lessons already lived through count, whatever order they happened in (opening before the coffee lesson is allowed) */
export function creditLessons(s) {
  const has = { m01: [s.stats?.cooked > 0], m02: [s.stats?.served > 0], m03: [s.time.phase === 'open' || s.time.phase === 'closing' || s.stats?.daysOpen > 0] };
  for (const q of s.quests.active) has[q.id]?.forEach((yes, i) => { if (yes && !(q.progress[i] > 0)) q.progress[i] = 1; });
}
