// node src/data/validate.mjs [--economy] : checks every cross reference in the content. Exits 1 on any problem.
import * as ECO from './economy.js';
import { RECIPES, RECIPE_ORDER, TAGS, SERVE_KINDS, TOPPINGS, EXTRAS, recipeCost } from './recipes.js';
import { INGREDIENTS, ICON_SHAPES } from './ingredients.js';
import { REGULARS, ODALYS } from './regulars.js';
import { STAFF } from './staff.js';
import { PETS } from './pets.js';
import { SEASONS, WEATHER, FESTIVALS, EVENTS } from './events.js';
import { PROJECTS, PROJECT_ORDER, projectCost } from './projects.js';
import { QUESTS, MAIN_QUESTS, ORDER_TEMPLATES } from './quests.js';
import { STATS, ACHIEVEMENTS } from './achievements.js';
import { CROPS } from './garden.js';
import { MOOD_LINES, REVIEWS, JOURNAL } from './dialogue.js';
import { UPGRADES } from './upgrades.js';
import { LEVELS, MAX_LEVEL } from './levels.js';
import { TIPS, CREDITS } from './tips.js';
import { ITEMS } from '../props/catalog.js';
import { LOOK_OPTIONS, EXPRESSIONS, PET_OPTIONS, normalizeLook } from '../characters/looks.js';

const problems = []; const bad = (where, msg) => problems.push(`${where}: ${msg}`);
const need = (c, where, msg) => { if (!c) bad(where, msg); };
const V = Object.values, K = Object.keys, arr = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
const FACES = EXPRESSIONS, SEASON_OK = (s) => [0, 1, 2, 3].includes(s);
const CATS = ['coffee', 'tea', 'cold', 'bakery', 'savory', 'dessert', 'special'], GAMES = ['pour', 'steam', 'steep', 'mix', 'knead', 'bake', 'decorate', 'chop'], ROLES = ['barista', 'baker', 'waiter', 'cleaner', 'gardener', 'host'];
const ITEM_CATS = new Set(V(ITEMS).map((i) => i.cat)), STATIONS = K(ECO.STATION_LEVEL);
for (const [name, table] of Object.entries({ RECIPES, INGREDIENTS, REGULARS, STAFF, PETS, FESTIVALS, EVENTS, PROJECTS, QUESTS, ACHIEVEMENTS, CROPS, UPGRADES, WEATHER })) for (const [k, v] of Object.entries(table)) need(v.id === k, name, `key ${k} holds id ${v.id}`);

