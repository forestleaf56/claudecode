import * as THREE from 'three';
import { Game } from './game.js';
import { LEVELS, WORLDS, ABILITY_INFO, trialTargets, medalFor } from './levels.js';
import { COSMETICS, SLOTS, DEFAULT_EQUIP, resolveLook, ACHIEVEMENTS, dailySeed } from './content.js';
import { LINEAR_OUT, THEMES, makeSky, buildHero, propSet, makeTerrainMats, worldUV, crateMaterial, crateGeo, appleGeo } from './art.js';
import { roundedBox, damp } from './util.js';
import { initAudio, sfx, playMusic, setVolumes, suspendAudio, muffleMusic } from './audio.js';
import { input, pollInput, bindTouch, clearInput } from './input.js';
import { Post } from './post.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'wildspin_isles_save_v1';

/* ------------------------------------------------------------------ */
/* Save data                                                           */
/* ------------------------------------------------------------------ */
const defaultSave = () => ({
  v: 1, unlocked: 0, levels: {}, current: null,
  player: { lives: 5, apples: 0, abilities: [] },
  settings: { music: 0.55, sfx: 0.8, fullscreen: true, quality: 'auto', touch: 'auto', shake: 1, flash: true, fx: true },
  playTime: 0,
  bank: 0, owned: [], equip: { ...DEFAULT_EQUIP }, stats: {}, ach: [], endless: { best: {}, daily: { key: '', best: 0 } },
});
let save = defaultSave();
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { save.settings.shake = 0.5; save.settings.flash = false; }
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) { const s = JSON.parse(raw); save = { ...defaultSave(), ...s, settings: { ...defaultSave().settings, ...(s.settings || {}) }, player: { ...defaultSave().player, ...(s.player || {}) }, equip: { ...DEFAULT_EQUIP, ...(s.equip || {}) }, endless: { ...defaultSave().endless, ...(s.endless || {}) }, stats: s.stats || {}, ach: s.ach || [], owned: s.owned || [] }; }
} catch (_) { /* storage unavailable */ }
const hasProgress = () => save.unlocked > 0 || !!save.current || Object.keys(save.levels).length > 0;

function writeSave(showIndicator = true) {
  if (game && game.scene && (game.mode === 'normal' || game.mode === 'remix') && (state === 'play' || state === 'pause' || state === 'ability') && !game.finished) save.current = game.snapshot();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* ignore */ }
  if (showIndicator) { const el = $('saving'); el.classList.add('on'); clearTimeout(writeSave.t); writeSave.t = setTimeout(() => el.classList.remove('on'), 1400); }
}
// Autosave every 30 seconds
setInterval(() => writeSave(true), 30000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { writeSave(false); if (state === 'play') openPause(); suspendAudio(true); }
  else suspendAudio(false);
});
addEventListener('pagehide', () => writeSave(false));

/* ------------------------------------------------------------------ */
/* Renderer & quality                                                  */
/* ------------------------------------------------------------------ */
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const isMobile = isTouch && Math.min(screen.width, screen.height) < 900;
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

function qualityProfile() {
  const q = save.settings.quality;
  if (q === 'low') return { shadows: false, shadowSize: 512, pr: 1, post: false };
  if (q === 'high') return { shadows: true, shadowSize: 2048, pr: Math.min(devicePixelRatio, 2), post: true };
  return isMobile ? { shadows: true, shadowSize: 1024, pr: Math.min(devicePixelRatio, 1.5), post: true } : { shadows: true, shadowSize: 2048, pr: Math.min(devicePixelRatio, 2), post: true };
}
let quality = qualityProfile();
const post = new Post(renderer, { msaa: isMobile ? 0 : 4 });
function applyPost() {
  post.enabled = quality.post && save.settings.fx !== false;
  post.reduceFlash = save.settings.flash === false;
  LINEAR_OUT.value = post.enabled ? 1 : 0;
  // with post-processing on, tone mapping happens in the composite pass
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
}
applyPost();
let dynScale = 1;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(quality.pr * dynScale);
  renderer.setSize(w, h, false);
  post.setSize();
  const cam = state === 'title' || state === 'menu' ? titleCam : game.camera;
  for (const c of [titleCam, game.camera]) { c.aspect = w / h; c.updateProjectionMatrix(); }
  void cam;
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));

/* ------------------------------------------------------------------ */
/* UI helpers                                                          */
/* ------------------------------------------------------------------ */
let state = 'title'; // title | menu | map | play | pause | settings | results | gameover | ability | how | credits
let prevScreen = null;
const screens = ['title', 'map', 'pause', 'settings', 'how', 'ability', 'results', 'gameover', 'credits', 'detail', 'shop', 'trophies', 'wildrun', 'runover'];
let menuLock = 0;
function show(id) {
  menuLock = performance.now() + 250;
  for (const s of screens) $(s).classList.toggle('on', s === id);
  focusIdx = 0;
  setTimeout(() => refocus(), 0);
}
function hideAll() { for (const s of screens) $(s).classList.remove('on'); }

