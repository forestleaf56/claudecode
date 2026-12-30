// UI entry: layer stack, input routing, shared widgets. See ARCHITECTURE.md; screens live in the sibling modules.
import '@fontsource/baloo-2/latin-600.css'; import '@fontsource/baloo-2/latin-800.css'; import '@fontsource/fredoka/latin-600.css'; import '@fontsource/caveat/latin-700.css';
import './style.css';
import { buildArt } from './art.js';
import { h, fill, anim, pop, wiggle, env as fxEnv, esc, bar, stagger } from './dom.js';
import { icon, foodIcon, ingIcon, hasIcon } from './icons.js';
import { portraitSvg } from './portrait.js';
import { randomLook } from '../characters/index.js';
import { rng } from '../core/rng.js';
import { createFocus } from './focus.js';
import { db } from './db.js';
import { createHud } from './hud.js';
import { createBook } from './book.js';
import { createBuild } from './build.js';
import { createMinigames } from './mini.js';
import { createScenes } from './scenes.js';
import { createThumbs } from './thumbs.js';

const GLYPH = { interact: ['padA', 'keyE', 'tap'], confirm: ['padA', 'keySpace', 'tap'], back: ['padB', 'keyEsc'], x: ['padX', 'keyX'], x2: ['padY', 'keyX'], rotate: ['padX', 'keyR'], tabL: ['padLB'], tabR: ['padRB'], menu: ['padStart', 'keyTab'], book: ['padX', 'keyTab'], pause: ['padStart'], build: ['padY', 'keyB'], recipes: ['padX', 'keyM'], select: ['padSelect', 'keyO'], move: ['padStick', 'keyWASD', 'joystick'], mix: ['padStick', 'mouse', 'tap'], hit: ['padA', 'keySpace', 'tap'] };

