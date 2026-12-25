// Pitch, chord and voicing helpers. Pure functions, no WebAudio.
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const acc = (s) => [...s].reduce((n, c) => n + (c === '#' ? 1 : -1), 0);
export const mod = (n, m) => ((n % m) + m) % m;
export function pitch(s) { const m = /^([A-G])([#b]*)(\d)$/.exec(s); if (!m) throw new Error('bad pitch ' + s); return 12 * (+m[3] + 1) + PC[m[1]] + acc(m[2]); }
// intervals: essential chord tones. color: extra tones a soloist or comping hand may lean on.
export const QUALITY = {
  '': { t: [0, 4, 7], c: [2, 9] }, m: { t: [0, 3, 7], c: [2, 10] }, 6: { t: [0, 4, 7, 9], c: [2] }, m6: { t: [0, 3, 7, 9], c: [2] },
  add9: { t: [0, 2, 4, 7], c: [9] }, maj7: { t: [0, 4, 7, 11], c: [2, 9] }, m7: { t: [0, 3, 7, 10], c: [2, 5] }, 7: { t: [0, 4, 7, 10], c: [2, 9] },
  9: { t: [0, 4, 10, 2, 7], c: [9] }, 13: { t: [0, 4, 10, 9], c: [2, 7] }, '7b9': { t: [0, 4, 7, 10, 1], c: [] }, '7#11': { t: [0, 4, 10, 6], c: [2, 9, 7] },
  sus4: { t: [0, 5, 7], c: [2, 9] }, '7sus4': { t: [0, 5, 7, 10], c: [2, 9] }, m7b5: { t: [0, 3, 6, 10], c: [5] }, dim: { t: [0, 3, 6], c: [9] },
};
const cache = new Map();
export function chord(sym) {
  if (cache.has(sym)) return cache.get(sym);
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(sym), q = m && QUALITY[m[2]];
  if (!q) throw new Error('bad chord ' + sym);
  const pc = (s) => mod(PC[s[0]] + acc(s.slice(1)), 12), root = pc(m[1]);
  const c = { sym, root, bass: m[3] ? pc(m[3]) : root, tones: q.t.map((i) => (root + i) % 12), color: q.c.map((i) => (root + i) % 12), minor: q.t.includes(3), fifth: (root + (q.t.includes(6) && !q.t.includes(4) ? 6 : 7)) % 12 };
  cache.set(sym, c); return c;
}
// Parent scale of a chord inside C major / A minor: the diatonic scale bent to contain every chord tone.
export function scaleFor(c) {
  const s = new Set([0, 2, 4, 5, 7, 9, 11]);
  for (const t of c.tones) if (!s.has(t)) {
    const sharp = t === c.root || mod(t - c.root, 12) === 4 || (mod(t - c.root, 12) === 7), order = sharp ? [-1, 1] : [1, -1]; // leading tones raise the degree below, minor thirds and sevenths lower the one above
    for (const d of order) { const n = mod(t + d, 12); if (s.has(n) && !c.tones.includes(n)) { s.delete(n); break; } } s.add(t);
  }
  return [...s].sort((a, b) => a - b);
}
export function nearest(pcs, target, lo = 0, hi = 127) {
  let best = null, d = 1e9;
  for (let m = Math.max(lo, target - 12); m <= Math.min(hi, target + 12); m++) if (pcs.includes(mod(m, 12)) && Math.abs(m - target) < d) { d = Math.abs(m - target); best = m; }
  return best ?? target;
}
// Move n scale steps from midi m.
export function step(scale, m, n) { const d = Math.sign(n); while (n !== 0) { do m += d; while (!scale.includes(mod(m, 12))); n -= d; } return m; }
// Pick the 4-note voicing in [lo, hi] that moves least from the previous one (3rd and 7th always present, root last to go).
export function voice(c, prev, { lo = 50, hi = 68, n = 4, jazz = false } = {}) {
  let pcs = c.tones.slice();
  if (jazz && pcs.length === 4 && n === 4 && c.color.includes((c.root + 2) % 12) && pcs[0] === c.root) pcs = [...pcs.slice(1), (c.root + 2) % 12]; // rootless with 9
  if (pcs.length > n) pcs = pcs.filter((p) => p !== c.fifth && p !== c.root).concat(c.root).slice(0, n);
  const pool = []; for (let m = lo; m <= hi; m++) if (pcs.includes(mod(m, 12))) pool.push(m);
  const mid = (lo + hi) / 2; let best = null, cost = 1e9;
  const rec = (i, cur) => {
    if (cur.length === n) {
      if (new Set(cur.map((m) => m % 12)).size < Math.min(n, pcs.length)) return;
      let k = Math.abs(cur.reduce((a, b) => a + b, 0) / n - mid) * 0.5;
      for (let j = 1; j < n; j++) { const g = cur[j] - cur[j - 1]; if (g === 1) k += 5; if (g === 2) k += cur[j] < 58 ? 5 : 1; if (g > 9) k += 4; if (g < 4 && cur[j - 1] < 52) k += 6; }
      if (prev && prev.length === n) for (let j = 0; j < n; j++) k += Math.abs(cur[j] - prev[j]);
      if (k < cost) { cost = k; best = cur.slice(); }
      return;
    }
    for (let j = i; j < pool.length; j++) { cur.push(pool[j]); rec(j + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return best || pool.slice(0, n);
}
export const bassNote = (pc, lo = 28, prev = null) => { let m = lo + mod(pc - lo, 12); if (prev != null && Math.abs(m + 12 - prev) < Math.abs(m - prev) && m + 12 <= 48) m += 12; return m; };
// "G4:1 E5:3 r:2 | ..." -> bars of { m, d, t } with durations in eighths (m = null for rests).
export function parseMelody(str) {
  return str.split('|').map((bar) => { let t = 0; return bar.trim().split(/\s+/).filter(Boolean).map((tok) => { const [p, d] = tok.split(':'); const n = { m: p === 'r' ? null : pitch(p), d: +d, t }; t += +d; return n; }); });
}
// "C | Dm7 G7" -> bars of { c, t, d } in eighths, evenly divided.
export function parseChords(str, len) { return str.split('|').map((b) => { const s = b.trim().split(/\s+/); return s.map((x, i) => ({ c: chord(x), t: (i * len) / s.length, d: len / s.length })); }); }