let focusIdx = 0;
function focusables() {
  const scr = screens.map($).find((s) => s.classList.contains('on'));
  if (!scr) return [];
  return [...scr.querySelectorAll('[data-nav]')].filter((e) => e.offsetParent !== null && !e.disabled);
}
function refocus() {
  const f = focusables();
  document.querySelectorAll('.focus').forEach((e) => e.classList.remove('focus'));
  if (!f.length) return;
  focusIdx = (focusIdx + f.length) % f.length;
  if (input.lastDevice === 'keyboard' || input.lastDevice === 'gamepad') { f[focusIdx].classList.add('focus'); f[focusIdx].scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }
}
/* Spatial menu navigation (gamepad / keyboard): moves to the nearest control in the pressed direction. */
function spatialMove(f, cur, dx, dy) {
  if (!cur) return 0;
  const r0 = cur.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
  let best = -1, bestScore = Infinity;
  f.forEach((el, i) => {
    if (el === cur) return;
    const r = el.getBoundingClientRect(), ex = r.left + r.width / 2, ey = r.top + r.height / 2;
    const px = (ex - cx) * dx + (ey - cy) * dy; // distance along the direction
    if (px <= 4) return;
    const side = Math.abs(dx ? ey - cy : ex - cx); // sideways offset
    const score = px + side * 2.5;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  return best;
}
const navRepeat = { dir: null, t: 0 };
function menuNav() {
  if (performance.now() < menuLock) return;
  const f = focusables();
  if (!f.length) return;
  const P = input.pressed, H = input.held;
  const usingNavDevice = input.lastDevice === 'gamepad' || input.lastDevice === 'keyboard';
  const anyNav = P.up || P.down || P.left || P.right || P.confirm;
  // first press after using touch/mouse only reveals the focus ring
  if (anyNav && usingNavDevice && !document.querySelector('.screen.on .focus')) { refocus(); return; }
  focusIdx = ((focusIdx % f.length) + f.length) % f.length;
  const cur = f[focusIdx];
  // held-direction auto repeat
  const dirHeld = H.up ? 'up' : H.down ? 'down' : H.left ? 'left' : H.right ? 'right' : null;
  let dir = P.up ? 'up' : P.down ? 'down' : P.left ? 'left' : P.right ? 'right' : null;
  const now = performance.now();
  if (dir) { navRepeat.dir = dir; navRepeat.t = now + 420; }
  else if (dirHeld && dirHeld === navRepeat.dir && now > navRepeat.t) { dir = dirHeld; navRepeat.t = now + 120; }
  else if (!dirHeld) navRepeat.dir = null;
  const isRange = cur && cur.type === 'range';
  if (dir) {
    if (isRange && (dir === 'left' || dir === 'right')) {
      cur.value = Math.max(0, Math.min(1, +cur.value + (dir === 'right' ? 0.05 : -0.05))).toFixed(2);
      cur.dispatchEvent(new Event('input'));
      if (cur.id !== 'sSfx') sfx.select();
    } else {
      const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
      let n = spatialMove(f, cur, dx, dy);
      if (n < 0) n = focusIdx + (dir === 'up' || dir === 'left' ? -1 : 1); // wrap around
      focusIdx = n; refocus(); sfx.select();
    }
  }
  if (P.confirm && cur && !isRange) { cur.click(); return; }
  if (P.back || (P.pause && state !== 'pause')) backAction();
  else if (P.pause && state === 'pause') resume();
}
function backAction() {
  sfx.back();
  if (state === 'settings' || state === 'how') { closeSub(); }
  else if (state === 'pause') resume();
  else if (state === 'map') toTitle();
  else if (state === 'menu') { $('title').classList.remove('menu-on'); state = 'title'; }
  else if (state === 'results' || state === 'credits') fade(toMap);
  else if (state === 'detail' || state === 'shop' || state === 'trophies' || state === 'wildrun') toMap(true);
  else if (state === 'runover') openWildRun();
  else if (state === 'ability') $('bAbOk').click();
  else if (state === 'gameover') $('bGoMap').click();
}
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest('.btn,.lvl,.seg button,.tab,.item,.slots button');
  if (el && el !== hoverEl && !el.disabled) sfx.hover();
  hoverEl = el;
});
let hoverEl = null;
document.addEventListener('click', (e) => { if (e.target.closest('.btn,.lvl,.seg button')) { initAudio(); sfx.select(); } }, true);

let toastT;
function toast(msg) {
  const t = $('toast'); t.innerHTML = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1500);
}
function fade(cb) {
  const f = $('fade'); f.classList.add('on');
  setTimeout(() => { cb(); setTimeout(() => f.classList.remove('on'), 60); }, 360);
}

/* fullscreen by default (needs a user gesture) */
function wantFullscreen() {
  if (!save.settings.fullscreen) return;
  const d = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  const req = d.requestFullscreen || d.webkitRequestFullscreen;
  if (req) { try { const p = req.call(d, { navigationUI: 'hide' }); if (p && p.catch) p.then(lockLandscape).catch(() => {}); } catch (_) { /* ignore */ } }
}
function lockLandscape() { if (isMobile && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }
function exitFullscreen() { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
addEventListener('pointerdown', (e) => {
  initAudio();
  input.lastDevice = e.pointerType === 'touch' ? 'touch' : 'mouse';
  document.body.classList.remove('pad');
  document.querySelectorAll('.focus').forEach((el) => el.classList.remove('focus'));
  if (e.pointerType === 'touch' && save.settings.touch === 'auto') document.body.classList.add('touch');
  if (state === 'play' || state === 'title' || state === 'menu' || state === 'map') wantFullscreen();
}, true);
addEventListener('keydown', (e) => { initAudio(); if (e.code === 'KeyF') { if (document.fullscreenElement) exitFullscreen(); else { const s = save.settings.fullscreen; save.settings.fullscreen = true; wantFullscreen(); save.settings.fullscreen = s; } } else wantFullscreen(); }, true);
function applyTouchSetting() {
  const t = save.settings.touch;
  document.body.classList.toggle('touch', t === 'on' || (t === 'auto' && isTouch));
}

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */
const lastHud = {};
const POW_MAX = { speed: 12, magnet: 15, star: 12 };
function hud(h) {
  const bump = (id, v) => { const el = $(id); if (lastHud[id] !== v) { el.textContent = v; if (lastHud[id] !== undefined) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 120); } lastHud[id] = v; } };
  bump('hApples', h.apples); bump('hLives', Math.max(0, h.mode === 'endless' ? h.runLives : h.lives)); bump('hGems', h.gems);
  bump('hCrates', h.crates + '/' + h.total);
  $('hCratesBox').style.display = h.total && h.mode !== 'endless' ? 'flex' : 'none';
  lastHud.powers = h;
  renderPowers(h);
  $('tThrow').classList.toggle('hide', !save.player.abilities.includes('boomerang'));
  $('tSlam').classList.toggle('hide', !save.player.abilities.includes('slam'));
}
function renderPowers(h) {
  const list = [];
  if (h.shield) list.push(['shield', 1, h.shield > 1 ? h.shield : '']);
  if (h.star) list.push(['star', h.star / POW_MAX.star]);
  if (h.speed) list.push(['speed', h.speed / POW_MAX.speed]);
  if (h.magnet) list.push(['magnet', h.magnet / POW_MAX.magnet]);
  const key = list.map((l) => l[0] + (l[2] || '')).join();
  const box = $('hPowers');
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = list.map(([k, , n]) => `<div class="pw" data-k="${k}"><i></i><svg viewBox="0 0 64 64"><use href="#i-${k}"/></svg>${n ? `<b style="position:absolute;right:-4px;bottom:-6px;font:400 18px 'Lilita One';-webkit-text-stroke:4px #2a1206;paint-order:stroke fill">${n}</b>` : ''}</div>`).join('');
  }
  for (const [k, p] of list) { const el = box.querySelector(`[data-k="${k}"] i`); if (el) el.style.setProperty('--p', Math.round(p * 100) + '%'); }
}
function bossBar(b) {
  const bar = $('bossbar');
  if (!b) { bar.style.display = 'none'; return; }
  bar.style.display = 'block'; $('bossName').textContent = b.name; $('bossFill').style.width = (b.hp / b.max) * 100 + '%';
}

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */
const events = {
  hud, toast, boss: bossBar,
  fx: (k, a) => post.hit(k, a),
  checkpoint: () => writeSave(false),
  save: () => writeSave(false),
  ability: (k, info) => { game.paused = true; state = 'ability'; $('abIco').innerHTML = `<svg viewBox="0 0 64 64"><use href="#i-${k === 'boomerang' ? 'boom' : k}"/></svg>`; $('abName').textContent = info.name.toUpperCase(); $('abDesc').textContent = info.desc + (k === 'boomerang' ? ' (C / K · Gamepad Y)' : k === 'slam' ? ' (V / L · Gamepad B)' : ''); show('ability'); document.body.classList.remove('playing'); clearInput(); hud(lastHud.powers || {}); },
  complete: onComplete,
  stat: (k, n) => { save.stats[k] = (save.stats[k] || 0) + n; if (k === 'apples') save.bank += n; },
  timer: (t, freeze, dist) => {
    const el = $('hTimer');
    if (dist !== undefined) el.textContent = dist + ' m';
    else el.textContent = fmtTime(t, true);
    el.classList.toggle('freeze', freeze > 0);
  },
  runOver: onRunOver,
  gameOver: () => { state = 'gameover'; save.current = null; writeSave(false); document.body.classList.remove('playing'); show('gameover'); },
};
let game = new Game(renderer, events, quality);
game.shakeScale = save.settings.shake;