export function createUI(ctx) {
  const { bus, input } = ctx, root = document.getElementById('ui'); buildArt(); root.textContent = '';
  const layers = []; let started = false, booted = false, lowPower = false;
  const world = h('div.world'), hudHost = h('div'), stack = h('div'), top = h('div'); root.append(world, hudHost, stack, top);
  const focus = createFocus({ root: top, input, bus });

  const U = {
    ctx, bus, input, root, world, hudHost, stack, topEl: top, focus, db, h, icon, foodIcon, ingIcon,
    get game() { return ctx.game; }, get s() { return ctx.game?.state; }, get act() { return ctx.game?.act || {}; }, get view() { return ctx.view; }, get engine() { return ctx.engine; }, get set() { return ctx.game?.state?.settings || {}; },
    /** game.query with a fallback while a query is unavailable */
    q(name, ...a) { const f = ctx.game?.query?.[name]; try { return typeof f === 'function' ? f(...a) : undefined; } catch (e) { console.error('[ui query]', name, e); return undefined; } },
    /** run an action; shows the reason when it is refused */
    do(name, ...a) { const f = ctx.game?.act?.[name]; if (!f) { console.warn('[ui] missing act', name); return { ok: false }; } let r; try { r = f(...a) || { ok: true }; } catch (e) { console.error('[ui act]', name, e); r = { ok: false, reason: 'Something slipped. Try again.' }; } if (r.ok === false) { if (r.reason) U.toast(r.reason, 'warn', 'bad'); bus.emit('ui:error', {}); input.vibrate('bad'); if (focus.current) wiggle(focus.current); } return r; },
    glyph(a, cls = '') { const g = GLYPH[a] || []; return (g[0] ? icon(g[0], 'glyph g-pad ' + cls) : '') + (g[1] ? icon(g[1], 'glyph g-key ' + cls) : '') + (g[2] ? icon(g[2], 'glyph g-touch ' + cls) : ''); },
    btn(o) { return h('button.btn', { cls: `s-btn-${o.color || 'red'} ${o.cls || ''}`, onclick: o.on, 'data-first': o.first, 'aria-label': o.aria || o.label, 'aria-disabled': o.off ? 'true' : undefined }, o.icon ? icon(o.icon) : null, o.html || (o.label ? h('span', o.label) : null), o.key ? U.glyph(o.key) : null); },
    portrait(look, face = 'neutral', cls = '') { const el = h('div.portrait', { cls }); U.paintPortrait(el, look, face, false, cls === 'lg' ? 5.9 : cls === 'sm' ? 3.6 : 5); return el; },
    /** device pixels of a width in rem: pictures are drawn at the size they are shown */
    dots: (rem) => rem * parseFloat(getComputedStyle(rootEl).fontSize) * Math.min(3, window.devicePixelRatio || 1),
    paintPortrait(el, look, face, wide, rem = 5) { el.classList.toggle('mys', !!look?.mystery); let v = null; try { v = ctx.view?.portrait?.(look, face, wide, U.dots(rem)); } catch { v = null; } if (v instanceof Node) { if (el.firstChild !== v || el.childNodes.length > 1) el.replaceChildren(v.parentNode ? cloneImg(v) : v); } else if (typeof v === 'string') el.innerHTML = `<img alt="" src="${v}">`; else el.innerHTML = portraitSvg(look || {}, face); },
    stars(n, max = 5, cls = '') { let s = ''; for (let i = 0; i < max; i++) s += icon(n >= i + 0.75 ? 'star' : 'starEmpty'); return h('span.stars', { cls, html: s }); },
    hearts(n, max = 10) { let s = ''; for (let i = 0; i < max; i++) s += icon(i < n ? 'heart' : 'heartEmpty'); return h('span.hearts', { html: s }); },
    price(n, cls = '') { return h('span.row.num', { cls, style: 'gap:.2rem;display:inline-flex' }, icon('coin'), String(Math.round(n).toLocaleString('en-US'))); },
    need(id, n, have) { const g = db.INGREDIENTS[id] || { id, name: id }; return h('div.need', { cls: have !== undefined && have < n ? 'bad' : '' }, h('div.bx.s-slot', ingIcon(g), h('span.q.num', have !== undefined ? `${Math.min(have, 99)}/${n}` : `x${n}`)), h('span', g.name)); },
    rewards(r = {}) { const out = []; const add = (ic, t) => out.push(h('span.chip.s-chip', ic, t)); if (r.money) add(icon('coin'), String(r.money)); if (r.gems) add(icon('gem'), String(r.gems)); if (r.xp) add(icon('xp'), r.xp + ' xp'); if (r.recipe && db.RECIPES[r.recipe]) add(foodIcon(db.RECIPES[r.recipe].serve), db.RECIPES[r.recipe].name); for (const [k, n] of Object.entries(r.items || {})) add(icon(db.ITEMS[k]?.cat || 'box'), (n > 1 ? n + ' ' : '') + (db.ITEMS[k]?.name || k)); for (const [k, n] of Object.entries(r.ingredients || {})) add(ingIcon(db.INGREDIENTS[k] || { id: k }), `${n} ${db.INGREDIENTS[k]?.name || k}`); if (r.staff) add(icon('staff'), db.STAFF[r.staff]?.name || r.staff); if (r.pet) add(icon('paw'), r.pet.name); if (r.title) add(icon('crown'), r.title); return out; },
    /** a face for a guest we only know by name: the same name always gets the same one */
    stranger(name) { let k = 7; for (const c of String(name || 'guest')) k = (k * 31 + c.charCodeAt(0)) >>> 0; return randomLook(rng(k)); },
    look(who) { const s = ctx.game?.state; return who === 'hero' ? s?.hero.look : (db.REGULARS[who] || db.STAFF[who])?.look; },
    name(who) { const s = ctx.game?.state; return who === 'hero' ? s?.hero.name : who === 'odalys' ? db.REGULARS.odalys?.name || 'Odalys' : (db.REGULARS[who] || db.STAFF[who])?.name || (who === 'narrator' ? '' : who); },
    toast, layer, closeAll() { while (layers.length) layers.at(-1).close(true); }, get layers() { return layers; }, fullscreen, saveSetting, setPlaying, confirm, applySettings,
    /** world point -> css pixels */
    project(x, y, z) { const c = ctx.engine?.camera; if (!c) return null; const v = vec; v[0] = x; v[1] = y; v[2] = z; mul(c.matrixWorldInverse.elements, v, 1); if (v[2] > -0.1) return null; mul(c.projectionMatrix.elements, v, 1); return { x: (v[0] / v[3] * 0.5 + 0.5) * innerWidth, y: (0.5 - v[1] / v[3] * 0.5) * innerHeight }; },
    /** css pixel -> point on the floor */
    ground(px, py, y0 = 0) { const c = ctx.engine?.camera; if (!c) return null; const m = c.matrixWorld.elements, p = c.projectionMatrix.elements, nx = (px / innerWidth) * 2 - 1, ny = 1 - (py / innerHeight) * 2, dx = nx / p[0], dy = ny / p[5], wx = m[0] * dx + m[4] * dy - m[8], wy = m[1] * dx + m[5] * dy - m[9], wz = m[2] * dx + m[6] * dy - m[10]; if (wy > -1e-4) return null; const t = (y0 - m[13]) / wy; return { x: m[12] + wx * t, z: m[14] + wz * t }; },
  };
  const vec = [0, 0, 0, 1]; const mul = (m, v, w) => { const [x, y, z] = v; v[0] = m[0] * x + m[4] * y + m[8] * z + m[12] * w; v[1] = m[1] * x + m[5] * y + m[9] * z + m[13] * w; v[2] = m[2] * x + m[6] * y + m[10] * z + m[14] * w; v[3] = m[3] * x + m[7] * y + m[11] * z + m[15] * w; };
  const cloneImg = (v) => { if (v.tagName !== 'CANVAS') return v.cloneNode(true); const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; c.getContext('2d').drawImage(v, 0, 0); return c; };

  // ---------- layers ----------
  function layer({ id, el, cls = '', pause = true, veil = true, hud = false, onBack, onInput, onTab, onClose, host = stack, quiet, animate = true }) {
    const box = h('div.layer', { cls }, veil ? h('div.veil') : null, el); host.append(box);
    const L = { id, el: box, pause, hud, onBack, onInput, onTab, closed: false, close(now) { if (L.closed) return; L.closed = true; const i = layers.indexOf(L); if (i >= 0) layers.splice(i, 1); focus.pop(box); box.style.pointerEvents = 'none'; box.inert = true; onClose?.(); sync(); if (!quiet) bus.emit('ui:close', { id }); if (now || fxEnv.reduced) box.remove(); else { anim(box, [{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }); if (animate) anim(el, [{ transform: 'none' }, { transform: 'translateY(24px) scale(.96)' }], { duration: 150, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => box.remove(), 150); } } };
    layers.push(L); focus.push(box); if (!quiet) bus.emit('ui:open', { id }); if (veil) anim(box.firstChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    if (animate) anim(el, [{ transform: 'translateY(46px) scale(.93) rotate(-.6deg)', opacity: 0 }, { transform: 'translateY(-5px) scale(1.012)', opacity: 1, offset: 0.65 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'ease-out' });
    sync(); return L;
  }
  function sync() { const cap = layers.length > 0; root.classList.toggle('modal', layers.some((l) => !l.hud)); root.classList.toggle('talking', layers.some((l) => l.id === 'dialogue')); input.capture = cap; hud.show(ctx.playing && !layers.some((l) => !l.hud)); hudHost.style.pointerEvents = 'none'; }

  function confirm({ title, text, yes = 'Yes', no = 'Not yet', color = 'red', icon: ic = 'question', on }) {
    const el = h('div.board.s-board', { style: 'width:min(27rem,100%)' }, h('div.ribbon.s-ribbon-' + (color === 'red' ? 'red' : 'teal'), title), h('div.row', { style: 'gap:1rem;margin:.4rem 0 1.1rem' }, h('div', { html: icon(ic), style: 'font-size:2.2rem' }), h('p', { style: 'margin:0;font-size:1.15rem' }, text)), h('div.row', { style: 'justify-content:center;gap:.8rem' }, U.btn({ label: no, color: 'cream', first: true, on: () => L.close() }), U.btn({ label: yes, color, on: () => { L.close(); on(); } })));
    const L = layer({ id: 'confirm', el, onBack: () => L.close() }); return L;
  }

  // ---------- toasts ----------
  const toasts = h('div.toasts', { 'aria-live': 'polite' }); top.append(toasts); const TONE = { good: 'plank', info: 'plankdark', bad: 'btn-red-down', gold: 'plank' };
  function toast(text, ic = 'info', tone = 'info') {
    if (typeof text === 'object') ({ text, icon: ic = 'info', tone = 'info' } = text); if (!text) return;
    if ([...toasts.children].some((t) => t.dataset.t === text)) return; while (toasts.children.length > 2) toasts.firstChild.remove();
    const el = h('div.toast.s-note', { 'data-t': text }, icon(hasIcon(ic) ? ic : ic === 'crate' ? 'box' : tone === 'bad' ? 'warn' : 'sparkle'), h('span', text)); toasts.append(el); pop(el);
    setTimeout(() => { anim(el, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => el.remove(), 220); }, 2400 + text.length * 28);
  }

  // ---------- fullscreen, wake lock, settings ----------
  let wake = null; const rootEl = document.documentElement; const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  async function lockWake() { try { wake = await navigator.wakeLock?.request('screen'); } catch { wake = null; } }
  async function fullscreen(want = !isFs(), quiet) {
    const req = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
    if (!want) { try { await (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); } catch { /* already out */ } return; }
    if (!req || document.fullscreenEnabled === false) { if (!quiet) toast('This browser keeps its bars. Add the café to your home screen for a full view.', 'fullscreen'); return; }
    try { await req.call(rootEl, { navigationUI: 'hide' }); if (matchMedia('(pointer: coarse)').matches) await screen.orientation?.lock?.('landscape').catch(() => {}); } catch { if (!quiet) toast('Full screen was refused by the browser.', 'fullscreen'); }
  }
  const gesture = () => { if (started) return; started = true; ctx.audio?.unlock?.(); const saved = U.set.autoFullscreen; if (saved !== false && !isFs() && !new URLSearchParams(location.search).has('manual')) fullscreen(true, true); lockWake(); };
  for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, gesture, { capture: true });
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { rootEl.classList.toggle('fs', isFs()); bus.emit('fullscreen', { on: isFs() }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ctx.playing && !layers.length) scenes.pause(); } else if (started) lockWake(); });
  bus.on('gamepad:lost', () => { if (ctx.playing && !layers.length) scenes.pause(); });
  addEventListener('blur', () => { if (ctx.playing && !layers.length && booted && !document.hasFocus?.() && document.hidden) scenes.pause(); });

  function applySettings() {
    const t = U.set, s = Math.min(innerWidth / 1280, innerHeight / 720), p = innerWidth < innerHeight; const base = p ? Math.min(20, Math.max(13.6, innerWidth / 27)) : Math.min(30, Math.max(13.2, 16 * s + (s < 0.8 ? 2.4 : 0)));
    rootEl.style.fontSize = base * Math.min(p ? 1.12 : 1.25, Math.max(0.85, +t.textSize || 1)) + 'px'; fxEnv.reduced = !!t.reducedMotion; root.classList.toggle('reduced', !!t.reducedMotion); rootEl.classList.toggle('lefty', !!t.leftHanded); root.classList.toggle('lefty', !!t.leftHanded);
    input.leftHanded = !!t.leftHanded; input.vibrateOn = t.vibrate !== false; ctx.audio?.setVolumes?.({ music: t.music ?? 0.6, sfx: t.sfx ?? 0.8, ambience: t.ambience ?? 0.6 });
  }
  function saveSetting(k, v) { const r = ctx.game?.act?.setSetting?.(k, v); if (!r || r.ok === false) { if (ctx.game?.state) ctx.game.state.settings[k] = v; bus.emit('settings', { k, v }); } applySettings(); if (!ctx.playing && ctx.hasSave) persistSettings(); }
  // settings changed on the title screen belong to the stored save too
  function persistSettings() { const o = ctx.save?.read?.(); if (o?.data) { o.data.settings = { ...U.s.settings }; ctx.save.write(o.data); } }
  addEventListener('resize', applySettings); bus.on('settings', applySettings); bus.on('state:replaced', applySettings);
  bus.on('toast', (t) => toast(t)); bus.on('save', ({ ok }) => hud.saved(ok));
  function setPlaying(v) { ctx.playing = v; bus.emit(v ? 'ui:close' : 'ui:open', { id: 'title', quiet: true }); rootEl.classList.toggle('playing', v); input.clear(); if (v) hud.rebuild(); sync(); }

  root.addEventListener('click', (e) => { const b = e.target.closest?.('button,[role=slider]'); if (!b) return; bus.emit('ui:click', { id: b.dataset.id }); input.vibrate('tick'); if (e.detail) b.blur?.(); }, true);
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  applySettings();
  const hud = (U.hud = createHud(U)); const thumbs = (U.thumbs = createThumbs(U)); const scenes = (U.scenes = createScenes(U)); const book = (U.book = createBook(U)); const build = (U.build = createBuild(U)); const mini = (U.mini = createMinigames(U)); scenes.loading(0, 'Opening the shutters');

  let deaf = 0; // the press that ends a minigame or a chat must not reach the world behind it
  function route(dt) {
    const L = layers.at(-1); focus.show(L?.id !== 'mini' && (input.device === 'gamepad' || (input.device === 'kbm' && !!input.lastKey)));
    if (input.consume('fullscreen')) fullscreen();
    if (L?.id === 'mini' || L?.id === 'dialogue') deaf = 0.6; else if (!L && deaf > 0) { deaf -= dt; input.consume('interact'); input.consume('confirm'); input.taps.length = 0; }
    if (!L) { if (ctx.playing) hud.input(dt); input.taps.length = 0; return; }
    if (L.onInput?.(input, dt)) return;
    for (const d of ['up', 'down', 'left', 'right']) if (input.pressed(d)) focus.move(d);
    if (input.consume('interact') || input.consume('confirm')) focus.press();
    if (input.pressed('back')) { input.consume('back'); L.onBack?.(); } else if (input.pressed('menu') && L.id === 'book') { input.consume('menu'); L.onBack?.(); } else if (input.pressed('menu') && L.id === 'pause') L.onBack?.();
    if (input.pressed('tabL')) L.onTab?.(-1); if (input.pressed('tabR')) L.onTab?.(1);
    if (input.stick2.y) { const sc = focus.current?.closest('.scroll') || L.el.querySelector('.scroll'); if (sc) sc.scrollTop += input.stick2.y * 900 * dt; } input.taps.length = 0;
    if (!L.hud) { input.zoom = input.panX = input.panY = 0; }
  }

  // the pictures for the next level's card are taken long before it opens
  let soonLv = 0; const soon = () => { const l = ctx.playing && U.s?.level; if (l && l !== soonLv) { soonLv = l; thumbs.warm((U.q('unlocksAt', l + 1) || []).filter((u) => u.kind === 'item').slice(0, 8).map((u) => u.id)); } };
  const ui = {
    U, root, get paused() { return !ctx.playing || layers.some((l) => l.pause); }, get modal() { return layers.length > 0; },
    loading: (p, label) => scenes.loading(p, label),
    ready() { booted = true; applySettings(); scenes.loaded(); if (!ctx.noTitle) scenes.title(); },
    update(dt) { if (ctx.engine) input.yaw = ctx.engine.rig.yaw; route(dt); for (const l of layers) l.tick?.(dt); hud.update(dt); build.update?.(dt); mini.update(dt); scenes.update?.(dt); soon(); thumbs.update(); focus.update(dt); },
    open: (tab, arg) => book.open(tab, arg), show: (name, arg) => scenes[name]?.(arg), toast,
  };
  return ui;
}
