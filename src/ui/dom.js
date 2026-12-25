// Small DOM toolkit: element builder, tweened numbers, springy motion, transient floaters.
export function h(sel, attrs, ...kids) {
  if (attrs === null || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) { if (attrs !== undefined) kids.unshift(attrs); attrs = {}; }
  const [tag, ...cls] = sel.split('.'), el = document.createElement(tag || 'div'); if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'html') el.innerHTML = v; else if (k === 'cls') v && el.classList.add(...String(v).split(' ').filter(Boolean)); else if (k === 'style') el.style.cssText += v; else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids); return el;
}
function add(el, kids) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(el, k); else if (k instanceof Node) el.append(k); else { const s = String(k); if (s[0] === '<') el.insertAdjacentHTML('beforeend', s); else el.append(s); } } }
export const fill = (el, ...kids) => { el.textContent = ''; add(el, kids); return el; };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const fmt = (n) => Math.round(n || 0).toLocaleString('en-US');
export const cap = (s) => String(s || '').replace(/^./, (c) => c.toUpperCase());
export const env = { reduced: false };

export function anim(el, frames, opts = {}) { if (!el.animate) return null; if (env.reduced) opts = { ...opts, duration: 1, delay: 0 }; return el.animate(frames, { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards', ...opts }); }
export const pop = (el, delay = 0) => anim(el, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 300, delay, easing: 'ease-out' });
export const bump = (el, s = 1.22) => anim(el, [{ transform: `scale(${s})` }, { transform: 'scale(.95)', offset: 0.5 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
export const wiggle = (el) => anim(el, [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: 'linear' });
export function stagger(list, { step = 26, max = 14, y = 16 } = {}) { [...list].slice(0, 40).forEach((el, i) => anim(el, [{ transform: `translateY(${y}px) rotate(${i % 2 ? 1 : -1}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: Math.min(i, max) * step, duration: 340 })); }

/** element whose number rolls to its target; call el.set(v) */
export function roller(cls, value = 0, format = fmt) {
  const el = h('span.' + cls, format(value)); let shown = value, target = value, raf = 0;
  const tick = () => { raf = 0; const d = target - shown; shown = Math.abs(d) < 1 ? target : shown + d * 0.18; el.textContent = format(shown); if (shown !== target) raf = requestAnimationFrame(tick); };
  el.set = (v, instant) => { if (v === target && !instant) return; target = v; if (instant || env.reduced) { shown = v; el.textContent = format(v); } else if (!raf) raf = requestAnimationFrame(tick); }; return el;
}
export const bar = (v, cls = '') => h('div.bar.s-groove', { cls }, h('i', { style: `width:${Math.max(0, Math.min(1, v)) * 100}%` }));
export const setBar = (el, v) => { el.firstElementChild.style.width = Math.max(0, Math.min(1, v)) * 100 + '%'; };