function fmtTime(t, tenths = false) {
  const m = Math.floor(t / 60), sec = t % 60;
  return m + ':' + (tenths ? sec.toFixed(1).padStart(4, '0') : String(Math.floor(sec)).padStart(2, '0'));
}
const lookNow = () => resolveLook(save.equip);
/** Inline drawn icon (SVG symbol from index.html) — the game uses no emoji. */
const ico = (id, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 64 64"><use href="#i-${id}"/></svg>`;
const remixUnlocked = (w) => !!(save.levels[LEVELS.find((l) => l.w === w && l.boss).index] || {}).done;
const MODE_LABEL = { normal: '', remix: ico('moon') + ' NIGHT REMIX · ', trial: ico('clock') + ' TIME TRIAL · ' };

function enterPlay(introA, introB) {
  state = 'play';
  document.body.classList.add('playing');
  $('hud').classList.add('on');
  bossBar(null);
  if (game.boss) bossBar({ name: game.boss.name, hp: game.boss.hp, max: game.boss.max });
  const timerOn = game.mode === 'trial' || game.mode === 'endless';
  $('hTimer').style.display = timerOn ? 'block' : 'none';
  $('hTimer').textContent = game.mode === 'endless' ? '0 m' : '0:00.0';
  $('introA').innerHTML = introA; $('introB').innerHTML = introB;
  $('intro').classList.add('on');
  setTimeout(() => $('intro').classList.remove('on'), 2600);
  clearInput();
}

function startLevel(idx, resume = null, mode = 'normal') {
  initAudio();
  wantFullscreen();
  fade(() => {
    hideAll();
    if (save.player.lives <= 0) save.player.lives = 5;
    game.quality = quality;
    game.load(idx, save.player, resume, { mode, look: lookNow() });
    resize();
    const L = LEVELS[idx];
    enterPlay(MODE_LABEL[mode] + (L.boss ? 'BOSS · ' : 'LEVEL ') + L.id + ' · ' + WORLDS[L.w].name, L.name);
    if (mode === 'trial') { const T = trialTargets(idx); $('introB').innerHTML = L.name + '  ·  ' + ico('medal', 'gold') + ' ' + fmtTime(T.gold); }
    save.current = mode === 'normal' || mode === 'remix' ? game.snapshot() : null;
    writeSave(false);
  });
}

let lastRun = null;
function startRun(theme, daily = false) {
  initAudio();
  wantFullscreen();
  const d = dailySeed();
  const seed = daily ? d.seed : (Math.random() * 1e9) | 0;
  if (daily && save.endless.daily.key !== d.key) { save.endless.daily = { key: d.key, best: 0 }; events.stat('dailies', 1); }
  lastRun = { theme, daily };
  fade(() => {
    hideAll();
    game.quality = quality;
    game.load(-1, save.player, null, { mode: 'endless', theme, seed, daily, look: lookNow() });
    resize();
    const w = WORLDS.find((x) => x.theme === theme);
    enterPlay(daily ? 'DAILY RUN · ' + d.key : 'WILD RUN', w.name);
    save.current = null; writeSave(false);
  });
}

function onRunOver(r) {
  document.body.classList.remove('playing');
  const prevBest = save.endless.best[r.theme] || 0;
  const rec = r.dist > prevBest;
  if (rec) save.endless.best[r.theme] = r.dist;
  let dailyRec = false;
  if (r.daily && r.dist > (save.endless.daily.best || 0)) { save.endless.daily.best = r.dist; dailyRec = true; }
  checkAch(); writeSave(true);
  state = 'runover';
  $('roTitle').textContent = rec ? 'NEW RECORD!' : 'RUN OVER';
  $('roBody').innerHTML = `<span>Distance</span><span class="v">${r.dist} m</span><span>Apples banked</span><span class="v">${r.apples}</span><span>Best (${WORLDS.find((w) => w.theme === r.theme).name})</span><span class="v">${Math.max(prevBest, r.dist)} m</span>` + (r.daily ? `<span>Today's best</span><span class="v">${save.endless.daily.best} m${dailyRec ? ' ' + ico('star') : ''}</span>` : '');
  if (rec) sfx.win();
  show('runover');
  countUp($('roBody'));
}

function onComplete(stats) {
  const idx = game.levelIdx, L = LEVELS[idx], mode = game.mode;
  document.body.classList.remove('playing');
  save.current = null;
  if (stats.deaths === 0 && mode !== 'trial') events.stat('deathlessClears', 1);
  if (mode === 'trial') {
    const rec = (save.levels[idx] = save.levels[idx] || { gems: [] });
    const t = stats.trialTime, T = trialTargets(idx), m = medalFor(idx, t), rank = { gold: 3, silver: 2, bronze: 1 };
    const newBest = !rec.trial || t < rec.trial;
    if (newBest) rec.trial = t;
    if (m && rank[m] > (rank[rec.medal] || 0)) rec.medal = m;
    checkAch(); writeSave(true);
    state = 'results';
    $('resTitle').textContent = m ? m.toUpperCase() + ' MEDAL!' : 'TRIAL COMPLETE';
    $('resGems').innerHTML = m ? `<svg class="ic ${m}" style="width:64px;height:64px" viewBox="0 0 64 64"><use href="#i-medal"/></svg>` : '';
    $('resBody').innerHTML = `<span>Your time</span><span class="v">${fmtTime(t, true)}${newBest ? ' ' + ico('star') : ''}</span><span>Best</span><span class="v">${fmtTime(rec.trial, true)}</span><span>${ico('medal', 'gold')} Gold</span><span class="v">${fmtTime(T.gold)}</span><span>${ico('medal', 'silver')} Silver</span><span class="v">${fmtTime(T.silver)}</span><span>${ico('medal', 'bronze')} Bronze</span><span class="v">${fmtTime(T.bronze)}</span>`;
    $('bNext').style.display = 'none';
    resultsCtx = { idx, mode };
    show('results');
    return;
  }
  const key = mode === 'remix' ? 'r' + idx : idx;
  const prev = save.levels[key] || { gems: [] };
  save.levels[key] = {
    ...prev, done: true, gems: [...new Set([...(prev.gems || []), ...stats.gems])],
    crates: Math.max(prev.crates || 0, stats.crates), total: stats.total, apples: Math.max(prev.apples || 0, stats.apples),
    time: prev.time ? Math.min(prev.time, stats.time) : stats.time,
  };
  if (mode === 'normal') save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length - 1, idx + 1));
  checkAch();
  writeSave(true);
  if (idx === LEVELS.length - 1 && mode === 'normal') {
    state = 'credits';
    $('credBody').innerHTML = statsHtml();
    show('credits'); sfx.win(); playMusic('title');
    return;
  }
  state = 'results';
  resultsCtx = { idx, mode };
  $('resTitle').textContent = (mode === 'remix' ? 'NIGHT ' : '') + (L.boss ? 'BOSS DEFEATED!' : 'LEVEL CLEAR!');
  const g = save.levels[key].gems;
  $('resGems').innerHTML = L.boss ? '' : `<div class="gem ${g.includes('hidden') ? 'got' : ''}" title="Hidden gem"></div><div class="gem g2 ${g.includes('crates') ? 'got' : ''}" title="All crates gem"></div>`;
  $('resBody').innerHTML = `<span>Apples</span><span class="v">${stats.apples}</span>` + (stats.total ? `<span>Crates</span><span class="v">${stats.crates} / ${stats.total}${stats.crates >= stats.total ? ' ' + ico('check') : ''}</span>` : '') + `<span>Time</span><span class="v">${fmtTime(stats.time)}</span>` + (stats.deaths === 0 ? '<span>Lives lost</span><span class="v">0 ' + ico('star') + '</span>' : '') + (L.boss && mode === 'normal' ? `<span>Unlocked</span><span class="v">${WORLDS[Math.min(3, L.w + 1)].name} + ${WORLDS[L.w].name} Night Remix</span>` : '');
  const nx = idx + 1;
  $('bNext').style.display = nx < LEVELS.length && (mode === 'normal' || remixUnlocked(LEVELS[nx].w)) ? '' : 'none';
  show('results');
  countUp($('resBody'));
}
let resultsCtx = { idx: 0, mode: 'normal' };
/** Results polish: numbers tick up one after another with a soft tick sound. */
function countUp(box) {
  const vals = [...box.querySelectorAll('.v')];
  let delay = 350;
  for (const el of vals) {
    const node = el.firstChild;
    if (!node || node.nodeType !== 3) continue;
    const m = node.textContent.match(/^(\d+)(.*)$/s);
    if (!m || +m[1] < 2) continue;
    const target = +m[1], rest = m[2];
    node.textContent = '0' + rest;
    const dur = Math.min(900, 250 + target * 8);
    setTimeout(() => {
      const t0 = performance.now(); let lastTick = 0;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        node.textContent = Math.round(target * e) + rest;
        if (now - lastTick > 55 && k < 1) { sfx.tick(); lastTick = now; }
        if (k < 1) requestAnimationFrame(step);
        else { el.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 250, easing: 'cubic-bezier(.2,1.6,.4,1)' }); }
      };
      requestAnimationFrame(step);
    }, delay);
    delay += dur * 0.6 + 120;
  }
}

