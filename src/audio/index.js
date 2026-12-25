// createAudio({ bus }) -> fully synthesised score, ambience and sound effects. Safe to call anywhere: without WebAudio every method is a no-op.
import { createBank } from './bank.js';
import { createMixer } from './mixer.js';
import { createMusic } from './music.js';
import { createSfx } from './sfx.js';
import { createAmbience } from './ambience.js';

const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d), clamp01 = (v) => Math.min(1, Math.max(0, v));
const SEASONS = ['spring', 'summer', 'autumn', 'winter'], seasonIndex = (s) => (typeof s === 'number' && isFinite(s) ? ((Math.floor(s) % 4) + 4) % 4 : Math.max(0, SEASONS.indexOf(s === 'fall' ? 'autumn' : s)));
const FEST = [[/spring|blossom|petal|flower|bloom|egg/, 'spring'], [/summer|lantern|firefl|midsummer|sun|sea|star(?!l)/, 'summer'], [/autumn|fall|harvest|pumpkin|cider|apple|mushroom/, 'autumn'], [/winter|frost|snow|yule|ice|candle|starlight/, 'winter']];
export function festivalMood(id, season = 0) { const s = String(id || '').toLowerCase(); return FEST.find(([r]) => r.test(s))?.[1] || SEASONS[season]; }
// Fold any mood name onto the score's own list. 'open' and 'auto' stay symbolic: they follow the crowd, the clock and the sky.
export function resolveMood(mood, env = {}) {
  const m = String(mood ?? 'auto').toLowerCase().replace(/[\s_:-]+/g, '');
  if (['openbusy', 'opencalm', 'title', 'prep', 'evening', 'rain', 'tender', 'playful', 'build', ...SEASONS].includes(m)) return { opencalm: 'openCalm', openbusy: 'openBusy' }[m] || m;
  if (/festival/.test(m)) return festivalMood(m.replace('festival', ''), env.season); if (/^(menu|splash|main)/.test(m)) return 'title'; if (/playful|funny|happy/.test(m)) return 'playful'; if (/dialog|tender|heart|story/.test(m)) return 'tender';
  if (/build|decor|edit|shop/.test(m)) return 'build'; if (/morning|dawn/.test(m)) return 'prep'; if (/night|closed|summary|dusk/.test(m)) return 'evening'; if (/busy|rush/.test(m)) return 'openBusy';
  const wet = /rain|storm|drizzle|shower|thunder/.test(env.weather || ''), ph = env.phase || (/open|day|calm/.test(m) ? 'open' : 'title');
  if (m === 'auto' || m === 'null' || m === 'cafe') { if (ph === 'title') return 'title'; if (ph === 'prep') return wet ? 'rain' : 'prep'; if (ph === 'evening') return 'evening'; }
  if (env.rush) return 'openBusy'; return wet ? 'rain' : 'openCalm';
}
const STATION = { espresso: ['espresso', ['portafilter', 'grinder']], kettle: ['boil', ['pour']], coldbar: [null, ['ice', 'pour']], oven: [null, ['oven']], stove: ['sizzle', []], prep: [null, ['chop', 'chop', 'chop']], mixer: ['mixer', ['whisk']], icecream: [null, ['scoop', 'scoop']] };
const MINIGAME = { pour: 'pour', steam: 'steam', steep: 'pour', mix: 'whisk', knead: 'knead', bake: 'oven', decorate: 'pop', chop: 'chop' };

