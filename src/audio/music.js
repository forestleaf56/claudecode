// Plays arranger output: sampled voices, per-part channel strips, bar-aligned hand-overs between moods.
import { createArranger } from './arranger.js';
import { sampleFor, gridFor } from './bank.js';
import { MOODS, TUNES } from './tunes.js';

const SUS = new Set(['clarinet', 'accordion', 'flute', 'strings']), RING = new Set(['glock', 'musicbox', 'vibes']);
const PERC = new Set(['kick', 'tap', 'swirl', 'hat', 'rim', 'shaker', 'sleigh', 'tamb', 'frame', 'frametap', 'wood1', 'wood2']);
// loudness trim per instrument, tuned against measured renders
const TRIM = { guitar: 0.62, piano: 0.6, bass: 0.72, clarinet: 0.52, accordion: 0.46, flute: 0.42, strings: 0.58, musicbox: 0.42, glock: 0.34, vibes: 0.42, marimba: 0.46, pizz: 0.62, kick: 0.7, tap: 0.8, swirl: 0.72, hat: 0.62, rim: 0.56, shaker: 0.62, sleigh: 0.6, tamb: 0.5, frame: 0.62, frametap: 0.6, wood1: 0.55, wood2: 0.5 };
const LEAD_PAN = { piano: 0.05, clarinet: 0.12, accordion: -0.1, guitar: 0.14, flute: 0.08 };
const REL = { guitar: 0.07, piano: 0.1, bass: 0.05, pizz: 0.08, marimba: 0.1, clarinet: 0.05, accordion: 0.05, flute: 0.06, strings: 0.22 };

export const keyOf = (inst, m) => (PERC.has(inst) ? `p:${inst}:0` : `i:${inst}:${sampleFor(inst, m)}`);

// One note. Shared by the score and by musical sound effects.
export function playNote(ctx, bank, dest, { inst, m, v = 0.6, d = 1, t, g = 1, lfo = null }) {
  let it = bank.get(keyOf(inst, m)), s = PERC.has(inst) ? m : sampleFor(inst, m);
  if (!it && !PERC.has(inst)) { const q = gridFor(inst); for (const k of [q, -q, 2 * q, -2 * q]) { it = bank.get(`i:${inst}:${s + k}`); if (it) { s += k; break; } } }
  if (!it) return null;
  const src = ctx.createBufferSource(), amp = ctx.createGain(), lp = ctx.createBiquadFilter(); src.buffer = it.buffer;
  const drift = PERC.has(inst) ? 1 + (Math.random() - 0.5) * 0.05 : Math.pow(2, (m - s) / 12) * (1 + (Math.random() - 0.5) * 0.0018); src.playbackRate.value = drift;
  lp.type = 'lowpass'; lp.Q.value = 0.4; const sus = SUS.has(inst), f0 = 440 * Math.pow(2, (m - 69) / 12);
  lp.frequency.value = Math.min(ctx.sampleRate * 0.45, PERC.has(inst) ? 3000 + v * 13000 : sus ? f0 * 2 + 700 + v * v * 6500 : f0 * 1.5 + 500 + Math.pow(v, 1.5) * 9000);
  const peak = Math.pow(v, 1.35) * TRIM[inst] * g, p = amp.gain; let stop = t + it.buffer.duration / drift + 0.02;
  if (sus) {
    const loop = it.loop; if (loop) { src.loop = true; src.loopStart = loop[0]; src.loopEnd = loop[1]; }
    // breathe: small swell on long tones, taper before the release
    p.setValueAtTime(peak * 0.86, t); if (d > 0.7) { p.linearRampToValueAtTime(peak * 1.06, t + d * 0.45); p.linearRampToValueAtTime(peak * 0.82, t + d); } else p.linearRampToValueAtTime(peak * 0.95, t + d);
    p.setTargetAtTime(0, t + d, REL[inst]); stop = t + d + REL[inst] * 7;
    if (lfo && d > 0.45 && inst !== 'accordion' && inst !== 'strings') { const vb = ctx.createGain(), dep = (inst === 'flute' ? 0.0048 : 0.0034) * drift; vb.gain.setValueAtTime(0, t); vb.gain.setValueAtTime(0, t + 0.22); vb.gain.linearRampToValueAtTime(dep, t + Math.min(d, 0.75)); lfo.connect(vb).connect(src.playbackRate); src.onended = () => { try { lfo.disconnect(vb); } catch { /* already gone */ } vb.disconnect(); amp.disconnect(); }; }
  } else {
    p.setValueAtTime(peak, t);
    if (REL[inst] && !RING.has(inst) && t + d < stop - 0.1) { p.setTargetAtTime(0, t + d, REL[inst]); stop = Math.min(stop, t + d + REL[inst] * 7); }
  }
  src.connect(lp).connect(amp).connect(dest); src.start(t); src.stop(stop); src.onended ||= () => amp.disconnect();
  return { stop };
}

