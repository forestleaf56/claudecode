// The save file and every rule that reads or writes it. No rendering here.
import { makeFoes } from './foes.js';
import { bells } from './wayside.js';
import { runes, toggle, worn } from './runes.js';
import { ringAgain } from './again.js';
import { items, recipes, shops, skillById, tones, xpFor, repOf, REPS, MAX_LEVEL } from './data.js';
import { brews, brewing, brewOf, knows, matchMix, nearMix, weekAt, inSeason, FULL, HEAVY, SETTLE, BELT } from './tinctures.js';
// The least that the parts of a made thing could ever cost at the counters, with every bell mended, every friend made and a honeyed tongue. Nothing that can be made wholly out of bought parts sells for more.
const ware = (value, markup, k) => Math.max(1, Math.round(value * markup * k)), dearest = {};
const least = id => Math.min(...Object.keys(shops).filter(s => shops[s].sells.includes(id) || bells.some(b => b.trade[0] === s && b.trade[1] === id)).map(s => ware(items[id].value, shops[s].markup, REPS.at(-1).price * 0.875)));
const worth = id => dearest[id] ??= Math.max(1, recipes.filter(r => r.id === id).reduce((m, r) => Math.min(m, Object.entries(r.needs).reduce((s, [k, n]) => s + n * least(k), 0)), Infinity));
export const SAVE_KEY = 'thornwake.save', AUTO_KEY = 'thornwake.auto', SETTINGS_KEY = 'thornwake.settings', VERSION = 2;
const fresh = () => ({
  v: VERSION, level: 1, xp: 0, points: 0, coin: 12, skills: [],
  items: { redthread: 2, wardenaxe: 1, quiltcoat: 1 }, equip: { axe: 'wardenaxe', coat: 'quiltcoat', charm: null },
  tones: ['toll'], quests: {}, tracked: 'main', flags: {}, taken: {}, found: ['harrowmere'], kills: {}, ending: null, played: 0,
  rep: { harrowmere: 0, saltmarket: 0, unlisted: 0 }, trust: {}, finale: null,
  bells: {}, hunts: {}, hunt: null, board: { seed: 0, at: 0, done: 0 }, bestiary: {}, finds: [], nine: {}, runes: {}, events: {}, practice: {}, difficulty: 1, cycle: 0,
  delve: { in: null, id: null, step: 0, lit: [] }, // `in` is where she is now, the rest is how far she has come
  brews: {}, mixes: {}, belt: [], hand: null, dregs: 0, day: 0, buffs: {}, blows: 0, // recipes learned, mixtures tried, what is kept to hand, what past doses have left, the day of the fen's year, and what is still at work in her or on the axe
  at: null, health: null, hour: null,
});
// Saves from older versions gain what they lack and lose nothing.
const migrations = {
  1: d => { // lamps kept their state in flags only; quests now remember what was touched and which stages were passed
    const q = d.quests?.lamps; if (q?.stage === 'see') q.marks = [0, 1, 2].filter(i => d.flags?.['lamp' + i] != null);
    if (d.ending) { const m = d.quests.main ??= {}; m.stage = 'after'; m.done = true; m.how = d.ending; }
    for (const [id, k] of [['salt', 'perrin'], ['tally', 'wick'], ['lamps', 'lamps']]) if (d.quests?.[id]?.done && d.flags?.[k]) d.quests[id].how = d.flags[k];
  },
};
export function migrate(d) { for (let v = d.v; v < VERSION; v++) migrations[v]?.(d); d.v = VERSION; return d; }
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
export function makeState(ctx) {
  let rune = new Set(), clock = null; const { events } = ctx, say = (text, kind = 'note') => events.emit('notice', { text, kind });
  const S = {
    data: fresh(), buffs: {}, stats: {},
    // Who is holding the controls: any lock stops play, 'menu' and 'title' also stop time.
    locks: new Set(), lock(who, on) { on ? S.locks.add(who) : S.locks.delete(who); ctx.inputLocked = S.locks.size > 0; ctx.paused = S.locks.has('menu') || S.locks.has('dead'); },
    has: id => S.data.skills.includes(id), rank: id => S.data.practice[id] ?? 0, perk: n => Object.values(S.data.equip).some(k => items[k]?.perk === n), heal(f) { const p = ctx.player; if (p) p.health = Math.min(S.stats.maxHealth, p.health + S.stats.maxHealth * f); },
    count: id => S.data.items[id] ?? 0,
    refresh() {
      rune = worn(S.data);
      const e = S.data.equip, g = k => items[e[k]] ?? {}, c = g('charm'), rested = S.data.flags.restedTill > S.data.played; // a night in a bed at Tarnhold
      Object.assign(S.stats, {
        damage: (g('axe').damage ?? 14) * (S.has('e1') ? 1.1 : 1) * (1 + S.rank('e5') * 0.015) * (1 + (S.data.level - 1) * 0.035) * (1 + (S.data.flags.temper ?? 0) * 0.04),
        toneDamage: (1 + (S.data.level - 1) * 0.06) * (1 + S.rank('t5') * 0.025) * (1 + (g('axe').tone ?? 0)), armour: g('coat').armour ?? 0,
        maxHealth: Math.round((100 + (S.data.level - 1) * 6 + (S.has('g3') ? 25 : 0) + S.rank('g5') * 4 + (c.health ?? 0)) * (rested ? 1.1 : 1)),
        maxStamina: 100 + (S.has('g1') ? 20 : 0) + S.rank('g5') * 2 + (c.stamina ?? 0) + (rested ? 15 : 0),
        regen: 1 - (g('coat').slow ?? 0), recharge: 1 - (S.has('t1') ? 0.15 : 0) - (c.recharge ?? 0) - (S.data.flags['hold-belloft'] ? 0.08 : 0),
      });
      if (ctx.player) { ctx.player.maxHealth = S.stats.maxHealth; ctx.player.maxStamina = S.stats.maxStamina; }
      events.emit('stats', S.stats);
    },
    give(id, n = 1, quiet) { S.data.items[id] = S.count(id) + n; if (!quiet) say(`${items[id].name}${n > 1 ? ` × ${n}` : ''}`, 'item'); events.emit('inventory'); },
    take(id, n = 1) {
      if (S.count(id) < n) return false;
      if (!(S.data.items[id] -= n)) { delete S.data.items[id]; for (const k in S.data.equip) if (S.data.equip[k] === id) S.data.equip[k] = null; S.refresh(); }
      events.emit('inventory'); return true;
    },
    pay(n) { S.data.coin = Math.max(0, S.data.coin + n); if (n > 0) say(`${n} clips`, 'item'); events.emit('inventory'); },
    xp(n) {
      if (S.data.level >= MAX_LEVEL) return;
      S.data.xp += n; events.emit('xp', n);
      while (S.data.level < MAX_LEVEL && S.data.xp >= xpFor(S.data.level)) {
        S.data.xp -= xpFor(S.data.level); S.data.level++; S.data.points++; S.refresh();
        if (ctx.player) ctx.player.health = S.stats.maxHealth;
        events.emit('levelup', S.data.level); events.emit('sfx', { name: 'level' });
      }
    },
    skillStatus(id) { // 'owned' | 'open' | 'closed' (other side of a fork taken) | 'locked'
      const n = skillById[id]; if (n.ranks ? S.rank(id) >= n.ranks : S.has(id)) return 'owned';
      const peers = Object.values(skillById).filter(o => o.branch === n.branch);
      if (n.fork && peers.some(o => o.fork === n.fork && S.has(o.id))) return 'closed';
      return n.tier === 0 || peers.some(o => o.tier === n.tier - 1 && S.has(o.id)) ? 'open' : 'locked';
    },
    learn(id) { if (S.data.points < 1 || S.skillStatus(id) !== 'open') return false; S.data.points--; if (skillById[id].ranks) S.data.practice[id] = S.rank(id) + 1; else S.data.skills.push(id); S.refresh(); events.emit('sfx', { name: 'learn' }); return true; },
    equip(id) { const k = items[id]?.kind; if (!(k in S.data.equip) || !S.count(id)) return false; S.data.equip[k] = S.data.equip[k] === id && k === 'charm' ? null : id; S.refresh(); events.emit('sfx', { name: 'equip' }); events.emit('equip', S.data.equip); return true; },
    rune: id => rune.has(id), setRune(id) { if (!toggle(id, S.data)) return false; S.refresh(); events.emit('sfx', { name: 'equip' }); return true; },
    // ---- the stillroom
    knows: id => knows(id, S.data), canCraft: r => (!brewing[r.id] || S.knows(r.id)) && Object.entries(r.needs).every(([k, n]) => S.count(k) >= n),
    /** The forge at Tarnhold can draw an axe's edge out finer, five times, each dearer than the last. */
    temperCost: () => (S.data.flags.temper ?? 0) >= 5 ? null : { ironscrap: 2 + (S.data.flags.temper ?? 0), coin: 60 * (1 + (S.data.flags.temper ?? 0)) },
    temper() { const c = S.temperCost(); if (!c || S.count('ironscrap') < c.ironscrap || S.data.coin < c.coin) return false; S.take('ironscrap', c.ironscrap); S.pay(-c.coin); S.data.flags.temper = (S.data.flags.temper ?? 0) + 1; S.refresh(); events.emit('sfx', { name: 'craft' }); return true; },
    craft(id, smith = false) {
      const r = recipes.find(q => q.id === id); if (!r || (r.smith && !smith) || !S.canCraft(r)) return false;
      for (const [k, n] of Object.entries(r.needs)) S.take(k, n); S.give(id); events.emit('sfx', { name: 'craft' }); return true;
    },
    learnBrew(id) { if (!brewing[id] || S.knows(id)) return false; S.data.brews[id] = 1; say(`You know how to make ${items[id].name}.`, 'item'); events.emit('sfx', { name: 'learn' }); return true; },
    /** Tries things together without knowing. Costs one of each, and one mixture is never paid for twice. Returns { id } or { text }. */
    mix(kinds) {
      const k = [...new Set(kinds)].filter(i => S.count(i)).sort(), key = k.join(); if (k.length < 2 || k.length > 3) return { text: 'Two or three different things.' };
      const id = matchMix(k); if (id && S.knows(id)) return { text: `That is ${items[id].name}, and you know the way of it already.` }; if (S.data.mixes[key]) return { text: 'You have tried that. It has not changed its mind.' };
      const n = id ? 0 : nearMix(k, S.data); for (const i of k) S.take(i); if (id) { S.learnBrew(id); S.give(id); S.xp(20); return { id }; }
      S.data.mixes[key] = 1; events.emit('sfx', { name: 'craft' }); return { text: n >= k.length ? 'These belong together. Something is missing.' : n > 1 ? 'Two of these belong together. The third spoils it.' : 'It goes grey, and smells of nothing.' };
    },
    /** What stands against taking a dose now, in words, or nothing. */
    refuse(id) {
      const it = items[id], p = ctx.player; if (!brews[id]) return 'That is not for drinking.'; if (!S.count(id)) return `No ${it.name} left.`; if (it.use === 'heal' && !(p && p.health < S.stats.maxHealth)) return 'You are not hurt.'; if (it.use === 'scour') return S.data.dregs < 1 ? 'There is nothing in you to clear.' : ctx.combat?.engaged ? 'Not in a fight. You would be no use to anybody.' : '';
      if (it.use === 'tones' && ctx.combat && !S.data.tones.some(t => ctx.combat.toneState(t) < 1)) return 'Every tone is ready already.'; if (S.left(it.use) > 0.5) return it.kind === 'oil' ? 'The axe is still well oiled with it.' : `There is plenty of ${it.name} in you yet.`;
      if (it.use === 'sky' && ctx.under) return 'There is no sky down here.'; if (it.use === 'sky' && ctx.sky?.weather === it.sky) return 'The sky is like that already.'; return S.dregsOf(id) && S.data.dregs + S.dregsOf(id) > FULL ? 'You could not keep another one down. Rest, or give it time.' : '';
    },
    /** How much of a dose is still at work, from 1 down to 0. */
    left(use) { const b = S.buffs[use] && brewOf(use); return !b ? 0 : Math.min(1, S.buffs[use] / b.time, b.blows ? S.data.blows / b.blows : 1); },
    /** One swing that landed wears the oil on the axe. */
    wear() { if (S.data.blows > 0 && --S.data.blows <= 0) for (const b of Object.values(brews)) if (b.kind === 'oil' && S.buffs[b.use]) { delete S.buffs[b.use]; say(`The ${b.name} has worn off the axe.`); } },
    dregsOf: id => Math.round((brews[id]?.dregs ?? 0) * S.foes.dregs), get heavy() { return S.data.dregs >= HEAVY; },
    now: { hour: 12, weather: 'clear', week: 'rising' }, get week() { return weekAt(S.data.day); }, inSeason(kind) { const n = S.now; n.hour = ctx.time.hour; n.weather = ctx.sky?.weather ?? 'clear'; n.week = S.week.id; return inSeason(kind, n); },
    /** What the quick button can reach: what has been put there, or else the first few carried. Redthread has a button of its own. */
    belt() { const c = id => id !== 'redthread' && brews[id] && S.count(id) > 0, own = S.data.belt.filter(c); return own.length ? own : Object.keys(brews).filter(c).slice(0, BELT); },
    get hand() { const b = S.belt(); return b.includes(S.data.hand) ? S.data.hand : b[0] ?? null; },
    reach(step) { const b = S.belt(); if (!b.length) return null; S.data.hand = b[(b.indexOf(S.hand) + step + b.length) % b.length]; events.emit('inventory'); return S.data.hand; },
    keep(id) { const b = S.data.belt, i = b.indexOf(id); if (!brews[id] || id === 'redthread') return false; if (i >= 0) b.splice(i, 1); else { b.push(id); if (b.length > BELT) b.shift(); } events.emit('inventory'); return true; },
    use(id, now = false) {
      const it = items[id], p = ctx.player; if (!brews[id] || !S.count(id)) return false;
      if (!now && ctx.combat?.engaged) return ctx.combat.drink(id); const no = S.refuse(id); if (no) { say(no); return false; }
      if (it.use === 'heal') p.health = Math.min(S.stats.maxHealth, p.health + (it.amount ?? S.stats.maxHealth * it.share) * (S.heavy ? 0.5 : 1));
      else if (it.use === 'tones') events.emit('tones:reset'); else if (it.use === 'sky') ctx.sky?.setWeather?.(it.sky, 12); else if (it.use === 'scour') { S.data.dregs = 0; for (const k in S.buffs) if (Object.values(brews).some(b => b.use === k && b.kind === 'tincture')) delete S.buffs[k]; }
      else { if (it.kind === 'oil') for (const b of Object.values(brews)) if (b.kind === 'oil') delete S.buffs[b.use]; S.buffs[it.use] = it.time; if (it.blows) S.data.blows = it.blows; } // one axe, one oil
      const was = S.heavy; S.data.dregs = Math.min(FULL, S.data.dregs + S.dregsOf(id)); if (S.heavy && !was) say('The dregs lie heavy. Healing does half as much, and your wind is slow.');
      S.take(id); events.emit('sfx', { name: 'drink' }); events.emit('used', id); return true;
    },
    /** What a shop has: its own wares, and what mended bells have brought back to the road. */
    stock: shop => [...new Set([...shops[shop].sells, ...bells.filter(b => S.data.bells[b.id] === 'mended' && b.trade[0] === shop).map(b => b.trade[1])])],
    price: (shop, id, buying) => { const k = repOf(S.data.rep[shops[shop].people] ?? 0).price, h = S.buffs.honeytongue; return Math.max(1, Math.min(buying ? Infinity : worth(id), Math.round(items[id].value * (buying ? shops[shop].markup * k * (h ? 0.875 : 1) : (brews[id] ? 0.3 : 0.5) / Math.sqrt(k) * (h ? 1.2 : 1))))); },
    buy(shop, id) { const c = S.price(shop, id, true); if (S.data.coin < c || !S.stock(shop).includes(id)) return false; S.data.coin -= c; S.give(id, 1, true); events.emit('sfx', { name: 'coin' }); return true; },
    sell(shop, id) { if (!items[id].value || !S.count(id) || Object.values(S.data.equip).includes(id)) return false; S.data.coin += S.price(shop, id, false); S.take(id); events.emit('sfx', { name: 'coin' }); return true; },
    // Two slots: the player's own save and the autosave. Each is written beside itself first, read back, then moved over.
    snapshot() {
      const p = ctx.player; if (p) { S.data.at = ctx.under?.door ?? [p.position.x, p.position.z, p.yaw ?? 0]; S.data.health = p.health; } S.data.hour = ctx.time.hour; S.data.buffs = Object.fromEntries(Object.entries(S.buffs).map(([k, t]) => [k, Math.round(t)]).filter(([, t]) => t > 0));
      return JSON.stringify({ ...S.data, v: VERSION, time: Date.now() });
    },
    write(key, text) { try { localStorage.setItem(key + '.new', text); if (localStorage.getItem(key + '.new') !== text) return false; localStorage.setItem(key, text); localStorage.removeItem(key + '.new'); return true; } catch { try { localStorage.removeItem(key + '.new'); } catch { /* storage is off */ } return false; } },
    read(key) { const ok = d => d && d.v >= 1 && d.v <= VERSION && d.quests ? d : null; return ok(store.get(key)) ?? ok(store.get(key + '.new')); },
    newest() { const a = S.read(SAVE_KEY), b = S.read(AUTO_KEY); return !a ? b : !b ? a : (a.time ?? 0) >= (b.time ?? 0) ? a : b; },
    hasSave: () => !!S.newest(),
    save() { const ok = S.write(SAVE_KEY, S.snapshot()); say(ok ? 'Saved.' : 'This browser would not store the save.', 'save'); return ok; },
    load(key) { const d = key ? S.read(key) : S.newest(); if (!d) return false; S.data = { ...fresh(), ...migrate(d) }; S.data.board.seed ||= (Math.random() * 2 ** 31) | 0; S.apply(); return true; },
    reset() { S.data = fresh(); S.data.board.seed = (Math.random() * 2 ** 31) | 0; S.apply(); },
    /** The Second Ringing: the story from its first evening, with everything that she has become. Only after an ending. */
    again() { if (!S.data.finale) return false; S.data = ringAgain(S.data, fresh(), items); S.apply(); return true; },
    teleport(x, z, yaw) { const p = ctx.player; if (p.teleport) p.teleport(x, z, yaw); else { p.position.set(x, ctx.ground.heightAt(x, z), z); if (yaw != null) p.yaw = yaw; } },
    apply() {
      S.buffs = {}; clock = null; S.refresh(); const p = ctx.player, d = S.data; for (const [k, t] of Object.entries(d.buffs ?? {})) { const b = brewOf(k); if (b && t > 0 && (!b.blows || d.blows > 0)) S.buffs[k] = Math.min(t, b.time); } // a phone that drops the page does not pour a bottle away
      if (d.hour != null) ctx.time.hour = d.hour;
      if (p) { p.health = d.health > 0 ? d.health : S.stats.maxHealth; p.stamina = S.stats.maxStamina; const s = ctx.ground.layout.spawn, [x, z, yaw] = d.at ?? [s.x, s.z, s.yaw]; S.teleport(x, z, yaw); }
      events.emit('tones:reset'); events.emit('loaded', d); events.emit('equip', d.equip);
    },
    update(dt) {
      S.data.played += dt; const d = S.data, h = ctx.time.hour, by = clock == null ? 0 : (h - clock + 24) % 24; clock = h; // however the hour moves, by itself, by a night's sleep or by a road, the year moves with it
      if (by < 23) d.day += by / 24; if (d.dregs > 0) d.dregs = Math.max(0, d.dregs - SETTLE * dt - (by > 0.4 && by < 23 ? by * 15 : 0));
      ctx.notice = S.buffs.slipwater ? 0 : S.buffs.hushfoot ? 0.5 : 1; for (const k in S.buffs) if ((S.buffs[k] -= dt) <= 0) delete S.buffs[k]; },
  };
  const rubbed = from => { const r = Object.values(runes).find(r => r.from === from); if (r) say(`A bell-rune: ${r.name}. Wear it from the Runes page.`, 'item'); };
  events.on('bellmended', w => rubbed(w.id)); events.on('hunt:paid', () => rubbed(S.data.board.done));
  S.foes = makeFoes(ctx, S); return S;
}
export const settingsStore = store;
export { tones };
