// In-play overlay: medallion, purse, clock, tickets, goals, prompt, touch controls and everything anchored to the world.
import { h, fill, fmt, anim, pop, bump, roller, bar, setBar } from './dom.js';
import { icon, foodIcon, hasIcon, INK, cel, circ, ln, flat, shade, light, starD } from './icons.js';
import { SEASONS } from './db.js';
import { guideStep, dayStep, lacks, reminder, GUIDED } from '../game/objective.js';
const clock = (m) => { const q = Math.floor(m / 10) * 10, H = Math.floor(q / 60) % 24, M = q % 60; return `${((H + 11) % 12) + 1}:${String(M).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
const SKY = [[0, '#2f3a72'], [330, '#6a5b95'], [420, '#f2b58a'], [540, '#8fcbe4'], [900, '#7fc0e2'], [1020, '#f0b872'], [1140, '#c66f7a'], [1260, '#41407c'], [1440, '#2f3a72']];
const BUB = { order: 'exclaim', chat: 'chat', heart: 'heart', angry: 'angry', eat: 'eat', pay: 'coin', zzz: 'zzz', talk: 'journal', happy: 'smile' };
const VERB = { serve: 'tray', order: 'quest', register: 'register', collect: 'tray', dish: 'sparkle', station: 'cook', display: 'display', plot: 'garden', regular: 'chat', customer: 'chat', pet: 'paw', staff: 'staff', zone: 'unlock', sign: 'open', dirt: 'broom', pantry: 'pantry' };

/** brass medallion with the level and a ring of xp */
export function medal(level, frac) {
  const el = h('div.medal', { html: `<svg viewBox="0 0 100 100"><g stroke-linecap="round" stroke-linejoin="round">${cel('M50 3C54 3 56 9 60 10S69 6 73 8S75 17 78 20S88 21 90 25S87 34 89 38S98 45 97 50S89 57 88 61S91 71 88 75S78 78 75 81S73 91 69 92S59 89 55 91S50 98 46 97S39 89 35 88S25 92 21 89S20 79 17 76S7 72 6 68S11 58 10 54S2 47 3 43S12 37 13 33S9 23 12 19S22 17 25 14S28 5 32 4S41 9 45 8S48 3 50 3z', '#e2a838', { w: 3.4, o: [-4, -4] })}${flat(circ(50, 50, 34), '#5a3a35', 3.4)}<circle class="xpr" cx="50" cy="50" r="29.5" fill="none" stroke="#7cc2b0" stroke-width="6.5" stroke-dasharray="185.4" transform="rotate(-90 50 50)" style="transition:stroke-dashoffset .6s"/>${cel(circ(50, 50, 24), '#fff1cb', { w: 3, o: [-3, -3], sh: '#e6c78c' })}</g></svg><b class="num">${level}</b>` });
  el.set = (lv, f) => { el.querySelector('.xpr').style.strokeDashoffset = 185.4 * (1 - Math.max(0.015, Math.min(1, f))); el.lastChild.textContent = lv; }; el.set(level, frac); return el;
}
const bubbleSvg = `<g stroke-linejoin="round"><path d="M35 4C54 4 66 14 66 32C66 48 55 58 43 60C40 62 38 72 35 78C32 72 30 62 27 60C15 58 4 48 4 32C4 14 16 4 35 4z" fill="#2a1030" opacity=".25" transform="translate(1.5 2.5)"/><path d="M35 4C54 4 66 14 66 32C66 48 55 58 43 60C40 62 38 72 35 78C32 72 30 62 27 60C15 58 4 48 4 32C4 14 16 4 35 4z" fill="#fffaea" stroke="${INK}" stroke-width="3.4"/><path d="M62 24C65 42 54 55 42 57.500C38 60 36 66 35 70C44 60 58 58 62 40z" fill="#e3c998"/></g>`;

/**
 * Where the arrow stands for a target at p: beside it when it can be seen (above if possible, else below, right, left), or as far along the way to it as the
 * screen allows when it is outside or under a panel. The angle always runs from the arrow to the target. Arrow art points down, so 0 = down.
 */
/** is a spot on the screen with k pixels of air around it, clear of every panel? */
export const inClear = (p, { w, h, rects = [], k = 4 }) => p.x > k + 4 && p.y > k + 4 && p.x < w - k - 4 && p.y < h - k - 4 && !rects.some((q) => p.x > q.left - k && p.x < q.right + k && p.y > q.top - k && p.y < q.bottom + k);
/** where a w by h label centred on p may stand: wholly on the screen, and beside a panel rather than under it */
export function keepIn(p, size, { w, h, rects = [], m = 8, top = m }) {
  const a = size.w / 2, b = size.h / 2, X = (v) => Math.max(a + m, Math.min(w - a - m, v)), Y = (v) => Math.max(b + top, Math.min(h - b - m, v)); let x = X(p.x), y = Y(p.y);
  for (const r of rects) if (x + a > r.left && x - a < r.right && y + b > r.top && y - b < r.bottom) y = Y((r.top + r.bottom) / 2 > h / 2 ? r.top - b - 4 : r.bottom + b + 4);
  return { x, y };
}
export function aimMarker(p, { w, h, rects = [], last = 0, r = 24, gap = 58, order = [0, 1, 2, 3] }) {
  const free = (x, y, k = r) => inClear({ x, y }, { w, h, rects, k }), ang = (x, y) => (Math.atan2(p.y - y, p.x - x) * 180) / Math.PI - 90, S = [[0, -1], [0, 1], [1, 0], [-1, 0]];
  if (free(p.x, p.y, 4)) for (const i of order.includes(last) && last ? [last, ...order] : order) { const x = p.x + S[i][0] * gap, y = p.y + S[i][1] * gap; if (free(x, y)) return { x, y, a: ang(x, y), side: i, seen: true }; }
  let x = w / 2, y = h * 0.52; const ox = x, oy = y; for (let i = 1; i <= 60; i++) { const nx = ox + ((p.x - ox) * i) / 60, ny = oy + ((p.y - oy) * i) / 60; if (!free(nx, ny) || Math.hypot(p.x - nx, p.y - ny) < gap * 0.7) break; x = nx; y = ny; }
  return { x, y, a: ang(x, y), side: 0, seen: false };
}
export function createHud(U) {
  const { bus, input, root, world } = U; let S = null, vis = false, t = 0, slow = 0, wasNear = '', camT = 0;
  const md = medal(1, 0), money = roller('num', 0), gems = h('span.num', '0'), stars = h('span.row', { style: 'gap:.2rem' });
  const purse = h('div.purse.s-plank', h('div.money', icon('coin'), money), h('div.sub', stars, h('span.row', { style: 'gap:.15rem' }, icon('gem'), gems)));
  const dial = h('div.clock', { html: `<svg class="dial" viewBox="0 0 172 98"><defs><clipPath id="ck"><path d="M12 88C10 42 40 12 86 12S162 42 160 88z"/></clipPath></defs><path d="M6 94C2 38 36 5 86 5S170 38 166 94z" fill="${INK}"/><path d="M9 91C6 40 38 8 86 8S166 40 163 91z" fill="#c98d52"/><path d="M160 60C163 70 163 80 163 91H9V84H156z" fill="#8a5530"/><path d="M12 88C10 42 40 12 86 12S162 42 160 88z" fill="${INK}"/><g clip-path="url(#ck)"><rect class="sky" x="14" y="14" width="144" height="80"/><g class="hill"><path d="M8 92C30 66 62 70 86 78S140 62 170 80V98H8z" fill="#7ea243"/><path d="M8 96C40 78 80 86 110 86S150 78 170 88V98H8z" fill="#5d8238"/></g><g class="orb"></g></g></svg>` }), time = h('div.t.num.ink-t'), date = h('div.d.s-chip'); dial.append(time, date);
  const orb = dial.querySelector('.orb'), sky = dial.querySelector('.sky'); orb.innerHTML = `<g class="sn" stroke-linejoin="round">${cel(circ(0, 0, 9), '#f8c33e', { w: 2.6 })}</g><g class="mn" stroke-linejoin="round">${cel('M3 -9C-8 -8 -10 7 5 9C-4 13 -12 6 -11 -1C-10 -8 -4 -11 3 -9z', '#fdf0c0', { w: 2.4 })}</g>`;
  const speeds = ['pause', 'play', 'fast', 'faster'].map((ic, i) => h('button', { 'aria-label': ['Pause time', 'Normal speed', 'Fast', 'Faster'][i], onclick: () => U.do('setSpeed', i) }, icon(ic))), speed = h('div.speed.s-plankdark', speeds), one = h('button.speed1.s-btn-cream', { 'aria-label': 'Change speed', onclick: () => { const v = U.s.time.speed ?? 1; U.do('setSpeed', v >= 3 ? 1 : v + 1); bump(one.firstChild); } });
  const sign = h('button.sign.btn', { onclick: () => doSign() }), signWrap = h('div', sign);
  const goal = h('button.goal.s-note', { onclick: () => { if (!go()) U.book.open('quests'); } });
  const rail = h('div.rail'), tray = h('div.tray'), prompt = h('div.prompt.s-plankdark.off'), joy = h('div.joy', { html: `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="#3b2119" opacity=".35"/><circle cx="60" cy="60" r="52" fill="none" stroke="#fff1cb" stroke-width="3" stroke-dasharray="7 7" opacity=".85"/><path d="M60 14l7 9H53zM60 106l7-9H53zM14 60l9-7v14zM106 60l-9-7v14z" fill="#fff1cb" stroke="${INK}" stroke-width="2"/><g class="kn" stroke-linejoin="round">${cel(circ(60, 60, 25), '#c98d52', { w: 3.4, o: [-4, -4] })}${cel(circ(60, 60, 15), '#e2b070', { w: 2.4, o: [2, 2] })}</g></svg>` });
  const action = h('button.act.idle', { 'aria-label': 'Interact', html: `<svg class="pl" viewBox="0 0 100 100"><g stroke-linejoin="round"><circle cx="51" cy="55" r="44" fill="#2a1030" opacity=".3"/>${cel('M50 4C78 4 95 22 95 49S77 94 50 94S5 76 5 49S22 4 50 4z', '#c64f3b', { w: 4, o: [-4, -6] })}<path d="M50 13C73 13 86 27 86 48S72 84 50 84S14 70 14 48S27 13 50 13z" fill="none" stroke="#ffe3b8" stroke-width="2.4" stroke-dasharray="6 5" opacity=".8"/></g></svg><span class="in"></span>` });
  const press = (v) => { input.hold('interact', v); action.classList.toggle('down', v); if (v) input.vibrate('tap'); }; action.addEventListener('pointerdown', (e) => { e.preventDefault(); press(true); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) action.addEventListener(e, () => press(false));
  const dBtn = (ic, color, key, label, on) => { const b = h(`button.d-b.s-btn-${color}`, { 'aria-label': label, title: label, onclick: on }, icon(ic), U.glyph(key)); return b; };
  const bBook = dBtn('book', 'teal', 'book', 'Café book', () => U.book.open()), bBuild = dBtn('build', 'gold', 'build', 'Decorate', () => U.build.enter()), bPause = dBtn('settings', 'cream', 'pause', 'Pause', () => U.scenes.pause());
  const dock = h('div.dock', bPause, bBuild, bBook);
  const h1 = md, trEl = dial; const el = h('div.hud.off', h('div.h-tl', md, purse), h('div.h-tr', dial, h('div.h-r2', signWrap, speed, one)), goal, rail, tray, prompt, dock, action, joy); U.hudHost.append(el);
  const saver = h('div.saver', icon('feather'), h('span.hand', 'saved')); dial.append(saver);
  const bubs = new Map(), jobs = new Map(), tickets = new Map();

  const doSign = () => { const p = U.s.time.phase; if (p === 'prep') U.book.opening(); else if (p === 'open') U.confirm({ title: 'Close early?', text: 'Guests already seated will finish up, and nobody new will come in.', yes: 'Close up', icon: 'closed', on: () => U.do('closeCafe') }); else if (p === 'evening') U.do('nextDay'); };
  let signK = '';
  function paintSign() {
    const p = S.time.phase, k = p; if (k === signK) return; signK = k; const [txt, ic, col] = { prep: ['Open up', 'open', 'green'], open: ['Open', 'open', 'cream'], closing: ['Closing', 'wait', 'cream'], evening: ['End the day', 'moon', 'plum'] }[p] || ['', 'open', 'cream'];
    sign.className = `sign btn s-btn-${col} ${p === 'open' || p === 'closing' ? 'sm' : ''}`; fill(sign, icon(ic), h('span', txt), p === 'prep' || p === 'evening' ? U.glyph('select') : null); pop(sign);
  }
  let starK = '', goalK = '', dateK = '', heldK = null;
  /** a young café is led guest by guest; whatever the quest is about waits on the second line */
  const live = () => { const q = (U.q('questList') || [])[0]; const step = U.q('objective'), s = U.s, day = (lv) => dayStep(s.time.phase, lv, q, s.items, s.recipes, (id) => s.money < 20 || !lacks(id, s.pantry)); return s.level > GUIDED ? guideStep(step, s.level, q) || day(s.level) || remind.pick(step || day(GUIDED)) : guideStep(step, s.level, q) || day(s.level); };
  const remind = reminder();
  function paintGoal() {
    let q = null; const list = U.q('questList'), now = live(); if (list?.length) q = (!now && list.find((x) => x.ready)) || list[0]; const k = (q ? q.id + JSON.stringify(q.goals.map((g) => [g.n, g.done])) + q.ready : '') + (now ? now.kind + now.label : ''); if (k === goalK) return; const old = goalK; goalK = k; goal.hidden = !q && !now; if (!q && !now) return;
    const line = (g) => h('p', { cls: g.done ? 'done' : '' }, g.target > 1 ? h('span.n.num', `${Math.min(g.n, g.target)}/${g.target}`) : null, g.label); goal.classList.toggle('ready', !!q?.ready && !now); goal.classList.toggle('live', !!now);
    if (now) { const g = q?.goals.find((x) => !x.done); fill(goal, h('h4', icon({ serve: 'tray', collect: 'tray', stow: 'display', order: 'quest', cook: 'cook', stock: 'market', clear: 'sparkle', wait: 'wait', open: 'open', sleep: 'moon', menu: 'menu' }[now.kind] || 'quest'), h('span.grow', now.label)), g ? line(g) : null); }
    else fill(goal, h('h4', icon(q.ready ? 'gift' : 'quest'), h('span.grow', q.quest?.name || q.name || 'Goal')), q.ready ? h('p.hand', { style: 'font-size:1.2rem;color:#2f8577' }, 'Done! Open the book to claim.') : q.goals.map(line)); if (old) bump(goal, 1.08);
  }
  function paintTickets() {
    const seen = new Set(), G = U.game, want = []; for (const e of G.entities?.customers || []) if (e.wants ? e.state === 'waiting' : e.bubble?.kind === 'wait') { const ws = e.wants ? e.wants.filter((w) => !w.got) : [{ recipe: e.bubble.recipe }]; if (ws.length) want.push([e, ws]); }
    const tall = innerWidth < innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, room = tall ? signWrap.getBoundingClientRect().left - rail.offsetLeft - 1.6 * rem : 0, max = tall ? Math.max(2, Math.min(5, Math.floor(room / (2.95 * rem)))) : innerWidth < 1000 ? 6 : 9; want.sort((a, b) => (a[0].bubble?.patience ?? 1) - (b[0].bubble?.patience ?? 1)); const extra = want.length - max;
    for (const [e, ws] of want.slice(0, max)) {
      const r = U.db.RECIPES[ws[0].recipe]; if (!r) continue; seen.add(e.id); let tk = tickets.get(e.id); const key = ws.map((w) => w.recipe).join(); const pat = e.waitMax ? Math.max(0, 1 - e.waitT / e.waitMax) : e.bubble?.patience ?? 1;
      if (!tk || tk.key !== key) { const old = tk?.el; const b = bar(pat, 'green'); const rd = h('span.rdy', { hidden: true }, icon('check')); const c = h('button.tick.s-ticket', { 'aria-label': `${e.name}: ${r.name}`, 'data-skip': true, onclick: () => U.do('interact', { kind: 'customer', id: e.id, x: e.x, z: e.z }) }, foodIcon(r.serve, 'food'), h('span.who', ws.length > 1 ? `${e.name} +${ws.length - 1}` : e.name), b, rd); tk = { el: c, bar: b, rd, key }; tickets.set(e.id, tk); if (old) old.replaceWith(c); else rail.append(c); anim(c, [{ transform: 'translateY(-90px) rotate(6deg)' }, { transform: 'translateY(6px) rotate(-3deg)', offset: 0.6 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); }
      setBar(tk.bar, pat); const cls = pat < 0.25 ? 'red' : pat < 0.55 ? '' : 'green'; if (tk.cls !== cls) { tk.cls = cls; tk.bar.className = 'bar s-groove ' + cls; tk.el.classList.toggle('hot', cls === 'red'); }
      const ready = (G.entities.hero?.held || []).some((q) => q.recipe === ws[0].recipe) || (G.jobs || []).some((j) => j.recipe === ws[0].recipe && j.state === 'ready'); tk.rd.hidden = !ready;
    }
    for (const [id, tk] of tickets) if (!seen.has(id)) { tickets.delete(id); const c = tk.el; anim(c, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60px) rotate(-14deg)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => c.remove(), 230); }
    const low = innerHeight <= 480 && !tall && !goal.hidden ? goal.offsetTop + goal.offsetHeight + 3 + 'px' : ''; if (rail.style.top !== low) rail.style.top = low; // held sideways the tickets hang under the goal card, however long it is
    rail.dataset.more = extra > 0 ? '+' + extra : ''; rail.classList.toggle('more', extra > 0);
  }
  function paintHeld() { const held = U.game.entities?.hero?.held || [], k = held.map((x) => x.recipe + x.quality).join(); if (k === heldK) return; const more = k.length > (heldK || '').length; heldK = k; tray.hidden = !held.length; fill(tray, held.map((x) => foodIcon(x))); if (more && held.length) bump(tray.lastChild, 1.5); }
  function paintPrompt() {
    const n = U.game.nearest, k = n ? n.kind + n.id + n.label : ''; if (k === wasNear) return; wasNear = k; action.classList.toggle('idle', !n); fill(action.querySelector('.in'), icon(n ? VERB[n.kind] || 'hand' : 'hand')); prompt.classList.toggle('off', !n); if (n) { fill(prompt, input.device === 'touch' ? icon(VERB[n.kind] || 'hand') : U.glyph('interact'), h('span', n.label)); anim(prompt, [{ transform: 'translateX(-50%) scale(.94)' }, { transform: 'translateX(-50%) scale(1.03)' }, { transform: 'translateX(-50%)' }], { duration: 190, easing: 'ease-out' }); }
  }
  bus.on('device', () => { wasNear = '?'; });

  // ---- world anchored bubbles and job rings ----
  let rects = [], rectT = 0; const edges = [];
  const measure = () => { rects = [dock, h1, purse, goal, trEl, sign.parentNode, rail, input.device === 'touch' ? action : null, prompt.classList.contains('off') ? null : prompt, ...U.topEl.querySelectorAll('.toast')].filter((e) => e && !e.hidden && e.offsetWidth).map((e) => e.getBoundingClientRect()); };
  /** keeps a marker on screen: returns the spot, plus the angle toward the real point when it had to move */
  function edge(p) {
    const W = innerWidth, H = innerHeight, m = 34; let x = Math.min(W - m, Math.max(m, p.x)), y = Math.min(H - 14, Math.max(62, p.y)); for (let n = 0; n < 3; n++) for (const r of rects) if (x > r.left - 30 && x < r.right + 30 && y > r.top - 4 && y - 58 < r.bottom) y = (r.top + r.bottom) / 2 > H / 2 ? r.top - 10 : r.bottom + 64; let dx = p.x - x, dy = p.y - y; if (Math.hypot(dx, dy) < 26) return null;
    for (let k = 0; k < 8 && edges.some((e) => Math.abs(e.x - x) < 50 && Math.abs(e.y - y) < 54); k++) x += x > W / 2 ? -52 : 52; edges.push({ x, y }); dx = p.x - x; dy = p.y - (y - 34); return { x, y, a: (Math.atan2(dy, dx) * 180) / Math.PI - 90 };
  }
  function place(m, id, make, x, y, z, seen, zoom, keep) {
    let b = m.get(id); let p = U.project(x, y, z), e = null; if (p && keep) { e = edge(p); if (e) p = e; } if (!p || (!e && (p.x < -40 || p.y < -20 || p.x > innerWidth + 40 || p.y > innerHeight + 60))) { if (b) { b.hidden = true; seen.add(id); } return null; } if (!b) { b = make(); m.set(id, b); world.append(b); } b.hidden = false; seen.add(id); b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${e ? 1.1 : zoom})`; if (!!b._e !== !!e) { b._e = !!e; b.classList.toggle('edge', !!e); } if (e) b.style.setProperty('--a', e.a.toFixed(0) + 'deg'); return b;
  }
  // ---- pointer to whatever the current goal needs next ----
  // The ring sits on the thing itself; the arrow stands beside it wherever there is room and always turns toward it.
  const guide = h('div.guide', { html: icon('target'), onclick: () => go(true) }), ring = h('div.guide-ring', { html: `<svg viewBox="0 0 80 80"><circle cx="41" cy="42" r="33" fill="none" stroke="${INK}" stroke-width="9"/><circle cx="40" cy="40" r="33" fill="none" stroke="#ffd24a" stroke-width="4.6" stroke-dasharray="17 9"/></svg>` }); world.append(ring, guide); guide.hidden = ring.hidden = true;
  function aim() {
    const G = U.game, q = (U.q('questList') || [])[0], none = {}, now = live(); if (U.game.scene) return none; if (now) return now.target.ui ? { ui: now.target.ui === 'sign' ? sign : bBook } : now.target; if (!q || q.ready) return none; const g = q.quest.goals[q.goals.findIndex((k) => !k.done)]; if (!g) return none; const s = U.s, E = G.entities, ph = s.time.phase, it = (st) => s.items.find((i) => U.db.ITEMS[i.type]?.station === st), at = (o, y = 1.2) => (o ? { x: o.x, y, z: o.z } : none), till = () => at(it('register')), ui = (b) => ({ ui: b });
    const work = () => (ph === 'prep' ? till() : U.q('objective')?.target || none);
    switch (g.type) {
      case 'visit': return at(it(g.station || 'register')); case 'own': return g.station && it(g.station) ? at(it(g.station)) : ui(bBuild); case 'cook': return at(it(U.db.RECIPES[g.recipe]?.station || 'espresso')); case 'openCafe': return ph === 'prep' ? till() : none; case 'serve': case 'perfect': case 'earn': case 'level': case 'master': case 'stars': return s.level <= 4 ? work() : none; case 'buyItem': case 'cozy': case 'decor': return ui(bBuild); case 'endDay': return ph === 'evening' ? ui(sign) : none;
      case 'talk': case 'gift': case 'hearts': return at(E.customers.find((c) => c.regular && c.sit && !c.slide && !['leaving', 'waiting', 'ordering', 'toSeat'].includes(c.state) /* the game only lets a settled guest chat */ && (!g.regular || c.regular === g.regular) && !s.today.talked[c.regular]), 1.1); case 'zone': case 'buyIngredient': case 'menu': case 'hire': case 'project': case 'learn': case 'upgrade': case 'experiment': return ui(bBook); case 'plant': case 'water': case 'harvest': { if (!s.zones.garden) return ui(bBook); const i = s.garden.findIndex((p, k) => (g.type === 'plant' ? !p && k < (U.q('plotCount') || 0) : g.type === 'harvest' ? p?.growth >= 1 : p && !p.watered)); return i >= 0 ? { x: 12.9 + 0.85 * (i % 6), y: 1.2, z: i < 6 ? 10.6 : 12.6 } : none; } default: return none;
    }
  }
  let aimT = 0, target = {}, lit = null;
  /** the card and the arrow are also the shortest way to do what they say, wherever the target hides */
  let went = null, echo = null; // the ring moves on at once, so the second half of a double tap would land on the bare station: for a moment that spot is deaf
  function go(arrow) {
    const n = live(); if (n && n.kind !== 'wait') { if (n.kind === 'open' || n.kind === 'sleep') doSign(); else if (n.kind === 'stock' || n.kind === 'menu') U.book.open(); else if (n.kind === 'clear') went = U.do('interact', { kind: 'dish', id: n.seat, x: n.target.x, z: n.target.z }); else went = U.do('interact', { kind: n.id ? 'customer' : 'item', id: n.id || n.uid, uid: n.uid, x: n.target.x, z: n.target.z }); return true; }
    if (!arrow || target.x === undefined) return false; const p = U.project(target.x, target.y, target.z); if (p) tapWorld({ x: p.x, y: p.y, touch: true }); return true;
  }
  /** someone who needs something must not stay behind the buttons or past the edge: the view slides over a little while the player stands still */
  let nudge = 0, nudged = '', panned = 0;
  function slide(p, dt, speed) { const x = innerWidth / 2 - p.x, y = innerHeight * 0.5 - p.y, L = Math.hypot(x, y) || 1, v = Math.min(420, speed + L) * Math.min(dt, 0.05); U.view.panBy((x / L) * v, (y / L) * v); }
  /** the guest who has just been served stays in the picture while the thanks float up, even if the player walks off at once */
  let thanks = null;
  function thank(dt) {
    if (!thanks) return false; if ((thanks.t -= dt) < 0 || thanks.e.gone) { thanks = null; return false; } if (!U.view?.panBy || panned > 0) return true;
    const p = U.project(thanks.e.x, 1.4, thanks.e.z); if (p && !inClear(p, { w: innerWidth, h: innerHeight, rects, k: 52 })) slide(p, dt, 240); return true;
  }
  function reveal(p, n, dt) {
    if (thanks) return; const h = U.game.entities?.hero, key = n ? n.kind + (n.id || n.uid || '') : ''; if (key !== nudged) { nudged = key; nudge = 0; } if (!n || panned > 0 || h?.moving || input.joy || !U.view?.panBy || nudge < 0) return; const o = { w: innerWidth, h: innerHeight, rects };
    if (!nudge && inClear(p, { ...o, k: 26 })) return; if (inClear(p, { ...o, k: 44 }) || (nudge += dt) > 2.4) { nudge = nudge > 2.4 ? -1 : 0; return; } slide(p, dt, 120);
  }
  /** a notice that would lie on the ring hangs in its second place instead, and stays there until it is gone; planks and notes choose each for themselves */
  const spots = [['.toasts>.toast', 'aside'], ['.banner', 'aside-b']].map(([q, cls]) => ({ q, cls, on: false, n: 0 })); function makeRoom(p) {
    for (const s of spots) { const t = [...U.topEl.querySelectorAll(s.q)].map((e) => e.getBoundingClientRect()).filter((r) => r.width); if (!t.length) s.n = 0; const hit = p && s.n < 2 && t.some((r) => p.x > r.left - 36 && p.x < r.right + 36 && p.y > r.top - 36 && p.y < r.bottom + 36), on = t.length > 0 && s.on !== !!hit; if (hit) s.n++; if (on !== s.on) U.root.classList.toggle(s.cls, (s.on = on)); }
  }
  function paintGuide(dt) {
    if (--aimT < 0) { aimT = 12; target = aim(); if (lit !== (target.ui || null)) { lit?.classList.remove('wanted'); lit = target.ui || null; lit?.classList.add('wanted'); } } if (target.x === undefined) { guide.hidden = ring.hidden = true; makeRoom(null); return; } const p = U.project(target.x, target.y, target.z); if (!p) { guide.hidden = ring.hidden = true; makeRoom(null); return; }
    reveal(p, live(), dt); const m = place2(p, side); side = m.side; ring.hidden = !m.seen; makeRoom(m.seen ? p : null); guide.hidden = false; if (m.seen) ring.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; guide.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`; guide.firstChild.style.rotate = m.a.toFixed(0) + 'deg'; edges.push({ x: m.x, y: m.y + 24 });
  }
  let side = 0; const place2 = (p, last) => aimMarker(p, { w: innerWidth, h: innerHeight, rects, last, order: target.guest ? [2, 3, 1] : [0, 1, 2, 3] });
  function paintWorld(dt) {
    if (!U.engine) return; edges.length = 0; if (--rectT < 0) { rectT = 8; measure(); } remind.tick(dt, vis && !U.layers.length && !U.game.scene && !U.game.entities?.hero?.moving && !input.joy); panned -= dt; thank(dt); paintGuide(dt); paintFloats(); const G = U.game, E = G.entities || {}, seen = new Set(), js = new Set(), d = U.engine.rig.focusDist || 20, zoom = Math.max(0.62, Math.min(1.15, 19 / d)); const near = G.nearest; let i = 0;
    for (const L of [E.customers, E.staff, E.guests]) for (const e of L || []) {
      const b = e.bubble; if (!b) continue; if (++i > 26) break; const food = b.kind === 'wait' && U.db.RECIPES[b.recipe]; const key = b.kind + (b.recipe || ''); const small = b.kind === 'eat' || b.kind === 'zzz' || b.kind === 'chat';
      const hd = { child: 1.25, stout: 1.8, elder: 1.62, teen: 1.62 }[e.look?.body] || 1.85, el = place(bubs, e.id, () => h('div.bub', { html: `<svg class="bg" viewBox="0 0 70 82">${bubbleSvg}<path class="pt2" d="M35 4C54 4 66 14 66 32C66 48 55 58 43 60C40 62 38 72 35 78C32 72 30 62 27 60C15 58 4 48 4 32C4 14 16 4 35 4z" fill="none" stroke-width="4.6" pathLength="100" stroke-dasharray="100"/></svg><span class="ico"></span>` }), e.x, hd - (e.sit ? 0.42 : 0), e.z, seen, zoom, b.kind === 'order' || b.kind === 'wait' || b.kind === 'pay' || b.kind === 'talk'); if (!el) continue;
      if (el._k !== key) { el._k = key; el.className = 'bub' + (small ? ' sm' : '') + (el._e ? ' edge' : ''); el.querySelector('.ico').innerHTML = food ? foodIcon(food.serve) : b.kind === 'wait' ? icon('wait') : icon(BUB[b.kind] || (hasIcon(b.kind) ? b.kind : 'chat')); pop(el.querySelector('.ico')); }
      const pt = el.querySelector('.pt2'), has = b.patience !== undefined && b.kind !== 'eat'; pt.style.display = has ? '' : 'none'; if (has) { const v = Math.max(0, Math.min(1, b.patience)); pt.style.strokeDashoffset = 100 * (1 - v); pt.setAttribute('stroke', v < 0.28 ? '#d2432f' : v < 0.58 ? '#e8a42e' : '#7ea243'); }
      el.classList.toggle('act-t', !!near && (near.id === e.id || near.entity === e.id));
    }
    for (const [id, b] of bubs) if (!seen.has(id)) { b.remove(); bubs.delete(id); }
    for (const j of G.jobs || []) { const it = (S.items || []).find((q) => q.uid === j.uid); if (!it) continue; const r = U.db.RECIPES[j.recipe], id = j.id || j.uid + (j.slot || 0); const el = place(jobs, id, () => h('div.jobb', { html: `<svg class="rg" viewBox="0 0 60 60"><circle cx="31" cy="32" r="26" fill="#2a1030" opacity=".28"/><circle cx="30" cy="30" r="26" fill="#fffaea" stroke="${INK}" stroke-width="3"/><circle cx="30" cy="30" r="21.5" fill="none" stroke="#e3c998" stroke-width="5"/><circle class="pr" cx="30" cy="30" r="21.5" fill="none" stroke="#e8a42e" stroke-width="5" pathLength="100" stroke-dasharray="100" transform="rotate(-90 30 30)"/></svg>${foodIcon(r?.serve)}` }), it.x + (j.slot || 0) * 0.45, 1.75, it.z, js, zoom, j.state === 'ready'); if (!el) continue; const pr = el.querySelector('.pr'); pr.style.strokeDashoffset = 100 * (1 - j.progress); if (el._s !== j.state) { el._s = j.state; const rd = j.state === 'ready'; el.classList.toggle('rdy', rd); pr.setAttribute('stroke', rd ? '#7ea243' : '#e8a42e'); if (rd) bump(el.querySelector('.ic'), 1.4); } }
    for (const [id, b] of jobs) if (!js.has(id)) { b.remove(); jobs.delete(id); }
  }
  /** number or icon that floats up from a world position */
  // The word follows its guest while the view moves, and stops at the edge of the screen instead of leaving it.
  const floats = new Set(), RISE = 62;
  function setFloat(f) { const p = U.project(f.x, f.y, f.z); if (!p) return; const q = keepIn({ x: p.x + (p.x + f.dx < 40 || p.x + f.dx > innerWidth - 40 ? -f.dx : f.dx), y: p.y - RISE / 2 - (f.dx < 0 ? 36 : 0) }, { w: f.w, h: f.h + RISE }, { w: innerWidth, h: innerHeight, rects }); f.el.style.transform = `translate(${q.x.toFixed(1)}px,${(q.y + RISE / 2).toFixed(1)}px) translate(-50%,-50%)`; }
  function paintFloats() { for (const f of floats) setFloat(f); }
  function float(html, x, y, z, color, dx = 0) { // dx: pixels to the side, so that coins rise next to the payer's bubble, not through it; at the edge of the screen they change sides, and the tip always floats a line higher
    if (!Number.isFinite(x) || !U.project(x, y, z)) return; const b = h('div.num.ink-t.fl-in', { html, style: color ? `color:${color}` : '' }), el = h('div.fl', b); world.append(el); const f = { dx, el, x, y, z, w: el.offsetWidth * 1.15, h: el.offsetHeight }; floats.add(f); setFloat(f);
    anim(b, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'translateY(-22px) scale(1.15)', opacity: 1, offset: 0.2 }, { transform: 'translateY(-42px)', opacity: 1, offset: 0.7 }, { transform: `translateY(-${RISE}px)`, opacity: 0 }], { duration: 1250, easing: 'ease-out', fill: 'both' }); setTimeout(() => { floats.delete(f); el.remove(); }, 1240);
  }
  // what a level pays is counted when its card has said so, not before
  const owed = { money: 0, gems: 0 }; let gemN = null, gemAt = 0;
  bus.on('level', ({ level, info }) => { const w = info?.reward || U.db.LEVELS.find?.((l) => l.level === level)?.reward || {}; owed.money += w.money || 0; owed.gems += w.gems || 0; });
  bus.on('level:shown', ({ reward: w = {} }) => { if (!(owed.money + owed.gems)) return; owed.money = Math.max(0, owed.money - (w.money || 0)); owed.gems = Math.max(0, owed.gems - (w.gems || 0)); slow = 0; if (w.money) bump(purse.querySelector('.ic'), 1.35); });
  bus.on('money', ({ delta, x, z, why }) => { if (!S) return; if (delta > 0) bump(purse.querySelector('.ic'), 1.35); if (Number.isFinite(x)) float(`${delta > 0 ? '+' : ''}${fmt(delta)}${icon(why === 'tip' ? 'heart' : 'coin')}`, x, 1.6, z, why === 'tip' ? '#ffd9cf' : '#ffe9a8', why === 'tip' ? -58 : 58); });
  bus.on('customer:served', ({ entity: e, serve }) => { if (e) thanks = { e, t: 1.2 }; const q = serve?.quality; if (e && q) float({ perfect: 'Perfect!', great: 'Lovely!', good: 'Good', ok: 'Fine' }[q] || '', e.x, 2.2, e.z, q === 'perfect' ? '#ffd24a' : '#fff6df'); });
  bus.on('cook:ready', () => input.vibrate('tick')); bus.on('customer:served', () => input.vibrate('tap')); bus.on('minigame:result', () => input.vibrate('good')); bus.on('level', () => input.vibrate('big'));

  // ---- playing input ----
  let hold = 0;
  function gameInput(dt) {
    const s = U.s, G = U.game; U.act.moveInput?.(input.move.x, input.move.z);
    const V = U.view; if (input.zoom) { V?.zoomBy?.(input.zoom); input.zoom = 0; } if (input.panX || input.panY) { V?.panBy?.(input.panX, input.panY); panned = 4; input.panX = input.panY = 0; } if (input.device === 'gamepad' && Math.hypot(input.stick2.x, input.stick2.y) > 0.2) { V?.panBy?.(-input.stick2.x * 620 * dt, -input.stick2.y * 620 * dt); }
    if (input.consume('interact')) { const n = G.nearest; if (n) U.do('interact'); }
    if (input.consume('menu')) { if (input.device === 'gamepad') U.scenes.pause(); else U.book.open(); return; } if (input.consume('back')) { if (input.device === 'gamepad' && (G.entities?.hero?.held || []).length) U.do('putAway'); else if (input.device !== 'gamepad') U.scenes.pause(); return; }
    if (input.consume('x')) { U.book.open(); return; } if (input.consume('recipes')) { U.book.open('recipes'); return; } if (input.consume('y') || input.consume('build')) { U.build.enter(); return; } if (input.consume('pantry')) { U.book.open('pantry'); return; } if (input.consume('journal')) { U.book.open('journal'); return; }
    if (input.pressed('select') || input.pressed('open')) { doSign(); return; }
    for (let i = 0; i < 4; i++) if (input.pressed('speed' + i)) U.do('setSpeed', i); if (input.pressed('tabR')) U.do('setSpeed', Math.min(3, (s.time.speed || 1) + 1)); if (input.pressed('tabL') && input.device === 'gamepad') U.do('setSpeed', Math.max(1, (s.time.speed || 1) - 1));
    for (const tap of input.taps.splice(0)) tapWorld(tap); void hold; void dt;
  }
  function tapWorld(tap) {
    if (echo && t < echo.t && Math.hypot(echo.x - tap.x, echo.y - tap.y) < 40) return;
    // a tap inside the ring means the ringed thing, whoever sits in front of it or happens to be nearest
    const step = ring.hidden ? null : live(), at = step && step.kind !== 'wait' && step.target.x !== undefined && U.project(step.target.x, step.target.y, step.target.z); if (at && Math.hypot(at.x - tap.x, at.y - tap.y) < 28) { went = null; go(); if (went?.ok) echo = { x: at.x, y: at.y, t: t + 0.5 }; mark(step.target.x, step.target.z, true); return; }
    const G = U.game; let best = null, bd = tap.touch ? 52 : 40; const cand = [], held = G.entities?.hero?.held || [], idle = (e) => e.state === 'waiting' && !(e.wants || []).some((q) => !q.got && held.some((k) => k.recipe === q.recipe)); // only a hello to be had: whoever needs something goes first
    for (const e of G.entities?.customers || []) if (e.state !== 'leaving') cand.push({ kind: 'customer', id: e.id, x: e.x, z: e.z, y: 0.9, w: idle(e) ? 1.3 : e.bubble ? 0.8 : 1.1 }, ...(e.bubble ? [{ kind: 'customer', id: e.id, x: e.x, z: e.z, y: 2.1, w: idle(e) ? 1.2 : 0.85 }] : []));
    for (const e of [...(G.entities?.staff || []), ...(G.entities?.guests || [])]) cand.push({ kind: e.regular ? 'regular' : 'staff', id: e.regular || e.id, x: e.x, z: e.z, y: 0.9, w: 1.1 }); for (const e of G.entities?.pets || []) cand.push({ kind: 'pet', id: e.id, x: e.x, z: e.z, y: 0.25, w: 1.1 });
    for (const it of U.s.items) { const d = U.db.ITEMS[it.type]; if (d && (d.station || ['station', 'counter', 'table', 'storage'].includes(d.cat))) cand.push({ kind: 'item', id: it.uid, uid: it.uid, x: it.x, z: it.z, y: 0.8, w: d.station ? 0.9 : 1.3, st: !!d.station, table: d.cat === 'table' }); }
    if (U.s.zones.garden) U.s.garden.forEach((p, i) => { const q = { x: 12.9 + 0.85 * (i % 6), z: i < 6 ? 10.6 : 12.6 }; cand.push({ kind: 'plot', id: i, ...q, y: 0.2, w: 1 }); });
    if (G.nearest && G.nearest.kind !== 'customer') cand.push({ kind: G.nearest.kind, id: G.nearest.id, x: G.nearest.x, z: G.nearest.z, y: 0.7, w: 0.9 });
    for (const c of cand) { const p = U.project(c.x, c.y, c.z); if (!p) continue; const d = Math.hypot(p.x - tap.x, (p.y - tap.y) * 0.85) * c.w; if (d < bd) { bd = d; best = c; } }
    const g = U.ground(tap.x, tap.y); if (best) { const r = U.act.interact?.({ kind: best.kind, id: best.id, uid: best.uid, x: best.x, z: best.z }); if (r?.ok) { mark(best.x, best.z, true); return; } if (r?.reason && !/Nothing to do/.test(r.reason)) { U.toast(r.reason, 'info', 'info'); return; } }
    if (g) { const r = U.act.moveTo?.(g.x, g.z); if (r?.ok) mark(g.x, g.z); }
  }
  function mark(x, z, hot) { const p = U.project(x, 0, z); if (!p) return; const m = h('div', { style: 'position:absolute;left:0;top:0;width:3rem;height:1.7rem;margin:-.85rem 0 0 -1.5rem', html: `<svg viewBox="0 0 60 34" style="overflow:visible"><ellipse cx="30" cy="17" rx="25" ry="12" fill="none" stroke="${INK}" stroke-width="6.5"/><ellipse cx="30" cy="17" rx="25" ry="12" fill="none" stroke="${hot ? '#ffd24a' : '#fff6df'}" stroke-width="3"/></svg>` }); world.append(m); const w = `translate(${p.x}px,${p.y}px)`; anim(m, [{ transform: w + ' scale(.3)', opacity: 1 }, { transform: w + ' scale(1.050)', opacity: 1, offset: 0.4 }, { transform: w + ' scale(1.250)', opacity: 0 }], { duration: 480, easing: 'ease-out', fill: 'both' }); setTimeout(() => m.remove(), 470); }

  return {
    el, input: gameInput, float, medal: md, doSign, step: live,
    show(v) { if (vis === v) return; vis = v; el.classList.toggle('off', !v); world.style.opacity = v || U.layers?.at(-1)?.hud ? 1 : 0; if (!v) { U.act.moveInput?.(0, 0); if (action.classList.contains('down')) press(false); } },
    saved(ok) { if (!ok) { U.toast('The café could not be saved on this device.', 'save', 'bad'); return; } saver.classList.add('on'); clearTimeout(saver._t); saver._t = setTimeout(() => saver.classList.remove('on'), 1900); },
    rebuild() { S = U.s; echo = null; starK = goalK = dateK = signK = ''; heldK = null; wasNear = '?'; gemN = null; owed.money = owed.gems = 0; thanks = null; if (S) { money.set(S.money, true); slow = 0; } },
    update(dt) {
      t += dt; S = U.s; const j = input.joy; joy.classList.toggle('on', !!j && vis); if (j) { joy.style.left = j.x + 'px'; joy.style.top = j.y + 'px'; joy.querySelector('.kn').setAttribute('transform', `translate(${((j.dx || 0) * 0.85).toFixed(1)} ${((j.dy || 0) * 0.85).toFixed(1)})`); } else { const f = input.device === 'touch' && vis && t < 14; joy.classList.toggle('hint', f); if (f) { joy.style.left = (input.leftHanded ? innerWidth - 100 : 96) + 'px'; joy.style.top = innerHeight - 96 + 'px'; } }
      if (!S || !U.ctx.playing) { if (bubs.size || jobs.size) { world.textContent = ''; bubs.clear(); jobs.clear(); } return; } if (!vis && !U.layers.at(-1)?.hud) return;
      paintWorld(dt); paintPrompt(); if ((slow -= dt) > 0) return; slow = 0.12; camT++;
      money.set(Math.max(0, S.money - owed.money)); const gn = Math.max(0, S.gems - owed.gems); if (gn !== gemN) { const up = gemN !== null && gn > gemN; gemN = gn; if (up) bump(gems.previousElementSibling, 1.5); /* the thistle hops, never the figure: a scaled number is a layer of its own and could be painted empty */ } const gt = fmt(gn); if (gems.textContent !== gt || performance.now() - gemAt > 2000) { gemAt = performance.now(); gems.textContent = gt; } /* and it is painted afresh from the state every other second, whatever happened before */ if (money.textContent === '') money.set(S.money, true); const need = U.q('xpNeed') ?? U.db.LEVELS.find?.((l) => l.level === S.level + 1)?.xp ?? U.game.derived?.xpNext ?? 100; md.set(S.level, S.xp / Math.max(1, need));
      const sk = (Math.round(S.stars * 4) / 4).toFixed(2); if (sk !== starK) { starK = sk; fill(stars, icon('star'), h('span.num', S.stars.toFixed(1))); }
      const m = S.time.minutes; time.textContent = clock(m); let i = SKY.findIndex((k) => k[0] > m); i = Math.max(1, i < 0 ? SKY.length - 1 : i); const a = SKY[i - 1], b = SKY[i], f = (m - a[0]) / (b[0] - a[0]); sky.setAttribute('fill', mixc(a[1], b[1], Math.max(0, Math.min(1, f)))); const day = m > 360 && m < 1170, u = day ? (m - 360) / 810 : ((m < 360 ? m + 1440 : m) - 1170) / 630, an = Math.PI * (1 - u); orb.setAttribute('transform', `translate(${(86 + Math.cos(an) * 58).toFixed(1)} ${(84 - Math.sin(an) * 56).toFixed(1)})`); orb.firstChild.style.display = day ? '' : 'none'; orb.lastChild.style.display = day ? 'none' : '';
      const sd = U.db.eco.SEASON_DAYS || 14, dk = S.time.day + S.time.weather; if (dk !== dateK) { dateK = dk; const se = SEASONS[S.time.season || 0]; fill(date, icon(se.id), h('span', `${se.name} ${((S.time.day - 1) % sd) + 1}`), icon(hasIcon(S.time.weather) ? S.time.weather : 'sunny')); }
      speeds.forEach((b2, k) => b2.classList.toggle('on', k === (S.time.speed ?? 1))); if (one._v !== S.time.speed) { one._v = S.time.speed; one.innerHTML = icon(['pause', 'play', 'fast', 'faster'][S.time.speed ?? 1]); } paintSign(); paintGoal(); paintTickets(); paintHeld(); const claims = Object.values(U.book?.badges?.() || {}).reduce((a, b2) => a + b2, 0); if (bBook._n !== claims) { bBook._n = claims; bBook.querySelector('.badge')?.remove(); if (claims) bBook.append(h('span.badge', String(claims))); }
    },
  };
}
const mixc = (a, b, t) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; };
void ln; void shade; void light; void starD;
