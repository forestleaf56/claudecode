// Fully synthesized sound effects + a small step sequencer for per-world music.
let ctx = null, master, sfxBus, musBus, noiseBuf;
const settings = { sfx: 0.8, music: 0.55 };

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp); comp.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  musBus = ctx.createGain(); musBus.connect(master);
  setVolumes(settings.sfx, settings.music);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

export function setVolumes(sfx, music) {
  settings.sfx = sfx; settings.music = music;
  if (!ctx) return;
  sfxBus.gain.value = sfx * 0.7;
  musBus.gain.value = music * 0.32;
}

function tone({ type = 'sine', f = 440, f2 = null, t = 0.15, v = 0.4, a = 0.005, delay = 0, bus = sfxBus, q = 0, filt = 0 }) {
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, now);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + t);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(v, now + a);
  g.gain.exponentialRampToValueAtTime(0.0001, now + t);
  let node = o;
  if (filt) {
    const bq = ctx.createBiquadFilter(); bq.type = 'lowpass'; bq.frequency.value = filt; bq.Q.value = q;
    o.connect(bq); node = bq;
  }
  node.connect(g); g.connect(bus);
  o.start(now); o.stop(now + t + 0.05);
}

function noise({ t = 0.2, v = 0.4, f = 1200, f2 = null, type = 'lowpass', delay = 0, q = 1, bus = sfxBus }) {
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const bq = ctx.createBiquadFilter(); bq.type = type; bq.frequency.setValueAtTime(f, now); bq.Q.value = q;
  if (f2) bq.frequency.exponentialRampToValueAtTime(f2, now + t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(v, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + t);
  s.connect(bq); bq.connect(g); g.connect(bus);
  s.start(now, Math.random() * 0.5); s.stop(now + t + 0.05);
}

let appleCombo = 0, appleT = 0;
export const sfx = {
  jump() { tone({ type: 'square', f: 260, f2: 520, t: 0.14, v: 0.16, filt: 2400 }); },
  djump() { tone({ type: 'square', f: 420, f2: 900, t: 0.16, v: 0.14, filt: 3000 }); noise({ t: 0.15, v: 0.12, f: 3000, type: 'bandpass' }); },
  land() { noise({ t: 0.08, v: 0.2, f: 400 }); },
  spin() { noise({ t: 0.32, v: 0.25, f: 600, f2: 2500, type: 'bandpass', q: 3 }); },
  apple() {
    const now = performance.now();
    appleCombo = now - appleT < 350 ? Math.min(appleCombo + 1, 10) : 0; appleT = now;
    const f = 880 * Math.pow(2, appleCombo / 12);
    tone({ type: 'triangle', f, t: 0.09, v: 0.22 }); tone({ type: 'sine', f: f * 1.5, t: 0.12, v: 0.12, delay: 0.04 });
  },
  crate() { noise({ t: 0.18, v: 0.45, f: 900, f2: 200 }); tone({ type: 'triangle', f: 160, f2: 60, t: 0.15, v: 0.3 }); },
  bounce() { tone({ type: 'sine', f: 200, f2: 700, t: 0.2, v: 0.35 }); },
  stomp() { tone({ type: 'square', f: 300, f2: 80, t: 0.15, v: 0.2, filt: 1500 }); noise({ t: 0.1, v: 0.25, f: 800 }); },
  enemy() { tone({ type: 'sawtooth', f: 700, f2: 150, t: 0.25, v: 0.15, filt: 2000 }); },
  hurt() { tone({ type: 'sawtooth', f: 400, f2: 70, t: 0.6, v: 0.25, filt: 1800 }); noise({ t: 0.4, v: 0.2, f: 600 }); },
  life() { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', f, t: 0.14, v: 0.12, delay: i * 0.08, filt: 3000 })); },
  power() { [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, t: 0.2, v: 0.2, delay: i * 0.06 })); },
  shield() { tone({ type: 'sine', f: 300, f2: 1200, t: 0.35, v: 0.25 }); tone({ type: 'triangle', f: 600, f2: 2400, t: 0.35, v: 0.1, delay: 0.05 }); },
  checkpoint() { [659, 784, 988].forEach((f, i) => tone({ type: 'triangle', f, t: 0.25, v: 0.22, delay: i * 0.1 })); },
  beep() { tone({ type: 'square', f: 1200, t: 0.08, v: 0.12 }); },
  boom() { noise({ t: 0.9, v: 0.9, f: 1500, f2: 60 }); tone({ type: 'sine', f: 120, f2: 30, t: 0.8, v: 0.6 }); },
  boomerang() { noise({ t: 0.25, v: 0.15, f: 1500, type: 'bandpass', q: 6, f2: 3000 }); },
  catch() { tone({ type: 'triangle', f: 600, t: 0.06, v: 0.12 }); },
  slam() { noise({ t: 0.35, v: 0.6, f: 500, f2: 80 }); tone({ type: 'sine', f: 90, f2: 40, t: 0.3, v: 0.5 }); },
  bossHit() { tone({ type: 'square', f: 200, f2: 50, t: 0.4, v: 0.3, filt: 1200 }); noise({ t: 0.3, v: 0.4, f: 2000, f2: 200 }); },
  laser() { tone({ type: 'sawtooth', f: 1400, f2: 200, t: 0.35, v: 0.12, filt: 4000 }); },
  gem() { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({ type: 'sine', f, t: 0.4, v: 0.18, delay: i * 0.07 })); },
  select() { tone({ type: 'triangle', f: 660, t: 0.07, v: 0.18 }); },
  back() { tone({ type: 'triangle', f: 440, t: 0.07, v: 0.18 }); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ type: 'square', f, t: 0.2, v: 0.12, delay: i * 0.11, filt: 3500 })); },
  splash() { noise({ t: 0.6, v: 0.4, f: 2000, f2: 300 }); },
  thud() { tone({ type: 'sine', f: 70, f2: 35, t: 0.35, v: 0.6 }); noise({ t: 0.25, v: 0.3, f: 300 }); },
};

