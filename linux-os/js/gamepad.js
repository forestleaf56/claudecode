/* Cirrus Linux — game controller support and on-screen keyboard.
   Left stick: mouse pointer · Right stick: scroll · RB: left click (hold to drag) · RT: right click
   X: on-screen keyboard · A: Enter · B: Esc · D-pad: arrow keys · Start: app menu · Back/View: overview · LB: switch window
   The on-screen keyboard also works with touch and mouse (tray button). */
(function () {
  'use strict';
  const gl = OS.glyph, esc = OS.esc;
  const PID = 7777; // pointerId used for controller clicks
  const S = () => OS.settings;
  const DEF = { gamepad: true, gpSpeed: 5, gpInvertScroll: false, gpAutoKeyboard: true, vkbdButton: true };
  Object.keys(DEF).forEach((k) => { if (OS.settings[k] === undefined) OS.settings[k] = DEF[k]; });

  /* ---- let synthetic pointers use pointer capture (apps call setPointerCapture(e.pointerId)) ---- */
  let captureEl = null;
  const origSet = Element.prototype.setPointerCapture, origRel = Element.prototype.releasePointerCapture, origHas = Element.prototype.hasPointerCapture;
  Element.prototype.setPointerCapture = function (id) { if (id === PID) { captureEl = this; return; } try { return origSet.call(this, id); } catch (e) {} };
  Element.prototype.releasePointerCapture = function (id) { if (id === PID) { if (captureEl === this) captureEl = null; return; } try { return origRel.call(this, id); } catch (e) {} };
  Element.prototype.hasPointerCapture = function (id) { return id === PID ? captureEl === this : origHas.call(this, id); };

  /* ======================= virtual pointer ======================= */
  let cur = null, x = innerWidth / 2, y = innerHeight / 2, shown = false, hideT = null, downEl = null, downAt = null, rDown = false;
  function cursorEl() {
    if (cur) return cur;
    cur = OS.el(`<div id="gp-cursor" hidden><svg viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6 1.1 3.9 6.6-2.6 1.5-3.9-6.7L5 21z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg><i></i></div>`);
    document.body.appendChild(cur); return cur;
  }
  function show() { const c = cursorEl(); if (!shown) { c.hidden = false; shown = true; document.body.classList.add('gp-active'); } clearTimeout(hideT); hideT = setTimeout(hide, 8000); }
  function hide() { if (cur) cur.hidden = true; shown = false; document.body.classList.remove('gp-active'); }
  document.addEventListener('mousemove', (e) => { if (e.isTrusted && shown) { x = e.clientX; y = e.clientY; hide(); } }, true);
  const place = () => { const c = cursorEl(); c.style.transform = `translate(${x}px, ${y}px)`; };
  const under = () => { const c = cursorEl(); const v = c.style.visibility; c.style.visibility = 'hidden'; const el = document.elementFromPoint(x, y); c.style.visibility = v; return el || document.body; };
  const pev = (type, target, button, buttons, extra = {}) => {
    const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, screenX: x, screenY: y, button, buttons, view: window, ...extra };
    if (type.startsWith('pointer')) target.dispatchEvent(new PointerEvent(type, { ...init, pointerId: PID, pointerType: 'mouse', isPrimary: true, width: 1, height: 1, pressure: buttons ? 0.5 : 0 }));
    else target.dispatchEvent(new MouseEvent(type, init));
  };
  let hoverEl = null;
  function move(dx, dy) {
    x = Math.max(0, Math.min(innerWidth - 2, x + dx)); y = Math.max(0, Math.min(innerHeight - 2, y + dy)); place(); show();
    const t = captureEl || under(); const btns = downEl ? 1 : 0;
    if (!captureEl && t !== hoverEl) { if (hoverEl) { pev('pointerout', hoverEl, -1, btns); pev('mouseout', hoverEl, 0, btns); } pev('pointerover', t, -1, btns); pev('mouseover', t, 0, btns); hoverEl = t; }
    pev('pointermove', t, -1, btns, { movementX: dx, movementY: dy }); pev('mousemove', t, 0, btns, { movementX: dx, movementY: dy });
  }
  const focusable = (el) => el && el.closest && el.closest('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]), textarea, select, [contenteditable=""], [contenteditable="true"], [tabindex]');
  const isText = (el) => el && ((el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|color|file)$/.test(el.type)) || el.tagName === 'TEXTAREA' || el.isContentEditable);
  function leftDown() {
    const t = under(); downEl = t; downAt = [x, y]; captureEl = null;
    if (!t.closest('#vkbd')) { const f = focusable(t); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); else if (!f && document.activeElement && document.activeElement !== document.body && !t.closest('.dlg')) document.activeElement.blur?.(); }
    pev('pointerdown', t, 0, 1); pev('mousedown', t, 0, 1); cursorEl().classList.add('down');
  }
  function leftUp() {
    const t = captureEl || under(); const start = downEl; pev('pointerup', t, 0, 0); pev('mouseup', t, 0, 0); cursorEl().classList.remove('down');
    const moved = downAt && Math.hypot(x - downAt[0], y - downAt[1]) > 12;
    const after = under();
    if (!moved && start && (after === start || start.contains(after) || after.contains(start))) {
      pev('click', after, 0, 0);
      if (OS.settings.gpAutoKeyboard && isText(focusable(after)) && !after.closest('#vkbd') && !vkbd.visible) vkbd.openKb();
    }
    if (captureEl) { pev('lostpointercapture', captureEl, 0, 0); captureEl = null; }
    downEl = null; downAt = null;
  }
  function rightClick() { const t = under(); pev('pointerdown', t, 2, 2); pev('mousedown', t, 2, 2); pev('pointerup', t, 2, 0); pev('mouseup', t, 2, 0); pev('contextmenu', t, 2, 0); }
  function scroll(dx, dy) {
    let el = under(); const t = el;
    t.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x, clientY: y, deltaX: dx, deltaY: dy, deltaMode: 0 }));
    while (el && el !== document.documentElement) { const cs = getComputedStyle(el); if ((/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) || (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1)) { el.scrollBy(dx, dy); return; } el = el.parentElement; }
  }

  /* ======================= keys ======================= */
  const KEYCODE = { Enter: 13, Escape: 27, Backspace: 8, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ' ': 32, Delete: 46, Home: 36, End: 35 };
  function sendKey(key, opts = {}) {
    const t = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.querySelector('.win.focused .win-body') || document.body;
    const code = key.length === 1 ? (/[a-z]/i.test(key) ? 'Key' + key.toUpperCase() : /\d/.test(key) ? 'Digit' + key : key === ' ' ? 'Space' : '') : key;
    const init = { key, code, keyCode: KEYCODE[key] || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0), which: KEYCODE[key] || 0, bubbles: true, cancelable: true, composed: true, ctrlKey: !!opts.ctrl, shiftKey: !!opts.shift, altKey: !!opts.alt };
    const ok = t.dispatchEvent(new KeyboardEvent('keydown', init));
    if (ok && !opts.ctrl && !opts.alt) {
      if (key.length === 1) insertText(t, key);
      else if (key === 'Backspace') editKey(t, 'back');
      else if (key === 'Delete') editKey(t, 'del');
      else if (key === 'Enter' && t.tagName === 'TEXTAREA') insertText(t, '\n');
      else if (key === 'Enter' && t.isContentEditable) document.execCommand('insertParagraph');
      else if (key === 'Enter' && t.tagName === 'INPUT' && t.form) { const f = t.form; if (f.requestSubmit) f.requestSubmit(); }
      else if ((key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') && isText(t) && !t.isContentEditable) { const p = t.selectionStart ?? 0, n = t.value.length; const np = key === 'Home' ? 0 : key === 'End' ? n : Math.max(0, Math.min(n, p + (key === 'ArrowLeft' ? -1 : 1))); t.setSelectionRange(np, np); }
    }
    t.dispatchEvent(new KeyboardEvent('keyup', init));
  }
  function insertText(t, s) {
    if (t.isContentEditable) { document.execCommand('insertText', false, s); return; }
    if (!isText(t)) return;
    const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a;
    if (t.maxLength > 0 && t.value.length - (b - a) + s.length > t.maxLength) return;
    t.setRangeText(s, a, b, 'end');
    t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: s }));
  }
  function editKey(t, kind) {
    if (t.isContentEditable) { document.execCommand(kind === 'back' ? 'delete' : 'forwardDelete'); return; }
    if (!isText(t)) return;
    let a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a;
    if (a === b) { if (kind === 'back') { if (!a) return; a--; } else { if (b >= t.value.length) return; b++; } }
    t.setRangeText('', a, b, 'end');
    t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: kind === 'back' ? 'deleteContentBackward' : 'deleteContentForward' }));
  }

  /* ======================= on-screen keyboard ======================= */
  const LAYOUTS = {
    abc: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '⌫'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '⏎'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '⇧'], ['?123', 'Tab', 'space', '←', '→', 'Esc', '⌨']],
    sym: [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫'], ['-', '/', ':', ';', '(', ')', '$', '&', '@', '⏎'], ['#+=', '"', "'", '?', '!', '_', '*', '%', '=', '+', '|'], ['abc', 'Tab', 'space', '←', '→', 'Esc', '⌨']],
    more: [['[', ']', '{', '}', '#', '^', '~', '`', '\\', '<', '⌫'], ['>', '€', '£', '¥', '•', '°', '§', '…', '·', '⏎'], ['?123', '¿', '¡', '©', '®', '™', '÷', '×', '±', '≠', '√'], ['abc', 'Tab', 'space', '←', '→', 'Esc', '⌨']],
  };
  const vkbd = (OS.vkbd = { el: null, layer: 'abc', shift: 0, sel: [1, 4], visible: false });
  vkbd.render = () => {
    const rows = LAYOUTS[vkbd.layer];
    vkbd.el.querySelector('.vk-keys').innerHTML = rows.map((r, ri) => `<div class="vk-row">${r.map((k, ci) => { const label = k.length === 1 && vkbd.shift ? k.toUpperCase() : k; const cls = k === 'space' ? 'wide' : ['⌫', '⏎', '⇧', '?123', 'abc', '#+=', 'Tab', 'Esc', '⌨'].includes(k) ? 'mod' : ''; return `<button type="button" class="vk ${cls} ${k === '⇧' && vkbd.shift ? 'on' : ''} ${k === '⇧' && vkbd.shift === 2 ? 'lock' : ''} ${vkbd.sel[0] === ri && vkbd.sel[1] === ci ? 'sel' : ''}" data-r="${ri}" data-c="${ci}">${k === '⌨' ? gl('down') : k === 'space' ? '␣' : esc(label)}</button>`; }).join('')}</div>`).join('');
  };
  vkbd.press = (k) => {
    if (k === '⇧') { vkbd.shift = vkbd.shift === 0 ? 1 : vkbd.shift === 1 ? 2 : 0; vkbd.render(); return; }
    if (k === '?123') { vkbd.layer = 'sym'; vkbd.render(); return; } if (k === 'abc') { vkbd.layer = 'abc'; vkbd.render(); return; } if (k === '#+=') { vkbd.layer = 'more'; vkbd.render(); return; }
    if (k === '⌨') return vkbd.close();
    const map = { '⌫': 'Backspace', '⏎': 'Enter', space: ' ', '←': 'ArrowLeft', '→': 'ArrowRight', Tab: 'Tab', Esc: 'Escape' };
    let key = map[k] || k; if (key.length === 1 && vkbd.shift) key = key.toUpperCase();
    sendKey(key); OS.sound && OS.settings.vkbdClick !== false && OS.sound('click');
    if (key.length === 1 && vkbd.shift === 1) { vkbd.shift = 0; vkbd.render(); }
  };
  vkbd.build = () => {
    if (vkbd.el) return vkbd.el;
    vkbd.el = OS.el(`<div id="vkbd" hidden><div class="vk-bar"><span>${gl('keyboard')} Keyboard</span><span class="vk-hint"></span><span class="spacer"></span><button type="button" class="ibtn" data-a="x" title="Close">${gl('x')}</button></div><div class="vk-keys"></div></div>`);
    document.body.appendChild(vkbd.el);
    // keep focus in the app while tapping keys
    vkbd.el.addEventListener('mousedown', (e) => e.preventDefault()); vkbd.el.addEventListener('pointerdown', (e) => { if (e.isTrusted) e.preventDefault(); });
    vkbd.el.addEventListener('click', (e) => { const b = e.target.closest('.vk'); if (b) { vkbd.sel = [+b.dataset.r, +b.dataset.c]; vkbd.press(LAYOUTS[vkbd.layer][+b.dataset.r][+b.dataset.c]); } if (e.target.closest('[data-a=x]')) vkbd.close(); });
    vkbd.render(); return vkbd.el;
  };
  vkbd.toggle = () => (vkbd.visible ? vkbd.close() : vkbd.openKb());
  vkbd.openKb = () => { vkbd.build(); vkbd.el.hidden = false; vkbd.visible = true; document.body.classList.add('vkbd-open'); vkbd.el.querySelector('.vk-hint').textContent = padActive ? 'D-pad: move · A: press · B: ⌫ · Y: space · X: close' : ''; vkbd.render(); OS.emit('vkbd', true); };
  vkbd.close = () => { if (!vkbd.el) return; vkbd.el.hidden = true; vkbd.visible = false; document.body.classList.remove('vkbd-open'); OS.emit('vkbd', false); };
  const api = { show: vkbd.openKb, hide: vkbd.close, toggle: vkbd.toggle, get visible() { return vkbd.visible; }, press: (k) => vkbd.press(k), sendKey };
  OS.keyboard = api;

  function vkMove(dr, dc) {
    const rows = LAYOUTS[vkbd.layer]; let [r, c] = vkbd.sel;
    if (dr) { const frac = (c + 0.5) / rows[r].length; r = (r + dr + rows.length) % rows.length; c = Math.min(rows[r].length - 1, Math.floor(frac * rows[r].length)); }
    if (dc) c = (c + dc + rows[r].length) % rows[r].length;
    vkbd.sel = [r, c]; vkbd.render();
  }

  /* ======================= controller polling ======================= */
  let padActive = false, raf = null; const prev = {}; const repeat = {};
  const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, HOME: 16 };
  const pressed = (gp, i) => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > 0.5); };
  function edge(id, i, now) { const k = id + ':' + i; const was = prev[k]; prev[k] = now; return now && !was ? 'down' : !now && was ? 'up' : null; }
  function held(id, i, now, t) { const k = id + ':' + i; if (!now) { delete repeat[k]; return false; } if (!repeat[k]) { repeat[k] = t + 380; return true; } if (t >= repeat[k]) { repeat[k] = t + 70; return true; } return false; }
  function onButton(name, gp, t) {
    if (name === 'RB') { leftDown(); return; }
    if (name === 'RT') { rightClick(); return; }
    if (name === 'X') { vkbd.toggle(); return; }
    if (vkbd.visible) {
      if (name === 'A') { const [r, c] = vkbd.sel; vkbd.press(LAYOUTS[vkbd.layer][r][c]); return; }
      if (name === 'B') { vkbd.press('⌫'); return; }
      if (name === 'Y') { vkbd.press('space'); return; }
      if (name === 'LB') { vkbd.press('⇧'); return; }
      if (name === 'START') { vkbd.press('⏎'); return; }
    }
    if (name === 'A') sendKey('Enter');
    else if (name === 'B') sendKey('Escape');
    else if (name === 'Y') sendKey(' ');
    else if (name === 'START') document.getElementById('start-btn')?.click();
    else if (name === 'BACK') document.getElementById('ov-btn')?.click();
    else if (name === 'LB') { const ws = OS.wm.wins || []; const vis = ws.filter((w) => !w.min); if (vis.length > 1) { const i = vis.indexOf(OS.wm.active); OS.wm.focus(vis[(i + 1) % vis.length]); } }
  }
  function poll(t) {
    raf = requestAnimationFrame(poll);
    if (!OS.settings.gamepad) return;
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    if (!pads.length) return;
    for (const gp of pads) {
      const id = gp.index; const ax = gp.axes;
      const dz = (v) => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);
      const lx = dz(ax[0] || 0), ly = dz(ax[1] || 0), rx = dz(ax[2] || 0), ry = dz(ax[3] || 0);
      if (lx || ly) { const mag = Math.min(1, Math.hypot(lx, ly)); const sp = OS.settings.gpSpeed * 2.6 * (0.25 + mag * mag * 1.6); move(lx / (mag || 1) * mag * sp, ly / (mag || 1) * mag * sp); padActive = true; }
      if (rx || ry) { const inv = OS.settings.gpInvertScroll ? -1 : 1; scroll(rx * 22 * inv, ry * 22 * inv); }
      for (const [name, i] of Object.entries(BTN)) {
        const now = pressed(gp, i); const e = edge(id, i, now);
        if (e) { padActive = true; show(); }
        if (name === 'RB' && e === 'up') leftUp();
        if (e === 'down' && !['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(name)) onButton(name, gp, t);
        if (['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(name) && held(id, i, now, t)) {
          if (vkbd.visible) vkMove(name === 'UP' ? -1 : name === 'DOWN' ? 1 : 0, name === 'LEFT' ? -1 : name === 'RIGHT' ? 1 : 0);
          else sendKey({ UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' }[name]);
        }
      }
    }
  }
  const startPolling = () => { if (!raf) raf = requestAnimationFrame(poll); };
  window.addEventListener('gamepadconnected', (e) => { startPolling(); if (OS.settings.gamepad) { x = innerWidth / 2; y = innerHeight / 2; place(); show(); OS.notify('Controller connected', `${(e.gamepad.id || 'Gamepad').replace(/\s*\(.*\)\s*/, '')} — left stick moves the pointer, RB clicks, RT right-clicks, X opens the keyboard.`, { icon: 'gamepad', app: 'settings', onclick: () => OS.wm.open('settings', { page: 'controllers' }) }); } OS.emit('gamepads'); });
  window.addEventListener('gamepaddisconnected', (e) => { OS.notify('Controller disconnected', e.gamepad.id || '', { icon: 'gamepad' }); hide(); OS.emit('gamepads'); });
  if (navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) startPolling();
  OS.gamepad = { move, leftDown, leftUp, rightClick, scroll, pos: () => [x, y] };

  /* ======================= tray button & settings ======================= */
  function trayBtn() {
    const tray = document.getElementById('tray'); if (!tray) return;
    let b = document.getElementById('vkbd-btn');
    if (!OS.settings.vkbdButton) { b && b.remove(); return; }
    if (!b) { b = OS.el(`<button class="pbtn" id="vkbd-btn" title="On-screen keyboard">${gl('keyboard')}</button>`); b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('pointerdown', (e) => { if (e.isTrusted) e.preventDefault(); }); b.onclick = (e) => { e.stopPropagation(); vkbd.toggle(); }; tray.insertBefore(b, tray.firstChild); }
  }
  OS.on('settings', (k) => { if (k === 'vkbdButton') trayBtn(); });
  const initTray = () => (document.getElementById('tray') ? trayBtn() : setTimeout(initTray, 300)); initTray();

  OS.settingsExtra = OS.settingsExtra || [];
  OS.settingsExtra.push({
    id: 'controllers', label: 'Controllers & keyboard', icon: 'gamepad', after: 'accessibility',
    html: ({ row, sw }) => {
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      return `<div class="set-group">
        ${row('Game controller support', 'Use a gamepad or joystick as a mouse', sw('gamepad'))}
        ${row('Pointer speed', String(OS.settings.gpSpeed), `<input type="range" min="1" max="10" value="${OS.settings.gpSpeed}" data-range="gpSpeed" style="width:180px">`)}
        ${row('Invert scrolling', 'Right stick scroll direction', sw('gpInvertScroll'))}
        ${row('Open keyboard for text fields', 'When you click a text box with the controller', sw('gpAutoKeyboard'))}
        ${row('Keyboard button in the panel', 'Show the on-screen keyboard button', sw('vkbdButton'))}
      </div>
      <div class="set-gtitle">Connected controllers</div>
      <div class="set-group gp-list">${pads.length ? pads.map((p) => `<div class="set-row"><div class="lab"><b>${gl('gamepad')} ${esc(p.id)}</b><small>${p.mapping === 'standard' ? 'Standard layout' : 'Non-standard layout'} · ${p.buttons.length} buttons · ${p.axes.length} axes</small></div></div>`).join('') : `<div class="set-row"><div class="lab"><b>No controller detected</b><small>Connect a controller (USB or Bluetooth) and press any button.</small></div></div>`}</div>
      <div class="set-gtitle">Buttons</div>
      <div class="set-group gp-map">${[['Left stick', 'Move the pointer'], ['Right stick', 'Scroll'], ['RB', 'Left click (hold to drag)'], ['RT', 'Right click'], ['X', 'Show / hide the on-screen keyboard'], ['A', 'Enter (on the keyboard: press key)'], ['B', 'Esc (on the keyboard: backspace)'], ['Y', 'Space'], ['D-pad', 'Arrow keys (on the keyboard: move between keys)'], ['LB', 'Switch window (on the keyboard: shift)'], ['Start', 'App menu'], ['Back / View', 'Overview']].map(([k, v]) => `<div class="set-row"><span class="gp-key">${esc(k)}</span><div class="lab"><small>${esc(v)}</small></div></div>`).join('')}</div>
      <div class="set-group"><div class="set-row"><div class="lab"><b>On-screen keyboard</b><small>Works with touch, mouse and controllers</small></div><button class="btn sm" data-a="kb">${gl('keyboard')}Open keyboard</button></div></div>`;
    },
    bind(main, render) { main.querySelector('[data-a=kb]').onclick = () => vkbd.openKb(); const off = OS.on('gamepads', () => { if (main.isConnected) render(); else off && off(); }); },
  });
})();