function statsHtml() {
  let gems = 0, crates = 0, total = 0;
  for (const v of Object.values(save.levels)) { gems += (v.gems || []).length; crates += v.crates || 0; total += v.total || 0; }
  return `<span>Gems</span><span class="v">${gems} / 48</span><span>Trophies</span><span class="v">${save.ach.length} / ${ACHIEVEMENTS.length}</span><span>Crates</span><span class="v">${crates} / ${total}</span><span>Lives</span><span class="v">${save.player.lives}</span>`;
}

function openPause() {
  if (state !== 'play' || game.finished) return;
  state = 'pause'; game.paused = true;
  const L = game.meta;
  $('pauseInfo').textContent = game.mode === 'endless' ? 'Wild Run · ' + Math.floor(game.run.dist) + ' m' : (MODE_LABEL[game.mode] || '') + L.id + ' · ' + L.name;
  $('bRetryCp').style.display = game.lv.boss || game.mode === 'endless' ? 'none' : '';
  $('bRetry').textContent = game.mode === 'endless' ? 'New Run' : 'Restart Level';
  $('bQuit').textContent = game.mode === 'normal' || game.mode === 'remix' ? 'Save & Exit to Map' : 'Exit to Map';
  document.body.classList.remove('playing');
  clearInput();
  sfx.pause();
  show('pause');
}
function resume() {
  sfx.unpause();
  hideAll(); state = 'play'; game.paused = false; document.body.classList.add('playing'); clearInput();
}

