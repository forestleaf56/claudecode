// createGame: headless café simulation (no DOM, no three). Details of the runtime API live in api.js.
import { serviceStep } from './objective.js';
import { rng } from '../core/rng.js';
import { installCore, newState, migrate, MIN_PER_SEC } from './core.js';
import { installWorld } from './world.js';
import { installCustomers } from './customers.js';
import { installKitchen } from './kitchen.js';
import { installStaff } from './staff.js';
import { installHero } from './hero.js';
import { installProgress } from './progress.js';
import { installDay } from './day.js';
import { RECIPES } from '../data/recipes.js';
import { REGULARS } from '../data/regulars.js';
import { STAFF } from '../data/staff.js';
import { PROJECTS } from '../data/projects.js';
import { PETS } from '../data/pets.js';

export function createGame({ bus } = {}) {
  const G = { bus, act: {}, entities: { hero: null, customers: [], staff: [], pets: [], passers: [] }, s: null, clock: 0, tickN: 0, nearest: null }, E = G.entities;
  [installCore, installWorld, installCustomers, installKitchen, installStaff, installHero, installProgress, installDay].forEach((f) => f(G));
  G.worldChanged = () => { G.pendT = -1; };
  G.liveStats = () => { const s = G.s, m = G.statMax; m('level', s.level); m('money', s.money); m('items', s.items.length); m('stars', s.stars); };
  G.findEntity = (id) => (id === 'hero' ? E.hero : E.customers.find((e) => e.id === id || e.regular === id) || E.staff.find((e) => e.id === id) || E.pets.find((e) => e.id === id) || null);

  const begin = (state) => { // (re)build everything that is not saved
    G.s = state; E.customers.length = E.staff.length = E.pets.length = E.passers.length = 0; G.parties.length = 0; G.queues.clear(); G.dirt.length = 0; G.seatMap = new Map(); G.sceneQueue = []; G.scene = null; G.night = null; G.minigame = null; G.nearest = null; G.spawn = null; G.closeT = 0; G.rushed = false; G.eventAt = 0;
    G.rand = rng((state.seed ^ (state.time.day * 7349)) >>> 0); G.refreshEffects(); E.hero = G.makeHero(); G.rebuild(); const h = E.hero, c = G.nav.cellAt(h.x, h.z);
    if (!(c >= 0 && G.flood[c])) { const f = G.nav.nearestFree(6, 6.4); h.x = G.nav.px(f); h.z = G.nav.pz(f); }
    G.syncStaff(); G.syncPets(); G.questsDirty = true; G.lastReport = state.flags.report || null; if (state.time.phase === 'open') { G.beginService(); G.spawn.regs = G.spawn.regs.filter((q) => q.at > state.time.minutes); }
  };
  const newGame = (opts = {}) => {
    const s = newState(opts); G.s = s; G.addStarter(); if (opts.look) s.hero.look = { ...s.hero.look, ...opts.look }; const name = opts.heroName || opts.name; if (name) s.hero.name = String(name).slice(0, 20); if (opts.cafeName) s.cafe.name = String(opts.cafeName).slice(0, 28); if (opts.settings) Object.assign(s.settings, opts.settings);
    begin(s); bus?.emit('state:replaced', { fresh: true }); return G.ok();
  };
  const load = (json) => { const s = migrate(typeof json === 'string' ? JSON.parse(json) : json); if (!s.items.length) { G.s = s; G.addStarter(); } begin(s); bus?.emit('state:replaced', { fresh: false }); return G.ok(); };
  const serialize = () => { const s = structuredClone({ ...G.s, jobs: G.s.jobs.map((j) => ({ ...j, claim: undefined })) }); return s; };

  const agents = [], moving = () => { agents.length = 0; for (const l of [E.customers, E.staff, E.passers]) for (const e of l) agents.push(e); agents.push(E.hero); return agents; };
  const update = (dt) => {
    if (!(dt > 0)) return; dt = Math.min(dt, 0.25); const t = G.s.time, live = t.phase === 'open' || t.phase === 'closing', speed = live ? t.speed : 1, slow = G.scene ? 0 : G.minigame ? 0.35 : 1, sim = dt * speed * slow, heroDt = dt * (speed > 1 ? Math.sqrt(speed) : 1);
    const n = Math.max(1, Math.ceil(Math.max(sim, heroDt) / 0.05)), h = sim / n, hh = heroDt / n;
    for (let i = 0; i < n; i++) { G.tickN++; G.clock += hh; if (h > 0) { G.tickTime(h); G.tickCustomers(h); G.tickStaff(h); G.tickJobs(h); G.tickPets(h); G.tickPassers(h); G.separate(moving(), h); } G.tickHero(hh); }
    G.tickNight(dt); G.tickScenes(dt); if (G.questsDirty) G.refreshQuests(); if ((G.slowT = (G.slowT || 0) - dt) <= 0) { G.slowT = 1; if (G.achDirty) G.checkAchievements(); G.computeCozy(); G.questsDirty = true; }
  };

  const query = {
    cookable: (st) => Object.values(RECIPES).filter((r) => r.station === st && G.s.recipes[r.id]?.known).map((r) => r.id), canCook: G.canCook, price: G.price, menuSlots: G.menuSlots, upgradeCost: G.upgradeCost, itemPrice: G.itemPrice, sellValue: G.sellValue, marketList: G.market, restockList: G.restockList, openWants: G.openWants, pantryCap: G.pantryCap, carryCap: G.carryCap, displayCap: G.displayCap, displayCount: G.displayCount,
    plotCount: G.plotCount, plotReady: G.plotReady, trainCost: G.trainCost, wage: G.wageOf, staffSlots: G.staffSlots, petCap: G.petCap, forecast: G.forecast, demand: G.demand, unlocksAt: G.unlocksAt, levelTotal: G.levelTotal, effect: G.eff, stationName: G.stationName,
    objective: () => serviceStep({ phase: G.s.time.phase, items: G.s.items, entities: G.entities, jobs: G.s.jobs, display: G.s.display, dirty: G.world.seats.filter((q) => q.dish?.dirty && !q.who), clean: G.world.seats.filter((q) => q.ok && !q.who && !q.dish?.dirty).length, carry: G.carryCap(), slots: (uid) => G.world.stations.find((t) => t.uid === uid)?.slots || 1, menu: Object.keys(G.s.recipes).filter((id) => G.s.recipes[id].known && G.s.recipes[id].onMenu) }, (id) => G.canCook(id).ok !== false),
    questList: () => G.s.quests.active.map(G.questInfo), projectsDone: () => Object.keys(PROJECTS).filter(G.projectDone),
    projectInfo: (id) => { const p = PROJECTS[id]; return { project: p, stage: G.s.projects[id] || 0, given: G.s.gifts[id] || { money: 0, items: {} }, done: G.projectDone(id), open: !!p && G.s.level >= (p.level || 1) && (!p.requires || G.projectDone(p.requires)) }; },
    staffPool: () => Object.keys(STAFF).map((id) => ({ id, available: G.staffAvailable(id), hired: !!G.s.staff[id]?.hired, cost: STAFF[id].hire })), petPool: () => Object.keys(PETS).map((id) => ({ id, available: G.petUnlocked(id), owned: G.s.pets.some((p) => p.pet === id) })),
    regularInfo: (id) => { const r = G.s.regulars[id], d = REGULARS[id]; return { met: !!r?.met, known: !!d && G.unlockedBy(d.unlock), hearts: r?.hearts || 0, points: r?.points || 0, chapterReady: G.chapterReady(id), present: !!G.present(id), gifts: r?.known || {} }; },
  };
  const derived = {
    get cozy() { return G.cozy; }, get cozyNorm() { return G.cozyNorm; }, get cozyParts() { return G.cozyParts; }, get cozyTier() { return Math.min(10, Math.floor(G.cozyNorm * 11)); }, get capacity() { return G.world.seats.filter((q) => q.ok).length; }, get seated() { return G.world.seats.filter((q) => q.who).length; }, get reputation() { return G.s.stars; }, get demand() { return Math.round(G.demand()); }, get dirty() { return G.dirtyCount(); },
    get menuSlots() { return G.menuSlots(); }, get menuCount() { return Object.values(G.s.recipes).filter((r) => r.onMenu).length; }, get carryCap() { return G.carryCap(); }, get pantryCap() { return G.pantryCap(); }, get closeAt() { return G.closeAt(); }, get festival() { return G.festivalToday(); }, get xpNext() { return G.levelTotal(G.s.level + 1); }, get xpPrev() { return G.levelTotal(G.s.level); }, get minutesPerSecond() { return MIN_PER_SEC; }, get staffSlots() { return G.staffSlots(); },
  };
  // ids that would hit Object.prototype instead of a data table are refused before any lookup
  for (const [k, f] of Object.entries(G.act)) G.act[k] = (...a) => (a.some((x) => typeof x === 'string' && x in Object.prototype) ? G.no('Unknown') : f(...a));
  const game = { update, newGame, load, serialize, act: G.act, query, derived, entities: E, canPlace: G.canPlace, snap: G.snap, get state() { return G.s; }, get jobs() { return G.s.jobs; }, get nearest() { return G.nearest; }, get minigame() { return G.minigame; }, get scene() { return G.scene; }, get lastReport() { return G.lastReport; }, get world() { return G.world; }, get dirt() { return G.dirt; }, get seats() { return G.world.seats; }, _G: G };
  newGame({ seed: 20240 }); return game;
}
