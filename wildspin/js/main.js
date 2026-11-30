import * as THREE from 'three';
import { Game } from './game.js';
import { LEVELS, WORLDS, ABILITY_INFO } from './levels.js';
import { THEMES, makeSky, buildHero, propSet, makeTerrainMats, worldUV, crateMaterial, crateGeo, appleGeo } from './art.js';
import { roundedBox, damp } from './util.js';
import { initAudio, sfx, playMusic, setVolumes, suspendAudio } from './audio.js';
import { input, pollInput, bindTouch, clearInput } from './input.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'wildspin_isles_save_v1';

/* ------------------------------------------------------------------ */
/* Save data                                                           */
/* ------------------------------------------------------------------ */
const defaultSave = () => ({
  v: 1, unlocked: 0, levels: {}, current: null,
  player: { lives: 5, apples: 0, abilities: [] },
  settings: { music: 0.55, sfx: 0.8, fullscreen: true, quality: 'auto', touch: 'auto' },
  playTime: 0,
});
let save = defaultSave();
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) { const s = JSON.parse(raw); save = { ...defaultSave(), ...s, settings: { ...defaultSave().settings, ...(s.settings || {}) }, player: { ...defaultSave().player, ...(s.player || {}) } }; }
} catch (_) { /* storage unavailable */ }
const hasProgress = () => save.unlocked > 0 || !!save.current || Object.keys(save.levels).length > 0;

function writeSave(showIndicator = true) {
  if (game && (state === 'play' || state === 'pause' || state === 'ability') && !game.finished) save.current = game.snapshot();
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
  if (q === 'low') return { shadows: false, shadowSize: 512, pr: 1 };
  if (q === 'high') return { shadows: true, shadowSize: 2048, pr: Math.min(devicePixelRatio, 2) };
  return isMobile ? { shadows: true, shadowSize: 1024, pr: Math.min(devicePixelRatio, 1.5) } : { shadows: true, shadowSize: 2048, pr: Math.min(devicePixelRatio, 2) };
}
let quality = qualityProfile();
let dynScale = 1;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(quality.pr * dynScale);
  renderer.setSize(w, h, false);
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
const screens = ['title', 'map', 'pause', 'settings', 'how', 'ability', 'results', 'gameover', 'credits'];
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
  else if (state === 'ability') $('bAbOk').click();
  else if (state === 'gameover') $('bGoMap').click();
}
document.addEventListener('click', (e) => { if (e.target.closest('.btn,.lvl,.seg button')) { initAudio(); sfx.select(); } }, true);

let toastT;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('on');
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
  bump('hApples', h.apples); bump('hLives', Math.max(0, h.lives)); bump('hGems', h.gems);
  bump('hCrates', h.crates + '/' + h.total);
  $('hCratesBox').style.display = h.total ? 'flex' : 'none';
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
  checkpoint: () => writeSave(false),
  save: () => writeSave(false),
  ability: (k, info) => { game.paused = true; state = 'ability'; $('abIco').innerHTML = `<svg viewBox="0 0 64 64"><use href="#i-${k === 'boomerang' ? 'boom' : k}"/></svg>`; $('abName').textContent = info.name.toUpperCase(); $('abDesc').textContent = info.desc + (k === 'boomerang' ? ' (C / K · Gamepad Y)' : k === 'slam' ? ' (V / L · Gamepad B)' : ''); show('ability'); document.body.classList.remove('playing'); clearInput(); hud(lastHud.powers || {}); },
  complete: onComplete,
  gameOver: () => { state = 'gameover'; save.current = null; writeSave(false); document.body.classList.remove('playing'); show('gameover'); },
};
let game = new Game(renderer, events, quality);

function startLevel(idx, resume = null) {
  initAudio();
  wantFullscreen();
  fade(() => {
    hideAll();
    if (save.player.lives <= 0) save.player.lives = 5;
    game.quality = quality;
    game.load(idx, save.player, resume);
    resize();
    state = 'play';
    document.body.classList.add('playing');
    $('hud').classList.add('on');
    bossBar(null);
    if (game.boss) bossBar({ name: game.boss.name, hp: game.boss.hp, max: game.boss.max });
    const L = LEVELS[idx];
    $('introA').textContent = (L.boss ? 'BOSS · ' : 'LEVEL ') + L.id + ' · ' + WORLDS[L.w].name;
    $('introB').textContent = L.name;
    $('intro').classList.add('on');
    setTimeout(() => $('intro').classList.remove('on'), 2600);
    save.current = game.snapshot();
    writeSave(false);
    clearInput();
  });
}