/* ------------------------------------------------------------------ */
/* World map                                                           */
/* ------------------------------------------------------------------ */
let mapTab = 'classic';
function buildMap() {
  const night = mapTab === 'night';
  $('map').classList.toggle('night', night);
  $('tabClassic').classList.toggle('sel', !night); $('tabNight').classList.toggle('sel', night);
  const box = $('worlds'); box.innerHTML = '';
  WORLDS.forEach((w, wi) => {
    const lvls = LEVELS.filter((l) => l.w === wi);
    const locked = night ? !remixUnlocked(wi) : lvls[0].index > save.unlocked;
    const el = document.createElement('div');
    el.className = 'world' + (locked ? ' locked' : '') + (night ? ' nightw' : '');
    const t = THEMES[w.theme];
    el.style.background = `linear-gradient(160deg, ${t.top} 0%, ${t.body} 100%)`;
    el.innerHTML = `<h3>${wi + 1}. ${night && w.theme === 'lava' ? 'Toxic Foundry' : w.name}</h3><div class="lvls"></div>` + (night && locked ? `<div style="font-weight:900;margin-top:6px">${ico('lock')} Clear ${LEVELS.find((l) => l.w === wi && l.boss).id} (world boss) to unlock</div>` : '');
    const grid = el.querySelector('.lvls');
    for (const l of lvls) {
      const b = document.createElement('button');
      const rec = save.levels[(night ? 'r' : '') + l.index];
      b.className = 'lvl' + (l.boss ? ' boss' : '');
      b.disabled = night ? locked : l.index > save.unlocked;
      b.setAttribute('data-nav', '');
      const gems = rec?.gems || [];
      const medal = !night && rec?.medal ? `<span class="medal">${ico('medal', rec.medal)}</span>` : '';
      b.innerHTML = `<b>${l.boss ? ico('skull') + ' ' : ''}${l.id}</b>${l.name}` + (l.boss ? '' : `<span class="gems"><span class="gem ${gems.includes('hidden') ? 'got' : ''}"></span><span class="gem g2 ${gems.includes('crates') ? 'got' : ''}"></span></span>`) + (rec?.done ? `<span class="done cleared">${ico('check')}</span>` : b.disabled ? `<span class="done">${ico('lock')}</span>` : '') + medal;
      b.onclick = () => openDetail(l.index, night ? 'remix' : 'normal');
      grid.appendChild(b);
    }
    box.appendChild(el);
  });
  let gems = 0; for (const v of Object.values(save.levels)) gems += (v.gems || []).length;
  $('mapStats').innerHTML = `<span><svg viewBox="0 0 64 64"><use href="#i-gem"/></svg> ${gems}/48</span><span><svg viewBox="0 0 64 64"><use href="#i-head"/></svg> ×${save.player.lives}</span><span><svg viewBox="0 0 64 64"><use href="#i-apple"/></svg> ${save.bank} banked</span><span>${ico('trophy')} ${save.ach.length}/${ACHIEVEMENTS.length}</span>`;
}
function toMap(keepFocus) {
  state = 'map'; $('hud').classList.remove('on'); document.body.classList.remove('playing');
  buildMap(); show('map');
  if (keepFocus !== true) {
    const f = focusables(); const i = f.findIndex((e) => e.classList.contains('lvl') && !e.disabled && !e.querySelector('.done.cleared'));
    focusIdx = i >= 0 ? i : 0; setTimeout(refocus, 0);
  } else setTimeout(refocus, 0);
  playMusic('title');
}
$('tabClassic').onclick = () => { mapTab = 'classic'; buildMap(); refocus(); };
$('tabNight').onclick = () => { mapTab = 'night'; buildMap(); refocus(); };

/* Level detail */
let detailCtx = null;
function openDetail(idx, mode) {
  const L = LEVELS[idx], night = mode === 'remix';
  const rec = save.levels[(night ? 'r' : '') + idx] || {};
  detailCtx = { idx, mode };
  state = 'detail';
  $('dTitle').textContent = L.id + ' ' + L.name;
  $('dSub').innerHTML = (night ? ico('moon') + ' Night Remix · ' : '') + WORLDS[L.w].name + (L.boss ? ' · Boss' : '');
  const crec = save.levels[idx] || {};
  let html = `<span>Cleared</span><span class="v">${rec.done ? ico('check') : '—'}</span>`;
  if (!L.boss) html += `<span>Gems</span><span class="v">${(rec.gems || []).length} / 2</span><span>Crates</span><span class="v">${rec.total ? rec.crates + ' / ' + rec.total : '—'}</span>`;
  if (rec.time) html += `<span>Best clear</span><span class="v">${fmtTime(rec.time)}</span>`;
  const trialOk = !night && !L.boss && crec.done;
  if (trialOk) html += `<span>Trial best</span><span class="v">${crec.trial ? fmtTime(crec.trial, true) : '—'}</span>`;
  $('dRecs').innerHTML = html;
  if (trialOk) {
    const T = trialTargets(idx);
    $('dMedals').innerHTML = `<span>${ico('medal', 'gold')}${fmtTime(T.gold)}</span><span>${ico('medal', 'silver')}${fmtTime(T.silver)}</span><span>${ico('medal', 'bronze')}${fmtTime(T.bronze)}</span>`;
  } else $('dMedals').innerHTML = !night && !L.boss ? '<span>Clear the level to unlock its Time Trial</span>' : '';
  $('dTrial').style.display = trialOk ? '' : 'none';
  show('detail');
}
$('dPlay').onclick = () => { save.current = null; startLevel(detailCtx.idx, null, detailCtx.mode); };
$('dTrial').onclick = () => { save.current = null; startLevel(detailCtx.idx, null, 'trial'); };
$('dBack').onclick = () => toMap(true);

/* Wild Run */
function openWildRun() {
  state = 'wildrun'; $('hud').classList.remove('on'); document.body.classList.remove('playing');
  const open = WORLDS.filter((w, wi) => LEVELS.find((l) => l.w === wi).index <= save.unlocked);
  const d = dailySeed();
  const dw = open[d.seed % open.length];
  const today = save.endless.daily.key === d.key ? save.endless.daily.best : 0;
  $('wrDaily').textContent = 'Daily Run · ' + dw.name;
  $('wrDaily').onclick = () => startRun(dw.theme, true);
  $('wrDailyInfo').textContent = `Same course for everyone today (${d.key}). Today's best: ${today} m`;
  $('wrWorlds').innerHTML = '';
  WORLDS.forEach((w, wi) => {
    const b = document.createElement('button');
    const ok = open.includes(w);
    b.className = 'btn' + (ok ? '' : ' alt'); b.disabled = !ok; b.setAttribute('data-nav', '');
    b.innerHTML = `${w.name}<small>${ok ? 'Best ' + (save.endless.best[w.theme] || 0) + ' m' : ico('lock') + ' Reach world ' + (wi + 1)}</small>`;
    b.onclick = () => startRun(w.theme, false);
    $('wrWorlds').appendChild(b);
  });
  show('wildrun'); playMusic('title');
}
$('bMapRun').onclick = openWildRun;
$('wrBack').onclick = () => toMap(true);
$('roRetry').onclick = () => lastRun && startRun(lastRun.theme, lastRun.daily);
$('roMenu').onclick = () => fade(openWildRun);
$('roMap').onclick = () => fade(toMap);