// A performance = arranger + the bars generated so far. It survives interruptions (a dialogue, build mode) and can be resumed.
function createPerf(name, opts) { const arr = createArranger(TUNES[name], opts); return { name, arr, bars: [], pos: 0, done: false, gen() { if (this.done) return false; const b = arr.bar({ busy: 1 }); if (!b) { this.done = true; return false; } this.bars.push(b); return true; } }; }

export function createDeck(ctx, bank, mixer, perf, { level = 1 } = {}) {
  const bus = ctx.createGain(), wet = ctx.createGain(), strips = new Map(), pinned = new Set(); bus.gain.value = 0; wet.gain.value = 0; bus.connect(mixer.vol.music); wet.connect(mixer.send.music);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 5.1; lfo.start();
  const partOf = new Map(perf.arr.parts.map((p) => [p.id, p]));
  let next = null, startT = null, endT = Infinity, i = perf.pos, queue = [], qi = 0, cur = null, killed = false, marks = [];
  const strip = (id, inst) => {
    const key = id === 'lead' ? 'lead.' + inst : id; if (strips.has(key)) return strips.get(key);
    const p = partOf.get(id), g = ctx.createGain(), s = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    g.gain.value = p ? p.g : (perf.arr.leadMix[inst] ?? 0.7) * 1.28; s.gain.value = p ? p.s : 0.3; if (pan.pan) pan.pan.value = p ? p.p : LEAD_PAN[inst] ?? 0;
    g.connect(pan); pan.connect(bus); pan.connect(s).connect(wet); strips.set(key, g); return g;
  };
  const want = (bar, prio) => { const ks = new Set(bar.events.map((e) => keyOf(e.inst, e.m))); for (const k of ks) if (!pinned.has(k)) { pinned.add(k); bank.want([k], prio); } };
  const deck = {
    perf, get section() { return cur?.section; }, get now() { return cur; }, get started() { return startT != null; }, get finished() { return perf.done && i >= perf.bars.length && qi >= queue.length; }, get endTime() { return next; },
    prepare(n) { let c = 0; while (perf.bars.length - i < 14 && c < n && perf.gen()) { const k = perf.bars.length - 1; want(perf.bars[k], 1 + (k - i)); c++; } },
    get ready() { const a = perf.bars.slice(i, i + 2); return a.length > 0 && a.every((b) => b.events.every((e) => bank.ready([keyOf(e.inst, e.m)]))); },
    start(t, fade = 0.03) { startT = next = t; for (const n of [bus, wet]) { n.gain.setValueAtTime(0, t - 0.02 < ctx.currentTime ? ctx.currentTime : t - 0.02); n.gain.linearRampToValueAtTime(level, t + fade); } },
    // Next musically sensible hand-over point: a bar line, or the middle of a slow bar; optionally a section start.
    boundary(after, section = false) {
      if (next == null) return after; const c = marks.filter((m) => m.t >= after && (!section || m.sec)); if (c.length) return c[0].t; let t = next, k = i; if (section) { while (k < perf.bars.length && (t < after || perf.bars[k].bar !== 0)) t += perf.bars[k].beats * perf.bars[k++].spb; return t; }
      while (t < after) { const b = perf.bars[Math.min(k++, perf.bars.length - 1)]; t += b ? b.beats * b.spb : 1; } return t;
    },
    fadeOut(t, dur = 1.4) { endT = t; for (const n of [bus, wet]) { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(level, t); n.gain.setTargetAtTime(0, t, dur / 3); } const ms = Math.max(0, (t + dur * 2.2 + 2.5 - ctx.currentTime) * 1000); if (ctx.state !== 'closed' && typeof setTimeout === 'function') setTimeout(() => deck.dispose(), ms); },
    schedule(until, busy = 0) {
      if (killed || next == null) return;
      for (;;) {
        while (qi < queue.length) { const q = queue[qi]; if (q.t > until) return; qi++; if (q.t < endT - 0.02) { if (q.t >= ctx.currentTime - 0.06) playNote(ctx, bank, strip(q.e.part, q.e.inst), { inst: q.e.inst, m: q.e.m, v: q.e.v, d: q.d, t: Math.max(q.t, ctx.currentTime + 0.001), lfo }); } }
        if (next >= endT || next > until) return; if (i >= perf.bars.length && !perf.gen()) return;
        const b = perf.bars[i]; if (next < ctx.currentTime - 0.05) next = ctx.currentTime + 0.08; // the page stalled: slide the timeline instead of rushing
        b.events.forEach((e) => { const p = partOf.get(e.part); if (p && p.b > busy + 0.08) e.off = true; });
        queue = b.events.filter((e) => !e.off).map((e) => ({ e, t: Math.max(next, next + e.t * b.spb + e.late), d: e.d * b.spb })).sort((x, y) => x.t - y.t); qi = 0;
        marks = marks.filter((m) => m.t > ctx.currentTime - 1); marks.push({ t: next, sec: b.bar === 0 }); if (b.beats === 4 && b.spb * 4 > 2.6) marks.push({ t: next + 2 * b.spb, sec: false });
        next += b.beats * b.spb; cur = b; i++; perf.pos = i; perf.bars[i - 3] && (perf.bars[i - 3] = { ...perf.bars[i - 3], events: [] });
      }
    },
    dispose() { if (killed) return; killed = true; try { lfo.stop(); } catch { /* never started */ } bus.disconnect(); wet.disconnect(); strips.clear(); },
  };
  return deck;
}

