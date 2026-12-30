// Shared sim context: state shape, migrations, effect totals, money, stats, small helpers.
import * as ECO from '../data/economy.js';
import { UPGRADES } from '../data/upgrades.js';
import { PROJECTS } from '../data/projects.js';
import { STAFF } from '../data/staff.js';
import { RECIPES } from '../data/recipes.js';
import { FESTIVALS } from '../data/events.js';
import { PETS } from '../data/pets.js';
import { ITEMS } from '../props/catalog.js';
import { rng, clamp } from '../core/rng.js';

export const VERSION = 3;
export const MIN_PER_SEC = 600 / 360; // ten café hours last six minutes at speed 1
export const QUALITY = { perfect: 1, great: 0.8, good: 0.6, ok: 0.35 };
export const Q_ORDER = ['ok', 'good', 'great', 'perfect'];
export const qualityOf = (score) => (score >= 0.9 ? 'perfect' : score >= 0.72 ? 'great' : score >= 0.48 ? 'good' : 'ok');
export const HERO_LOOK = { body: 'adult', skin: '#e8b48c', hair: { style: 'bun', color: '#7a3f24' }, outfit: { style: 'apron', colors: ['#f0e2c4', '#3f8f86', '#c9593f'] }, accessories: ['bandana'], face: { eyes: 'round', brows: 'soft', nose: 'button', mouth: 'smile', blush: true }, seed: 7 };

export const defaultSettings = () => ({ music: 0.6, sfx: 0.8, ambience: 0.6, quality: 'auto', textSize: 1, autoFullscreen: true, vibrate: true, reducedMotion: false, leftHanded: false, assist: false });

export function newState(opts = {}) {
  const seed = (opts.seed ?? Math.floor(Math.random() * 1e9)) >>> 0;
  return {
    version: VERSION, seed, cafe: { name: 'Thistle & Crumb', style: { floor: 'default', wall: 'default' } },
    hero: { name: 'Robin', look: structuredClone(HERO_LOOK), x: 6, z: 6.4 },
    time: { day: 1, season: 0, year: 1, minutes: 420, phase: 'prep', weather: 'sunny', speed: 1 },
    money: ECO.START.money, gems: ECO.START.gems, xp: 0, level: 1, stars: 3, items: [], storage: {}, pantry: { ...ECO.START.pantry },
    recipes: Object.fromEntries(Object.values(RECIPES).filter((r) => r.unlock?.type === 'start').map((r) => [r.id, { known: true, mastery: 0, stars: 0, onMenu: true }])),
    regulars: {}, staff: {}, gifts: {}, garden: Array.from({ length: 12 }, () => null), zones: { hall: true }, projects: {}, quests: { active: [], done: [] },
    achievements: {}, upgrades: {}, pets: [], stats: {}, settings: defaultSettings(), flags: {},
    display: [], jobs: [], reviews: [], orders: [], offers: [], buffs: [], history: [], today: blankDay(), titles: [], tried: {}, seen: {},
  };
}
export const blankDay = () => ({ served: 0, lost: 0, lostSeat: 0, lostSlow: 0, lostDirty: 0, lostSold: 0, earned: 0, tips: 0, spent: 0, wages: 0, xp: 0, ratings: [], recipes: {}, regulars: [], levelUps: 0, perfect: 0, bought: {}, talked: {}, gifted: {}, arrivals: 0, festival: null, festScore: 0 });

const num = (v, d, lo = -Infinity, hi = Infinity) => (Number.isFinite(+v) && v !== null ? Math.min(hi, Math.max(lo, +v)) : d);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v) => (Array.isArray(v) ? v : []);
/** Accepts any older or damaged save and returns a valid current state. Never throws on odd data. */
export function migrate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a save');
  const s = newState({ seed: num(raw.seed, 1, 0) }), r = structuredClone(raw), v = num(r.version, 0);
  if (v > VERSION) console.warn('save from a newer version');
  s.cafe = { name: String(r.cafe?.name || s.cafe.name).slice(0, 40), style: { ...s.cafe.style, ...obj(r.cafe?.style) } };
  s.hero = { ...s.hero, ...obj(r.hero) }; s.hero.x = num(s.hero.x, 6); s.hero.z = num(s.hero.z, 6.4); s.hero.look = { ...HERO_LOOK, ...obj(r.hero?.look) };
  const t = { ...s.time, ...obj(r.time) }; t.day = Math.floor(num(t.day, 1, 1)); t.minutes = num(t.minutes, 420, 0, 1440); t.speed = num(t.speed, 1, 0, 3); if (!['prep', 'open', 'closing', 'evening'].includes(t.phase)) t.phase = 'prep';
  t.season = Math.floor((t.day - 1) / ECO.SEASON_DAYS) % 4; t.year = 1 + Math.floor((t.day - 1) / ECO.YEAR_DAYS); s.time = t;
  s.money = Math.round(num(r.money, s.money, 0)); s.gems = Math.round(num(r.gems, s.gems, 0)); s.xp = num(r.xp, 0, 0); s.level = Math.floor(num(r.level, 1, 1, 50)); s.stars = num(r.stars, 3, 0, 5);
  const uids = new Set(); s.items = arr(r.items).filter((i) => i && ITEMS[i.type] && Number.isFinite(i.x) && Number.isFinite(i.z) && i.uid && !uids.has(i.uid) && uids.add(i.uid)).map((i) => ({ ...i, rot: ((Math.round(num(i.rot, 0)) % 4) + 4) % 4 }));
  for (const [k, n] of Object.entries(obj(r.storage))) if (ITEMS[k] && n > 0) s.storage[k] = Math.floor(n);
  s.pantry = {}; for (const [k, n] of Object.entries(obj(r.pantry))) if (n > 0) s.pantry[k] = Math.floor(num(n, 0));
  for (const [k, q] of Object.entries(obj(r.recipes))) if (RECIPES[k]) s.recipes[k] = { known: !!q.known, mastery: num(q.mastery, 0, 0), stars: num(q.stars, 0, 0, 5), onMenu: !!q.onMenu };
  for (const k of ['regulars', 'staff', 'projects', 'achievements', 'upgrades', 'stats', 'gifts', 'flags', 'tried', 'seen']) s[k] = obj(r[k]);
  for (const [k, n] of Object.entries(s.projects)) s.projects[k] = Math.floor(num(n?.stage ?? n, 0, 0));
  for (const k of Object.keys(s.staff)) if (!STAFF[k]) delete s.staff[k];
  s.zones = { ...obj(r.zones), hall: true }; s.garden = Array.from({ length: 12 }, (_, i) => arr(r.garden)[i] || null);
  s.quests = { active: arr(r.quests?.active).filter((q) => q?.id), done: arr(r.quests?.done) };
  for (const k of ['pets', 'display', 'jobs', 'reviews', 'orders', 'offers', 'buffs', 'history', 'titles']) s[k] = arr(r[k]);
  s.uidN = Math.max(num(r.uidN, 0, 0), s.items.length * 3 + 1000 * (r.uidN ? 0 : 1));
  s.jobs = s.jobs.filter((j) => RECIPES[j.recipe] && uids.has(j.uid)); s.display = s.display.filter((d) => RECIPES[d.recipe] && d.n > 0);
  s.settings = { ...s.settings, ...obj(r.settings) }; s.today = { ...blankDay(), ...obj(r.today) }; s.version = VERSION;
  return s;
}

