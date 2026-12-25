// Unified input: keyboard + mouse, touch (floating stick, tap, pinch) and Gamepad API with hot-plug and rumble.
// createInput({bus, canvas}) -> { move:{x,z}, pressed(action), held(action), device, vibrate(kind), update(dt), ... }
// Actions: interact back x y tabL tabR menu select recipes build pantry journal fullscreen speed0..3 rotate  up down left right (repeat)  confirm
// Pointer gestures on the canvas are reported on `input.taps` (array drained by the UI) and via zoom / panX / panY deltas.
const KEYS = { KeyE: 'interact', Space: 'interact', Enter: 'confirm', Escape: 'back', Tab: 'menu', KeyQ: 'tabL', KeyX: 'x', KeyR: 'rotate', KeyF: 'fullscreen', KeyM: 'recipes', KeyB: 'build', KeyP: 'pantry', KeyI: 'pantry', KeyJ: 'journal', KeyO: 'open', Digit1: 'speed1', Digit2: 'speed2', Digit3: 'speed3', Digit0: 'speed0', PageUp: 'tabL', PageDown: 'tabR', BracketLeft: 'tabL', BracketRight: 'tabR', Backspace: 'backspace', Delete: 'x' };
const DIRS = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const PAD = ['interact', 'back', 'x', 'y', 'tabL', 'tabR', 'lt', 'rt', 'select', 'menu', 'l3', 'r3', 'up', 'down', 'left', 'right'];
const VIB = { tap: [12, 0.25, 0.1], good: [25, 0.5, 0.3], big: [70, 0.9, 0.7], bad: [45, 0.2, 0.9], tick: [6, 0.12, 0] };

