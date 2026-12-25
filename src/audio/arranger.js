// Turns a tune into an endless stream of performed bars: form, voice leading, bass lines, fills, solos, ornaments, dynamics.
// Pure and deterministic for a given seed (no WebAudio, no clock), so tests can check every note.
import { rng } from '../core/rng.js';
import { THEME_3, THEME_4 } from './tunes.js';
import { bassNote, mod, nearest, parseChords, parseMelody, scaleFor, step, voice } from './theory.js';

const move = (c, k) => ({ ...c, root: mod(c.root + k, 12), bass: mod(c.bass + k, 12), fifth: mod(c.fifth + k, 12), tones: c.tones.map((t) => mod(t + k, 12)), color: c.color.map((t) => mod(t + k, 12)), scale: scaleFor(c).map((t) => mod(t + k, 12)).sort((a, b) => a - b) });
const CODA = {
  4: { major: ['F | Dm7 G7 | C6 | C6', 'A4:2 C5:2 E5:3 D5:1 | F5:2 D5:2 B4:4 | C5:8 | r:8'], minor: ['F | E7 | Am | Am', 'A4:2 C5:2 F5:3 E5:1 | D5:2 B4:2 G#4:4 | A4:8 | r:8'] },
  3: { major: ['F | G7 | C6 | C6', 'A4:2 C5:2 E5:2 | D5:3 C5:1 B4:2 | C5:6 | r:6'], minor: ['Dm | E7 | Am | Am', 'A4:2 D5:2 F5:2 | E5:2 D5:2 G#4:2 | A4:6 | r:6'] },
};
const FORMS = [['intro', 'A', 'A', 'B', 'A', 'solo', 'quote', 'B', 'A', 'coda'], ['intro', 'A', 'B', 'A', 'quote', 'solo', 'A', 'B', 'A', 'coda'], ['intro', 'quote', 'A', 'B', 'solo', 'A', 'B', 'A', 'coda']];
const ENERGY = { intro: 0.25, A: 0.5, B: 0.7, C: 0.75, solo: 0.8, quote: 0.62, coda: 0.4 };
const SEASON_LEAD = ['flute', 'guitar', 'accordion', 'musicbox'];
const SEASON_PART = [['flute', 'fills', { g: 0.26, p: 0.45, s: 0.4, e: 0.45 }], ['shaker', 'eights', { g: 0.16, p: 0.45, s: 0.08, e: 0.55 }], ['accordion', 'pad', { g: 0.2, p: -0.4, s: 0.35, e: 0.5 }], ['musicbox', 'fills', { g: 0.24, p: 0.45, s: 0.5, e: 0.3 }]];
const LEAD_MIX = { piano: 1, clarinet: 0.62, accordion: 0.5, guitar: 1.05, flute: 0.55, musicbox: 0.62, vibes: 0.72, marimba: 0.85, pizz: 0.95, glock: 0.4 };
const SUSTAINED = new Set(['clarinet', 'accordion', 'flute', 'strings']);
// Playable range of each melodic instrument.
export const RANGE = { guitar: [40, 88], piano: [30, 98], bass: [26, 50], clarinet: [50, 90], accordion: [50, 94], flute: [60, 98], strings: [43, 84], musicbox: [60, 104], glock: [72, 108], vibes: [53, 96], marimba: [45, 96], pizz: [43, 91] };

const CELLS = { // solo rhythms, eighths (negative = rest)
  4: [[1, 1, 2, 3, 1], [-1, 1, 1, 1, 2, 2], [3, 1, 2, -2], [-2, 1, 1, 1, 1, 2], [1, 1, 1, 1, 4], [2, 1, 3, -2], [3, 3, 2], [1, 2, 1, 4]],
  3: [[2, 1, 1, 2], [3, 1, 2], [-1, 1, 1, 1, 2], [1, 1, 1, 1, 2], [2, 4], [1, 1, 4], [4, -2]],
  6: [[1, 1, 1, 2, 1], [2, 1, 3], [2, 1, 2, 1], [3, 1, 1, 1], [-1, 1, 1, 3]],
};