/* Shop */
let shopSlot = 'fur';
function openShop() { state = 'shop'; buildShop(); show('shop'); }
function buildShop() {
  $('shopBank').innerHTML = `<svg viewBox="0 0 64 64"><use href="#i-apple"/></svg>${save.bank.toLocaleString()}`;
  $('shopSlots').innerHTML = SLOTS.map(([k, n]) => `<button data-nav data-slot="${k}" class="${k === shopSlot ? 'sel' : ''}">${n}</button>`).join('');
  $('shopSlots').querySelectorAll('button').forEach((b) => (b.onclick = () => { shopSlot = b.dataset.slot; const keep = focusIdx; buildShop(); focusIdx = keep; refocus(); }));
  const box = $('shopItems'); box.innerHTML = '';
  for (const it of COSMETICS[shopSlot]) {
    const owned = it.price === 0 && !it.req || save.owned.includes(shopSlot + ':' + it.id) || (it.req && save.ach.includes(it.req));
    const eq = save.equip[shopSlot] === it.id;
    const b = document.createElement('button');
    b.className = 'item' + (eq ? ' eq' : owned ? ' own' : '') + (it.req && !owned ? ' lock' : '');
    b.setAttribute('data-nav', '');
    const sw = shopSlot === 'fur' ? `linear-gradient(90deg,${it.c[0]} 50%,${it.c[1]} 50% 75%,${it.c[2]} 75%)` : it.c || '#fff';
    const reqA = it.req && ACHIEVEMENTS.find((a) => a.id === it.req);
    b.innerHTML = (shopSlot === 'hat' ? `<svg class="hat" viewBox="0 0 64 64"><use href="#i-h-${it.id}"/></svg>` : `<span class="sw" style="background:${sw}"></span>`) + `<span>${it.name}</span><span class="pr">${eq ? 'Equipped' : owned ? 'Owned' : reqA ? ico('trophy') + ' ' + reqA.name : ico('apple') + ' ' + it.price.toLocaleString()}</span>`;
    b.onclick = () => {
      if (!owned) {
        if (it.req) { toast('Earn the trophy: ' + reqA.name); sfx.back(); return; }
        if (save.bank < it.price) { toast('Need ' + (it.price - save.bank).toLocaleString() + ' more apples'); sfx.back(); return; }
        save.bank -= it.price; save.owned.push(shopSlot + ':' + it.id); events.stat('purchases', 1); sfx.power();
      } else sfx.select();
      save.equip[shopSlot] = it.id;
      refreshTitleHero(); checkAch(); writeSave(false);
      const keep = focusIdx; buildShop(); focusIdx = keep; refocus();
    };
    box.appendChild(b);
  }
}
$('bMapShop').onclick = openShop;
$('shopBack').onclick = () => toMap(true);

/* Trophies */
function openTrophies() {
  state = 'trophies';
  const list = ACHIEVEMENTS.map((a) => {
    const got = save.ach.includes(a.id);
    const [p, g] = a.check(save);
    const pct = got ? 100 : Math.min(100, Math.floor((p / g) * 100));
    return `<div class="tro ${got ? 'got' : ''}" data-nav tabindex="-1"><span class="rw">${ico('apple')} ${a.reward.toLocaleString()}</span><b>${got ? ico('trophy') + ' ' : ''}${a.name}</b>${a.desc}${got ? '' : `<div class="bar"><i style="width:${pct}%"></i></div><small>${Math.min(p, g).toLocaleString()} / ${g.toLocaleString()}</small>`}</div>`;
  });
  $('troList').innerHTML = list.join('');
  $('troSum').textContent = `${save.ach.length} of ${ACHIEVEMENTS.length} trophies earned`;
  show('trophies');
}
$('bMapTro').onclick = openTrophies;
$('troBack').onclick = () => toMap(true);

/* Achievements */
const trophyQueue = [];
function checkAch() {
  for (const a of ACHIEVEMENTS) {
    if (save.ach.includes(a.id)) continue;
    let ok = false;
    try { const [p, g] = a.check(save); ok = p >= g; } catch (_) { ok = false; }
    if (ok) { save.ach.push(a.id); save.bank += a.reward; trophyQueue.push(a); }
  }
  if (trophyQueue.length && !checkAch.busy) showTrophy();
}
function showTrophy() {
  const a = trophyQueue.shift();
  if (!a) { checkAch.busy = false; return; }
  checkAch.busy = true;
  const el = $('trophyToast');
  el.innerHTML = `<b>${ico('trophy')} ${a.name}</b>${a.desc} · +${a.reward.toLocaleString()} ${ico('apple')}`;
  el.classList.add('on'); sfx.gem();
  setTimeout(() => { el.classList.remove('on'); setTimeout(showTrophy, 450); }, 3000);
}
setInterval(() => { if (state === 'play') checkAch(); }, 2000);