export function createInput({ bus, canvas }) {
  const edge = new Set(), down = new Set(), keys = new Set(), padPrev = [], rep = {}; let padIndex = -1, dead = 0.22;
  const I = {
    move: { x: 0, z: 0 }, raw: { x: 0, y: 0 }, device: matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'kbm', yaw: 0.5, taps: [], zoom: 0, panX: 0, panY: 0, stick2: { x: 0, y: 0 }, pointer: { x: -1, y: -1, down: false, over: false }, joy: null, leftHanded: false, vibrateOn: true, padName: '', capture: false, zoneTop: 0.18,
    pressed: (a) => edge.has(a), held: (a) => down.has(a), consume(a) { const v = edge.has(a); edge.delete(a); return v; }, clear() { edge.clear(); I.taps.length = 0; }, press(a) { edge.add(a); }, hold(a, v) { v ? (down.has(a) || edge.add(a), down.add(a)) : down.delete(a); },
    vibrate(kind = 'tap') { if (!I.vibrateOn) return; const [ms, w, s] = VIB[kind] || VIB.tap; if (I.device === 'gamepad') { const p = navigator.getGamepads?.()[padIndex]; p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms * 2, strongMagnitude: s, weakMagnitude: w }).catch?.(() => {}); } else if (I.device === 'touch') { try { navigator.vibrate?.(ms); } catch { /* blocked */ } } },
    update, dispose: () => off.forEach((f) => f()),
  };
  const off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const setDevice = (d) => { if (I.device === d) return; I.device = d; document.documentElement.dataset.device = d; bus.emit('device', { device: d }); };
  document.documentElement.dataset.device = I.device;
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && e.target.type !== 'range';

  on(window, 'keydown', (e) => {
    if (typing(e)) { if (e.code === 'Escape' || e.code === 'Enter') { e.target.blur(); e.preventDefault(); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return; const a = KEYS[e.code], d = DIRS[e.code]; if (a || d) { setDevice('kbm'); I.lastKey = true; e.preventDefault(); }
    if (d) { keys.add(e.code); if (!e.repeat) { edge.add(d); down.add(d); rep[d] = 0.34; } } if (a && !e.repeat) { edge.add(a); down.add(a); if (a === 'confirm') { edge.add('interact'); down.add('interact'); } }
  });
  on(window, 'keyup', (e) => { const a = KEYS[e.code], d = DIRS[e.code]; if (d) { keys.delete(e.code); if (![...keys].some((k) => DIRS[k] === d)) down.delete(d); } if (a) { down.delete(a); if (a === 'confirm') down.delete('interact'); } });
  on(window, 'blur', () => { keys.clear(); down.clear(); I.joy = null; I.raw.x = I.raw.y = 0; });
  on(window, 'pointermove', (e) => { if (e.pointerType === 'mouse') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2 || I.device !== 'gamepad') setDevice('kbm'); I.lastKey = false; I.pointer.x = e.clientX; I.pointer.y = e.clientY; I.pointer.over = e.target === canvas; } }, { passive: true });
  on(window, 'pointerdown', (e) => setDevice(e.pointerType === 'mouse' ? 'kbm' : 'touch'), true);

  // --- canvas gestures ---
  const pts = new Map(); let pinch = 0;
  on(canvas, 'pointerdown', (e) => { document.activeElement?.blur?.(); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ } const p = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType !== 'mouse', btn: e.button, moved: false }; pts.set(e.pointerId, p); Object.assign(I.pointer, { x: p.x, y: p.y, down: true, over: true });
    if (pts.size === 2) { I.joy = null; pinch = dist(); for (const q of pts.values()) q.moved = true; } });
  on(canvas, 'pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; I.pointer.x = p.x; I.pointer.y = p.y;
    if (pts.size === 2) { const d = dist(); if (pinch) I.zoom += (pinch - d) * 0.006; pinch = d; I.panX += dx / 2; I.panY += dy / 2; return; }
    const far = Math.hypot(p.x - p.x0, p.y - p.y0); if (far > 12) p.moved = true; if (!p.moved) return;
    if (!p.touch || I.capture) { I.panX += dx; I.panY += dy; return; }
    // floating stick anywhere on the movement side of the screen, otherwise drag pans the camera
    if (!I.joy && inStickZone(p)) I.joy = { id: p.id, x: p.x0, y: p.y0 };
    if (I.joy?.id === p.id) { const r = 52; let jx = p.x - I.joy.x, jy = p.y - I.joy.y; const l = Math.hypot(jx, jy); if (l > r) { I.joy.x += jx * (1 - r / l); I.joy.y += jy * (1 - r / l); jx *= r / l; jy *= r / l; } I.joy.dx = jx; I.joy.dy = jy; } else { I.panX += dx; I.panY += dy; } });
  const up = (e) => { const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); I.pointer.down = pts.size > 0; pinch = 0; if (I.joy?.id === p.id) I.joy = null; else if (!p.moved && e.type === 'pointerup' && performance.now() - p.t < 600) I.taps.push({ x: p.x, y: p.y, touch: p.touch, right: p.btn === 2 }); };
  on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up); on(canvas, 'contextmenu', (e) => e.preventDefault()); on(canvas, 'wheel', (e) => { e.preventDefault(); I.zoom += Math.sign(e.deltaY) * Math.min(0.12, Math.abs(e.deltaY) * 0.0012); }, { passive: false });
  on(document, 'gesturestart', (e) => e.preventDefault());
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const inStickZone = (p) => { const f = p.x0 / innerWidth, y = p.y0 / innerHeight; return y > I.zoneTop && (innerWidth < innerHeight ? y > 0.45 || (I.leftHanded ? f > 0.5 : f < 0.5) : I.leftHanded ? f > 0.5 : f < 0.5); };
  on(window, 'gamepadconnected', (e) => { padIndex = e.gamepad.index; I.padName = e.gamepad.id; setDevice('gamepad'); bus.emit('toast', { text: 'Gamepad connected', icon: 'gamepad', tone: 'info' }); });
  on(window, 'gamepaddisconnected', (e) => { if (e.gamepad.index !== padIndex) return; padIndex = -1; PAD.forEach((a) => down.delete(a)); padPrev.length = 0; setDevice(matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'kbm'); bus.emit('gamepad:lost', {}); bus.emit('toast', { text: 'Gamepad disconnected', icon: 'gamepad', tone: 'info' }); });

  let used = false; const stickDir = { x: 0, y: 0 };
  function update(dt) {
    // edges raised since the last frame stay readable for exactly one frame
    if (used) { for (const a of [...edge]) if (edgeOld.has(a)) edge.delete(a); } edgeOld.clear(); for (const a of edge) edgeOld.add(a); used = true;
    let x = 0, y = 0; if (keys.size && !I.capture) { for (const k of keys) { const d = DIRS[k]; if (d === 'left') x -= 1; else if (d === 'right') x += 1; else if (d === 'up') y -= 1; else y += 1; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } }
    if (I.joy) { x = (I.joy.dx || 0) / 52; y = (I.joy.dy || 0) / 52; }
    I.stick2.x = I.stick2.y = 0; const pads = navigator.getGamepads?.() || []; let p = pads[padIndex]; if (!p) { p = [...pads].find((q) => q?.connected && q.buttons.length > 9); if (p) padIndex = p.index; }
    if (p) {
      const ax = (i) => { const v = p.axes[i] || 0; return Math.abs(v) < dead ? 0 : (v - Math.sign(v) * dead) / (1 - dead); }; const sx = ax(0), sy = ax(1); I.stick2.x = ax(2); I.stick2.y = ax(3);
      if (sx || sy || I.stick2.x || I.stick2.y) setDevice('gamepad'); if (sx || sy) { x = sx; y = sy; }
      for (const [k, d] of [['x', sx], ['y', sy]]) { const s = Math.abs(d) > 0.5 ? Math.sign(d) : 0; if (s !== stickDir[k]) { const names = k === 'x' ? ['left', 'right'] : ['up', 'down']; names.forEach((n) => down.delete(n)); if (s) { const n = names[s > 0 ? 1 : 0]; edge.add(n); edgeOld.add(n); down.add(n); rep[n] = 0.34; } stickDir[k] = s; } }
      p.buttons.forEach((b, i) => { const a = PAD[i], v = b.pressed || b.value > 0.5; if (!a || v === !!padPrev[i]) return; padPrev[i] = v; if (v) { setDevice('gamepad'); I.lastKey = false; edge.add(a); edgeOld.add(a); down.add(a); rep[a] = 0.34; if (a === 'interact') { edge.add('confirm'); edgeOld.add('confirm'); } } else down.delete(a); });
      if (!keys.size && !I.joy) for (const [a, dx, dy] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) if (padPrev[PAD.indexOf(a)]) { x += dx; y += dy; }
      if (padPrev[6]) I.zoom += dt * 0.9; if (padPrev[7]) I.zoom -= dt * 0.9;
    }
    for (const d of ['up', 'down', 'left', 'right']) if (down.has(d)) { rep[d] -= dt; if (rep[d] <= 0) { edge.add(d); edgeOld.add(d); rep[d] = 0.09; } }
    I.raw.x = x; I.raw.y = y; const c = Math.cos(I.yaw), s = Math.sin(I.yaw); I.move.x = x * c + y * s; I.move.z = -x * s + y * c;
  }
  const edgeOld = new Set();
  return I;
}