export function createArranger(tune, { seed = 1, season = null, shift = 0 } = {}) {
  const r = rng(seed), len = tune.meter * 2, key = tune.key + shift, compound = !!tune.compound;
  const minor = /^A(m|m7)\b/.test(tune.A.chords.trim());
  const build = (s) => {
    const mel = parseMelody(s.mel), ch = parseChords(s.chords, len);
    return ch.map((chs, i) => ({ ch: chs.map((x) => ({ ...x, c: move(x.c, key) })), mel: (mel[i] || []).map((n) => ({ ...n, m: n.m == null ? null : n.m + key })) }));
  };
  const coda = CODA[tune.meter][minor ? 'minor' : 'major'];
  const src = { A: build(tune.A), B: build(tune.B), C: tune.C && build(tune.C), quote: build(tune.meter === 3 ? THEME_3 : THEME_4), coda: build({ chords: coda[0], mel: coda[1] }) };
  let form = [...(tune.form || r.pick(FORMS))];
  if (tune.C && !tune.form) form.splice(form.lastIndexOf('B'), 0, 'C');
  // Fast tunes get a second trip through the middle so that no performance is shorter than about two and a half minutes.
  const secs = () => form.reduce((n, s) => n + (src[s]?.length ?? 4), 0) * tune.meter * 60 / tune.bpm;
  while (secs() < 130) form.splice(form.length - 1, 0, ...r.pick([['solo', 'B', 'A'], ['B', 'solo', 'quote', 'A'], ['quote', 'A', 'B', 'A']]));
  const parts = tune.parts.map(([inst, role, o]) => ({ inst, role, g: 1, p: 0, s: 0.2, b: 0, e: 0, ...o }));
  if (season != null && !tune.festive && !tune.quiet) { const [inst, role, o] = SEASON_PART[season]; if (!parts.some((p) => p.inst === inst) && !(role === 'eights' && tune.bpm < 90)) parts.push({ inst, role, b: 0, ...o }); }
  parts.forEach((p, i) => { p.id = `${p.inst}.${p.role}`; p.i = i; });
  let si = -1, bi = 0, bars = null, sec = null, lead = null, aCount = 0, total = 0, done = false, prevV = null, prevB = null, prevC = null, lastLead = null, energy = 0.4;

  const chordAt = (bar, t) => { let c = bar.ch[0].c; for (const x of bar.ch) if (x.t <= t + 0.01) c = x.c; return c; };

  function ornament(src2, amt) {
    return src2.map((bar, i) => {
      const out = []; const next = src2[i + 1]?.mel.find((n) => n.m != null && n.t === 0);
      bar.mel.forEach((n, j) => {
        const c = chordAt(bar, n.t), prev = out[out.length - 1];
        if (n.m != null && n.t === len / 2 && len === 8 && prev && prev.d >= 2 && prev.t + prev.d === n.t && prev.m != null && r.chance(amt * 0.45)) { prev.d -= 1; out.push({ ...n, t: n.t - 1, d: n.d + 1, push: true }); return; }
        if (n.m != null && n.d >= 4 && r.chance(amt * 0.5)) { const k = r.chance(0.6) ? 1 : -1, nb = step(c.scale, n.m, k); out.push({ ...n, d: n.d - 2 }, { m: nb, d: 1, t: n.t + n.d - 2, soft: true }, { m: n.m, d: 1, t: n.t + n.d - 1, soft: true }); return; }
        if (n.m != null && n.d === 2 && n.t % 2 === 0 && r.chance(amt * 0.16)) { const a = bar.mel[j + 1]; const up = a?.m != null ? Math.sign(a.m - n.m) || 1 : 1; out.push({ ...n, d: 1 }, { m: step(c.scale, n.m, up), d: 1, t: n.t + 1, soft: true }); return; }
        if (n.m == null && n.d >= 2 && j === bar.mel.length - 1 && next && r.chance(amt * 0.55)) { out.push({ ...n, d: n.d - 1 }, { m: step(c.scale, next.m, -1), d: 1, t: len - 1, soft: true }); return; }
        const o = { ...n }; if (n.m != null && n.d >= 2 && r.chance(amt * 0.22)) o.grace = step(c.scale, n.m, r.chance(0.7) ? 1 : -1); out.push(o);
      });
      return { ...bar, mel: out };
    });
  }
  function solo(src2, lo, hi) {
    const cells = CELLS[compound ? 6 : tune.meter]; let pos = lo + Math.floor((hi - lo) * 0.45), dir = 1, motif = null;
    return src2.map((bar, i) => {
      const ph = i % 4, cell = ph === 1 && r.chance(0.65) ? motif : r.pick(cells); if (ph === 0) motif = cell;
      let t = 0; const mel = [];
      for (const raw of cell) {
        const d = Math.abs(raw); if (raw < 0) { mel.push({ m: null, d, t }); t += d; continue; }
        const c = chordAt(bar, t); let m = pos;
        const strong = t === 0 || d >= 2 || bar.ch.some((x) => x.t === t);
        if (strong) { const leap = r.chance(0.2) ? dir * r.pick([5, 7]) : dir * r.pick([1, 2, 3]); m = nearest(c.tones, pos + leap, lo, hi); if (m === pos) m = nearest(c.tones, pos + dir * 4, lo, hi); }
        else m = step(c.scale, pos, dir);
        if (m >= hi - 2) dir = -1; else if (m <= lo + 2) dir = 1; else if (r.chance(0.28)) dir = -dir;
        m = Math.max(lo - 1, Math.min(hi + 1, m)); pos = m; mel.push({ m, d, t }); t += d;
      }
      if (ph === 3) { // breathe at the end of every phrase
        const keep = mel.filter((n) => n.t < len / 2); const l = keep[keep.length - 1]; if (l) { l.d = Math.min(l.d + 1, len / 2 + 1 - l.t); if (l.m != null) l.m = nearest(chordAt(bar, l.t).tones, l.m, lo, hi); }
        return { ...bar, mel: keep };
      }
      return { ...bar, mel };
    });
  }
  function nextSection() {
    si++; bi = 0; if (si >= form.length) { done = true; return; }
    sec = form[si]; if (sec === 'A') aCount++;
    energy = ENERGY[sec] + (sec === 'A' ? Math.min(0.22, (aCount - 1) * 0.1) : 0) + (tune.quiet ? -0.15 : 0);
    if (sec === 'intro') { bars = src.A.slice(0, tune.intro ?? (len === 6 ? 4 : 2)).map((b) => ({ ...b, mel: [] })); if (len === 8 && !tune.intro && tune.bpm > 90) bars = [...bars, ...bars]; lead = null; return; }
    const list = tune.leads; let L = list[(si + (seed % list.length)) % list.length];
    if (season != null && !tune.festive && !tune.quiet && (sec === 'A' || sec === 'quote') && r.chance(0.35)) L = SEASON_LEAD[season];
    if (L === lastLead && list.length > 1 && sec !== 'coda') L = list[(list.indexOf(L) + 1) % list.length] || list[0];
    if (sec === 'coda') L = lastLead || list[0];
    if (L !== lead) lastLead = L; lead = L;
    if (sec === 'solo') { const o = 12 * (tune.leadOct?.[L] ?? 0); bars = solo(src.A, 65 + Math.max(-5, Math.min(4, key)) + (o < 0 ? -5 : 0), 81 + Math.max(-5, Math.min(3, key)) + (o < 0 ? -5 : 0)); }
    else bars = ornament(src[sec], sec === 'coda' ? 0 : aCount <= 1 && sec === 'A' ? 0.12 : 0.55);
  }

  const swing = (t) => { const b = Math.floor(t / 2), f = t / 2 - b, s = tune.swing; return b + (f < 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s)); };

  function bar({ busy = 0 } = {}) {
    if (!bars || bi >= bars.length) nextSection();
    if (done) return null;
    if (sec === 'intro') energy = bi * 2 >= bars.length ? 0.46 : 0.3;
    const cur = bars[bi], next = bars[bi + 1] || src[form[si + 1]]?.[0] || src.A[0], ev = [], last = bi === bars.length - 1;
    const isCoda = sec === 'coda', rit = isCoda ? [1, 1.07, 1.2, 1.2][bi] : 1, end = isCoda && bi >= 2;
    const phr = bi % 4, arch = [0.9, 0.98, 1.06, 0.94][phr] * (0.9 + energy * 0.2);
    const add = (part, inst, t, m, d, v, late = 0) => { const a = swing(t), b = swing(Math.min(t + d, len + 4)); ev.push({ t: a, d: Math.max(0.08, b - a), inst, m, v: Math.max(0.05, Math.min(1, v * arch)), part: part.id, late: late + (r() + r() - 1) * 0.009 }); };
    // --- lead ---
    const leadPart = lead && { id: 'lead', inst: lead };
    if (lead) {
      let o = 12 * (sec === 'solo' ? 0 : tune.leadOct?.[lead] ?? 0);
      const [lo, hi] = RANGE[lead], ms = cur.mel.filter((n) => n.m != null).map((n) => n.m); if (ms.length) { if (Math.max(...ms) + o > hi) o -= 12; if (Math.min(...ms) + o < lo) o += 12; }
      const st = tune.stacc ?? (SUSTAINED.has(lead) ? 0.94 : 1.05);
      cur.mel.forEach((n) => {
        if (n.m == null) return; const strong = n.t === 0 ? 0.1 : n.t % 4 === 0 ? 0.05 : n.t % 2 ? -0.05 : 0;
        const contour = Math.max(-0.08, Math.min(0.1, (n.m - 72 - key) * 0.012)), v = 0.68 + strong + contour - (n.soft ? 0.14 : 0) + (r() - 0.5) * 0.08;
        if (n.grace != null && lead !== 'piano') { add(leadPart, lead, n.t, n.grace + o, 0.35, v * 0.6, -0.05); }
        add(leadPart, lead, n.t, n.m + o, n.d * st, v, 0.006);
        if (lead === 'piano' && n.d >= 3 && energy > 0.65 && r.chance(0.5)) { const c = chordAt(cur, n.t); add(leadPart, lead, n.t, nearest(c.tones, n.m + o - 6, n.m + o - 9, n.m + o - 3), n.d, v * 0.55, 0.012); } // a sixth or third under long tones
      });
    }
    // --- shared harmony ---
    const vs = cur.ch.map((x) => { const v = voice(x.c, prevV, { lo: 50, hi: 68, jazz: !!tune.jazz }); prevV = v;
      // never leave a comping note a semitone (or minor ninth) under a held lead note: move it to the nearest free chord tone
      const held = lead ? cur.mel.filter((n) => n.m != null && n.d >= 1.5 && n.t < x.t + x.d && n.t + n.d > x.t).map((n) => mod(n.m, 12)) : [];
      const bad = (m) => held.some((h) => mod(h - m, 12) === 1); if (!v.some(bad)) return { ...x, v };
      const free = [...x.c.tones, ...x.c.color].filter((t) => !bad(t)), w = []; for (const m of v) { let n = m; if (bad(m)) { let bd = 99; for (let q = 48; q <= 70; q++) if (free.includes(mod(q, 12)) && !v.includes(q) && !w.includes(q) && !v.some((o) => o !== m && Math.abs(o - q) === 1) && Math.abs(q - m) < bd) { bd = Math.abs(q - m); n = q; } if (bd === 99) continue; } w.push(n); }
      while (w.length < 4) w.push(w[0] + 12); return { ...x, v: w.sort((a, b) => a - b) }; });
    const at = (t) => { let q = vs[0]; for (const x of vs) if (x.t <= t + 0.01) q = x; return q; };
    const rests = []; { let t = 0; const ms = cur.mel.filter((n) => n.m != null); for (const n of ms) { if (n.t - t >= 2) rests.push([t, n.t]); t = Math.max(t, n.t + Math.min(n.d, 3)); } if (len - t >= 2) rests.push([t, len]); }
    const nextRoot = next.ch[0].c.bass;
    for (const p of parts) {
      if (p.e > energy + 0.001 || p.b > busy + 0.08) continue; if (p.inst === lead && p.role !== 'travis' && ['counter', 'fills', 'sparkle'].includes(p.role)) continue;
      if (end && (p.role in DRUM || bi === 3)) continue;
      const RG = RANGE[p.inst], A = (t, m, d, v, late) => (p.role === 'counter' || p.role === 'fills') && lead && cur.mel.some((n) => n.m != null && n.d >= 1.5 && n.t < t + d && n.t + n.d > t && mod(n.m - m, 12) === 1) ? null : add(p, p.inst, t, RG && m < RG[0] ? m + 12 : m, d, v, late);
      if (end) { const c = vs[0]; if (p.inst === 'bass') A(0, bassNote(c.c.bass), len, 0.6); else if (['guitar', 'piano', 'strings'].includes(p.inst)) c.v.forEach((m, i) => A(0, m, len, 0.5, i * 0.05)); else if (p.role === 'sparkle') c.v.forEach((m, i) => A(2 + i * 0.5, m + 24, 3, 0.4)); continue; }
      if (DRUM[p.role] && !MELODIC.has(p.inst)) { DRUM[p.role]({ p, add, r, len, bi, last: last && !isCoda, energy, busy }); continue; }
      ROLE[p.role]({ A, r, len, bi, vs, at, cur, next, nextRoot, rests, compound, lead, energy, key, inst: p.inst, S: (t, v, d, vel, up) => { const q = up ? [...v].reverse() : v; q.forEach((m, i) => A(t, m, d, vel * (1 - i * 0.03), i * 0.011)); }, get pb() { return prevB; }, set pb(x) { prevB = x; }, get pc() { return prevC; }, set pc(x) { prevC = x; } });
    }
    const out = { beats: tune.meter, spb: (60 / tune.bpm) * rit, events: ev.sort((a, b) => a.t - b.t), section: sec, bar: bi, chords: cur.ch, lead, energy, tonic: mod(key + (minor ? 9 : 0), 12), key: mod(key, 12), minor };
    bi++; total++; if (si === form.length - 1 && bi >= bars.length) { out.last = true; done = true; }
    return out;
  }
  const insts = new Set(tune.leads); parts.forEach((p) => { if (RANGE[p.inst]) insts.add(p.inst); }); if (season != null && !tune.festive && !tune.quiet) insts.add(SEASON_LEAD[season]);
  return { bar, parts, form, insts: [...insts], tune, get done() { return done; }, leadMix: LEAD_MIX };
}