function toTitle() {
  state = 'title'; $('hud').classList.remove('on'); document.body.classList.remove('playing');
  show('title'); $('title').classList.remove('menu-on');
  playMusic('title');
}
function openMenu() {
  state = 'menu'; $('title').classList.add('menu-on'); menuLock = performance.now() + 300;
  $('bContinue').disabled = !hasProgress();
  $('bContinue').textContent = save.current ? `Continue ${LEVELS[save.current.level].id}` : 'Continue';
  focusIdx = 0; refocus();
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */
function openSub(id) { prevScreen = { state, screen: screens.find((s) => $(s).classList.contains('on')) }; state = id; syncSettings(); show(id); }
function closeSub() {
  const p = prevScreen || { state: 'title', screen: 'title' };
  state = p.state; show(p.screen);
  if (p.screen === 'title' && p.state === 'menu') $('title').classList.add('menu-on');
  writeSave(false);
}
function syncSettings() {
  const s = save.settings;
  $('sMusic').value = s.music; $('sSfx').value = s.sfx;
  for (const [id, v] of [['sFull', s.fullscreen ? 'on' : 'off'], ['sQual', s.quality], ['sTouch', s.touch], ['sShake', String(s.shake)], ['sFlash', s.flash ? 'on' : 'off'], ['sFx', s.fx ? 'on' : 'off']]) $(id).querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.v === v));
}
$('sMusic').oninput = (e) => { save.settings.music = +e.target.value; setVolumes(save.settings.sfx, save.settings.music); };
$('sSfx').oninput = (e) => { save.settings.sfx = +e.target.value; setVolumes(save.settings.sfx, save.settings.music); sfx.apple(); };
$('sFull').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.fullscreen = v === 'on'; if (v === 'on') wantFullscreen(); else exitFullscreen(); syncSettings(); };
$('sQual').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.quality = v; quality = qualityProfile(); dynScale = 1; game.quality = quality; applyPost(); resize(); syncSettings(); toast(v === 'low' ? 'Low: applies to next level' : 'Graphics: ' + v); };
$('sShake').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.shake = +v; game.shakeScale = +v; syncSettings(); };
$('sFlash').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.flash = v === 'on'; applyPost(); syncSettings(); };
$('sFx').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.fx = v === 'on'; applyPost(); syncSettings(); };
$('sTouch').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.touch = v; applyTouchSetting(); syncSettings(); };
let resetArm = 0;
$('sReset').onclick = () => {
  if (Date.now() - resetArm > 3000) { resetArm = Date.now(); $('sReset').textContent = 'Tap again to confirm'; setTimeout(() => ($('sReset').textContent = 'Erase all progress'), 3000); return; }
  const st = save.settings; save = defaultSave(); save.settings = st; writeSave(false); toast('Progress erased'); $('sReset').textContent = 'Erase all progress';
  if (prevScreen) prevScreen = { state: 'title', screen: 'title' };
};

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */
$('bContinue').onclick = () => { if (save.current && LEVELS[save.current.level]) startLevel(save.current.level, save.current, save.current.mode === 'remix' ? 'remix' : 'normal'); else toMap(); };
let newArm = 0;
$('bNew').onclick = () => {
  if (hasProgress() && Date.now() - newArm > 3000) { newArm = Date.now(); $('bNew').textContent = 'Erase save? Press again'; setTimeout(() => ($('bNew').textContent = 'New Game'), 3000); return; }
  const st = save.settings; save = defaultSave(); save.settings = st; writeSave(false); $('bNew').textContent = 'New Game';
  startLevel(0);
};
$('bSettings').onclick = () => openSub('settings');
$('bHow').onclick = () => openSub('how');
$('bHowBack').onclick = closeSub;
$('bSetBack').onclick = closeSub;
$('bMapBack').onclick = toTitle;
$('bMapSettings').onclick = () => openSub('settings');
$('bResume').onclick = resume;
$('bRetryCp').onclick = () => { const snap = game.snapshot(); if (game.mode !== 'trial') save.player.lives = Math.max(1, save.player.lives - 1); snap.levelTime = game.levelTime; startLevel(game.levelIdx, snap, game.mode); };
$('bRetry').onclick = () => { save.current = null; if (game.mode === 'endless') startRun(lastRun.theme, lastRun.daily); else startLevel(game.levelIdx, null, game.mode); };
$('bPauseSettings').onclick = () => openSub('settings');
$('bQuit').onclick = () => { const keep = game.mode === 'normal' || game.mode === 'remix'; writeSave(true); fade(() => { save.current = keep ? game.snapshot() : null; writeSave(false); if (game.mode === 'endless') openWildRun(); else toMap(); }); };
$('bAbOk').onclick = () => { hideAll(); state = 'play'; game.paused = false; document.body.classList.add('playing'); clearInput(); };
$('bNext').onclick = () => startLevel(Math.min(LEVELS.length - 1, resultsCtx.idx + 1), null, resultsCtx.mode);
$('bReplay').onclick = () => startLevel(resultsCtx.idx, null, resultsCtx.mode);
$('bResMap').onclick = () => fade(toMap);
$('bGoCont').onclick = () => { save.player.lives = 5; startLevel(game.levelIdx, null, game.mode); };
$('bGoMap').onclick = () => { save.player.lives = 5; writeSave(false); fade(toMap); };
$('bCredMap').onclick = () => fade(toMap);
$('pauseBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); openPause(); });
bindTouch($('touch'));

/* ------------------------------------------------------------------ */
/* Title scene                                                         */
/* ------------------------------------------------------------------ */
const titleScene = new THREE.Scene();
const titleCam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 900);
let titleHero;
(function buildTitle() {
  const t = THEMES.jungle;
  titleScene.fog = new THREE.Fog(t.fog, 30, 160);
  titleScene.add(makeSky(t));
  titleScene.add(new THREE.HemisphereLight(t.hemiSky, t.hemiGround, 1.1));
  const sun = new THREE.DirectionalLight(t.sun, 2.6); sun.position.set(8, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); titleScene.add(sun);
  const mats = makeTerrainMats(t);
  const isl = new THREE.Mesh(worldUV(roundedBox(14, 6, 9, 1.2, 3), 0.22), mats.body); isl.position.y = -3.3; isl.receiveShadow = true; titleScene.add(isl);
  const cap = new THREE.Mesh(worldUV(roundedBox(14.4, 0.6, 9.4, 0.28, 2), 0.3), mats.top); cap.position.y = -0.25; cap.receiveShadow = true; titleScene.add(cap);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: t.pitColor, roughness: 0.15, metalness: 0.1 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -3; titleScene.add(water);
  const props = propSet('jungle');
  const vc = mats.vc;
  const place = (geo, x, z, s) => { const m = new THREE.Mesh(geo, vc); m.position.set(x, 0, z); m.scale.setScalar(s); m.castShadow = true; m.rotation.y = x; titleScene.add(m); };
  place(props.tall[0], -5, -2.5, 1); place(props.tall[1], 5.2, -3, 0.9); place(props.mid[0], -3, -3.5, 0.9); place(props.mid[1], 3, -3.2, 0.8); place(props.small[0], -5.5, 2.5, 0.6); place(props.small[2], 5, 2.8, 0.6);
  for (const [x, y, k] of [[3.4, 0, 'basic'], [4.4, 0, 'q'], [3.9, 1, 'power']]) { const c = new THREE.Mesh(crateGeo(), crateMaterial(k)); c.position.set(x, y + 0.5, 0.5); c.castShadow = true; c.rotation.y = 0.2; titleScene.add(c); }
  const am = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: '#5a1008', emissiveIntensity: 0.25 });
  for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(appleGeo(), am); a.position.set(-3.5 + i * 0.9, 1.3 + Math.sin(i) * 0.3, 1); a.userData.ph = i; a.name = 'apple'; titleScene.add(a); }
  // background islands
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(6 + i, 10 + i * 2, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? '#3a9a5a' : '#4aa86a', flatShading: true })); b.position.set(-60 + i * 25, 0, -60 - (i % 3) * 20); titleScene.add(b); }
  refreshTitleHero();
})();
function refreshTitleHero() {
  if (titleHero) titleScene.remove(titleHero.root);
  titleHero = buildHero(lookNow());
  titleHero.root.traverse((o) => { if (o.isMesh && !o.userData.noOutline) o.castShadow = true; });
  titleHero.root.position.set(0, 0, 0.8);
  titleScene.add(titleHero.root);
}
let titleT = 0;
function updateTitle(dt) {
  titleT += dt;
  const h = titleHero;
  const shop = state === 'shop';
  const spin = (titleT % 6) > 5.2;
  if (h.prop) h.prop.rotation.y += dt * 8;
  h.root.rotation.y = spin ? h.root.rotation.y + dt * 30 : damp(h.root.rotation.y, shop ? Math.sin(titleT * 0.6) * 1.2 : Math.sin(titleT * 0.5) * 0.4, 4, dt);
  h.vortex.visible = spin;
  h.root.position.y = spin ? Math.sin(((titleT % 6) - 5.2) / 0.8 * Math.PI) * 1.2 : 0;
  h.arms[0].rotation.x = Math.sin(titleT * 3) * 0.1; h.arms[1].rotation.x = -2.6 + Math.sin(titleT * 6) * 0.4;
  h.head.rotation.y = Math.sin(titleT * 0.8) * 0.3;
  for (let i = 0; i < h.tail.length; i++) h.tail[i].rotation.y = Math.sin(titleT * 4 - i * 0.6) * 0.2;
  for (const e of h.eyes) e.scale.y = (titleT % 3.3) < 0.12 ? 0.1 : 1;
  titleScene.traverse((o) => { if (o.name === 'apple') { o.visible = !shop; o.rotation.y += dt * 2; o.position.y = 1.4 + Math.sin(titleT * 3 + o.userData.ph) * 0.15; } });
  const a = Math.sin(titleT * 0.15) * 0.5;
  const portrait = innerWidth < innerHeight;
  if (shop) {
    // close-up of Pip, framed to the side of the shop panel
    const narrow = innerWidth < 700;
    const tx = narrow ? 0 : 2.3, ty = narrow ? -0.6 : 1.0, dd = narrow ? 7.5 : 6.5;
    titleCam.position.set(tx * 0.3, 2.2 + (narrow ? 0.4 : 0), dd);
    titleCam.lookAt(tx, ty, 0);
    return;
  }
  const d = portrait ? 22 : 13;
  titleCam.position.set(Math.sin(a) * d, 3 + (portrait ? 3 : 0), Math.cos(a) * d);
  titleCam.lookAt(0, portrait ? 2.6 : 1.8, 0);
}