export function createMusic(ctx, bank, mixer, { seed = (Math.random() * 1e9) | 0 } = {}) {
  let list = null, deck = null, pending = null, env = { busy: 0, season: null }, count = seed, gapUntil = 0, lastTune = {}, parked = new Map(), enabled = true;
  const make = (mood) => {
    const names = MOODS[mood]; let name = names[0]; if (names.length > 1) { const pool = names.filter((n) => n !== lastTune[mood]); name = lastTune[mood] ? pool[count % pool.length] : names[0]; }
    const old = parked.get(mood); let perf;
    if (old && !old.perf.done && ctx.currentTime - old.at < 240) { perf = old.perf; parked.delete(mood); }
    else { lastTune[mood] = name; count = (count * 1103515245 + 12345) & 0x7fffffff; perf = createPerf(name, { seed: count, season: env.season, shift: mood === 'title' ? 0 : [0, 0, 1, -1][count % 4] }); }
    return { mood, deck: createDeck(ctx, bank, mixer, perf), slow: false };
  };
  const m = {
    get mood() { return list; }, get deck() { return deck?.deck; }, get tonic() { return deck?.deck.now ? deck.deck.now.key : 0; }, get minor() { return !!deck?.deck.now?.minor; }, get chords() { return deck?.deck.now?.chords; }, get tune() { return deck?.deck.perf.name; },
    set(mood, { section = false } = {}) { if (!MOODS[mood]) return; if (list === mood) { if (pending) pending.section &&= section; return; } list = mood; if (pending) { pending.deck.dispose(); pending = null; } if (deck?.mood === mood && !deck.leaving) return; pending = make(mood); pending.section = section; gapUntil = 0; },
    setEnv(e) { Object.assign(env, e); }, enable(v) { enabled = v; },
    tick(look = 0.55) {
      const now = ctx.currentTime; if (!enabled) return;
      if (pending) {
        pending.deck.prepare(2);
        if (pending.deck.ready) {
          const live = deck && deck.deck.started && !deck.deck.finished, at = live ? deck.deck.boundary(now + 0.3, pending.section) : Math.max(now + 0.15, gapUntil);
          if (!live || at < now + look + 0.4) {
            if (live) { deck.deck.fadeOut(at, 1.5); if (['openCalm', 'openBusy', 'prep', 'evening', 'rain'].includes(deck.mood)) parked.set(deck.mood, { perf: deck.deck.perf, at: now }); } else if (deck) { const d = deck.deck; setTimeout(() => d.dispose(), 4000); }
            pending.deck.start(at, live ? 0.25 : 0.03); deck = pending; pending = null;
          }
        }
      }
      if (deck) {
        deck.deck.prepare(1); deck.deck.schedule(now + look, env.busy);
        if (deck.deck.finished && !pending) { gapUntil = deck.deck.endTime + (list === 'title' ? 2.5 : 4 + (count % 5)); pending = make(list); pending.section = false; }
      }
    },
    dispose() { deck?.deck.dispose(); pending?.deck.dispose(); deck = pending = null; },
  };
  return m;
}
export { createPerf };
