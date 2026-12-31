// Keyboard, mouse, gamepad and touch behind one action map: ctx.input.
// move is camera-relative (y = +1 forward); look is the rotation in radians to apply this frame.
const GAME = ['attack', 'heavy', 'block', 'dodge', 'jump', 'sprint', 'interact', 'cast', 'toneNext', 'tonePrev', 'tone1', 'tone2', 'tone3', 'heal', 'quick', 'quickNext', 'quickPrev', 'lantern', 'lockon', 'zoom'];
const MENU = ['pause', 'inventory', 'map', 'journal', 'uiUp', 'uiDown', 'uiLeft', 'uiRight', 'uiAccept', 'uiBack', 'uiPrev', 'uiNext', 'uiAlt'];
const KEYS = {
  Mouse0: ['attack'], Mouse2: ['block'], Mouse1: ['lockon'], KeyF: ['heavy'], AltLeft: ['dodge'], ControlLeft: ['dodge'], Space: ['jump', 'uiAccept'],
  ShiftLeft: ['sprint'], ShiftRight: ['sprint'], KeyE: ['interact', 'uiNext'], KeyQ: ['cast', 'uiPrev'], KeyR: ['heal', 'uiAlt'], KeyL: ['lantern'],
  KeyX: ['toneNext'], KeyZ: ['tonePrev'], Digit1: ['tone1'], Digit2: ['tone2'], Digit3: ['tone3'], Tab: ['lockon', 'uiNext'], KeyC: ['zoom'], KeyG: ['quick'], KeyT: ['quickNext'],
  Escape: ['pause', 'uiBack'], KeyP: ['pause'], KeyI: ['inventory'], KeyM: ['map'], KeyJ: ['journal'], Enter: ['uiAccept'], Backspace: ['uiBack'],
  ArrowUp: ['uiUp'], ArrowDown: ['uiDown'], ArrowLeft: ['uiLeft'], ArrowRight: ['uiRight'], KeyW: ['uiUp'], KeyS: ['uiDown'], KeyA: ['uiLeft'], KeyD: ['uiRight'],
};
// W3C standard mapping.
const PAD = {
  0: ['jump', 'uiAccept'], 1: ['dodge', 'uiBack'], 2: ['interact', 'uiAlt'], 3: ['heal'], 4: ['cast', 'uiPrev'], 5: ['attack', 'uiNext'], 6: ['block'], 7: ['heavy'],
  8: ['map'], 9: ['pause'], 10: ['sprint'], 11: ['lockon'], 12: ['lantern', 'uiUp'], 13: ['journal', 'uiDown'], 14: ['tonePrev', 'uiLeft'], 15: ['toneNext', 'uiRight'],
};
const LABELS = {
  keyboard: { attack: 'LMB', heavy: 'F', block: 'RMB', dodge: 'Alt', jump: 'Space', sprint: 'Shift', interact: 'E', cast: 'Q', toneNext: 'X', tonePrev: 'Z', tone1: '1', tone2: '2', tone3: '3', heal: 'R', quick: 'G', quickNext: 'T', lantern: 'L', lockon: 'Tab', zoom: 'C', pause: 'Esc', inventory: 'I', map: 'M', journal: 'J', uiAccept: 'Enter', uiBack: 'Esc', uiPrev: 'Q', uiNext: 'E', uiAlt: 'R', uiUp: 'Up', uiDown: 'Down', uiLeft: 'Left', uiRight: 'Right' },
  gamepad: { attack: 'RB', heavy: 'RT', block: 'LT', dodge: 'B', jump: 'A', sprint: 'LS', interact: 'X', cast: 'LB', toneNext: 'D-pad Right', tonePrev: 'D-pad Left', tone1: '', tone2: '', tone3: '', heal: 'Y', quick: 'hold Y', quickNext: 'Y + D-pad', lantern: 'D-pad Up', lockon: 'RS', zoom: '', pause: 'Menu', inventory: '', map: 'View', journal: 'D-pad Down', uiAccept: 'A', uiBack: 'B', uiPrev: 'LB', uiNext: 'RB', uiAlt: 'X', uiUp: 'D-pad Up', uiDown: 'D-pad Down', uiLeft: 'D-pad Left', uiRight: 'D-pad Right' },
};
const REPEAT = new Set(['uiUp', 'uiDown', 'uiLeft', 'uiRight']);
const DEAD_IN = 0.16, DEAD_OUT = 0.94, PAD_YAW = 3.1, PAD_PITCH = 2.1, MOUSE = 0.0021, TOUCH_LOOK = 4.2, STICK_RADIUS = 58;

