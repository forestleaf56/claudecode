// The daily rhythm: phases, clock, weather, summary; plus shopping, decorating, zones, garden, pets and settings.
import { RECIPES } from '../data/recipes.js';
import { REGULARS } from '../data/regulars.js';
import { STAFF } from '../data/staff.js';
import { WEATHER } from '../data/events.js';
import { PETS } from '../data/pets.js';
import { CROPS, START_PLOTS } from '../data/garden.js';
import { ITEMS } from '../props/catalog.js';
import { PLOTS, DOOR } from '../core/layout.js';
import { ECO, MIN_PER_SEC, blankDay, clamp, defaultSettings } from './core.js';

const FALLBACK_WEATHER = [{ sunny: 5, cloudy: 3, rain: 3, fog: 1 }, { sunny: 8, cloudy: 2, rain: 1, storm: 1 }, { sunny: 4, cloudy: 4, rain: 3, fog: 2, storm: 1 }, { snow: 5, cloudy: 4, sunny: 3, fog: 1 }];
const quarter = (r) => ((Math.round(+r || 0) % 4) + 4) % 4;
export function installDay(G) {
  const act = G.act, S = () => G.s, R = () => G.rand();
  G.closeAt = () => ECO.HOURS.close + G.eff('lateHours');
  // ------------------------------------------------------------------ weather
  const weights = (se) => {
    const w = {}; for (const [id, d] of Object.entries(WEATHER)) { const src = [d.weights, d.chance, d.seasons, d.weight, d.odds].find(Array.isArray), v = src?.[se]; if (typeof v === 'number' && v > 0) w[id] = v; }
    return Object.keys(w).length ? w : FALLBACK_WEATHER[se];
  };
  G.weatherOn = (day) => {
    if (day <= 2) return 'sunny'; const se = G.seasonOf(day); if (G.festivalOn(day)) return se === 3 ? 'snow' : 'sunny';
    const w = weights(se); let x = G.dayRand(day, 3)() * Object.values(w).reduce((a, b) => a + b, 0); for (const [k, v] of Object.entries(w)) if ((x -= v) <= 0) return k; return 'sunny';
  };
  G.forecast = (n = 3) => Array.from({ length: n }, (_, i) => { const d = S().time.day + i + 1; return { day: d, weather: G.weatherOn(d), season: G.seasonOf(d), festival: G.festivalOn(d)?.id || null, regulars: G.metOrKnown().filter((id) => G.visitsOn(id, d)) }; });

  // ------------------------------------------------------------------ phases
  act.openCafe = () => {
    const s = S(), t = s.time; if (t.phase !== 'prep') return G.no(t.phase === 'evening' ? 'It is late. Tomorrow, then' : 'Already open'); if (G.scene) return G.no('Someone is talking');
    if (!G.world.seats.some((q) => q.ok) && !G.world.queueLines.length) return G.no('Guests need a seat or a till'); if (!Object.values(s.recipes).some((r) => r.onMenu)) return G.no('Put something on the menu first');
    if (!G.menuAvailable().length) { G.restock(1); if (!G.menuAvailable().length) { if (s.money > 15) return G.no('Nothing can be cooked: check the pantry and stations'); G.gift(); } }
    t.phase = 'open'; t.minutes = ECO.HOURS.open; if (t.speed === 0) t.speed = 1; G.beginService(); G.eventAt = 560 + R() * 380; G.stat('daysOpen'); G.count('openCafe'); G.emit('day:open', { day: t.day }); return G.ok();
  };
  G.gift = () => { const s = S(); for (const [k, n] of Object.entries({ coffeeBeans: 8, milk: 6, blackTea: 6, flour: 4, butter: 4, honey: 3, oats: 4 })) s.pantry[k] = Math.max(s.pantry[k] || 0, n); G.toast('A neighbour left a crate of basics on the step', 'heart', 'good'); };
  act.closeCafe = () => { if (S().time.phase !== 'open') return G.no('The café is not open'); startClosing(); return G.ok(); };
  const startClosing = () => { const t = S().time; t.phase = 'closing'; G.closeT = 0; G.rushed = false; if (G.spawn) G.spawn.regs = []; G.closingRush(false); G.emit('day:close', { day: t.day }); G.emit('time:closing', {}); };
  const payWages = () => {
    const s = S(); let wages = 0; for (const [id, st] of Object.entries(s.staff)) {
      if (!st.hired) continue; const w = G.wageOf(id); if (s.money >= w) { G.pay(-w, 'wage'); wages += w; st.mood = clamp((st.mood ?? 0.8) + 0.02); } else { G.toast(`${STAFF[id].name} says the wages can wait`, 'staff', 'info'); st.mood = clamp((st.mood ?? 0.8) - 0.15, 0.1); }
    } return wages;
  };
  const startEvening = () => {
    const s = S(), t = s.time, hero = G.entities.hero; for (const e of [...G.entities.staff, hero]) { for (const h of e.held) G.stockDisplay(h); e.held = []; if (e !== hero) { e.task = null; G.stop(e); } }
    for (const j of s.jobs) while (j.count > 0 && G.stockDisplay({ recipe: j.recipe, quality: j.quality })) j.count--; s.jobs = []; if (G.minigame) act.cancelMinigame(); for (const q of G.world.seats) q.dish = null; G.dirt.length = 0;
    const wages = payWages(); t.phase = 'evening'; t.minutes = Math.max(t.minutes, 19 * 60 + 15); const d = s.today, fest = G.endFestival(), avg = d.ratings.length ? d.ratings.reduce((a, b) => a + b, 0) / d.ratings.length : 0, best = Object.entries(d.recipes).sort((a, b) => b[1] - a[1])[0];
    G.count('endDay'); G.stat('days'); G.statMax('bestDay', d.earned + d.tips); G.statMax('bestServed', d.served); if (avg >= 4.5 && d.served >= 5) G.stat('greatDays'); if (d.lost === 0 && d.served >= 5) G.stat('spotlessDays');
    const rep = { day: t.day, season: t.season, served: d.served, lost: d.lost, lostSeat: d.lostSeat || 0, lostSlow: d.lostSlow || 0, lostDirty: d.lostDirty || 0, lostSold: d.lostSold || 0, earned: d.earned, tips: d.tips, spent: d.spent, wages, net: d.earned + d.tips - d.spent - wages, stars: +avg.toFixed(2), reputation: +s.stars.toFixed(2), bestRecipe: best?.[0] || null, bestCount: best?.[1] || 0, perfect: d.perfect, xp: d.xp, levelUps: d.levelUps, regulars: [...new Set(d.regulars)], reviews: s.reviews.filter((r) => r.day === t.day).slice(0, 4), festival: fest, tomorrow: G.forecast(1)[0] };
    s.history.push({ day: t.day, money: s.money, served: d.served, stars: rep.stars, net: rep.net }); if (s.history.length > 60) s.history.shift(); G.lastReport = rep; s.flags.report = rep; G.emit('day:summary', { report: rep }); eveningGuests(); G.rollEvent('evening', 0.3); G.questsDirty = true;
  };
  const eveningGuests = () => { // friends with a story to tell linger after closing
    const ids = G.metOrKnown().filter((id) => G.chapterReady(id)).slice(0, 3), seats = G.world.seats.filter((q) => q.ok && !q.who).sort((a, b) => b.comfy - a.comfy);
    ids.forEach((id, i) => { const q = seats[i]; if (!q) return; const d = REGULARS[id], e = G.agent({ kind: 'regular', regular: id, name: d.name, look: d.look, tags: [], wants: [], state: 'guest', x: DOOR.x + (i - 1) * 0.5, z: DOOR.z + 0.7 + i * 0.5, heading: Math.PI, bubble: { kind: 'talk' } }); e.party = { id: 'g' + id, m: [e], state: 'guest', t: 0 }; q.who = e; e.claim = q.key; G.entities.customers.push(e); G.walk(e, q.ap.x, q.ap.z, () => G.sitDown(e, q)); });
  };
  act.skipToEvening = () => { const t = S().time; if (t.phase === 'open') startClosing(); if (t.phase !== 'closing') return G.no('The day is already done'); G.closingRush(true); return G.ok(); };
  G.tickNight = (dt) => { if (G.night == null || G.scene) return; G.night = Math.max(0, G.night - dt); if (!G.night && !act.nextDay().ok) G.night = null; };
  act.nextDay = () => {
    const s = S(), t = s.time; if (t.phase !== 'evening') return G.no('Finish the day first'); if (G.scene) return G.no('Someone is talking');
    if (G.seasonOf(t.day + 1) !== t.season && G.night !== 0) { G.night ??= 0.6; return G.ok({ night: true }); } G.night = null; // a new season redresses the whole town: the view goes dark first (see tickNight)
    G.clearCustomers();
    t.day++; const season = G.seasonOf(t.day), changed = season !== t.season; t.season = season; t.year = 1 + Math.floor((t.day - 1) / ECO.YEAR_DAYS); t.minutes = 420; t.phase = 'prep'; t.weather = G.weatherOn(t.day); s.today = blankDay(); s.buffs = s.buffs.filter((b) => b.until >= t.day);
    G.growGarden(); G.overnightDisplay(); for (const st of Object.values(s.staff)) st.mood = clamp((st.mood ?? 0.8) + 0.35);
    if (changed) for (const [id, r] of Object.entries(s.recipes)) if (r.onMenu && RECIPES[id]?.season != null && RECIPES[id].season !== season) r.onMenu = false;
    G.refreshEffects(); const dm = G.eff('dailyMoney'); if (dm > 0) G.pay(dm, 'daily'); G.computeCozy(); G.expireOrders(); G.makeOffers(); if (changed) G.emit('season', { season }); G.emit('weather', { weather: t.weather }); G.startFestival(); G.refreshEffects(); G.rollEvent('morning', 0.4);
    if (s.flags.autoRestock) { const r = G.restock(1.1, s.money * 0.8); if (r.bought) G.toast(`Pantry topped up for ${r.spent} coins`, 'crate', 'info'); } if (s.money < 20 && !G.menuAvailable().length) G.gift();
    G.questsDirty = true; G.syncStaff(); G.emit('day:start', { day: t.day, weather: t.weather, season, festival: s.today.festival }); return G.ok({ day: t.day });
  };
  G.tickTime = (dt) => {
    const t = S().time;
    if (t.phase === 'open') { t.minutes += dt * MIN_PER_SEC; if (G.eventAt && t.minutes > G.eventAt) { G.eventAt = 0; G.rollEvent('open', 0.4); } if (t.minutes >= G.closeAt()) startClosing(); }
    else if (t.phase === 'closing') { G.closeT = (G.closeT || 0) + dt; t.minutes = Math.min(ECO.HOURS.bedtime - 60, t.minutes + dt * MIN_PER_SEC * 0.7); if (G.closeT > 40 && !G.rushed) { G.rushed = true; G.closingRush(true); } if (G.closeT > 100 || !G.entities.customers.some((e) => e.state !== 'leaving')) startEvening(); }
    else if (t.phase === 'evening') t.minutes = Math.min(ECO.HOURS.bedtime - 30, t.minutes + dt * 0.35);
  };

  // ------------------------------------------------------------------ furniture
  const inStock = (type) => ITEMS[type].season == null || ITEMS[type].season === S().time.season;
  const take = (type) => { const st = S().storage; if (--st[type] <= 0) delete st[type]; };
  const item = (uid) => S().items.find((i) => i.uid === uid);
  G.itemPrice = (type) => Math.round(ITEMS[type]?.price || 0);
  act.buyItem = (type, n = 1) => {
    const d = ITEMS[type], s = S(); n = clamp(Math.floor(n) || 1, 1, 20); if (!d) return G.no('Unknown item'); if (s.level < (d.unlock?.level || 1)) return G.no(`Opens at level ${d.unlock.level}`); if (!inStock(type)) return G.no(`Only sold in ${ECO.SEASON_IDS[d.season]}`);
    const c = G.itemPrice(type) * n; if (s.money < c) return G.no('Not enough coins'); G.pay(-c, 'item'); s.storage[type] = (s.storage[type] || 0) + n; G.stat('itemsBought', n); G.count('buyItem', { item: type, itemCat: d.cat, n }); G.questsDirty = true; return G.ok();
  };
  act.placeItem = (key, x, z, rot = 0, style) => {
    const s = S(); if (item(key)) return act.moveItem(key, x, z, rot); const d = ITEMS[key]; if (!d) return G.no('Unknown item'); rot = quarter(rot); const c = G.canPlace(key, x, z, rot); if (!c.ok) return c; if (!(s.storage[key] > 0)) { const b = act.buyItem(key); if (!b.ok) return b; }
    take(key); const it = { uid: G.uid(), type: key, x, z, rot, style: d.styles.some((q) => q.id === style) ? style : d.styles[0]?.id || 'default', ...(d.wall ? { wall: true } : {}) }; s.items.push(it); G.rebuild(); G.stat('placed'); G.emit('item:place', { item: it }); G.questsDirty = true; return G.ok({ uid: it.uid });
  };
  act.moveItem = (uid, x, z, rot) => { const it = item(uid); if (!it) return G.no('That is gone'); rot = quarter(rot ?? it.rot); const c = G.canPlace(it.type, x, z, rot, uid); if (!c.ok) return c; Object.assign(it, { x, z, rot }); G.rebuild(); G.emit('item:place', { item: it, moved: true }); return G.ok({ uid }); };
  const cannotLose = (uid) => { const it = item(uid); if (!it) return G.no('That is gone'); if (S().jobs.some((j) => j.uid === uid)) return G.no('Something is cooking on it'); if (ITEMS[it.type].station === 'display' && G.displayCount() > 0 && S().items.filter((i) => ITEMS[i.type].station === 'display').length < 2) return G.no('Empty the display first'); return null; };
  const remove = (uid, how) => { const s = S(), i = s.items.findIndex((q) => q.uid === uid), it = s.items[i]; s.items.splice(i, 1); G.rebuild(); G.emit('item:pickup', { item: it, ...how }); G.questsDirty = true; return it; };
  act.storeItem = (uid) => { const no = cannotLose(uid); if (no) return no; const it = remove(uid); S().storage[it.type] = (S().storage[it.type] || 0) + 1; return G.ok(); };
  G.sellValue = (type) => Math.round((ITEMS[type]?.price || 0) * clamp(0.6 * G.mult('sellPrice'), 0, 0.95));
  act.sellItem = (key) => { let type = key; if (ITEMS[key]) { if (!(S().storage[key] > 0)) return G.no('None in storage'); take(key); } else { const no = cannotLose(key); if (no) return no; type = remove(key, { sold: true }).type; } G.pay(G.sellValue(type), 'resale'); G.emit('item:sell', { item: { type } }); return G.ok({ money: G.sellValue(type) }); };
  act.setItemStyle = (uid, style) => { const it = item(uid); if (!it) return G.no('That is gone'); if (!ITEMS[it.type].styles.some((q) => q.id === style)) return G.no('No such colour'); it.style = style; G.computeCozy(); G.emit('style', { uid, style }); return G.ok(); };
  act.setStyle = (a, b) => { const st = S().cafe.style, o = typeof a === 'string' ? { [a]: b } : a || {}; let n = 0; for (const k of ['floor', 'wall']) if (typeof o[k] === 'string') { st[k] = o[k]; n++; } if (!n) return act.setItemStyle(a, b); G.stat('restyles'); G.emit('style', { ...st }); return G.ok(); };
  act.upgradeStation = (uid) => {
    const it = item(uid); if (!it) return G.no('That is gone'); const nx = ITEMS[it.type].next, d = ITEMS[nx]; if (!d) return G.no('Already the finest there is'); if (S().level < d.unlock.level) return G.no(`Opens at level ${d.unlock.level}`); if (S().jobs.some((j) => j.uid === uid)) return G.no('Something is cooking on it');
    const spot = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].find(([dx, dz]) => G.canPlace(nx, it.x + dx, it.z + dz, it.rot, uid).ok); if (!spot) return G.no('It needs a little more room'); const cost = d.price - G.sellValue(it.type); if (S().money < cost) return G.no('Not enough coins');
    G.pay(-cost, 'item'); Object.assign(it, { type: nx, x: it.x + spot[0], z: it.z + spot[1] }); if (!d.styles.some((q) => q.id === it.style)) it.style = d.styles[0]?.id; G.rebuild(); G.count('buyItem', { item: nx, itemCat: d.cat }); G.stat('stationUpgrades'); G.emit('item:place', { item: it, upgraded: true }); G.questsDirty = true; return G.ok();
  };

  // ------------------------------------------------------------------ zones
  act.unlockZone = (id) => { const z = ECO.ZONE_UNLOCKS[id], s = S(); if (!z) return G.no('Unknown place'); if (s.zones[id]) return G.no('Already open'); if (s.level < z.level) return G.no(`Opens at level ${z.level}`); if (s.money < z.cost) return G.no('Not enough coins'); G.pay(-z.cost, 'zone'); s.zones[id] = true; G.rebuild(); G.stat('zones'); G.addXp(z.level * 15); G.count('zone', { zone: id }); G.questsDirty = true; G.emit('zone:unlock', { id }); return G.ok(); };

  // ------------------------------------------------------------------ garden
  const wet = () => ['rain', 'storm'].includes(S().time.weather) || G.eff('autoWater') > 0, inSeason = (c) => c.seasons.includes(S().time.season);
  G.plotCount = () => (S().zones.garden ? Math.min(12, (START_PLOTS || 6) + G.eff('plots')) : 0);
  G.plotPos = (i) => PLOTS[i];
  G.plotReady = (i) => { const p = S().garden[i]; return !!(p && CROPS[p.crop]) && p.growth >= 1; };
  G.canPlant = (i, crop) => { const c = CROPS[crop]; return !!c && i < G.plotCount() && !S().garden[i] && inSeason(c) && S().level >= c.level && S().money >= c.seedCost; };
  G.growGarden = () => { const s = S(); s.garden.forEach((p, i) => { if (!p) return; const c = CROPS[p.crop]; if (!c) { s.garden[i] = null; return; } if (p.watered && p.growth < 1) { p.growth += ((inSeason(c) ? 1 : 0.34) * G.mult('gardenGrowth')) / Math.max(1, p.regrowing ? c.regrow : c.days); if (p.growth > 0.995) p.growth = 1; } p.watered = wet(); }); };
  act.plant = (i, crop) => {
    const c = CROPS[crop], s = S(); if (!s.zones.garden) return G.no('The garden is still overgrown'); if (!(Number.isInteger(i) && i >= 0 && i < G.plotCount())) return G.no('That bed is not ready'); if (s.garden[i]) return G.no('Something is growing there'); if (!c) return G.no('Pick a seed'); if (s.level < c.level) return G.no(`Seeds arrive at level ${c.level}`); if (!inSeason(c)) return G.no('Wrong season for that one'); if (s.money < c.seedCost) return G.no('Not enough coins');
    G.pay(-c.seedCost, 'seed'); s.garden[i] = { crop, growth: 0, watered: wet() }; s.flags['plot' + i] = crop; G.stat('planted'); G.count('plant', { crop }); G.emit('garden:plant', { plot: i, crop, ...G.plotPos(i) }); return G.ok();
  };
  act.water = (i, _c, by) => { const p = S().garden[i]; if (!p) return G.no('Nothing to water'); if (p.watered) return G.no('It has had plenty to drink today'); p.watered = true; if (by === undefined) G.heroPose('water', 0.9); G.addXp(1); G.stat('watered'); G.count('water', { crop: p.crop }); G.emit('garden:water', { plot: i, ...G.plotPos(i) }); return G.ok({ action: 'water' }); };
  act.harvest = (i, _c, by) => {
    const s = S(), p = s.garden[i], c = p && CROPS[p.crop]; if (!c) return G.no('Nothing to harvest'); if (!G.plotReady(i)) return G.no('Not ready yet'); const n = Math.max(1, Math.round((c.yield[0] + R() * (c.yield[1] - c.yield[0])) * G.mult('gardenYield'))); s.pantry[c.id] = (s.pantry[c.id] || 0) + n; if (c.regrow) { p.growth = 0; p.regrowing = true; } else s.garden[i] = null;
    if (by === undefined) G.heroPose('pickup', 0.6); G.addXp(2 + Math.round(c.seedCost / 6)); G.stat('harvested', n); G.count('harvest', { crop: c.id, n }); if (R() < 0.03 * G.mult('gemChance')) G.gems(1); G.emit('garden:harvest', { plot: i, crop: c.id, n, ...G.plotPos(i) }); return G.ok({ action: 'harvest', n });
  };
  act.releasePlot = (i) => { const s = S(); if (!s.garden[i]) return G.no('Nothing there'); s.garden[i] = null; delete s.flags['plot' + i]; G.emit('garden:harvest', { plot: i, cleared: true, ...G.plotPos(i) }); return G.ok(); };

  // ------------------------------------------------------------------ pets
  G.petUnlocked = (id) => !!PETS[id] && G.unlockedBy(PETS[id].unlock);
  G.petCap = () => 2 + G.world.beds.filter((b) => b.type !== 'pet_bowls').length;
  G.addPet = (o) => { const s = S(), known = Object.values(PETS).find((p) => p.id === o.id || p.name === o.name) || {}; if (known.id && s.pets.some((p) => p.pet === known.id)) return null; const p = { id: G.uid('pet'), pet: known.id || null, kind: o.kind || known.kind || 'cat', coat: o.coat || known.coat, name: String(o.name || known.name || 'Biscuit').slice(0, 20), colors: o.colors || known.colors || ['#e08a3c', '#b85f28', '#fff0dc'] }; s.pets.push(p); G.syncPets(); G.refreshEffects(); G.computeCozy(); G.stat('pets'); G.questsDirty = true; G.emit('pet:adopt', { id: p.id, pet: p }); return p; };
  act.adoptPet = (id, name) => { const d = PETS[id], s = S(); if (!d) return G.no('Unknown pet'); if (s.pets.some((p) => p.pet === id)) return G.no(`${d.name} already lives here`); if (!G.petUnlocked(id)) return G.no(d.unlock.type === 'level' ? `Turns up at level ${d.unlock.level}` : `Ask ${REGULARS[d.unlock.regular]?.name || 'around'}`); if (s.pets.length >= G.petCap()) return G.no('Put out another pet bed first'); if (s.money < d.cost) return G.no('Not enough coins'); if (d.cost) G.pay(-d.cost, 'pet'); return G.ok({ id: G.addPet({ id, name: typeof name === 'string' && name.trim() ? name.trim() : undefined }).id }); };
  act.namePet = (id, name) => { const p = S().pets.find((q) => q.id === id || q.pet === id); if (!p) return G.no('Unknown pet'); name = String(name ?? '').trim().slice(0, 20); if (!name) return G.no('It needs a name'); p.name = name; const e = G.entities.pets.find((q) => q.id === p.id); if (e) e.name = name; return G.ok(); };
  act.pat = (id) => { const e = G.entities.pets.find((q) => q.id === id), p = S().pets.find((q) => q.id === id); if (!e) return G.no('They have wandered off'); const lines = PETS[p?.pet]?.lines, k = 'pet:' + id; e.bubble = { kind: 'heart' }; e.bubbleT = 1.6; if (!S().today.talked[k]) { S().today.talked[k] = 1; G.addXp(4); G.stat('pats'); G.count('pat', { pet: p?.pet }); } G.heroPose('wave', 0.7); G.emit('pet:pat', { id, x: e.x, z: e.z, text: lines ? lines[Math.floor(R() * lines.length)] : null }); return G.ok({ action: 'pet' }); };
  G.syncPets = () => {
    const list = G.entities.pets, s = S(); for (let i = list.length - 1; i >= 0; i--) if (!s.pets.some((p) => p.id === list[i].id)) { G.emit('customer:gone', { entity: list[i] }); list.splice(i, 1); }
    for (const p of s.pets) if (!list.some((e) => e.id === p.id)) { const c = G.nav.nearestFree(4 + R() * 5, 5 + R() * 3); list.push(G.agent({ id: p.id, kind: 'pet', petKind: p.kind, coat: p.coat, name: p.name, colors: p.colors, x: G.nav.px(c), z: G.nav.pz(c), mood: 'idle', t: 1 + R() * 3, speed: 0.8 })); }
  };
  const pick = (l) => l[Math.floor(R() * l.length)];
  const petChoice = (e) => {
    const r = R(), nap = (sec) => { e.mood = 'nap'; e.t = sec + R() * 22; };
    if (r < 0.36) { // a nap: own bed first, comfy chairs only when guests do not need them
      const beds = G.world.beds.filter((b) => b.y !== undefined && !G.entities.pets.some((o) => o !== e && o.bed === b.uid)), comfy = G.world.seats.filter((q) => q.ok && !q.who && !q.dish && q.comfy >= 3), busy = S().time.phase === 'open' && comfy.length < 5; e.t = 1;
      if (beds.length && (R() < 0.6 || busy || !comfy.length)) { const b = pick(beds), c = G.nav.nearestFree(b.x, b.z); e.bed = b.uid; if (G.walk(e, G.nav.px(c), G.nav.pz(c), () => { e.slide = { x0: e.x, z0: e.z, x1: b.x, z1: b.z, h: e.heading, t: 0, d: 0.35, y1: b.y }; nap(18); })) e.t = 30; }
      else if (comfy.length && !busy) { const q = pick(comfy); q.who = e; e.claim = q.key; if (G.walk(e, q.ap.x, q.ap.z, () => { const st = G.seatMap.get(q.key); if (st && st.who === e) { G.sitDown(e, st); nap(16); } else e.t = 1; })) e.t = 30; else q.who = null; }
    } else if (r < 0.5) { const h = G.entities.hero; e.mood = 'idle'; e.t = h.z < 9 && h.x < 12 && G.walk(e, h.x + (R() - 0.5) * 1.4, h.z + (R() - 0.5) * 1.4) ? 5 : 1; }
    else if (r < 0.78) { const x = 0.6 + R() * 11, z = 4 + R() * 4.4; e.mood = 'idle'; e.t = G.nav.walkable(x, z) && G.flood[G.nav.cellAt(x, z)] && G.walk(e, x, z) ? 4 + R() * 4 : 0.3; }
    else { e.mood = R() < 0.5 ? 'sit' : R() < 0.5 ? 'stretch' : 'play'; e.t = 3 + R() * 6; }
  };
  const wake = (e) => { if (e.seat) G.standUp(e); else if (e.sit) { const c = G.nav.nearestFree(e.x, e.z); e.slide = { x0: e.x, z0: e.z, x1: G.nav.px(c), z1: G.nav.pz(c), h: null, t: 0, d: 0.35, y1: null }; } e.sit = null; e.bed = null; e.mood = 'idle'; e.t = 1.5; };
  G.tickPets = (dt) => {
    const crowd = G.parties.some((p) => p.state === 'waitSeat');
    for (const e of G.entities.pets) {
      if (e.bubbleT > 0 && (e.bubbleT -= dt) <= 0) e.bubble = null; e.t -= dt; if (e.seat && e.sit && crowd) wake(e); // guests come first
      if (e.t <= 0 && !e.slide) { if (e.path) G.stop(e); if (e.claim && !e.seat) { const q = G.seatMap.get(e.claim); if (q?.who === e) q.who = null; e.claim = null; } if (e.sit) wake(e); else petChoice(e); }
      G.setAnim(e, e.moving ? 'walk' : e.mood === 'nap' ? 'sleep' : e.mood); G.moveAgent(e, dt);
    }
  };

  // ------------------------------------------------------------------ settings
  act.setSpeed = (n) => { if (![0, 1, 2, 3].includes(n)) return G.no('Unknown speed'); S().time.speed = n; G.emit('speed', { speed: n }); return G.ok(); };
  act.setSetting = (k, v) => { const d = defaultSettings(); if (!Object.hasOwn(d, k)) return G.no('Unknown setting'); if (typeof d[k] === 'number') { v = Number(v); if (!Number.isFinite(v)) return G.no('Not a number'); v = clamp(v, 0, k === 'textSize' ? 2 : 1); } else if (typeof d[k] === 'boolean') v = !!v; else v = String(v); S().settings[k] = v; G.emit('settings', { key: k, value: v, settings: S().settings }); return G.ok(); };
  act.setCafeName = (n) => { n = String(n ?? '').trim().slice(0, 28); if (!n) return G.no('It needs a name'); S().cafe.name = n; G.emit('cafe:name', { name: n }); return G.ok(); };
}
