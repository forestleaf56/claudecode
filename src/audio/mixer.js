// Signal flow: music (tape) + sfx + ambience + one shared room -> low cut -> look-ahead limiter -> soft ceiling -> out.
const curve = (fn, n = 2048) => { const c = new Float32Array(n + 1); for (let i = 0; i <= n; i++) c[i] = fn((i / n) * 2 - 1); return c; };
const TH = -7, RATIO = 16, KNEE = 5;
// The Web Audio compressor adds make-up gain by itself; undo it so quiet passages keep their level.
const compGainDb = () => { const full = TH + KNEE + (0 - TH - KNEE) / RATIO - KNEE * 0.3; return -0.6 * full; };

export function createMixer(ctx, bank) {
  const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
  const flt = (type, f, q = 0.7, gain = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n; };
  const out = g(1), low = flt('highpass', 28), lim = ctx.createDynamicsCompressor(), trim = g(Math.pow(10, -compGainDb() / 20)), clip = ctx.createWaveShaper();
  lim.threshold.value = TH; lim.ratio.value = RATIO; lim.knee.value = KNEE; lim.attack.value = 0.002; lim.release.value = 0.16;
  clip.curve = curve((x) => { const a = Math.abs(x), k = 0.8; return Math.sign(x) * (a < k ? a : k + (0.965 - k) * Math.tanh((a - k) / (0.965 - k))); });
  out.connect(low).connect(lim).connect(trim).connect(clip).connect(ctx.destination);

  const vol = { music: g(1.55), sfx: g(), ambience: g() }, send = { music: g(1.55), sfx: g(), ambience: g() }, duck = g(1), duckSend = g(1);
  const tape = ctx.createWaveShaper(); tape.curve = curve((x) => (Math.tanh(1.5 * x + 0.06) - Math.tanh(0.06)) / (1.5 * (1 - Math.tanh(0.06) ** 2)));
  const warm = flt('lowshelf', 170, 0.7, 1.2), air = flt('highshelf', 7500, 0.7, -1.5);
  vol.music.connect(warm).connect(tape).connect(air).connect(duck).connect(out); vol.sfx.connect(out); vol.ambience.connect(out);
  const pre = g(1), conv = ctx.createConvolver(), wet = g(1.15); conv.normalize = false;
  send.music.connect(duckSend).connect(pre); send.sfx.connect(pre); send.ambience.connect(pre); wet.connect(out);
  const hp = flt('highpass', 190); pre.connect(hp).connect(conv).connect(wet);
  bank.load(['ir'], 0).then(() => { const b = bank.get('ir')?.buffer; if (b) conv.buffer = b; });
  bank.want(['ir'], 0, true);

  let duckEnd = 0;
  return {
    ctx, out, vol, send, conv,
    setVolumes(v) { for (const k of Object.keys(vol)) if (v[k] != null && isFinite(v[k])) { const x = Math.min(1, Math.max(0, v[k])), a = Math.pow(x, 1.6) * (k === 'music' ? 1.55 : k === 'sfx' ? 1.1 : 1); for (const n of [vol[k], send[k]]) n.gain.setTargetAtTime(a, ctx.currentTime, 0.04); } },
    // dip the score under a fanfare, then swell back
    duck(depth, hold, at = ctx.currentTime) { for (const n of [duck, duckSend]) { const p = n.gain; if (at + hold < duckEnd) return; if (at > duckEnd) p.cancelScheduledValues(at); p.setTargetAtTime(depth, at, 0.06); p.setTargetAtTime(1, at + hold, 0.5); } duckEnd = at + hold; },
    master(v, tau = 0.03) { out.gain.setTargetAtTime(v, ctx.currentTime, tau); },
  };
}