/* ---------- Music ---------- */
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  // [bpm, scale root, progression (semitones), melody pattern (scale degrees, -1 rest), drum style, lead wave]
  jungle: { bpm: 128, root: 50, prog: [0, 5, 7, 5], scale: [0, 2, 4, 7, 9, 12, 14, 16], mel: [4, -1, 3, 4, 5, -1, 4, 2, 3, -1, 2, 1, 2, -1, 0, -1], drum: 'tribal', lead: 'square' },
  desert: { bpm: 116, root: 52, prog: [0, 1, 0, -2], scale: [0, 1, 4, 5, 7, 8, 11, 12], mel: [0, 2, 3, 4, -1, 4, 5, 4, 3, -1, 2, 1, 2, -1, -1, -1], drum: 'tribal', lead: 'triangle' },
  ice: { bpm: 104, root: 55, prog: [0, -3, -5, -1], scale: [0, 2, 3, 7, 10, 12, 14, 15], mel: [5, 4, 3, -1, 4, -1, 2, -1, 3, 2, 0, -1, 1, -1, -1, -1], drum: 'soft', lead: 'sine' },
  lava: { bpm: 140, root: 45, prog: [0, 0, 3, 5], scale: [0, 2, 3, 5, 7, 8, 10, 12], mel: [0, 0, 3, -1, 2, 0, 4, -1, 3, 3, 5, -1, 4, 2, 3, -1], drum: 'rock', lead: 'sawtooth' },
  boss: { bpm: 150, root: 45, prog: [0, 1, 0, 6], scale: [0, 1, 3, 5, 6, 8, 10, 12], mel: [0, -1, 0, 1, -1, 0, 3, -1, 0, -1, 0, 4, -1, 3, 1, -1], drum: 'rock', lead: 'square' },
  title: { bpm: 112, root: 53, prog: [0, 5, 3, 4], scale: [0, 2, 4, 5, 7, 9, 11, 12], mel: [2, -1, 4, 5, 4, -1, 2, -1, 0, 1, 2, -1, 4, -1, -1, -1], drum: 'soft', lead: 'triangle' },
};
let cur = null, step = 0, nextT = 0, timer = null;

