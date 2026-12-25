// Sound effects: recorded-style one-shots, sustained station loops, and musical cues played in the key of the current score.
import { playNote, keyOf } from './music.js';

// name: [samples, gain, { v variants, p pitch spread, s room send, n max voices, c cooldown s }]
const ONE = {
  click: ['click', 0.42, { p: 0.06, n: 3, c: 0.03, v: 2 }], hover: ['hover', 0.16, { p: 0.08, n: 2, c: 0.05 }], open: ['open', 0.4, { p: 0.03, s: 0.15, n: 1, c: 0.08 }], close: ['close', 0.36, { p: 0.03, s: 0.12, n: 1, c: 0.08 }], error: ['error', 0.42, { n: 1, c: 0.15 }], toast: ['toast', 0.3, { p: 0.03, s: 0.2, n: 1, c: 0.25 }], tab: ['page', 0.3, { v: 3, p: 0.05, n: 2, c: 0.05 }],
  page: ['page', 0.42, { v: 3, p: 0.06, s: 0.08, n: 2 }], stamp: ['stamp', 0.6, { v: 2, p: 0.04, s: 0.12, n: 2 }], pencil: ['pencil', 0.4, { v: 3, p: 0.06, s: 0.08, n: 3, c: 0.1 }],
  coin: ['coin', 0.34, { v: 4, p: 0.05, s: 0.12, n: 4, c: 0.04 }], register: ['register', 0.42, { v: 2, p: 0.015, s: 0.18, n: 2, c: 0.12 }], spend: ['spend', 0.36, { v: 2, p: 0.05, s: 0.1, n: 2, c: 0.08 }],
  doorbell: ['doorbell', 0.36, { v: 3, p: 0.02, s: 0.35, n: 2, c: 0.25 }], doorclose: ['doorclose', 0.4, { v: 2, p: 0.05, s: 0.15, n: 2, c: 0.2 }],
  stepWood: ['stepWood', 0.2, { v: 5, p: 0.08, s: 0.08, n: 5, c: 0.03 }], stepStone: ['stepStone', 0.2, { v: 5, p: 0.08, s: 0.05, n: 5, c: 0.03 }], stepGrass: ['stepGrass', 0.24, { v: 5, p: 0.1, n: 5, c: 0.03 }], stepRug: ['stepRug', 0.22, { v: 3, p: 0.08, n: 5, c: 0.03 }],
  grinder: ['grinder', 0.34, { v: 2, p: 0.03, s: 0.12, n: 2, c: 0.3 }], portafilter: ['portafilter', 0.42, { v: 2, p: 0.04, s: 0.12, n: 2 }], steam: ['steam', 0.3, { v: 2, p: 0.05, s: 0.12, n: 2, c: 0.2 }], pour: ['pour', 0.42, { v: 3, p: 0.06, s: 0.1, n: 2, c: 0.1 }], whistle: ['whistle', 0.3, { p: 0.02, s: 0.25, n: 1, c: 0.5 }],
  oven: ['ovenOpen', 0.5, { v: 2, p: 0.04, s: 0.15, n: 2 }], ding: ['ding', 0.34, { p: 0.01, s: 0.3, n: 2, c: 0.1 }], chop: ['chop', 0.44, { v: 4, p: 0.06, s: 0.08, n: 3, c: 0.05 }], knead: ['knead', 0.5, { v: 3, p: 0.08, s: 0.08, n: 2, c: 0.08 }], whisk: ['whisk', 0.36, { v: 3, p: 0.06, s: 0.08, n: 2, c: 0.1 }], ice: ['ice', 0.38, { v: 3, p: 0.07, s: 0.1, n: 2, c: 0.08 }], scoop: ['scoop', 0.4, { v: 2, p: 0.06, s: 0.08, n: 2 }],
  plate: ['plate', 0.34, { v: 4, p: 0.06, s: 0.14, n: 3, c: 0.04 }], cup: ['cup', 0.34, { v: 4, p: 0.06, s: 0.14, n: 3, c: 0.04 }], cutlery: ['cutlery', 0.22, { v: 4, p: 0.08, s: 0.2, n: 3 }], burn: ['burn', 0.42, { p: 0.03, s: 0.12, n: 1, c: 0.2 }], discard: ['trash', 0.44, { v: 2, p: 0.05, s: 0.1, n: 1 }],
  sweep: ['sweep', 0.4, { v: 3, p: 0.07, s: 0.06, n: 2, c: 0.15 }], wipe: ['wipe', 0.36, { v: 3, p: 0.07, n: 2, c: 0.15 }], water: ['splash', 0.42, { v: 3, p: 0.07, s: 0.04, n: 3, c: 0.08 }], plant: ['plant', 0.5, { v: 3, p: 0.07, n: 2, c: 0.08 }], leaf: ['leaf', 0.4, { v: 3, p: 0.08, n: 3 }], pop: ['pop', 0.42, { v: 3, p: 0.06, s: 0.08, n: 4, c: 0.03 }],
  place: ['place', 0.55, { v: 3, p: 0.06, s: 0.14, n: 2, c: 0.05 }], pickup: ['pickup', 0.42, { v: 2, p: 0.05, s: 0.08, n: 2, c: 0.05 }], whoosh: ['whoosh', 0.34, { v: 2, p: 0.06, n: 2, c: 0.08 }], shutter: ['shutter', 0.4, { p: 0.03, s: 0.14, n: 1, c: 0.3 }], sparkles: ['sparkles', 0.3, { v: 2, p: 0.01, s: 0.45, n: 2, c: 0.1 }],
  blip: ['blip', 0.2, { v: 6, p: 0.05, s: 0.06, n: 2, c: 0.055 }],
  meow: ['meow', 0.3, { v: 3, p: 0.07, s: 0.14, n: 2, c: 0.4 }], chirrup: ['chirrup', 0.3, { v: 2, p: 0.08, s: 0.12, n: 2, c: 0.3 }], woof: ['woof', 0.36, { v: 2, p: 0.08, s: 0.14, n: 2, c: 0.3 }], huff: ['huff', 0.34, { v: 2, p: 0.08, s: 0.1, n: 2, c: 0.2 }], bird: ['bird', 0.2, { v: 8, p: 0.05, s: 0.3, n: 3 }],
  tick2: ['tictoc', 0.12, { v: 2, p: 0.01, n: 2 }], churchbell: ['bell', 0.2, { p: 0, s: 0.5, n: 3 }], owl: ['owl', 0.13, { p: 0.03, s: 0.5, n: 1 }], thunder: ['thunder', 0.4, { p: 0.1, s: 0.3, n: 2, c: 1 }],
};
const LOOPS = { espresso: ['espresso', 0.26], boil: ['boil', 0.3], sizzle: ['sizzle', 0.3], mixer: ['mixer', 0.22], purr: ['purr', 0.3], fire: ['fire', 0.3] };
// Musical cues: [instrument, scale degree (0 = tonic, 7 = octave), beat time s, length s, velocity]. Transposed to the running tune.
const seq = (inst, list, dt, d, v = 0.6, t0 = 0) => list.map((n, i) => [inst, n, t0 + i * dt, d, v + i * 0.02]);
const CUES = {
  heart: { g: 0.8, notes: [['musicbox', 4, 0, 1.2, 0.6], ['musicbox', 9, 0.11, 1.4, 0.66], ['guitar', 2, 0, 1.2, 0.4], ['guitar', 4, 0.05, 1.2, 0.4]] },
  heartUp: { g: 0.95, duck: [0.5, 1.4], notes: [...seq('musicbox', [4, 9, 8, 7], 0.15, 1.6, 0.6), ['strings', 0, 0, 1.6, 0.45], ['strings', 2, 0, 1.6, 0.4], ['strings', 4, 0, 1.6, 0.4], ['piano', 7, 0.45, 2, 0.5], ['glock', 11, 0.62, 1.6, 0.45]] },
  level: { g: 1, duck: [0.18, 3], also: [['sparkles', 0.9]], notes: [['piano', 4, 0, 0.3, 0.7], ['accordion', 4, 0, 0.2, 0.62], ['accordion', 9, 0.2, 0.55, 0.72], ['piano', 9, 0.2, 0.6, 0.76], ['accordion', 8, 0.76, 0.18, 0.6], ['accordion', 7, 0.95, 0.18, 0.62], ['accordion', 9, 1.15, 0.3, 0.66], ['accordion', 11, 1.46, 1.5, 0.76], ...[0, 2, 4, 7].map((n, i) => ['guitar', n, 0.2 + i * 0.014, 0.9, 0.6]), ...[3, 5, 7].map((n, i) => ['guitar', n, 0.78 + i * 0.014, 0.6, 0.55]), ...[0, 2, 4, 7, 9].map((n, i) => ['guitar', n, 1.46 + i * 0.03, 2, 0.66]), ['bass', -7, 0.2, 0.55, 0.75], ['bass', -4, 0.78, 0.6, 0.7], ['bass', -7, 1.46, 1.8, 0.8], ['frame', 0, 0.2, 1, 0.6], ['frame', 0, 0.78, 1, 0.5], ['frame', 0, 1.46, 1, 0.72], ['tamb', 0, 1.46, 1, 0.6], ...seq('glock', [7, 9, 11, 14], 0.09, 1.6, 0.5, 1.5)] },
  recipe: { g: 0.95, duck: [0.4, 1.7], also: [['page', 0]], notes: [...seq('marimba', [0, 2, 4, 7], 0.11, 0.8, 0.6, 0.1), ['glock', 9, 0.56, 1.8, 0.55], ['glock', 11, 0.68, 1.8, 0.5], ...[0, 2, 4].map((n, i) => ['guitar', n, 0.54 + i * 0.02, 1.4, 0.5])] },
  mastered: { g: 1, duck: [0.3, 2.4], also: [['sparkles', 0.7]], notes: [...seq('piano', [0, 2, 4, 7, 9], 0.12, 1, 0.6), ['piano', 11, 0.62, 2, 0.74], ['clarinet', 7, 0.62, 1.3, 0.6], ['clarinet', 4, 0.62, 1.3, 0.45], ['bass', -7, 0.62, 1.4, 0.7], ...seq('glock', [11, 9, 11, 14], 0.1, 1.4, 0.5, 0.74)] },
  questNew: { g: 0.9, also: [['pencil', 0]], notes: [['clarinet', 4, 0.06, 0.16, 0.6], ['clarinet', 7, 0.24, 0.5, 0.66], ['pizz', 0, 0.06, 0.4, 0.6], ['pizz', 2, 0.24, 0.4, 0.6], ['pizz', 4, 0.24, 0.4, 0.5]] },
  questDone: { g: 0.95, duck: [0.4, 1.6], also: [['stamp', 0]], notes: [['clarinet', 4, 0.1, 0.14, 0.62], ['clarinet', 5, 0.25, 0.14, 0.62], ['clarinet', 6, 0.4, 0.14, 0.64], ['clarinet', 7, 0.55, 0.8, 0.72], ['guitar', 0, 0.55, 1.4, 0.6], ['guitar', 2, 0.57, 1.4, 0.55], ['guitar', 4, 0.59, 1.4, 0.55], ['glock', 11, 0.6, 1.5, 0.5], ['bass', -7, 0.55, 1, 0.7]] },
  achievement: { g: 1, duck: [0.25, 2.6], also: [['stamp', 0], ['sparkles', 1]], notes: [['accordion', 4, 0.12, 0.28, 0.62], ['accordion', 9, 0.4, 0.28, 0.66], ['accordion', 7, 0.7, 0.28, 0.66], ['accordion', 11, 1, 1.1, 0.74], ...[0, 2, 4, 7].map((n, i) => ['piano', n, 1 + i * 0.015, 1.6, 0.6]), ['bass', -3, 0.4, 0.5, 0.65], ['bass', -7, 1, 1.4, 0.76], ['frame', 0, 0.4, 1, 0.5], ['frame', 0, 1, 1, 0.66], ...seq('glock', [9, 11, 14], 0.1, 1.5, 0.48, 1.08)] },
  perfect: { g: 0.95, duck: [0.55, 0.9], also: [['sparkles', 0.12]], notes: [...seq('glock', [4, 7, 9, 11], 0.065, 1.4, 0.58), ['piano', 0, 0.2, 1.2, 0.56], ['piano', 4, 0.2, 1.2, 0.52], ['piano', 9, 0.2, 1.2, 0.56]] },
  good: { g: 0.85, notes: [['marimba', 4, 0, 0.6, 0.62], ['marimba', 7, 0.1, 0.8, 0.66], ['glock', 9, 0.1, 1, 0.4]] },
  ok: { g: 0.8, notes: [['marimba', 2, 0, 0.5, 0.52], ['marimba', 4, 0.12, 0.6, 0.5]] },
  poor: { g: 0.8, notes: [['pizz', 2, 0, 0.4, 0.55], ['pizz', 1, 0.14, 0.5, 0.5]] },
  ready: { g: 0.7, notes: [['vibes', 4, 0, 0.8, 0.55], ['vibes', 7, 0.09, 1, 0.55]] },
  served: { g: 0.7, notes: [['marimba', 0, 0.02, 0.4, 0.46], ['marimba', 4, 0.09, 0.5, 0.5]] },
  sad: { g: 0.7, notes: [['clarinet', 4, 0.1, 0.2, 0.5], ['clarinet', 2, 0.32, 0.45, 0.46]] },
  zone: { g: 1, duck: [0.15, 3.6], also: [['whoosh', 0], ['sparkles', 1.3]], notes: [...seq('guitar', [0, 2, 4, 7, 9, 11], 0.07, 2, 0.55), ['strings', 0, 0.1, 3, 0.55], ['strings', 4, 0.1, 3, 0.5], ['strings', 9, 0.1, 3, 0.5], ['clarinet', 4, 0.6, 0.18, 0.62], ['clarinet', 9, 0.8, 0.6, 0.7], ['clarinet', 8, 1.42, 0.2, 0.62], ['clarinet', 7, 1.64, 0.2, 0.62], ['clarinet', 11, 1.86, 1.3, 0.72], ['bass', -7, 0.1, 1.2, 0.75], ['bass', -4, 1.42, 0.4, 0.68], ['bass', -7, 1.86, 1.6, 0.78], ['frame', 0, 1.86, 1, 0.6], ...seq('glock', [7, 9, 11, 14, 16], 0.08, 1.8, 0.46, 1.9)] },
  festival: { g: 1, duck: [0.2, 2.6], also: [['sparkles', 0.6]], notes: [...[0, 0.18, 0.36, 0.72].map((t, i) => ['frame', 0, t, 1, 0.56 + i * 0.04]), ...[0.09, 0.27, 0.45, 0.54, 0.63, 0.72].map((t) => ['tamb', 0, t, 1, 0.5]), ['accordion', 4, 0, 0.3, 0.6], ['accordion', 7, 0.36, 0.3, 0.64], ['accordion', 9, 0.72, 1.4, 0.74], ['accordion', 4, 0.72, 1.4, 0.5], ['accordion', 7, 0.72, 1.4, 0.55], ['bass', -7, 0, 0.6, 0.7], ['bass', -7, 0.72, 1.3, 0.8]] },
  dayStart: { g: 0.9, duck: [0.5, 1.6], notes: [['musicbox', 4, 0, 0.8, 0.5], ['musicbox', 9, 0.2, 1.2, 0.6], ['musicbox', 8, 0.68, 0.6, 0.5], ['musicbox', 7, 0.86, 1.6, 0.56], ['guitar', 0, 0.2, 1.4, 0.44], ['guitar', 4, 0.23, 1.4, 0.4], ['guitar', 7, 0.86, 1.6, 0.42]] },
  dayOpen: { g: 0.95, also: [['shutter', 0], ['doorbell', 0.3]], notes: [['accordion', 4, 0.42, 0.14, 0.58], ['accordion', 9, 0.58, 0.6, 0.66], ['guitar', 0, 0.58, 1, 0.55], ['guitar', 2, 0.595, 1, 0.5], ['guitar', 4, 0.61, 1, 0.5], ['bass', -7, 0.58, 0.8, 0.7]] },
  dayClose: { g: 0.9, also: [['doorclose', 0], ['shutter', 0.12]], notes: [['piano', 9, 0.4, 0.5, 0.5], ['piano', 8, 0.72, 0.4, 0.46], ['piano', 7, 0.98, 0.5, 0.46], ['piano', 4, 1.3, 2, 0.5], ['piano', 0, 1.3, 2, 0.42], ['bass', -7, 1.3, 1.4, 0.55]] },
  summary: { g: 0.85, also: [['page', 0]], notes: [...seq('piano', [0, 4, 7, 9], 0.13, 1.8, 0.46, 0.1), ['glock', 11, 0.68, 1.6, 0.4]] },
  staff: { g: 0.9, duck: [0.45, 1.4], also: [['stamp', 0]], notes: [['guitar', 0, 0.12, 0.8, 0.55], ['guitar', 4, 0.12, 0.8, 0.5], ['clarinet', 4, 0.12, 0.2, 0.58], ['clarinet', 4, 0.36, 0.12, 0.54], ['clarinet', 7, 0.5, 0.6, 0.66], ['guitar', 0, 0.5, 1.2, 0.55], ['guitar', 2, 0.515, 1.2, 0.5], ['guitar', 7, 0.53, 1.2, 0.5]] },
  xp: { g: 0.4, notes: [['glock', 7, 0, 0.6, 0.4]] }, gem: { g: 0.8, also: [['sparkles', 0]], notes: [['musicbox', 7, 0, 1, 0.6], ['musicbox', 11, 0.09, 1.4, 0.6]] },
  season: { g: 1, duck: [0.3, 2.8], also: [['whoosh', 0]], notes: [...seq('musicbox', [0, 4, 7, 9, 8, 7], 0.16, 2, 0.5, 0.1), ['strings', 0, 0.1, 2.6, 0.45], ['strings', 2, 0.1, 2.6, 0.42], ['strings', 4, 1.06, 1.7, 0.42]] },
};
const MAJ = [0, 2, 4, 5, 7, 9, 11], REG = { glock: 72, musicbox: 72, bass: 40, guitar: 52, piano: 60, accordion: 60, clarinet: 60, marimba: 60, vibes: 60, pizz: 60, strings: 55, flute: 72 };
const degree = (inst, n, tonic) => { const base = REG[inst]; let r = base + ((tonic - base) % 12 + 12) % 12; if (r - base > 6) r -= 12; return r + Math.floor(n / 7) * 12 + MAJ[((n % 7) + 7) % 7]; };
// Fold odd names used by callers onto the library.
const ALIAS = { tick: 'click', select: 'click', confirm: 'open', back: 'close', coins: 'coin', cash: 'register', money: 'register', kettle: 'whistle', plates: 'plate', footstep: 'stepWood', step: 'stepWood', hearts: 'heart', levelup: 'level', fanfare: 'level', harvest: 'pop', bell: 'doorbell', door: 'doorbell', cat: 'meow', dog: 'woof', fail: 'poor', success: 'good', star: 'perfect', type: 'hover', gems: 'gem' };