export function createAudio({ bus, recipes = null, context = null, useWorker = true, seed } = {}) {
  let ctx = null, bank, mixer, music, sfx, amb, timer = null, failed = false, base = null, festival = null, dialogue = null, build = false, offs = [], disposed = false, applied = null, busySlow = 0, rushFor = 0;
  // stations live in the recipe data; it is optional, sounds just get more generic without it
  if (!recipes) import('../data/recipes.js').then((m) => { recipes = m.RECIPES || null; }, () => {});
  const vols = { music: 0.7, sfx: 0.8, ambience: 0.6 }, env = { hour: 9, weather: 'sunny', season: 0, phase: null, busy: 0, rush: false }, stepAt = new Map();
  const g = typeof window !== 'undefined' ? window : globalThis, doc = typeof document !== 'undefined' ? document : null;

  function boot() {
    if (ctx || failed || disposed) return !!ctx; const AC = context ? null : g.AudioContext || g.webkitAudioContext; if (!context && !AC) { failed = true; return false; }
    try {
      ctx = context || new AC({ latencyHint: 'balanced' }); bank = createBank(ctx, { useWorker, maxMB: num(g.navigator?.deviceMemory, 8) <= 4 ? 40 : 72 }); mixer = createMixer(ctx, bank); mixer.setVolumes(vols); music = createMusic(ctx, bank, mixer, { seed }); sfx = createSfx(ctx, bank, mixer, music); amb = createAmbience(ctx, bank, mixer, sfx);
      sfx.warm(); timer = setInterval(() => { try { pump(); } catch (e) { console.error('[audio]', e); clearInterval(timer); } }, 90); ctx.onstatechange = () => { if (ctx?.state === 'interrupted') armed = false; }; retune(); return true;
    } catch (e) { console.warn('[audio] unavailable:', e.message); failed = true; ctx = null; return false; }
  }
  const live = () => !!ctx && (!!context || ctx.state === 'running'); // an injected (offline) context is always considered live
  const pump = () => { if (live()) music.tick(); };
  let armed = false;
  function unlock() {
    if (disposed || doc?.hidden) return false; if (!boot()) return false;
    if (!context && ctx.state !== 'running') { const p = ctx.resume?.(); p?.then?.(() => { if (!armed && ctx) { armed = true; mixer.master(1, 0.05); } }).catch(() => {}); } return true;
  }
  const hide = () => { if (!ctx || ctx.state !== 'running') return; mixer.master(0, 0.015); setTimeout(() => { if (doc?.hidden) ctx?.suspend?.().catch(() => {}); else mixer?.master(1); }, 90); };
  const show = () => { if (!ctx || context) return; ctx.resume?.().then(() => mixer?.master(1, 0.12)).catch(() => {}); };
  if (doc && !context) { const vis = () => (doc.hidden ? hide() : show()), evs = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'], go = () => { if (!ctx || ctx.state !== 'running') unlock(); }; doc.addEventListener('visibilitychange', vis); evs.forEach((e) => g.addEventListener(e, go, { capture: true, passive: true })); offs.push(() => { doc.removeEventListener('visibilitychange', vis); evs.forEach((e) => g.removeEventListener(e, go, { capture: true })); }); }

  function retune() { const mood = dialogue || (build ? 'build' : null) || (festival && (base == null || resolveMood(base, env) !== 'title') && env.phase !== 'evening' ? festival : null) || resolveMood(base, env); const calm = (m) => m === 'openCalm' || m === 'openBusy'; if (music && mood !== applied) { music.set(mood, { section: calm(applied) && calm(mood) }); applied = mood; } else applied = music ? mood : null; return mood; }
  const xOf = (p) => { const e = p && (p.entity || p.item || p.job || p.target); return num(p?.x, num(e?.x, undefined)); };
  function play(name, o = {}) { if (!sfx || !live()) return false; try { return sfx.play(name, o); } catch (e) { console.warn('[audio]', name, e.message); return false; } }
  const stationOf = (j) => j?.station || j?.recipe?.station || recipes?.[j?.recipe]?.station || (typeof j?.stationType === 'string' ? j.stationType : null) || (Object.keys(STATION).find((s) => String(j?.type || '').includes(s)) ?? null);
  const cookId = (j) => 'cook:' + (j?.id ?? j?.uid ?? j?.recipe ?? 'x');

  const H = {
    'ui:click': (p) => play(p.sound || 'click'), 'ui:open': (p) => { play('open'); const id = String(p.id || p.name || p.panel || ''); if (/build|decor|furnish/.test(id)) { build = id; retune(); } }, 'ui:close': (p) => { play('close'); if (build && (!p.id || p.id === build)) { build = false; retune(); } }, 'ui:hover': () => play('hover'), 'ui:error': () => play('error'), toast: (p) => play(p.tone === 'bad' || p.tone === 'error' ? 'error' : 'toast'),
    'customer:enter': (p) => play('doorbell', { x: xOf(p) ?? 6, gain: 0.9 }), 'customer:order': (p) => play('pencil', { x: xOf(p) }), 'customer:served': (p) => { const x = xOf(p); play(Math.random() < 0.5 ? 'plate' : 'cup', { x }); play('served', { x, delay: 0.05 }); }, 'customer:leave': (p) => play('doorclose', { x: xOf(p) ?? 6, gain: 0.6 }), 'customer:angry': (p) => { play('huff', { x: xOf(p) }); play('sad', { x: xOf(p), delay: 0.12 }); },
    'cook:start': ({ job, x }) => { const s = STATION[stationOf(job)]; x = num(x, job?.x); if (!s) return void play('cup', { x }); let t = 0; for (const n of s[1]) { play(n, { x, delay: t, gain: 0.9 }); t += { portafilter: 0.42, grinder: 1.3, ice: 0.5, chop: 0.24, scoop: 0.5 }[n] ?? 0.6; } if (s[0] && ctx) { const id = cookId(job); clearTimeout(pend.get(id)); pend.set(id, setTimeout(() => { pend.delete(id); sfx?.loop(id, s[0], { x }); }, Math.max(0, t - 0.3) * 1000)); } },
    'cook:ready': ({ job, x }) => { x = num(x, job?.x); endCook(job); const s = stationOf(job); play(s === 'kettle' ? 'whistle' : s === 'oven' ? 'ding' : s === 'espresso' ? 'steam' : 'ready', { x }); if (s === 'espresso') play('ready', { x, delay: 0.1 }); },
    'cook:collect': ({ job, x }) => { x = num(x, job?.x); endCook(job); const s = stationOf(job); if (s === 'oven') play('oven', { x, gain: 0.8 }); play(s === 'espresso' || s === 'kettle' || s === 'coldbar' ? 'cup' : 'plate', { x, delay: s === 'oven' ? 0.35 : 0 }); }, 'cook:burn': ({ job, x }) => { endCook(job); play('burn', { x: num(x, job?.x) }); },
    'minigame:open': (p) => { play('open'); const n = MINIGAME[p.kind]; if (n) play(n, { delay: 0.18, gain: 0.7 }); }, 'minigame:result': ({ score = 0 }) => play(score >= 0.9 ? 'perfect' : score >= 0.65 ? 'good' : score >= 0.35 ? 'ok' : 'poor'),
    money: (p) => { const d = num(p.delta, 0); if (d > 0) play(d >= 40 ? 'register' : 'coin', { x: xOf(p), pitch: 1 + Math.min(0.12, d / 1200) }); else if (d < 0) play('spend', { x: xOf(p) }); }, xp: (p) => num(p.delta, 0) >= 15 && play('xp', { delay: 0.05 }), gems: (p) => num(p.delta, 0) > 0 && play('gem'), level: () => play('level'),
    'day:start': () => { festival = null; play('dayStart'); retune(); }, 'day:open': () => play('dayOpen'), 'day:close': () => play('dayClose'), 'day:summary': () => { festival = null; stopCooks(); play('summary'); retune(); },
    'recipe:learned': () => play('recipe'), 'recipe:mastered': () => play('mastered'), heart: (p) => play(p.hearts != null ? 'heartUp' : 'heart'), 'quest:new': () => play('questNew'), 'quest:done': () => play('questDone'), achievement: () => play('achievement', { delay: 0.15 }),
    dialogue: (p) => { const s = p.scene || p, t = `${s.mood || ''} ${s.tone || ''} ${s.kind || ''}`; const faces = JSON.stringify(s.lines || '').match(/"face":"(\w+)"/g)?.join() || ''; const fun = (faces.match(/joy|smug|surprised/g) || []).length, soft = (faces.match(/sad|love|shy|sleepy/g) || []).length; dialogue = /playful|fun|comic|happy/.test(t) ? 'playful' : /tender|sad|quiet|soft/.test(t) ? 'tender' : fun > soft ? 'playful' : 'tender'; play('page', { gain: 0.8 }); retune(); }, 'dialogue:end': () => { dialogue = null; play('close', { gain: 0.6 }); retune(); },
    'item:place': (p) => play('place', { x: xOf(p) }), 'item:pickup': (p) => play('pickup', { x: xOf(p) }), 'item:sell': (p) => { play('pickup', { x: xOf(p) }); play('register', { x: xOf(p), delay: 0.12, gain: 0.8 }); },
    'garden:plant': (p) => play('plant', { x: xOf(p) ?? 15 }), 'garden:water': (p) => play('water', { x: xOf(p) ?? 15 }), 'garden:harvest': (p) => { const x = xOf(p) ?? 15; play('leaf', { x }); [0.05, 0.14, 0.24].forEach((t, i) => play('pop', { x, delay: t, pitch: 1 + i * 0.19 })); },
    'zone:unlock': () => play('zone'), 'project:done': () => play('zone'), 'festival:start': (p) => { festival = festivalMood(p.id ?? p.festival, env.season); play('festival'); retune(); }, 'festival:end': () => { festival = null; retune(); }, weather: (p) => { if (p.weather) env.weather = String(p.weather); if (/storm|thunder/.test(env.weather)) play('thunder', { gain: 0.6 }); retune(); }, season: (p) => { env.season = seasonIndex(p.season); play('season'); },
    'staff:hired': () => play('staff'), 'pet:adopt': (p) => { const k = p.kind || p.pet?.kind || 'cat'; play(k === 'dog' ? 'woof' : k === 'bird' ? 'bird' : 'meow', { variant: k === 'bird' ? 1 : undefined, gain: 1.2 }); play('heartUp', { delay: 0.35 }); }, 'pet:pat': (p) => { const k = p.kind || p.pet?.kind || 'cat'; play(k === 'dog' ? 'woof' : k === 'cat' ? 'chirrup' : 'heart', { x: xOf(p) }); if (k === 'cat') sfx?.loop('purr', 'purr', { x: xOf(p), max: 4, fade: 0.3 }); },
    'talk:blip': (p) => { let h = 7; for (const c of String(p.who || 'narrator')) h = (h * 31 + c.charCodeAt(0)) % 997; if (p.who !== 'narrator') play('blip', { pitch: 0.78 + (h % 100) / 100 * 0.72 }); }, 'dirt:clear': (p) => play('sweep', { x: xOf(p) }), 'dish:clear': (p) => { play('plate', { x: xOf(p), gain: 0.8 }); play('wipe', { x: xOf(p), delay: 0.16 }); }, 'dish:drop': (p) => play('discard', { x: xOf(p) }),
    'regular:met': () => play('questNew'), 'staff:level': () => play('good'), 'event:start': () => play('questNew'), upgrade: () => play('questDone'), 'project:stage': () => play('staff'), review: () => play('pencil', { delay: 0.3 }), 'quest:ready': () => play('good'), play: () => play('whoosh'),
    save: (p) => { if (p.ok === false) play('error', { gain: 0.6 }); }, 'state:replaced': () => { festival = null; dialogue = null; build = false; stopCooks(); retune(); }, settings: (p) => { const s = p.settings || p; api.setVolumes({ music: s.music, sfx: s.sfx, ambience: s.ambience }); if (p.k) api.setVolumes({ [p.k]: p.v }); },
    step: (p) => { const now = ctx?.currentTime ?? 0, id = p.entity?.id ?? p.id ?? 'hero'; if (now - (stepAt.get(id) ?? -1) < 0.12) return; stepAt.set(id, now); if (stepAt.size > 60) stepAt.clear(); const s = String(p.surface || 'wood'); play(/grass|soil|dirt|garden|leaf/.test(s) ? 'stepGrass' : /stone|street|cobble|tile|brick|path/.test(s) ? 'stepStone' : /rug|carpet|snow/.test(s) ? 'stepRug' : 'stepWood', { x: xOf(p), gain: id === 'hero' ? 1 : 0.45 }); },
  };
  const pend = new Map(), endCook = (j) => { const id = cookId(j); clearTimeout(pend.get(id)); pend.delete(id); sfx?.stopLoop(id); }, stopCooks = () => { pend.forEach((t) => clearTimeout(t)); pend.clear(); sfx?.stopAll(); };
  if (bus?.on) for (const k in H) offs.push(bus.on(k, (p) => H[k](p || {})));

  const api = {
    unlock, play, get ready() { return live(); },
    // mood: title | prep | open | open_calm | open_busy | evening | rain | dialogue | dialogue_playful | build | festival[_id] | auto
    setMusic(mood) { base = mood == null ? 'auto' : mood; retune(); },
    setVolumes(v = {}) { for (const k of ['music', 'sfx', 'ambience']) if (v[k] != null && isFinite(v[k])) vols[k] = clamp01(+v[k] > 1 ? v[k] / 100 : +v[k]); mixer?.setVolumes(vols); },
    update(dt, e = {}) {
      dt = Math.min(0.25, num(dt, 0.016)); env.hour = num(e.hour, env.hour); if (e.weather != null) env.weather = String(e.weather); if (e.season != null) env.season = seasonIndex(e.season); if (e.phase !== undefined) env.phase = e.phase; const b = num(e.busy, env.busy); env.busy = clamp01(b > 1 ? b / 12 : b); if (e.x != null) sfx?.setCenter(e.x);
      busySlow += (env.busy - busySlow) * (1 - Math.exp(-dt / 2.5)); // the band reacts to the room, not to single guests
      if (!env.rush) { rushFor = busySlow > 0.5 ? rushFor + dt : 0; if (rushFor > 8) { env.rush = true; rushFor = 0; } } else { rushFor = busySlow < 0.27 ? rushFor + dt : 0; if (rushFor > 12) { env.rush = false; rushFor = 0; } }
      if (env.phase !== 'open') env.rush = false; const mood = retune(); if (!live()) return; music.setEnv({ busy: Math.min(1, busySlow * 1.6), season: env.season }); pump(); amb.update({ ...env, busy: busySlow, title: mood === 'title', fire: e.fire });
    },
    debug: () => (ctx ? { state: ctx.state, mood: applied, tune: music.tune, section: music.deck?.section, tonic: music.tonic, bank: bank.stats(), beds: amb.levels(), env: { ...env } } : { state: failed ? 'unavailable' : 'locked', mood: retune(), env: { ...env } }),
    dispose() { disposed = true; clearInterval(timer); offs.forEach((f) => f()); offs = []; stopCooks(); music?.dispose(); amb?.stop(); bank?.dispose(); if (!context) ctx?.close?.().catch(() => {}); ctx = null; },
  };
  return api;
}