export function playMusic(name) {
  if (!ctx || (cur && cur.name === name)) return;
  cur = { ...SONGS[name], name };
  step = 0; nextT = ctx.currentTime + 0.1;
  if (!timer) timer = setInterval(schedule, 40);
}
export function stopMusic() { cur = null; }

function schedule() {
  if (!ctx || !cur || ctx.state !== 'running') return;
  const s = cur, dur = 60 / s.bpm / 4;
  while (nextT < ctx.currentTime + 0.18) {
    const bar = Math.floor(step / 16) % s.prog.length, i = step % 16;
    const root = s.root + s.prog[bar];
    // bass
    if (i % 4 === 0 || (i % 4 === 3 && s.drum === 'rock')) tone({ type: 'triangle', f: N(root - 12), t: dur * 2.5, v: 0.55, delay: nextT - ctx.currentTime, bus: musBus });
    if (i % 8 === 6) tone({ type: 'triangle', f: N(root - 5), t: dur * 1.5, v: 0.35, delay: nextT - ctx.currentTime, bus: musBus });
    // arpeggio chords
    if (i % 2 === 0) {
      const chord = [0, 4, 7, 12][(i / 2) % 4];
      tone({ type: 'sine', f: N(root + 12 + (s.name === 'ice' || s.name === 'lava' || s.name === 'boss' ? [0, 3, 7, 12][(i / 2) % 4] : chord)), t: dur * 0.9, v: 0.12, delay: nextT - ctx.currentTime, bus: musBus });
    }
    // melody (varies every other loop)
    const loop = Math.floor(step / 64) % 2;
    const deg = s.mel[(i + loop * 4) % 16];
    if (deg >= 0) tone({ type: s.lead, f: N(root + 12 + s.scale[deg % s.scale.length]), t: dur * 1.6, v: 0.13, delay: nextT - ctx.currentTime, bus: musBus, filt: 2800 });
    // drums
    const dl = nextT - ctx.currentTime;
    if (s.drum === 'tribal') {
      if (i % 4 === 0) tone({ type: 'sine', f: 120, f2: 50, t: 0.18, v: 0.7, delay: dl, bus: musBus });
      if (i % 8 === 4 || i === 14) tone({ type: 'sine', f: 220, f2: 140, t: 0.12, v: 0.4, delay: dl, bus: musBus });
      if (i % 2 === 1) noise({ t: 0.04, v: 0.12, f: 7000, type: 'highpass', delay: dl, bus: musBus });
    } else if (s.drum === 'rock') {
      if (i % 8 === 0 || i === 10) tone({ type: 'sine', f: 130, f2: 45, t: 0.2, v: 0.8, delay: dl, bus: musBus });
      if (i % 8 === 4) noise({ t: 0.16, v: 0.45, f: 1800, type: 'bandpass', delay: dl, bus: musBus });
      if (i % 2 === 0) noise({ t: 0.03, v: 0.13, f: 8000, type: 'highpass', delay: dl, bus: musBus });
    } else {
      if (i % 8 === 0) tone({ type: 'sine', f: 100, f2: 45, t: 0.25, v: 0.5, delay: dl, bus: musBus });
      if (i % 4 === 2) noise({ t: 0.05, v: 0.08, f: 9000, type: 'highpass', delay: dl, bus: musBus });
    }
    nextT += dur; step++;
  }
}

export function suspendAudio(b) { if (!ctx) return; b ? ctx.suspend() : ctx.resume(); }
