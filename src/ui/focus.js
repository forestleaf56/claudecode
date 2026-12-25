// Spatial focus navigation for gamepad / keyboard. Layers stack; only the top layer is navigable.
import { bump } from './dom.js';
const SEL = '[data-f],button,input,select,textarea,[role=slider]';
export function createFocus({ root, input, bus }) {
  const ring = document.createElement('div'); ring.className = 'focus-ring s-focus'; ring.hidden = true; root.append(ring);
  const layers = []; let cur = null, shown = false; const R = { x: 0, y: 0, w: 0, h: 0 };
  const usable = (el) => el.isConnected && !el.disabled && !el.closest('[hidden],[inert]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const list = () => { const L = layers.at(-1); return L ? [...L.el.querySelectorAll(SEL)].filter(usable) : []; };
  const api = {
    push(el, opts = {}) { layers.push({ el, opts, prev: cur }); cur = null; if (shown) api.first(); return () => api.pop(el); },
    pop(el) { const i = layers.findIndex((l) => l.el === el); if (i < 0) return; const [l] = layers.splice(i, 1); if (i === layers.length) cur = l.prev && usable(l.prev) ? l.prev : null; if (!cur && shown) api.first(); },
    get top() { return layers.at(-1); }, get current() { return cur; }, get active() { return layers.length > 0; },
    first() { const L = layers.at(-1); if (!L) return; const a = list(), pref = a.find((e) => e.hasAttribute('data-first')) || a.find((e) => !e.hasAttribute('data-skip')) || a[0]; if (pref) api.set(pref, true); },
    set(el, quiet) { if (!el) return; if (cur !== el) { cur?.classList.remove('foc'); cur = el; el.classList.add('foc'); if (!quiet) bus.emit('ui:hover', {}); el.dispatchEvent(new CustomEvent('ffocus', { bubbles: true })); } el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); },
    /** dir: 'left' | 'right' | 'up' | 'down' */
    move(dir) {
      if (!cur || !usable(cur) || !layers.at(-1)?.el.contains(cur)) { api.first(); return; }
      if (cur.dataset.adj !== undefined && (dir === 'left' || dir === 'right')) { cur.dispatchEvent(new CustomEvent('adjust', { detail: dir === 'left' ? -1 : 1 })); return; }
      const a = cur.getBoundingClientRect(), cx = a.x + a.width / 2, cy = a.y + a.height / 2; let best = null, bs = 1e9;
      for (const el of list()) { if (el === cur) continue; const b = el.getBoundingClientRect(); const bx = b.x + b.width / 2, by = b.y + b.height / 2; let main, off;
        if (dir === 'left' || dir === 'right') { const s = dir === 'right' ? 1 : -1; main = s > 0 ? b.left - a.right : a.left - b.right; if ((bx - cx) * s < 4 || main < -Math.min(a.width, b.width) * 0.6) continue; off = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) + Math.abs(by - cy) * 0.25; } else { const s = dir === 'down' ? 1 : -1; main = s > 0 ? b.top - a.bottom : a.top - b.bottom; if ((by - cy) * s < 4 || main < -Math.min(a.height, b.height) * 0.6) continue; off = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)) + Math.abs(bx - cx) * 0.25; }
        const score = Math.max(0, main) + off * 2.2; if (score < bs) { bs = score; best = el; } }
      if (best) api.set(best); else bus.emit('ui:hover', { edge: true });
    },
    press() { if (!cur || !usable(cur)) { api.first(); return; } bump(cur, 0.94); if (/^(INPUT|TEXTAREA)$/.test(cur.tagName) && cur.type !== 'button') cur.focus(); else cur.click(); },
    show(v) { if (shown === v) return; shown = v; ring.hidden = !v; if (v && layers.length && !cur) api.first(); },
    update(dt) {
      if (cur && !usable(cur)) { cur = null; if (shown) api.first(); }
      const on = shown && cur && layers.length; ring.classList.toggle('on', !!on); if (!on) { R.w = 0; return; }
      const b = cur.getBoundingClientRect(), k = R.w ? 1 - Math.exp(-28 * dt) : 1; R.x += (b.x - R.x) * k; R.y += (b.y - R.y) * k; R.w += (b.width - R.w) * k; R.h += (b.height - R.h) * k;
      ring.style.transform = `translate(${R.x - 7}px,${R.y - 7}px)`; ring.style.width = R.w + 14 + 'px'; ring.style.height = R.h + 14 + 'px';
    },
  };
  root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest?.(SEL); if (el && layers.at(-1)?.el.contains(el) && el !== cur) { cur?.classList.remove('foc'); cur = el; if (!shown) bus.emit('ui:hover', {}); } });
  return api;
}
