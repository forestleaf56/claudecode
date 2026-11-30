/* ==========================================================================
   INPUT: keyboard/mouse, gamepad, touch -> action map -> buffered presses
   Actions: up down left right jump light heavy dodge parry lock pause debug confirm back
   ========================================================================== */
PF.input = (() => {
  const held = {};
  const presses = {};
  const keyDirs = { up: 0, down: 0, left: 0, right: 0 };
  const touchStick = { x: 0, y: 0 };
  const padStick = { x: 0, y: 0 };
  const padLook = { x: 0, y: 0 };
  let lookDX = 0, lookDY = 0;
  let device = 'kbm';
  let pointerLocked = false;
  const canvas = document.getElementById('view');

  const DEFAULT_KEYS = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge',
    KeyJ: 'light', KeyK: 'heavy', KeyQ: 'parry', KeyF: 'parry', KeyL: 'parry',
    Tab: 'lock', KeyR: 'lock', Escape: 'pause', KeyP: 'pause', Backquote: 'debug',
    Enter: 'confirm', Backspace: 'back',
    KeyE: 'lens', Digit1: 'lens1', Digit2: 'lens2', Digit3: 'lens3', Digit4: 'lens4', Digit5: 'lens5', Digit6: 'lens6', Digit7: 'lens7', Digit8: 'lens8', Digit9: 'lens9', KeyC: 'interact',
  };
  // effective key map = defaults + player overrides (settings.keys: code -> action | null)
  let KEYS = Object.assign({}, DEFAULT_KEYS);
  function applyBindings() {
    KEYS = Object.assign({}, DEFAULT_KEYS);
    const o = (PF.Save.data.settings && PF.Save.data.settings.keys) || {};
    for (const c in o) { if (o[c]) KEYS[c] = o[c]; else delete KEYS[c]; }
    KEYS.Escape = 'pause'; // always available
  }
  // standard gamepad mapping (A/B and X/Y swap with the Nintendo layout setting)
  const PAD_XBOX = { 0: 'jump', 1: 'dodge', 2: 'light', 3: 'heavy', 4: 'parry', 5: 'lock', 6: 'parry', 7: 'heavy', 9: 'pause', 8: 'interact', 10: 'lens', 11: 'lock', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
  const PAD_NIN = Object.assign({}, PAD_XBOX, { 0: 'dodge', 1: 'jump', 2: 'heavy', 3: 'light' });
  let PAD = PAD_XBOX;
  const padPrev = {};

  function setDevice(d) {
    if (d === device) return;
    device = d;
    document.body.classList.toggle('touch', d === 'touch');
    PF.events.emit('device', d);
  }
  function press(a) {
    if (!held[a]) presses[a] = (presses[a] || 0) + 1;
    held[a] = true;
    if (a in keyDirs) keyDirs[a] = 1;
    PF.events.emit('press', a);
  }
  function release(a) {
    held[a] = false;
    if (a in keyDirs) keyDirs[a] = 0;
  }

  /* ---------- keyboard ---------- */
  addEventListener('keydown', (e) => {
    if (api.capture) { e.preventDefault(); api.capture(e.code); return; }
    const a = KEYS[e.code];
    if (!a) return;
    if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Backspace') e.preventDefault();
    setDevice('kbm');
    if (!e.repeat) press(a);
  });
  addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) release(a); });
  addEventListener('blur', () => { for (const k in held) release(k); });

  /* ---------- mouse ---------- */
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    if (device === 'touch' && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
    setDevice('kbm');
    if (PF.game && PF.game.state === 'play' && !pointerLocked) { api.lockPointer(); return; }
    if (e.button === 0) press('light');
    else if (e.button === 2) press('heavy');
    else if (e.button === 1) { e.preventDefault(); press('lock'); }
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 0) release('light');
    else if (e.button === 2) release('heavy');
    else if (e.button === 1) release('lock');
  });
  addEventListener('mousemove', (e) => {
    if (!pointerLocked) return;
    lookDX += e.movementX; lookDY += e.movementY;
  });
  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === canvas;
    if (!pointerLocked && PF.game && PF.game.state === 'play' && device === 'kbm') PF.game.pause(true);
  });

  /* ---------- touch ---------- */
  const touchLayer = document.getElementById('touch');
  const stickBase = document.getElementById('stickBase');
  const stickKnob = document.getElementById('stickKnob');
  const TB = [
    // action, label, size, right, bottom
    ['light', 'ATK', 78, 34, 44],
    ['heavy', 'HVY', 58, 128, 26],
    ['jump', 'JUMP', 58, 26, 140],
    ['dodge', 'DODGE', 58, 112, 112],
    ['parry', 'PARRY', 50, 190, 70],
    ['lock', 'LOCK', 44, 104, 196],
    ['lens', 'LENS', 44, 176, 168],
    ['interact', 'CMD', 40, 236, 128],
  ];
  const tbEls = {};
  TB.forEach(([a, label, s, r, b]) => {
    const el = document.createElement('div');
    el.className = 'tb';
    el.dataset.a = a;
    el.textContent = label;
    Object.assign(el.style, {
      width: s + 'px', height: s + 'px',
      right: `calc(${r}px + env(safe-area-inset-right))`,
      bottom: `calc(${b}px + env(safe-area-inset-bottom))`,
    });
    touchLayer.appendChild(el);
    tbEls[a] = el;
  });
  const tp = document.createElement('div');
  tp.className = 'tb'; tp.id = 'tPause'; tp.dataset.a = 'pause'; tp.textContent = 'II';
  touchLayer.appendChild(tp);

  const touches = new Map(); // pointerId -> {kind, x, y, ox, oy, a}
  touchLayer.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    setDevice('touch');
    touchLayer.setPointerCapture && touchLayer.setPointerCapture(e.pointerId);
    const btn = e.target.closest('.tb');
    if (btn) {
      touches.set(e.pointerId, { kind: 'btn', a: btn.dataset.a, el: btn });
      btn.classList.add('on');
      press(btn.dataset.a);
      return;
    }
    if (e.clientX < innerWidth * 0.45) {
      touches.set(e.pointerId, { kind: 'stick', ox: e.clientX, oy: e.clientY });
      stickBase.style.display = 'block';
      stickBase.style.left = e.clientX + 'px';
      stickBase.style.top = e.clientY + 'px';
      stickKnob.style.transform = '';
    } else {
      touches.set(e.pointerId, { kind: 'look', x: e.clientX, y: e.clientY });
    }
  });
  touchLayer.addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    if (t.kind === 'stick') {
      let dx = e.clientX - t.ox, dy = e.clientY - t.oy;
      const d = Math.hypot(dx, dy), R = 55;
      if (d > R) { dx *= R / d; dy *= R / d; }
      touchStick.x = dx / R; touchStick.y = -dy / R;
      stickKnob.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (t.kind === 'look') {
      lookDX += (e.clientX - t.x) * 1.7;
      lookDY += (e.clientY - t.y) * 1.7;
      t.x = e.clientX; t.y = e.clientY;
    }
  });
  const endTouch = (e) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    touches.delete(e.pointerId);
    if (t.kind === 'btn') { release(t.a); t.el.classList.remove('on'); }
    if (t.kind === 'stick') { touchStick.x = touchStick.y = 0; stickBase.style.display = 'none'; }
  };
  touchLayer.addEventListener('pointerup', endTouch);
  touchLayer.addEventListener('pointercancel', endTouch);
  addEventListener('touchstart', () => setDevice('touch'), { passive: true });

  /* ---------- gamepad ---------- */
  const dz = (x, y, d = 0.18) => {
    const m = Math.hypot(x, y);
    if (m < d) return [0, 0];
    const s = Math.min(1, (m - d) / (1 - d)) / m;
    return [x * s, y * s];
  };
  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) if (p && p.connected) { pad = p; break; }
    if (!pad) { padStick.x = padStick.y = padLook.x = padLook.y = 0; return; }
    let any = false;
    for (const i in PAD) {
      const b = pad.buttons[i];
      const down = !!(b && (b.pressed || b.value > 0.5));
      if (down && !padPrev[i]) { press(PAD[i]); any = true; }
      else if (!down && padPrev[i]) release(PAD[i]);
      padPrev[i] = down;
    }
    const [mx, my] = dz(pad.axes[0] || 0, pad.axes[1] || 0);
    const [lx, ly] = dz(pad.axes[2] || 0, pad.axes[3] || 0, 0.14);
    padStick.x = mx; padStick.y = -my;
    padLook.x = lx; padLook.y = ly;
    if (any || mx || my || lx || ly) setDevice('pad');
  }
  addEventListener('gamepadconnected', () => PF.events.emit('toast', 'Controller connected'));

  const keyName = (c) => ({ Space: 'Space', ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: 'Bksp', ControlLeft: 'L-Ctrl', AltLeft: 'L-Alt' }[c] || c.replace(/^Key|^Digit|^Numpad/, ''));
  const api = {
    capture: null,
    DEFAULT_KEYS, keyName,
    applyBindings() { applyBindings(); PAD = PF.Save.data.settings.padLayout === 'nintendo' ? PAD_NIN : PAD_XBOX; },
    codesFor: (a) => Object.keys(KEYS).filter((c) => KEYS[c] === a),
    actionFor: (c) => KEYS[c],
    keyLabel(a) { const c = Object.keys(KEYS).find((k) => KEYS[k] === a); return c ? keyName(c) : '—'; },
    get device() { return device; },
    get pointerLocked() { return pointerLocked; },
    held: (a) => !!held[a],
    consume(a) { if (presses[a]) { presses[a] = 0; return true; } return false; },
    peek: (a) => !!presses[a],
    clear() { for (const k in presses) presses[k] = 0; },
    poll: pollPad,
    move() {
      let x = keyDirs.right - keyDirs.left + padStick.x + touchStick.x;
      let y = keyDirs.up - keyDirs.down + padStick.y + touchStick.y;
      const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      return { x, y };
    },
    takeLook() { const r = { x: lookDX, y: lookDY }; lookDX = lookDY = 0; return r; },
    padLook: () => padLook,
    lockPointer() { if (device === 'kbm' && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } },
    unlockPointer() { if (document.pointerLockElement) document.exitPointerLock(); },
    showTouch(on) { touchLayer.classList.toggle('on', on); },
    touchButton(a, on) { if (tbEls[a]) tbEls[a].style.display = on ? '' : 'none'; },
    press, release, // exposed for tests
  };
  return api;
})();
