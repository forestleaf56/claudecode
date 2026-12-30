// Build mode: shelf of furniture, grid overlay drawn in the camera's perspective, ghost placement by mouse, touch or pad.
import { h, fill, stagger, anim, cap } from './dom.js';
import { icon } from './icons.js';
import { ITEM_CATS } from './db.js';
import { FLOORS, WALLS } from '../art/styles.js';
const NS = 'http://www.w3.org/2000/svg';
const ZONE = { hall: [0, 0, 12, 9], terrace: [0, 9, 12, 14], conservatory: [12, 0, 18, 9] };

export function createBuild(U) {
  const { db, btn, bus, input } = U; let M = null, models = null, cat = 'table';
  const S = () => U.s, item = (uid) => S().items.find((i) => i.uid === uid);
  const foot = (type, rot) => { const [w, d] = db.ITEMS[type].size; return rot % 2 ? [d, w] : [w, d]; };
  function enter() {
    if (M || !S()) return; if (U.s.time.phase === 'open' || U.s.time.phase === 'closing') { /* furniture may move while guests are in; the sim refuses unsafe moves */ }
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'floor'); const money = h('b.num'), top = h('div.top.s-plankdark', icon('build'), h('b', { style: 'font-size:1.15rem' }, 'Decorate'), h('span.row.num', { style: 'gap:.2rem' }, icon('coin'), money), h('span.row.num.cz', { style: 'gap:.2rem' }, icon('cozy'), h('b'))), tools = h('div.tools.s-plank', { hidden: true }), shelf = h('div.shelf'), cats = h('div.filters'), shop = h('div.shop.s-board', cats, shelf), exit = h('button.bmx.s-btn-cream', { 'aria-label': 'Done', title: 'Done', style: 'width:3.4rem;height:3.4rem;display:grid;place-items:center', onclick: () => leave() }, icon('check'));
    const catcher = h('div', { style: 'position:absolute;inset:0;touch-action:none' }), el = h('div.bm', svg, catcher, top, exit, shop, tools); el.firstChild.style.pointerEvents = 'none';
    M = { svg, top, money, tools, shelf, cats, shop, el, held: null, cur: { x: 6, z: 5 }, sel: null, view: U.engine ? { ...U.engine.rig.to, pos: U.engine.rig.to.pos.clone() } : null, zoom: 1, fx: 6, fz: 5, padShop: true };
    M.L = U.layer({ id: 'build', el, cls: 'clear', veil: false, pause: true, animate: false, onBack: back, onInput: pad, onClose: () => { drop(); M = null; restore(); U.view?.setGrid?.(false); bus.emit('build:end', {}); } }); U.view?.setGrid?.(true); M.L.el.style.padding = 0;
    // pointer handling on the world: tap = select, drag = move ghost or pan
    let d = null; const pts = new Map();
    catcher.addEventListener('pointerdown', (e) => { catcher.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); d = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, id: e.pointerId }; if (pts.size === 2) { const [a, b] = [...pts.values()]; d.pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } if (M.held) follow(e); });
    catcher.addEventListener('pointermove', (e) => { if (pts.has(e.pointerId)) pts.set(e.pointerId, e); if (M?.held && pts.size < 2 && (e.pointerType === 'mouse' || d)) { follow(e); if (d) d.moved ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8; return; } if (!d) { hover(e); return; } if (pts.size === 2 && d.pinch) { const [a, b] = [...pts.values()], n = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); M.zoom = clamp(M.zoom * (d.pinch / n), 0.55, 1.5); d.pinch = n; d.moved = true; return; } const a = U.ground(d.lx, d.ly), b = U.ground(e.clientX, e.clientY); d.moved ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8; if (d.moved && a && b) { M.fx = clamp(M.fx + a.x - b.x, 0, 18); M.fz = clamp(M.fz + a.z - b.z, 0, 14); } d.lx = e.clientX; d.ly = e.clientY; });
    const up = (e) => { pts.delete(e.pointerId); const q = d; d = null; if (!q || !M) return; if (M.held) { if (e.pointerType === 'mouse' && !q.moved) place(); else if (e.pointerType !== 'mouse') paintTools(); return; } if (!q.moved) tapAt(e.clientX, e.clientY); }; catcher.addEventListener('pointerup', up); catcher.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); d = null; }); catcher.addEventListener('wheel', (e) => { M.zoom = clamp(M.zoom * (1 + e.deltaY * 0.001), 0.55, 1.5); }, { passive: true });
    paintShop(true); money.textContent = ''; bus.emit('build:start', {}); anim(shop, [{ transform: 'translateY(110%)' }, { transform: 'translateY(-6px)', offset: 0.7 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function restore() { const r = U.engine?.rig; if (r && M?.view) r.look(M.view.pos.x, M.view.pos.z, M.view); }
  function leave() { M?.L.close(); }
  function back() { if (M.held) { drop(); return; } if (M.sel) { M.sel = null; paintTools(); return; } leave(); }

  // ---------- shelf ----------
  function paintShop(fresh) {
    const s = S(), stored = Object.keys(s.storage || {}).filter((t) => s.storage[t] > 0 && db.ITEMS[t]), list = cat === 'stored' ? stored : Object.keys(db.ITEMS).filter((t) => db.ITEMS[t].cat === cat && !db.ITEMS[t].base2).sort((a, b) => (db.ITEMS[a].unlock?.level || 1) - (db.ITEMS[b].unlock?.level || 1) || db.ITEMS[a].price - db.ITEMS[b].price), used = new Set(Object.values(db.ITEMS).map((i) => i.cat));
    fill(M.cats, [['stored', ['Put away', 'box']], ...Object.entries(ITEM_CATS).filter(([k]) => used.has(k)), ['room', ['Walls and floors', 'style']]].map(([id, [n, ic]]) => h('button', { cls: cat === id ? 's-btn-teal down on' : 's-chip', style: cat === id ? 'color:var(--cream)' : '', 'data-id': 'bc-' + id, onclick: () => { cat = id; paintShop(true); } }, icon(ic), n)));
    if (cat === 'room') { const st = s.cafe.style || {}, sw = (k, l) => Object.entries(l).map(([id, d], i) => h('button.card.s-card' + (st[k] === id || (i === 0 && (!st[k] || st[k] === 'default')) ? '-on' : ''), { 'data-id': k + id, onclick: () => { if (U.do('setStyle', k, id).ok) paintShop(); } }, U.thumbs.swatch(d), h('span.nm', d.name), h('span.ft', k === 'floor' ? 'Floor' : 'Wall'))); fill(M.shelf, sw('floor', FLOORS), sw('wall', WALLS)); }
    else fill(M.shelf, list.length ? list.map((t) => { const it = db.ITEMS[t], lk = s.level < (it.unlock?.level || 1), n = s.storage?.[t] || 0, off = it.season !== undefined && it.season !== null && it.season !== s.time.season && !n; return h('button.card.s-card' + (lk || off ? '-off' : M.held?.type === t && M.held.fresh ? '-on' : ''), { cls: lk ? 'lockd' : '', title: it.desc, 'data-id': 'it-' + t, onclick: () => (lk ? U.toast(`${it.name} arrives at level ${it.unlock.level}`, 'lock', 'info') : off ? U.toast('Only sold in its season', 'seasonal', 'info') : take(t)) }, n ? h('span.cnr.chip.s-btn-teal.down', { style: 'color:var(--cream);font-size:.78rem;padding:0 .45rem' }, 'x' + n) : null, U.thumbs.el(t), h('span.nm', it.name), h('span.ft', lk ? [icon('lock'), `Level ${it.unlock.level}`] : [icon('coin'), h('b.num', n ? 'Free' : String(U.q('itemPrice', t) ?? it.price)), icon('cozy'), h('b.num', String(it.cozy))])); }) : h('p.hand', { style: 'margin:1rem auto' }, 'Nothing in storage.'));
    if (fresh) { M.shelf.scrollLeft = 0; stagger(M.shelf.children, { step: 16 }); U.focus.set(M.shelf.querySelector('button:not(.lockd)') || M.cats.querySelector('.on')); M.cats.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  }

  // ---------- holding ----------
  /** a new piece starts where it may stand and can be seen: near `from` or the middle of the picture, clear of the panels, and not behind the player */
  function spotFor(type, rot = 0, from) {
    const W = innerWidth, H = innerHeight, d = db.ITEMS[type], y = d.wall ? 1.7 : 0.3, c = from || U.ground(W / 2, H * 0.42, d.wall ? 1.6 : 0); if (!c || !U.game.snap) return null; const me = U.game.entities?.hero, a = me && U.project(me.x, 0, me.z), b = me && U.project(me.x, 1.9, me.z), seen = new Set(); let best = null, bd = 1e9;
    for (let r = 0; r <= 8; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const q = U.game.snap(type, c.x + i, c.z + j, rot), k = q.x + '|' + q.z + '|' + q.rot; if (seen.has(k)) continue; seen.add(k); const p = U.project(q.x, y, q.z); if (!p || !U.game.canPlace(type, q.x, q.z, q.rot).ok) continue;
      const out = p.x < 60 || p.x > W - 60 || p.y < 110 || p.y > H - 190, hid = a && b && Math.abs(p.x - a.x) < 62 && p.y > b.y - 34 && p.y < a.y + 26, v = Math.hypot(q.x - c.x, q.z - c.z) + (out ? 30 : 0) + (hid ? 12 : 0); if (v < bd) { bd = v; best = { x: q.x, z: q.z, rot: q.rot }; } }
    return best;
  }
  function take(type, uid) {
    drop(true); const old = uid !== undefined ? item(uid) : null; const c = old || spotFor(type) || U.ground(innerWidth / 2, innerHeight * 0.45) || M.cur; M.held = { type, uid, fresh: !old, rot: c.rot || 0, style: old?.style || db.ITEMS[type].styles?.[0]?.id, x: c.x, z: c.z, ok: true }; M.sel = null; M.padShop = false;
    mesh(M.held); if (old) U.view?.hideItem?.(uid, true); sn(); paintTools(); bus.emit('ui:pick', {});
  }
  /** the café's own view draws the held item and the pad under it; the bare UI stage has no view, so there a plain model stands in as soon as the models are loaded */
  function mesh(H) { H.mesh = null; if (U.view || !U.engine) return; if (!models) { import('../props/models.js').then((m) => { models = m; if (M?.held && !M.held.mesh) { mesh(M.held); show(M.held); } }).catch(() => {}); return; } try { H.mesh = models.createItem(H.type, { style: H.style }); U.engine.scene.add(H.mesh); H.mesh.position.set(H.sx || H.x, 0, H.sz || H.z); } catch (e) { console.warn('[ui] ghost', H.type, e.message); } }
  function sn() { const H = M.held; if (!H) return; const q = U.game.snap?.(H.type, H.x, H.z, H.rot) || { x: Math.round(H.x), z: Math.round(H.z), rot: H.rot }; const was = H.sx + '|' + H.sz + '|' + H.rot; H.sx = q.x; H.sz = q.z; H.rot = q.rot ?? H.rot; if (was === H.sx + '|' + H.sz + '|' + H.rot) return; const c = U.game.canPlace?.(H.type, H.sx, H.sz, H.rot, H.uid) || { ok: true }; H.ok = c.ok; H.why = c.reason; show(H); verdict(); }
  /** the button and the words say the same as the pad: a spot that will not do greys out Place and gives the reason in full */
  function verdict() { const H = M?.held, w = M?.tools.querySelector('.why'), b = M?.tools.querySelector('.go'); if (!H || !w || !b) return; w.className = 'why' + (H.ok ? '' : ' s-chip no'); fill(w, H.ok ? null : icon('warn'), H.ok ? 'Looks good here' : H.why || 'Not there'); b.classList.toggle('s-btn-teal', H.ok); b.classList.toggle('s-btn-grey', !H.ok); if (H.ok) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true'); }
  function show(H) { U.view?.setBuildGhost?.({ type: H.type, style: H.style, x: H.sx, z: H.sz, rot: H.rot, ok: H.ok }); if (H.mesh) { models.unghost?.(H.mesh); models.ghostify?.(H.mesh, H.ok); } }
  function follow(e) { const p = U.ground(e.clientX, e.pointerType === 'mouse' ? e.clientY : e.clientY - 46, db.ITEMS[M.held.type].wall ? 1.6 : 0); if (p) { M.held.x = p.x; M.held.z = p.z; sn(); } }
  function drop(quiet) { const H = M?.held; if (!H) return; U.view?.setBuildGhost?.(null); if (H.mesh) U.engine?.scene.remove(H.mesh); if (H.uid) U.view?.hideItem?.(H.uid, false); M.held = null; if (!quiet) { paintTools(); paintShop(); } }
  function place() {
    const H = M.held; if (!H) return; if (!H.ok) { U.toast(H.why || 'Not there', 'warn', 'bad'); input.vibrate('bad'); return; } const r = H.fresh ? U.do('placeItem', H.type, H.sx, H.sz, H.rot, H.style) : U.do('moveItem', H.uid, H.sx, H.sz, H.rot); if (!r.ok) return; input.vibrate('good'); const again = H.fresh && ((S().storage[H.type] || 0) > 0 || S().money >= (U.q('itemPrice', H.type) || 1e9)) && !db.ITEMS[H.type].station; const { type, rot, style, x, z } = H; drop(); if (again) { take(type); Object.assign(M.held, { rot, ...(spotFor(type, rot, { x, z }) || { x, z }) }); restyle(style); sn(); }
  }
  function turn() { const H = M.held; if (H) { H.rot = (H.rot + 1) % 4; H.sx = NaN; sn(); } else if (M.sel) { const it = item(M.sel); if (it) U.do('moveItem', it.uid, it.x, it.z, (it.rot + 1) % 4); } bus.emit('ui:rotate', {}); }
  function restyle(id) { const H = M.held; if (!H) return; const l = db.ITEMS[H.type].styles || []; if (!l.length) return; H.style = id || l[(l.findIndex((q) => q.id === H.style) + 1) % l.length].id; if (H.mesh) { const p = H.mesh.position.clone(); U.engine.scene.remove(H.mesh); mesh(H); H.mesh?.position.copy(p); } H.sx = NaN; sn(); }
  function nearestItem(px, py) { let b = null, bd = 64; for (const it of S().items) { const d = db.ITEMS[it.type]; if (!d) continue; const p = U.project(it.x, d.wall ? 1.7 : Math.min(0.9, (d.h || 1) * 0.45), it.z); if (!p) continue; const k = Math.hypot(p.x - px, p.y - py) * (d.cat === 'rug' ? 1.6 : 1); if (k < bd) { bd = k; b = it; } } return b; }
  function tapAt(x, y) { const it = nearestItem(x, y); M.sel = it?.uid ?? null; paintTools(); }
  function hover(e) { if (e.pointerType === 'mouse') M.hov = nearestItem(e.clientX, e.clientY)?.uid; }

  function paintTools() {
    const H = M.held, it = M.sel ? item(M.sel) : null, T = M.tools; T.hidden = !H && !it; M.shop.hidden = !T.hidden; if (T.hidden) return; const d = db.ITEMS[H?.type || it.type], b = (label, ic, color, on, key) => btn({ label, icon: ic, color, cls: 'sm', on, key }), st = d.styles || [];
    fill(T, h('span.col', { style: 'color:var(--cream);line-height:1.05;margin:0 .5rem;max-width:15rem' }, h('b', { style: 'font-size:1.1rem' }, d.name), H ? h('small.why') : h('small', st.find((q) => q.id === it.style)?.name || `Cosy ${d.cozy}`)), H ? [b('Place', 'check', 'teal', place, 'interact'), b('Turn', 'rotate', 'cream', turn, 'rotate'), st.length > 1 ? b('Colour', 'style', 'cream', () => restyle(), 'x2') : null, b('Cancel', 'cross', 'red', () => drop(), 'back')] : [b('Move', 'move', 'teal', () => take(it.type, it.uid), 'interact'), b('Turn', 'rotate', 'cream', turn, 'rotate'), st.length > 1 ? b('Colour', 'style', 'cream', () => { const i = st.findIndex((q) => q.id === it.style); U.do('setItemStyle', it.uid, st[(i + 1) % st.length].id); paintTools(); }, 'x2') : null, b('Store', 'box', 'gold', () => { if (U.do('storeItem', it.uid).ok) { M.sel = null; paintTools(); paintShop(); } }), btn({ html: h('span.row', { style: 'gap:.3rem' }, 'Sell', U.price(U.q('sellValue', it.type) || 0)), aria: 'Sell', color: 'red', cls: 'sm', on: () => U.confirm({ title: 'Sell it?', text: `${d.name} goes for ${U.q('sellValue', it.type) || 0} coins. Storing it costs nothing, and you can put it back later.`, yes: 'Sell', icon: 'coin', on: () => { if (M && U.do('sellItem', it.uid).ok) { M.sel = null; paintTools(); paintShop(); } } }) }), h('button.btn.sq.s-btn-grey', { 'aria-label': 'Back', onclick: () => { M.sel = null; paintTools(); paintShop(); } }, icon('cross'))]);
    if (H) { T.querySelector('button').classList.add('go'); verdict(); } U.focus.set(T.querySelector('button'));
  }

  // ---------- pad and keys ----------
  function pad(inp, dt) {
    if (inp.pressed('rotate') || (inp.device === 'gamepad' && inp.pressed('x'))) { inp.consume('x'); inp.consume('rotate'); turn(); } if (inp.zoom) { M.zoom = clamp(M.zoom * (1 + inp.zoom), 0.55, 1.5); inp.zoom = 0; } inp.panX = inp.panY = 0; const st = inp.stick2; if (Math.hypot(st.x, st.y) > 0.2) { M.fx = clamp(M.fx + st.x * 9 * dt, 0, 18); M.fz = clamp(M.fz + st.y * 9 * dt, 0, 14); }
    if (M.held) { const m = inp.move; if (Math.hypot(m.x, m.z) > 0.15) { M.held.x = clamp(M.held.x + m.x * 6 * dt, 0, 18); M.held.z = clamp(M.held.z + m.z * 6 * dt, 0, 14); sn(); M.fx += (M.held.x - M.fx) * dt * 2; M.fz += (M.held.z - M.fz) * dt * 2; } if (inp.consume('interact') || inp.consume('confirm')) place(); else if (inp.consume('back')) drop(); else if (inp.consume('y') || (inp.device !== 'gamepad' && inp.consume('x'))) restyle(); inp.taps.length = 0; return true; }
    if (inp.device === 'gamepad' && !M.sel && inp.consume('y')) { const it = M.near; if (it) { M.sel = it.uid; paintTools(); } } const c = M.cats.querySelectorAll('button'); for (const [a, d] of [['tabL', -1], ['tabR', 1]]) if (inp.consume(a) && !M.sel) { const i = [...c].findIndex((q) => q.classList.contains('on')); c[(i + d + c.length) % c.length].click(); } return false;
  }

  // ---------- overlay ----------
  function update(dt) {
    if (!M) return; M.money.textContent = Math.round(S().money).toLocaleString('en-US'); M.top.querySelector('.cz b').textContent = Math.round(U.game.derived?.cozy || 0);
    // a held piece must be in sight: one that hangs on a wall past the edge of the frame pulls the view along until it shows
    if (M.held && Number.isFinite(M.held.sx)) { const H = M.held, p = U.project(H.sx, db.ITEMS[H.type].wall ? 2 : 0.4, H.sz), k = Math.min(1, dt * 2.6); if (!p || p.x < 56 || p.x > innerWidth - 56 || p.y < 104 || p.y > innerHeight - 170) { M.fx = clamp(M.fx + (H.sx - M.fx) * k, 0, 18); M.fz = clamp(M.fz + (H.sz - 1.2 - M.fz) * k, -4, 14); } }
    const r = U.engine?.rig; if (r) r.look(M.fx, M.fz + 1.2, { dist: 19 * M.zoom, pitch: 0.86, yaw: 0.5 });
    const H = M.held; if (H?.mesh) { const w = db.ITEMS[H.type].wall; H.mesh.position.x += (H.sx - H.mesh.position.x) * Math.min(1, dt * 22); H.mesh.position.z += (H.sz - H.mesh.position.z) * Math.min(1, dt * 22); H.mesh.position.y = w ? 0 : 0.06; H.mesh.rotation.y = ((w ? (H.rot ? 1 : 0) : -H.rot) * Math.PI) / 2; if (!w) H.mesh.rotation.y = (H.rot * Math.PI) / 2; }
    let o = ''; const P = (x, z) => { const q = U.project(x, 0.02, z); return q ? `${q.x.toFixed(1)} ${q.y.toFixed(1)}` : null; }, quad = (x0, z0, x1, z1) => { const p = [P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)]; return p.includes(null) ? '' : `M${p.join('L')}z`; };
    for (const [k, [x0, z0, x1, z1]] of Object.entries(ZONE)) { if (U.view || !S().zones[k]) continue; let g = ''; for (let x = x0; x <= x1; x++) { const a = P(x, z0), b = P(x, z1); if (a && b) g += `M${a}L${b}`; } for (let z = z0; z <= z1; z++) { const a = P(x0, z), b = P(x1, z); if (a && b) g += `M${a}L${b}`; } o += `<path d="${g}" stroke="#fff3c8" stroke-width="1.4" stroke-dasharray="2 5" stroke-linecap="round" opacity="${H ? 0.75 : 0.4}" fill="none"/>`; }
    // a chosen piece gets four brass corners on the floor around it: nothing is ever painted across the furniture itself
    const corners = (type, x, z, rot, col = '#ffd24a') => {
      const d = db.ITEMS[type], w = d.size[0] / 2 + 0.1; let C; if (d.wall) C = (rot ? [[0, 1, z - w], [0, 1, z + w], [0, 2.4, z + w], [0, 2.4, z - w]] : [[x - w, 1, 0], [x + w, 1, 0], [x + w, 2.4, 0], [x - w, 2.4, 0]]); else { const [fw, fd] = foot(type, rot), a = fw / 2 + 0.12, e = fd / 2 + 0.12; C = [[x - a, 0.02, z - e], [x + a, 0.02, z - e], [x + a, 0.02, z + e], [x - a, 0.02, z + e]]; }
      const q = C.map((k) => U.project(...k)); if (q.includes(null)) return ''; const p = (a, e) => { const L = Math.hypot(e.x - a.x, e.y - a.y) || 1, k = Math.min(0.32, 16 / L); return `${(a.x + (e.x - a.x) * k).toFixed(1)} ${(a.y + (e.y - a.y) * k).toFixed(1)}`; }, path = q.map((c, i) => `M${p(c, q[(i + 3) % 4])}L${c.x.toFixed(1)} ${c.y.toFixed(1)}L${p(c, q[(i + 1) % 4])}`).join('');
      return `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${path}" stroke="#3b2119" stroke-width="8.5"/><path d="${path}" stroke="${col}" stroke-width="4.4"/></g>`;
    };
    if (!H) { const c = U.ground(innerWidth / 2, innerHeight * 0.4); M.near = input.device === 'gamepad' && c ? nearestItem(innerWidth / 2, innerHeight * 0.4) : null; const it = item(M.sel ?? M.near?.uid ?? M.hov); if (it) o += corners(it.type, it.x, it.z, it.rot); }
    else if (db.ITEMS[H.type].wall && Number.isFinite(H.sx)) o += corners(H.type, H.sx, H.sz, H.rot, H.ok ? '#9fe08a' : '#ff8a6b'); // the view's pad lies on the floor, so a wall piece gets its corners on the wall
    M.svg.innerHTML = o;
  }
  bus.on('state:replaced', () => { if (M) leave(); }); void cap;
  return { enter, leave, update, get active() { return !!M; }, take: (t) => take(t), select: (uid) => { M.sel = uid; paintTools(); } };
}
