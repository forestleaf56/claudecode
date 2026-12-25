// Pantry, prices, cooking jobs, display case, mastery and experiments.
import { ITEMS } from '../props/catalog.js';
import { RECIPES } from '../data/recipes.js';
import { INGREDIENTS } from '../data/ingredients.js';
import { ECO, QUALITY, Q_ORDER, qualityOf, clamp } from './core.js';

export const BAKES = new Set(['bakery', 'dessert', 'savory']);
export function installKitchen(G) {
  const S = () => G.s; G.minigame = null;
  // ---- pantry and market
  G.pantryCap = () => 30 + S().items.reduce((n, i) => n + (ITEMS[i.type]?.station === 'pantry' ? 15 * (ITEMS[i.type].tier || 1) : 0), 0) + G.eff('pantry');
  G.have = (id) => S().pantry[id] || 0;
  G.ingredientCost = (id) => Math.max(1, Math.round((INGREDIENTS[id]?.cost || 1) * G.mult('ingredientCost') * 10) / 10);
  G.market = () => Object.values(INGREDIENTS).filter((i) => (i.level || 1) <= S().level).map((i) => { const max = i.stock ? i.stock + G.eff('rareStock') : Infinity; return { id: i.id, name: i.name, cost: G.ingredientCost(i.id), have: G.have(i.id), left: Math.max(0, max - (S().today.bought[i.id] || 0)), rare: !!i.stock }; });
  G.buyIngredient = (id, n = 1) => {
    const i = INGREDIENTS[id]; n = Math.floor(n); if (!i || !(n > 0)) return G.no('Nothing to buy'); if ((i.level || 1) > S().level) return G.no(`The market sells ${i.name} from level ${i.level}`);
    if (i.stock) { n = Math.min(n, i.stock + G.eff('rareStock') - (S().today.bought[id] || 0)); if (n <= 0) return G.no('Sold out until tomorrow'); }
    n = Math.min(n, G.pantryCap() - G.have(id)); if (n <= 0) return G.no('The pantry is full of that already'); const each = G.ingredientCost(id); n = Math.min(n, Math.floor(S().money / each + 1e-6)); if (n <= 0) return G.no('Not enough coins');
    G.pay(-Math.max(1, Math.round(each * n)), 'stock'); S().pantry[id] = G.have(id) + n; S().today.bought[id] = (S().today.bought[id] || 0) + n; G.count('buyIngredient', { n, item: id }); return G.ok({ n });
  };
  /** what a day needs: expected servings per menu recipe */
  G.restockList = (days = 1) => {
    const need = {}, menu = Object.keys(S().recipes).filter((id) => S().recipes[id].known && S().recipes[id].onMenu && RECIPES[id]); if (!menu.length) return {}; const per = Math.ceil((G.demand() * 1.55 * days) / menu.length) + 2;
    for (const id of menu) for (const [k, q] of Object.entries(RECIPES[id].ingredients)) need[k] = (need[k] || 0) + q * per; const out = {}; for (const [k, q] of Object.entries(need)) { const n = Math.min(q, G.pantryCap()) - G.have(k); if (n > 0 && (INGREDIENTS[k]?.level || 1) <= S().level) out[k] = n; } return out;
  };
  G.restock = (days, budget = S().money) => { // cheapest-first round robin so a small purse still covers the whole menu
    const list = G.restockList(days); let spent = 0, bought = 0; const ids = Object.keys(list).sort((a, b) => G.ingredientCost(a) - G.ingredientCost(b)); for (const frac of [0.34, 0.5, 1]) for (const id of ids) { const n = Math.ceil(list[id] * frac), c = G.ingredientCost(id) * n; if (n <= 0 || spent + c > budget) continue; const r = G.buyIngredient(id, n); if (r.ok) { spent += c; bought += r.n; list[id] -= r.n; } } return { spent: Math.round(spent), bought };
  };

  // ---- recipes
  G.stationsFor = (id) => G.world.stations.filter((q) => q.ok && q.id === id);
  G.canCook = (id) => {
    const r = RECIPES[id], m = S().recipes[id]; if (!r) return G.no('Unknown recipe'); if (!m?.known) return G.no('You do not know this recipe yet'); if (!G.stationsFor(r.station).length) return G.no(`Needs a ${G.stationName(r.station)}`);
    for (const [k, n] of Object.entries(r.ingredients)) if (G.have(k) < n) return G.no(`Out of ${INGREDIENTS[k]?.name || k}`); return G.ok();
  };
  G.stationName = (id) => ({ espresso: 'coffee machine', kettle: 'kettle', coldbar: 'cold bar', oven: 'oven', stove: 'stove', prep: 'prep bench', mixer: 'mixer', icecream: 'ice cream churn' }[id] || id);
  /** can a guest order it right now, counting what is already promised to others */
  G.canServe = (id) => { const r = RECIPES[id]; if (!r || (r.season !== undefined && r.season !== null && r.season !== S().time.season && r.unlock?.type !== 'festival')) return false; if (G.readyCount(id) > G.openWants(id)) return true; if (!G.stationsFor(r.station).length) return false; const pend = G.pendingUse(); return Object.entries(r.ingredients).every(([k, n]) => G.have(k) - (pend[k] || 0) >= n); };
  G.openWants = (id) => { let n = 0; for (const e of G.entities.customers) if (e.state === 'waiting') for (const w of e.wants) if (!w.got && w.recipe === id) n++; return n; };
  G.readyCount = (id) => { let n = 0; for (const j of S().jobs) if (j.recipe === id) n += j.count; for (const d of S().display) if (d.recipe === id) n += d.n; for (const e of [G.entities.hero, ...G.entities.staff]) for (const h of e.held) if (h.recipe === id) n++; return n; };
  G.pendingUse = () => { // ingredients already spoken for by open orders
    if (G.pendT === G.tickN) return G.pendV; const want = {}, use = {}; for (const e of G.entities.customers) if (e.state === 'waiting') for (const w of e.wants) if (!w.got) want[w.recipe] = (want[w.recipe] || 0) + 1; for (const [id, n] of Object.entries(want)) { const k = Math.max(0, n - G.readyCount(id)); if (k) for (const [g, q] of Object.entries(RECIPES[id].ingredients)) use[g] = (use[g] || 0) + q * k; } G.pendT = G.tickN; G.pendV = use; return use;
  };
  /** open orders nobody is cooking yet: [{recipe, n, urgency}] oldest first */
  G.needs = () => { const m = new Map(); for (const e of G.entities.customers) if (e.state === 'waiting') for (const w of e.wants) if (!w.got) { const o = m.get(w.recipe) || { recipe: w.recipe, n: 0, t: 0 }; o.n++; o.t = Math.max(o.t, e.waitT / e.waitMax); m.set(w.recipe, o); } const out = []; for (const o of m.values()) { o.n -= G.readyCount(o.recipe); for (const s of G.entities.staff) if (s.task?.type === 'cook' && s.task.recipe === o.recipe) o.n--; if (o.n > 0) out.push(o); } return out.sort((a, b) => b.t - a.t); };
  G.price = (id) => { const r = RECIPES[id], m = S().recipes[id]; return Math.max(1, Math.round((r.price || 5) * (1 + ECO.MASTERY_PRICE * (m?.stars || 0)) * G.mult('price', { cat: r.cat, station: r.station }))); };
  G.menuSlots = () => ECO.menuSlots(S().level) + G.eff('menuSlots');
  G.learn = (id, quiet) => { const r = RECIPES[id]; if (!r || S().recipes[id]?.known) return false; const on = Object.values(S().recipes).filter((q) => q.onMenu).length < G.menuSlots(); S().recipes[id] = { known: true, mastery: 0, stars: 0, onMenu: on && G.stationsFor(r.station).length > 0 }; if (!quiet) G.emit('recipe:learned', { id }); G.stat('recipes'); G.count('learn', { recipe: id }); return true; };
  G.addMastery = (id, n) => { const m = S().recipes[id]; if (!m) return; m.mastery += n * G.mult('masteryXp'); while (m.stars < 5 && m.mastery >= ECO.MASTERY_XP[m.stars + 1]) { m.stars++; G.emit('recipe:mastered', { id, stars: m.stars }); G.toast(`${RECIPES[id].name}: ${m.stars} star mastery`, 'star', 'good'); if (m.stars === 5) { G.stat('mastered'); G.gems(1); } G.stat('masteryStars'); } };

  // ---- jobs
  const jobsAt = (uid) => S().jobs.filter((j) => j.uid === uid);
  G.freeSlot = (st) => { const u = jobsAt(st.uid); if (u.length >= st.slots) return -1; for (let i = 0; i < st.slots; i++) if (!u.some((j) => j.slot === i)) return i; return -1; };
  G.batchOf = (id) => (BAKES.has(RECIPES[id]?.cat) && RECIPES[id].cat !== 'savory' && G.displayCap() ? (G.eff('displayCase') ? 3 : 2) : 1);
  G.beginJob = (st, id, score, by) => {
    const r = RECIPES[id], c = G.canCook(id); if (!c.ok) return c; const slot = G.freeSlot(st); if (slot < 0) return G.no('That station is busy'); let count = G.batchOf(id); while (count > 1 && !Object.entries(r.ingredients).every(([k, n]) => G.have(k) >= n * count)) count--;
    for (const [k, n] of Object.entries(r.ingredients)) { S().pantry[k] -= n * count; if (S().pantry[k] <= 0) delete S().pantry[k]; if (G.have(k) < 4) G.emit('stock:low', { id: k }); }
    const q = qualityOf(clamp(score * G.mult('quality', { cat: r.cat, station: r.station }), 0, 1.2)); const job = { id: G.uid('j'), uid: st.uid, slot, recipe: id, progress: 0, time: ((r.time || 8) * (q === 'perfect' ? 0.8 : 1) * (1 + (count - 1) * 0.25)) / (st.speed * G.mult('cookSpeed', { station: r.station, cat: r.cat })), quality: q, state: 'working', count, by, waited: 0 };
    S().jobs.push(job); G.stat('cooked', count); G.count('cook', { recipe: id, cat: r.cat, n: count, station: r.station }); G.emit('cook:start', { job }); return G.ok({ job });
  };
  G.tickJobs = (dt) => {
    for (const j of S().jobs) {
      if (j.state === 'working') { if ((j.progress = Math.min(1, j.progress + dt / Math.max(0.5, j.time))) >= 1) { j.state = 'ready'; j.waited = 0; G.emit('cook:ready', { job: j }); } }
      else { j.waited += dt; const lim = 70 + G.eff('burnGuard') * 3; if (j.waited > lim && !j.cooled) { j.cooled = true; const i = Q_ORDER.indexOf(j.quality); if (i > 0) { j.quality = Q_ORDER[i - 1]; G.emit('cook:burn', { job: j }); } } } // gone a little cold: one step down, never ruined
    }
  };
  const toServe = (src) => ({ ...RECIPES[src.recipe].serve, recipe: src.recipe, quality: src.quality, fresh: src.fresh });
  G.takeFromJob = (j, n = 1) => { const out = []; while (n-- > 0 && j.count > 0) { j.count--; out.push(toServe(j)); } if (j.count <= 0) { S().jobs.splice(S().jobs.indexOf(j), 1); G.emit('cook:collect', { job: j }); } return out; };

  // ---- display case
  G.displayCap = () => (G.world ? G.world.displays.filter((d) => d.ok).reduce((n, d) => n + d.cap, 0) : 0) * (G.eff('displayCase') ? 2 : 1);
  G.displayCount = () => S().display.reduce((n, d) => n + d.n, 0);
  G.stockDisplay = (serve) => { if (G.displayCount() >= G.displayCap()) return false; const f = serve.fresh === false ? false : undefined, d = S().display.find((q) => q.recipe === serve.recipe && q.quality === serve.quality && q.fresh === f); if (d) d.n++; else S().display.push({ recipe: serve.recipe, quality: serve.quality, n: 1, fresh: f }); return true; };
  G.takeDisplay = (id) => { const l = S().display.filter((d) => d.recipe === id).sort((a, b) => QUALITY[b.quality] - QUALITY[a.quality])[0]; if (!l) return null; l.n--; if (l.n <= 0) S().display.splice(S().display.indexOf(l), 1); return toServe(l); };
  G.overnightDisplay = () => { S().display = S().display.filter((d) => d.fresh !== false).map((d) => ({ ...d, fresh: false })); const m = []; for (const d of S().display) { const q = m.find((o) => o.recipe === d.recipe && o.quality === d.quality); if (q) q.n += d.n; else m.push(d); } S().display = m; }; // yesterday's bake sells at a discount, then goes to the birds

  // ---- hero crafting
  const act = G.act;
  act.startCook = (uid, id, opts = {}) => {
    if (G.minigame) return G.no('Finish what you are doing first'); const st = G.world.stations.find((q) => q.uid === uid), r = RECIPES[id]; if (!st) return G.no('Pick a station'); if (!r || r.station !== st.id) return G.no('That is made somewhere else'); if (!st.ok) return G.no('Nobody can reach that station');
    const c = G.canCook(id); if (!c.ok) return c; if (G.freeSlot(st) < 0) return G.no('That station is busy'); const m = S().recipes[id], auto = opts.auto && (m.stars >= 1 || S().settings.assist); if (opts.auto && !auto) return G.no('Earn a mastery star to make this by heart');
    if (auto) { G.heroPose('brew', 1.1); return G.beginJob(st, id, 0.6 + m.stars * 0.065 + (G.rand() - 0.5) * 0.12, 'hero'); }
    G.minigame = { stationUid: uid, recipe: id, kind: r.minigame }; G.heroPose({ knead: 'knead', chop: 'chop' }[r.minigame] || 'brew', 60); G.emit('minigame:open', { kind: r.minigame, recipe: id, stationUid: uid }); return G.ok({ minigame: true });
  };
  act.cook = act.startCook;
  act.finishMinigame = (score) => {
    const g = G.minigame; if (!g) return G.no('Nothing on the go'); score = clamp(Number.isFinite(+score) ? +score : 0); if (S().settings.assist) score = Math.max(score, 0.74); G.minigame = null; G.heroPose(null); const st = G.world.stations.find((q) => q.uid === g.stationUid); if (!st) return G.no('The station has moved'); const res = G.beginJob(st, g.recipe, score, 'hero');
    if (res.ok) { G.emit('minigame:result', { score, quality: res.job.quality, recipe: g.recipe }); if (res.job.quality === 'perfect') { G.stat('perfectCrafts'); G.heroPose('cheer', 0.8); } G.statMax('bestScore', Math.round(score * 100)); } return res;
  };
  act.cancelMinigame = () => { if (!G.minigame) return G.no('Nothing to cancel'); G.minigame = null; G.heroPose(null); return G.ok(); };
  act.buyIngredient = (id, n) => G.buyIngredient(id, n);
  act.buyIngredients = (map) => { let n = 0, last = null; for (const [k, q] of Object.entries(map || {})) { const r = G.buyIngredient(k, q); if (r.ok) n += r.n; else last = r; } return n ? G.ok({ n }) : last || G.no('Nothing to buy'); };
  act.restock = () => { const r = G.restock(1); return r.bought ? G.ok(r) : G.no(Object.keys(G.restockList(1)).length ? 'Not enough coins' : 'The pantry is ready for today'); };
  act.autoRestock = (on) => { S().flags.autoRestock = !!on; return G.ok({ on: !!on }); };
  act.toggleMenu = (id) => {
    const m = S().recipes[id], r = RECIPES[id]; if (!m?.known) return G.no('You do not know this recipe yet'); if (m.onMenu) { if (Object.values(S().recipes).filter((q) => q.onMenu).length <= 1) return G.no('Keep at least one thing on the menu'); m.onMenu = false; return G.ok({ on: false }); }
    if (Object.values(S().recipes).filter((q) => q.onMenu).length >= G.menuSlots()) return G.no('The menu is full. Take something off first'); if (!G.stationsFor(r.station).length) return G.no(`Needs a ${G.stationName(r.station)}`); m.onMenu = true; G.count('menu', { recipe: id }); return G.ok({ on: true });
  };
  act.experiment = (ids) => {
    const set = [...new Set(Array.isArray(ids) ? ids : [])].filter((k) => INGREDIENTS[k]).sort(); if (set.length < 2) return G.no('Choose at least two ingredients'); if (set.length > 6) return G.no('That is too much for one bowl'); for (const k of set) if (G.have(k) < 1) return G.no(`Out of ${INGREDIENTS[k].name}`);
    for (const k of set) { S().pantry[k]--; if (!S().pantry[k]) delete S().pantry[k]; } const key = set.join('+'); G.count('experiment', {}); G.stat('experiments'); let near = 0, hint = null, found = null, known = null;
    for (const r of Object.values(RECIPES)) { const a = Object.keys(r.ingredients).sort(); if (a.join('+') === key) { if (S().recipes[r.id]?.known) known = r; else if (r.unlock?.type === 'experiment') found = r; } if (r.unlock?.type === 'experiment' && !S().recipes[r.id]?.known && a.every((k) => (INGREDIENTS[k]?.level || 1) <= S().level)) { const inter = a.filter((k) => set.includes(k)).length / new Set([...a, ...set]).size; if (inter > near) { near = inter; hint = r; } } }
    S().tried[key] = 1; if (found) { G.learn(found.id); G.stat('discoveries'); G.addXp(20 + found.tier * 15); return G.ok({ found: true, recipe: found.id, text: `You invented ${found.name}!` }); }
    G.addXp(3); if (known) return G.ok({ found: false, text: `That is ${known.name}. Still good.` }); const clear = G.eff('hints') > 0; return G.ok({ found: false, closeness: near, hint: near >= 0.5 ? hint.unlock.hint : null, text: near >= 0.75 ? 'So close. One thing is off.' + (clear ? ' ' + (hint.unlock.hint || '') : '') : near >= 0.5 ? 'Promising. Something in there wants to be a recipe.' + (clear ? ' ' + (hint.unlock.hint || '') : '') : near >= 0.3 ? 'Odd, but there is an idea in it.' : 'Best not to write that one down.' });
  };
}
