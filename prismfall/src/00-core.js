/* ==========================================================================
   CORE: namespace, math helpers, seeded RNG, events, save system
   ========================================================================== */
'use strict';
const PF = (window.PF = {});
PF.VERSION = '1.3.0';
PF.STEP = 1 / 60;

/* ---------- math ---------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const wrapAngle = (a) => {
  a = (a + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
};
const dampAngle = (a, b, lambda, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-lambda * dt));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const len2 = (x, z) => Math.sqrt(x * x + z * z);
PF.math = { clamp, lerp, damp, wrapAngle, dampAngle, smooth, easeOut, len2 };

/* ---------- seeded RNG (mulberry32) ---------- */
PF.makeRng = (seed) => {
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
};
PF.rng = PF.makeRng(Date.now() & 0xffffffff);

/* ---------- events ---------- */
PF.events = (() => {
  const map = {};
  return {
    on(name, fn) { (map[name] || (map[name] = [])).push(fn); },
    emit(name, data) { (map[name] || []).forEach((fn) => fn(data)); },
  };
})();

/* ---------- save system (versioned, with migrations, 3 story slots) ---------- */
PF.Save = (() => {
  const KEY = 'prismfall.save';
  const SCHEMA = 2;
  const defaults = () => ({
    schema: SCHEMA,
    settings: {
      master: 0.8, music: 0.55, sfx: 0.9,
      sens: 1, invertY: false, shake: 1, reduceFlash: false,
      quality: 'auto', difficulty: 'normal', hints: true,
      gameSpeed: 1, assist: false, reduceMotion: false, uiScale: 1, bigText: false, colorAid: false, haptics: true, padLayout: 'xbox', keys: {}, lang: 'en', speedrun: false, fullscreen: true,
    },
    arena: { bestWave: 0 },
    stats: { kills: 0, playtime: 0, runs: 0 },
    slots: [null, null, null],
    active: -1,
  });
  const newSlot = () => ({
    created: Date.now(), updated: Date.now(), playtime: 0,
    pixels: 0, fragments: [], glyphs: [], lenses: [], abilities: [],
    shards: {}, upgrades: { hp: 0, atk: 0, parry: 0 }, seen: {}, deaths: 0, intro: false, osIntro: false, lastShard: null, finished: false,
    // M6 meta + M8 post-game
    xp: 0, skills: {}, job: 'debugger', swatches: [], notes: [], outfit: 'default', map: {}, arcade: {}, gallery: {},
    ng: 0, run: { t: 0, splits: {} }, bestRun: null, wallpaper: null,
  });
  const migrations = {
    1: (d) => {
      d.arena = { bestWave: (d.progress && d.progress.bestWave) || 0 };
      d.stats = { kills: (d.progress && d.progress.kills) || 0, playtime: (d.progress && d.progress.playtime) || 0, runs: (d.progress && d.progress.runs) || 0 };
      delete d.progress;
      d.slots = [null, null, null]; d.active = -1; d.schema = 2;
      return d;
    },
  };
  // Deep-merge saved data over defaults. Objects that are empty in the defaults
  // are free-form maps (shards, seen, keys): take the saved map wholesale.
  const merge = (base, over) => {
    for (const k in over) {
      const bo = base[k], ov = over[k];
      const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
      if (isObj(ov) && isObj(bo) && Object.keys(bo).length === 0) base[k] = ov;
      else if (isObj(ov) && isObj(bo)) merge(bo, ov);
      else if (k in base) base[k] = ov;
    }
    return base;
  };
  const fixSlot = (sl) => (sl ? merge(newSlot(), sl) : null);
  let data = defaults();
  const api = {
    get data() { return data; },
    get slot() { return data.active >= 0 ? data.slots[data.active] : null; },
    newSlot,
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          let d = JSON.parse(raw);
          while ((d.schema || 1) < SCHEMA && migrations[d.schema || 1]) d = migrations[d.schema || 1](d);
          data = merge(defaults(), d);
          data.slots = [0, 1, 2].map((i) => fixSlot(data.slots[i]));
        }
      } catch (e) { data = defaults(); }
      return data;
    },
    save() {
      if (api.slot) api.slot.updated = Date.now();
      try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
    },
    startSlot(i, fresh) {
      if (fresh || !data.slots[i]) data.slots[i] = newSlot();
      data.active = i;
      api.save();
      return data.slots[i];
    },
    deleteSlot(i) { data.slots[i] = null; if (data.active === i) data.active = -1; api.save(); },
    exportText() { return btoa(unescape(encodeURIComponent(JSON.stringify(data)))); },
    importText(txt) {
      let d = JSON.parse(decodeURIComponent(escape(atob(txt.trim()))));
      while ((d.schema || 1) < SCHEMA && migrations[d.schema || 1]) d = migrations[d.schema || 1](d);
      data = merge(defaults(), d);
      data.slots = [0, 1, 2].map((i) => fixSlot(data.slots[i]));
      api.save();
      return data;
    },
    reset() { data = defaults(); api.save(); },
  };
  return api;
})();

/* ---------- haptics (touch devices) ---------- */
PF.haptic = (ms) => { try { if (PF.Save.data.settings.haptics && PF.input && PF.input.device === 'touch' && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
