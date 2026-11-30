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
    setLens(lensId);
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
    blip() { tone({ type: 'square', f: 880 + Math.random() * 120, d: 0.025, v: 0.025, filter: 3000 }); },
    fanfare() { [0, 4, 7, 12, 16].forEach((n, i) => tone({ type: 'triangle', f: 330 * Math.pow(2, n / 12), d: 0.9 - i * 0.1, v: 0.11, t: i * 0.08 })); tone({ type: 'sine', f: 110, d: 1.2, v: 0.2 }); },
    boot() { tone({ type: 'square', f: 1000, d: 0.12, v: 0.06, filter: 4000 }); },
    door() { tone({ type: 'sawtooth', f: 90, f2: 180, d: 0.5, v: 0.15, filter: 700 }); noise({ type: 'lowpass', f: 600, d: 0.5, v: 0.15 }); },
    uiOk() { tone({ type: 'triangle', f: 660, d: 0.06, v: 0.08 }); tone({ type: 'triangle', f: 990, d: 0.1, v: 0.08, t: 0.05 }); },
    wave() { [0, 4, 7, 12].forEach((n, i) => tone({ type: 'triangle', f: 220 * Math.pow(2, n / 12), d: 0.6, v: 0.1, t: i * 0.09, bus: musicBus })); },
    charge() { tone({ type: 'triangle', f: 880, f2: 1760, d: 0.18, v: 0.1 }); },
    death() { tone({ type: 'sawtooth', f: 300, f2: 40, d: 1.4, v: 0.3, filter: 900 }); },
  };

  /* ---------- per-lens SFX voicing ---------- */
  let lensId = 'prism';
  const baseSwing = sfx.swing, baseHit = sfx.hit;
  sfx.swing = (p = 1) => {
    if (lensId === 'pixel') { tone({ type: 'square', f: 520 * p, f2: 1500 * p, d: 0.07, v: 0.09 }); noise({ type: 'highpass', f: 4000, d: 0.04, v: 0.12 }); }
    else if (lensId === 'vector') { tone({ type: 'sawtooth', f: 260 * p, f2: 2200 * p, d: 0.11, v: 0.08, filter: 3500, q: 4 }); noise({ f: 2000, f2: 6000, d: 0.08, v: 0.1, q: 3 }); }
    else if (lensId === 'silhouette') noise({ type: 'lowpass', f: 500 * p, f2: 1400 * p, d: 0.2, v: 0.22 });
    else if (lensId === 'toon') { tone({ type: 'sine', f: 300 * p, f2: 900 * p, d: 0.14, v: 0.12 }); noise({ f: 1500, d: 0.08, v: 0.1 }); }
    else if (lensId === 'paper') noise({ type: 'bandpass', f: 2400 * p, f2: 5200 * p, d: 0.12, v: 0.18, q: 3 });
    else baseSwing(p);
  };
  sfx.hit = (s = 1) => {
    if (lensId === 'pixel') { tone({ type: 'square', f: 440, f2: 70, d: 0.1 + s * 0.04, v: 0.16 + s * 0.06 }); noise({ type: 'highpass', f: 3000, d: 0.05, v: 0.25 * s }); tone({ type: 'square', f: 1760, d: 0.03, v: 0.06 }); }
    else if (lensId === 'vector') { tone({ type: 'sawtooth', f: 1400, f2: 160, d: 0.12, v: 0.14, filter: 5000, q: 6 }); tone({ type: 'sine', f: 110, f2: 40, d: 0.16, v: 0.3 * s }); noise({ type: 'highpass', f: 6000, d: 0.05, v: 0.2 }); }
    else if (lensId === 'silhouette') { tone({ type: 'sine', f: 150, f2: 50, d: 0.22, v: 0.32 + s * 0.1 }); noise({ type: 'lowpass', f: 700, d: 0.14, v: 0.3 * s }); }
    else if (lensId === 'toon') { tone({ type: 'square', f: 220, f2: 880, d: 0.09, v: 0.1, filter: 2500 }); tone({ type: 'sine', f: 120, f2: 60, d: 0.18, v: 0.3 * s }); noise({ type: 'bandpass', f: 1200, d: 0.06, v: 0.25 }); }
    else if (lensId === 'paper') { noise({ type: 'bandpass', f: 900, d: 0.09, v: 0.35 * s, q: 2 }); tone({ type: 'triangle', f: 330, f2: 160, d: 0.12, v: 0.15 }); }
    else baseHit(s);
  };
  sfx.lensShift = () => {
    noise({ f: 300, f2: 8000, a: 0.25, d: 0.15, v: 0.22, q: 2 });
    [0, 1, 2, 3, 4, 5].forEach((i) => tone({ type: 'square', f: 300 * Math.pow(1.26, i), d: 0.05, v: 0.05, t: i * 0.035, filter: 5000 }));
    tone({ type: 'sine', f: 80, f2: 40, d: 0.4, v: 0.25, t: 0.2 });
  };
  sfx.wheel = () => tone({ type: 'sine', f: 1200, d: 0.04, v: 0.05 });

  /* ---------- adaptive music: one composition, re-voiced per lens ----------
     16th-note sequencer. The melody and harmony are shared; each lens patch
     chooses instruments, rhythm density and drums. Combat intensity adds layers. */
  /* ---------- songs: every Shard has its own key, mode, tempo and melody ---------- */
  const MINOR = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17], MAJOR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17];
  const BASE_MEL = [
    [4, -1, -1, 3, 2, -1, 0, -1, 2, -1, 3, -1, 4, -1, 7, -1],
    [5, -1, -1, 4, 2, -1, 4, -1, 5, -1, 7, -1, 5, 4, 2, -1],
    [4, -1, -1, 2, 0, -1, 2, -1, 4, -1, 5, -1, 7, -1, 9, -1],
    [8, -1, 7, -1, 5, -1, 4, -1, 2, -1, 4, -1, 1, -1, -1, -1],
  ];
  // melody generator: seeded random walk on the scale, phrase-shaped rhythm
  function genMel(seed) {
    const r = PF.makeRng(seed);
    const rhythms = [[0, 3, 4, 6, 8, 10, 12, 14], [0, 2, 4, 7, 8, 11, 12], [0, 4, 6, 8, 9, 10, 12], [0, 3, 6, 8, 11, 12, 14]];
    let deg = 4;
    return [0, 1, 2, 3].map((bar) => {
      const row = new Array(16).fill(-1);
      for (const st of rhythms[(bar + seed) % 4]) { deg = clamp(deg + r.pick([-2, -1, -1, 0, 1, 1, 2, 3]), 0, 9); row[st] = deg; }
      if (bar === 3) row[14] = -1, row[12] = r.pick([0, 2, 4]);
      return row;
    });
  }
  const SONGS = {
    title: { roots: [57, 53, 60, 55], scale: MINOR, bpm: 84, mel: BASE_MEL },
    hub: { roots: [57, 53, 50, 52], scale: MINOR, bpm: 76, seed: 3 },
    arena: { roots: [57, 53, 60, 55], scale: MINOR, bpm: 100, mel: BASE_MEL },
    boot: { roots: [57, 53, 60, 55], scale: MINOR, bpm: 92, mel: BASE_MEL },
    coast: { roots: [60, 65, 67, 60], scale: MAJOR, bpm: 112, seed: 11 },
    grid: { roots: [52, 48, 55, 50], scale: MINOR, bpm: 120, seed: 23 },
    fold: { roots: [62, 67, 59, 64], scale: MAJOR, bpm: 88, seed: 37 },
    ink: { roots: [55, 60, 62, 55], scale: MAJOR, bpm: 132, seed: 41 },
    draft: { roots: [50, 46, 53, 48], scale: MINOR, bpm: 100, seed: 53 },
    kiln: { roots: [53, 48, 50, 52], scale: MAJOR, bpm: 84, seed: 67 },
    term: { roots: [45, 41, 48, 43], scale: MINOR, bpm: 104, seed: 71 },
  };
  let song = SONGS.title, ROOTS = song.roots, SCALE = song.scale, MEL = BASE_MEL, BPM = 84, SPB = 60 / BPM, STEP16 = SPB / 4, bossMode = false, bossMel = genMel(99);
  function setTempo() { BPM = song.bpm * (bossMode ? 1.12 : 1); SPB = 60 / BPM; STEP16 = SPB / 4; }
  function setSong(id) {
    song = SONGS[id] || SONGS.arena;
    if (!song.mel) song.mel = genMel(song.seed || 1);
    ROOTS = song.roots; SCALE = song.scale; MEL = song.mel; bossMode = false;
    bossMel = genMel((song.seed || 5) * 7 + 3);
    setTempo(); beat = 0;
  }
  function setBoss(on) {
    if (on === bossMode) return;
    bossMode = on; setTempo();
    MEL = on ? bossMel : song.mel;
    // boss fights drop the progression a semitone-darker: swap to minor
    SCALE = on ? MINOR : song.scale;
  }
  const PATCH = {
    prism: { pad: 'sawtooth', padV: 0.035, padF: 900, stab: 0, lead: 'triangle', leadV: 0.05, leadF: 0, leadDec: 0.85, every: 2, chordArp: false, bass: 'sine', bassV: 0.12, bassF: 0, bassPat: 'hold', kick: 0.35, hat: 1, snare: 1, delay: 0.35, fb: 0.35 },
    silhouette: { pad: 'sine', padV: 0.05, padF: 700, stab: 0, lead: 'sine', leadV: 0.07, leadF: 0, leadDec: 2.0, every: 4, chordArp: false, bass: 'sine', bassV: 0.1, bassF: 0, bassPat: 'hold', kick: 0.18, hat: 0, snare: 0, delay: 0.5, fb: 0.5 },
    pixel: { pad: 'square', padV: 0.016, padF: 3200, stab: 1, lead: 'square', leadV: 0.035, leadF: 0, leadDec: 0.3, every: 1, chordArp: true, bass: 'triangle', bassV: 0.17, bassF: 0, bassPat: 'octave', kick: 0.3, hat: 2, snare: 1, delay: 0.19, fb: 0.2 },
    paper: { pad: 'sine', padV: 0.04, padF: 1200, stab: 0, lead: 'triangle', leadV: 0.06, leadF: 0, leadDec: 0.35, every: 2, chordArp: false, bass: 'triangle', bassV: 0.12, bassF: 0, bassPat: 'hold', kick: 0.2, hat: 0, snare: 1, delay: 0.33, fb: 0.3 },
    toon: { pad: 'square', padV: 0.014, padF: 1600, stab: 1, lead: 'triangle', leadV: 0.06, leadF: 0, leadDec: 0.45, every: 1, chordArp: false, bass: 'square', bassV: 0.08, bassF: 0, bassPat: 'oompah', kick: 0.25, hat: 2, snare: 1, delay: 0.12, fb: 0.15 },
    blueprint: { pad: 'triangle', padV: 0.03, padF: 2000, stab: 0, lead: 'sine', leadV: 0.06, leadF: 0, leadDec: 0.5, every: 1, chordArp: true, bass: 'sine', bassV: 0.12, bassF: 0, bassPat: 'hold', kick: 0.25, hat: 1, snare: 0, delay: 0.25, fb: 0.4 },
    clay: { pad: 'sawtooth', padV: 0.025, padF: 700, stab: 0, lead: 'triangle', leadV: 0.06, leadF: 1400, leadDec: 0.6, every: 2, chordArp: false, bass: 'triangle', bassV: 0.14, bassF: 0, bassPat: 'octave', kick: 0.3, hat: 0, snare: 1, delay: 0.3, fb: 0.25 },
    ascii: { pad: 'square', padV: 0.012, padF: 1500, stab: 2, lead: 'square', leadV: 0.03, leadF: 2400, leadDec: 0.3, every: 1, chordArp: true, bass: 'sawtooth', bassV: 0.07, bassF: 600, bassPat: 'eighth', kick: 0.45, hat: 2, snare: 1, delay: 0.19, fb: 0.35 },
    vector: { pad: 'sawtooth', padV: 0.028, padF: 1900, stab: 2, lead: 'sawtooth', leadV: 0.03, leadF: 2800, leadDec: 0.5, every: 2, chordArp: false, bass: 'sawtooth', bassV: 0.07, bassF: 520, bassPat: 'eighth', kick: 0.45, hat: 1, snare: 1, delay: 0.28, fb: 0.42 },
    // Style Gallery rooms
    popart: { pad: 'square', padV: 0.018, padF: 2400, stab: 1, lead: 'square', leadV: 0.04, leadF: 0, leadDec: 0.25, every: 1, chordArp: true, bass: 'square', bassV: 0.09, bassF: 0, bassPat: 'octave', kick: 0.4, hat: 2, snare: 1, delay: 0.15, fb: 0.2 },
    vapor: { pad: 'sawtooth', padV: 0.04, padF: 800, stab: 0, lead: 'sine', leadV: 0.06, leadF: 0, leadDec: 1.4, every: 2, chordArp: false, bass: 'sine', bassV: 0.13, bassF: 0, bassPat: 'hold', kick: 0.3, hat: 1, snare: 1, delay: 0.55, fb: 0.55 },
    bauhaus: { pad: 'triangle', padV: 0.03, padF: 1400, stab: 2, lead: 'triangle', leadV: 0.05, leadF: 0, leadDec: 0.3, every: 1, chordArp: true, bass: 'triangle', bassV: 0.13, bassF: 0, bassPat: 'eighth', kick: 0.35, hat: 1, snare: 0, delay: 0.2, fb: 0.2 },
    pointil: { pad: 'sine', padV: 0.045, padF: 1000, stab: 0, lead: 'sine', leadV: 0.05, leadF: 0, leadDec: 0.25, every: 1, chordArp: true, bass: 'sine', bassV: 0.1, bassF: 0, bassPat: 'hold', kick: 0.12, hat: 0, snare: 0, delay: 0.45, fb: 0.45 },
    papyrus: { pad: 'triangle', padV: 0.035, padF: 900, stab: 0, lead: 'sawtooth', leadV: 0.03, leadF: 1500, leadDec: 0.7, every: 2, chordArp: false, bass: 'triangle', bassV: 0.12, bassF: 0, bassPat: 'hold', kick: 0.3, hat: 1, snare: 1, delay: 0.4, fb: 0.35 },
    comic: { pad: 'square', padV: 0.015, padF: 1800, stab: 1, lead: 'triangle', leadV: 0.06, leadF: 0, leadDec: 0.4, every: 1, chordArp: false, bass: 'square', bassV: 0.08, bassF: 0, bassPat: 'oompah', kick: 0.4, hat: 2, snare: 1, delay: 0.18, fb: 0.2 },
  };
  let patch = PATCH.prism;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function scheduleStep(t) {
    const bar = Math.floor(beat / 16) % ROOTS.length;
    const root = ROOTS[bar];
    const step = beat % 16;
    const rel = t - ctx.currentTime;
    const P = patch, I = intensity;
    const fight = I > 0.35;
    // pad: held chord, or stabs (pixel: on quarters, vector: pumping 8ths)
    const chord = [0, 7, 12, 15];
    if ((!P.stab && step === 0) || (P.stab === 1 && step % 4 === 0) || (P.stab === 2 && step % 2 === 0)) {
      const dur = P.stab ? (P.stab === 1 ? STEP16 * 2 : STEP16 * 1.6) : SPB * 3.8;
      chord.forEach((n, i) => tone({ type: P.pad, f: mtof(root + n - 12), a: P.stab ? 0.01 : 0.8, d: dur, v: P.padV * (P.stab === 2 ? 0.6 + 0.4 * (step % 4 ? 0.4 : 1) : 1), filter: P.padF + I * 900, t: rel, detune: (i - 1.5) * 7, bus: musicBus }));
    }
    // bass
    if (P.bassPat === 'hold' && step === 0) tone({ type: P.bass, f: mtof(root - 24), a: 0.05, d: SPB * 3.8, v: P.bassV * (0.4 + I * 0.6), t: rel, bus: musicBus, filter: P.bassF || null });
    if (P.bassPat === 'octave' && step % 2 === 0) tone({ type: P.bass, f: mtof(root - 24 + (step % 4 ? 12 : 0)), d: STEP16 * 1.6, v: P.bassV * (0.5 + I * 0.5), t: rel, bus: musicBus });
    if (P.bassPat === 'oompah' && step % 4 === 0) tone({ type: P.bass, f: mtof(root - 24 + (step % 8 ? 7 : 0)), d: STEP16 * 1.5, v: P.bassV * (0.6 + I * 0.4), t: rel, bus: musicBus, filter: 900 });
    if (P.bassPat === 'eighth' && step % 2 === 0) tone({ type: P.bass, f: mtof(root - 24 + (step === 14 ? 7 : 0)), d: STEP16 * 1.7, v: P.bassV * (0.5 + I * 0.5), t: rel, bus: musicBus, filter: P.bassF + I * 600, q: 5 });
    // lead: the shared melody (density depends on lens + intensity)
    const deg = MEL[bar][step];
    const onGrid = step % P.every === 0;
    const calmGate = fight || step % 4 === 0 || P.every >= 4;
    if (deg >= 0 && onGrid && calmGate) {
      const g = tone({ type: P.lead, f: mtof(root + SCALE[deg] + 12), a: P.lead === 'sine' ? 0.02 : 0.005, d: STEP16 * 4 * P.leadDec, v: P.leadV, filter: P.leadF || null, q: 3, t: rel, bus: musicBus });
      if (g) g.connect(delay);
    } else if (P.chordArp && (fight || step % 2 === 0)) {
      tone({ type: 'square', f: mtof(root + [0, 3, 7, 12][step % 4] + 12), d: STEP16 * 0.8, v: P.leadV * 0.45, t: rel, bus: musicBus });
    }
    // drums (combat layer; silhouette keeps a soft heartbeat)
    if (fight || P === PATCH.silhouette) {
      const k = P.kick * (P === PATCH.silhouette ? 1 : I);
      if (step % 4 === 0 && (P !== PATCH.silhouette || step % 8 === 0)) {
        if (P === PATCH.pixel) tone({ type: 'square', f: 160, f2: 40, d: 0.09, v: k * 0.5, t: rel, bus: musicBus, filter: 1200 });
        else tone({ type: 'sine', f: 120, f2: 38, d: 0.2, v: k, t: rel, bus: musicBus });
      }
      if (fight && P.hat && step % 4 === 2) noise({ type: 'highpass', f: P.hat === 2 ? 9000 : 7000, d: P.hat === 2 ? 0.02 : 0.04, v: 0.06 * I, t: rel, bus: musicBus });
      if (fight && P.snare && (step === 4 || step === 12)) noise({ type: 'bandpass', f: P === PATCH.pixel ? 2600 : 1800, d: P === PATCH.pixel ? 0.07 : 0.12, v: 0.12 * I, t: rel, bus: musicBus });
    }
    beat++;
  }
  function update(dt) {
    if (!ctx || !musicOn) return;
    intensity = damp(intensity, intensityTarget, 1.2, dt);
    while (nextBeat < ctx.currentTime + 0.12) {
      if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.02;
      scheduleStep(nextBeat);
      nextBeat += STEP16;
    }
  }
  function setLens(id) {
    lensId = id;
    patch = PATCH[id] || PATCH.prism;
    if (ctx) {
      delay.delayTime.setTargetAtTime(patch.delay, ctx.currentTime, 0.05);
      delayFb.gain.setTargetAtTime(patch.fb, ctx.currentTime, 0.05);
    }
  }

  return {
    init, applyVolumes, sfx, update, setLens, setSong, setBoss,
    get ctx() { return ctx; },
    get lens() { return lensId; },
    play(name, ...args) { if (ctx && sfx[name]) sfx[name](...args); },
    music(on) { musicOn = on; if (ctx) nextBeat = ctx.currentTime + 0.1; },
    setIntensity(v) { intensityTarget = clamp(v, 0, 1); },
  };
})();
