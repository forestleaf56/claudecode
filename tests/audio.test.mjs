import test from 'node:test'; import assert from 'node:assert/strict';
import { MOODS, TUNES } from '../src/audio/tunes.js'; import { createArranger, RANGE } from '../src/audio/arranger.js'; import { chord, mod, parseChords, parseMelody, scaleFor, voice } from '../src/audio/theory.js';
import { dspCore } from '../src/audio/dsp.js'; import { createAudio, festivalMood, resolveMood } from '../src/audio/index.js'; import { SOUND_NAMES } from '../src/audio/sfx.js';
const run = (g) => { let r; while (!(r = g.next()).done); return r.value; };

test('songbook: at least nine moods, every bar is full, melodies sit in key and land on chord tones', () => {
  assert.ok(Object.keys(MOODS).length >= 13); for (const l of Object.values(MOODS)) for (const t of l) assert.ok(TUNES[t], t);
  for (const [k, T] of Object.entries(TUNES)) { const L = T.meter * 2; for (const s of 'ABC') { if (!T[s]) continue; const mel = parseMelody(T[s].mel), ch = parseChords(T[s].chords, L); assert.equal(mel.length, ch.length, `${k}.${s} bars`); assert.equal(ch.length % 4, 0);
    mel.forEach((bar, i) => { assert.equal(bar.reduce((a, n) => a + n.d, 0), L, `${k}.${s} bar ${i + 1} length`); for (const n of bar) { if (n.m == null) continue; const c = ch[i].filter((x) => x.t <= n.t).pop().c, pc = mod(n.m, 12); assert.ok(scaleFor(c).includes(pc), `${k}.${s}:${i + 1} ${c.sym} note ${pc} out of scale`); if (n.d >= 3 || (n.d >= 2 && n.t % 4 === 0)) assert.ok(c.tones.includes(pc) || c.color.includes(pc), `${k}.${s}:${i + 1} ${c.sym} rests on avoid note ${pc}`); } }); } }
});
test('voice leading: small motion, complete chords', () => { let prev = null, moved = 0, n = 0; for (const s of ['C', 'Em7', 'G7', 'Am7', 'Fmaj7', 'C/E', 'Dm7', 'G7', 'C6']) { const v = voice(chord(s), prev); assert.equal(v.length, 4); if (prev) { moved += v.reduce((a, m, i) => a + Math.abs(m - prev[i]), 0) / 4; n++; } prev = v; } assert.ok(moved / n < 2.2, `average motion ${moved / n}`); });
test('performances: playable ranges, in-chord bass, no semitone rub under held lead notes, long and varied', () => {
  for (const [k, T] of Object.entries(TUNES)) { let clash = 0, lead = 0; const heard = new Set();
    for (let seed = 1; seed <= 6; seed++) { const a = createArranger(T, { seed, season: seed % 4 }); let b, secs = 0, sig = '';
      while ((b = a.bar({ busy: 1 }))) { secs += b.beats * b.spb; const lo = b.chords[0].c;
        for (const e of b.events) { assert.ok(isFinite(e.t + e.d + e.v + e.m + e.late) && e.t >= 0 && e.t < b.beats + 0.01 && e.v > 0 && e.v <= 1, `${k} ${JSON.stringify(e)}`); const R = RANGE[e.inst]; if (R) assert.ok(e.m >= R[0] && e.m <= R[1], `${k} ${e.part} ${e.m}`); if (e.inst === 'bass' && e.t === 0) assert.ok([lo.bass, ...lo.tones].includes(mod(e.m, 12)), `${k} bass`); }
        for (const e of b.events) if (e.part === 'lead') { sig += e.m + ','; if (e.d < 0.9) continue; lead++; if (b.events.some((f) => f.part !== 'lead' && RANGE[f.inst] && e.m > f.m && (e.m - f.m) % 12 === 1 && Math.min(e.t + e.d, f.t + Math.min(f.d, 2)) - Math.max(e.t, f.t) > 0.4)) clash++; } }
      heard.add(sig); assert.ok(secs > 95 && secs < 330, `${k} ${secs}s`); }
    assert.ok(clash / lead < 0.04, `${k} clashes ${clash}/${lead}`); assert.equal(heard.size, 6, `${k} repeats itself`); }
});
test('dsp: every sound renders finite, unclipped, DC-free and starts / ends without a click', () => {
  const src = (0, eval)(`(${dspCore.toString()})()`), n = src.names, keys = [...n.inst.flatMap((i) => (i === 'bass' ? [28, 39, 49] : [44, 64, 84]).map((m) => `i:${i}:${m}`)), ...n.perc.map((p) => `p:${p}:0`), ...n.sfx.flatMap((s) => [`s:${s}:0`, `s:${s}:1`]), 'ir'];
  for (const k of keys) { const r = run(src.render(k, 24000)), x = r.data; let p = 0, dc = 0; for (const v of x) { if (!isFinite(v)) assert.fail(k + ' not finite'); p = Math.max(p, Math.abs(v)); dc += v; } assert.ok(p <= 1.001 && p > 0.02, `${k} peak ${p}`); assert.ok(Math.abs(dc / x.length) < 0.01, `${k} dc`); if (!r.loop) { assert.ok(Math.abs(x[0]) < 0.05, `${k} starts at ${x[0]}`); assert.ok(Math.abs(x[x.length - 1]) < 0.01, `${k} ends at ${x[x.length - 1]}`); } else { const e = Math.round(r.loop[1] * 24000), s = Math.round(r.loop[0] * 24000); if (k[0] === 'i') assert.ok(Math.abs(x[e - 1] - x[s === 0 ? 0 : s - 1]) < 0.09, `${k} loop seam`); } }
});
test('dsp: instruments are in tune within a few cents', () => {
  const c = dspCore(), sr = 24000; for (const inst of c.names.inst) for (const m of inst === 'bass' ? [33, 45] : [57, 72, 81]) { const x = run(c.render(`i:${inst}:${m}`, sr)).data, f0 = 440 * 2 ** ((m - 69) / 12), N = Math.min(x.length - 2000, 18000); let best = 0, at = 99; for (let ct = -50; ct <= 50; ct += 5) { const w = 2 * Math.PI * f0 * 2 ** (ct / 1200) / sr; let a = 0, b = 0; for (let i = 0; i < N; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); a += x[i + 2000] * h * Math.cos(w * i); b += x[i + 2000] * h * Math.sin(w * i); } if (a * a + b * b > best) { best = a * a + b * b; at = ct; } } assert.ok(Math.abs(at) <= 10, `${inst} ${m} off by ${at} cents`); }
});
test('createAudio survives without WebAudio and covers the documented events', () => {
  const on = new Map(), au = createAudio({ bus: { on: (t, f) => { on.set(t, f); return () => on.delete(t); } } }); assert.equal(au.unlock(), false); au.setMusic('open'); au.setVolumes({ music: 0.5 }); au.update(0.016, { hour: 10, weather: 'rain', season: 'autumn', phase: 'open', busy: 0.5 }); assert.equal(au.play('coin'), false);
  const need = 'ui:click ui:open ui:close ui:hover ui:error toast customer:enter customer:order customer:served customer:leave customer:angry cook:start cook:ready cook:collect cook:burn minigame:open minigame:result money xp level day:start day:open day:close day:summary recipe:learned recipe:mastered heart dialogue dialogue:end quest:new quest:done achievement item:place item:pickup item:sell garden:plant garden:water garden:harvest zone:unlock project:done festival:start weather season staff:hired pet:adopt save state:replaced step settings'.split(' ');
  for (const e of need) { assert.ok(on.has(e), 'no handler for ' + e); on.get(e)({}); on.get(e)(undefined); } assert.equal(au.debug().mood, 'rain'); au.dispose(); assert.equal(on.size, 0); assert.ok(SOUND_NAMES.length > 60);
});
test('moods resolve from names, clock and weather', () => {
  assert.equal(resolveMood('open', { weather: 'sunny', phase: 'open' }), 'openCalm'); assert.equal(resolveMood('open', { rush: true, weather: 'rain' }), 'openBusy'); assert.equal(resolveMood('auto', { phase: 'prep', weather: 'snow' }), 'prep'); assert.equal(resolveMood(null, { phase: 'title' }), 'title'); assert.equal(resolveMood('dialogue_playful'), 'playful'); assert.equal(resolveMood('dialogue'), 'tender'); assert.equal(resolveMood('festival_lanternNight'), 'summer');
  for (const [id, s, w] of [['blossomWake', 0, 'spring'], ['muddyBoots', 0, 'spring'], ['paperBoats', 1, 'summer'], ['harvestHome', 2, 'autumn'], ['whiskerDay', 2, 'autumn'], ['mittenSwap', 3, 'winter'], ['frostFair', 3, 'winter']]) assert.equal(festivalMood(id, s), w); for (const m of ['title', 'prep', 'evening', 'build', 'winter']) assert.ok(MOODS[resolveMood(m)]);
});