function onComplete(stats) {
  const idx = game.levelIdx, L = LEVELS[idx];
  const prev = save.levels[idx] || { gems: [] };
  save.levels[idx] = {
    done: true, gems: [...new Set([...(prev.gems || []), ...stats.gems])],
    crates: Math.max(prev.crates || 0, stats.crates), total: stats.total, apples: Math.max(prev.apples || 0, stats.apples),
    time: prev.time ? Math.min(prev.time, stats.time) : stats.time,
  };
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length - 1, idx + 1));
  save.current = null;
  writeSave(true);
  document.body.classList.remove('playing');
  if (idx === LEVELS.length - 1) {
    state = 'credits';
    $('credBody').innerHTML = statsHtml();
    show('credits'); sfx.win(); playMusic('title');
    return;
  }
  state = 'results';
  $('resTitle').textContent = L.boss ? 'BOSS DEFEATED!' : 'LEVEL CLEAR!';
  const g = save.levels[idx].gems;
  $('resGems').innerHTML = L.boss ? '' : `<div class="gem ${g.includes('hidden') ? 'got' : ''}" title="Hidden gem"></div><div class="gem g2 ${g.includes('crates') ? 'got' : ''}" title="All crates gem"></div>`;
  const t = stats.time, mm = Math.floor(t / 60), ss = String(Math.floor(t % 60)).padStart(2, '0');
  $('resBody').innerHTML = `<span>Apples</span><span class="v">${stats.apples}</span>` + (stats.total ? `<span>Crates</span><span class="v">${stats.crates} / ${stats.total}${stats.crates >= stats.total ? ' ✔' : ''}</span>` : '') + `<span>Time</span><span class="v">${mm}:${ss}</span>` + (L.boss ? `<span>Unlocked</span><span class="v">${WORLDS[Math.min(3, L.w + 1)].name}</span>` : '');
  $('bNext').style.display = idx + 1 < LEVELS.length ? '' : 'none';
  show('results');
}

function statsHtml() {
  let gems = 0, crates = 0, total = 0;
  for (const v of Object.values(save.levels)) { gems += (v.gems || []).length; crates += v.crates || 0; total += v.total || 0; }
  return `<span>Gems</span><span class="v">${gems} / 24</span><span>Crates</span><span class="v">${crates} / ${total}</span><span>Lives</span><span class="v">${save.player.lives}</span>`;
}

function openPause() {
  if (state !== 'play' || game.finished) return;
  state = 'pause'; game.paused = true;
  const L = LEVELS[game.levelIdx];
  $('pauseInfo').textContent = L.id + ' · ' + L.name;
  $('bRetryCp').style.display = game.lv.boss ? 'none' : '';
  document.body.classList.remove('playing');
  clearInput();
  show('pause');
}
function resume() {
  hideAll(); state = 'play'; game.paused = false; document.body.classList.add('playing'); clearInput();
}

