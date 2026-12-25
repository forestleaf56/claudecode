// Lazily renders sounds (Blob worker first, time-sliced main thread otherwise) and keeps them as AudioBuffers with LRU eviction.
import { dspCore } from './dsp.js';

const LOW = new Set(['bass', 'clarinet', 'accordion', 'strings', 'flute']);
const GRID = { clarinet: 4, accordion: 4, strings: 4, flute: 4, bass: 3 };
export const gridFor = (inst) => GRID[inst] || 3;
export const sampleFor = (inst, m) => { const g = gridFor(inst); return Math.round(m / g) * g; };
const rateFor = (key, sr) => { const [k, n] = key.split(':'); if (k === 'ir') return sr; if (k === 'i') return LOW.has(n) ? 24000 : 32000; if (k === 's' && ['wind', 'street', 'murmur', 'thunder', 'bell', 'purr'].includes(n)) return 16000; return Math.min(sr, 44100); };

export function createBank(ctx, { useWorker = true, budgetMs = 3.5, maxMB = 72 } = {}) {
  const items = new Map(), queue = []; let bytes = 0, worker = null, local = null, busy = 0, timer = null, dead = false; const waiters = [];
  const finish = (key, r, sr) => {
    busy = Math.max(0, busy - 1); const it = items.get(key); if (dead || !it) return;
    if (r) {
      const ch = r.right ? 2 : 1, b = ctx.createBuffer(ch, r.data.length, sr); b.copyToChannel(r.data, 0); if (r.right) b.copyToChannel(r.right, 1);
      it.buffer = b; it.loop = r.loop || null; bytes += r.data.length * 4 * ch;
    } else it.failed = true;
    for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].keys.every((k) => items.get(k)?.buffer || items.get(k)?.failed)) waiters.splice(i, 1)[0].done();
    if (bytes > maxMB * 1048576) evict();
  };
  function evict() {
    const now = ctx.currentTime, old = [...items.entries()].filter(([, i]) => i.buffer && !i.pin && now - i.used > 45).sort((a, b) => a[1].used - b[1].used);
    for (const [k, i] of old) { if (bytes < maxMB * 0.75 * 1048576) break; bytes -= i.buffer.length * 4 * i.buffer.numberOfChannels; items.delete(k); }
  }
  if (useWorker) {
    try {
      const url = URL.createObjectURL(new Blob([`const core=(${dspCore.toString()})();onmessage=(e)=>{const {key,sr}=e.data;try{const g=core.render(key,sr);let r;while(!(r=g.next()).done);const v=r.value,data=new Float32Array(v.data),out={key,sr,data,loop:v.loop||null},t=[data.buffer];if(v.right){out.right=new Float32Array(v.right);t.push(out.right.buffer)}postMessage(out,t)}catch(err){postMessage({key,sr,error:String(err)})}}`], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.onmessage = (e) => { finish(e.data.key, e.data.error ? null : e.data, e.data.sr); pump(); };
      worker.onerror = () => { worker = null; const again = [...items].filter(([, i]) => i.sent && !i.buffer && !i.failed); busy = 0; again.forEach(([k, i]) => { i.sent = false; queue.unshift(k); }); pump(); };
    } catch { worker = null; }
  }
  const next = () => { let bi = -1, bp = 1e9; for (let i = 0; i < queue.length; i++) { const p = items.get(queue[i])?.prio ?? 1e8; if (p < bp) { bp = p; bi = i; } } return bi < 0 ? null : queue.splice(bi, 1)[0]; };
  let job = null;
  function slice() {
    timer = null; const t0 = performance.now(); local ||= dspCore();
    while (performance.now() - t0 < budgetMs) {
      if (!job) { const key = next(); if (!key) return; const sr = rateFor(key, ctx.sampleRate); items.get(key).sent = true; busy++; job = { key, sr, g: local.render(key, sr) }; }
      let r; try { r = job.g.next(); } catch { finish(job.key, null); job = null; continue; }
      if (r.done) { finish(job.key, r.value, job.sr); job = null; }
    }
    timer = setTimeout(slice, 6);
  }
  function pump() {
    if (dead) return;
    if (!worker) { if (!timer && (queue.length || job)) timer = setTimeout(slice, 0); return; }
    while (busy < 2) { const key = next(); if (!key) return; items.get(key).sent = true; busy++; worker.postMessage({ key, sr: rateFor(key, ctx.sampleRate) }); }
  }
  return {
    want(keys, prio = 5, pin = false) { for (const k of keys) { const it = items.get(k); if (it) { it.prio = Math.min(it.prio, prio); it.pin ||= pin; it.used = ctx.currentTime; } else { items.set(k, { prio, pin, used: ctx.currentTime, buffer: null, loop: null }); queue.push(k); } } pump(); },
    get(key) { const it = items.get(key); if (it?.buffer) { it.used = ctx.currentTime; return it; } if (!it) this.want([key], 2); return null; },
    ready: (keys) => keys.every((k) => items.get(k)?.buffer || items.get(k)?.failed),
    load(keys, prio = 1) { this.want(keys, prio); return this.ready(keys) ? Promise.resolve() : new Promise((done) => waiters.push({ keys, done })); },
    stats: () => ({ count: items.size, queued: queue.length, mb: +(bytes / 1048576).toFixed(1), worker: !!worker, failed: [...items].filter(([, i]) => i.failed).map(([k]) => k) }),
    dispose() { dead = true; worker?.terminate(); clearTimeout(timer); items.clear(); },
  };
}
