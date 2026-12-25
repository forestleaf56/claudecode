// The room around the score: weather, birds, insects, hearth, chatter, clock and the bell across town.
const LV = { rain: 0.34, roof: 0.42, wind: 0.3, fire: 0.26, crickets: 0.1, murmur: 0.4, street: 0.2 };
const BIRDS = [[0, 1, 2, 3, 5, 7], [1, 3, 5, 4, 7], [1, 5, 6], [6, 1]]; // calls heard in spring, summer, autumn, winter
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createAmbience(ctx, bank, mixer, sfx) {
  const beds = new Map(); let nextBird = 0, nextTick = 0, tick = 0, nextClink = 0, hourWas = null, nextOwl = 0, nextThunder = 0, bellQ = [];
  function bed(name, target) {
    let b = beds.get(name); const key = `s:${name}:0`;
    if (!b) { if (target < 0.004) return; b = { level: 0, idle: 0, s: null }; beds.set(name, b); bank.want([key], 20); }
    if (!b.s && target >= 0.004) { const it = bank.get(key); if (!it) return; // two reads of the same loop, offset and decorrelated, make a wide bed
      b.g = ctx.createGain(); b.g.gain.value = 0; b.g.connect(mixer.vol.ambience); if (name === 'murmur' || name === 'fire') { b.w = ctx.createGain(); b.w.gain.value = 0.25; b.g.connect(b.w).connect(mixer.send.ambience); }
      b.s = [-0.65, 0.65].map((p, i) => { const s = ctx.createBufferSource(); s.buffer = it.buffer; s.loop = true; s.loopStart = it.loop[0]; s.loopEnd = it.loop[1]; s.playbackRate.value = i ? 0.963 : 1.021; let n = s; if (ctx.createStereoPanner) { n = ctx.createStereoPanner(); n.pan.value = p; s.connect(n); } n.connect(b.g); s.start(ctx.currentTime, Math.random() * it.loop[1]); return s; }); }
    if (b.s) { if (Math.abs(b.level - target) > 0.002) { b.level = target; b.g.gain.setTargetAtTime(target, ctx.currentTime, 1.1); } if (target < 0.004) { b.idle ||= ctx.currentTime; if (ctx.currentTime - b.idle > 8) { b.s.forEach((s) => s.stop()); b.g.disconnect(); b.w?.disconnect(); beds.delete(name); } } else b.idle = 0; }
  }
  return {
    levels: () => Object.fromEntries([...beds].map(([k, b]) => [k, b.level])),
    update({ hour, weather, season, busy, phase, title, fire }) {
      const now = ctx.currentTime, wet = /storm|thunder/.test(weather) ? 1 : /rain|drizzle|shower/.test(weather) ? 0.75 : 0, snow = /snow|blizz/.test(weather) ? 1 : 0, breezy = /wind|storm|blizz/.test(weather) ? 1 : /cloud|fog|mist|overcast/.test(weather) ? 0.35 : 0;
      const day = sm(5, 7.5, hour) * (1 - sm(18.5, 20.5, hour)), night = 1 - day, cold = season === 3 || season === 2;
      bed('rain', LV.rain * wet * (title ? 0.6 : 1)); bed('roof', LV.roof * wet); bed('wind', LV.wind * Math.min(1, 0.14 + breezy * 0.8 + snow * 0.4 + (season === 3 ? 0.18 : 0) + wet * 0.15));
      bed('fire', LV.fire * (fire ?? Math.max(season === 3 ? 0.9 : 0, (cold ? 0.7 : 0.3) * sm(17, 19, hour), wet * 0.4))); bed('crickets', LV.crickets * (season === 3 ? 0 : season === 1 ? 1 : 0.45) * night * (1 - wet) * (1 - snow));
      const crowd = phase === 'open' || phase === 'closing' ? busy : 0; bed('murmur', LV.murmur * Math.pow(crowd, 0.8)); bed('street', LV.street * day * (0.5 + 0.5 * (phase === 'open' ? 1 : 0)) * (1 - snow * 0.7));
      // birds: a dawn chorus that thins out toward noon, silent in rain
      const birds = day * (1 - Math.min(1, wet * 1.2)) * (1 - breezy * 0.5) * [1, 0.7, 0.45, 0.28][season] * (hour < 9 ? 1.5 : hour > 16 ? 1.1 : 0.7);
      if (now > nextBird) { if (nextBird && birds > 0.05) { const set = BIRDS[season], x = Math.random() < 0.5 ? -4 : 22; const call = set[Math.floor(Math.random() * set.length)]; sfx.play('bird', { variant: call, gain: 0.35 + Math.random() * 0.5, x: x + Math.random() * 4 }); if (Math.random() < 0.4) sfx.play('bird', { variant: call, gain: 0.25, x: 18 - x, delay: 1.1 + Math.random() }); } nextBird = now + (2.5 + Math.random() * 9) / Math.max(0.2, birds); }
      if (now > nextOwl) { if (nextOwl && night > 0.8 && !wet && season !== 1) sfx.play('owl', { x: 20, gain: 0.8 }); nextOwl = now + 25 + Math.random() * 50; }
      if (/storm|thunder/.test(weather) && now > nextThunder) { if (nextThunder) sfx.play('thunder', { x: Math.random() * 20 - 2, gain: 0.5 + Math.random() * 0.5 }); nextThunder = now + 14 + Math.random() * 30; }
      // wall clock, only noticeable when the room is quiet
      if (now + 0.12 > nextTick) { if (nextTick < now - 1) nextTick = now + 0.1; const q = title ? 0 : Math.pow(1 - Math.min(1, crowd * 1.6), 2); if (q > 0.1) sfx.play('tick2', { variant: tick % 2, gain: q, x: 2, delay: Math.max(0.001, nextTick - now) }); tick++; nextTick += 1; }
      if (crowd > 0.05 && now > nextClink) { if (nextClink) sfx.play(Math.random() < 0.5 ? 'cutlery' : Math.random() < 0.6 ? 'cup' : 'plate', { gain: 0.16 + Math.random() * 0.2, x: 1 + Math.random() * 11 }); nextClink = now + (0.8 + Math.random() * 5) / (0.25 + crowd); }
      const h = Math.floor(hour); if (hourWas != null && h !== hourWas && !title && (h - hourWas === 1 || h === 0)) { const n = Math.min(4, ((h + 11) % 12) + 1); for (let i = 0; i < n; i++) bellQ.push(now + 0.2 + i * 2.1); } hourWas = h; // the far church only bothers with four strokes
      if (bellQ.length && now >= bellQ[0]) { bellQ.shift(); sfx.play('churchbell', { x: 24, gain: 0.8 }); }
    },
    stop() { for (const [k, b] of beds) { b.s?.forEach((s) => s.stop()); b.g?.disconnect(); b.w?.disconnect(); beds.delete(k); } },
  };
}
