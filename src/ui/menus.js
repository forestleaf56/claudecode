// Every screen that takes the controls: title, pause, satchel, skills, chart, journal, settings, trade, talk, death, epilogue.
// One focus model serves mouse, touch, keyboard and gamepad: `.f` elements, nearest-in-direction movement, one visible focus.
import { items, recipes, shops, branches, skillById, xpFor, MAX_LEVEL, REP, repOf, foes } from '../game/data.js';
import { traits, DIFFICULTY } from '../game/foes.js';
import { bells } from '../game/wayside.js';
import { named } from '../game/hunts.js';
import { SAVE_KEY, AUTO_KEY } from '../game/state.js';
import { icon } from './icons.js';
import { drawChart, toSheet } from './chart.js';
const KIND = { herb: 'Herbs', spoil: 'Spoils', tincture: 'Tinctures', axe: 'Axes', coat: 'Coats', charm: 'Charms', quest: 'Kept things' }, ORDER = ['tincture', 'axe', 'coat', 'charm', 'herb', 'spoil', 'quest'];
const ACTIONS = { attack: 'Swing', heavy: 'Heavy swing', block: 'Guard, tap to parry', dodge: 'Dodge', jump: 'Jump', sprint: 'Run', interact: 'Use, talk, gather', cast: 'Sound the chosen tone', tone1: 'Toll', tone2: 'Ember', tone3: 'Stillness', toneNext: 'Next tone', heal: 'Drink Redthread', lockon: 'Lock on', lantern: 'Lantern', inventory: 'Satchel', map: 'Chart', journal: 'Journal' };
export function makeMenus(ctx, root, api) {
  const S = ctx.game, Q = ctx.quest, { events } = ctx, { label, settings, saveSettings } = api, tick = name => events.emit('sfx', { name });
  const stack = []; let tab = 'satchel', page = {}, chart = null;
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
  const btn = (text, act, cls = 'btn', attrs = '') => `<div class="f ${cls}" role="button" tabindex="-1" data-a="${act}" ${attrs}>${text}</div>`;
  const key = a => { const t = label(a); return t ? `<span class="key">${t}</span>` : ''; };
  // ---- layers
  const top = () => stack.at(-1);
  function open(name, node, o = {}) { const l = { name, node, ...o }; stack.push(l); node.classList.add('layer'); root.append(node); node.addEventListener('click', onClick); node.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const f = e.target.closest('.f'); if (f && f !== document.activeElement) focus(f, true); } }); if (o.pause !== false && ctx.game) S.lock('menu', true); first(l); return l; }
  function close(name) { const i = name ? stack.findIndex(l => l.name === name) : stack.length - 1; if (i < 0) return; const [l] = stack.splice(i, 1); l.node.remove(); l.onClose?.(); if (!stack.some(k => k.pause !== false)) S.lock('menu', false); const t = top(); if (t) focus(t.last?.isConnected ? t.last : t.node.querySelector('.f')); }
  function first(l) { focus(l.node.querySelector('[data-first]') ?? l.node.querySelector('.page .f') ?? l.node.querySelector('.f'), true); }
  function focus(f, quiet) { if (!f) return; const l = top(); if (l) l.last = f; f.focus({ preventScroll: true }); if (f.closest('.col')) f.scrollIntoView({ block: 'nearest' }); if (!quiet) tick('tick'); l?.onFocus?.(f); }
  const visible = f => f.offsetParent !== null || f.getClientRects().length > 0;
  function move(dx, dy) {
    const l = top(), cur = l.node.contains(document.activeElement) ? document.activeElement : null, all = [...l.node.querySelectorAll('.f')].filter(visible); if (!cur) return focus(all[0]);
    if (cur.dataset.slide && dx) { slide(cur, dx); return; }
    const a = cur.getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; let best = null, bs = 1e9;
    for (const f of all) { if (f === cur) continue; const b = f.getBoundingClientRect(), gx = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : 0, gy = dy > 0 ? b.top - a.bottom : dy < 0 ? a.top - b.bottom : 0, ox = b.x + b.width / 2 - ax, oy = b.y + b.height / 2 - ay; if ((dx && ox * dx <= 4) || (dy && oy * dy <= 4) || Math.max(gx, gy) < -Math.min(a.height, a.width) * 0.6) continue;
      const overlap = dx ? Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)), s = Math.max(0, dx ? gx : gy) + overlap * 3 + Math.abs(dx ? oy : ox) * 0.25; if (s < bs) { bs = s; best = f; } }
    if (best) focus(best);
  }
  function onClick(e) { const l = top(); if (!l || !l.node.contains(e.target)) return; const f = e.target.closest('.f'); if (f) { const seen = f === document.activeElement || !f.dataset.pick; focus(f, true); if (f.dataset.pick && !seen) return; act(f, e); } else l.onTap?.(e); }
  function act(f, e) { if (f.dataset.slide) { slide(f, e ? (e.clientX > f.getBoundingClientRect().left + f.offsetWidth * 0.75 ? 1 : -1) : 1); return; } const l = top(), k = f.dataset.a; if (!k) return; tick('pick'); (l.act?.[k.split(':')[0]] ?? common[k.split(':')[0]])?.(k.split(':')[1], f); }
  // ---- title and pause
  const when = d => d?.time ? new Date(d.time).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '', where = d => { const [x, z] = d?.at ?? [0, 0]; let b = null, bd = 1e9; for (const w of Q.posts) { const k = Math.hypot(w.at[0] - x, w.at[1] - z); if (k < bd) { bd = k; b = w; } } return b?.name ?? ''; };
  function title() {
    while (stack.length) close(); Q.title(true); const s = S.newest(), n = el('title', `<svg width="0" height="0" style="position:absolute"><filter id="tw-ripple"><feTurbulence type="fractalNoise" baseFrequency=".006 .09" numOctaves="2" seed="4"><animate attributeName="baseFrequency" dur="14s" values=".006 .09;.009 .12;.006 .09" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="15"/></filter></svg><div class="logo" role="heading" aria-label="Thornwake"><span>Thornwake</span><span aria-hidden="true">Thornwake</span></div>
      <div class="menu">${s ? btn(`Continue<small>${where(s)}, level ${s.level}, ${when(s)}</small>`, 'cont', '') : ''}${btn('New game', 'new', '')}${s ? btn('Load', 'load', '') : ''}${btn('Settings', 'settings', '')}</div>`);
    open('title', n, { pause: false, act: { cont() { api.fade(() => { close('title'); Q.resume(); }); }, new() { s ? confirm('Start again? Your own save stays. The autosave will be replaced.', 'Start again', begin) : begin(); }, load: loads } });
  }
  const begin = () => api.fade(() => { while (stack.length) close(); Q.begin(); }, 'The Sallow Reach. The end of autumn.');
  function loads() {
    const a = S.read(SAVE_KEY), b = S.read(AUTO_KEY), line = (d, n, k) => d ? btn(`${n}<small>${where(d)}, level ${d.level}, ${when(d)}</small>`, `slot:${k}`, '') : '';
    open('loads', el('pause', `<h2>Load</h2><div class="menu">${line(a, 'Your save', 'own')}${line(b, 'Autosave', 'auto')}${btn('Back', 'back', '')}</div>`), { act: { slot(k) { api.fade(() => { while (stack.length) close(); S.lock('dead', false); Q.resume(k === 'own' ? SAVE_KEY : AUTO_KEY); }); } } });
  }
  function confirm(text, yes, fn) { open('confirm', el('pause', `<h2 style="max-width:16em;font-size:calc(30px*var(--s))">${text}</h2><div class="menu">${btn(yes, 'yes', '')}${btn('Go back', 'back', '', 'data-first')}</div>`), { act: { yes() { close(); fn(); } } }); }
  function pause() { open('pause', el('pause', `<h2>Paused</h2><div class="menu">${btn('Return', 'back', '')}${btn('Satchel', 'go:satchel', '')}${btn('Skills', 'go:skills', '')}${btn('Chart', 'go:chart', '')}${btn('Journal', 'go:journal', '')}${btn('Settings', 'settings', '')}${btn('Save', 'save', '')}${S.hasSave() ? btn('Load', 'load', '') : ''}${btn('Leave to title', 'quit', '')}</div>`), { act: { go: k => book(k), save() { S.save(); }, load: loads, quit() { confirm('Leave the Reach? The autosave will be brought up to date.', 'Leave', () => { S.lock('menu', false); events.emit('autosave', { reason: 'quit' }); api.fade(title); }); } } }); }
  const common = { back: () => back(), settings: () => book('settings'), tab: k => { tab = k; render(); } };
  // ---- the book: satchel, skills, chart, journal, settings
  const TABS = [['satchel', 'Satchel'], ['skills', 'Skills'], ['chart', 'Chart'], ['journal', 'Journal'], ['reach', 'The Reach'], ['settings', 'Settings']];
  function book(t) { tab = t; const l = stack.find(k => k.name === 'book'); if (l) { render(); return; } open('book', el('book'), { act: {}, onFocus: f => page.focus?.(f) }); render(); }
  function render(keep) {
    const l = stack.find(k => k.name === 'book'); if (!l) return; const only = !Q.playing, id = keep && document.activeElement?.dataset.id;
    const scroll = [...l.node.querySelectorAll('.col')].map(c => c.scrollTop);
    page = pages[tab](); l.node.innerHTML = `<nav class="tabs">${only ? '<span>Settings</span>' : (ctx.input?.device === 'touch' ? '' : key('uiPrev')) + TABS.map(([k, n]) => btn(n + (k === 'skills' && S.data.points ? ` (${S.data.points})` : ''), `tab:${k}`, k === tab ? 'on' : '')).join('') + (ctx.input?.device === 'touch' ? '' : key('uiNext'))}${btn('Close', 'back', 'x')}</nav><div class="page ${page.cls}">${page.html}</div><div class="foot"></div>`;
    l.act = page.act ?? {}; page.ready?.(l.node); foot(l); if (keep) l.node.querySelectorAll('.col').forEach((c, i) => { c.scrollTop = scroll[i] ?? 0; });
    focus((id && l.node.querySelector(`[data-id="${id}"]`)) ?? l.node.querySelector('.page [data-first]') ?? l.node.querySelector('.page .f') ?? l.node.querySelector('.f'), true);
  }
  function foot(l) { const f = l.node.querySelector('.foot'); if (!f) return; f.innerHTML = (ctx.input?.device === 'touch' ? '' : (page.hints ?? [['uiAccept', 'Choose']]).concat([['uiBack', 'Back']]).map(([a, t]) => `<span>${key(a)}${t}</span>`).join('')) + (Q.playing ? `<span class="coin">${S.data.coin} clips</span>` : ''); }
  const detail = id => { const it = items[id]; return `<h2>${it.name}</h2><p class="q">${it.note}</p>`; };
  const pages = {
    satchel() {
      let sel = Object.keys(S.data.items)[0]; const E = S.data.equip, list = Object.keys(S.data.items).sort((a, b) => ORDER.indexOf(items[a].kind) - ORDER.indexOf(items[b].kind)), groups = {}; for (const id of list) (groups[items[id].kind] ??= []).push(id); const st = S.stats;
      return { cls: 'satchel', hints: [['uiAccept', 'Use or wear']],
        html: `<div class="col">${Object.entries(groups).map(([k, ids]) => `<h3>${KIND[k]}</h3><div class="grid">${ids.map(id => `<div class="f cell ${Object.values(E).includes(id) ? 'eq' : ''}" role="button" tabindex="-1" aria-label="${items[id].name}" data-pick="1" data-id="${id}" data-a="use:${id}">${icon(id)}${S.count(id) > 1 ? `<b>${S.count(id)}</b>` : ''}</div>`).join('')}</div>`).join('')}</div>
          <div class="col"><div class="detail"></div><h3>Brew</h3>${recipes.filter(r => !r.smith).map(r => craftRow(r)).join('')}<h3>Isaura Venn</h3><div class="stats"><span>Level</span><b>${S.data.level}${S.data.level < MAX_LEVEL ? `, ${S.data.xp} of ${xpFor(S.data.level)}` : ''}</b><span>Health</span><b>${Math.ceil(ctx.player.health)} of ${st.maxHealth}</b><span>Stamina</span><b>${st.maxStamina}</b><span>Axe</span><b>${Math.round(st.damage)}</b><span>Coat turns</span><b>${Math.round(st.armour * 100)}%</b></div></div>`,
        focus(f) { if (f.dataset.id && items[f.dataset.id]) { sel = f.dataset.id; const it = items[sel], b = root.querySelector('.satchel .detail'); if (b) b.innerHTML = detail(sel) + (it.kind === 'tincture' ? `<div class="btns">${btn('Drink', `use:${sel}`)}</div>` : it.kind in E ? `<div class="btns">${E[it.kind] === sel ? '<span class="hint">Worn</span>' : btn('Wear', `use:${sel}`)}</div>` : ''); } },
        act: { use(id) { const k = items[id].kind; if (k === 'tincture') S.use(id); else if (k in E) S.equip(id); else return; render(true); }, craft(id) { if (!S.craft(id)) tick('dull'); render(true); } } };
    },
    skills() { return { cls: 'tree', hints: [['uiAccept', S.data.points ? `Learn, ${S.data.points} to spend` : 'No points to spend']], html: branches.map(b => `<div class="branch"><header><h3>${b.name}</h3><span>${b.line}</span></header>${[0, 1, 2, 3, 4].map(t => { const n = b.nodes.filter(k => k.tier === t); return `<div class="tier ${n.length > 1 ? 'fork' : ''}">${n.map(k => { const s = S.skillStatus(k.id); return `<div class="f node ${s}" role="button" tabindex="-1" data-id="${k.id}" data-a="learn:${k.id}"><b>${k.name}${k.ranks ? ` ${S.rank(k.id)} of ${k.ranks}` : ''}</b><p>${k.text}</p></div>`; }).join('')}</div>`; }).join('')}</div>`).join(''),
      act: { learn(id) { const s = S.skillStatus(id); if (s === 'open' && S.data.points) { if (skillById[id].fork) confirm(`${skillById[id].name}? The other way closes for good.`, 'Learn it', () => { S.learn(id); render(true); }); else { S.learn(id); render(true); } } else tick('dull'); } } }; },
    chart() {
      chart ??= drawChart(ctx.ground, ctx.quality === 'low' ? 768 : 1024); const t = Q.tracked(), p = ctx.player.position; let k = 1, x = 0, y = 0, box, sheet, base = 1; const put = v => `${toSheet(v) * 100}%`;
      const found = Q.foundPosts(), kids = found.map(w => `<div class="f mk" role="button" tabindex="-1" data-id="${w.id}" data-pick="1" data-a="go:${w.id}" style="left:${put(w.at[0])};top:${put(w.at[1])}"><i>${icon('bell')}</i>${w.name}</div>`).join('');
      const apply = () => { const w = base * k, bw = box.clientWidth, bh = box.clientHeight; x = w < bw ? (bw - w) / 2 : Math.min(0, Math.max(bw - w, x)); y = w < bh ? (bh - w) / 2 : Math.min(0, Math.max(bh - w, y)); sheet.style.transform = `translate(${x}px,${y}px) scale(${w / chart.width})`; sheet.style.setProperty('--k', chart.width / w); };
      const zoom = (f, cx = box.clientWidth / 2, cy = box.clientHeight / 2) => { const n = Math.min(5, Math.max(1, k * f)); x = cx - (cx - x) * n / k; y = cy - (cy - y) * n / k; k = n; apply(); };
      const centre = (wx, wz) => { const w = base * k; x = box.clientWidth / 2 - toSheet(wx) * w; y = box.clientHeight / 2 - toSheet(wz) * w; apply(); };
      return { cls: 'chart', hints: [['uiAccept', 'Travel'], ['uiAlt', 'Zoom']], html: `<div class="sea"><div class="sheet" style="width:${chart.width}px;height:${chart.width}px">${kids}${t?.target ? `<div class="mk goal" style="left:${put(t.target.x)};top:${put(t.target.z)}"><i><svg viewBox="0 0 32 32" class="ico" fill="currentColor"><path d="M16 3c6 8 8 12 8 17a8 8 0 0 1-16 0c0-5 2-9 8-17z"/></svg></i></div>` : ''}<div class="mk me" style="left:${put(p.x)};top:${put(p.z)}"><i><svg viewBox="0 0 32 32" fill="#8c2a12" stroke="#f3e6c6" stroke-width="1.5" style="transform:rotate(${180 - (ctx.player.yaw ?? 0) * 57.2958}deg)"><path d="m16 3 8 24-8-6-8 6z"/></svg></i></div></div></div><div class="col"><div class="detail"><h2>${t ? t.title : 'The Reach'}</h2><p class="q">${t?.line ?? 'Nothing is asked of you.'}</p></div><div class="pick"><p class="hint">Bell-posts you have found will ring you home. Choose one to travel.</p></div><div class="btns">${btn('Closer', 'zoom:1.5')}${btn('Further', 'zoom:0.667')}</div></div>`,
        alt: () => { if (k > 3) { k = 1; apply(); } else zoom(1.6); },
        ready(n) { box = n.querySelector('.sea'); sheet = n.querySelector('.sheet'); sheet.prepend(chart); base = Math.max(box.clientHeight, box.clientWidth); k = 1.25; centre(p.x, p.z);
          const pts = new Map(); box.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); }); box.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; const other = [...pts.values()].find(q => q.pointerId !== e.pointerId), r = box.getBoundingClientRect(); if (other) zoom(Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY) / Math.max(20, Math.hypot(o.clientX - other.clientX, o.clientY - other.clientY)), (e.clientX + other.clientX) / 2 - r.x, (e.clientY + other.clientY) / 2 - r.y); else { x += e.clientX - o.clientX; y += e.clientY - o.clientY; apply(); } pts.set(e.pointerId, e); });
          for (const q of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(q, e => pts.delete(e.pointerId)); box.addEventListener('wheel', e => { e.preventDefault(); const r = box.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.2 : 0.83, e.clientX - r.x, e.clientY - r.y); }, { passive: false }); },
        focus(f) { const w = Q.posts.find(q => q.id === f.dataset.id); if (w) root.querySelector('.chart .pick').innerHTML = `<h3>${w.name}</h3><p class="hint">${ctx.combat?.engaged ? 'Not while you are being hunted.' : 'Ring the post and walk out there.'}</p><div class="btns">${btn('Travel', `go:${w.id}`)}</div>`; },
        act: { zoom: f => zoom(+f), go(id) { if (ctx.combat?.engaged) { tick('dull'); return; } while (stack.length) close(); Q.travel(id); } } };
    },
    journal() {
      const list = Q.list().sort((a, b) => a.done - b.done || (b.tracked - a.tracked) || (a.kind > b.kind ? 1 : -1)), log = q => q ? `<h2 style="margin-bottom:.4em">${q.title}</h2><div class="log">${q.history.map(h => `<p>${h}</p>`).join('')}</div>` : '';
      return { cls: 'journal', hints: [['uiAccept', 'Follow']], html: `<div class="col">${list.map(q => `<div class="f row ${q.done ? 'done' : ''}" role="button" tabindex="-1" data-id="${q.id}" data-a="track:${q.id}"><span class="g">${q.title}<small>${q.done ? 'Finished' : q.line || ''}</small></span><span class="v">${q.tracked && !q.done ? 'Following' : ''}</span></div>`).join('')}</div><div class="col read">${log(list[0])}</div>`, focus(f) { const q = list.find(k => k.id === f.dataset.id); if (q) root.querySelector('.journal .read').innerHTML = log(q); }, act: { track(id) { Q.track(id); render(true); } } };
    },
    reach() {
      const D = S.data, meter = v => `<div class="meter" role="img" aria-label="${v} of 100"><i style="left:${50 + Math.min(0, v) / 2}%;width:${Math.abs(v) / 2}%"></i></div>`, mended = bells.filter(b => D.bells[b.id] === 'mended'), met = Object.keys(foes).filter(k => D.kills?.[k]), known = Object.keys(traits).filter(t => D.bestiary['trait:' + t]), paid = named.filter(n => D.hunts[n.id]?.s === 'paid');
      const entry = (id, name, small, v = '') => `<div class="f row" role="button" tabindex="-1" data-id="${id}"><span class="g">${name}<small>${small}</small></span><span class="v">${v}</span></div>`;
      const text = { ...Object.fromEntries(bells.map(b => ['bell-' + b.id, D.bells[b.id] === 'mended' ? [b.name, b.done] : D.bells[b.id] ? [b.name, 'Mended, and humming. It wants its phrase sounded back.'] : ['A silent bell', 'The old road-book lists it. Nobody has said where it stood, only that it has stopped.']])), ...Object.fromEntries(known.map(t => ['t-' + t, [traits[t].name, traits[t].weak]])), ...Object.fromEntries(met.map(k => ['k-' + k, [foes[k].name, foes[k].text ?? '']])), ...Object.fromEntries(paid.map(n => ['h-' + n.id, [n.name, n.end]])) };
      return { cls: 'reach', hints: [], html: `<div class="col"><h3>How you stand</h3>${Object.entries(REP).map(([k, r]) => { const v = D.rep[k] ?? 0; return `<div class="stand"><span>${r.name}</span><b>${repOf(v).name}</b>${meter(v)}</div>`; }).join('')}
          <h3>Wayside bells, ${mended.length} of ${bells.length}</h3>${bells.map(b => entry('bell-' + b.id, D.bells[b.id] ? b.name : 'A silent bell', D.bells[b.id] === 'mended' ? 'Mended' : D.bells[b.id] ? 'Waiting for its phrase' : 'Not mended')).join('')}</div>
          <div class="col"><div class="detail" style="min-height:8em"></div>${met.length ? `<h3>Beasts</h3>${met.map(k => entry('k-' + k, foes[k].name, `${D.kills[k]} put down`)).join('')}` : ''}${known.length ? `<h3>What they can be</h3>${known.map(t => entry('t-' + t, traits[t].name, traits[t].weak)).join('')}` : ''}${paid.length ? `<h3>Named, and ended</h3>${paid.map(n => entry('h-' + n.id, n.name, `Level ${n.level}`)).join('')}` : ''}${D.board.done ? `<p class="hint">${D.board.done} slips taken down from the boards.</p>` : ''}</div>`,
        focus(f) { const t = text[f.dataset.id], b = root.querySelector('.reach .detail'); if (t && b) b.innerHTML = `<h2>${t[0]}</h2><p class="q">${t[1]}</p>`; } };
    },
    settings() {
      const s = settings, pct = v => `${Math.round(v * 100)}%`, row = (k, n, v, sl) => `<div class="f row" role="button" tabindex="-1" data-id="${k}" data-a="${k}" ${sl ? `data-slide="${k}"` : ''}><span class="g">${n}</span><span class="v">${sl ? '<span>&minus;</span>' : ''}${v}${sl ? '<span>+</span>' : ''}</span></div>`, on = v => v ? 'On' : 'Off', dev = ctx.input?.device ?? 'keyboard', pf = ctx.platform;
      return { cls: 'opts', hints: [['uiAccept', 'Change']], html: `<div class="col">${Q.playing ? `<h3>Fighting</h3>${row('difficulty', 'How hard it is', DIFFICULTY[S.data.difficulty].name)}<p class="hint">${DIFFICULTY[S.data.difficulty].text} It changes for foes you have not met yet.</p>` : ''}<h3>Picture</h3>${row('quality', 'Quality', { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }[s.quality ?? ctx.quality] ?? ctx.quality)}${s.quality && s.quality !== ctx.quality ? `<p class="hint">The new quality needs a reload. Your place is kept.</p>${btn('Reload now', 'reload')}` : ''}${pf?.canFullscreen ? row('fullscreen', 'Fullscreen', on(pf.wantsFullscreen)) : '<p class="hint">For a full screen on this phone, open the browser\'s Share menu and choose Add to Home Screen, then start Thornwake from there.</p>'}${row('shake', 'Camera shake', pct(s.shake), 1)}
          <h3>Reading</h3>${row('size', 'Text size', ['Small', 'Medium', 'Large'][s.size])}${row('captions', 'Sound captions', on(s.captions))}${row('numbers', 'Damage numbers', on(s.numbers))}<h3>Sound</h3>${row('master', 'Everything', pct(s.master), 1)}${row('music', 'Music', pct(s.music), 1)}${row('effects', 'World and effects', pct(s.effects), 1)}</div>
          <div class="col"><h3>Looking around</h3>${row('look', 'Look speed', pct(s.look), 1)}${row('invert', 'Invert up and down', on(s.invert))}<h3>Controls, ${{ keyboard: 'keyboard and mouse', gamepad: 'gamepad', touch: 'touch' }[dev]}</h3>${dev === 'touch' ? '<p class="hint">Left thumb walks, right thumb looks. Tap a bell to sound it. Hold the shield to guard; tap it just before a blow lands to parry.</p>' : Object.entries(ACTIONS).filter(([a]) => label(a)).map(([a, n]) => `<div class="f row" role="button" tabindex="-1" data-id="k-${a}" data-a="bind:${a}"><span class="g">${n}</span><span class="key">${label(a)}</span></div>`).join('')}${dev === 'keyboard' ? btn('Put the keys back', 'unbind') : ''}</div>`,
        act: { difficulty() { S.data.difficulty = (S.data.difficulty + 1) % DIFFICULTY.length; render(true); }, quality() { const q = ['low', 'medium', 'high', 'ultra']; s.quality = q[(q.indexOf(s.quality ?? ctx.quality) + 1) % 4]; done(); }, reload() { events.emit('autosave', { reason: 'hidden' }); const u = new URL(location.href); u.searchParams.delete('q'); location.replace(u); }, async fullscreen() { await pf.setFullscreen(!pf.wantsFullscreen); render(true); }, size() { s.size = (s.size + 1) % 3; done(); }, captions() { s.captions = !s.captions; done(); }, numbers() { s.numbers = !s.numbers; done(); }, invert() { s.invert = !s.invert; done(); }, bind(a, f) { if (dev === 'keyboard') { f.querySelector('.key').textContent = 'press a key'; api.capture(a, () => render(true)); } }, unbind() { api.unbind(); render(true); } } };
    },
  };
  const done = () => { saveSettings(); render(true); };
  function slide(f, d) { const k = f.dataset.slide, max = k === 'look' ? 2 : 1; settings[k] = Math.round(Math.min(max, Math.max(k === 'look' ? 0.2 : 0, settings[k] + d * 0.1)) * 10) / 10; tick('tick'); done(); }
  const craftRow = r => { const ok = S.canCraft(r); return `<div class="f row ${ok ? '' : 'dis'}" role="button" tabindex="-1" data-id="c-${r.id}" data-a="craft:${r.id}">${icon(r.id)}<span class="g">${items[r.id].name}<small>${Object.entries(r.needs).map(([k, n]) => `${items[k].name} ${S.count(k)}/${n}`).join(', ')}</small></span><span class="v">${ok ? 'Make' : ''}</span></div>`; };
  // ---- trade
  function shop(id) {
    const l = open('shop', el('book'), { act: { buy(k) { if (!S.buy(id, k)) tick('dull'); draw(); }, sell(k) { if (!S.sell(id, k)) tick('dull'); draw(); }, craft(k) { if (!S.craft(k, true)) tick('dull'); draw(); } } });
    function draw() {
      const cur = document.activeElement?.dataset.id, sh = shops[id], row = (k, buying) => { const c = S.price(id, k, buying), worn = !buying && Object.values(S.data.equip).includes(k); return `<div class="f row ${(buying && S.data.coin < c) || worn ? 'dis' : ''}" role="button" tabindex="-1" data-id="${buying ? 'b' : 's'}-${k}" data-a="${buying ? 'buy' : 'sell'}:${k}">${icon(k)}<span class="g">${items[k].name}${S.count(k) ? ` (${S.count(k)})` : ''}<small>${items[k].note}</small></span><span class="v">${worn ? 'worn' : c}</span></div>`; };
      const mine = Object.keys(S.data.items).filter(k => items[k].value > 0); l.node.innerHTML = `<nav class="tabs"><span>${sh.title}</span>${btn('Close', 'back', 'x')}</nav><div class="page opts"><div class="col"><h3>Buy</h3>${S.stock(id).map(k => row(k, true)).join('')}${sh.smith ? `<h3>Have made</h3>${recipes.filter(r => r.smith).map(craftRow).join('')}` : ''}</div><div class="col"><h3>Sell</h3>${mine.map(k => row(k, false)).join('')}</div></div><div class="foot"></div>`;
      page = { hints: [['uiAccept', 'Trade']] }; foot(l); focus(l.node.querySelector(`[data-id="${cur}"]`) ?? l.node.querySelector('.page .f'), true);
    }
    draw();
  }
  events.on('shop', shop);
  // ---- the hunting board
  function board() {
    const B = Q.living.board, sky = { mist: 'in mist', storm: 'in a storm', overcast: 'in grey weather' }; let list = [], l = null;
    const seen = h => [h.hours ? h.hours[0] > 12 ? 'After dark' : 'Before noon' : 'Any hour', h.weather ? sky[h.weather] : ''].filter(Boolean).join(', ');
    function show(f) { const h = list.find(k => k.id === f?.dataset.id), box = l?.node.querySelector('.slip'); if (!h || !box) return; const over = h.level - S.data.level; box.innerHTML = `<h2>${h.name}</h2><p>${h.slip}</p><div class="stats"><span>Level</span><b>${h.level}${over > 2 ? ', well above you' : over > 0 ? ', a little above you' : ''}</b><span>Seen</span><b>${seen(h)}</b><span>Pays</span><b>${h.pay} clips${h.reward ? `, and ${items[h.reward].name}` : ''}</b><span>Asked by</span><b>${REP[h.people]?.name ?? 'Harrowmere'}</b></div><div class="btns">${B.current === h.id ? '<span class="hint">You carry this slip.</span>' : B.state(B.current) === 'proof' ? '<span class="hint">Hand in the proof you carry first.</span>' : btn(B.state(h.id) ? 'Take it up again' : 'Take the slip', `take:${h.id}`)}</div>`; }
    const line = h => `<div class="f row" role="button" tabindex="-1" data-id="${h.id}" data-pick="1" data-a="take:${h.id}"><span class="g">${h.name}<small>Level ${h.level}. ${seen(h)}</small></span><span class="v">${B.current === h.id ? 'Carried' : h.pay}</span></div>`;
    function draw() { const cur = Q.living.hunt, proof = cur && B.state(B.current) === 'proof'; list = B.offers(); l.node.innerHTML = `<nav class="tabs"><span>Hunting slips</span>${btn('Close', 'back', 'x')}</nav><div class="page board"><div class="col">${proof ? `<h3>Finished</h3><div class="f row" role="button" tabindex="-1" data-first data-a="pay"><span class="g">${cur.name}<small>Hand in the proof</small></span><span class="v">${cur.pay}</span></div>` : ''}${list.some(h => h.reward) ? '<h3>Named beasts</h3>' : ''}${list.filter(h => h.reward).map(line).join('')}<h3>This week's slips</h3>${list.filter(h => !h.reward).map(line).join('')}</div><div class="slip"></div></div><div class="foot"></div>`; page = { hints: [['uiAccept', 'Take']] }; foot(l); const f = l.node.querySelector('[data-first]') ?? l.node.querySelector('.page .f'); focus(f, true); show(f?.dataset.id ? f : { dataset: { id: list[0].id } }); }
    l = open('board', el('book'), { act: { take(id) { if (!B.take(id)) tick('dull'); else { close('board'); events.emit('notice', { text: `${Q.living.hunt.name}. Look for signs.` }); } }, pay() { if (B.pay()) draw(); } }, onFocus: show }); draw();
  }
  events.on('board', board);
  // ---- talk
  events.on('talk', T => {
    let l = stack.find(k => k.name === 'talk'); if (!T.open) { if (l) close('talk'); return; }
    l ??= open('talk', el('talk', '<div></div>'), { pause: false, act: { pick: i => T.choose(+i) }, onTap: () => { if (!T.picks) T.next(); } });
    l.node.firstChild.innerHTML = `<div class="who">${T.name || '&nbsp;'}</div><div class="say ${T.who ? '' : 'nar'}">${T.text}</div>${T.picks ? `<div class="picks">${T.picks.map((p, i) => btn(p.t, `pick:${i}`, '')).join('')}</div>` : `<div class="more">${ctx.input?.device === 'touch' ? 'Tap to go on' : key('uiAccept')}</div>`}`; if (T.picks) focus(l.node.querySelector('.f'), true); else document.activeElement?.blur?.();
  });
  // ---- death and epilogue
  events.on('death', () => setTimeout(() => { if (!ctx.combat.dead || stack.some(l => l.name === 'death')) return; S.lock('dead', true); open('death', el('death', `<h2>The lantern goes out</h2><div class="menu">${btn('Wake at the last bell-post', 'wake', '')}${S.hasSave() ? btn('Load a save', 'load', '') : ''}</div>`), { act: { wake() { api.fade(() => { while (stack.length) close(); Q.respawn(); }); }, load: loads } }); }, 2300));
  function epilogue({ title: t, pages: p }, fin) { let i = -1; const l = open('epi', el('epi'), { pause: false, onTap: go, act: { go } }); function go() { if (++i >= p.length) { close('epi'); fin(); return; } l.node.innerHTML = `<div>${i ? '' : `<h2>${t}</h2>`}<p>${p[i]}</p><div class="more" style="justify-content:center">${ctx.input?.device === 'touch' ? 'Tap to go on' : key('uiAccept')}</div></div>`; } go(); }
  function back() { const l = top(); if (!l || ['title', 'talk', 'death', 'epi'].includes(l.name)) return; tick('back'); close(); }
  events.on('inputdevice', () => { const l = top(); if (!l) return; if (l.name === 'book') render(true); else if (l.name === 'talk') events.emit('talk', ctx.talk); else foot(l); });
  return {
    title, book, pause, shop, epilogue, stack, get open() { return stack.length > 0; }, top, close,
    update(i) {
      const l = top();
      if (!l) { if (!Q.playing || ctx.inputLocked) return; if (i.pressed('pause')) { tick('pick'); pause(); } else if (i.pressed('inventory')) book('satchel'); else if (i.pressed('map')) book('chart'); else if (i.pressed('journal')) book('journal'); return; }
      if (api.capturing() || api.fading()) return;
      if (i.pressed('uiUp')) move(0, -1); if (i.pressed('uiDown')) move(0, 1); if (i.pressed('uiLeft')) move(-1, 0); if (i.pressed('uiRight')) move(1, 0);
      if (l.name === 'book') { if (Q.playing) { const d = (i.pressed('uiNext') ? 1 : 0) - (i.pressed('uiPrev') ? 1 : 0); if (d) { tab = TABS[(TABS.findIndex(t => t[0] === tab) + d + TABS.length) % TABS.length][0]; tick('pick'); render(); return; } if (i.pressed('inventory') || i.pressed('map') || i.pressed('journal')) { while (stack.length) close(); return; } } if (i.pressed('uiAlt')) page.alt?.(); }
      if (i.pressed('uiAccept')) { const f = document.activeElement; if (f?.classList.contains('f') && l.node.contains(f)) act(f); else if (l.onTap) l.onTap(); else focus(l.node.querySelector('.f')); return; }
      if (l.name === 'pause' && i.pressed('pause')) { while (stack.length) close(); return; }
      if (i.pressed('uiBack') || i.pressed('pause')) back();
    },
  };
}