const MELODIC = new Set(Object.keys(RANGE));
const gb = (pc) => 40 + mod(pc - 40, 12); // guitar thumb register
const ROLE = {
  travis({ A, r, len, at, bi }) {
    const pat = [[0, 'b'], [1, 2], [2, 1], [3, 3], [4, 'f'], [5, 2], [6, 1], [7, 3]], alt = [[0, 'b'], [1.99, 2], [3, 3], [4, 'f'], [5, 2], [6, 3], [7, 1]];
    for (const [t, k] of bi % 4 === 3 ? alt : pat) { if (t >= len) break; const q = at(t); const m = k === 'b' ? gb(q.c.bass) : k === 'f' ? gb(q.t > 0 ? q.c.bass : q.c.fifth) : q.v[k]; if (typeof k === 'number' && r.chance(0.12)) continue; A(t, m, k === 'b' || k === 'f' ? 3.6 : 2.6, k === 'b' ? 0.62 : k === 'f' ? 0.52 : 0.4 + (k === 3 ? 0.08 : 0)); }
  },
  waltzArp({ A, at, r, bi }) { const p = bi % 2 ? [1, 2, 3, 2, 1] : [0, 1, 2, 3, 2]; A(0, gb(at(0).c.bass), 5.5, 0.6); p.forEach((k, i) => { if (i === 4 && r.chance(0.35)) return; A(i + 1, at(i + 1).v[k], 3, 0.38 + (i === 1 ? 0.08 : 0)); }); },
  drops({ A, at, r, len }) { A(0, gb(at(0).c.bass), len, 0.55); const p = len === 6 ? [2, 3, 4] : [2, 3, 4, 6]; p.forEach((t, i) => { if (i === 3 && r.chance(0.4)) return; const q = at(t); A(t, q.v[(i + 1) % 4], len - t + 1, 0.42 - i * 0.03); }); },
  roll({ vs, A, r }) { vs.forEach((q) => { if (r.chance(0.2)) return; q.v.forEach((m, i) => A(q.t, m, q.d, 0.4 - i * 0.02, 0.02 + i * 0.045)); }); },
  halfs({ vs, S, len, r }) { for (const q of vs) { S(q.t, q.v.slice(1), q.d * 0.92, 0.42); if (q.d >= 6 && r.chance(0.6)) S(q.t + (len === 6 ? 4 : 5), q.v.slice(1), 2, 0.3); } },
  lofi({ at, S, bi, r }) { S(0, at(0).v, 2.6, 0.46); S(bi % 2 ? 5 : 3, at(4).v.slice(1), 1.6, 0.34); if (r.chance(0.35)) S(7, at(7).v.slice(2), 0.9, 0.28); },
  comp({ at, S, r, vs, len, energy }) { const opts = len === 6 ? [[2, 4], [3], [2]] : vs.length > 1 ? [[0, 5], [1, 4], [0, 4], [3, 7]] : [[0, 3], [3, 6], [1, 5], [3], [2, 5], [7]]; for (const t of r.pick(opts)) S(t, at(t).v.slice(energy > 0.7 ? 0 : 1), r.chance(0.3) ? 2 : 0.8, 0.38 + r() * 0.12); },
  bossa({ A, S, at, bi, vs, inst, r, nextRoot, ...x }) {
    if (inst === 'bass') return bass2({ A, at, vs, nextRoot, r }, [[0, 'r', 2.6, 0.72], [3, 'f', 0.8, 0.5], [4, 'f', 2.6, 0.66], [7, 'a', 0.8, 0.46]]);
    A(0, gb(at(0).c.bass), 3, 0.44); A(4, gb(at(4).t ? at(4).c.bass : at(4).c.fifth), 3, 0.38);
    for (const t of bi % 2 ? [1, 4, 6] : [0, 3, 6]) if (!r.chance(0.08)) S(t, at(t).v, t === 6 ? 1.7 : 1.1, t === 3 || t === 4 ? 0.5 : 0.42);
  },
  samba({ A, S, at, bi, vs, inst, r, nextRoot }) {
    if (inst === 'bass') return bass2({ A, at, vs, nextRoot, r }, [[0, 'r', 2.2, 0.6], [3, 'r', 0.8, 0.42], [4, 'f', 2.6, 0.8], [7, 'r', 0.8, 0.42]]);
    for (const t of bi % 2 ? [1, 3, 5, 6] : [0, 2, 5, 7]) if (!r.chance(0.08)) S(t, at(t).v, 0.8, t % 2 ? 0.46 : 0.4);
  },
  pompe({ S, at, r }) { for (const t of [0, 2, 4, 6]) S(t, at(t).v, t % 4 ? 0.55 : 1.2, t % 4 ? 0.56 : 0.44); if (r.chance(0.3)) S(7, at(7).v.slice(1), 0.4, 0.26, true); },
  freddie({ S, at }) { for (const t of [0, 2, 4, 6]) S(t, at(t).v.slice(0, 3), 1.5, t % 4 ? 0.46 : 0.38); },
  strum({ S, A, at, r }) { A(0, gb(at(0).c.bass), 2, 0.6); S(2, at(2).v, 1.4, 0.48); A(4, gb(at(4).t ? at(4).c.bass : at(4).c.fifth), 2, 0.54); S(6, at(6).v, 1.2, 0.5); if (r.chance(0.7)) S(3, at(3).v.slice(1), 0.8, 0.28, true); if (r.chance(0.6)) S(7, at(7).v.slice(1), 0.8, 0.3, true); },
  waltz({ A, S, at, bi, vs, inst, r, nextRoot, ...x }) {
    if (inst === 'bass') { const q = at(0); const alt = bi % 4 === 2 && q.c.bass === q.c.root; return bass2({ A, at, vs, nextRoot, r }, bi % 4 === 3 ? [[0, 'r', 3.4, 0.72], [4, 'a', 1.8, 0.5]] : [[0, alt ? 'f' : 'r', 4.6, 0.72]]); }
    A(0, gb(at(0).c.bass), 3, 0.56); S(2, at(2).v.slice(1), 1.5, 0.42); S(4, at(4).v.slice(1), 1.4, 0.36);
  },
  waltzOff({ S, at, bi }) { if (bi % 2) S(2, at(2).v.slice(1), 3.4, 0.34); else { S(2, at(2).v.slice(1), 1.2, 0.36); S(4, at(4).v.slice(1), 1.2, 0.3); } },
  jig({ A, S, at, inst, vs, nextRoot, r }) { if (inst === 'bass') return bass2({ A, at, vs, nextRoot, r }, [[0, 'r', 2.4, 0.74], [3, 'f', 2.2, 0.58]]); A(0, gb(at(0).c.bass), 2, 0.58); S(2, at(2).v.slice(1), 0.9, 0.42, true); S(3, at(3).v.slice(1), 1.4, 0.46); S(5, at(5).v.slice(1), 0.9, 0.38, true); },
  offbeats({ A, at, r, len, compound, bi }) { const ts = compound ? [2, 5] : len === 6 ? [2, 4] : bi % 2 ? [2, 3, 6] : [2, 6, 7]; ts.forEach((t, i) => A(t, at(t).v[r.pick([2, 3])] + 12, 0.7, 0.44 - i * 0.04)); },
  oompah({ A, at }) { A(0, gb(at(0).c.bass) + (gb(at(0).c.bass) < 43 ? 12 : 0), 0.8, 0.6); const f = gb(at(4).t ? at(4).c.bass : at(4).c.fifth); for (const t of [2, 6]) at(t).v.slice(1, 3).forEach((m) => A(t, m, 0.6, 0.46)); A(4, f + (f < 43 ? 12 : 0), 0.8, 0.54); },
  stabs({ S, at, bi, r }) { if (bi % 2 === 0) return; for (const t of r.pick([[3], [3, 7], [1, 3]])) S(t, at(t).v.slice(1), 0.6, 0.44); },
  pad({ vs, A }) { for (const q of vs) [q.v[0], q.v[2], q.v[3]].forEach((m, i) => A(q.t, m, q.d + 0.6, 0.5 - i * 0.05)); },
  two(x) { bass2(x, x.vs.length > 1 ? [[0, 'r', 3.4, 0.7], [4, 'r', 3.2, 0.64]] : x.len === 6 ? [[0, 'r', 5, 0.7]] : [[0, 'r', 3.5, 0.72], [4, 'f', 2.8, 0.6], ...(x.r.chance(0.35) ? [[7, 'a', 0.9, 0.44]] : [])]); },
  long(x) { bass2(x, x.vs.map((q) => [q.t, 'r', q.d * 0.96, 0.6])); },
  walk(x) {
    const { A, at, vs, nextRoot, r } = x; let prev = x.pb ?? null;
    for (let b = 0; b < 4; b++) {
      const t = b * 2, q = at(t), end = vs.find((y) => y.t > t); const lastOf = (end ? end.t : 8) - t <= 2; let m;
      if (q.t === t) m = bassNote(q.c.bass, 28, prev);
      else if (lastOf) { const tgt = bassNote(end ? end.c.bass : nextRoot, 28, prev); m = r.chance(0.5) ? step(q.c.scale, tgt, tgt > 40 ? -1 : 1) : tgt + (tgt > 40 || (prev ?? 36) > tgt === false ? -1 : 1); if (m < 28) m = tgt + 1; }
      else { const dir = prev > 41 ? -1 : prev < 33 ? 1 : r.pick([1, -1]); m = b === 1 ? nearest(q.c.tones, prev + dir * 4, 28, 48) : r.chance(0.5) ? nearest([q.c.fifth, ...q.c.tones], prev + dir * 3, 28, 48) : step(q.c.scale, prev, dir); if (m === prev) m = step(q.c.scale, prev, dir); }
      m = Math.max(27, Math.min(49, m)); A(t, m, 1.85, b % 2 ? 0.66 : 0.72); prev = m;
    }
    if (r.chance(0.12)) A(7, prev, 0.6, 0.4); x.pb = prev;
  },
  counter(x) { // guide-tone line below the lead, with a little answer when the lead holds
    const { vs, A, r, bi, cur, key } = x; if (bi % 8 < 2 && r.chance(0.5)) { x.pc = null; return; }
    const lo = 58 + Math.max(-4, Math.min(3, key)), hi = lo + 14;
    vs.forEach((q) => {
      const gt = q.c.tones.filter((t) => t !== q.c.root && t !== q.c.fifth), m = nearest(gt.length ? gt : q.c.tones, x.pc ?? lo + 7, lo, hi); x.pc = m;
      const hold = cur.mel.find((n) => n.m != null && n.d >= 4 && n.t >= q.t);
      if (hold && q.d >= 6 && r.chance(0.55)) { A(q.t + 1, m, Math.max(1, hold.t - q.t), 0.46); const s0 = hold.t + 1; const a = nearest(q.c.tones, m + 3, lo, hi + 3), b = nearest(q.c.tones, a + 4, lo, hi + 5); A(s0, step(q.c.scale, a, -1), 1, 0.4); A(s0 + 1, a, 1, 0.44); if (b !== a) A(s0 + 2, b, Math.max(1, x.len - s0 - 2), 0.46); }
      else A(q.t + (q.d >= 6 ? 1 : 0), m, q.d - (q.d >= 6 ? 1.3 : 0.2), 0.46);
    });
  },
  fills({ rests, A, at, r, inst }) { for (const [a, b] of rests) { if (b - a < 2 || r.chance(0.35)) continue; let m = nearest(at(a).c.tones, inst === 'flute' ? 79 : 86), up = r.chance(0.6) ? 1 : -1; const n = Math.min(4, Math.floor(b - a - 0.5) + 1); for (let i = 0; i < n; i++) { const q = at(a + 0.5 + i); A(a + 1 + i >= b ? b - 0.5 : a + 1 + i, m, i === n - 1 ? 2 : 0.9, 0.42 + i * 0.03); m = i % 2 ? nearest(q.c.tones, m + up * 4) : step(q.c.scale, m, up); if (i === n - 2) m = nearest(q.c.tones, m); } } },
  sparkle({ rests, A, at, r, bi, inst }) {
    if (!rests.length || r.chance(0.45)) return; const [a, b] = r.pick(rests), q = at(a), base = inst === 'glock' || inst === 'musicbox' ? 24 : 12;
    const idx = r.pick([[1, 2, 3], [3, 2, 1], [0, 2, 3], [2, 3], [3, 1]]); idx.forEach((k, i) => { const t = a + (b > a + 2 ? 0.99 : 0.5) + i * (b - a >= 4 ? 1 : 0.5); if (t < b + 0.5 && t < 7.9) A(t, at(t).v[k] + base, 2.5, 0.44 - i * 0.04); });
  },
  eights() {},
};
function bass2(x, pat) {
  const { A, at, vs, nextRoot } = x;
  for (const [t, k, d, v] of pat) {
    const q = at(t); let kind = k; if (vs.length > 1 && q.t > 0 && k === 'f') kind = 'r';
    let m; const root = bassNote(q.c.bass, 28);
    if (kind === 'r') m = root; else if (kind === 'f') { m = bassNote(q.c.bass === q.c.root ? q.c.fifth : q.c.root, 28); if (m < root && root - m > 7) m += 12; if (m > 45) m -= 12; if (m < 28) m += 12; }
    else { const tgt = bassNote(nextRoot, 28); m = step(q.c.scale, tgt, tgt >= root ? -1 : 1); if (m < 28) m = step(q.c.scale, tgt, 1); }
    A(t, m, d, v, -0.002);
  }
}
const D = (p, add) => (t, i, v, late) => add(p, i, t, 60, 1, v, late);
const DRUM = {
  ballad({ p, add, r, last, len }) { const d = D(p, add); for (let t = 0; t < len; t += 2) d(t, 'swirl', t % 4 ? 0.5 : 0.4); d(0, 'kick', 0.4); d(2, 'tap', 0.42); d(6, 'tap', 0.46); if (r.chance(0.3)) d(7, 'tap', 0.22); if (last) [5, 5.5, 7].forEach((t) => d(t, 'tap', 0.3)); },
  soft({ p, add, r, last }) { const d = D(p, add); d(0, 'kick', 0.5); if (r.chance(0.5)) d(5, 'kick', 0.34); d(2, 'tap', 0.44); d(6, 'tap', 0.5); for (const t of [1, 3, 5, 7]) if (r.chance(0.55)) d(t, 'hat', 0.24); if (last) [4, 5, 6, 7].forEach((t, i) => d(t, 'tap', 0.28 + i * 0.06)); },
  swing({ p, add, r, last, energy }) { const d = D(p, add); [0, 4].forEach((t) => d(t, 'swirl', 0.44)); [0, 2, 4, 6].forEach((t) => d(t, 'kick', 0.2)); [2, 6].forEach((t) => { d(t, 'tap', 0.5); d(t, 'hat', 0.34); }); [3, 7].forEach((t) => d(t, 'tap', 0.26)); if (r.chance(0.2 + energy * 0.2)) d(r.pick([1, 5, 7]), 'rim', 0.3); if (last) [4, 5, 6, 7].forEach((t, i) => d(t, i % 2 ? 'rim' : 'tap', 0.34 + i * 0.05)); },
  bossa({ p, add, r, last, bi, len }) { const d = D(p, add); if (p.inst === 'shaker') { for (let t = 0; t < len; t++) d(t, 'shaker', t % 4 === 0 ? 0.5 : t % 2 ? 0.26 : 0.36); return; } [0, 4].forEach((t) => d(t, 'swirl', 0.4)); [0, 4].forEach((t) => d(t, 'kick', 0.46)); [3, 7].forEach((t) => d(t, 'kick', 0.24)); for (const t of bi % 2 ? [2, 5] : [0, 3, 6]) d(t, 'rim', 0.42); [2, 6].forEach((t) => d(t, 'hat', 0.22)); if (last) d(7, 'tap', 0.4); },
  samba({ p, add, r, last, bi }) { const d = D(p, add); [0, 4].forEach((t) => d(t, 'kick', t ? 0.56 : 0.4)); [3, 7].forEach((t) => d(t, 'kick', 0.26)); for (let t = 0; t < 8; t++) d(t, 'tap', [0.3, 0.16, 0.24, 0.4, 0.2, 0.16, 0.42, 0.2][t]); for (const t of bi % 2 ? [1, 3, 6] : [0, 2, 5, 7]) if (r.chance(0.85)) d(t, 'rim', 0.32); if (last) [5, 6, 7].forEach((t) => d(t, 'frametap', 0.4)); },
  lofi({ p, add, r, bi, last }) { const d = D(p, add); d(0, 'kick', 0.6); d(bi % 2 ? 5 : 3, 'kick', 0.42, 0.012); d(2, 'rim', 0.46, 0.014); d(6, 'rim', 0.5, 0.014); for (let t = 0; t < 8; t++) if (t % 2 === 0 || r.chance(0.6)) d(t, 'hat', t % 2 ? 0.2 : 0.3); [2, 6].forEach((t) => d(t, 'tap', 0.3, 0.014)); if (last) d(7, 'kick', 0.3); },
  waltz({ p, add, r, last, bi }) { const d = D(p, add); if (p.inst === 'tamb') { d(2, 'tamb', 0.4); d(4, 'tamb', 0.34); return; } if (p.inst === 'sleigh') { d(0, 'sleigh', 0.5); d(2, 'sleigh', 0.3); d(4, 'sleigh', 0.34); if (r.chance(0.3)) d(5, 'sleigh', 0.2); return; } d(0, 'kick', 0.44); d(0, 'swirl', 0.42); d(2, 'tap', 0.38); d(4, 'tap', 0.34); if (r.chance(0.25)) d(5, 'tap', 0.2); if (bi % 2) d(4, 'hat', 0.24); if (last) [3, 4, 5].forEach((t) => d(t, 'tap', 0.3)); },
  jig({ p, add, r, bi }) { const d = D(p, add); if (p.inst === 'shaker') { for (let t = 0; t < 6; t++) d(t, 'shaker', t % 3 === 0 ? 0.5 : 0.28); return; } d(0, 'frame', 0.62); d(3, 'frame', 0.44); [2, 5].forEach((t) => d(t, 'frametap', 0.36)); if (r.chance(0.4)) d(4, 'frametap', 0.24); if (bi % 4 === 3) [1, 4].forEach((t) => d(t, 'frametap', 0.32)); },
  folk({ p, add, r, last }) { const d = D(p, add); d(0, 'frame', 0.64); d(4, 'frame', 0.54); [2, 6].forEach((t) => d(t, 'frametap', 0.44)); if (r.chance(0.5)) d(3, 'frametap', 0.26); if (r.chance(0.5)) d(7, 'frametap', 0.3); if (last) [5, 5.5, 6, 7].forEach((t) => d(t, 'frametap', 0.36)); },
  back({ p, add }) { const d = D(p, add); [2, 6].forEach((t) => d(t, 'tamb', 0.46)); },
  two({ p, add }) { const d = D(p, add); [2, 6].forEach((t) => d(t, 'tamb', 0.4)); },
  eights({ p, add, len }) { const d = D(p, add); for (let t = 0; t < len; t++) d(t, 'shaker', t % 2 ? 0.26 : 0.4); },
  groove({ p, add, r, bi }) { const d = D(p, add); for (const t of bi % 2 ? [0, 3, 4, 6, 7] : [0, 3, 6]) d(t, t % 2 ? 'wood2' : 'wood1', 0.36 + (t === 0 ? 0.1 : 0)); if (r.chance(0.3)) d(5, 'wood2', 0.22); },
};
