/* Cirrus Linux — game controller support, on-screen keyboard and touch focus guard.
   Left stick: mouse pointer · Right stick: scroll · RB: left click (hold to drag) · RT: right click
   X: on-screen keyboard · A: Enter · B: Esc · Y: Space · D-pad: arrow keys · LB: switch window
   Start: app menu · Back/View: overview. The on-screen keyboard also works with touch and mouse (panel button). */
(function () {
  'use strict';
  const gl = OS.glyph, esc = OS.esc;
  const PID = 7777; // pointerId used for controller clicks
  const DEF = { gamepad: true, gpSpeed: 5, gpInvertScroll: false, gpAutoKeyboard: true, vkbdButton: true };
  Object.keys(DEF).forEach((k) => { if (OS.settings[k] === undefined) OS.settings[k] = DEF[k]; });
  const padConnected = () => !!OS.settings.gamepad && !!navigator.getGamepads && [...navigator.getGamepads()].some((g) => g && g.connected !== false);
  const isText = (el) => !!el && !el.readOnly && !el.disabled && ((el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|reset|color|file|image|hidden)$/.test(el.type)) || el.tagName === 'TEXTAREA' || el.isContentEditable);

  /* ======================= touch focus guard =======================
     On phones, focusing a text field opens the system keyboard. Apps focus their inputs when they open, so only allow
     programmatic focus of text fields right after the user tapped inside the same window or dialog. */
  let lastTap = { t: 0, el: null }, gpFocus = false;
  const noteTap = (e) => { if (e.isTrusted && e.pointerType !== 'mouse') lastTap = { t: Date.now(), el: e.target }; };
  document.addEventListener('pointerdown', noteTap, true);
  const ZONE = '.win, .dlg, #lock, #oobe, .bz-dood-ov, #quick, #vkbd';
  function userWantsFocus(el) {
    const a = lastTap.el; if (!a || Date.now() - lastTap.t > 1500) return false;
    if (a === el || (a.isConnected && (el.contains(a) || (a.contains && a.contains(el))))) return true;
    const z1 = el.closest && el.closest(ZONE), z2 = a.isConnected && a.closest && a.closest(ZONE);
    return !!z1 && z1 === z2;
  }
  const origFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (opts) {
    if (!gpFocus && OS.isTouch && OS.isTouch() && isText(this) && document.activeElement !== this && !userWantsFocus(this)) return;
    return origFocus.call(this, opts);
  };
  // focus a field from the controller: no system keyboard (the on-screen one is used instead)
  function gpFocusEl(el) {
    if (!el) return;
    const touch = OS.isTouch && OS.isTouch() && isText(el);
    if (el.ownerDocument.activeElement === el) {
      // already focused (e.g. tapped earlier): the phone's input method is attached and keeps its own copy of the
      // text, which it may write back over what the controller typed. Re-focus with the input method switched off.
      if (touch && el.getAttribute('inputmode') !== 'none') { el.setAttribute('inputmode', 'none'); el.addEventListener('blur', () => el.removeAttribute('inputmode'), { once: true }); gpFocus = true; try { el.blur(); el.focus({ preventScroll: true }); } finally { gpFocus = false; } }
      return;
    }
    if (touch && !el.hasAttribute('inputmode')) { el.setAttribute('inputmode', 'none'); el.addEventListener('blur', () => el.removeAttribute('inputmode'), { once: true }); }
    gpFocus = true; try { el.focus({ preventScroll: true }); } finally { gpFocus = false; }
  }
  // remember what the on-screen keyboard typed into password fields; typing on a real keyboard resets it
  document.addEventListener('input', (e) => {
    const t = e.target; if (!e.isTrusted || !t || t._vkVal === undefined) return;
    // while the controller owns the field the system keyboard is off, so this is the input method writing back its stale copy: undo it
    if (t.getAttribute('inputmode') === 'none' && padActive) { const v = t._vkVal; setTimeout(() => { if (t.value !== v) { t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); } }, 0); return; }
    t._vkVal = undefined; // the user typed with a real keyboard
  }, true);

  /* ---- let synthetic pointers use pointer capture (apps call setPointerCapture(e.pointerId)) ---- */
  let captureEl = null;
  const origSet = Element.prototype.setPointerCapture, origRel = Element.prototype.releasePointerCapture, origHas = Element.prototype.hasPointerCapture;
  Element.prototype.setPointerCapture = function (id) { if (id === PID) { captureEl = this; return; } try { return origSet.call(this, id); } catch (e) {} };
  Element.prototype.releasePointerCapture = function (id) { if (id === PID) { if (captureEl === this) captureEl = null; return; } try { return origRel.call(this, id); } catch (e) {} };
  Element.prototype.hasPointerCapture = function (id) { return id === PID ? captureEl === this : origHas.call(this, id); };

  /* ======================= virtual pointer ======================= */
  let cur = null, x = innerWidth / 2, y = innerHeight / 2, shown = false, hideT = null, downEl = null, downAt = null, rangeEl = null, lastClick = null, padActive = false;
  function cursorEl() {
    if (cur && cur.isConnected) return cur;
    cur = OS.el(`<div id="gp-cursor" hidden><svg viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6 1.1 3.9 6.6-2.6 1.5-3.9-6.7L5 21z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg><i></i></div>`);
    document.body.appendChild(cur); return cur;
  }
  function show() { const c = cursorEl(); if (!shown) { c.hidden = false; shown = true; document.body.classList.add('gp-active'); place(); } clearTimeout(hideT); hideT = setTimeout(hide, 10000); }
  function hide() { if (cur) cur.hidden = true; shown = false; document.body.classList.remove('gp-active'); }
  document.addEventListener('mousemove', (e) => { if (e.isTrusted && shown) { x = e.clientX; y = e.clientY; hide(); } }, true);
  const place = () => { cursorEl().style.transform = `translate(${x}px, ${y}px)`; };
  // element under the pointer, looking inside same-origin frames (Browser start/search pages, code previews…)
  function hit() {
    const c = cursorEl(); const v = c.style.visibility; c.style.visibility = 'hidden';
    let el = document.elementFromPoint(x, y) || document.body, ox = 0, oy = 0;
    c.style.visibility = v;
    for (let depth = 0; el && el.tagName === 'IFRAME' && depth < 3; depth++) {
      let doc = null; try { doc = el.contentDocument; } catch (e) {}
      if (!doc || !doc.documentElement) break;
      const r = el.getBoundingClientRect(); ox += r.left + el.clientLeft; oy += r.top + el.clientTop;
      const inner = doc.elementFromPoint(x - ox, y - oy); if (!inner) break; el = inner;
    }
    return { el, ox, oy };
  }
  const under = () => hit().el;
  let frameOff = { ox: 0, oy: 0 };
  const pev = (type, target, button, buttons, extra = {}) => {
    const off = target.ownerDocument === document ? { ox: 0, oy: 0 } : frameOff;
    const view = target.ownerDocument.defaultView || window;
    const cx = x - off.ox, cy = y - off.oy;
    const init = { bubbles: true, cancelable: true, composed: true, clientX: cx, clientY: cy, screenX: x, screenY: y, button, buttons, view, detail: extra.detail || 1, ...extra };
    const PE = view.PointerEvent || PointerEvent, ME = view.MouseEvent || MouseEvent;
    if (type.startsWith('pointer') || type.endsWith('pointercapture')) target.dispatchEvent(new PE(type, { ...init, pointerId: PID, pointerType: 'mouse', isPrimary: true, width: 1, height: 1, pressure: buttons ? 0.5 : 0 }));
    else target.dispatchEvent(new ME(type, init));
  };
  let hoverEl = null;
  function move(dx, dy) {
    x = Math.max(0, Math.min(innerWidth - 2, x + dx)); y = Math.max(0, Math.min(innerHeight - 2, y + dy)); place(); show();
    if (rangeEl) { setRange(rangeEl, false); return; }
    const h = hit(); frameOff = h; const t = captureEl || h.el; const btns = downEl ? 1 : 0;
    if (!captureEl && t !== hoverEl) { if (hoverEl && hoverEl.isConnected) { pev('pointerout', hoverEl, -1, btns); pev('mouseout', hoverEl, 0, btns); pev('pointerleave', hoverEl, -1, btns, { bubbles: false }); } pev('pointerover', t, -1, btns); pev('mouseover', t, 0, btns); pev('pointerenter', t, -1, btns, { bubbles: false }); hoverEl = t; }
    pev('pointermove', t, -1, btns, { movementX: dx, movementY: dy }); pev('mousemove', t, 0, btns, { movementX: dx, movementY: dy });
  }
  const focusTarget = (el) => el && el.closest && el.closest('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]), textarea, select, [contenteditable=""], [contenteditable="true"], [tabindex]');
  // range sliders can't be dragged with synthetic events: set their value from the pointer position
  // apps may re-render while a slider is dragged: find the replacement element with the same attributes
  const sig = (el) => el.tagName + [...el.attributes].filter((a) => /^(data-|name$|id$|min$|max$|step$)/.test(a.name)).map((a) => a.name + '=' + a.value).join('|');
  function reacquire(el) {
    if (el.isConnected) return el; const want = el._gpSig; const doc = el._gpDoc || document;
    return [...doc.querySelectorAll('input[type=range]')].find((r) => sig(r) === want) || null;
  }
  function setRange(el0, final) {
    const el = reacquire(el0); if (!el) return; rangeEl = el; el._gpSig = el0._gpSig || sig(el); el._gpDoc = el0._gpDoc || el.ownerDocument;
    const r = el.getBoundingClientRect(), off = el.ownerDocument === document ? { ox: 0, oy: 0 } : frameOff;
    const vert = r.height > r.width * 1.5; const f = vert ? 1 - (y - off.oy - r.top) / r.height : (x - off.ox - r.left) / r.width;
    const min = +el.min || 0, max = el.max === '' ? 100 : +el.max, step = el.step === 'any' ? 0 : +el.step || 1;
    let v = min + Math.max(0, Math.min(1, f)) * (max - min); if (step) v = Math.round((v - min) / step) * step + min;
    const s = String(+v.toFixed(6)); if (el.value !== s) { el.value = s; el.dispatchEvent(new Event('input', { bubbles: true })); }
    if (final) el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  // native <select> menus can't be opened by script: show our own picker
  function pickSelect(sel) {
    const opts = [...sel.options].filter((o) => !o.hidden);
    const r = sel.getBoundingClientRect(), off = sel.ownerDocument === document ? { ox: 0, oy: 0 } : frameOff;
    OS.menu(r.left + off.ox, r.bottom + off.oy + 2, opts.map((o) => ({ label: (o.selected ? '✓ ' : '   ') + o.textContent.trim(), disabled: o.disabled, action: () => { sel.value = o.value; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } })));
  }
  function leftDown() {
    const h = hit(); frameOff = h; const t = h.el; downEl = t; downAt = [x, y]; captureEl = null;
    if (t.tagName === 'INPUT' && t.type === 'range' && !t.disabled) { rangeEl = t; t._gpSig = sig(t); t._gpDoc = t.ownerDocument; gpFocusEl(t); setRange(t, false); cursorEl().classList.add('down'); return; }
    if (!t.closest('#vkbd')) {
      const f = focusTarget(t);
      if (f && f.tagName !== 'SELECT') gpFocusEl(f);
      else if (!f) { const ae = t.ownerDocument.activeElement; if (ae && ae !== t.ownerDocument.body && !t.closest('.dlg') && !ae.contains(t)) ae.blur && ae.blur(); }
    }
    pev('pointerdown', t, 0, 1); pev('mousedown', t, 0, 1); cursorEl().classList.add('down');
  }
  function leftUp() {
    cursorEl().classList.remove('down');
    if (rangeEl) { setRange(rangeEl, true); rangeEl = null; downEl = null; return; }
    const h = hit(); frameOff = h; const t = captureEl || h.el; const start = downEl;
    pev('pointerup', t, 0, 0); pev('mouseup', t, 0, 0);
    const moved = downAt && Math.hypot(x - downAt[0], y - downAt[1]) > 12;
    const after = h.el;
    if (!moved && start && start.isConnected && (after === start || start.contains(after) || after.contains(start))) {
      const now = Date.now(); const dbl = lastClick && now - lastClick.t < 450 && Math.hypot(x - lastClick.x, y - lastClick.y) < 12;
      pev('click', after, 0, 0, { detail: dbl ? 2 : 1 });
      if (dbl) { pev('dblclick', after, 0, 0, { detail: 2 }); lastClick = null; } else lastClick = { t: now, x, y };
      const sel = after.closest && after.closest('select');
      if (sel && !sel.disabled) pickSelect(sel);
      else if (OS.settings.gpAutoKeyboard && isText(focusTarget(after)) && !after.closest('#vkbd') && !vkbd.visible) vkbd.openKb();
    }
    if (captureEl) { pev('lostpointercapture', captureEl, 0, 0); captureEl = null; }
    downEl = null; downAt = null;
  }
  function rightClick() { const h = hit(); frameOff = h; const t = h.el; pev('pointerdown', t, 2, 2); pev('mousedown', t, 2, 2); pev('pointerup', t, 2, 0); pev('mouseup', t, 2, 0); pev('contextmenu', t, 2, 0); }
  function scroll(dx, dy) {
    const h = hit(); frameOff = h; let el = h.el; const view = el.ownerDocument.defaultView || window;
    el.dispatchEvent(new (view.WheelEvent || WheelEvent)('wheel', { bubbles: true, cancelable: true, clientX: x - h.ox, clientY: y - h.oy, deltaX: dx, deltaY: dy, deltaMode: 0 }));
    while (el && el !== el.ownerDocument.documentElement) { const cs = view.getComputedStyle(el); if ((/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) || (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1)) { el.scrollBy(dx, dy); return; } el = el.parentElement; }
    if (el && el.ownerDocument !== document) view.scrollBy(dx, dy);
  }

  /* ======================= keys ======================= */
  const KEYCODE = { Enter: 13, Escape: 27, Backspace: 8, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ' ': 32, Delete: 46, Home: 36, End: 35 };
  // the element that should receive keys: the focused element (also inside frames), else the active window
  function keyTarget(printable) {
    let doc = document, t = document.activeElement;
    for (let d = 0; t && t.tagName === 'IFRAME' && d < 3; d++) { let cd = null; try { cd = t.contentDocument; } catch (e) {} if (!cd) break; doc = cd; t = cd.activeElement; }
    if ((!t || t === doc.body || !isText(t)) && printable) {
      // typing with nothing focused: pick the obvious text field (lock screen, setup, dialog, focused window)
      const scope = document.querySelector('#lock:not(.gone)') || document.querySelector('#oobe') || [...document.querySelectorAll('.dlg')].pop() || (t && t !== doc.body && !isText(t) ? null : document.querySelector('.win.focused'));
      const cand = scope && [...scope.querySelectorAll('input, textarea, [contenteditable="true"]')].find((e) => isText(e) && e.offsetParent !== null);
      if (cand) { gpFocusEl(cand); return cand; }
    }
    return t && t !== doc.body ? t : document.querySelector('.win.focused .win-body') || document.body;
  }
  // password fields shown with the eye button become type=text: keep tracking them
  const pwField = (t) => t && (t.type === 'password' || t._vkVal !== undefined);
  function restorePasswords() {
    const scope = document.querySelector('#lock:not(.gone)') || document.querySelector('#oobe') || document;
    scope.querySelectorAll('input').forEach((i) => { if (i._vkVal !== undefined && i.value !== i._vkVal) { i.value = i._vkVal; i.dispatchEvent(new Event('input', { bubbles: true })); } });
  }
  OS.restoreTypedPasswords = restorePasswords;
  function sendKey(key, opts = {}) {
    if (key === 'Enter') restorePasswords();
    const t = keyTarget(key.length === 1 || key === 'Backspace');
    const view = t.ownerDocument.defaultView || window;
    const code = key.length === 1 ? (/[a-z]/i.test(key) ? 'Key' + key.toUpperCase() : /\d/.test(key) ? 'Digit' + key : key === ' ' ? 'Space' : '') : key;
    const init = { key, code, keyCode: KEYCODE[key] || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0), which: KEYCODE[key] || 0, bubbles: true, cancelable: true, composed: true, view, ctrlKey: !!opts.ctrl, shiftKey: !!opts.shift, altKey: !!opts.alt };
    const KE = view.KeyboardEvent || KeyboardEvent;
    const ok = t.dispatchEvent(new KE('keydown', init));
    if (ok && !opts.ctrl && !opts.alt) {
      if (key.length === 1) insertText(t, key);
      else if (key === 'Backspace') editKey(t, 'back');
      else if (key === 'Delete') editKey(t, 'del');
      else if (key === 'Enter' && t.tagName === 'TEXTAREA') insertText(t, '\n');
      else if (key === 'Enter' && t.isContentEditable) t.ownerDocument.execCommand('insertParagraph');
      else if (key === 'Enter' && t.tagName === 'INPUT' && t.form) { const f = t.form; if (f.requestSubmit) f.requestSubmit(); }
      else if ((key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') && isText(t) && !t.isContentEditable) { try { const p = t.selectionStart ?? 0, n = t.value.length; const np = key === 'Home' ? 0 : key === 'End' ? n : Math.max(0, Math.min(n, p + (key === 'ArrowLeft' ? -1 : 1))); t.setSelectionRange(np, np); } catch (e) {} }
    }
    t.dispatchEvent(new KE('keyup', init));
  }
  function insertText(t, s) {
    if (t.isContentEditable) { t.ownerDocument.execCommand('insertText', false, s); return; }
    if (!isText(t)) return;
    let a, b; try { a = t.selectionStart ?? t.value.length; b = t.selectionEnd ?? a; } catch (e) { a = b = t.value.length; }
    if (pwField(t)) a = b = t.value.length;
    if (t.maxLength > 0 && t.value.length - (b - a) + s.length > t.maxLength) return;
    try { t.setRangeText(s, a, b, 'end'); } catch (e) { t.value += s; } // e.g. type=email/number don't support selection
    if (pwField(t)) t._vkVal = t.value;
    t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: s }));
  }
  function editKey(t, kind) {
    if (t.isContentEditable) { t.ownerDocument.execCommand(kind === 'back' ? 'delete' : 'forwardDelete'); return; }
    if (!isText(t)) return;
    let a, b; try { a = t.selectionStart ?? t.value.length; b = t.selectionEnd ?? a; } catch (e) { if (kind === 'back') { t.value = t.value.slice(0, -1); t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' })); } return; }
    if (pwField(t) && kind === 'back') { a = b = t.value.length; }
    if (a === b) { if (kind === 'back') { if (!a) return; a--; } else { if (b >= t.value.length) return; b++; } }
    t.setRangeText('', a, b, 'end');
    if (pwField(t)) t._vkVal = t.value;
    t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: kind === 'back' ? 'deleteContentBackward' : 'deleteContentForward' }));
  }

  /* ======================= on-screen keyboard ======================= */
  const BOTTOM = (sw) => [sw, 'Ctrl', 'Alt', 'Tab', 'space', '←', '↑', '↓', '→', '⌨'];
  const LAYOUTS = {
    abc: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '⌫'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '⏎'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', 'Esc'], BOTTOM('?123')],
    sym: [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫'], ['-', '/', ':', ';', '(', ')', '$', '&', '@', '⏎'], ['#+=', '"', "'", '?', '!', '_', '*', '%', '=', '+', '|'], BOTTOM('abc')],
    more: [['[', ']', '{', '}', '#', '^', '~', '`', '\\', '<', '⌫'], ['>', '€', '£', '¥', '•', '°', '§', '…', '·', '⏎'], ['?123', '¿', '¡', '©', '®', '™', '÷', '×', '±', '≠', 'Esc'], BOTTOM('abc')],
  };
  const MODS = ['⌫', '⏎', '⇧', '?123', 'abc', '#+=', 'Tab', 'Esc', '⌨', 'Ctrl', 'Alt'];
  const vkbd = (OS.vkbd = { el: null, layer: 'abc', shift: 0, ctrl: false, alt: false, sel: [0, 0], visible: false, nav: true });
  vkbd.render = () => {
    if (!vkbd.el) return;
    const rows = LAYOUTS[vkbd.layer];
    vkbd.el.querySelector('.vk-keys').innerHTML = rows.map((r, ri) => `<div class="vk-row">${r.map((k, ci) => { const label = k.length === 1 && vkbd.shift ? k.toUpperCase() : k; const cls = k === 'space' ? 'wide' : MODS.includes(k) ? 'mod' : ''; const on = (k === '⇧' && vkbd.shift) || (k === 'Ctrl' && vkbd.ctrl) || (k === 'Alt' && vkbd.alt); return `<button type="button" class="vk ${cls} ${on ? 'on' : ''} ${k === '⇧' && vkbd.shift === 2 ? 'lock' : ''} ${k === '⏎' ? 'enter' : ''} ${vkbd.nav && vkbd.sel[0] === ri && vkbd.sel[1] === ci ? 'sel' : ''}" data-r="${ri}" data-c="${ci}">${k === '⌨' ? gl('down') : k === 'space' ? '␣' : esc(label)}</button>`; }).join('')}</div>`).join('');
    vkbd.el.querySelector('.vk-hint').textContent = padActive ? 'D-pad: choose · A: type key · Start: Enter · B: ⌫ · Y: space · LB: shift · X: close' : '';
  };
  vkbd.press = (k) => {
    if (k === '⇧') { vkbd.shift = vkbd.shift === 0 ? 1 : vkbd.shift === 1 ? 2 : 0; vkbd.render(); return; }
    if (k === 'Ctrl' || k === 'Alt') { vkbd[k.toLowerCase()] = !vkbd[k.toLowerCase()]; vkbd.render(); return; }
    if (k === '?123') { vkbd.layer = 'sym'; vkbd.render(); return; } if (k === 'abc') { vkbd.layer = 'abc'; vkbd.render(); return; } if (k === '#+=') { vkbd.layer = 'more'; vkbd.render(); return; }
    if (k === '⌨') return vkbd.close();
    const map = { '⌫': 'Backspace', '⏎': 'Enter', space: ' ', '←': 'ArrowLeft', '→': 'ArrowRight', '↑': 'ArrowUp', '↓': 'ArrowDown', Tab: 'Tab', Esc: 'Escape' };
    let key = map[k] || k; if (key.length === 1 && vkbd.shift) key = key.toUpperCase();
    const mods = { ctrl: vkbd.ctrl, alt: vkbd.alt };
    sendKey(key.length === 1 && (mods.ctrl || mods.alt) ? key.toLowerCase() : key, mods);
    OS.sound && OS.sound('click');
    let re = false; if (key.length === 1 && vkbd.shift === 1) { vkbd.shift = 0; re = true; } if (vkbd.ctrl || vkbd.alt) { vkbd.ctrl = vkbd.alt = false; re = true; } if (re) vkbd.render();
  };
  vkbd.build = () => {
    if (vkbd.el && vkbd.el.isConnected) return vkbd.el;
    vkbd.el = OS.el(`<div id="vkbd" hidden><div class="vk-bar"><span>${gl('keyboard')} Keyboard</span><span class="vk-hint"></span><span class="spacer"></span><button type="button" class="ibtn" data-a="x" title="Close">${gl('x')}</button></div><div class="vk-keys"></div></div>`);
    document.body.appendChild(vkbd.el);
    // keep focus in the app while tapping keys
    vkbd.el.addEventListener('mousedown', (e) => e.preventDefault()); vkbd.el.addEventListener('pointerdown', (e) => { if (e.isTrusted) e.preventDefault(); });
    vkbd.el.addEventListener('click', (e) => { const b = e.target.closest('.vk'); if (b) { vkbd.sel = [+b.dataset.r, +b.dataset.c]; vkbd.press(LAYOUTS[vkbd.layer][+b.dataset.r][+b.dataset.c]); } if (e.target.closest('[data-a=x]')) vkbd.close(); });
    vkbd.render(); return vkbd.el;
  };
  const relayout = () => { document.documentElement.style.setProperty('--vkbd-h', (vkbd.visible && vkbd.el ? vkbd.el.offsetHeight + 12 : 0) + 'px'); window.dispatchEvent(new Event('resize')); };
  vkbd.openKb = () => { if (!padConnected()) return; vkbd.build(); vkbd.el.hidden = false; vkbd.visible = true; vkbd.nav = true; vkbd.sel = [0, 0]; blockUntilRelease = true; document.body.classList.add('vkbd-open'); vkbd.render(); relayout(); OS.emit('vkbd', true); };
  vkbd.close = () => { if (!vkbd.el || !vkbd.visible) return; vkbd.el.hidden = true; vkbd.visible = false; document.body.classList.remove('vkbd-open'); relayout(); OS.emit('vkbd', false); };
  vkbd.toggle = () => (vkbd.visible ? vkbd.close() : vkbd.openKb());
  OS.keyboard = { show: vkbd.openKb, hide: vkbd.close, toggle: vkbd.toggle, get visible() { return vkbd.visible; }, press: (k) => vkbd.press(k), sendKey };
  function vkMove(dr, dc) {
    const rows = LAYOUTS[vkbd.layer]; let [r, c] = vkbd.sel;
    if (dr) { const frac = (c + 0.5) / rows[r].length; r = (r + dr + rows.length) % rows.length; c = Math.min(rows[r].length - 1, Math.floor(frac * rows[r].length)); }
    if (dc) c = (c + dc + rows[r].length) % rows[r].length;
    vkbd.sel = [r, c]; vkbd.render();
  }

  /* ======================= controller polling ======================= */
  let raf = null; const prev = {}; const repeat = {};
  const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, HOME: 16 };
  const DPAD = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
  const pressed = (gp, i) => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > 0.5); };
  function edge(id, i, now) { const k = id + ':' + i; const was = prev[k]; prev[k] = now; return now && !was ? 'down' : !now && was ? 'up' : null; }
  function held(id, i, now, t) { const k = id + ':' + i; if (!now) { delete repeat[k]; return false; } if (!repeat[k]) { repeat[k] = t + 450; return true; } if (t >= repeat[k]) { repeat[k] = t + 70; return true; } return false; }
  const loginScreen = () => document.querySelector('#lock:not(.gone)') || document.querySelector('#oobe');
  function onButton(name) {
    if (name === 'RB') { leftDown(); return; }
    if (name === 'RT') { rightClick(); return; }
    if (name === 'X') { vkbd.toggle(); return; }
    if (vkbd.visible) {
      if (name === 'A') { const [r, c] = vkbd.sel; vkbd.press(LAYOUTS[vkbd.layer][r][c]); return; }
      if (name === 'START') { vkbd.press('⏎'); return; }
      if (name === 'B') { vkbd.press('⌫'); return; }
      if (name === 'Y') { vkbd.press('space'); return; }
      if (name === 'LB') { vkbd.press('⇧'); return; }
    }
    // on the lock / setup screen, A with an empty password field opens the keyboard instead of failing
    if (name === 'A' && loginScreen()) { const f = keyTarget(true); if (isText(f) && !f.value) { vkbd.openKb(); return; } }
    if (name === 'A') sendKey('Enter');
    else if (name === 'B') sendKey('Escape');
    else if (name === 'Y') sendKey(' ');
    else if (name === 'START') { if (!loginScreen()) document.getElementById('start-btn')?.click(); }
    else if (name === 'BACK') { if (!loginScreen()) (document.getElementById('ov-btn')?.offsetParent ? document.getElementById('ov-btn') : document.getElementById('ov-btn-m'))?.click(); }
    else if (name === 'LB') { const vis = (OS.wm.wins || []).filter((w) => !w.min); if (vis.length > 1) { const i = vis.indexOf(OS.wm.active); OS.wm.focus(vis[(i + 1) % vis.length]); } }
  }
  let blockUntilRelease = false, padHeld = false, lastPadEdge = -1e9;
  const liveHeld = () => { try { return [...navigator.getGamepads()].some((g) => g && g.connected !== false && g.buttons.some((b, i) => i !== 6 && i !== 7 && b && b.pressed)); } catch (e) { return false; } };
  // Android (and some TV/console browsers) also turn controller buttons into key presses: the D-pad becomes arrow
  // keys (moving the text cursor and focus) and A becomes Enter/click. Those would scramble or submit what the
  // on-screen keyboard types, so drop native key events and keyboard-style clicks that coincide with controller input.
  const fromPad = (e) => padActive && OS.settings.gamepad && (padHeld || performance.now() - lastPadEdge < 250 || liveHeld() || /^Gamepad|^Button/.test(e.code || '') || /^Gamepad/.test(e.key || ''));
  const swallowKey = (e) => { if (e.isTrusted && fromPad(e)) { e.stopImmediatePropagation(); e.preventDefault(); } };
  ['keydown', 'keyup', 'keypress'].forEach((t) => window.addEventListener(t, swallowKey, true));
  window.addEventListener('click', (e) => { if (e.isTrusted && e.detail === 0 && fromPad(e)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  function poll(t) {
    raf = requestAnimationFrame(poll);
    if (!OS.settings.gamepad) return;
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected !== false) : [];
    if (!pads.length) return;
    // merge every connected controller into one: some systems report a single controller twice,
    // which would otherwise make every press count double
    const ax = [0, 0, 0, 0];
    pads.forEach((gp) => gp.axes.forEach((v, i) => { if (i < 4 && Math.abs(v) > Math.abs(ax[i])) ax[i] = v; }));
    const down = (i) => pads.some((gp) => pressed(gp, i));
    padHeld = Object.values(BTN).some((i) => i !== 6 && i !== 7 && down(i)); // analog triggers can rest half-pressed
    const dz = (v) => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);
    const lx = dz(ax[0]), ly = dz(ax[1]), rx = dz(ax[2]), ry = dz(ax[3]);
    if (lx || ly) { const mag = Math.min(1, Math.hypot(lx, ly)); const sp = OS.settings.gpSpeed * 2.6 * (0.25 + mag * mag * 1.6); move(lx / (mag || 1) * mag * sp, ly / (mag || 1) * mag * sp); activate(); }
    if (rx || ry) { const inv = OS.settings.gpInvertScroll ? -1 : 1; scroll(rx * 22 * inv, ry * 22 * inv); activate(); }
    // a press that opened the keyboard must not also type or press Enter: ignore buttons until all are released
    if (blockUntilRelease) { lastPadEdge = performance.now(); const any = Object.values(BTN).some((i) => down(i)); Object.values(BTN).forEach((i) => { prev['m:' + i] = down(i); }); if (!any) blockUntilRelease = false; return; }
    for (const [name, i] of Object.entries(BTN)) {
      const now = down(i); const e = edge('m', i, now);
      if (e) { lastPadEdge = performance.now(); activate(); show(); if (blockUntilRelease) return; }
      if (name === 'RB' && e === 'up') leftUp();
      if (e === 'down' && !DPAD.includes(name)) onButton(name);
      if (DPAD.includes(name) && held('m', i, now, t)) {
        if (vkbd.visible) vkMove(name === 'UP' ? -1 : name === 'DOWN' ? 1 : 0, name === 'LEFT' ? -1 : name === 'RIGHT' ? 1 : 0);
        else sendKey({ UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' }[name]);
      }
    }
  }
  function activate() {
    if (padActive) return; padActive = true; vkbd.render(); document.body.classList.add('gp-used');
    const ls = loginScreen(); if (ls && OS.settings.gpAutoKeyboard) { const f = keyTarget(true); if (isText(f) && !vkbd.visible) vkbd.openKb(); }
  }
  // when the lock or setup screen appears while a controller is in use, focus its field and show the keyboard
  new MutationObserver((muts) => {
    // the login / setup screen went away (logged in): put the keyboard away too
    for (const m of muts) for (const n of m.removedNodes) if ((n.id === 'lock' || n.id === 'oobe') && vkbd.visible) vkbd.close();
    if (!padActive || !OS.settings.gamepad) return;
    for (const m of muts) for (const n of m.addedNodes) if (n.id === 'lock' || n.id === 'oobe') setTimeout(() => { if (!OS.settings.gpAutoKeyboard) return; const f = keyTarget(true); if (isText(f) && !vkbd.visible) vkbd.openKb(); cursorEl(); document.body.appendChild(cursorEl()); }, 450);
  }).observe(document.body, { childList: true });
  document.addEventListener('transitionstart', (e) => { if (e.target && (e.target.id === 'lock' || e.target.id === 'oobe') && e.target.classList.contains('gone') && vkbd.visible) vkbd.close(); }, true);
  const startPolling = () => { if (!raf) raf = requestAnimationFrame(poll); };
  window.addEventListener('gamepadconnected', (e) => { startPolling(); if (OS.settings.gamepad) { x = innerWidth / 2; y = innerHeight / 2; show(); activate(); OS.notify('Controller connected', `${(e.gamepad.id || 'Gamepad').replace(/\s*\(.*\)\s*/, '')} — left stick moves the pointer, RB clicks, RT right-clicks, X opens the keyboard.`, { icon: 'gamepad', app: 'settings', onclick: () => OS.wm.open('settings', { page: 'controllers' }) }); } OS.emit('gamepads'); });
  window.addEventListener('gamepaddisconnected', (e) => { OS.notify('Controller disconnected', e.gamepad.id || '', { icon: 'gamepad' }); setTimeout(() => { if (!padConnected()) { hide(); padActive = false; vkbd.close(); } OS.emit('gamepads'); }, 0); });
  if (navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) startPolling();
  OS.gamepad = { move, leftDown, leftUp, rightClick, scroll, pos: () => [x, y], get active() { return padActive; } };

  /* ======================= tray button & settings ======================= */
  function trayBtn() {
    const tray = document.getElementById('tray'); if (!tray) return;
    let b = document.getElementById('vkbd-btn');
    if (!OS.settings.vkbdButton || !padConnected()) { b && b.remove(); return; }
    if (!b) { b = OS.el(`<button class="pbtn" id="vkbd-btn" title="On-screen keyboard">${gl('keyboard')}</button>`); b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('pointerdown', (e) => { if (e.isTrusted) e.preventDefault(); }); b.onclick = (e) => { e.stopPropagation(); vkbd.toggle(); }; tray.insertBefore(b, tray.firstChild); }
  }
  OS.on('settings', (k) => { if (k === 'vkbdButton' || k === 'gamepad') { trayBtn(); if (!padConnected()) vkbd.close(); } });
  OS.on('gamepads', () => { trayBtn(); if (!padConnected()) vkbd.close(); });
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
        ${row('Keyboard button in the panel', 'Shown while a controller is connected', sw('vkbdButton'))}
      </div>
      <div class="set-gtitle">Connected controllers</div>
      <div class="set-group gp-list">${pads.length ? pads.map((p) => `<div class="set-row"><div class="lab"><b>${gl('gamepad')} ${esc(p.id)}</b><small>${p.mapping === 'standard' ? 'Standard layout' : 'Non-standard layout'} · ${p.buttons.length} buttons · ${p.axes.length} axes</small></div></div>`).join('') : `<div class="set-row"><div class="lab"><b>No controller detected</b><small>Connect a controller (USB or Bluetooth) and press any button.</small></div></div>`}</div>
      <div class="set-gtitle">Buttons</div>
      <div class="set-group gp-map">${[['Left stick', 'Move the pointer'], ['Right stick', 'Scroll'], ['RB', 'Left click (hold to drag; double-press = double-click; works on sliders and lists)'], ['RT', 'Right click'], ['X', 'Show / hide the on-screen keyboard'], ['A', 'Enter (on the keyboard: type the chosen key)'], ['B', 'Esc (on the keyboard: backspace)'], ['Y', 'Space'], ['D-pad', 'Arrow keys (on the keyboard: move between keys)'], ['LB', 'Switch window (on the keyboard: shift)'], ['Start', 'App menu (on the keyboard: Enter)'], ['Back / View', 'Overview']].map(([k, v]) => `<div class="set-row"><span class="gp-key">${esc(k)}</span><div class="lab"><small>${esc(v)}</small></div></div>`).join('')}</div>
      <div class="set-group"><div class="set-row"><div class="lab"><b>On-screen keyboard</b><small>${padConnected() ? 'Use it with the controller, touch or mouse' : 'Available when a controller is connected'}</small></div><button class="btn sm" data-a="kb" ${padConnected() ? '' : 'disabled'}>${gl('keyboard')}Open keyboard</button></div></div>`;
    },
    bind(main, render) { main.querySelector('[data-a=kb]').onclick = () => vkbd.openKb(); const off = OS.on('gamepads', () => { if (main.isConnected) render(); else off && off(); }); },
  });
})();
