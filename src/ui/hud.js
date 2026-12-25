// The playing screen: bearing strip, lantern gauge with its wick, three bells, captions, prompts and touch controls.
import { css } from './style.js';
import { icon } from './icons.js';
import { makeMenus } from './menus.js';
import { settingsStore, SETTINGS_KEY } from '../game/state.js';
import { foes, REP } from '../game/data.js';
const GLYPH = { // each bell wears its own mark
  toll: '<path d="M8 21h16M11 15.5h10M13.5 10.5h5"/>', ember: '<path d="M16 8c4 5 5 8 3.6 11-1.4 2.6-5.800 2.600-7.200 0C11 16 13.500 14 16 8z"/>', stillness: '<circle cx="16" cy="15.5" r="5"/><circle cx="16" cy="15.5" r="1.2" fill="currentColor"/>' };
const COLOR = { toll: '#d9b36c', ember: '#e07b3c', stillness: '#8fc1c6' }, NAMES = ['toll', 'ember', 'stillness'];
const BELL = 'M22 4c1-3 3-3 4 0 7 1 10 6 10 13 0 8 2 12 6 16H6c4-4 6-8 6-16 0-7 3-12 10-13z';
const PRETTY = { Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Space: 'Space', Escape: 'Esc', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', Tab: 'Tab', Enter: 'Enter', Backspace: 'Back', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
const CAPTIONS = { marrow: 'a bell, under water', toll: 'Toll sounds', ember: 'Ember catches', stillness: 'Stillness holds', parry: 'iron rings on the boss' }, VOICE = { husk: 'reeds dragging', hound: 'a gale-hound howls', stag: 'the mire-stag bellows' };
export async function createHud(ctx) {
  const { events, THREE } = ctx, S = ctx.game, Q = ctx.quest, still = !!ctx.view, show = !still || new URLSearchParams(location.search).get('hud') === '1';
  if (!S || !Q || !show) return { update() {} };
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const root = document.createElement('div'); root.id = 'ui'; document.body.append(root); document.fonts?.load('20px Grenze'); document.fonts?.load('italic 20px Alegreya');
  root.innerHTML = `<div class="hud"><div class="hurt"></div><canvas class="strip"></canvas><canvas class="gauge"></canvas><div class="vials"></div><div class="bells">${NAMES.map(n => `<div data-t="${n}" role="button" aria-label="${n}"><svg viewBox="0 0 48 40"><defs><clipPath id="b-${n}"><path d="${BELL}"/></clipPath></defs><path d="${BELL}" fill="#0d1112a8" stroke="#e4dbc6a0" stroke-width="1.3"/><rect class="fill" clip-path="url(#b-${n})" x="0" y="0" width="48" height="34" fill="${COLOR[n]}" opacity=".55"/><g transform="translate(8 4)" fill="none" stroke="#f3ead6" stroke-width="1.5" stroke-linecap="round">${GLYPH[n]}</g><path class="tongue" d="M20 36c1 3 7 3 8 0" fill="none" stroke="#e4dbc6a0" stroke-width="1.5"/></svg><span class="key"></span></div>`).join('')}</div>
    <div class="caption"></div><div class="prompt"><span class="key"></span><span class="t"></span></div><div class="sub"></div><div class="notes"></div><div class="saved">${icon('bell')}</div><div class="boss" hidden><span></span><div><b></b></div></div><div class="foes"></div><div class="reticle" hidden><svg viewBox="0 0 34 34" fill="none" stroke="#f0d9a8" stroke-width="1.6" stroke-linecap="round"><path d="M9 4A16 16 0 0 0 4 9M25 4a16 16 0 0 1 5 5M9 30a16 16 0 0 1-5-5M25 30a16 16 0 0 0 5-5"/></svg></div><div class="big"></div><div class="pads"></div></div><div class="black"></div><div class="rotate"><svg viewBox="0 0 74 74" fill="none" stroke="#dc9c4a" stroke-width="2"><rect x="8" y="24" width="58" height="32" rx="5"/><path d="M26 14c8-6 18-5 24 2M50 8v9h-9"/></svg>Turn your phone on its side.<br>The Reach is wider than it is tall.</div>`;
  const $ = q => root.querySelector(q), hud = $('.hud'), strip = $('.strip'), gauge = $('.gauge'), caption = $('.caption'), prompt = $('.prompt'), notes = $('.notes'), big = $('.big'), sub = $('.sub'), black = $('.black'), bells = [...root.querySelectorAll('.bells>div')], fills = bells.map(b => b.querySelector('.fill')), reticle = $('.reticle'), boss = $('.boss'), hurtEl = $('.hurt');
  // ---- settings
  const settings = { size: 1, shake: 1, captions: false, numbers: false, master: 0.8, music: 0.7, effects: 0.9, look: 1, invert: false, quality: null, keys: {}, ...(settingsStore.get(SETTINGS_KEY) ?? {}) };
  const KEYS = ctx.input?.bindings?.keyboard, stock = KEYS && JSON.parse(JSON.stringify(KEYS));
  function bind(a, code) { // a key can only do one playing action; the displaced one takes the old key
    const game = new Set(ctx.input.actions?.game ?? []), old = Object.keys(KEYS).find(c => KEYS[c].includes(a)), displaced = (KEYS[code] ?? []).filter(k => k !== a && (game.has(k) || ['inventory', 'map', 'journal'].includes(k)));
    for (const c in KEYS) KEYS[c] = KEYS[c].filter(k => k !== a && !displaced.includes(k)); (KEYS[code] ??= []).push(a); if (old && old !== code) for (const d of displaced) KEYS[old].push(d); return displaced;
  }
  const label = a => { const i = ctx.input; if (!i) return ''; if (i.device !== 'keyboard' || !KEYS) return i.label(a, i.device === 'touch' ? 'touch' : i.device); const c = Object.keys(KEYS).find(k => KEYS[k].includes(a)); return c ? PRETTY[c] ?? c.replace(/^(Key|Digit)/, '') : ''; };
  function apply() { root.style.setProperty('--s', [0.86, 1, 1.18][settings.size]); S.shakeScale = settings.shake; if (ctx.input) { const s = ctx.input.sensitivity; if (s) s.mouse = s.pad = s.touch = settings.look; ctx.input.invertY = settings.invert; } events.emit('volume', settings); }
  if (KEYS) for (const [a, c] of Object.entries(settings.keys)) bind(a, c);
  const saveSettings = () => { settingsStore.set(SETTINGS_KEY, settings); apply(); };
  let grab = null, fading = false;
  addEventListener('keydown', e => { if (!grab) return; e.preventDefault(); e.stopImmediatePropagation(); const [a, fn] = grab; if (e.code !== 'Escape') { const d = bind(a, e.code); settings.keys[a] = e.code; for (const k of d) settings.keys[k] = Object.keys(KEYS).find(c => KEYS[c].includes(k)); saveSettings(); } setTimeout(() => { grab = null; labels(); fn(); }, 60); }, true);
  // ---- fades
  const wait = s => new Promise(r => { waits.push([s, r]); }), waits = [];
  async function fade(fn, text = '') { if (fading) { fn(); return; } fading = true; S.lock('fade', true); black.textContent = text; black.classList.add('on'); await wait(text ? 1.5 : 0.65); try { await fn(); } finally { await wait(0.35); black.classList.remove('on'); fading = false; S.lock('fade', false); } }
  const menus = makeMenus(ctx, root, { fade, label, settings, saveSettings, fading: () => fading, capturing: () => !!grab, capture: (a, fn) => { grab = [a, fn]; }, unbind() { for (const c in KEYS) delete KEYS[c]; Object.assign(KEYS, JSON.parse(JSON.stringify(stock))); settings.keys = {}; saveSettings(); labels(); } });
  ctx.ui = { fade, epilogue: menus.epilogue, menus, settings, label, root };
  // ---- small messages
  const note = (html, max = 5) => { const d = document.createElement('div'); d.innerHTML = html; notes.append(d); while (notes.children.length > max) notes.firstChild.remove(); d.addEventListener('animationend', () => d.remove()); };
  const shout = (t, s = '') => { big.innerHTML = `${t}${s ? `<small>${s}</small>` : ''}`; big.classList.remove('on'); void big.offsetWidth; big.classList.add('on'); };
  let capT = 0; const tell = (secs = 7) => { const t = Q.tracked(); if (!t) { capT = 0; return; } caption.innerHTML = `<small>${t.title}</small>${t.line}`; capT = secs; };
  events.on('notice', ({ text }) => note(text)); events.on('xp', n => note(`<span style="color:var(--dim)">${n} experience</span>`));
  events.on('levelup', n => shout(`Level ${n}`, 'A skill point is waiting.')); events.on('discover', w => shout(w.name, w.sub ?? 'Bell-post found'));
  events.on('standing', e => { const r = REP[e.id].name; if (e.crossed) shout(r, `Their word for you now: ${e.name.toLowerCase()}.`); else if (Math.abs(e.by) > 1) note(`<span style="color:var(--dim)">${r}: ${e.by > 0 ? 'better' : 'worse'} thought of</span>`); }); events.on('trust', e => note(`<span style="color:var(--dim)">${e.name} will remember that</span>`));
  events.on('newtone', n => shout({ toll: 'Toll', ember: 'Ember', stillness: 'Stillness' }[n], { ember: 'Candle has lent you her note.', stillness: 'Thrush has lent you her note.' }[n] ?? ''));
  events.on('quest', q => { if (q.kind === 'done' && q.id !== 'hunt') shout('Finished', Q.list().find(k => k.id === q.id)?.title); tell(q.kind === 'new' ? 10 : 8); }); events.on('loaded', () => tell(9));
  events.on('winded', () => { wind = 0.5; }); let wind = 0;
  events.on('autosaved', ok => { const s = $('.saved'); if (!ok) { note('The autosave could not be stored.'); return; } s.classList.add('on'); savedT = 1.6; }); let savedT = 0;
  events.on('toneready', n => { const b = bells[NAMES.indexOf(n)]; b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); });
  let subT = 0; const hear = t => { if (!settings.captions) return; sub.textContent = `[${t}]`; sub.classList.add('on'); subT = 2.6; }; events.on('sfx', e => { if (CAPTIONS[e.name]) hear(CAPTIONS[e.name]); }); events.on('creature:voice', e => { if (e.type === 'alert' && VOICE[e.kind]) hear(VOICE[e.kind]); });
  let hurtK = 0; events.on('hurt', n => { hurtK = Math.min(1, hurtK + n / 22); });
  // ---- enemies: a thin line above whoever was struck last, and a top line for the stag
  const bars = new Map(), pool = $('.foes'), v = new THREE.Vector3(); events.on('damage', d => { if (d.creature.kind !== 'stag' && !d.creature.foe?.name) { let b = bars.get(d.creature); if (!b) { const e = document.createElement('div'); e.className = 'foe'; e.innerHTML = '<em></em><b></b>'; pool.append(e); b = { e, hp: e.lastChild, lag: e.firstChild, t: 0, seen: null }; bars.set(d.creature, b); } b.t = 4; } if (settings.numbers) { const e = document.createElement('div'); e.className = 'dmg'; e.textContent = d.amount; if (d.heavy) e.style.color = 'var(--amber)'; if (project(d.position, 1.9, e)) { pool.append(e); e.addEventListener('animationend', () => e.remove()); } } });
  const HIGH = { husk: 2.1, hound: 1.35, stag: 3.6 }, project = (p, h, e) => { v.set(p.x, p.y + h, p.z).project(ctx.camera); if (v.z > 1 || Math.abs(v.x) > 1.1) return false; e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`; return true; };
  // ---- touch
  const pads = $('.pads'), PADS = [['attack', 'axe', 'a', 22, 26], ['heavy', 'heavy', '', 108, 18], ['dodge', 'dodge', '', 104, 86], ['block', 'shield', '', 30, 112], ['heal', 'vial', '', 172, 20], ['lockon', 'lock', '', 96, 148], ['pause', 'pause', 'top', 12, 10], ['map', 'map', 'top', 74, 10]];
  pads.innerHTML = '<div class="stick idle" hidden><b></b></div>' + PADS.map(([a, i, c, r, b]) => `<div class="pb ${c}" data-v="${a}" role="button" aria-label="${a}" style="right:calc(${r}px + var(--r));${c === 'top' ? 'top' : 'bottom'}:calc(${b}px + ${c === 'top' ? 'var(--t)' : 'var(--b)'})">${icon(i)}${a === 'heal' ? '<i></i>' : ''}</div>`).join('');
  const hold = (e, a) => { e.addEventListener('pointerdown', ev => { if (ctx.input?.device !== 'touch' && ev.pointerType !== 'touch') return; ev.preventDefault(); try { e.setPointerCapture(ev.pointerId); } catch { /* synthetic */ } e.classList.add('down'); ctx.input?.setVirtual(a, true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(k, () => { if (!e.classList.contains('down')) return; e.classList.remove('down'); ctx.input?.setVirtual(a, false); }); };
  pads.querySelectorAll('[data-v]').forEach(e => hold(e, e.dataset.v)); bells.forEach((b, i) => hold(b, 'tone' + (i + 1))); hold(prompt, 'interact'); const stick = $('.stick'), knob = stick.firstChild, healN = pads.querySelector('[data-v=heal] i');
  // ---- drawing
  const dpr = Math.min(2, devicePixelRatio || 1), fit = c => { const r = [c.clientWidth || c.offsetWidth, c.clientHeight || c.offsetHeight]; if (c.width !== Math.round(r[0] * dpr) || c.height !== Math.round(r[1] * dpr)) { c.width = Math.round(r[0] * dpr); c.height = Math.round(r[1] * dpr); } const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r[0], r[1]); x.W = r[0]; return x; };
  const DIR = [[0, 'N', 1], [45, 'NE'], [90, 'E', 1], [135, 'SE'], [180, 'S', 1], [225, 'SW'], [270, 'W', 1], [315, 'NW']], SPAN = 62;
  function drawStrip() {
    const x = fit(strip), w = x.W, mid = w / 2; ctx.camera.getWorldDirection(v); const face = Math.atan2(v.x, -v.z) * 57.29578, off = b => ((b - face + 540) % 360) - 180, X = d => mid + d / SPAN * mid * 0.96, A = d => Math.max(0, 1 - (Math.abs(d) / SPAN) ** 3), p = ctx.player.position;
    x.lineCap = 'round'; const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#e4dbc600'); g.addColorStop(0.25, '#e4dbc6aa'); g.addColorStop(0.75, '#e4dbc6aa'); g.addColorStop(1, '#e4dbc600'); x.shadowColor = '#000c'; x.shadowBlur = 4; x.strokeStyle = g; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 24); x.lineTo(w, 24); x.stroke();
    for (let b = 0; b < 360; b += 15) { const d = off(b); if (Math.abs(d) > SPAN) continue; x.globalAlpha = A(d) * 0.7; x.strokeStyle = '#e4dbc6'; x.beginPath(); x.moveTo(X(d), 24); x.lineTo(X(d), b % 45 ? 21 : 18); x.stroke(); }
    x.textAlign = 'center'; x.fillStyle = '#efe6d2'; for (const [b, t, main] of DIR) { const d = off(b); if (Math.abs(d) > SPAN) continue; x.globalAlpha = A(d) * (main ? 1 : 0.6); x.font = main ? '600 18px Grenze' : '14px Grenze'; x.fillText(t, X(d), 14); }
    const mark = (q, draw, clamp) => { let d = off(Math.atan2(q.x - p.x, p.z - q.z) * 57.29578); if (clamp) d = Math.max(-SPAN * 0.94, Math.min(SPAN * 0.94, d)); if (Math.abs(d) > SPAN) return; x.globalAlpha = clamp ? 1 : A(d); draw(X(d)); };
    for (const w2 of Q.foundPosts()) { const q = { x: w2.at[0], z: w2.at[1] }; if (Math.hypot(q.x - p.x, q.z - p.z) < 420) mark(q, k => { x.fillStyle = '#b9b09b'; x.beginPath(); x.moveTo(k - 5, 35); x.quadraticCurveTo(k - 3, 32, k - 3, 29); x.quadraticCurveTo(k, 25, k + 3, 29); x.quadraticCurveTo(k + 3, 32, k + 5, 35); x.fill(); }); }
    const t = Q.tracked(); if (t?.target) mark(t.target, k => { x.fillStyle = '#e6a24c'; x.beginPath(); x.moveTo(k, 26); x.bezierCurveTo(k + 9, 37, k + 5, 42, k, 42); x.bezierCurveTo(k - 5, 42, k - 9, 37, k, 26); x.fill(); const m = Math.round(Math.hypot(t.target.x - p.x, t.target.z - p.z)); x.fillStyle = '#d9cfb8'; x.font = '13px "Alegreya Sans"'; x.fillText(m > 12 ? `${m} m` : 'here', k, 55); }, true); x.globalAlpha = 1; x.shadowBlur = 0;
  }
  let hpS = 1, stS = 1, lagS = 1;
  function drawGauge(dt, t) { // the flame is health; the lit length of the wick, trailing out of the lantern, is stamina
    const x = fit(gauge), p = ctx.player, hp = Math.max(0, p.health / S.stats.maxHealth), st = Math.max(0, p.stamina / S.stats.maxStamina); hpS += (hp - hpS) * Math.min(1, dt * 9); stS += (st - stS) * Math.min(1, dt * 14); lagS = Math.max(hpS, lagS - dt * 0.35);
    const cx = 42, by = 134, H = 100, low = hpS < 0.3, fl = Math.sin(t * 11) * 0.5 + Math.sin(t * 17.3) * 0.3 + Math.sin(t * 5.1) * 0.4;
    x.lineCap = x.lineJoin = 'round'; x.fillStyle = '#0b0f1099'; x.beginPath(); x.moveTo(cx - 22, by); x.quadraticCurveTo(cx - 31, 76, cx - 17, 22); x.lineTo(cx + 17, 22); x.quadraticCurveTo(cx + 31, 76, cx + 22, by); x.closePath(); x.fill();
    const glow = x.createRadialGradient(cx, by - 26 - 40 * hpS, 2, cx, by - 26 - 40 * hpS, 62); glow.addColorStop(0, low ? `rgba(214,74,38,${0.34 + fl * 0.06})` : `rgba(236,160,72,${0.36 + fl * 0.04})`); glow.addColorStop(1, 'rgba(200,110,40,0)'); x.fillStyle = glow; x.fillRect(0, 0, 110, 168);
    const flame = (h, w, c, sway) => { if (h < 2) return; const b = by - 7; x.fillStyle = c; x.beginPath(); x.moveTo(cx, b - h); x.bezierCurveTo(cx + sway + w * 0.35, b - h * 0.66, cx + w * 1.12, b - h * 0.42, cx + w * 0.86, b - Math.min(15, h * 0.18)); x.bezierCurveTo(cx + w * 0.6, b + 2, cx - w * 0.6, b + 2, cx - w * 0.86, b - Math.min(15, h * 0.18)); x.bezierCurveTo(cx - w * 1.12, b - h * 0.42, cx + sway - w * 0.35, b - h * 0.66, cx, b - h); x.fill(); };
    const hh = 6 + hpS * (H - 6) + fl * 1.6; if (lagS > hpS + 0.01) flame(6 + lagS * (H - 6), 17, '#8f2f1c66', fl * 2);
    const g = x.createLinearGradient(0, by - hh, 0, by); g.addColorStop(0, low ? '#b8391c' : '#d9772e'); g.addColorStop(0.55, low ? '#dd6a35' : '#efb055'); g.addColorStop(1, '#7a4a38'); flame(hh, 10 + 8 * Math.sqrt(hpS), g, fl * 2.4); flame(hh * 0.56, 5 + 4 * Math.sqrt(hpS), low ? '#f2a36bcc' : '#fbe6b0dd', fl * 1.4);
    x.strokeStyle = '#d8cdb5'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - 22, by); x.quadraticCurveTo(cx - 31, 76, cx - 17, 22); x.moveTo(cx + 22, by); x.quadraticCurveTo(cx + 31, 76, cx + 17, 22); x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 20, 22); x.lineTo(cx + 20, 22); x.lineTo(cx + 9, 11); x.lineTo(cx - 9, 11); x.closePath(); x.moveTo(cx + 5, 7); x.arc(cx, 7, 5, 0, 6.3); x.moveTo(cx - 25, by); x.lineTo(cx + 25, by); x.moveTo(cx - 21, by + 5); x.lineTo(cx + 21, by + 5); x.stroke();
    // wick: leaves the burner, loops once and runs out to the right
    const path = () => { x.beginPath(); x.moveTo(cx, by - 5); x.bezierCurveTo(cx, by + 16, cx + 22, by + 26, cx + 46, by + 20); x.bezierCurveTo(cx + 66, by + 14, cx + 66, by - 2, cx + 54, by + 1); x.bezierCurveTo(cx + 42, by + 5, cx + 60, by + 24, cx + 84, by + 20); x.bezierCurveTo(cx + 120, by + 13, cx + 150, by + 24, cx + 190, by + 16); }, L = 268;
    path(); x.strokeStyle = '#0b0f10b0'; x.lineWidth = 7; x.stroke(); path(); x.strokeStyle = wind > 0 && Math.sin(t * 40) > 0 ? '#c0573c' : '#6d6656'; x.lineWidth = 2.6; x.stroke(); x.setLineDash([L * stS, 999]); path(); x.strokeStyle = '#a9cbb8'; x.lineWidth = 3.4; x.shadowColor = '#8db3a4'; x.shadowBlur = 7; x.stroke(); x.setLineDash([]); x.shadowBlur = 0;
  }
  function labels() { for (let i = 0; i < 3; i++) bells[i].querySelector('.key').textContent = label('tone' + (i + 1)) || (NAMES[i] === ctx.combat?.tone ? label('cast') : ''); prompt.querySelector('.key').textContent = label('interact'); root.classList.toggle('touch', ctx.input?.device === 'touch'); root.toggleAttribute('data-pad', ctx.input?.device === 'gamepad'); }
  events.on('inputdevice', labels); apply(); labels(); ctx.quest.g.S.shakeScale = settings.shake;
  let sipWas = 0, bossName = '', vialKey = '', toneSel = '', promptText = '', idle = 0;
  if (still) { S.data.quests.main = { stage: 'belfry' }; tell(999); } else menus.title();
  return {
    menus,
    update(dt, t) {
      for (let i = waits.length - 1; i >= 0; i--) if ((waits[i][0] -= dt) <= 0) waits.splice(i, 1)[0][1]();
      const i = ctx.input, off = !still && (!Q.playing || ctx.inputLocked); if (i && !still) menus.update(i); hud.classList.toggle('off', off);
      if (savedT > 0 && (savedT -= dt) <= 0) $('.saved').classList.remove('on'); if (subT > 0 && (subT -= dt) <= 0) sub.classList.remove('on');
      if (off) { caption.classList.remove('on'); return; }
      drawStrip(); drawGauge(dt, t); if (wind > 0) wind -= dt; hurtK = Math.max(0, hurtK - dt * 1.4); const lowHp = Math.max(0, 0.3 - ctx.player.health / S.stats.maxHealth) * 2.2; hurtEl.style.opacity = Math.min(1, hurtK + lowHp * (0.75 + Math.sin(t * 4) * 0.25)).toFixed(3);
      const sel = ctx.combat?.tone ?? 'toll'; if (sel !== toneSel) { toneSel = sel; labels(); }
      for (let k = 0; k < 3; k++) { const s = ctx.combat ? ctx.combat.toneState(NAMES[k]) : 1; bells[k].className = `${s < 0 ? 'none' : ''} ${NAMES[k] === sel ? 'sel' : ''} ${bells[k].classList.contains('ping') ? 'ping' : ''}`; fills[k].setAttribute('y', (34 - 31 * Math.max(0, s)).toFixed(1)); fills[k].setAttribute('opacity', s >= 1 ? 0.62 : 0.3); }
      const sipK = Math.max(0, ctx.combat?.drinking ?? 0); if (sipK !== sipWas) { sipWas = sipK; for (const e of [$('.vials'), pads.querySelector('[data-v=heal]')]) e.style.setProperty('--sip', sipK.toFixed(2)); }
      const vk = `${S.count('redthread')}|${Object.keys(S.buffs).join()}|${i?.device}`; if (vk !== vialKey) { vialKey = vk; healN.textContent = S.count('redthread'); $('.vials').innerHTML = `<i>${icon('redthread')}${S.count('redthread')}</i><span class="key">${label('heal')}</span>${S.buffs.wind ? icon('longwind') : ''}${S.buffs.edge ? icon('coldedge') : ''}`; }
      const pt = still ? '' : Q.prompt; if (pt !== promptText) { promptText = pt; if (pt) { prompt.lastChild.textContent = pt; prompt.querySelector('.key').textContent = label('interact'); } prompt.classList.toggle('on', !!pt); }
      idle = ctx.player.state === 'idle' ? idle + dt : 0; if (idle > 25) { idle = -60; tell(6); } if (capT > 0) capT -= dt; caption.classList.toggle('on', capT > 0 && !ctx.combat?.engaged);
      for (const [c, b] of bars) { b.t -= dt; const ok = b.t > 0 && c.health > 0 && project(c.position, HIGH[c.kind] ?? 2, b.e); b.e.hidden = !ok; if (b.seen !== c.health) { b.seen = c.health; const k = Math.max(0, c.health / (c.maxHealth ?? 60)); b.hp.style.transform = b.lag.style.transform = `scaleX(${k})`; } if (b.t <= 0) { b.e.remove(); bars.delete(c); } }
      const l = ctx.player.lockTarget; reticle.hidden = !(l && project(l.position, (HIGH[l.kind] ?? 2) * 0.58, reticle)); let stag = null; for (const c of ctx.creatures ?? []) if ((c.kind === 'stag' || c.foe?.name) && c.health > 0 && c.state !== 'idle' && c.position.distanceTo(ctx.player.position) < 60) stag = c; boss.hidden = !stag; if (stag) { const nm = stag.foe?.name ?? foes[stag.kind]?.name ?? ''; if (nm !== bossName) boss.firstChild.textContent = bossName = nm; boss.querySelector('b').style.transform = `scaleX(${stag.health / (stag.maxHealth ?? stag.health)})`; }
      if (i?.device === 'touch') { const s = i.stick; stick.hidden = false; stick.classList.toggle('idle', !s.active); if (s.active) { stick.style.left = `${s.x}px`; stick.style.top = `${s.y}px`; knob.style.transform = `translate(${s.dx * 40}px,${s.dy * 40}px)`; } else { stick.style.left = 'calc(168px + var(--l))'; stick.style.top = 'calc(100% - 112px)'; knob.style.transform = ''; } }
    },
  };
}
