/* ==========================================================================
   AUDIO: procedural WebAudio SFX + adaptive two-layer music
   ========================================================================== */
PF.audio = (() => {
  let ctx = null, master, sfxBus, musicBus, comp, noiseBuf, delay, delayFb;
  let musicOn = false, nextBeat = 0, beat = 0, intensity = 0, intensityTarget = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
    master = ctx.createGain();
    sfxBus = ctx.createGain();
    musicBus = ctx.createGain();
    delay = ctx.createDelay(1); delay.delayTime.value = 0.375;
    delayFb = ctx.createGain(); delayFb.gain.value = 0.35;
    const delayLp = ctx.createBiquadFilter(); delayLp.type = 'lowpass'; delayLp.frequency.value = 2200;
    delay.connect(delayLp); delayLp.connect(delayFb); delayFb.connect(delay); delayLp.connect(musicBus);
    sfxBus.connect(master); musicBus.connect(master); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyVolumes();
  }
  function applyVolumes() {
    if (!ctx) return;
    const s = PF.Save.data.settings;
    master.gain.value = s.master;
    sfxBus.gain.value = s.sfx;
    musicBus.gain.value = s.music * 0.5;
  }

  /* ---------- voice helpers ---------- */
  let voices = 0;
  const MAX_VOICES = 24;
  function env(g, t, a, peak, dec, sus = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + dec);
  }
  function tone({ type = 'sine', f = 440, f2 = null, t = 0, a = 0.005, d = 0.2, v = 0.3, bus = sfxBus, filter = null, q = 1, detune = 0 }) {
    if (!ctx || voices >= MAX_VOICES) return;
    const t0 = ctx.currentTime + t;
    const o = ctx.createOscillator(); o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + a + d);
    const g = ctx.createGain(); env(g, t0, a, v, d);
    let n = o;
    if (filter) { const bq = ctx.createBiquadFilter(); bq.type = 'lowpass'; bq.frequency.value = filter; bq.Q.value = q; o.connect(bq); n = bq; }
    n.connect(g); g.connect(bus);
    voices++;
    o.start(t0); o.stop(t0 + a + d + 0.05);
    o.onended = () => { voices--; g.disconnect(); };
    return g;
  }
  function noise({ t = 0, a = 0.005, d = 0.2, v = 0.3, type = 'bandpass', f = 1200, f2 = null, q = 1, bus = sfxBus }) {
    if (!ctx || voices >= MAX_VOICES) return;
    const t0 = ctx.currentTime + t;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const bq = ctx.createBiquadFilter(); bq.type = type; bq.Q.value = q;
    bq.frequency.setValueAtTime(f, t0);
    if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t0 + a + d);
    const g = ctx.createGain(); env(g, t0, a, v, d);
    s.connect(bq); bq.connect(g); g.connect(bus);
    voices++;
    s.start(t0, Math.random() * 0.5); s.stop(t0 + a + d + 0.05);
    s.onended = () => { voices--; g.disconnect(); };
  }

  /* ---------- SFX library ---------- */
  const sfx = {
    swing(p = 1) { noise({ f: 900 * p, f2: 3800 * p, d: 0.16, v: 0.22, q: 2 }); },
    heavySwing() { noise({ f: 300, f2: 1600, d: 0.3, v: 0.3, q: 1.5 }); tone({ type: 'sine', f: 120, f2: 60, d: 0.25, v: 0.2 }); },
    hit(s = 1) {
      tone({ type: 'square', f: 180 * (1 + Math.random() * 0.2), f2: 50, d: 0.12 + s * 0.05, v: 0.22 + s * 0.08, filter: 1800 });
      noise({ type: 'highpass', f: 2500, d: 0.07, v: 0.3 * s });
      tone({ type: 'triangle', f: 1200 + Math.random() * 400, f2: 700, d: 0.09, v: 0.1 });
    },
    crit() { tone({ type: 'sawtooth', f: 90, f2: 35, d: 0.35, v: 0.3, filter: 900 }); noise({ type: 'lowpass', f: 2000, f2: 200, d: 0.4, v: 0.4 }); },
    parry() {
      [1, 1.5, 2, 3].forEach((m, i) => tone({ type: 'triangle', f: 880 * m, d: 0.6 - i * 0.1, v: 0.18, t: i * 0.012 }));
      noise({ type: 'highpass', f: 5000, d: 0.15, v: 0.35 });
    },
    guard() { tone({ type: 'square', f: 300, f2: 220, d: 0.1, v: 0.15, filter: 1500 }); noise({ f: 3000, d: 0.06, v: 0.2 }); },
    hurt() { tone({ type: 'sawtooth', f: 220, f2: 90, d: 0.25, v: 0.25, filter: 1200 }); noise({ type: 'lowpass', f: 800, d: 0.2, v: 0.25 }); },
    jump() { tone({ type: 'sine', f: 260, f2: 520, d: 0.12, v: 0.12 }); },
    land(s = 1) { noise({ type: 'lowpass', f: 400, d: 0.1, v: 0.15 * s }); },
    dodge() { noise({ f: 600, f2: 2400, d: 0.2, v: 0.2, q: 0.8 }); },
    dash() { noise({ f: 1200, f2: 300, d: 0.22, v: 0.22, q: 0.8 }); tone({ type: 'sine', f: 600, f2: 1400, d: 0.15, v: 0.08 }); },
    telegraph(len = 0.6) { tone({ type: 'sawtooth', f: 160, f2: 640, a: len * 0.9, d: 0.05, v: 0.09, filter: 2000, q: 6 }); },
    slam() { tone({ type: 'sine', f: 90, f2: 30, d: 0.5, v: 0.5 }); noise({ type: 'lowpass', f: 1200, f2: 100, d: 0.5, v: 0.45 }); },
    shatter() {
      noise({ type: 'highpass', f: 3000, d: 0.3, v: 0.3 });
      [0, 1, 2, 3, 4].forEach((i) => tone({ type: 'square', f: 1400 - i * 180 + Math.random() * 90, d: 0.07, v: 0.06, t: i * 0.035, filter: 4000 }));
    },
    spawn() { tone({ type: 'sine', f: 200, f2: 900, a: 0.4, d: 0.3, v: 0.12 }); noise({ f: 400, f2: 4000, a: 0.3, d: 0.3, v: 0.08 }); },
    pickup() { [0, 1, 2].forEach((i) => tone({ type: 'triangle', f: [784, 988, 1319][i], d: 0.2, v: 0.12, t: i * 0.06 })); },
    ui() { tone({ type: 'triangle', f: 660, d: 0.06, v: 0.08 }); },
    uiOk() { tone({ type: 'triangle', f: 660, d: 0.06, v: 0.08 }); tone({ type: 'triangle', f: 990, d: 0.1, v: 0.08, t: 0.05 }); },
    wave() { [0, 4, 7, 12].forEach((n, i) => tone({ type: 'triangle', f: 220 * Math.pow(2, n / 12), d: 0.6, v: 0.1, t: i * 0.09, bus: musicBus })); },
    charge() { tone({ type: 'triangle', f: 880, f2: 1760, d: 0.18, v: 0.1 }); },
    death() { tone({ type: 'sawtooth', f: 300, f2: 40, d: 1.4, v: 0.3, filter: 900 }); },
  };

  /* ---------- adaptive music: ambient pad + pulse layer by combat intensity ---------- */
  const BPM = 96, SPB = 60 / BPM;
  const ROOTS = [57, 53, 60, 55]; // A F C G (midi)
  const SCALE = [0, 2, 3, 5, 7, 10, 12, 14, 15];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function scheduleBeat(t) {
    const bar = Math.floor(beat / 8) % ROOTS.length;
    const root = ROOTS[bar];
    const step = beat % 8;
    const rel = t - ctx.currentTime;
    if (step === 0) {
      // pad chord
      [0, 7, 12, 15].forEach((n, i) => tone({ type: 'sawtooth', f: mtof(root + n - 12), a: 0.8, d: SPB * 7, v: 0.035, filter: 900 + intensity * 900, t: rel, detune: (i - 1.5) * 7, bus: musicBus }));
      tone({ type: 'sine', f: mtof(root - 24), a: 0.05, d: SPB * 7.5, v: 0.12 * (0.4 + intensity * 0.6), t: rel, bus: musicBus });
    }
    // arpeggio: sparse when calm, full when fighting
    const arpProb = 0.25 + intensity * 0.75;
    if (PF.rng() < arpProb) {
      const n = root + SCALE[(step * 3 + bar) % SCALE.length];
      const g = tone({ type: 'triangle', f: mtof(n + 12), d: SPB * 0.9, v: 0.05, t: rel, bus: musicBus });
      if (g) g.connect(delay);
    }
    if (intensity > 0.35) {
      if (step % 2 === 0) { // kick
        tone({ type: 'sine', f: 120, f2: 40, d: 0.18, v: 0.35 * intensity, t: rel, bus: musicBus });
      }
      if (step % 2 === 1) noise({ type: 'highpass', f: 7000, d: 0.04, v: 0.06 * intensity, t: rel, bus: musicBus });
      if (step === 4) noise({ type: 'bandpass', f: 1800, d: 0.12, v: 0.12 * intensity, t: rel, bus: musicBus });
      tone({ type: 'square', f: mtof(root - 12 + (step % 4 === 3 ? 7 : 0)), d: SPB * 0.4, v: 0.04 * intensity, filter: 700, t: rel, bus: musicBus });
    }
    beat++;
  }
  function update(dt) {
    if (!ctx || !musicOn) return;
    intensity = damp(intensity, intensityTarget, 1.2, dt);
    while (nextBeat < ctx.currentTime + 0.15) {
      if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.02;
      scheduleBeat(nextBeat);
      nextBeat += SPB / 2;
    }
  }

  return {
    init, applyVolumes, sfx, update,
    get ctx() { return ctx; },
    play(name, ...args) { if (ctx && sfx[name]) sfx[name](...args); },
    music(on) { musicOn = on; if (ctx) nextBeat = ctx.currentTime + 0.1; },
    setIntensity(v) { intensityTarget = clamp(v, 0, 1); },
  };
})();