export function createSfx(ctx, bank, mixer, music) {
  const live = new Map(), last = new Map(), loops = new Map(), lastV = new Map(); let total = 0, center = 8, bigUntil = 0;
  const pan = (x) => (x == null || !isFinite(x) ? 0 : Math.max(-0.75, Math.min(0.75, (x - center) / 14))), dist = (x) => (x == null || !isFinite(x) ? 1 : 1 / (1 + Math.max(0, Math.abs(x - center) - 7) * 0.12));
  const out = (x, send, g) => { const a = ctx.createGain(); a.gain.value = g * dist(x); let n = a; if (ctx.createStereoPanner) { n = ctx.createStereoPanner(); n.pan.value = pan(x); a.connect(n); } n.connect(mixer.vol.sfx); let s = null; if (send) { s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(mixer.send.sfx); } return { a, off() { a.disconnect(); n.disconnect(); s?.disconnect(); } }; };
  const keys = (name) => { const [k, , o = {}] = ONE[name]; return Array.from({ length: o.v || 1 }, (_, i) => `s:${k}:${i}`); };
  function one(name, { x, gain = 1, pitch = 1, delay = 0, variant, dest } = {}) {
    const [, g, o = {}] = ONE[name], now = ctx.currentTime, n = live.get(name) || 0;
    if (n >= (o.n || 3) || total >= 26 || (delay === 0 && now - (last.get(name) ?? -9) < (o.c || 0))) return false;
    const ks = keys(name); let i = variant ?? Math.floor(Math.random() * ks.length); if (variant == null && ks.length > 1 && i === lastV.get(name)) i = (i + 1) % ks.length; lastV.set(name, i);
    const it = bank.get(ks[i]) || ks.map((k) => bank.get(k)).find(Boolean); if (!it) return false; last.set(name, now + delay);
    const s = ctx.createBufferSource(); s.buffer = it.buffer; s.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * (o.p || 0));
    const c = out(x, o.s, g * gain * (0.88 + Math.random() * 0.24)); s.connect(c.a); s.start(now + delay); live.set(name, n + 1); total++;
    s.onended = () => { live.set(name, live.get(name) - 1); total--; c.off(); }; return true;
  }
  function cue(name, { x, gain = 1, delay = 0 } = {}) {
    const c = CUES[name], tonic = music?.tonic ?? 0; let now = ctx.currentTime + delay + 0.005;
    if (c.duck) { if (now < bigUntil) { delay += bigUntil - now; now = bigUntil; } if (delay > 7) return false; } // fanfares queue up instead of colliding
    if (now - (last.get('q' + name) ?? -9) < 0.12) return false; last.set('q' + name, now);
    if (c.duck) bigUntil = now + c.duck[1] * 0.85; if (c.duck) mixer.duck(c.duck[0], c.duck[1], now); const o = out(x, 0.32, 0.95 * c.g * gain); let end = 0;
    for (const [inst, n, t, d, v] of c.notes) { const perc = keyOf(inst, 60).startsWith('p:'); playNote(ctx, bank, o.a, { inst, m: perc ? 60 : degree(inst, n, tonic), v, d, t: now + t }); end = Math.max(end, t + d + 3); }
    c.also?.forEach(([s, t]) => one(s, { delay: delay + t, x, gain: gain * 0.8 })); if (typeof setTimeout === 'function') setTimeout(() => o.off(), (delay + end + 1) * 1000); return true;
  }
  return {
    names: () => [...Object.keys(ONE), ...Object.keys(CUES), ...Object.keys(LOOPS)], CUES,
    setCenter(x) { if (isFinite(x)) center = x; },
    has: (n) => !!(ONE[n] || CUES[n] || LOOPS[n] || ALIAS[n]),
    play(name, o) { const n = ONE[name] || CUES[name] ? name : ALIAS[name]; return ONE[n] ? one(n, o) : CUES[n] ? cue(n, o) : false; },
    loop(id, name, { x, gain = 1, fade = 0.12, max = 60 } = {}) {
      if (loops.has(id) || !LOOPS[name] || loops.size > 7) return; const [k, g] = LOOPS[name], h = { stopped: false }; loops.set(id, h);
      bank.load([`s:${k}:0`], 2).then(() => { const it = bank.get(`s:${k}:0`); if (!it || h.stopped) return; const s = ctx.createBufferSource(); s.buffer = it.buffer; s.loop = true; s.loopStart = it.loop[0]; s.loopEnd = it.loop[1]; s.playbackRate.value = 0.97 + Math.random() * 0.06; const same = [...loops.values()].filter((q) => q.name === name && q.s).length; const c = out(x, 0.08, 0); c.a.gain.setTargetAtTime(g * gain * dist(x) / (1 + same * 0.7), ctx.currentTime, fade); s.connect(c.a); s.start(ctx.currentTime, Math.random() * it.loop[1]); s.stop(ctx.currentTime + max); s.onended = () => { c.off(); if (loops.get(id) === h) loops.delete(id); }; Object.assign(h, { s, c, name }); });
    },
    stopLoop(id, fade = 0.12) { const h = loops.get(id); if (!h) return; h.stopped = true; loops.delete(id); if (h.s) { h.c.a.gain.cancelScheduledValues(ctx.currentTime); h.c.a.gain.setTargetAtTime(0, ctx.currentTime, fade); h.s.stop(ctx.currentTime + fade * 7); } },
    stopAll() { for (const id of [...loops.keys()]) this.stopLoop(id); },
    warm() { // everything a first minute of play needs, then the rest at low priority
      const first = ['click', 'hover', 'open', 'close', 'error', 'page', 'toast', 'coin', 'register', 'doorbell', 'stepWood', 'plate', 'cup', 'place', 'pickup', 'pencil']; bank.want(first.flatMap(keys), 1, true);
      const cueKeys = new Set(); for (const c of Object.values(CUES)) for (const [inst, n] of c.notes) cueKeys.add(keyOf(inst, keyOf(inst, 60).startsWith('p:') ? 60 : degree(inst, n, 0))); bank.want([...cueKeys], 30, true); // other keys reuse the nearest sample
      bank.want(Object.keys(ONE).filter((n) => !first.includes(n)).flatMap(keys), 40, true);
    },
  };
}
export const SOUND_NAMES = [...Object.keys(ONE), ...Object.keys(CUES), ...Object.keys(LOOPS)];