/* ------------------------------------------------------------------ */
/* Main loop                                                           */
/* ------------------------------------------------------------------ */
addEventListener('gamepadconnected', (e) => { toast(ico('pad') + ' Gamepad connected'); input.lastDevice = 'gamepad'; document.body.classList.add('pad'); if (state !== 'play') refocus(); void e; });
addEventListener('gamepaddisconnected', () => { toast('Gamepad disconnected'); if (state === 'play') openPause(); });
input.onAnyInput = (e) => {
  if (e && e.gamepad) document.body.classList.add('pad'); else if (e && e.code) document.body.classList.remove('pad');
  if (state === 'title') { initAudio(); playMusic('title'); setTimeout(() => { if (state === 'title') openMenu(); }, 0); }
};
$('title').addEventListener('click', (e) => { if (state === 'title' && !e.target.closest('.btn')) { initAudio(); playMusic('title'); openMenu(); } });

const TITLE_BG = ['title', 'menu', 'map', 'shop', 'detail', 'trophies', 'wildrun'];
function usesTitleBg() {
  if (TITLE_BG.includes(state)) return true;
  if ((state === 'settings' || state === 'how') && prevScreen && TITLE_BG.includes(prevScreen.state)) return true;
  return !game.scene;
}
const GRADE = {
  title: { bloom: 0.3, threshold: 1.7, sat: 1.1, contrast: 1.05, vig: 0.36 },
  jungle: { bloom: 0.28, threshold: 1.7, sat: 1.1, contrast: 1.05, vig: 0.3, tint: '#fffaf2' },
  desert: { bloom: 0.3, threshold: 1.7, sat: 1.06, contrast: 1.05, vig: 0.32, tint: '#fff6ea' },
  ice: { bloom: 0.32, threshold: 1.8, sat: 1.04, contrast: 1.06, vig: 0.3, tint: '#f6f9ff' },
  lava: { bloom: 0.55, threshold: 1.2, sat: 1.1, contrast: 1.08, vig: 0.42, tint: '#fff2ea' },
  night: { bloom: 0.7, threshold: 0.9, sat: 1.02, contrast: 1.06, vig: 0.5, tint: '#f2f2ff' },
};
let last = performance.now(), frameAcc = 0, frameN = 0, slowT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = (now - last) / 1000; last = now;
  const dt = Math.min(0.05, rawDt);
  pollInput();
  if (state === 'play') {
    if (input.pressed.pause) openPause();
    else game.update(dt);
    save.playTime += dt;
  } else {
    if (usesTitleBg()) updateTitle(dt);
    if (state !== 'title') menuNav();
  }
  post.update(dt);
  const muffled = state !== 'play' && !!game.scene && !usesTitleBg();
  if (muffled !== loop.muffled) { loop.muffled = muffled; muffleMusic(muffled); }
  if (usesTitleBg()) { post.grade(GRADE.title); post.render(titleScene, titleCam); }
  else if (game.scene) {
    post.grade(game.theme.night ? GRADE.night : GRADE[game.meta.theme] || GRADE.jungle);
    if (state === 'play' && game.shake > 0.25) post.hit('aberr', Math.min(1, game.shake));
    post.render(game.scene, game.camera);
  }
  if (lastHud.powers && state === 'play' && (lastHud.powers.speed || lastHud.powers.magnet || lastHud.powers.star)) { const p = game.player; renderPowers({ shield: p.shield, speed: p.speedT, magnet: p.magnetT, star: p.starT }); }

  // dynamic resolution: keep things smooth on phones
  if (state === 'play' && save.settings.quality === 'auto') {
    frameAcc += rawDt; frameN++;
    if (frameAcc > 2) {
      const fps = frameN / frameAcc; frameAcc = 0; frameN = 0;
      if (fps < 45 && dynScale > 0.6) { dynScale = Math.max(0.6, dynScale - 0.15); resize(); slowT = 0; }
      else if (fps > 58 && dynScale < 1) { slowT++; if (slowT > 3) { dynScale = Math.min(1, dynScale + 0.1); resize(); slowT = 0; } }
    }
  }
}

applyTouchSetting();
setVolumes(save.settings.sfx, save.settings.music);
resize();
requestAnimationFrame((t) => { last = t; loop(t); });
// Loading screen: fonts, shader warm-up, then fade in
(async () => {
  const fill = $('ldFill');
  const TIPS = ['Tip: hold Spin in the air to glide (once unlocked).', 'Tip: break every crate in a level for its blue gem.', 'Tip: 100 apples = 1 extra life.', 'Tip: never jump on spiky enemies. Spin them instead!', 'Tip: clock crates freeze the Time Trial timer.'];
  $('ldTip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
  fill.style.width = '35%';
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); } catch (_) { /* ignore */ }
  fill.style.width = '70%';
  try { if (renderer.compileAsync) await Promise.race([renderer.compileAsync(titleScene, titleCam), new Promise((r) => setTimeout(r, 3000))]); } catch (_) { /* ignore */ }
  fill.style.width = '100%';
  await new Promise((r) => setTimeout(r, 350));
  $('loading').classList.add('off');
})();
window.__wildspin = { post, game: () => game, save: () => save, startLevel, startRun, state: () => state };
