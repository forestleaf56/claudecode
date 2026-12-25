// All sound synthesis: plain JS DSP rendered to Float32Arrays. The whole module is ONE self-contained function so that it can
// be stringified into a Blob worker (no imports, no outer references). Renderers are generators: `yield` marks a safe pause point,
// which lets the main-thread fallback work in slices of a few milliseconds.
export function dspCore() {
  const TAU = Math.PI * 2, mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const mkRand = (a) => { a >>>= 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), BLOCK = 6000;

  // ---------- building blocks ----------
  function coef(type, f, q, g, sr) {
    const w = TAU * clamp(f, 5, sr * 0.47) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, (g || 0) / 40); let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
    else { const s = 2 * Math.sqrt(A) * al, h = type === 'hs' ? -1 : 1; b0 = A * (A + 1 - h * (A - 1) * c + s); b1 = 2 * A * h * (A - 1 - h * (A + 1) * c); b2 = A * (A + 1 - h * (A - 1) * c - s); a0 = A + 1 + h * (A - 1) * c + s; a1 = -2 * h * (A - 1 + h * (A + 1) * c); a2 = A + 1 + h * (A - 1) * c - s; }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  }
  function* filt(x, type, f, q, g, sr) {
    const [b0, b1, b2, a1, a2] = coef(type, f, q, g, sr); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length;) { const e = Math.min(x.length, i + BLOCK); for (; i < e; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = Math.abs(y) < 1e-18 ? 0 : y; x[i] = y; } yield; }
    return x;
  }
  // Time-varying state variable filter; fc(t seconds) evaluated every 16 samples. mode 0 lp, 1 bp, 2 hp
  function* sweep(x, fc, q, mode, sr) {
    let lo = 0, bp = 0, g = 0, k = 1 / q, a1 = 0, a2 = 0, a3 = 0;
    for (let i = 0; i < x.length;) {
      const e = Math.min(x.length, i + BLOCK);
      for (; i < e; i++) {
        if ((i & 15) === 0) { g = Math.tan(Math.PI * clamp(fc(i / sr), 10, sr * 0.45) / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
        const v = x[i], v3 = v - lo, v1 = a1 * bp + a2 * v3, v2 = lo + a2 * bp + a3 * v3; bp = 2 * v1 - bp; lo = 2 * v2 - lo; x[i] = mode === 0 ? v2 : mode === 1 ? v1 * k : v - k * v1 - v2;
      } yield;
    }
    return x;
  }
  const buf = (d, sr) => new Float32Array(Math.max(1, Math.floor(d * sr)));
  function noise(x, R, amp, a, b) { for (let i = a || 0, e = b || x.length; i < e; i++) x[i] += (R() * 2 - 1) * (amp === undefined ? 1 : amp); return x; }
  function* env(x, fn, sr) { for (let i = 0; i < x.length;) { const e = Math.min(x.length, i + BLOCK); for (; i < e; i += 8) { const v = fn(i / sr); for (let j = i, m = Math.min(i + 8, x.length); j < m; j++) x[j] *= v; } yield; } return x; }
  function add(dst, src, at, g) { const o = Math.floor(at); for (let i = 0, n = Math.min(src.length, dst.length - o); i < n; i++) dst[o + i] += src[i] * g; return dst; }
  // Exponentially decaying sine written by recurrence: 2 multiplies per sample.
  function partial(x, f, amp, t60, sr, ph, at) {
    if (f >= sr * 0.46 || amp === 0) return; const w = TAU * f / sr, r = Math.pow(0.001, 1 / (t60 * sr)), c = 2 * r * Math.cos(w), r2 = r * r, o = Math.floor((at || 0) * sr); ph = ph || 0;
    let y1 = amp * Math.sin(ph - w) / r, y2 = amp * Math.sin(ph - 2 * w) / r2; const n = Math.min(x.length, o + Math.floor(t60 * 1.6 * sr)); for (let i = o; i < n; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; x[i] += y; }
  }
  function fades(x, a, b, sr) { const n = Math.min(x.length, Math.floor(a * sr)), m = Math.min(x.length, Math.floor(b * sr)), L = x.length; for (let i = 0; i < n; i++) x[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / n); for (let i = 0; i < m; i++) x[L - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / m); return x; }
  function norm(x, peak) { let p = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; } if (p > 0) { const g = peak / p; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; }
  function normRms(x, rms, a, b, cap) { let s = 0, p = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i])); const g = Math.min(rms / Math.sqrt(s / (b - a) + 1e-12), (cap || 0.98) / (p || 1)); for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
  // Make a loopable tail: the last `xf` seconds are cross-faded into the material that precedes the loop start.
  function loopify(x, a, b, xf, sr, linear) { const A = Math.floor(a * sr), B = Math.floor(b * sr), n = Math.min(Math.floor(xf * sr), A); for (let i = 0; i < n; i++) { const t = i / n, o = B - n + i, u = linear ? t : Math.sin(t * Math.PI / 2), v = linear ? 1 - t : Math.cos(t * Math.PI / 2); x[o] = x[o] * v + x[A - n + i] * u; } return { data: x.subarray(0, B + 4), loop: [A / sr, B / sr] }; }
  function* seamless(d, xf, sr, gen) { const x = buf(d + xf, sr); yield* gen(x); const n = Math.floor(xf * sr), B = Math.floor(d * sr), out = x.slice(0, B); for (let i = 0; i < n; i++) { const t = i / n; out[i] = x[i] * Math.sin(t * Math.PI / 2) + x[B + i] * Math.cos(t * Math.PI / 2); } return { data: out, loop: [0, B / sr] }; }

  // ---------- plucked strings: digital waveguide with fractional tuning, pluck position, two polarisations, body ----------
  function* string(x, f, o, sr, R) {
    const P = sr / f, period = Math.ceil(P) + 4;
    for (let pol = 0; pol < 2; pol++) {
      const ff = f * (pol ? 1 + o.detune : 1), T = o.t60 * (pol ? 1.7 : 0.75), s = o.damp * (pol ? 0.8 : 1), g = Math.pow(0.001, 1 / (T * ff)), total = sr / ff - s, D0 = Math.floor(total - 0.2), fr = total - D0, ap = (1 - fr) / (1 + fr);
      const line = new Float64Array(D0), ex = new Float64Array(period * 2), pp = o.pluck * P; // bipolar pulse pair of a displaced string plus finger noise
      const wid = Math.max(1.2, sr * o.soft); for (let i = 0; i < ex.length; i++) { const a = i - wid * 2, b = a - pp; ex[i] = Math.exp(-(a * a) / (wid * wid)) - 0.85 * Math.exp(-(b * b) / (wid * wid)); if (i < P) ex[i] += (R() * 2 - 1) * o.grit; }
      let lp = 0, q1 = 0, q2 = 0, p = 0; const lpk = 1 - Math.exp(-TAU * o.bright / sr), amp = pol ? 0.32 : 1, n = x.length;
      for (let i = 0; i < n;) { const e = Math.min(n, i + BLOCK); for (; i < e; i++) {
        const y = line[p], l = (1 - s) * y + s * q1; q1 = y; const lg = l * g; const a = ap * lg + q2; q2 = lg - ap * a; let u = a; if (i < ex.length) { lp += lpk * (ex[i] - lp); u += lp; }
        line[p] = u; if (++p >= D0) p = 0; x[i] += y * amp;
      } yield; }
    }
    return x;
  }
  function* guitar(m, sr, R) {
    const f = mtof(m), x = buf(clamp(3.4 - (m - 40) * 0.03, 1.6, 3.4), sr);
    yield* string(x, f, { t60: clamp(4.2 * Math.pow(110 / f, 0.42), 1.1, 5), damp: clamp(0.1 + f / 2600, 0.12, 0.42), detune: 0.00035, pluck: 0.19, soft: 0.00011, grit: 0.05, bright: 3600 }, sr, R);
    yield* filt(x, 'hp', 62, 0.7, 0, sr); yield* filt(x, 'pk', 104, 3.2, 4, sr); yield* filt(x, 'pk', 212, 3, 3.5, sr); yield* filt(x, 'pk', 420, 2, 1.5, sr); yield* filt(x, 'pk', 2600, 1.1, 2.5, sr); yield* filt(x, 'hs', 5200, 0.7, -7, sr);
    norm(x, 0.86); const th = buf(0.05, sr); noise(th, R); yield* filt(th, 'bp', 190, 1.4, 0, sr); for (let i = 0; i < th.length; i++) th[i] *= Math.exp(-i / sr / 0.011); add(x, norm(th, 0.07), 0, 1); // fingertip on wood
    return fades(x, 0.0008, 0.5, sr);
  }
  function* bass(m, sr, R) {
    const f = mtof(m), x = buf(2.6, sr);
    yield* string(x, f, { t60: clamp(3.4 * Math.pow(55 / f, 0.35), 1.6, 4), damp: 0.34, detune: 0.0006, pluck: 0.28, soft: 0.0005, grit: 0.05, bright: 1100 }, sr, R);
    yield* filt(x, 'hp', 34, 0.8, 0, sr); yield* filt(x, 'pk', 96, 1.6, 4, sr); yield* filt(x, 'pk', 230, 1.4, 3, sr); yield* filt(x, 'pk', 720, 1.2, 4, sr); yield* filt(x, 'lp', 2400, 0.7, 0, sr);
    norm(x, 0.9); const th = buf(0.06, sr); noise(th, R); yield* filt(th, 'bp', 320, 1, 0, sr); for (let i = 0; i < th.length; i++) th[i] *= Math.exp(-i / sr / 0.009); add(x, norm(th, 0.12), 0, 1);
    return fades(x, 0.004, 0.5, sr);
  }
  function* pizz(m, sr, R) {
    const f = mtof(m), x = buf(1.1, sr); yield* string(x, f, { t60: clamp(0.95 * Math.pow(200 / f, 0.3), 0.45, 1.3), damp: 0.4, detune: 0.0011, pluck: 0.14, soft: 0.00022, grit: 0.08, bright: 2600 }, sr, R);
    yield* filt(x, 'pk', 290, 2.4, 6, sr); yield* filt(x, 'pk', 560, 2, 4, sr); yield* filt(x, 'pk', 1150, 1.6, 2, sr); yield* filt(x, 'hs', 3400, 0.7, -8, sr); yield* filt(x, 'hp', 90, 0.7, 0, sr);
    return fades(norm(x, 0.86), 0.0015, 0.25, sr);
  }
  // ---------- felt piano: inharmonic partials, two unison strings, double decay, felt and key noise ----------
  function* piano(m, sr, R) {
    const f = mtof(m), x = buf(clamp(4.6 - (m - 36) * 0.045, 1.8, 4.6), sr), B = 0.00022 * Math.pow(f / 220, 1.4), T = clamp(9 * Math.pow(110 / f, 0.55), 1.2, 11), cut = 780 + f * 1.55;
    const N = Math.min(26, Math.floor(sr * 0.42 / f));
    for (let n = 1; n <= N; n++) {
      const fn = n * f * Math.sqrt(1 + B * n * n), a = Math.exp(-fn / cut) * (0.25 + Math.abs(Math.sin(n * Math.PI * 0.121))) / Math.pow(n, 0.55); if (a < 2e-4) break; const t = T / (1 + 0.42 * (n - 1) + fn / 5200);
      partial(x, fn, a * 0.6, t * 0.42, sr, 0); partial(x, fn * (1 + 0.00028 * (1 + R())), a * 0.42, t * 1.15, sr, 0.3); if (n < 4) partial(x, fn * (1 - 0.00022), a * 0.2, t * 1.3, sr, 0.9); yield;
    }
    yield; const n0 = Math.floor(sr * (0.0032 + 0.002 * clamp((72 - m) / 36, 0, 1))); for (let i = 0; i < n0; i++) x[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / n0); norm(x, 0.86);
    const th = buf(0.16, sr); noise(th, R); yield* filt(th, 'lp', 300, 0.8, 0, sr); yield* filt(th, 'hp', 70, 0.7, 0, sr); for (let i = 0; i < th.length; i++) th[i] *= Math.exp(-i / sr / 0.024); add(x, norm(th, 0.1), 0, 1);
    const hs = buf(0.07, sr); noise(hs, R); yield* filt(hs, 'bp', 2100, 0.8, 0, sr); for (let i = 0; i < hs.length; i++) hs[i] *= Math.exp(-i / sr / 0.008); add(x, norm(hs, 0.02), 0, 1);
    return fades(x, 0.0004, 0.6, sr);
  }
  // ---------- struck bars and tines ----------
  function bars(ps, dur, click, cf) { return function* (m, sr, R) { const f = mtof(m), x = buf(dur(m), sr); for (const [ratio, a, t] of ps) { partial(x, f * ratio, a, t * Math.pow(523 / f, 0.35), sr, R() * 0.4); yield; } const c = buf(0.03, sr); noise(c, R); yield* filt(c, 'bp', cf, 1.2, 0, sr); for (let i = 0; i < c.length; i++) c[i] *= Math.exp(-i / sr / 0.0035); norm(x, 0.84); add(x, norm(c, click), 0, 1); return fades(x, 0.0006, 0.3, sr); }; }
  const glock = bars([[1, 1, 2.6], [1.0016, 0.35, 3], [2.756, 0.3, 1.1], [5.404, 0.12, 0.42], [8.93, 0.04, 0.16]], () => 2.2, 0.06, 6000);
  const musicbox = bars([[1, 1, 1.9], [1.0021, 0.3, 2.3], [2.005, 0.16, 0.9], [3.01, 0.07, 0.6], [6.27, 0.2, 0.32], [11.2, 0.05, 0.09]], () => 2, 0.12, 4200);
  const vibes = bars([[1, 1, 4.2], [1.0011, 0.3, 4.6], [3.98, 0.17, 1.1], [10.1, 0.035, 0.2]], () => 3, 0.05, 2400);
  const marimba = bars([[1, 1, 1.15], [1.002, 0.2, 1.3], [3.93, 0.22, 0.28], [9.3, 0.07, 0.09]], () => 1.3, 0.1, 1300);
  // ---------- sustained: band-limited wavetables, every frequency a multiple of 1/loop so that the loop is exact ----------
  const TS = 2048;
  function table(h, R) { const t = new Float64Array(TS + 1); h.forEach((a, k) => { if (!a) return; const ph = R ? R() * TAU : 0; for (let i = 0; i < TS; i++) t[i] += a * Math.sin(TAU * (k + 1) * i / TS + ph); }); t[TS] = t[0]; return t; }
  function* osc(x, tb, f, amp, sr, ph) { let p = ph * TS; const inc = f * TS / sr; for (let i = 0; i < x.length;) { const e = Math.min(x.length, i + BLOCK); for (; i < e; i++) { const k = p | 0, q = p - k; x[i] += amp * (tb[k] + (tb[k + 1] - tb[k]) * q); p += inc; if (p >= TS) p -= TS; } yield; } }
  const formants = (f, peaks, tilt) => (k) => { const h = f * k; let g = Math.pow(k, -tilt); let q = 0; for (const [c, w, a] of peaks) q += a * Math.exp(-Math.pow((h - c) / w, 2)); return g * (0.25 + q); };
  function* held(m, sr, R, o) {
    const L = o.loop, A = o.start, f0 = mtof(m), x = buf(A + L + 0.02, sr), nh = Math.min(o.max, Math.floor(Math.min(sr * 0.44, o.top || 9000) / f0)), q = (f) => Math.round(f * L) / L;
    const hf = o.harm(f0), h = []; for (let k = 1; k <= Math.max(1, nh); k++) h.push(hf(k)); const tb = table(h, o.phase ? R : null); yield;
    for (const [ratio, amp] of o.reeds) yield* osc(x, tb, q(f0 * ratio), amp, sr, R());
    // dull-to-bright bloom at the attack
    const dull = buf(A + L + 0.02, sr); yield* osc(dull, table([1]), q(f0), h[0], sr, 0); const bl = o.bloom;
    if (o.reeds.length === 1) { const w = x; const y = buf(A + L + 0.02, sr); yield* osc(y, tb, q(f0), 1, sr, 0); for (let i = 0; i < w.length; i++) { const e = 1 - Math.exp(-i / sr / bl); w[i] = dull[i] * (1 - e) + y[i] * e; } }
    if (o.breath) { const n = buf(A + L + 0.02, sr); noise(n, R); yield* filt(n, 'bp', o.breathF || clamp(f0 * 2.2, 700, 4500), 0.8, 0, sr); let r = 0; for (let i = 0; i < x.length; i += 7) r += x[i] * x[i]; r = Math.sqrt(r / (x.length / 7)); let s = 0; for (let i = 0; i < n.length; i += 7) s += n[i] * n[i]; s = Math.sqrt(s / (n.length / 7)); const g = o.breath * r / s; for (let i = 0; i < x.length; i++) x[i] += n[i] * g * (1 + 2.6 * Math.exp(-i / sr / 0.03)); }
    if (o.eq) for (const e of o.eq) yield* filt(x, e[0], e[1], e[2], e[3], sr);
    const at = o.attack; for (let i = 0, n = Math.floor(at * 5 * sr); i < n && i < x.length; i++) x[i] *= 1 - Math.exp(-Math.pow(i / sr / at, 1.4) * 1.6);
    normRms(x, 0.2, Math.floor(A * sr), Math.floor((A + L) * sr), 0.95); return loopify(x, A, A + L, Math.min(0.12, A * 0.8), sr, true);
  }
  const clarinet = (m, sr, R) => held(m, sr, R, { loop: 1.2, start: 0.35, max: 22, top: 6500, harm: (f) => (k) => { const odd = k % 2 ? 1 : clamp((f - 300) / 900, 0.05, 0.4); const g = [0, 1, 0.9, 0.62, 0.8, 0.42, 0.7, 0.26, 0.4, 0.16][k] ?? 0.9 / k; return g * odd * Math.exp(-f * k / 2600) * (1 + 0.5 * Math.exp(-Math.pow((f * k - 1500) / 500, 2))); }, reeds: [[1, 1]], bloom: 0.045, breath: 0.035, attack: 0.032, eq: [['hp', 120, 0.7, 0]] });
  const flute = (m, sr, R) => held(m, sr, R, { loop: 1.2, start: 0.35, max: 8, top: 9000, harm: () => (k) => [0, 1, 0.34, 0.13, 0.05, 0.03, 0.012, 0.006, 0.003][k] ?? 0, reeds: [[1, 1]], bloom: 0.06, breath: 0.1, attack: 0.045, eq: [['hp', 200, 0.7, 0]] });
  const accordion = (m, sr, R) => held(m, sr, R, { loop: 2, start: 0.4, max: 34, top: 7500, harm: (f) => formants(f, [[620, 420, 0.9], [1500, 600, 0.55], [2900, 900, 0.22]], 0.85), reeds: [[1, 0.8], [1 + 2.6 / Math.max(260, mtof(m)), 0.62], [1 - 1.9 / Math.max(260, mtof(m)), 0.32]], phase: true, bloom: 0.03, breath: 0.018, breathF: 1800, attack: 0.05, eq: [['hp', 140, 0.7, 0], ['hs', 3200, 0.7, -5]] });
  const strings = (m, sr, R) => held(m, sr, R, { loop: 3, start: 0.6, max: 26, top: 5200, harm: (f) => formants(f, [[480, 300, 0.7], [1100, 500, 0.5], [2400, 700, 0.18]], 1.05), reeds: [[1, 0.8], [1.0042, 0.42], [0.9958, 0.42], [1.0079, 0.3], [0.9925, 0.3], [2.003, 0.1]], phase: true, bloom: 0.1, breath: 0.03, breathF: 3000, attack: 0.2, eq: [['lp', 2600, 0.6, 0], ['hp', 130, 0.7, 0]] });

  // ---------- percussion ----------
  const hit = (d, sr, R, f, q, tau, type) => (function* () { const x = buf(d, sr); noise(x, R); yield* filt(x, type || 'bp', f, q, 0, sr); for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / sr / tau); return norm(x, 1); })();
  const modal = (d, sr, ps) => { const x = buf(d, sr); for (const [f, a, t, at] of ps) partial(x, f, a, t, sr, 0.2, at || 0); return x; };
  function glide(x, f0, f1, tau, amp, dec, sr) { let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += TAU * (f1 + (f0 - f1) * Math.exp(-t / tau)) / sr; x[i] += amp * Math.sin(p) * Math.exp(-t / dec); } return x; }
  const PERC = {
    *kick(sr, R) { const x = glide(buf(0.34, sr), 105, 52, 0.028, 1, 0.085, sr); add(x, yield* hit(0.03, sr, R, 900, 0.7, 0.004), 0, 0.12); return fades(norm(x, 0.9), 0.002, 0.1, sr); },
    *tap(sr, R) { const x = yield* hit(0.2, sr, R, 2600, 0.45, 0.034); add(x, modal(0.12, sr, [[196, 0.5, 0.09], [330, 0.3, 0.06]]), 0, 0.5); add(x, yield* hit(0.2, sr, R, 6200, 0.6, 0.02), 0, 0.35); yield* filt(x, 'lp', 7600, 0.6, 0, sr); return fades(norm(x, 0.7), 0.002, 0.04, sr); },
    *swirl(sr, R) { const x = buf(0.62, sr); noise(x, R); yield* sweep(x, (t) => 2300 + 2600 * Math.sin(Math.PI * t / 0.62), 0.7, 1, sr); yield* env(x, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.6)), 1.6) * (0.85 + 0.15 * Math.sin(t * 190)), sr); return norm(x, 0.5); },
    *hat(sr, R) { const x = yield* hit(0.09, sr, R, 7800, 0.9, 0.013); return fades(norm(x, 0.5), 0.0006, 0.02, sr); },
    *rim(sr, R) { const x = modal(0.1, sr, [[1720, 1, 0.045], [2480, 0.5, 0.03], [830, 0.6, 0.05], [410, 0.3, 0.05]]); add(x, yield* hit(0.02, sr, R, 3600, 0.8, 0.003), 0, 0.5); return fades(norm(x, 0.7), 0.0004, 0.03, sr); },
    *shaker(sr, R) { const x = buf(0.13, sr); noise(x, R); yield* filt(x, 'bp', 6300, 1.3, 0, sr); yield* env(x, (t) => (t < 0.03 ? Math.pow(t / 0.03, 1.6) : Math.exp(-(t - 0.03) / 0.02)), sr); return norm(x, 0.55); },
    *sleigh(sr, R) { const x = buf(0.5, sr); for (let b = 0; b < 9; b++) { const at = R() * 0.045, f = 3600 + R() * 3800; partial(x, f, 0.5 + R() * 0.5, 0.2 + R() * 0.25, sr, R() * 6, at); partial(x, f * 1.51, 0.25, 0.14, sr, R() * 6, at); yield; } return fades(norm(x, 0.5), 0.002, 0.1, sr); },
    *tamb(sr, R) { const x = buf(0.3, sr); for (let b = 0; b < 10; b++) partial(x, 5000 + R() * 4500, 0.4 + R() * 0.4, 0.1 + R() * 0.16, sr, R() * 6, R() * 0.018); add(x, yield* hit(0.12, sr, R, 6800, 0.7, 0.028), 0, 1.4); return fades(norm(x, 0.5), 0.001, 0.05, sr); },
    *frame(sr, R) { const x = glide(buf(0.5, sr), 122, 88, 0.03, 1, 0.13, sr); add(x, modal(0.3, sr, [[141, 0.5, 0.28], [205, 0.3, 0.2], [262, 0.18, 0.14]]), 0, 0.8); add(x, yield* hit(0.05, sr, R, 1200, 0.6, 0.007), 0, 0.22); return fades(norm(x, 0.88), 0.001, 0.12, sr); },
    *frametap(sr, R) { const x = modal(0.2, sr, [[330, 0.6, 0.09], [498, 0.5, 0.07], [742, 0.35, 0.05]]); add(x, yield* hit(0.06, sr, R, 2300, 0.6, 0.01), 0, 0.7); return fades(norm(x, 0.7), 0.0006, 0.05, sr); },
    *wood1(sr, R) { const x = modal(0.16, sr, [[784, 1, 0.075], [1920, 0.35, 0.03], [3130, 0.15, 0.015]]); add(x, yield* hit(0.015, sr, R, 2500, 0.8, 0.002), 0, 0.3); return fades(norm(x, 0.8), 0.0005, 0.04, sr); },
    *wood2(sr, R) { const x = modal(0.16, sr, [[1046, 1, 0.06], [2550, 0.35, 0.025], [3900, 0.15, 0.012]]); add(x, yield* hit(0.015, sr, R, 3000, 0.8, 0.002), 0, 0.3); return fades(norm(x, 0.8), 0.0005, 0.04, sr); },
  };

  // ---------- sound effects. v = variant index (seeded R differs per variant) ----------
  const wood = function* (sr, R, f, d, br) { const k = 1 + (R() - 0.5) * 0.05, x = modal(d * 2.2, sr, [[f * k, 1, d], [f * 2.41 * k, 0.4 * br, d * 0.45], [f * 4.3 * k, 0.16 * br, d * 0.22], [f * 0.52, 0.35, d * 0.8]]); add(x, yield* hit(0.02, sr, R, f * 3, 0.8, 0.0025), 0, 0.3 * br); return x; };
  const ceramic = (sr, R, f, d) => modal(d * 1.5, sr, [[f, 1, d], [f * 1.53, 0.55, d * 0.7], [f * 2.32, 0.5, d * 0.5], [f * 2.98, 0.25, d * 0.4], [f * 4.1, 0.2, d * 0.2]]);
  const thud = function* (sr, R, f, tau, br) { const x = glide(buf(tau * 7, sr), f * 1.7, f, 0.014, 1, tau, sr); add(x, yield* hit(tau * 4, sr, R, 700 * br, 0.6, tau * 0.4), 0, 0.35); return x; };
  const grains = function* (x, sr, R, n, fn) { for (let i = 0; i < n; i++) { fn(i, x); if (i % 24 === 23) yield; } return x; };
  // drop of water: rising sine blip
  const drop = (x, sr, at, f, a, tau) => { let p = 0; const o = Math.floor(at * sr); for (let i = 0; i < tau * 6 * sr && o + i < x.length; i++) { const t = i / sr; p += TAU * f * (1 + t / tau * 0.22) / sr; x[o + i] += a * Math.sin(p) * Math.exp(-t / tau) * Math.min(1, t / 0.0015); } };
  const tick = (x, sr, R, at, f, a, tau) => { const o = Math.floor(at * sr), n = Math.floor(tau * 5 * sr); let lp = 0, l2 = 0; const k = 1 - Math.exp(-TAU * f / sr); for (let i = 0; i < n && o + i < x.length; i++) { const w = R() * 2 - 1; lp += k * (w - lp); l2 += k * 0.35 * (lp - l2); x[o + i] += (lp - l2) * a * Math.exp(-i / sr / tau); } };
  const vox = function* (sr, d, pitch, f1, f2, amp, br, R, nz) { // small formant voice for animals: glottal saw through two moving formants
    const src = buf(d, sr); let p = 0; for (let i = 0; i < src.length; i++) { p += pitch(i / sr) / sr; p -= Math.floor(p); src[i] = (1 - 2 * p) * 0.6 + Math.sin(TAU * p) * 0.6 + (R() * 2 - 1) * nz; } yield;
    const a = src.slice(), b = src.slice(); yield* sweep(a, f1, 4, 1, sr); yield* sweep(b, f2, 6, 1, sr); for (let i = 0; i < a.length; i++) a[i] += b[i] * br + src[i] * 0.04; yield* env(a, amp, sr); return a;
  };
  const S = {
    *click(sr, R) { return fades(norm(yield* wood(sr, R, 1180, 0.05, 1), 0.5), 0.0004, 0.02, sr); },
    *hover(sr, R) { return fades(norm(yield* wood(sr, R, 1720, 0.028, 0.6), 0.3), 0.0005, 0.015, sr); },
    *open(sr, R) { const x = buf(0.42, sr); noise(x, R, 0.5); yield* sweep(x, (t) => 900 + 5200 * Math.min(1, t / 0.2), 0.8, 1, sr); yield* env(x, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.24)), 2) * 0.5, sr); add(x, yield* wood(sr, R, 660, 0.09, 0.7), 0.05 * sr, 0.42); add(x, yield* wood(sr, R, 990, 0.09, 0.7), 0.13 * sr, 0.42); return fades(norm(x, 0.55), 0.002, 0.04, sr); },
    *close(sr, R) { const x = buf(0.38, sr); noise(x, R, 0.5); yield* sweep(x, (t) => 5200 - 4200 * Math.min(1, t / 0.2), 0.8, 1, sr); yield* env(x, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.22)), 2) * 0.4, sr); add(x, yield* wood(sr, R, 880, 0.08, 0.7), 0.04 * sr, 0.4); add(x, yield* wood(sr, R, 590, 0.1, 0.7), 0.12 * sr, 0.44); return fades(norm(x, 0.5), 0.002, 0.04, sr); },
    *error(sr, R) { const x = buf(0.4, sr); add(x, yield* wood(sr, R, 300, 0.12, 0.6), 0, 0.9); add(x, yield* wood(sr, R, 252, 0.15, 0.6), 0.12 * sr, 1); yield* filt(x, 'lp', 1900, 0.7, 0, sr); return fades(norm(x, 0.55), 0.001, 0.05, sr); },
    *toast(sr, R) { const x = buf(0.5, sr); add(x, yield* wood(sr, R, 784, 0.12, 0.5), 0, 0.6); add(x, yield* wood(sr, R, 1175, 0.14, 0.5), 0.09 * sr, 0.6); return fades(norm(x, 0.42), 0.001, 0.1, sr); },
    *page(sr, R) { const x = buf(0.5, sr); noise(x, R); const k = 0.8 + R() * 0.4; yield* sweep(x, (t) => 1500 + 3800 * Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.4)), 2) * k, 0.8, 1, sr); let fl = 0; const st = R() * 10; yield* env(x, (t) => { fl = 0.55 + 0.45 * Math.sin(t * 260 * (1 - t) + st) * Math.sin(t * 91 + st); const a = Math.exp(-Math.pow((t - 0.11) / 0.06, 2)) * 0.7 + Math.exp(-Math.pow((t - 0.27) / 0.05, 2)); return a * fl; }, sr); tick(x, sr, R, 0.3, 1800, 1.2, 0.012); return fades(norm(x, 0.5), 0.004, 0.06, sr); },
    *stamp(sr, R) { const x = buf(0.42, sr); add(x, yield* thud(sr, R, 92, 0.05, 1), 0, 1); add(x, yield* wood(sr, R, 410, 0.06, 0.8), 0, 0.4); tick(x, sr, R, 0.09, 3200, 0.3, 0.02); return fades(norm(x, 0.8), 0.0008, 0.08, sr); },
    *pencil(sr, R) { const x = buf(0.62, sr); noise(x, R); yield* filt(x, 'bp', 3300, 1.1, 0, sr); const ph = [0.02, 0.13, 0.21, 0.33, 0.43].map((t) => t + R() * 0.03); yield* env(x, (t) => ph.reduce((a, c, i) => a + Math.exp(-Math.pow((t - c - 0.03) / (0.018 + 0.006 * (i % 2)), 2)), 0) * (0.7 + 0.3 * Math.sin(t * 900)), sr); return fades(norm(x, 0.34), 0.003, 0.05, sr); },
    *coin(sr, R) { const x = buf(0.7, sr), n = 3 + Math.floor(R() * 2); let t = 0; for (let i = 0; i < n; i++) { const f = 3300 * (0.92 + R() * 0.3); for (const [q, a, d] of [[1, 1, 0.22], [1.47, 0.7, 0.16], [2.09, 0.5, 0.1], [2.56, 0.3, 0.07]]) partial(x, f * q, a * (1 - i * 0.16), d, sr, R() * 6, t); t += 0.045 + R() * 0.05; yield; } return fades(norm(x, 0.45), 0.0006, 0.1, sr); },
    *register(sr, R) { const x = buf(1.3, sr); add(x, yield* wood(sr, R, 520, 0.05, 1), 0, 0.5); add(x, yield* thud(sr, R, 130, 0.03, 1.2), 0.07 * sr, 0.6); for (const [f, a, d] of [[2093, 1, 1.1], [2100, 0.4, 1], [4960, 0.4, 0.5], [7800, 0.15, 0.2]]) partial(x, f, a * 0.55, d, sr, 0, 0.08); yield; for (let i = 0; i < 5; i++) for (const q of [1, 1.47, 2.09]) partial(x, 3500 * (0.9 + R() * 0.35) * q, 0.24 / q, 0.15, sr, 0, 0.2 + i * 0.05 + R() * 0.03); return fades(norm(x, 0.6), 0.0008, 0.2, sr); },
    *spend(sr, R) { const x = buf(0.5, sr); for (let i = 0; i < 3; i++) { for (const q of [1, 1.51, 2.2]) partial(x, 2500 * (1 - i * 0.1) * q * (0.97 + R() * 0.06), 0.6 / q, 0.11, sr, 0, i * 0.075); } tick(x, sr, R, 0.02, 2200, 0.5, 0.03); return fades(norm(x, 0.36), 0.0008, 0.1, sr); },
    *doorbell(sr, R) { const x = buf(2.2, sr); let t = 0, a = 1; const f = [2350, 2637]; for (let i = 0; i < 7; i++) { const g = f[i % 2] * (1 + (R() - 0.5) * 0.004); for (const [q, b, d] of [[1, 1, 0.9], [1.003, 0.4, 0.8], [2.71, 0.35, 0.35], [5.1, 0.13, 0.12], [0.5, 0.12, 0.5]]) partial(x, g * q, a * b, d, sr, R(), t); t += 0.085 + i * 0.022 + R() * 0.02; a *= 0.72; yield; } return fades(norm(x, 0.5), 0.0008, 0.5, sr); },
    *doorclose(sr, R) { const x = buf(0.6, sr); add(x, yield* thud(sr, R, 78, 0.06, 0.7), 0, 1); add(x, yield* wood(sr, R, 240, 0.09, 0.5), 0.004 * sr, 0.4); add(x, yield* wood(sr, R, 1500, 0.02, 1), 0.07 * sr, 0.16); return fades(norm(x, 0.55), 0.002, 0.1, sr); },
    *stepWood(sr, R) { const x = buf(0.24, sr), k = 0.9 + R() * 0.25; add(x, yield* thud(sr, R, 96 * k, 0.018, 0.8), 0, 0.9); add(x, yield* wood(sr, R, 265 * k, 0.045, 0.6), 0, 0.4); tick(x, sr, R, 0.045 + R() * 0.02, 1500, 0.22, 0.012); return fades(norm(x, 0.5), 0.001, 0.05, sr); },
    *stepStone(sr, R) { const x = buf(0.2, sr), k = 0.9 + R() * 0.25; add(x, yield* thud(sr, R, 140 * k, 0.009, 1.6), 0, 0.6); tick(x, sr, R, 0, 3200, 1.2, 0.008); tick(x, sr, R, 0.05 + R() * 0.02, 3800, 0.5, 0.014); return fades(norm(x, 0.42), 0.0008, 0.05, sr); },
    *stepGrass(sr, R) { const x = buf(0.3, sr); yield* grains(x, sr, R, 26, () => { const t = Math.pow(R(), 1.2) * 0.17; tick(x, sr, R, t, 2600 + R() * 3500, 0.5 * (1 - t * 3), 0.004 + R() * 0.006); }); add(x, yield* thud(sr, R, 85, 0.014, 0.5), 0, 0.35); return fades(norm(x, 0.34), 0.002, 0.05, sr); },
    *stepRug(sr, R) { const x = buf(0.2, sr); add(x, yield* thud(sr, R, 80 * (0.92 + R() * 0.2), 0.02, 0.45), 0, 1); yield* filt(x, 'lp', 700, 0.7, 0, sr); return fades(norm(x, 0.36), 0.003, 0.06, sr); },
    *grinder(sr, R) { const x = buf(1.35, sr); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr, f = 118 * (1 - Math.exp(-t / 0.05)) * (1 + 0.02 * Math.sin(t * 41)); p += f / sr; x[i] = (((p % 1) * 2 - 1) * 0.4 + Math.sin(TAU * p * 2) * 0.3) * 0.5 + (R() * 2 - 1) * 0.55; if (i % 8000 === 7999) yield; } yield; const c = buf(1.35, sr); yield* grains(c, sr, R, 260, () => tick(c, sr, R, Math.pow(R(), 0.8) * 1.12, 1800 + R() * 2600, 0.8 + R(), 0.0025)); add(x, c, 0, 1); yield* filt(x, 'pk', 640, 1.2, 7, sr); yield* filt(x, 'pk', 1900, 1.4, 5, sr); yield* filt(x, 'lp', 5200, 0.7, 0, sr); yield* filt(x, 'hp', 110, 0.7, 0, sr); yield* env(x, (t) => Math.min(1, t / 0.05) * (t > 1.12 ? Math.exp(-(t - 1.12) / 0.05) : 1), sr); return norm(x, 0.42); },
    *portafilter(sr, R) { const x = buf(0.5, sr); add(x, yield* thud(sr, R, 160, 0.02, 1.5), 0, 0.8); for (const [f, a, d] of [[1240, 0.6, 0.12], [2010, 0.4, 0.09], [3380, 0.3, 0.05]]) { partial(x, f, a, d, sr, 0); partial(x, f * 1.06, a * 0.7, d, sr, 0, 0.13); } tick(x, sr, R, 0.13, 2500, 0.6, 0.01); return fades(norm(x, 0.5), 0.0006, 0.1, sr); },
    *espresso(sr, R) { return yield* seamless(3, 0.5, sr, function* (x) { const h = buf(x.length / sr, sr); noise(h, R); yield* filt(h, 'bp', 4300, 0.6, 0, sr); let g = 0; yield* env(h, () => 0.8 + (g += (R() - 0.5 - g) * 0.2) * 0.9, sr); noise(x, R); yield* filt(x, 'bp', 520, 1.1, 0, sr); let p = 0; for (let i = 0; i < x.length; i++) { p += TAU * 100 / sr; x[i] = x[i] * 0.5 + h[i] * 0.55 + (Math.sin(p) * 0.03 + Math.sin(2 * p) * 0.022 + Math.sin(4 * p) * 0.012) * (0.8 + 0.2 * Math.sin(p * 0.013)); } yield* grains(x, sr, R, 150, () => drop(x, sr, R() * 3.3, 480 + R() * 1100, 0.06 + R() * 0.16, 0.006 + R() * 0.012)); norm(x, 0.42); }); },
    *steam(sr, R) { const x = buf(1.5, sr); noise(x, R); yield* sweep(x, (t) => 3000 + 2600 * Math.min(1, t / 0.7) - 900 * Math.exp(-t / 0.1), 0.9, 1, sr); let g = 0; yield* env(x, (t) => Math.min(1, t / 0.04) * (t > 1 ? Math.exp(-(t - 1) / 0.12) : 1) * (0.85 + (g += (R() - 0.5 - g) * 0.5) * 0.5), sr); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += TAU * (480 + 420 * Math.min(1, t)) / sr; x[i] += Math.sin(p) * 0.03 * Math.min(1, t / 0.1) * (t > 1 ? Math.exp(-(t - 1) / 0.05) : 1); } return norm(x, 0.42); },
    *pour(sr, R) { const D = 1.7, x = buf(D, sr); yield* grains(x, sr, R, 330, () => { const t = R() * 1.45, rise = t / 1.45; drop(x, sr, t, (420 + R() * 1150) * (0.8 + rise * 0.75), (0.1 + R() * 0.3), 0.004 + R() * 0.013); }); const n = buf(D, sr); noise(n, R); yield* sweep(n, (t) => 700 + 900 * (t / D), 1.6, 1, sr); add(x, norm(n, 0.35), 0, 1); yield* filt(x, 'lp', 5200, 0.7, 0, sr); yield* env(x, (t) => Math.min(1, t / 0.08) * (t > 1.35 ? Math.exp(-(t - 1.35) / 0.07) : 1), sr); return fades(norm(x, 0.5), 0.005, 0.1, sr); },
    *boil(sr, R) { return yield* seamless(3, 0.5, sr, function* (x) { noise(x, R); yield* filt(x, 'lp', 260, 0.8, 0, sr); for (let i = 0; i < x.length; i++) x[i] *= 1.6; yield* grains(x, sr, R, 240, () => drop(x, sr, R() * 3.35, 180 + R() * 420, 0.1 + R() * 0.25, 0.01 + R() * 0.02)); norm(x, 0.42); }); },
    *whistle(sr, R) { const D = 1.9, x = buf(D, sr); let p = 0, q = 0; for (let i = 0; i < x.length; i++) { const t = i / sr, up = 1 - Math.exp(-t / 0.22), f = 1250 + 720 * up - (t > 1.35 ? (t - 1.35) * 900 : 0) + 14 * Math.sin(t * 41); p += TAU * f / sr; q += TAU * f * 1.26 / sr; const a = Math.pow(Math.min(1, t / 0.4), 2) * (t > 1.3 ? Math.exp(-(t - 1.3) / 0.16) : 1); x[i] = a * (Math.sin(p) * 0.6 + Math.sin(q) * 0.34 + (R() * 2 - 1) * 0.16); if (i % 8000 === 7999) yield; } yield; yield* filt(x, 'bp', 2100, 0.5, 0, sr); return fades(norm(x, 0.32), 0.01, 0.1, sr); },
    *ovenOpen(sr, R) { const x = buf(0.95, sr); let p = 0; for (let i = 0; i < 0.42 * sr; i++) { const t = i / sr; p += (58 + 80 * t + 14 * Math.sin(t * 37)) / sr; if (p >= 1) { p -= 1; x[i] += 1; } } yield* filt(x, 'bp', 980, 5, 0, sr); norm(x, 0.2); add(x, yield* thud(sr, R, 88, 0.05, 1.1), 0.45 * sr, 0.8); for (const [f, a, d] of [[612, 0.4, 0.25], [1010, 0.3, 0.2], [1730, 0.2, 0.12]]) partial(x, f, a * 0.6, d, sr, 0, 0.452); const w = buf(0.5, sr); noise(w, R); yield* filt(w, 'lp', 600, 0.7, 0, sr); yield* env(w, (t) => Math.sin(Math.PI * Math.min(1, t / 0.5)), sr); add(x, norm(w, 0.16), 0.4 * sr, 1); return fades(norm(x, 0.6), 0.004, 0.15, sr); },
    *ding(sr, R) { const x = buf(1.9, sr); for (const [q, a, d] of [[1, 1, 1.6], [1.002, 0.4, 1.4], [2.76, 0.4, 0.6], [5.4, 0.15, 0.2]]) partial(x, 1568 * q, a, d, sr, 0); add(x, yield* hit(0.01, sr, R, 5000, 0.8, 0.002), 0, 0.2); return fades(norm(x, 0.5), 0.0008, 0.5, sr); },
    *sizzle(sr, R) { return yield* seamless(3, 0.5, sr, function* (x) { noise(x, R, 0.12); yield* filt(x, 'hp', 2600, 0.7, 0, sr); yield* grains(x, sr, R, 900, () => tick(x, sr, R, R() * 3.45, 3500 + R() * 5000, Math.pow(R(), 3) * 1.1, 0.0015 + R() * 0.004)); yield* filt(x, 'lp', 8000, 0.7, 0, sr); norm(x, 0.42); }); },
    *mixer(sr, R) { return yield* seamless(2.4, 0.4, sr, function* (x) { let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += 95 / sr; const w = 0.7 + 0.3 * Math.sin(TAU * 2.5 * t); x[i] = (Math.sin(TAU * p) * 0.5 + Math.sin(TAU * p * 2) * 0.35 + Math.sin(TAU * p * 6) * 0.12 + (R() * 2 - 1) * 0.35) * w; } yield; yield* filt(x, 'lp', 1500, 0.7, 0, sr); yield* grains(x, sr, R, 14, (i) => { for (const f of [1700, 2650]) partial(x, f * (0.96 + R() * 0.08), 0.06, 0.05, sr, 0, 0.1 + i * 0.2); }); norm(x, 0.4); }); },
    *chop(sr, R) { const x = buf(0.2, sr); add(x, yield* wood(sr, R, 340 * (0.94 + R() * 0.12), 0.045, 1), 0, 0.8); tick(x, sr, R, 0, 4200, 0.8, 0.006); return fades(norm(x, 0.55), 0.0006, 0.04, sr); },
    *knead(sr, R) { const x = buf(0.42, sr); add(x, yield* thud(sr, R, 66 + R() * 14, 0.05, 0.4), 0, 1); const n = buf(0.3, sr); noise(n, R); yield* sweep(n, (t) => 900 - 1500 * t, 1.6, 1, sr); yield* env(n, (t) => Math.sin(Math.PI * Math.min(1, t / 0.28)), sr); add(x, norm(n, 0.2), 0.05 * sr, 1); return fades(norm(x, 0.6), 0.003, 0.1, sr); },
    *whisk(sr, R) { const x = buf(0.7, sr); yield* grains(x, sr, R, 5, (i) => { for (const f of [2100, 3350, 4700]) partial(x, f * (0.95 + R() * 0.1), 0.35, 0.06, sr, R() * 6, i * 0.125 + R() * 0.02); }); const n = buf(0.7, sr); noise(n, R); yield* filt(n, 'bp', 1600, 0.9, 0, sr); yield* env(n, (t) => 0.5 - 0.5 * Math.cos(t * TAU * 8), sr); add(x, norm(n, 0.4), 0, 1); return fades(norm(x, 0.38), 0.004, 0.1, sr); },
    *ice(sr, R) { const x = buf(0.7, sr); for (let i = 0; i < 5; i++) { add(x, ceramic(sr, R, 2300 + R() * 1500, 0.07), (i * 0.075 + R() * 0.05) * sr, 0.7 - i * 0.08); yield; } return fades(norm(x, 0.42), 0.0006, 0.1, sr); },
    *scoop(sr, R) { const x = buf(0.5, sr); noise(x, R); yield* sweep(x, (t) => 1200 + 2600 * t, 1.1, 1, sr); yield* env(x, (t) => Math.sin(Math.PI * Math.min(1, t / 0.3)) * (0.6 + 0.4 * Math.sin(t * 380)), sr); norm(x, 0.3); add(x, yield* thud(sr, R, 150, 0.03, 0.6), 0.31 * sr, 0.5); return fades(norm(x, 0.42), 0.004, 0.08, sr); },
    *plate(sr, R) { const x = buf(0.6, sr), f = 1900 + R() * 500; add(x, ceramic(sr, R, f, 0.24), 0, 1); add(x, ceramic(sr, R, f * 1.12, 0.13), (0.045 + R() * 0.03) * sr, 0.35); add(x, yield* thud(sr, R, 190, 0.012, 1), 0, 0.5); return fades(norm(x, 0.45), 0.0006, 0.15, sr); },
    *cup(sr, R) { const x = buf(0.45, sr), f = 2700 + R() * 600; add(x, ceramic(sr, R, f, 0.16), 0, 0.9); add(x, ceramic(sr, R, f * 0.83, 0.1), 0.03 * sr, 0.5); add(x, yield* thud(sr, R, 240, 0.009, 1), 0, 0.4); return fades(norm(x, 0.4), 0.0006, 0.12, sr); },
    *cutlery(sr, R) { const x = buf(0.5, sr); for (let i = 0; i < 2; i++) { const f = 3100 + R() * 1600, t = i * (0.07 + R() * 0.05); for (const q of [1, 1.58, 2.24]) partial(x, f * q, 0.6 / q, 0.2 / q, sr, R() * 6, t); yield; } return fades(norm(x, 0.3), 0.0006, 0.12, sr); },
    *burn(sr, R) { const x = buf(1, sr); noise(x, R); yield* sweep(x, (t) => 6500 * Math.exp(-t * 2.4) + 500, 0.7, 1, sr); yield* env(x, (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.24), sr); const p = buf(1, sr); let ph = 0; for (let i = 0; i < p.length; i++) { const t = i / sr; ph += TAU * (330 - 130 * Math.min(1, t / 0.5) + 6 * Math.sin(t * 38)) / sr; p[i] = (Math.sin(ph) + 0.3 * Math.sin(3 * ph)) * Math.min(1, t / 0.03) * Math.exp(-t / 0.22); } norm(x, 0.5); add(x, p, 0.05 * sr, 0.28); return fades(norm(x, 0.5), 0.002, 0.2, sr); },
    *trash(sr, R) { const x = buf(0.5, sr); add(x, yield* thud(sr, R, 110, 0.04, 0.8), 0, 0.8); yield* grains(x, sr, R, 14, () => tick(x, sr, R, R() * 0.2, 1500 + R() * 2000, 0.4, 0.008)); return fades(norm(x, 0.5), 0.001, 0.1, sr); },
    *sweep(sr, R) { const x = buf(0.62, sr); noise(x, R); const k = 0.9 + R() * 0.25; yield* sweep(x, (t) => (1500 + 2400 * Math.sin(Math.PI * Math.min(1, t / 0.55))) * k, 0.8, 1, sr); yield* env(x, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.55)), 1.5) * (0.8 + 0.2 * Math.sin(t * 330)), sr); return norm(x, 0.34); },
    *wipe(sr, R) { const x = buf(0.5, sr); noise(x, R); yield* sweep(x, (t) => 700 + 700 * Math.sin(Math.PI * t * 4), 1, 1, sr); yield* env(x, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.46)), 1.3) * (0.6 + 0.4 * Math.abs(Math.sin(t * TAU * 2.2))), sr); return norm(x, 0.28); },
    *splash(sr, R) { const x = buf(1.1, sr); yield* grains(x, sr, R, 190, () => { const t = Math.pow(R(), 1.3) * 0.85; drop(x, sr, t, 700 + R() * 2100, (0.1 + R() * 0.35) * (1 - t * 0.7), 0.003 + R() * 0.009); }); const n = buf(1.1, sr); noise(n, R); yield* filt(n, 'bp', 3200, 0.5, 0, sr); yield* env(n, (t) => Math.min(1, t / 0.06) * Math.exp(-t / 0.28), sr); add(x, norm(n, 0.4), 0, 1); return fades(norm(x, 0.42), 0.004, 0.2, sr); },
    *plant(sr, R) { const x = buf(0.55, sr); yield* grains(x, sr, R, 40, () => { const t = R() * 0.24; tick(x, sr, R, t, 900 + R() * 1800, 0.6, 0.006 + R() * 0.008); }); add(x, yield* thud(sr, R, 92, 0.03, 0.5), 0.27 * sr, 0.8); add(x, yield* thud(sr, R, 100, 0.02, 0.5), 0.39 * sr, 0.5); return fades(norm(x, 0.5), 0.003, 0.08, sr); },
    *pop(sr, R) { const x = buf(0.22, sr); let p = 0; const f0 = 340 * (0.94 + R() * 0.12); for (let i = 0; i < x.length; i++) { const t = i / sr; p += TAU * f0 * (1 + 2.4 * (1 - Math.exp(-t / 0.022))) / sr; x[i] = Math.sin(p) * Math.exp(-t / 0.032) * Math.min(1, t / 0.002); } tick(x, sr, R, 0, 3600, 0.5, 0.004); yield; return fades(norm(x, 0.55), 0.0006, 0.04, sr); },
    *leaf(sr, R) { const x = buf(0.32, sr); yield* grains(x, sr, R, 34, () => tick(x, sr, R, Math.pow(R(), 1.4) * 0.22, 3500 + R() * 4000, 0.6, 0.003 + R() * 0.005)); return fades(norm(x, 0.3), 0.002, 0.05, sr); },
    *place(sr, R) { const x = buf(0.5, sr); add(x, yield* thud(sr, R, 82, 0.04, 0.9), 0, 1); add(x, yield* wood(sr, R, 230, 0.1, 0.8), 0, 0.5); add(x, yield* wood(sr, R, 268, 0.07, 0.7), (0.055 + R() * 0.02) * sr, 0.26); return fades(norm(x, 0.7), 0.001, 0.1, sr); },
    *pickup(sr, R) { const x = buf(0.36, sr); add(x, yield* wood(sr, R, 320, 0.07, 0.8), 0, 0.6); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += TAU * (260 + 1100 * t) / sr; x[i] += 0.3 * Math.sin(p) * Math.exp(-Math.pow((t - 0.07) / 0.05, 2)); } return fades(norm(x, 0.5), 0.001, 0.08, sr); },
    *whoosh(sr, R) { const x = buf(0.7, sr); noise(x, R); yield* sweep(x, (t) => 300 + 2600 * Math.sin(Math.PI * Math.min(1, t / 0.6)), 1, 1, sr); yield* env(x, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.62)), 2), sr); return norm(x, 0.32); },
    *purr(sr, R) { return yield* seamless(3.2, 0.4, sr, function* (x) { let next = 0; const n = x.length; while (next < n) { const t = next / sr, inh = Math.sin(TAU * t / 1.6) > 0, f = inh ? 27 : 23.5; tick(x, sr, R, t, inh ? 480 : 340, (inh ? 0.8 : 1) * (0.55 + 0.45 * Math.abs(Math.sin(TAU * t / 1.6))) * (0.85 + R() * 0.3), 0.008); next += sr / f * (0.97 + R() * 0.06); } yield; yield* filt(x, 'pk', 150, 1, 8, sr); yield* filt(x, 'lp', 900, 0.7, 0, sr); norm(x, 0.5); }); },
    *meow(sr, R, v) { const d = [0.62, 0.42, 0.8][v % 3], b = [620, 760, 560][v % 3]; const x = yield* vox(sr, d, (t) => { const u = t / d; return b * (0.82 + 0.42 * Math.sin(Math.PI * Math.pow(u, 0.6)) - 0.22 * u) + 7 * Math.sin(t * 38); }, (t) => 620 + 700 * Math.sin(Math.PI * Math.min(1, t / d)), (t) => 2100 - 900 * t / d, (t) => Math.min(1, t / 0.05) * Math.pow(Math.max(0, 1 - t / d), 0.7), 0.5, R, 0.03); yield* filt(x, 'lp', 5200, 0.7, 0, sr); return fades(norm(x, 0.4), 0.01, 0.08, sr); },
    *chirrup(sr, R) { const d = 0.34, x = yield* vox(sr, d, (t) => 480 + 520 * t / d + 60 * Math.sin(t * 150), (t) => 700 + 900 * t / d, () => 2200, (t) => Math.sin(Math.PI * Math.min(1, t / d)) * (0.65 + 0.35 * Math.sin(t * 150)), 0.5, R, 0.03); return fades(norm(x, 0.36), 0.008, 0.05, sr); },
    // one murmured syllable for dialogue text: soft, wordless, tuned per speaker by playback rate
    *blip(sr, R, v) { const F = [[480, 1500], [640, 1180], [360, 2050], [560, 900], [420, 1750], [700, 1300]][v % 6], d = 0.095, b = 215 * (0.94 + R() * 0.12); const x = yield* vox(sr, d, (t) => b * (1.05 - 0.9 * t), () => F[0], () => F[1], (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / d)), 0.8), 0.4, R, 0.05); yield* filt(x, 'lp', 2600, 0.7, 0, sr); return fades(norm(x, 0.4), 0.006, 0.03, sr); },
    *woof(sr, R) { const d = 0.24, x = yield* vox(sr, d, (t) => 260 + 170 * Math.sin(Math.PI * Math.min(1, t / 0.16)), (t) => 520 + 380 * Math.exp(-t / 0.06), () => 1350, (t) => Math.min(1, t / 0.008) * Math.exp(-t / 0.055), 0.4, R, 0.14); yield* filt(x, 'lp', 3400, 0.7, 0, sr); return fades(norm(x, 0.45), 0.003, 0.05, sr); },
    *huff(sr, R) { const x = buf(0.6, sr); noise(x, R); yield* sweep(x, (t) => 1500 - 900 * t, 1.4, 1, sr); yield* env(x, (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.13), sr); norm(x, 0.35); const v = yield* vox(sr, 0.4, (t) => 190 - 90 * t, () => 480, () => 1100, (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.1), 0.3, R, 0.2); add(x, norm(v, 0.4), 0.02 * sr, 1); return fades(norm(x, 0.42), 0.005, 0.1, sr); },
    *sparkles(sr, R) { const x = buf(1.3, sr); const sc = [0, 2, 4, 7, 9, 12, 14, 16]; for (let i = 0; i < 11; i++) { const f = 2093 * Math.pow(2, sc[Math.floor(R() * 8)] / 12); partial(x, f, 0.5 * (1 - i * 0.06), 0.35, sr, 0, i * 0.055 + R() * 0.03); partial(x, f * 2.76, 0.1, 0.12, sr, 0, i * 0.055); if (i % 4 === 3) yield; } return fades(norm(x, 0.3), 0.001, 0.4, sr); },
    *shutter(sr, R) { const x = buf(0.6, sr); yield* grains(x, sr, R, 8, (i) => { const t = i * 0.042; tick(x, sr, R, t, 1400, 0.8, 0.012); partial(x, 340 + i * 12, 0.3, 0.05, sr, 0, t); }); add(x, yield* wood(sr, R, 380, 0.09, 0.9), 0.38 * sr, 0.9); return fades(norm(x, 0.5), 0.002, 0.1, sr); },
    *tictoc(sr, R, v) { const x = buf(0.12, sr), f = v % 2 ? 1500 : 1960; for (const [q, a, d] of [[1, 1, 0.025], [2.3, 0.5, 0.012], [0.42, 0.5, 0.03]]) partial(x, f * q, a, d, sr, 0); tick(x, sr, R, 0, 4500, 0.4, 0.0015); yield; return fades(norm(x, 0.3), 0.0004, 0.03, sr); },
    *bell(sr, R) { const D = 5, x = buf(D, sr), f = 294; for (const [q, a, d] of [[0.5, 0.5, 5], [1, 1, 4], [1.003, 0.5, 3.8], [1.19, 0.6, 3], [1.5, 0.35, 2.4], [2, 0.7, 2.2], [2.52, 0.25, 1.4], [3.01, 0.25, 1], [4.2, 0.14, 0.6]]) { partial(x, f * q, a, d, sr, R() * 3); yield; } yield* filt(x, 'lp', 1500, 0.6, 0, sr); return fades(norm(x, 0.5), 0.012, 1.2, sr); },
    *thunder(sr, R) { const D = 5, x = buf(D, sr); noise(x, R); yield* filt(x, 'lp', 130, 0.7, 0, sr); yield* filt(x, 'lp', 260, 0.7, 0, sr); let g = 0, a = 0; yield* env(x, (t) => { if (R() < 0.003) a = 0.5 + R() * 0.7; a *= 0.9992; g += (a - g) * 0.01; return (0.25 + g) * Math.min(1, t / 0.35) * Math.exp(-t / 1.6); }, sr); yield* filt(x, 'hp', 32, 0.7, 0, sr); return fades(norm(x, 0.6), 0.05, 1, sr); },
    // birds: v 0..7 different calls. FM-swept whistles with natural timing.
    *bird(sr, R, v) {
      const x = buf(1.8, sr); const note = (at, d, f0, f1, a, vib, vr) => { let p = 0; const o = Math.floor(at * sr), n = Math.floor(d * sr); for (let i = 0; i < n && o + i < x.length; i++) { const u = i / n, t = i / sr, f = f0 * Math.pow(f1 / f0, u) + (vib || 0) * Math.sin(TAU * (vr || 30) * t); p += TAU * f / sr; x[o + i] += a * Math.pow(Math.sin(Math.PI * u), 0.8) * (Math.sin(p) + 0.08 * Math.sin(2 * p)); } };
      if (v === 0) { let t = 0; for (let i = 0; i < 3; i++) { note(t, 0.13, 4300, 4250, 0.8); note(t + 0.16, 0.16, 3500, 3450, 1); t += 0.4; } } // great-tit see-saw
      else if (v === 1) { let t = 0; for (let i = 0; i < 8; i++) { note(t, 0.07, 3000 + R() * 2400, 3000 + R() * 2600, 0.6 + R() * 0.4, 200 * R(), 40); t += 0.08 + R() * 0.07; } } // robin ramble
      else if (v === 2) { note(0, 0.28, 2350, 2300, 0.8, 30, 9); note(0.32, 0.2, 2900, 2750, 1); note(0.55, 0.36, 2600, 2100, 0.9, 60, 16); } // blackbird flute
      else if (v === 3) { for (let i = 0; i < 9; i++) note(i * 0.075, 0.06, 5200 - i * 90, 4300 - i * 80, 0.9 - i * 0.06); } // finch trill
      else if (v === 4) { note(0, 0.24, 700, 690, 1); note(0.36, 0.34, 560, 552, 0.95); } // cuckoo
      else if (v === 5) { for (const t of [0, 0.34, 0.62, 1.05]) note(t, t === 0.34 ? 0.24 : 0.18, 520, 500, 0.9, 8, 22); } // wood pigeon
      else if (v === 6) { for (let i = 0; i < 3; i++) note(i * 0.17, 0.09, 6500, 5200, 0.8); } // winter tit
      else { for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) note(i * 0.6 + j * 0.09, 0.07, 3800 + j * 260, 4700 + j * 200, 0.8); }
      yield; return fades(norm(x, 0.4), 0.004, 0.05, sr);
    },
    *owl(sr, R) { const x = buf(1.9, sr); for (const [at, d] of [[0, 0.2], [0.42, 0.14], [0.62, 0.14], [0.84, 0.75]]) { let p = 0; const o = Math.floor(at * sr), n = Math.floor(d * sr); for (let i = 0; i < n; i++) { const u = i / n, t = i / sr; p += TAU * (365 - 22 * u + 3 * Math.sin(t * 45)) / sr; x[o + i] += Math.pow(Math.sin(Math.PI * u), 0.7) * (Math.sin(p) + 0.1 * Math.sin(3 * p)); } } yield; return fades(norm(x, 0.4), 0.01, 0.1, sr); },
    // --- ambience loops ---
    *rain(sr, R) { return yield* seamless(6, 1, sr, function* (x) { noise(x, R); yield* filt(x, 'bp', 1900, 0.35, 0, sr); yield* filt(x, 'hs', 5200, 0.7, -6, sr); norm(x, 0.3); let g = 0; yield* env(x, () => 1 + (g += (R() - 0.5 - g) * 0.003) * 6, sr); yield* grains(x, sr, R, 520, () => tick(x, sr, R, R() * 6.95, 2500 + R() * 4500, 0.12 + 0.35 * Math.pow(R(), 3), 0.002 + R() * 0.005)); norm(x, 0.5); }); },
    *roof(sr, R) { return yield* seamless(6, 1, sr, function* (x) { yield* grains(x, sr, R, 620, () => { const t = R() * 6.9, a = 0.12 + Math.pow(R(), 4); partial(x, 380 + R() * 900, a * 0.5, 0.02 + R() * 0.03, sr, 0, t); tick(x, sr, R, t, 1200 + R() * 1500, a * 0.8, 0.003 + R() * 0.004); }); yield* filt(x, 'lp', 2600, 0.6, 0, sr); norm(x, 0.5); }); },
    *wind(sr, R) { return yield* seamless(9, 1.5, sr, function* (x) { noise(x, R); const c = x.slice(); yield* sweep(x, (t) => 330 + 130 * Math.sin(TAU * t / 9 * 2) + 90 * Math.sin(TAU * t / 9 * 5 + 1), 1.1, 1, sr); yield* sweep(c, (t) => 760 + 240 * Math.sin(TAU * t / 9 * 3 + 2), 5, 1, sr); for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = x[i] * (0.65 + 0.35 * Math.sin(TAU * t / 9 * 2 + 0.6)) + c[i] * 0.3 * (0.5 + 0.5 * Math.sin(TAU * t / 9 * 3 + 1.4)); } norm(x, 0.5); }); },
    *fire(sr, R) { return yield* seamless(7, 1, sr, function* (x) { noise(x, R); yield* filt(x, 'lp', 210, 0.7, 0, sr); let g = 0; yield* env(x, () => 0.7 + (g += (R() - 0.5 - g) * 0.02) * 4, sr); norm(x, 0.16); yield* grains(x, sr, R, 150, () => tick(x, sr, R, R() * 7.9, 1500 + R() * 5000, 0.5 * Math.pow(R(), 3) + 0.05, 0.0015 + R() * 0.006)); yield* grains(x, sr, R, 12, () => { const t = R() * 7.5; for (let k = 0; k < 4; k++) tick(x, sr, R, t + R() * 0.05, 2200, 0.6, 0.005); }); norm(x, 0.6); }); },
    *crickets(sr, R) { return yield* seamless(6, 0.6, sr, function* (x) { for (const [f, rate, gap, a, off] of [[4350, 31, 0.95, 1, 0.1], [4720, 28, 1.25, 0.5, 0.5], [3980, 34, 0.74, 0.35, 0.3]]) { let t = off; while (t < 6.3) { let p = 0; for (let k = 0; k < 4; k++) { const o = Math.floor((t + k / rate) * sr), n = Math.floor(0.02 * sr); for (let i = 0; i < n && o + i < x.length; i++) { p += TAU * f / sr; x[o + i] += a * Math.sin(p) * Math.sin(Math.PI * i / n); } } t += gap * (0.92 + R() * 0.16); } yield; } norm(x, 0.35); }); },
    // Cafe walla: eight unintelligible speakers (glottal pulses, wandering vowels, syllable and phrase envelopes) in a soft room.
    *murmur(sr, R) {
      return yield* seamless(11, 1.2, sr, function* (x) {
        const V = [[300, 870], [500, 1500], [640, 1190], [400, 1950], [730, 1090], [440, 1020], [570, 840], [350, 2200]];
        for (let s = 0; s < 8; s++) {
          const base = s % 2 ? 105 + R() * 35 : 185 + R() * 60, y = buf(x.length / sr, sr), y2 = buf(x.length / sr, sr), n = y.length; let i = Math.floor(R() * sr), ph = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0;
          while (i < n) { const syl = 5 + Math.floor(R() * 12); let pc = base * (1.06 + R() * 0.12); for (let k = 0; k < syl && i < n; k++) { const L = Math.floor((0.11 + R() * 0.13) * sr), v = V[Math.floor(R() * 8)], amp = 0.5 + R() * 0.5, p1 = pc * (0.95 + R() * 0.13), c1 = coef('bp', v[0] * 1.05, 5, 0, sr), c2 = coef('bp', v[1], 7, 0, sr); for (let j = 0; j < L && i < n; j++, i++) { ph += (p1 + (pc - p1) * j / L) / sr; if (ph >= 1) ph -= 1; const e = Math.pow(Math.sin(Math.PI * j / L), 0.7) * amp, src = ((1 - ph) * (1 - ph) - 0.33 + (R() - 0.5) * 0.12) * e; const o1 = c1[0] * src - c1[3] * a1 - c1[4] * a2; a2 = a1; a1 = o1; const o2 = c2[0] * src - c2[3] * b1 - c2[4] * b2; b2 = b1; b1 = o2; y[i] = o1; y2[i] = o2; } pc *= 0.985; if (R() < 0.2) i += Math.floor(0.05 * sr); if (k % 3 === 2) yield; } i += Math.floor((0.5 + R() * 2.2) * sr); yield; }
          const g = 0.5 + R() * 0.5; for (let j = 0; j < n; j++) x[j] += (y[j] + y2[j] * 0.45) * g; yield;
        }
        yield* filt(x, 'lp', 1500, 0.6, 0, sr); yield* filt(x, 'hp', 150, 0.7, 0, sr); const dl = Math.floor(0.031 * sr), d2 = Math.floor(0.047 * sr), rv = new Float32Array(x.length); for (let i = 0; i < x.length; i++) rv[i] = x[i] + (i >= dl ? rv[i - dl] * 0.33 : 0) + (i >= d2 ? rv[i - d2] * 0.3 : 0); x.set(rv); norm(x, 0.5);
      });
    },
    *street(sr, R) { return yield* seamless(8, 1.4, sr, function* (x) { noise(x, R); yield* filt(x, 'lp', 320, 0.6, 0, sr); yield* filt(x, 'hp', 70, 0.7, 0, sr); let g = 0; yield* env(x, () => 0.8 + (g += (R() - 0.5 - g) * 0.004) * 5, sr); norm(x, 0.4); }); },
  };
  // ---------- room: early reflections of a small wooden cafe, then a diffuse tail that darkens as it decays ----------
  function* ir(sr, R) {
    const D = 1.9, chans = [];
    for (let c = 0; c < 2; c++) {
      const x = buf(D, sr), hi = buf(D, sr); noise(x, R); noise(hi, R); yield* filt(x, 'lp', 1500, 0.6, 0, sr); yield* filt(x, 'hp', 150, 0.7, 0, sr); yield* filt(hi, 'bp', 3200, 0.5, 0, sr);
      yield* env(x, (t) => (t < 0.018 ? 0 : (1 - Math.exp(-(t - 0.018) / 0.012)) * Math.exp(-t * 6.9 / 1.75)), sr); yield* env(hi, (t) => (t < 0.014 ? 0 : (1 - Math.exp(-(t - 0.014) / 0.008)) * Math.exp(-t * 6.9 / 0.85)), sr);
      for (let i = 0; i < x.length; i++) x[i] = x[i] * 1.5 + hi[i] * 0.75; const er = [[7.1, 0.7], [11.3, 0.55], [16.9, 0.5], [23.7, 0.38], [31.1, 0.3], [41.9, 0.22]]; for (const [ms, a] of er) { const o = Math.floor((ms + c * 1.7 * (1 + R())) * sr / 1000), sg = R() < 0.5 ? -1 : 1; for (let k = 0; k < 6; k++) x[o + k] += sg * a * 0.8 * Math.exp(-k * 0.8); }
      let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i]; const g = 1 / Math.sqrt(e); for (let i = 0; i < x.length; i++) x[i] *= g; chans.push(fades(x, 0.0001, 0.3, sr));
    }
    return { data: chans[0], right: chans[1] };
  }
  const INST = { guitar, bass, pizz, piano, glock, musicbox, vibes, marimba, clarinet, flute, accordion, strings };
  // key: "i:guitar:52", "p:kick:1", "s:coin:2", "ir"
  function* render(key, sr) {
    let h = 2166136261; for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619); const R = mkRand(h), [k, name, v] = key.split(':');
    const r = k === 'ir' ? yield* ir(sr, R) : k === 'i' ? yield* INST[name](+v, sr, R) : k === 'p' ? yield* PERC[name](sr, R) : yield* S[name](sr, R, +v || 0);
    return r.data ? r : { data: r };
  }
  return { render, has: (k, n) => !!(k === 'i' ? INST : k === 'p' ? PERC : S)[n], names: { inst: Object.keys(INST), perc: Object.keys(PERC), sfx: Object.keys(S) } };
}