// ---------------------------------------------------------------- shared shapes
const effect = (e, w) => { for (const x of arr(e)) { need(ECO.EFFECTS[x.key], w, `unknown effect ${x.key}`); need(Number.isFinite(x.value ?? x.per), w, `effect ${x.key} has no value`); if (x.station) need(STATIONS.includes(x.station), w, `effect station ${x.station}`); if (x.role) need(ROLES.includes(x.role), w, `effect role ${x.role}`); } };
const bag = (o, table, w, what) => { for (const [k, n] of Object.entries(o || {})) { need(table[k], w, `unknown ${what} ${k}`); need(n > 0, w, `${what} ${k} count ${n}`); } };
const REWARD = new Set(['money', 'gems', 'xp', 'recipe', 'items', 'ingredients', 'staff', 'pet', 'points', 'title']);
const reward = (r, w) => { for (const k of K(r || {})) need(REWARD.has(k), w, `unknown reward key ${k}`); if (r?.recipe) need(RECIPES[r.recipe], w, `reward recipe ${r.recipe}`); bag(r?.items, ITEMS, w, 'item'); bag(r?.ingredients, INGREDIENTS, w, 'ingredient'); bag(r?.points, REGULARS, w, 'regular'); if (r?.staff) need(STAFF[r.staff], w, `staff ${r.staff}`); if (r?.pet) need(PETS[r.pet], w, `pet ${r.pet}`); };
const WHO = new Set(['hero', 'narrator', 'odalys', ...K(REGULARS), ...K(STAFF)]);
const lines = (l, w) => { need(l?.length, w, 'no lines'); for (const x of l || []) { need(WHO.has(x.who), w, `unknown speaker "${x.who}"`); need(FACES.includes(x.face), w, `unknown face "${x.face}"`); need(x.text?.length > 0, w, 'empty line'); } };
const look = (l, w) => {
  const L = LOOK_OPTIONS, f = l.face || {}; need(L.body.includes(l.body), w, `body ${l.body}`); need(L.hair.style.includes(l.hair.style), w, `hair ${l.hair.style}`); need(L.outfit.style.includes(l.outfit.style), w, `outfit ${l.outfit.style}`); need(l.outfit.colors.length === 3, w, 'outfit needs 3 colours');
  for (const k of ['eyes', 'brows', 'nose', 'mouth', 'beard', 'blush', 'glasses']) need(L.face[k].includes(f[k]), w, `face.${k} ${f[k]}`);
  need(normalizeLook(l).accessories.length === (l.accessories || []).length, w, `accessories clash or unknown: ${l.accessories}`); for (const c of [l.skin, l.hair.color, f.eyeColor, ...l.outfit.colors]) need(/^#[0-9a-f]{6}$/i.test(c), w, `colour ${c}`);
};
const COUNTED = ['serve', 'perfect', 'cook', 'earn', 'buyItem', 'buyIngredient', 'openCafe', 'endDay', 'talk', 'gift', 'plant', 'water', 'harvest', 'experiment', 'upgrade', 'festival'], CHECKED = ['own', 'learn', 'hearts', 'friends', 'level', 'cozy', 'stars', 'menu', 'hire', 'zone', 'project', 'pet', 'master', 'decor'];
const goal = (g, w, tpl) => {
  need(COUNTED.includes(g.type) || CHECKED.includes(g.type), w, `goal type ${g.type}`); need(g.label, w, 'goal has no label'); const T = (v) => tpl && /^\{\w+\}$/.test(v);
  if (g.recipe && !T(g.recipe)) need(RECIPES[g.recipe], w, `goal recipe ${g.recipe}`); if (g.tag && !T(g.tag)) need(TAGS.includes(g.tag), w, `goal tag ${g.tag}`); if (g.cat) need(CATS.includes(g.cat), w, `goal cat ${g.cat}`);
  if (g.regular) need(REGULARS[g.regular], w, `goal regular ${g.regular}`); if (g.crop && !T(g.crop)) need(CROPS[g.crop], w, `goal crop ${g.crop}`); if (g.zone) need(ECO.ZONE_UNLOCKS[g.zone], w, `goal zone ${g.zone}`);
  if (g.project) { need(PROJECTS[g.project], w, `goal project ${g.project}`); if (g.stage) need(g.stage <= PROJECTS[g.project].stages.length, w, 'goal stage too high'); } if (g.station) need(STATIONS.includes(g.station), w, `goal station ${g.station}`); if (g.item) need(ITEMS[g.item], w, `goal item ${g.item}`); if (g.itemCat) need(ITEM_CATS.has(g.itemCat), w, `goal itemCat ${g.itemCat}`);
};

// ---------------------------------------------------------------- when can the player get hold of things
const stationAt = (s) => Math.min(...V(ITEMS).filter((i) => i.station === s).map((i) => i.unlock?.level ?? 1));
for (const s of STATIONS) need(stationAt(s) <= ECO.STATION_LEVEL[s], 'STATION_LEVEL', `${s} is sold from level ${stationAt(s)}, recipes assume ${ECO.STATION_LEVEL[s]}`);
for (const s of ECO.START.stations) need(stationAt(s) === 1, 'START', `station ${s}`); bag(ECO.START.pantry, INGREDIENTS, 'START', 'ingredient');
const questLevel = (id, seen = new Set()) => { if (seen.has(id)) { bad('quest ' + id, 'circular requires'); return 99; } seen.add(id); const q = QUESTS[id]; return Math.max(q.level || 1, ...arr(q.requires).map((r) => questLevel(r, new Set(seen))), ...q.goals.map((g) => (g.project ? PROJECTS[g.project].level : g.zone ? ECO.ZONE_UNLOCKS[g.zone].level : g.type === 'level' ? g.n : g.regular ? metAt(REGULARS[g.regular].unlock, seen) : 1))); };
const metAt = (u, seen) => (!u || u.type === 'start' ? 1 : u.type === 'level' ? u.level : u.type === 'project' ? PROJECTS[u.project].level : u.type === 'quest' ? (QUESTS[u.quest] ? questLevel(u.quest, new Set(seen)) : NaN) : NaN);
const makeable = (r) => Math.max(ECO.STATION_LEVEL[r.station] || 99, ...K(r.ingredients).map((k) => INGREDIENTS[k]?.level ?? 99));

// ---------------------------------------------------------------- recipes, ingredients, crops
const sets = new Map();
for (const r of V(RECIPES)) {
  const w = 'recipe ' + r.id, u = r.unlock; need(CATS.includes(r.cat), w, `cat ${r.cat}`); need(r.tier >= 1 && r.tier <= 8, w, 'tier'); need(STATIONS.includes(r.station), w, `station ${r.station}`); need(GAMES.includes(r.minigame), w, `minigame ${r.minigame}`); need(r.price > 0 && r.time > 0 && r.desc, w, 'price, time or desc'); bag(r.ingredients, INGREDIENTS, w, 'ingredient');
  for (const t of r.tags) need(TAGS.includes(t), w, `tag ${t}`); need(!(r.tags.includes('warm') && r.tags.includes('cold')), w, 'both warm and cold'); need(SERVE_KINDS.includes(r.serve.kind), w, `serve kind ${r.serve.kind}`); need(r.serve.colors.length === 3, w, 'serve colours'); if (r.serve.topping) need(TOPPINGS.includes(r.serve.topping), w, `topping ${r.serve.topping}`); for (const e of r.serve.extras || []) need(EXTRAS.includes(e) || TOPPINGS.includes(e), w, `extra ${e}`); if (r.season !== undefined) need(SEASON_OK(r.season), w, 'season');
  const ratio = recipeCost(r) / r.price; need(ratio <= 0.45, w, `ingredients are ${Math.round(ratio * 100)}% of the price`); const key = K(r.ingredients).sort().join('+'); if (sets.has(key)) bad(w, `same ingredient set as ${sets.get(key)}`); sets.set(key, r.id);
  const m = makeable(r); switch (u.type) {
    case 'start': need(m === 1, w, `start recipe needs level ${m}`); break;
    case 'level': need(u.level >= 1 && u.level <= MAX_LEVEL, w, 'level'); need(m <= u.level, w, `unlocks at ${u.level}, makeable at ${m}`); break;
    case 'experiment': need(u.level >= m || u.level === Math.max(...K(r.ingredients).map((k) => INGREDIENTS[k].level)), w, 'experiment level'); need(u.hint?.includes('\n'), w, 'no rhyme'); break;
    case 'hearts': { const c = REGULARS[u.regular]?.chapters.find((q) => q.hearts === u.hearts); need(c?.reward?.recipe === r.id, w, `no chapter of ${u.regular} at ${u.hearts} hearts gives it`); break; }
    case 'quest': need(QUESTS[u.quest], w, `quest ${u.quest}`); if (QUESTS[u.quest]) need(questLevel(u.quest) >= m, w, `quest at ${questLevel(u.quest)}, makeable at ${m}`); break;
    case 'festival': need(FESTIVALS[u.festival]?.recipe === r.id, w, `festival ${u.festival} does not teach it`); break;
    default: bad(w, `unlock ${u.type}`);
  }
}
need(RECIPE_ORDER.length === K(RECIPES).length, 'recipes', 'duplicate id');
const used = new Set(V(RECIPES).flatMap((r) => K(r.ingredients)));
for (const i of V(INGREDIENTS)) { const w = 'ingredient ' + i.id; need(ICON_SHAPES.includes(i.icon), w, `icon ${i.icon}`); need(['market', 'garden', 'gift', 'forage'].includes(i.source), w, `source ${i.source}`); need(i.cost > 0 && i.level >= 1 && i.level <= MAX_LEVEL && i.desc, w, 'cost, level or desc'); need(used.has(i.id), w, 'used by no recipe'); if (i.source === 'garden') need(CROPS[i.id], w, 'no crop'); }
for (const c of V(CROPS)) { const w = 'crop ' + c.id; need(INGREDIENTS[c.id]?.source === 'garden', w, 'no garden ingredient'); need(c.level >= INGREDIENTS[c.id].level, w, 'seed sold before the market knows it'); need(c.seasons.length && c.seasons.every(SEASON_OK), w, 'seasons'); need(c.level >= ECO.ZONE_UNLOCKS.garden.level, w, 'before the garden opens'); need(c.yield[0] * INGREDIENTS[c.id].cost + (c.regrow ? c.yield[0] * INGREDIENTS[c.id].cost * 2 : 0) > c.seedCost * 0.5, w, 'poor value'); }

// ---------------------------------------------------------------- people and pets
const petFrom = new Set();
for (const r of V(REGULARS)) {
  const w = 'regular ' + r.id; look(r.look, w); need(r.pronouns && r.bio && r.personality && r.role, w, 'bio fields'); for (const t of [...r.loves, ...r.dislikes]) need(TAGS.includes(t), w, `tag ${t}`); need(!r.loves.some((t) => r.dislikes.includes(t)), w, 'loves and dislikes the same tag');
  const f = RECIPES[r.favorite]; need(f, w, `favourite ${r.favorite}`); if (f) { need(f.tags.some((t) => r.loves.includes(t)), w, 'favourite has no loved tag'); need(!f.tags.some((t) => r.dislikes.includes(t)), w, 'favourite has a disliked tag'); }
  for (const g of r.gifts) need(INGREDIENTS[g], w, `gift ${g}`); for (const t of K(r.ties)) need(REGULARS[t] || t === 'odalys', w, `tie ${t}`); need(r.schedule.hours[0] < r.schedule.hours[1] && r.schedule.hours[1] <= 20, w, 'hours'); need(Number.isFinite(metAt(r.unlock)), w, 'unlock');
  need(r.chapters.length >= 5 && r.chapters.length <= 6, w, `${r.chapters.length} chapters`); let last = 0; for (const c of r.chapters) { const cw = `${w} "${c.title}"`; need(c.hearts > last && c.hearts <= 10, cw, `hearts ${c.hearts}`); last = c.hearts; lines(c.lines, cw); for (const o of c.choices || []) need(o.text && o.reply && o.points >= 0, cw, 'choice'); reward(c.reward, cw); for (const k of K(c.reward.points || {})) if (!c.requires) need(metAt(REGULARS[k].unlock) <= Math.max(metAt(r.unlock), 1) + 6 && REGULARS[k].unlock.type !== 'quest', cw, `could introduce ${k} too early`); if (c.reward.recipe) need(RECIPES[c.reward.recipe]?.unlock.regular === r.id, cw, 'teaches a recipe that belongs elsewhere'); if (c.reward.pet) petFrom.add(c.reward.pet); if (c.requires) need(PROJECTS[c.requires.project] || REGULARS[c.requires.met], cw, 'requires'); }
  need(r.chatter.length >= 10, w, `${r.chatter.length} chatter lines`); for (const c of r.chatter) if (typeof c !== 'string') { need(c.text, w, 'chatter text'); if (c.festival) need(FESTIVALS[c.festival], w, `chatter festival ${c.festival}`); if (c.weather) need(WEATHER[c.weather], w, `chatter weather ${c.weather}`); if (c.project) need(PROJECTS[c.project], w, `chatter project ${c.project}`); if (c.season !== undefined) need(SEASON_OK(c.season), w, 'chatter season'); }
}
look(ODALYS.look, 'odalys');
for (const s of V(STAFF)) { const w = 'staff ' + s.id; look(s.look, w); need(ROLES.includes(s.role), w, `role ${s.role}`); need(s.hire > 0 && s.wage > 0 && s.bio, w, 'hire, wage or bio'); need(s.traits.length, w, 'traits'); for (const t of s.traits) { effect(t.effect, w); need(t.name && t.desc, w, 'trait text'); } need(s.unlock.type === 'level' ? s.unlock.level <= MAX_LEVEL : REGULARS[s.unlock.regular], w, 'unlock'); need(s.lines.hire && s.lines.idle.length && s.lines.tired && s.lines.levelUp, w, 'lines'); }
for (const p of V(PETS)) { const w = 'pet ' + p.id, coat = PET_OPTIONS.coats[p.kind]?.[p.coat]; need(coat, w, `coat ${p.kind}/${p.coat}`); if (coat) need(coat.join() === p.colors.join(), w, 'colours differ from the coat'); effect(p.trait.effect, w); if (p.unlock.type === 'hearts') need(petFrom.has(p.id) && REGULARS[p.unlock.regular].chapters.some((c) => c.hearts === p.unlock.hearts && c.reward.pet === p.id), w, 'no chapter brings it'); }

// ---------------------------------------------------------------- calendar
need(SEASONS.length === 4, 'SEASONS', 'four of them'); for (const w of V(WEATHER)) { need(w.likes.every((t) => TAGS.includes(t)), 'weather ' + w.id, 'likes'); need(w.lines.length, 'weather ' + w.id, 'lines'); } for (let s = 0; s < 4; s++) need(Math.abs(V(WEATHER).reduce((a, w) => a + w.chance[s], 0) - 1) < 1e-6, 'WEATHER', `chances of season ${s} do not sum to 1`);
for (const f of V(FESTIVALS)) { const w = 'festival ' + f.id; need(SEASON_OK(f.season) && f.day >= 1 && f.day <= ECO.SEASON_DAYS, w, 'date'); need(RECIPES[f.recipe]?.unlock.festival === f.id, w, `recipe ${f.recipe}`); for (const k of K(RECIPES[f.recipe]?.ingredients || {})) need(f.supplies[k], w, `supplies lack ${k}`); bag(f.supplies, INGREDIENTS, w, 'ingredient'); effect(f.bonus, w); lines(f.greeting, w); goal(f.goal, w); reward(f.reward, w); }
const effects = (e, w) => { for (const k of K(e || {})) need(['money', 'gems', 'xp', 'ingredients', 'items', 'points', 'hearts', 'buff', 'customers', 'special'].includes(k), w, `effect key ${k}`); bag(e?.ingredients, INGREDIENTS, w, 'ingredient'); bag(e?.items, ITEMS, w, 'item'); bag(e?.points, REGULARS, w, 'regular'); if (e?.buff) { effect(e.buff, w); need(e.buff.days > 0, w, 'buff days'); } };
for (const e of V(EVENTS)) { const w = 'event ' + e.id, c = e.cond || {}; need(['morning', 'open', 'evening'].includes(e.when), w, `when ${e.when}`); lines(e.lines, w); need(WHO.has(e.who), w, `who ${e.who}`); need(e.choices?.length >= 2 || e.effects, w, 'nothing happens'); for (const o of e.choices || []) { need(o.text && o.reply, w, 'choice text'); effects(o.effects, w); } effects(e.effects, w); if (REGULARS[e.who]) need(c.met === e.who || c.project, w, 'speaker may not have been met'); if (c.met) need(REGULARS[c.met], w, 'met'); if (c.project) need(PROJECTS[c.project], w, 'project'); if (c.zone) need(ECO.ZONE_UNLOCKS[c.zone], w, 'zone'); if (c.staff && c.staff !== true) need(STAFF[c.staff], w, 'staff'); for (const q of arr(c.weather)) need(WEATHER[q], w, 'weather'); for (const q of arr(c.season)) need(SEASON_OK(q), w, 'season'); }

// ---------------------------------------------------------------- goals to work towards
need(PROJECT_ORDER.length === 10 && PROJECT_ORDER.every((id) => PROJECTS[id]), 'PROJECT_ORDER', 'ten projects');
for (const p of V(PROJECTS)) { const w = 'project ' + p.id; need(REGULARS[p.lead], w, 'lead'); if (p.requires) { need(PROJECTS[p.requires], w, 'requires'); need(PROJECTS[p.requires].level <= p.level, w, 'requires a later project'); } for (const s of p.stages) { need(s.cost > 0, w, 'cost'); bag(s.items, INGREDIENTS, w, 'ingredient'); for (const k of K(s.items || {})) need(INGREDIENTS[k].level <= p.level, w, `asks for ${k} before it is sold`); lines(s.beat, w); } effect(p.bonus, w); lines(p.done, w); const c = projectCost(p); need(c >= 2000 && c <= 150000, w, `costs ${c}`); }
need(MAIN_QUESTS.length === K(QUESTS).length, 'MAIN_QUESTS', 'length'); const doneAt = {}; MAIN_QUESTS.forEach((id, n) => { doneAt[id] = n; });
for (const q of V(QUESTS)) {
  const w = 'quest ' + q.id; need(WHO.has(q.giver), w, `giver ${q.giver}`); need(q.desc && q.hint, w, 'desc or hint'); need(q.goals.length, w, 'goals'); q.goals.forEach((g) => goal(g, w)); reward(q.reward, w); lines(q.start, w); lines(q.done, w); for (const r of q.requires) need(doneAt[r] < doneAt[q.id], w, `requires ${r}`);
  for (const g of q.goals) { const at = q.level; if (g.project) need(PROJECTS[g.project].level <= at, w, `project ${g.project} opens at ${PROJECTS[g.project].level}`); if (g.zone) need(ECO.ZONE_UNLOCKS[g.zone].level <= at, w, `zone ${g.zone} opens at ${ECO.ZONE_UNLOCKS[g.zone].level}`); if (g.regular) { need(metAt(REGULARS[g.regular].unlock) <= at, w, `${g.regular} not met by level ${at}`); if (g.type === 'hearts') need(g.n <= 10, w, 'hearts'); if (REGULARS[g.regular].unlock.quest) need(doneAt[REGULARS[g.regular].unlock.quest] < doneAt[q.id], w, 'regular arrives later'); }
    if (g.recipe) { const u = RECIPES[g.recipe].unlock; need(u.type === 'start' || (u.type === 'level' && u.level <= at) || (u.type === 'quest' && doneAt[u.quest] < doneAt[q.id]), w, `recipe ${g.recipe} not guaranteed`); } if (g.type === 'menu') need(g.n <= ECO.menuSlots(at), w, 'menu slots'); if (g.type === 'hire') need(V(STAFF).filter((s) => s.unlock.level <= at).length >= g.n, w, 'staff'); if (g.type === 'learn' && g.unlock) need(V(RECIPES).filter((r) => r.unlock.type === g.unlock && (r.unlock.level || 1) <= at).length >= g.n, w, 'recipes to discover'); if (g.tag) need(V(RECIPES).some((r) => r.tags.includes(g.tag) && r.unlock.level <= at), w, 'tag'); }
}
const tplIds = new Set(); for (const t of ORDER_TEMPLATES) { const w = 'order ' + t.id; need(!tplIds.has(t.id), w, 'duplicate'); tplIds.add(t.id); goal(t.goal, w, true); if (t.who) { need(REGULARS[t.who], w, 'who'); need(metAt(REGULARS[t.who].unlock) <= t.level, w, `asked by ${t.who} before they arrive`); need(REGULARS[t.who].unlock.type !== 'quest', w, 'who arrives with the story, which a level cannot promise'); } need(t.thanks && t.text && t.days > 0, w, 'text'); for (const m of (t.text + t.thanks + t.goal.label).matchAll(/\{(\w+)\}/g)) need(['who', 'recipe', 'n', 'tag', 'crop', 'item', 'cafe', 'hero'].includes(m[1]), w, `placeholder ${m[1]}`); if (t.goal.tag && !/\{/.test(t.goal.tag)) need(V(RECIPES).some((r) => r.tags.includes(t.goal.tag) && ['level', 'start'].includes(r.unlock.type) && (r.unlock.level || 1) <= t.level), w, `nothing ${t.goal.tag} by level ${t.level}`); if (t.goal.cat) need(V(RECIPES).some((r) => r.cat === t.goal.cat && (r.unlock.type === 'start' || r.unlock.level <= t.level)), w, `nothing in ${t.goal.cat} by level ${t.level}`); if (['plant', 'water', 'harvest'].includes(t.goal.type)) need(t.level >= ECO.ZONE_UNLOCKS.garden.level, w, 'before the garden'); }
const caps = { recipes: K(RECIPES).length, discoveries: V(RECIPES).filter((r) => r.unlock.type === 'experiment').length, mastered: K(RECIPES).length, masteryStars: K(RECIPES).length * 5, met: K(REGULARS).length, bestFriends: K(REGULARS).length, hearts: K(REGULARS).length * 10, chapters: V(REGULARS).reduce((a, r) => a + r.chapters.length, 0), projects: 10, stages: 30, zones: 3, pets: K(PETS).length, level: MAX_LEVEL, stars: 5, hired: K(STAFF).length, quests: MAIN_QUESTS.length, upgrades: V(UPGRADES).reduce((a, u) => a + u.costs.length, 0) };
for (const a of V(ACHIEVEMENTS)) { const w = 'achievement ' + a.id; need(STATS[a.stat], w, `stat ${a.stat}`); need(a.target > 0 && a.name && a.desc, w, 'fields'); if (caps[a.stat]) need(a.target <= caps[a.stat], w, `target ${a.target} is out of reach (${caps[a.stat]})`); reward(a.reward, w); }
need(ACHIEVEMENTS.chap126.target === caps.chapters && ACHIEVEMENTS.recipes131.target === caps.recipes && ACHIEVEMENTS.disc25.target === caps.discoveries, 'achievements', `completion targets: chapters ${caps.chapters}, recipes ${caps.recipes}, discoveries ${caps.discoveries}`);
for (const u of V(UPGRADES)) { const w = 'upgrade ' + u.id; effect(u.effect, w); need(u.level >= 1 && u.level <= MAX_LEVEL, w, 'level'); need(u.costs.length === u.notes.length, w, 'notes'); need(u.costs.every((c, i) => c > 0 && (!i || c > u.costs[i - 1])), w, 'costs must climb'); if (u.gems) need(u.gems.length === u.costs.length, w, 'gems'); need(ECO.EFFECTS[u.effect.key].mode !== 'flag' || u.costs.length === 1, w, 'a flag needs one level'); }
need(LEVELS.length === MAX_LEVEL, 'LEVELS', 'length'); for (const l of LEVELS) { need(l.level === 1 || l.unlocks.length, 'level ' + l.level, 'unlocks nothing'); need(l.text, 'level ' + l.level, 'no text'); need(l.level < 3 || l.xp > LEVELS[l.level - 2].xp, 'level ' + l.level, 'xp must climb'); reward(l.reward, 'level ' + l.level); }
for (const [t, i] of Object.entries(ITEMS)) { need((i.unlock?.level ?? 1) <= MAX_LEVEL, 'item ' + t, 'never unlocks'); need(i.price >= 20 && i.price <= 12000, 'item ' + t, `price ${i.price}`); } for (const z of V(ECO.ZONE_UNLOCKS)) need(z.level <= MAX_LEVEL, 'zone ' + z.id, 'level');
for (const [m, l] of Object.entries(MOOD_LINES)) need(l.length >= 5, 'mood ' + m, 'too few lines'); for (let s = 1; s <= 5; s++) need(REVIEWS.filter((r) => r.stars === s).length >= 8, 'reviews', `few with ${s} stars`);

// ---------------------------------------------------------------- text hygiene over everything
const flat = []; const walk = (v, p) => { if (typeof v === 'string') flat.push([p, v]); else if (v && typeof v === 'object') for (const k of K(v)) walk(v[k], p + '.' + k); };
for (const [n, t] of Object.entries({ RECIPES, INGREDIENTS, REGULARS, STAFF, PETS, SEASONS, WEATHER, FESTIVALS, EVENTS, PROJECTS, QUESTS, ORDER_TEMPLATES, ACHIEVEMENTS, CROPS, MOOD_LINES, REVIEWS, JOURNAL, UPGRADES, LEVELS, TIPS, CREDITS })) walk(t, n);
for (const [p, s] of flat) { need(!/\p{Extended_Pictographic}/u.test(s), p, 'emoji'); need(!/\w'\w/.test(s), p, `straight apostrophe: ${s.slice(0, 40)}`); need(!/ {2}|undefined|TODO/.test(s), p, `untidy text: ${s.slice(0, 40)}`); }
const spoken = new Map(); for (const r of V(REGULARS)) for (const c of r.chatter) { const s = c.text || c; if (spoken.has(s)) bad('chatter', `repeated: ${s}`); spoken.set(s, r.id); }

const count = (t) => (Array.isArray(t) ? t.length : K(t).length);
console.table({ recipes: count(RECIPES), ingredients: count(INGREDIENTS), crops: count(CROPS), regulars: count(REGULARS), chapters: caps.chapters, 'chapter lines': V(REGULARS).flatMap((r) => r.chapters).reduce((a, c) => a + c.lines.length + (c.choices?.length || 0) * 2, 0), chatter: spoken.size, staff: count(STAFF), pets: count(PETS), projects: count(PROJECTS), quests: count(QUESTS), 'order templates': count(ORDER_TEMPLATES), achievements: count(ACHIEVEMENTS), upgrades: `${count(UPGRADES)} (${caps.upgrades} levels)`, levels: count(LEVELS), events: count(EVENTS), festivals: count(FESTIVALS), 'mood lines': V(MOOD_LINES).flat().length, reviews: count(REVIEWS), 'journal notes': JOURNAL.notes.length, tips: count(TIPS), credits: count(CREDITS), words: flat.reduce((a, [, s]) => a + s.split(/\s+/).length, 0) });
const by = {}; for (const r of V(RECIPES)) by[r.unlock.type] = (by[r.unlock.type] || 0) + 1; console.log('recipes by unlock', by, 'serve kinds unused:', SERVE_KINDS.filter((k) => !V(RECIPES).some((r) => r.serve.kind === k)).join(', ') || 'none');

if (process.argv.includes('--economy')) {
  const rows = []; let day = 1, xp = 0, level = 1, money = 0;
  while (day <= 160) {
    const menu = V(RECIPES).filter((r) => (r.unlock.type === 'start' || r.unlock.level <= level) && makeable(r) <= level).sort((a, b) => b.price - a.price).slice(0, ECO.menuSlots(level)), avg = (f) => menu.reduce((a, r) => a + f(r), 0) / menu.length;
    const n = ECO.customersPerDay(level, 4.2) * (1 + level * 0.008) * ECO.ITEMS_PER_CUSTOMER, net = n * avg((r) => r.price * 1.12 - recipeCost(r)) - V(STAFF).filter((s) => s.unlock.level <= level).slice(-Math.min(8, 1 + Math.floor(level / 5))).reduce((a, s) => a + s.wage, 0);
    money += net; xp += n * avg((r) => ECO.xpForServe(r.tier)) * 1.1; while (level < MAX_LEVEL && xp >= LEVELS[level].total) level++; if (day === 1 || day % 10 === 0) rows.push({ day, level, dishes: Math.round(n), 'net a day': Math.round(net), 'earned so far': Math.round(money) }); day++;
  }
  console.table(rows); console.log('sinks', { projects: V(PROJECTS).reduce((a, p) => a + projectCost(p), 0), upgrades: V(UPGRADES).reduce((a, u) => a + u.costs.reduce((x, y) => x + y, 0), 0), zones: V(ECO.ZONE_UNLOCKS).reduce((a, z) => a + z.cost, 0), 'one of every item': V(ITEMS).reduce((a, i) => a + i.price, 0), hiring: V(STAFF).reduce((a, s) => a + s.hire, 0) });
}
if (problems.length) { console.log(`\n${problems.length} problems`); for (const p of problems) console.log(' -', p); process.exitCode = 1; } else console.log('\nAll content checks out.');