export function installCore(G) {
  G.rand = rng(1);
  G.ok = (x) => ({ ok: true, ...x }); G.no = (reason) => ({ ok: false, reason });
  G.emit = (t, p) => G.bus?.emit(t, p);
  G.toast = (text, icon = 'info', tone = 'info') => G.emit('toast', { text, icon, tone });
  G.uid = (p = 'i') => { const s = G.s; s.uidN = (s.uidN || 0) + 1; return p + s.uidN.toString(36); };
  /** money never goes below zero: relaxed play has no debt */
  G.pay = (delta, why, x, z) => {
    delta = Math.round(delta); if (!delta) return; const s = G.s; s.money = Math.max(0, s.money + delta); const t = s.today;
    if (delta > 0) { if (why === 'sale') t.earned += delta; else if (why === 'tip') t.tips += delta; if (why === 'sale' || why === 'tip') G.count('earn', { n: delta }); G.stat('earned', delta); }
    else { if (why === 'wage') t.wages -= delta; else t.spent -= delta; G.stat('spent', -delta); }
    G.emit('money', { delta, x, z, why });
  };
  G.gems = (n) => { if (!n) return; G.s.gems = Math.max(0, G.s.gems + n); if (n > 0) G.stat('gems', n); G.emit('gems', { delta: n }); };
  G.stat = (k, n = 1) => { const st = G.s.stats; st[k] = (st[k] || 0) + n; G.achDirty = true; };
  G.statMax = (k, v) => { const st = G.s.stats; if (!(st[k] >= v)) { st[k] = v; G.achDirty = true; } };
  // ---- effects
  G.effects = [];
  G.refreshEffects = () => {
    const s = G.s, out = [], push = (e, src) => { if (e?.key && Number.isFinite(+e.value)) out.push({ ...e, value: +e.value, src }); };
    for (const [id, l] of Object.entries(s.upgrades)) { const u = UPGRADES[id]; if (u && l) [u.effect].flat().forEach((e) => e && push({ ...e, value: (e.per ?? e.value ?? 0) * l }, id)); }
    for (const p of Object.values(PROJECTS)) if (G.projectDone(p.id)) (p.bonus || []).forEach((e) => push(e, p.id));
    for (const [id, st] of Object.entries(s.staff)) if (st.hired) (STAFF[id]?.traits || []).forEach((t) => [t.effect].flat().forEach((e) => push(e, id)));
    for (const p of s.pets) push(PETS[p.pet || p.id]?.trait?.effect, p.id);
    for (const b of s.buffs) if (b.until >= s.time.day) push(b, 'buff');
    const f = G.festivalToday(); if (f) (f.bonus || []).forEach((e) => push(e, f.id));
    G.effects = out;
  };
  G.eff = (key, f = {}) => { let v = 0; for (const e of G.effects) if (e.key === key && (!e.station || !f.station || e.station === f.station) && (!e.role || !f.role || e.role === f.role) && (!e.cat || !f.cat || e.cat === f.cat)) v += e.value; return v; };
  G.mult = (key, f) => Math.max(0.1, 1 + G.eff(key, f));
  G.projectDone = (id) => !!PROJECTS[id] && (G.s.projects[id] || 0) >= PROJECTS[id].stages.length;
  // ---- calendar
  G.seasonOf = (day) => Math.floor((day - 1) / ECO.SEASON_DAYS) % 4;
  G.dayOfSeason = (day) => ((day - 1) % ECO.SEASON_DAYS) + 1;
  G.festivalOn = (day) => Object.values(FESTIVALS).find((f) => (typeof f.season === 'string' ? ECO.SEASON_IDS.indexOf(f.season) : f.season) === G.seasonOf(day) && f.day === G.dayOfSeason(day)) || null;
  G.festivalToday = () => G.festivalOn(G.s.time.day);
  G.dayRand = (day, salt = 0) => rng((G.s.seed ^ Math.imul(day + 17, 2654435761) ^ (salt * 7919)) >>> 0);
}
export { clamp, rng, ECO };
