// Unified keyboard / gamepad / touch input with edge detection.
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'spin', 'throw', 'slam', 'pause', 'confirm', 'back'];
const held = Object.fromEntries(ACTIONS.map((a) => [a, false]));
const prev = { ...held };
const pressedBuf = Object.fromEntries(ACTIONS.map((a) => [a, false]));
const src = { key: {}, touch: {}, pad: {} };
export const input = {
  axis: 0, // -1..1 horizontal
  lastDevice: 'keyboard',
  held, pressed: {}, onAnyInput: null,
  padConnected: false,
};

const KEYMAP = {
  ArrowLeft: ['left'], KeyA: ['left'], ArrowRight: ['right'], KeyD: ['right'],
  ArrowUp: ['up', 'jump'], KeyW: ['up', 'jump'], ArrowDown: ['down'], KeyS: ['down'],
  Space: ['jump', 'confirm'], KeyZ: ['jump'], KeyX: ['spin'], ShiftLeft: ['spin'], KeyJ: ['spin'],
  KeyC: ['throw'], KeyK: ['throw'], KeyV: ['slam'], KeyL: ['slam'],
  Enter: ['confirm'], Escape: ['pause', 'back'], KeyP: ['pause'], Backspace: ['back'],
};

function setSrc(kind, id, actions, v) {
  for (const a of actions) {
    const k = id + ':' + a;
    if (v) src[kind][k] = a; else delete src[kind][k];
  }
}

addEventListener('keydown', (e) => {
  const acts = KEYMAP[e.code];
  input.lastDevice = 'keyboard';
  input.onAnyInput && input.onAnyInput(e);
  if (!acts) return;
  if (e.target && e.target.tagName === 'INPUT') return;
  e.preventDefault();
  setSrc('key', e.code, acts, true);
  for (const a of acts) pressedBuf[a] = true;
});
addEventListener('keyup', (e) => { const acts = KEYMAP[e.code]; if (acts) setSrc('key', e.code, acts, false); });
addEventListener('blur', () => { src.key = {}; src.touch = {}; });

/* Touch buttons: any element with data-act="jump" etc. Supports multitouch and sliding between buttons. */
const touchOwners = new Map(); // pointerId -> element
export function bindTouch(root) {
  const btns = [...root.querySelectorAll('[data-act]')];
  const hit = (x, y) => {
    for (const b of btns) {
      const r = b.getBoundingClientRect();
      const pad = 14;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return b;
    }
    return null;
  };
  const update = (id, el) => {
    const old = touchOwners.get(id);
    if (old === el) return;
    if (old) { setSrc('touch', 't' + id, old.dataset.act.split(' '), false); old.classList.remove('on'); }
    if (el) {
      const acts = el.dataset.act.split(' ');
      setSrc('touch', 't' + id, acts, true);
      for (const a of acts) pressedBuf[a] = true;
      el.classList.add('on');
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { /* ignore */ }
      touchOwners.set(id, el);
    } else touchOwners.delete(id);
  };
  root.addEventListener('pointerdown', (e) => {
    input.lastDevice = 'touch';
    const el = hit(e.clientX, e.clientY);
    if (el) { e.preventDefault(); update(e.pointerId, el); }
  });
  root.addEventListener('pointermove', (e) => { if (touchOwners.has(e.pointerId)) update(e.pointerId, hit(e.clientX, e.clientY)); });
  const end = (e) => update(e.pointerId, null);
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end); root.addEventListener('lostpointercapture', end);
}

/* Gamepad: merges every connected pad (standard mapping; analog stick fallback for others) */
let padPrevButtons = [];
input.padAxisY = 0;
function pollPad() {
  src.pad = {};
  let pads = [];
  try { pads = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (_) { pads = []; }
  let ax = 0, ay = 0;
  input.padConnected = false;
  const now = new Set();
  for (const p of pads) {
    if (!p || !p.connected || !p.buttons || p.buttons.length < 4) continue;
    input.padConnected = true;
    const b = (i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5);
    const rx = p.axes[0] || 0, ry = p.axes[1] || 0;
    const x = Math.abs(rx) > 0.25 ? rx : 0;
    const y = Math.abs(ry) > 0.25 ? ry : 0;
    const map = {
      left: b(14) || x < -0.45, right: b(15) || x > 0.45, up: b(12) || y < -0.55, down: b(13) || y > 0.55,
      jump: b(0), spin: b(2), throw: b(3) || b(5) || b(7), slam: b(1) || b(4) || b(6),
      pause: b(9), confirm: b(0), back: b(1) || b(8),
    };
    if (b(14)) ax = -1; else if (b(15)) ax = 1; else if (x && Math.abs(x) > Math.abs(ax)) ax = x;
    if (y && Math.abs(y) > Math.abs(ay)) ay = y;
    for (const [a, v] of Object.entries(map)) if (v) { src.pad['p:' + a] = a; now.add(a); }
  }
  for (const a of now) if (!padPrevButtons.includes(a)) {
    pressedBuf[a] = true;
    input.lastDevice = 'gamepad';
    input.onAnyInput && input.onAnyInput({ gamepad: true, action: a });
  }
  padPrevButtons = [...now];
  input.padAxisY = ay;
  return ax;
}

export function pollInput() {
  const padAx = pollPad();
  for (const a of ACTIONS) {
    prev[a] = held[a];
    held[a] = false;
  }
  for (const kind of ['key', 'touch', 'pad']) for (const a of Object.values(src[kind])) held[a] = true;
  for (const a of ACTIONS) { input.pressed[a] = pressedBuf[a] || (held[a] && !prev[a]); pressedBuf[a] = false; }
  let ax = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  if (padAx && !src.key['ArrowLeft:left'] && !src.key['ArrowRight:right']) ax = Math.abs(padAx) > 0.9 ? Math.sign(padAx) : padAx * 1.1;
  input.axis = Math.max(-1, Math.min(1, ax));
}

export function clearInput() { src.touch = {}; for (const a of ACTIONS) { pressedBuf[a] = false; input.pressed[a] = false; } touchOwners.forEach((el) => el.classList.remove('on')); touchOwners.clear(); }

export function rumble(strength = 0.5, ms = 120) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (p && p.vibrationActuator && p.vibrationActuator.playEffect) {
      p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 }).catch(() => {});
    }
  }
  if (input.lastDevice === 'touch' && navigator.vibrate) try { navigator.vibrate(Math.min(60, ms / 2)); } catch (_) { /* ignore */ }
}