/* ------------------------------------------------------------------ */
/* World map                                                           */
/* ------------------------------------------------------------------ */
function buildMap() {
  const box = $('worlds'); box.innerHTML = '';
  WORLDS.forEach((w, wi) => {
    const lvls = LEVELS.filter((l) => l.w === wi);
    const locked = lvls[0].index > save.unlocked;
    const el = document.createElement('div');
    el.className = 'world' + (locked ? ' locked' : '');
    const t = THEMES[w.theme];
    el.style.background = `linear-gradient(160deg, ${t.top} 0%, ${t.body} 100%)`;
    el.innerHTML = `<h3>${wi + 1}. ${w.name}</h3><div class="lvls"></div>`;
    const grid = el.querySelector('.lvls');
    for (const l of lvls) {
      const b = document.createElement('button');
      const rec = save.levels[l.index];
      b.className = 'lvl' + (l.boss ? ' boss' : '');
      b.disabled = l.index > save.unlocked;
      b.setAttribute('data-nav', '');
      const gems = rec?.gems || [];
      b.innerHTML = `<b>${l.boss ? '☠ ' : ''}${l.id}</b>${l.name}` + (l.boss ? '' : `<span class="gems"><span class="gem ${gems.includes('hidden') ? 'got' : ''}"></span><span class="gem g2 ${gems.includes('crates') ? 'got' : ''}"></span></span>`) + (rec?.done ? '<span class="done">✔</span>' : b.disabled ? '<span class="done" style="color:#888">🔒</span>' : '');
      b.onclick = () => { save.current = null; startLevel(l.index); };
      grid.appendChild(b);
    }
    box.appendChild(el);
  });
  let gems = 0; for (const v of Object.values(save.levels)) gems += (v.gems || []).length;
  $('mapStats').innerHTML = `<span><svg viewBox="0 0 64 64"><use href="#i-gem"/></svg> ${gems}/24</span><span><svg viewBox="0 0 64 64"><use href="#i-head"/></svg> ×${save.player.lives}</span><span><svg viewBox="0 0 64 64"><use href="#i-apple"/></svg> ${save.player.apples}</span>`;
}
function toMap() {
  state = 'map'; $('hud').classList.remove('on'); document.body.classList.remove('playing');
  buildMap(); show('map');
  // focus the furthest unlocked level
  const f = focusables(); const i = f.findIndex((e) => e.classList.contains('lvl') && !e.disabled && !e.querySelector('.done')?.textContent.includes('✔'));
  focusIdx = i >= 0 ? i : 0; refocus();
  playMusic('title');
}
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
  for (const [id, v] of [['sFull', s.fullscreen ? 'on' : 'off'], ['sQual', s.quality], ['sTouch', s.touch]]) $(id).querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.v === v));
}
$('sMusic').oninput = (e) => { save.settings.music = +e.target.value; setVolumes(save.settings.sfx, save.settings.music); };
$('sSfx').oninput = (e) => { save.settings.sfx = +e.target.value; setVolumes(save.settings.sfx, save.settings.music); sfx.apple(); };
$('sFull').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.fullscreen = v === 'on'; if (v === 'on') wantFullscreen(); else exitFullscreen(); syncSettings(); };
$('sQual').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; save.settings.quality = v; quality = qualityProfile(); dynScale = 1; game.quality = quality; resize(); syncSettings(); toast(v === 'low' ? 'Low: applies to next level' : 'Graphics: ' + v); };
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
$('bContinue').onclick = () => { if (save.current && LEVELS[save.current.level]) startLevel(save.current.level, save.current); else toMap(); };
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
$('bRetryCp').onclick = () => { const snap = game.snapshot(); save.player.lives = Math.max(1, save.player.lives - 1); startLevel(game.levelIdx, snap); };
$('bRetry').onclick = () => { save.current = null; startLevel(game.levelIdx); };
$('bPauseSettings').onclick = () => openSub('settings');
$('bQuit').onclick = () => { writeSave(true); fade(() => { save.current = game.snapshot(); writeSave(false); toMap(); }); };
$('bAbOk').onclick = () => { hideAll(); state = 'play'; game.paused = false; document.body.classList.add('playing'); clearInput(); };
$('bNext').onclick = () => startLevel(Math.min(LEVELS.length - 1, game.levelIdx + 1));
$('bReplay').onclick = () => startLevel(game.levelIdx);
$('bResMap').onclick = () => fade(toMap);
$('bGoCont').onclick = () => { save.player.lives = 5; startLevel(game.levelIdx); };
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
  titleHero = buildHero();
  titleHero.root.traverse((o) => { if (o.isMesh && !o.userData.noOutline) o.castShadow = true; });
  titleHero.root.position.set(0, 0, 0.8);
  titleScene.add(titleHero.root);
})();
let titleT = 0;
function updateTitle(dt) {
  titleT += dt;
  const h = titleHero;
  const spin = (titleT % 6) > 5.2;
  h.root.rotation.y = spin ? h.root.rotation.y + dt * 30 : damp(h.root.rotation.y, Math.sin(titleT * 0.5) * 0.4, 4, dt);
  h.vortex.visible = spin;
  h.root.position.y = spin ? Math.sin(((titleT % 6) - 5.2) / 0.8 * Math.PI) * 1.2 : 0;
  h.arms[0].rotation.x = Math.sin(titleT * 3) * 0.1; h.arms[1].rotation.x = -2.6 + Math.sin(titleT * 6) * 0.4;
  h.head.rotation.y = Math.sin(titleT * 0.8) * 0.3;
  for (let i = 0; i < h.tail.length; i++) h.tail[i].rotation.y = Math.sin(titleT * 4 - i * 0.6) * 0.2;
  for (const e of h.eyes) e.scale.y = (titleT % 3.3) < 0.12 ? 0.1 : 1;
  titleScene.traverse((o) => { if (o.name === 'apple') { o.rotation.y += dt * 2; o.position.y = 1.4 + Math.sin(titleT * 3 + o.userData.ph) * 0.15; } });
  const a = Math.sin(titleT * 0.15) * 0.5;
  const portrait = innerWidth < innerHeight;
  const d = portrait ? 22 : 13;
  titleCam.position.set(Math.sin(a) * d, 3 + (portrait ? 3 : 0), Math.cos(a) * d);
  titleCam.lookAt(0, portrait ? 2.6 : 1.8, 0);
}

/* ------------------------------------------------------------------ */
/* Main loop                                                           */
/* ------------------------------------------------------------------ */
addEventListener('gamepadconnected', (e) => { toast('🎮 Gamepad connected'); input.lastDevice = 'gamepad'; document.body.classList.add('pad'); if (state !== 'play') refocus(); void e; });
addEventListener('gamepaddisconnected', () => { toast('Gamepad disconnected'); if (state === 'play') openPause(); });
input.onAnyInput = (e) => {
  if (e && e.gamepad) document.body.classList.add('pad'); else if (e && e.code) document.body.classList.remove('pad');
  if (state === 'title') { initAudio(); playMusic('title'); setTimeout(() => { if (state === 'title') openMenu(); }, 0); }
};
$('title').addEventListener('click', (e) => { if (state === 'title' && !e.target.closest('.btn')) { initAudio(); playMusic('title'); openMenu(); } });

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
  } else if (state === 'title' || state === 'menu') {
    updateTitle(dt);
    if (state === 'menu') menuNav();
  } else {
    menuNav();
  }
  if (state === 'title' || state === 'menu' || state === 'map') renderer.render(titleScene, titleCam);
  else game.render();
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
setTimeout(() => $('loading').classList.add('off'), 150);
window.__wildspin = { game: () => game, save: () => save, startLevel, state: () => state };
