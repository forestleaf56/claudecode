// Browser side of the offline render bench (see render.mjs).
import { createBank, sampleFor } from '../bank.js';
import { createMixer } from '../mixer.js';
import { createDeck, createPerf } from '../music.js';
import { TUNES } from '../tunes.js';
import { createAudio } from '../index.js';
const SR = 44100;
const b64 = (b) => { const n = b.length, o = new Int16Array(n * 2), l = b.getChannelData(0), r = b.numberOfChannels > 1 ? b.getChannelData(1) : l; let over = 0; for (let i = 0; i < n; i++) { if (Math.abs(l[i]) > 0.97 || Math.abs(r[i]) > 0.97) over++; o[2 * i] = l[i] * 32767; o[2 * i + 1] = r[i] * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { pcm: btoa(s), over }; };
window.renderTune = async ({ name, secs = 40, seed = 3, busy = 0, season = null, skip = 0, solo = null }) => {
  const ctx = new OfflineAudioContext(2, SR * secs, SR), bank = createBank(ctx, { maxMB: 900 }), mix = createMixer(ctx, bank), perf = createPerf(name, { seed, season });
  let t = 0; while (t < secs + 5 && perf.gen()) { const b = perf.bars[perf.bars.length - 1]; if (skip > 0) { perf.bars.pop(); skip--; continue; } t += b.beats * b.spb; }
  if (solo) perf.bars.forEach((b) => { b.events = b.events.filter((e) => solo.split(',').some((s) => e.part.startsWith(s) || e.inst === s)); });
  const keys = new Set(['ir']); perf.bars.forEach((b) => b.events.forEach((e) => keys.add(PC.has(e.inst) ? `p:${e.inst}:0` : `i:${e.inst}:${sampleFor(e.inst, e.m)}`)));
  const t0 = performance.now(); await bank.load([...keys]); const tl = performance.now() - t0; await new Promise((r) => setTimeout(r, 0));
  const deck = createDeck(ctx, bank, mix, perf); deck.start(0.1); deck.schedule(1, busy); for (let q = 0.5; q < secs; q += 0.5) ctx.suspend(q).then(() => { deck.schedule(q + 1, busy); ctx.resume(); });
  const t1 = performance.now(), out = await ctx.startRendering(); let at = 0.1; const bars = perf.bars.map((b) => { const r = { t: at, s: b.section, l: b.lead, n: b.events.length, spb: b.spb }; at += b.beats * b.spb; return r; });
  return { ...b64(out), bars, load: tl, render: performance.now() - t1, stats: bank.stats() };
};
const PC = new Set(['kick', 'tap', 'swirl', 'hat', 'rim', 'shaker', 'sleigh', 'tamb', 'frame', 'frametap', 'wood1', 'wood2']);
window.renderKeys = async ({ keys, gap = 0.4, room = 0 }) => {
  const c0 = new OfflineAudioContext(1, 10, SR), bank = createBank(c0, { maxMB: 900 }); await bank.load(keys); let t = 0.05; const at = keys.map((k) => { const r = t; t += Math.min(3, bank.get(k).buffer.duration) + gap; return r; });
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * t), SR); keys.forEach((k, i) => { const s = ctx.createBufferSource(); s.buffer = bank.get(k).buffer; s.connect(ctx.destination); s.start(at[i], 0, 3); });
  return { ...b64(await ctx.startRendering()), at };
};
// Whole-system run: script = [[time, 'emit'|'mood'|'env', ...args]]
window.renderScene = async ({ script, secs, every = 0.25 }) => {
  const ctx = new OfflineAudioContext(2, SR * secs, SR), h = new Map(), bus = { on: (t, f) => { h.set(t, f); return () => h.delete(t); } }, au = createAudio({ bus, context: ctx, seed: 5 }); au.unlock(); const env = { hour: 9, weather: 'sunny', season: 0, phase: 'title', busy: 0 }, log = [], errs = []; let last = '', max = 0, sum = 0, n = 0;
  const todo = script.map((s) => [...s]).sort((a, b) => a[0] - b[0]); const oe = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ')); oe(...a); }; const settle = () => new Promise((r) => setTimeout(r, 12));
  const step = (t) => { while (todo.length && todo[0][0] <= t + 1e-6) { const [, k, ...a] = todo.shift(); if (k === 'emit') h.get(a[0])(a[1] || {}); else if (k === 'mood') au.setMusic(a[0]); else Object.assign(env, a[0]); } const t0 = performance.now(); for (let i = 0; i < 4; i++) au.update(every / 4, env); const d = performance.now() - t0; max = Math.max(max, d); sum += d; n++; const g = au.debug(), s = `${g.mood}/${g.tune}/${g.section}`; if (s !== last) { log.push([+t.toFixed(2), s]); last = s; } };
  await new Promise((r) => setTimeout(r, 2500)); step(0); await settle(); for (let q = every; q < secs; q += every) ctx.suspend(q).then(async () => { step(q); await settle(); ctx.resume(); }); const out = await ctx.startRendering(); const g = au.debug(); au.dispose();
  return { ...b64(out), log, errs, maxMs: max, meanMs: sum / n, dbg: g };
};
// Real-time run on a real AudioContext: reports main-thread cost, long tasks and what is playing.
window.live = async ({ worker = true, secs = 12 }) => {
  const h = new Map(), au = createAudio({ bus: { on: (t, f) => (h.set(t, f), () => {}) }, useWorker: worker }); au.setMusic('auto'); const long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] });
  document.body.addEventListener('click', () => 0); await new Promise((r) => { window.go = r; }); const t0 = performance.now(), log = []; let last = '', cost = 0, max = 0, frames = 0, gap = 0, prev = t0; const ev = [[3, 'day:open'], [4, 'customer:enter', { entity: { id: 1, x: 6 } }], [5, 'cook:start', { job: { id: 'a', uid: 's1', recipe: 'x', station: 'espresso' } }], [9, 'cook:ready', { job: { id: 'a', uid: 's1', station: 'espresso' } }], [9.5, 'level', { level: 2 }]];
  while (performance.now() - t0 < secs * 1000) { await new Promise((r) => requestAnimationFrame(r)); const now = performance.now(), s = (now - t0) / 1000; gap = Math.max(gap, now - prev); prev = now; while (ev.length && ev[0][0] < s) { const e = ev.shift(); h.get(e[1])(e[2] || {}); } au.update(1 / 60, { hour: 10, weather: 'rain', season: 'spring', phase: s < 6 ? 'open' : 'prep', busy: 0.4 }); const d = performance.now() - now; cost += d; max = Math.max(max, d); frames++; const g = au.debug(), k = `${g.state}/${g.mood}/${g.tune}/${g.section}`; if (k !== last) { log.push(s.toFixed(2) + ' ' + k); last = k; } }
  return { log, long, meanUpdate: +(cost / frames).toFixed(3), maxUpdate: +max.toFixed(1), maxGap: +gap.toFixed(0), frames, dbg: au.debug() };
};
window.tunes = Object.keys(TUNES); window.ready = true;