export async function createInput(ctx) {
  const all = [...GAME, ...MENU], isMenu = new Set(MENU), canvas = ctx.renderer.domElement;
  const keys = new Set(), pad = new Set(), virtual = new Set(), pending = new Set(), again = new Set(), muted = new Set();
  // One new press. A second one in the same frame waits for the next, so quick taps count on a slow phone.
  const edge = a => { (pending.has(a) ? again : pending).add(a); };
  const now = Object.create(null), before = Object.create(null), fire = Object.create(null), timer = Object.create(null);
  for (const a of all) { now[a] = before[a] = fire[a] = false; timer[a] = 0; }
  let mode = 'game', wasUi = false, padSprint = false, padIndex = -1, mouseX = 0, mouseY = 0, touchX = 0, touchY = 0, moveId = null, lookId = null, lookPX = 0, lookPY = 0, wheel = 0;
  const L = { x: 0, y: 0 }, R = { x: 0, y: 0 };
  // Menus, dialogue and the title all lock play, through either route.
  const inUi = () => mode === 'ui' || ctx.inputLocked === true;
  const setDevice = d => { if (input.device !== d) { input.device = d; ctx.events.emit('inputdevice', { device: d }); } };
  const releaseAll = () => {
    keys.clear(); pad.clear(); virtual.clear(); pending.clear(); again.clear(); padSprint = false; moveId = lookId = null;
    input.stick.active = false; input.stick.dx = input.stick.dy = 0; mouseX = mouseY = touchX = touchY = wheel = 0;
    input.move.x = input.move.y = input.look.x = input.look.y = 0;
  };
  const input = ctx.input = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, zoomDelta: 0, device: ctx.platform?.touch ? 'touch' : 'keyboard',
    stick: { active: false, x: 0, y: 0, dx: 0, dy: 0, radius: STICK_RADIUS }, sensitivity: { mouse: 1, pad: 1, touch: 1 }, invertY: false,
    bindings: { keyboard: KEYS, gamepad: PAD }, actions: { game: GAME, menu: MENU },
    get mode() { return inUi() ? 'ui' : 'game'; },
    setMode(m) { mode = m; },
    held: a => now[a] === true, pressed: a => fire[a] === true, released: a => before[a] === true && !now[a],
    // pending keeps a tap shorter than one frame from being lost.
    setVirtual(a, down) { if (down) { if (!virtual.has(a)) edge(a); virtual.add(a); setDevice('touch'); } else virtual.delete(a); },
    label: (a, d = input.device) => LABELS[d]?.[a] ?? '',
    rumble(strong = 0.5, weak = 0.5, ms = 120) {
      if (input.device === 'gamepad') navigator.getGamepads?.()[padIndex]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {});
      else if (input.device === 'touch') navigator.vibrate?.(Math.min(60, ms * strong));
    },
    releaseAll,
  };
  const press = c => { if (keys.has(c)) return; keys.add(c); if (KEYS[c]) for (const a of KEYS[c]) edge(a); };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
  addEventListener('keydown', e => {
    if (typing(e) || e.metaKey || !KEYS[e.code]) return;
    if (/^(Tab|Space|Alt|Arrow)/.test(e.code)) e.preventDefault();
    if (!e.repeat) press(e.code);
    setDevice('keyboard');
  });
  addEventListener('keyup', e => { keys.delete(e.code); if (e.code.startsWith('Alt')) e.preventDefault(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.style.touchAction = 'none';

  // Only touches that begin on the canvas steer; HUD buttons sit above it and keep their own touches.
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') {
      e.preventDefault(); setDevice('touch'); if (inUi()) return;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      if (e.clientX < innerWidth / 2 && moveId === null) {
        moveId = e.pointerId; const s = input.stick; s.active = true; s.x = e.clientX; s.y = e.clientY; s.dx = s.dy = 0;
      } else if (e.clientX >= innerWidth / 2 && lookId === null) { lookId = e.pointerId; lookPX = e.clientX; lookPY = e.clientY; }
      return;
    }
    setDevice('keyboard'); if (inUi()) return;
    // The first click only captures the mouse, so it does not swing the axe.
    if (!ctx.headless && document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock()?.catch?.(() => {});
  });
  // Extra buttons on a captured mouse arrive as mouse events, not as new pointerdowns.
  addEventListener('mousedown', e => { if (document.pointerLockElement === canvas && !inUi()) press('Mouse' + e.button); });
  addEventListener('mouseup', e => keys.delete('Mouse' + e.button));
  addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { mouseX += e.movementX; mouseY += e.movementY; } });
  addEventListener('wheel', e => { wheel += Math.sign(e.deltaY); }, { passive: true });
  addEventListener('pointermove', e => {
    if (e.pointerId === moveId) {
      const s = input.stick; let x = (e.clientX - s.x) / s.radius, y = (e.clientY - s.y) / s.radius; const l = Math.hypot(x, y);
      // Past the rim the base follows the thumb, so reversing direction never needs a long drag back.
      if (l > 1) { s.x += x / l * (l - 1) * s.radius; s.y += y / l * (l - 1) * s.radius; x /= l; y /= l; }
      s.dx = x; s.dy = y;
    } else if (e.pointerId === lookId) { touchX += e.clientX - lookPX; touchY += e.clientY - lookPY; lookPX = e.clientX; lookPY = e.clientY; }
  });
  const end = e => {
    if (e.pointerId === moveId) { moveId = null; const s = input.stick; s.active = false; s.dx = s.dy = 0; } else if (e.pointerId === lookId) lookId = null;
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('blur', releaseAll); document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) return;
    keys.clear(); mouseX = mouseY = 0;
    // The browser swallows Escape when it frees the mouse, so losing the lock counts as pause.
    if (!inUi() && !document.hidden && document.hasFocus()) pending.add('pause');
  });
  addEventListener('gamepaddisconnected', e => {
    if (e.gamepad.index !== padIndex) return;
    padIndex = -1; releaseAll(); setDevice(ctx.platform?.touch ? 'touch' : 'keyboard'); if (!inUi()) pending.add('pause');
  });

  // Radial dead zone with a response curve: no snapping to the axes and fine control near the centre.
  const radial = (x, y, power, out) => {
    const l = Math.hypot(x, y); if (l < DEAD_IN) { out.x = out.y = 0; return 0; }
    const m = Math.min(1, (l - DEAD_IN) / (DEAD_OUT - DEAD_IN)) ** power; out.x = x / l * m; out.y = y / l * m; return m;
  };
  const busy = g => { for (const b of g.buttons) if (b.pressed) return true; return Math.hypot(g.axes[0] ?? 0, g.axes[1] ?? 0) > 0.5; };
  // Y does two things. Let go at once, it is Redthread. Held, it reaches for the other flask: the D-pad chooses, and letting go drinks. B lets it be.
  const sip = { t: -1, step: false };
  function flask(dt) {
    if (pad.delete('heal')) { if (sip.t < 0) { sip.t = 0; sip.step = false; sip.off = false; } sip.t += dt; const s = pad.delete('toneNext') ? 'quickNext' : pad.delete('tonePrev') ? 'quickPrev' : ''; if (s) { pad.add(s); sip.step = true; } if (pad.has('dodge')) sip.off = true; input.reaching = sip.t > 0.28 || sip.step; return; }
    if (sip.t >= 0 && !sip.off) edge(input.reaching ? 'quick' : 'heal'); sip.t = -1; input.reaching = false;
  }
  function pollPad(dt) {
    L.x = L.y = R.x = R.y = 0; pad.clear();
    const list = navigator.getGamepads?.(); if (!list) return;
    let g = list[padIndex]; if (!g?.connected) { padIndex = -1; g = null; }
    // Whichever pad is being used takes over, so a second controller works without a restart.
    if (!g || !busy(g)) for (const c of list) if (c?.connected && c !== g && (!g || busy(c))) { g = c; padIndex = c.index; }
    if (!g) return;
    let used = radial(g.axes[0] ?? 0, g.axes[1] ?? 0, 1.25, L) > 0.05;
    if (radial(g.axes[2] ?? 0, g.axes[3] ?? 0, 1.9, R) > 0.05) used = true;
    for (let i = 0; i < g.buttons.length; i++) {
      const b = g.buttons[i]; if (!PAD[i] || !(b.pressed || ((i === 6 || i === 7) && b.value > 0.35))) continue;
      used = true; for (const a of PAD[i]) pad.add(a);
    }
    if (!inUi()) flask(dt); else sip.t = -1;
    if (used) setDevice('gamepad');
  }
  function update(dt) {
    const ui = inUi(), changed = ui !== wasUi;
    if (ui !== wasUi) { wasUi = ui; const p = pending.has('pause'); releaseAll(); if (p && !ui) pending.add('pause'); if (ui && document.pointerLockElement) document.exitPointerLock(); }
    pollPad(dt);
    // A button still down across a menu change belongs to the old screen until it is let go.
    if (changed) for (const a of pad) muted.add(a); else for (const a of muted) if (!pad.has(a)) muted.delete(a);
    for (const a of muted) pad.delete(a);
    for (const a of all) {
      before[a] = now[a];
      let on = virtual.has(a) || pad.has(a) || pending.has(a);
      if (!on) for (const k of keys) if (KEYS[k]?.includes(a)) { on = true; break; }
      const nav = a.startsWith('ui');
      if (nav && ui && !on) on = a === 'uiUp' ? L.y < -0.5 : a === 'uiDown' ? L.y > 0.5 : a === 'uiLeft' ? L.x < -0.5 : a === 'uiRight' && L.x > 0.5;
      if (a === 'sprint') { // the stick click toggles; keys and buttons are held
        const p = pad.has(a); if (p && !timer.sprint) padSprint = !padSprint; timer.sprint = p ? 1 : 0;
        if (Math.hypot(L.x, L.y) < 0.3) padSprint = false;
        on = padSprint || virtual.has(a) || keys.has('ShiftLeft') || keys.has('ShiftRight');
      }
      if (ui ? !isMenu.has(a) : nav) on = false;
      now[a] = on; fire[a] = on && (!before[a] || pending.has(a)); // a fresh press fires even if the last one ended only a frame ago
      if (REPEAT.has(a)) { if (!on) timer[a] = 0; else if ((timer[a] += dt) > 0.42) { fire[a] = true; timer[a] -= 0.11; } }
    }
    pending.clear(); for (const a of again) pending.add(a); again.clear();
    let x = 0, y = 0;
    if (!ui) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) y++; if (keys.has('KeyS') || keys.has('ArrowDown')) y--;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x++; if (keys.has('KeyA') || keys.has('ArrowLeft')) x--;
      const s = input.stick, sl = Math.hypot(s.dx, s.dy); x += L.x; y -= L.y;
      if (sl > 0.12) { const m = (sl - 0.12) / 0.88 / sl; x += s.dx * m; y -= s.dy * m; }
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      const S = input.sensitivity, scale = TOUCH_LOOK / Math.max(320, innerHeight) * S.touch;
      input.look.x = mouseX * MOUSE * S.mouse + touchX * scale + R.x * PAD_YAW * dt * S.pad;
      input.look.y = (mouseY * MOUSE * S.mouse + touchY * scale + R.y * PAD_PITCH * dt * S.pad) * (input.invertY ? -1 : 1);
    } else input.look.x = input.look.y = 0;
    input.move.x = x; input.move.y = y; input.zoomDelta = ui ? 0 : wheel;
    mouseX = mouseY = touchX = touchY = wheel = 0;
  }
  return { update };
}
