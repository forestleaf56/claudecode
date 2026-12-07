/* Cirrus Linux — BeatForge loop packs.
   Each pack is one genre in one key and tempo: drum loops, bass lines, chord loops, melodies, arps and FX,
   all made to fit together, plus an arrangement recipe that builds a complete track from them.
   Loops are notes and steps (not audio), so everything stays editable in the rack and piano roll. */
(function () {
  'use strict';
  /* ---------- music helpers ---------- */
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (s) => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error('bad note ' + s); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], 9: [0, 4, 7, 10, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], 5: [0, 7, 12], m11: [0, 3, 7, 10, 14, 17], '7sus4': [0, 5, 7, 10] };
  function parseChord(sym) { const m = /^([A-G])([#b]?)(.*)$/.exec(sym); const root = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12; const iv = QUAL[m[3]]; if (!iv) throw new Error('bad chord ' + sym); return { root, iv }; }
  // close voicing folded into [center-6, center+8): neighbouring chords voice-lead smoothly
  function voice(sym, center = 60) { const { root, iv } = parseChord(sym); const out = new Set(); iv.forEach((i) => { let n = root + i; while (n < center - 6) n += 12; while (n >= center + 8) n -= 12; out.add(n); }); return [...out].sort((a, b) => a - b); }
  function rootNote(sym, center = 36) { const { root } = parseChord(sym); let n = root; while (n < center - 5) n += 12; while (n >= center + 7) n -= 12; return n; }
  const tile = (str, len) => { let s = str.replace(/\s/g, ''); while (s.length < len) s += s; return s.slice(0, len); };
  // rhythm string: a hit char followed by '=' holds the note longer. Returns [{s, l, c}]
  function hits(rh, len, off = 0) { const s = tile(rh, len); const out = []; for (let i = 0; i < s.length; i++) { if (s[i] === '-' || s[i] === '=') continue; let l = 1; while (s[i + l] === '=') l++; out.push({ s: off + i, l, c: s[i] }); } return out; }
  /* ---------- loop builders (each returns a loop: {name, type, len, parts:[{role, steps|notes}]}) ---------- */
  const drums = (name, len, map, type = 'drums') => ({ name, type, len, parts: Object.entries(map).map(([role, st]) => ({ role, steps: tile(st, len).split('').map((x) => (x === 'x' ? 1 : x === 'o' ? 0.6 : 0)) })) });
  function chords(name, role, prog, each, rh, o = {}) {
    const notes = []; prog.forEach((sym, ci) => { const v = voice(sym, o.center || 60); hits(rh || '='.repeat(each).replace(/^=/, 'x'), each, ci * each).forEach((h) => v.forEach((n) => notes.push({ s: h.s, n, l: h.l, v: h.c === 'o' ? 0.6 : undefined }))); });
    return { name, type: o.type || 'chords', len: prog.length * each, parts: [{ role, notes: clean(notes) }] };
  }
  function bass(name, prog, each, rh, o = {}) {
    const notes = []; prog.forEach((sym, ci) => { const r = rootNote(sym, o.center || 36); const { iv } = parseChord(sym); hits(rh, each, ci * each).forEach((h) => { const n = h.c === 'o' ? r + 12 : h.c === '5' ? r + 7 : h.c === '3' ? r + iv[1] : h.c === 'b' ? r - 12 : h.c === '7' ? r + (iv[3] || 10) : r; notes.push({ s: h.s, n, l: h.l, v: h.c === 'g' ? 0.6 : undefined }); }); });
    return { name, type: 'bass', len: prog.length * each, parts: [{ role: o.role || 'Bass', notes: clean(notes) }] };
  }
  function arp(name, role, prog, each, o = {}) {
    const rate = o.rate || 2, notes = [];
    prog.forEach((sym, ci) => { const v = voice(sym, o.center || 72); const seq = o.dir === 'down' ? [...v, v[0] + 12].reverse() : o.dir === 'updown' ? [...v, v[0] + 12, ...v.slice(1).reverse()] : [...v, v[0] + 12]; for (let k = 0; k < each / rate; k++) notes.push({ s: ci * each + k * rate, n: seq[k % seq.length], l: o.len || rate }); });
    return { name, type: 'arp', len: prog.length * each, parts: [{ role, notes }] };
  }
  // melody: tokens "E5:2 D5 C5 -:2" — note or rest ('-'), optional :duration (defaults to d)
  function mel(name, role, len, str, d = 2, type = 'lead') {
    const notes = []; let s = 0; str.trim().split(/\s+/).forEach((tok) => { const [n, l] = tok.split(':'); const L = l ? +l : d; if (n !== '-' && n !== '.') notes.push({ s, n: midi(n), l: L }); s += L; });
    if (s > len) throw new Error(`${name}: melody is ${s} steps, loop is ${len}`);
    return { name, type, len, parts: [{ role, notes }] };
  }
  const oneShot = (name, role, len = 64, at = 0, type = 'fx') => ({ name, type, len, parts: [{ role, steps: Array.from({ length: len }, (_, i) => (i === at ? 1 : 0)) }] });
  const clean = (notes) => notes.map((n) => (n.v === undefined ? { s: n.s, n: n.n, l: n.l } : n));

  /* ---------- default mix per role ---------- */
  const ROLE_MIX = {
    Kick: { vol: 0.95, rev: 0 }, Ghost: { vol: 0.4, rev: 0.15 }, Tom2: { vol: 0.55, rev: 0.2, pan: 0.2 }, Down: { vol: 0.45, rev: 0.4 }, Pad2: { vol: 0.3, rev: 0.5 }, Lead2: { vol: 0.4, rev: 0.25 }, Snare: { vol: 0.8, rev: 0.2 }, Clap: { vol: 0.7, rev: 0.25 }, Rim: { vol: 0.5, rev: 0.2, pan: -0.15 }, Hat: { vol: 0.45, rev: 0.05, pan: 0.2 }, 'Open Hat': { vol: 0.38, rev: 0.1, pan: -0.2 }, Ride: { vol: 0.35, rev: 0.15, pan: 0.25 },
    Shaker: { vol: 0.4, rev: 0.1, pan: 0.35 }, Perc: { vol: 0.5, rev: 0.2, pan: -0.3 }, Perc2: { vol: 0.45, rev: 0.2, pan: 0.3 }, Tom: { vol: 0.6, rev: 0.2 }, Crash: { vol: 0.45, rev: 0.2 }, Riser: { vol: 0.4, rev: 0.4 }, Impact: { vol: 0.7, rev: 0.4 }, Vinyl: { vol: 0.35, rev: 0 },
    Bass: { vol: 0.85, rev: 0 }, Sub: { vol: 0.85, rev: 0 }, Chords: { vol: 0.5, rev: 0.3 }, Keys: { vol: 0.5, rev: 0.3 }, Pad: { vol: 0.42, rev: 0.45 }, Strings: { vol: 0.4, rev: 0.4 }, Lead: { vol: 0.5, rev: 0.3, pan: 0.05 }, Arp: { vol: 0.38, rev: 0.35, pan: -0.25 }, Pluck: { vol: 0.45, rev: 0.3, pan: 0.2 }, Bell: { vol: 0.4, rev: 0.45, pan: 0.25 }, Brass: { vol: 0.45, rev: 0.25 }, Guitar: { vol: 0.45, rev: 0.2, pan: -0.25 }, Guitar2: { vol: 0.42, rev: 0.2, pan: 0.25 },
  };

  const PACKS = [];
  const pack = (name, meta, loops, song) => PACKS.push(Object.assign({ name, loops, song }, meta));

  /* ===================== 1. House ===================== */
  {
    const P = ['Am7', 'Dm7', 'Fmaj7', 'Em7'];
    pack('House', { bpm: 124, swing: 0.05, key: 'A minor', color: '#ff9f43', desc: 'Four-on-the-floor grooves, organ stabs and an offbeat bass',
      kit: { Kick: 'Classic Kit/Kick', Clap: 'Classic Kit/Clap', Hat: 'Classic Kit/Closed Hat', 'Open Hat': 'Classic Kit/Open Hat', Shaker: 'Lo-Fi Pack/Shaker', Crash: 'Classic Kit/Crash', Riser: 'Synth Pack/Riser', Perc: 'Classic Kit/Rim' },
      synths: { Bass: 'Soft Bass', Chords: 'Organ', Pad: 'Warm Pad', Lead: 'Pluck', Arp: 'Glass' } }, [
      drums('Four on the Floor', 16, { Kick: 'x---x---x---x---', Clap: '----x-------x---', Hat: 'x-x-x-x-x-x-x-x-', 'Open Hat': '--x---x---x---x-' }),
      drums('Groove Beat', 32, { Kick: 'x---x---x---x---', Clap: '----x-------x---', Hat: 'oxo-oxo-oxo-oxoo', 'Open Hat': '--x---x---x---x-', Shaker: 'oooooooooooooooo', Perc: '---x-----x----x--------x---x--x-' }),
      drums('Intro Kick & Hats', 16, { Kick: 'x---x---x---x---', Hat: '--x---x---x---x-' }),
      drums('Snare Build', 32, { Kick: 'x---x---x---x---x---x---x---x---', Clap: '----x-------x-------x-x-x-x-xxxx', Hat: 'x-x-x-x-x-x-x-x-xxxxxxxxxxxxxxxx' }),
      bass('Offbeat Bass', P, 16, '--x---x---x---x-'),
      bass('Rolling Bass', P, 16, 'x-ox-ox-x-ox-oxo'),
      chords('Organ Stabs', 'Chords', P, 16, '---x==---x=---x-'),
      chords('Pad Chords', 'Pad', P, 16, null, { center: 62 }),
      mel('Pluck Hook', 'Lead', 64, 'E5:3 E5:1 G5:2 A5:2 -:2 G5:2 E5:4 | D5:3 D5:1 F5:2 A5:2 -:2 F5:2 D5:4 | C5:3 C5:1 E5:2 G5:2 -:2 A5:2 C6:4 | B4:3 B4:1 D5:2 E5:2 -:2 G5:2 B5:4'.replace(/\|/g, '')),
      arp('Glass Arp', 'Arp', P, 16, { rate: 1, len: 1, center: 76 }),
      oneShot('Crash', 'Crash', 16), oneShot('Riser', 'Riser', 64, 48),
    ], [['Intro', 8, ['Intro Kick & Hats', 'Pad Chords']], ['Groove', 8, ['Four on the Floor', 'Offbeat Bass', 'Organ Stabs']], ['Build', 4, ['Snare Build', 'Pad Chords', 'Riser']], ['Drop', 16, ['Groove Beat', 'Rolling Bass', 'Organ Stabs', 'Pluck Hook'], 'Crash'], ['Break', 8, ['Pad Chords', 'Glass Arp']], ['Drop 2', 16, ['Groove Beat', 'Rolling Bass', 'Organ Stabs', 'Pluck Hook', 'Glass Arp'], 'Crash'], ['Outro', 8, ['Intro Kick & Hats', 'Pad Chords']]]);
  }

  /* ===================== 2. Techno ===================== */
  {
    const P = ['Fm', 'Fm', 'Dbmaj7', 'Eb'];
    pack('Techno', { bpm: 130, swing: 0, key: 'F minor', color: '#8a93a6', desc: 'Driving rumble kicks, metallic hats and a squelchy acid line',
      kit: { Kick: 'Techno Pack/Rumble Kick', Clap: 'Techno Pack/Techno Clap', Hat: 'Techno Pack/Metal Hat', 'Open Hat': 'Classic Kit/Open Hat', Ride: 'Techno Pack/Ride', Perc: 'Techno Pack/Perc Click', Crash: 'Classic Kit/Crash', Riser: 'FX Pack/White Noise Up', Impact: 'FX Pack/Impact' },
      synths: { Bass: 'Acid Bass', Sub: 'Sub 808', Chords: 'Brass', Pad: 'Dark Pad', Arp: 'Pluck' } }, [
      drums('Warehouse Beat', 16, { Kick: 'x---x---x---x---', Clap: '----x-------x---', Hat: '--x---x---x---x-', Ride: 'o-o-o-o-o-o-o-o-' }),
      drums('Peak Time', 32, { Kick: 'x---x---x---x---', Clap: '----x-------x---', Hat: 'oxxooxxooxxooxxo', 'Open Hat': '--x---x---x---x-', Ride: 'x-x-x-x-x-x-x-x-', Perc: '-x--x--x---x-x-----x--x--x--x-x-' }),
      drums('Kick Only', 16, { Kick: 'x---x---x---x---' }),
      drums('Hypnotic Perc', 16, { Perc: 'x--x--x--x--x-x-', Hat: '--x---x---x---x-' }, 'perc'),
      drums('Tension Roll', 32, { Kick: 'x---x---x---x---x---x---x-x-xxxx', Clap: '--------x---x---x-x-x-x-xxxxxxxx' }),
      bass('Acid Line', ['Fm', 'Fm', 'Fm', 'Fm'], 16, 'x-ox-x5-xox-x-o5'),
      bass('Acid Line Moving', P, 16, 'x-ox-x5-xox-x-o5'),
      bass('Sub Pulse', P, 16, 'x==-x==-x==-x==-', { center: 30, role: 'Sub' }),
      chords('Stab Hits', 'Chords', P, 16, 'x-----x-----x---'),
      chords('Dark Pad', 'Pad', P, 16, null, { center: 58 }),
      arp('Hypno Arp', 'Arp', P, 16, { rate: 1, len: 1, center: 70, dir: 'updown' }),
      oneShot('Impact', 'Impact', 16), oneShot('Noise Riser', 'Riser', 64, 32),
    ], [['Intro', 8, ['Kick Only', 'Hypnotic Perc']], ['Groove', 8, ['Warehouse Beat', 'Sub Pulse', 'Hypnotic Perc']], ['Acid', 16, ['Peak Time', 'Acid Line', 'Sub Pulse'], 'Impact'], ['Breakdown', 8, ['Dark Pad', 'Hypno Arp']], ['Build', 4, ['Tension Roll', 'Dark Pad', 'Noise Riser']], ['Peak', 16, ['Peak Time', 'Acid Line Moving', 'Stab Hits', 'Hypno Arp'], 'Impact'], ['Outro', 8, ['Warehouse Beat', 'Hypnotic Perc']]]);
  }

  /* ===================== 3. Trap ===================== */
  {
    const P = ['Cm', 'Ab', 'Fm', 'G'];
    pack('Trap', { bpm: 140, swing: 0, key: 'C minor', color: '#c2185b', desc: 'Booming 808s, rolling hi-hats and a dark bell melody',
      kit: { Kick: 'Trap Pack/Trap Kick', Snare: 'Trap Pack/Trap Snare', Clap: '808 Pack/808 Clap', Hat: 'Trap Pack/Trap Hat', 'Open Hat': 'Trap Pack/Trap Open Hat', Perc: 'Trap Pack/Rim Click', Crash: 'Classic Kit/Crash', Impact: 'FX Pack/Impact', Riser: 'FX Pack/Reverse Crash' },
      synths: { Sub: 'Sub 808', Bell: 'Bell', Pad: 'Dark Pad', Lead: 'Glass', Strings: 'Strings' } }, [
      drums('Trap Beat', 32, { Kick: 'x------x--x-----x-----x---x-----', Snare: '--------x---------------x-------', Clap: '--------x---------------x-------', Hat: 'x-x-x-x-x-x-xxx-x-x-x-x-x-xxxxxx', 'Open Hat': '--------------x-----------------' }),
      drums('Hat Rolls', 32, { Kick: 'x-------x-x-----x------x--x-----', Snare: '--------x---------------x-------', Hat: 'x-x-xxxxx-x-x-x-xxx-x-x-xxxxx-x-', Perc: '-----x-------x-------x-------x--' }),
      drums('Half-Time Intro', 32, { Hat: 'x---x---x---x---x---x---x-x-x-x-', Perc: '------x-------x-------x-------x-' }),
      drums('Snare Roll', 16, { Snare: 'x---x---x-x-xxxx', Hat: 'xxxxxxxxxxxxxxxx' }),
      bass('808 Bass', P, 16, 'x=====-x==-x====', { center: 34, role: 'Sub' }),
      bass('808 Bounce', P, 16, 'x==-x=-o=-x=--x=', { center: 34, role: 'Sub' }),
      mel('Dark Bells', 'Bell', 64, 'G5:2 Eb5:2 C5:2 G5:2 F5:2 Eb5:2 D5:4 Eb5:2 C5:2 Ab4:2 C5:2 Eb5:4 -:4 C5:2 Ab4:2 F4:2 Ab4:2 C5:2 Ab4:2 F4:4 D5:2 B4:2 G4:2 B4:2 D5:4 -:4', 2, 'lead'),
      chords('Dark Pad', 'Pad', P, 16, null, { center: 60 }),
      chords('Strings', 'Strings', P, 16, 'x=======x=======', { center: 67 }),
      mel('Glass Counter', 'Lead', 64, '-:8 C6:2 D6:2 Eb6:4 -:8 Eb6:2 D6:2 C6:4 -:8 Ab5:2 C6:2 F6:4 -:8 G6:2 F6:2 D6:4'),
      oneShot('Impact', 'Impact', 16), oneShot('Reverse Crash', 'Riser', 64, 48),
    ], [['Intro', 8, ['Half-Time Intro', 'Dark Bells']], ['Hook', 16, ['Trap Beat', '808 Bass', 'Dark Bells', 'Dark Pad'], 'Impact'], ['Verse', 16, ['Hat Rolls', '808 Bounce', 'Strings']], ['Pre-hook', 4, ['Half-Time Intro', 'Strings', 'Reverse Crash']], ['Hook 2', 16, ['Trap Beat', '808 Bass', 'Dark Bells', 'Glass Counter'], 'Impact'], ['Outro', 8, ['Half-Time Intro', 'Dark Pad']]]);
  }

  /* ===================== 4. Boom Bap ===================== */
  {
    const P = ['Dm9', 'Gm7', 'Cm7', 'F7'];
    pack('Boom Bap', { bpm: 90, swing: 0.3, key: 'D minor', color: '#a1887f', desc: 'Dusty swung drums, jazzy Rhodes and a walking bass',
      kit: { Kick: 'Lo-Fi Pack/Dusty Kick', Snare: 'Lo-Fi Pack/Vinyl Snare', Hat: 'Classic Kit/Closed Hat', 'Open Hat': 'Classic Kit/Open Hat', Rim: 'Lo-Fi Pack/Rimshot', Shaker: 'Lo-Fi Pack/Shaker', Vinyl: 'Lo-Fi Pack/Vinyl Crackle', Crash: 'Classic Kit/Crash' },
      synths: { Bass: 'Upright Bass', Keys: 'E-Piano', Lead: 'Flute', Brass: 'Brass', Strings: 'Strings' } }, [
      drums('Boom Bap Beat', 32, { Kick: 'x-------x-x-------x-------x--x--', Snare: '----x-------x-------x-------x---', Hat: 'x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-xo', Vinyl: 'x-------------------------------' }),
      drums('Head Nod', 32, { Kick: 'x--x----x-x--x--x--x------x-----', Snare: '----x-------x-------x-------x-o-', Hat: 'x-xox-x-x-xox-x-x-xox-x-x-xox-xx', 'Open Hat': '--------------x---------------x-', Rim: '------x---------------x---------' }),
      drums('Rimshot Intro', 32, { Rim: '----x-------x-------x-------x---', Hat: 'x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-', Vinyl: 'x-------------------------------' }),
      bass('Walking Bass', P, 16, 'x===3===5===o==='),
      bass('Bounce Bass', P, 16, 'x==-----x=-5==--'),
      chords('Rhodes Chords', 'Keys', P, 16, 'x=====---x==-o==', { center: 62 }),
      chords('Rhodes Sustain', 'Keys', P, 16, null, { center: 62 }),
      mel('Flute Line', 'Lead', 64, 'A5:4 F5:2 E5:2 D5:4 -:4 Bb5:4 A5:2 G5:2 F5:4 -:4 G5:2 A5:2 Bb5:4 Eb5:4 -:4 A5:2 G5:2 F5:2 Eb5:2 C5:4 -:4'),
      chords('Horn Stabs', 'Brass', P, 16, '----------x=-x==', { center: 64 }),
      chords('String Swell', 'Strings', P, 16, null, { center: 69 }),
    ], [['Intro', 4, ['Rimshot Intro', 'Rhodes Sustain']], ['Verse', 16, ['Boom Bap Beat', 'Walking Bass', 'Rhodes Chords']], ['Hook', 8, ['Head Nod', 'Bounce Bass', 'Rhodes Chords', 'Flute Line', 'Horn Stabs']], ['Verse 2', 16, ['Boom Bap Beat', 'Walking Bass', 'Rhodes Chords', 'String Swell']], ['Hook 2', 8, ['Head Nod', 'Bounce Bass', 'Rhodes Chords', 'Flute Line', 'Horn Stabs']], ['Outro', 4, ['Rimshot Intro', 'Rhodes Sustain']]]);
  }

  /* ===================== 5. Lo-Fi Chill ===================== */
  {
    const P = ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7'];
    pack('Lo-Fi Chill', { bpm: 78, swing: 0.25, key: 'C major', color: '#7e57c2', desc: 'Lazy beats, warm keys, vinyl crackle and a soft bell melody',
      kit: { Kick: 'Lo-Fi Pack/Dusty Kick', Snare: 'Lo-Fi Pack/Vinyl Snare', Hat: 'Lo-Fi Pack/Shaker', Rim: 'Lo-Fi Pack/Rimshot', Vinyl: 'Lo-Fi Pack/Vinyl Crackle', Perc: 'World Pack/Woodblock' },
      synths: { Bass: 'Soft Bass', Keys: 'Lo-Fi Keys', Bell: 'Bell', Pad: 'Warm Pad', Lead: 'Glass' } }, [
      drums('Lazy Beat', 32, { Kick: 'x-------x-x-------x-------x-----', Snare: '----x-------x-------x-------x---', Hat: 'x-o-x-o-x-o-x-o-x-o-x-o-x-o-x-oo', Vinyl: 'x-------------------------------' }),
      drums('Rim Groove', 32, { Kick: 'x-----x---x-------x-----x-x-----', Rim: '----x-------x-------x-------x---', Hat: 'x-o-x-o-x-o-x-o-x-o-x-o-x-o-x-o-', Perc: '-------x---------------x--x-----', Vinyl: 'x-------------------------------' }),
      drums('Crackle Only', 32, { Vinyl: 'x-------------------------------' }, 'fx'),
      bass('Soft Bass', P, 16, 'x=====--x===5===', { center: 38 }),
      chords('Warm Keys', 'Keys', P, 16, 'x=======--x=====', { center: 62 }),
      chords('Lazy Keys', 'Keys', P, 16, 'x==-x=====-o====', { center: 62 }),
      chords('Soft Pad', 'Pad', P, 16, null, { center: 64 }),
      mel('Bell Melody', 'Bell', 64, 'E5:4 C5:2 A4:2 G4:4 -:4 D5:4 B4:2 G4:2 E4:4 -:4 C5:4 A4:2 F4:2 E5:4 D5:4 B4:4 C5:2 D5:2 E5:4 G5:4'),
      arp('Dreamy Arp', 'Lead', P, 16, { rate: 2, len: 2, center: 74, dir: 'updown' }),
    ], [['Intro', 4, ['Crackle Only', 'Warm Keys']], ['Main', 16, ['Lazy Beat', 'Soft Bass', 'Warm Keys', 'Bell Melody']], ['Chill', 8, ['Rim Groove', 'Soft Bass', 'Lazy Keys', 'Dreamy Arp']], ['Main 2', 16, ['Lazy Beat', 'Soft Bass', 'Lazy Keys', 'Bell Melody', 'Soft Pad']], ['Outro', 8, ['Crackle Only', 'Soft Pad', 'Dreamy Arp']]]);
  }

  /* ===================== 6. Drum & Bass ===================== */
  {
    const P = ['Em', 'C', 'Am', 'B7'];
    pack('Drum & Bass', { bpm: 174, swing: 0, key: 'E minor', color: '#26c6da', desc: 'Fast two-step breaks, a growling Reese bass and wide pads',
      kit: { Kick: 'Live Kit/Punch Kick', Snare: 'Live Kit/Crack Snare', Ghost: 'Live Kit/Ghost Snare', Hat: 'Live Kit/Live Hat', Ride: 'Live Kit/Ride', Shaker: 'Lo-Fi Pack/Shaker', Crash: 'Live Kit/Crash', Riser: 'Synth Pack/Riser', Impact: 'FX Pack/Impact' },
      synths: { Bass: 'Reese Bass', Sub: 'Sub 808', Pad: 'Warm Pad', Lead: 'Saw Lead', Pluck: 'Pluck' } }, [
      drums('Two-Step', 16, { Kick: 'x---------x-----', Snare: '----x-------x---', Hat: 'x-x-x-x-x-x-x-x-', Shaker: 'oooooooooooooooo' }),
      drums('Rolling Break', 32, { Kick: 'x---------x-----x-x-------x-----', Snare: '----x-------x-------x-------x---', Ghost: '-o-----o-o---o---o----o--o-o--o-', Hat: 'x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-', Ride: '--x---x---x---x---x---x---x---x-' }),
      drums('Intro Hats', 16, { Hat: 'x-x-x-x-x-x-x-x-', Ride: '--x---x---x---x-' }),
      drums('Snare Fill', 16, { Snare: 'x-x-x-x-xxxxxxxx', Kick: 'x-------x-------' }),
      bass('Reese Bass', P, 16, 'x=====--x===-x==', { center: 34 }),
      bass('Sub Bass', P, 16, 'x===============', { center: 30, role: 'Sub' }),
      chords('Atmos Pad', 'Pad', P, 16, null, { center: 64 }),
      mel('Lead Hook', 'Lead', 64, 'B5:6 G5:2 E5:4 F#5:4 G5:6 E5:2 C5:8 C5:6 E5:2 A5:4 G5:4 F#5:6 D#5:2 B4:8'),
      arp('Pluck Arp', 'Pluck', P, 16, { rate: 2, len: 1, center: 74 }),
      oneShot('Crash', 'Crash', 16), oneShot('Riser', 'Riser', 64, 48),
    ], [['Intro', 8, ['Intro Hats', 'Atmos Pad']], ['Build', 4, ['Snare Fill', 'Atmos Pad', 'Riser']], ['Drop', 16, ['Rolling Break', 'Reese Bass', 'Sub Bass', 'Pluck Arp'], 'Crash'], ['Break', 8, ['Atmos Pad', 'Lead Hook']], ['Drop 2', 16, ['Rolling Break', 'Reese Bass', 'Sub Bass', 'Lead Hook'], 'Crash'], ['Outro', 8, ['Two-Step', 'Atmos Pad']]]);
  }

  /* ===================== 7. Synthwave ===================== */
  {
    const P = ['Am', 'F', 'C', 'G'];
    pack('Synthwave', { bpm: 108, swing: 0, key: 'A minor', color: '#ff5ca8', desc: '80s gated snares, pulsing octave bass, huge pads and a saw lead',
      kit: { Kick: 'Classic Kit/Kick', Snare: 'Live Kit/Crack Snare', Clap: 'Classic Kit/Clap', Hat: 'Classic Kit/Closed Hat', Tom: 'Classic Kit/Low Tom', Tom2: 'Classic Kit/High Tom', Crash: 'Classic Kit/Crash', Riser: 'Synth Pack/Riser' },
      synths: { Bass: 'Pulse Bass', Pad: 'Supersaw Pad', Lead: 'Saw Lead', Arp: 'Square Lead', Strings: 'Strings' } }, [
      drums('Retro Beat', 16, { Kick: 'x-------x-------', Snare: '----x-------x---', Clap: '----x-------x---', Hat: 'x-x-x-x-x-x-x-x-' }),
      drums('Drive Beat', 32, { Kick: 'x---x---x---x---x---x---x---x---', Snare: '----x-------x-------x-------x---', Hat: 'xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo', Tom: '---------------------------x-x--', Tom2: '-------------------------x-x----' }),
      drums('Tom Fill', 16, { Tom2: 'x-x-x-x---------', Tom: '--------x-x-x-x-', Kick: 'x-------x-------' }),
      bass('Octave Bass', P, 16, 'xoxoxoxoxoxoxoxo', { center: 36 }),
      bass('Pulse Eighths', P, 16, 'x-x-x-x-x-x-x-x-', { center: 36 }),
      chords('Big Pad', 'Pad', P, 16, null, { center: 62 }),
      mel('Night Drive Lead', 'Lead', 64, 'E5:4 A5:4 G5:2 E5:2 C5:4 F5:4 A5:4 G5:2 F5:2 E5:4 G5:4 C6:4 B5:2 G5:2 E5:4 D5:4 G5:4 B5:2 A5:2 G5:4'),
      arp('Neon Arp', 'Arp', P, 16, { rate: 1, len: 1, center: 72 }),
      chords('Strings Swell', 'Strings', P, 16, null, { center: 69 }),
      oneShot('Crash', 'Crash', 16), oneShot('Riser', 'Riser', 64, 48),
    ], [['Intro', 8, ['Big Pad', 'Neon Arp']], ['Verse', 16, ['Retro Beat', 'Pulse Eighths', 'Big Pad']], ['Fill', 4, ['Tom Fill', 'Big Pad', 'Riser']], ['Chorus', 16, ['Drive Beat', 'Octave Bass', 'Big Pad', 'Night Drive Lead'], 'Crash'], ['Bridge', 8, ['Neon Arp', 'Strings Swell']], ['Chorus 2', 16, ['Drive Beat', 'Octave Bass', 'Big Pad', 'Night Drive Lead', 'Neon Arp'], 'Crash'], ['Outro', 8, ['Big Pad', 'Neon Arp']]]);
  }

  /* ===================== 8. Pop ===================== */
  {
    const P = ['C', 'G', 'Am', 'F'];
    pack('Pop', { bpm: 112, swing: 0, key: 'C major', color: '#2bb3ff', desc: 'Bright chords, a bouncy beat and a singable hook',
      kit: { Kick: 'Classic Kit/Kick', Snare: 'Classic Kit/Snare', Clap: 'Classic Kit/Clap', Hat: 'Classic Kit/Closed Hat', 'Open Hat': 'Classic Kit/Open Hat', Shaker: 'Lo-Fi Pack/Shaker', Crash: 'Classic Kit/Crash', Riser: 'Synth Pack/Riser' },
      synths: { Bass: 'Soft Bass', Keys: 'Piano', Pad: 'Warm Pad', Lead: 'Square Lead', Pluck: 'Pluck' } }, [
      drums('Pop Beat', 16, { Kick: 'x-----x-x-------', Snare: '----x-------x---', Clap: '----x-------x---', Hat: 'x-x-x-x-x-x-x-x-' }),
      drums('Chorus Beat', 32, { Kick: 'x---x---x---x---x---x---x---x-x-', Clap: '----x-------x-------x-------x---', Hat: 'xxx-xxx-xxx-xxx-xxx-xxx-xxx-xxx-', 'Open Hat': '------x-------x-------x-------x-', Shaker: 'oooooooooooooooooooooooooooooooo' }),
      drums('Verse Snaps', 16, { Kick: 'x-------x-------', Clap: '----x-------x---', Shaker: 'o-o-o-o-o-o-o-o-' }),
      bass('Pop Bass', P, 16, 'x==-x==-x=-x==-o'),
      bass('Simple Roots', P, 16, 'x=======x=======', { center: 36 }),
      chords('Piano Chords', 'Keys', P, 16, 'x==x==x=x==x==x=', { center: 64 }),
      chords('Piano Whole', 'Keys', P, 16, null, { center: 64 }),
      chords('Pad Bed', 'Pad', P, 16, null, { center: 60 }),
      mel('Chorus Hook', 'Lead', 64, 'E5:2 E5:2 G5:2 E5:2 D5:4 C5:4 D5:2 D5:2 G5:2 D5:2 B4:8 C5:2 C5:2 E5:2 A5:2 G5:4 E5:4 F5:2 E5:2 D5:2 C5:2 C5:8'),
      mel('Verse Melody', 'Pluck', 64, 'G4:2 C5:2 C5:2 D5:2 E5:4 -:4 G4:2 B4:2 B4:2 C5:2 D5:4 -:4 A4:2 C5:2 C5:2 D5:2 E5:4 -:4 F4:2 A4:2 C5:2 D5:2 C5:4 -:4'),
      oneShot('Crash', 'Crash', 16), oneShot('Riser', 'Riser', 64, 48),
    ], [['Intro', 4, ['Piano Whole']], ['Verse', 16, ['Verse Snaps', 'Simple Roots', 'Piano Chords', 'Verse Melody']], ['Pre-chorus', 4, ['Pop Beat', 'Pad Bed', 'Riser']], ['Chorus', 16, ['Chorus Beat', 'Pop Bass', 'Piano Chords', 'Chorus Hook'], 'Crash'], ['Verse 2', 8, ['Pop Beat', 'Simple Roots', 'Piano Chords', 'Verse Melody']], ['Chorus 2', 16, ['Chorus Beat', 'Pop Bass', 'Piano Chords', 'Pad Bed', 'Chorus Hook'], 'Crash'], ['Outro', 4, ['Piano Whole']]]);
  }

  /* ===================== 9. Reggaeton ===================== */
  {
    const P = ['Am', 'F', 'C', 'G'];
    pack('Reggaeton', { bpm: 95, swing: 0, key: 'A minor', color: '#ff7043', desc: 'The dembow groove, plucked guitars and a deep bass',
      kit: { Kick: 'Classic Kit/Kick', Snare: '808 Pack/808 Snare', Clap: 'Classic Kit/Clap', Hat: 'Trap Pack/Trap Hat', Perc: 'Latin Pack/Timbale', Perc2: 'Latin Pack/Guiro', Rim: 'Classic Kit/Rim', Crash: 'Classic Kit/Crash' },
      synths: { Bass: 'Sub 808', Guitar: 'Nylon Guitar', Pluck: 'Pluck', Pad: 'Warm Pad', Lead: 'Flute' } }, [
      drums('Dembow', 16, { Kick: 'x---x---x---x---', Snare: '---x--x----x--x-', Hat: 'x-x-x-x-x-x-x-x-' }),
      drums('Dembow Full', 32, { Kick: 'x---x---x---x---', Snare: '---x--x----x--x-', Clap: '---x--x----x--x-', Hat: 'x-xxx-x-x-xxx-x-', Perc: '------------------------x-x-x-x-', Perc2: 'x---x---x---x---' }),
      drums('Perc Intro', 16, { Perc2: 'x---x---x---x---', Rim: '---x--x----x--x-' }),
      bass('Dembow Bass', P, 16, 'x==-x==-x==-x==-', { center: 36 }),
      bass('Syncopated Bass', P, 16, 'x==-----x=-x==--', { center: 36 }),
      chords('Guitar Plucks', 'Guitar', P, 16, 'x--x--x-x--x--x-', { center: 62 }),
      chords('Warm Pad', 'Pad', P, 16, null, { center: 60 }),
      mel('Flute Hook', 'Lead', 64, 'E5:3 E5:1 E5:2 D5:2 C5:4 A4:4 C5:3 C5:1 C5:2 D5:2 E5:4 -:4 G5:3 G5:1 G5:2 F5:2 E5:4 C5:4 D5:3 D5:1 D5:2 E5:2 B4:8'),
      arp('Pluck Arp', 'Pluck', P, 16, { rate: 2, len: 1, center: 72, dir: 'updown' }),
    ], [['Intro', 4, ['Perc Intro', 'Guitar Plucks']], ['Verse', 16, ['Dembow', 'Dembow Bass', 'Guitar Plucks']], ['Chorus', 16, ['Dembow Full', 'Syncopated Bass', 'Guitar Plucks', 'Flute Hook', 'Warm Pad']], ['Break', 4, ['Perc Intro', 'Pluck Arp']], ['Chorus 2', 16, ['Dembow Full', 'Syncopated Bass', 'Guitar Plucks', 'Flute Hook', 'Pluck Arp']], ['Outro', 4, ['Guitar Plucks', 'Warm Pad']]]);
  }

  /* ===================== 10. Afrobeats ===================== */
  {
    const P = ['Gmaj7', 'Em7', 'Cmaj7', 'D'];
    pack('Afrobeats', { bpm: 104, swing: 0.1, key: 'G major', color: '#3fdc77', desc: 'Bouncy percussion, log drums, marimba and warm chords',
      kit: { Kick: 'Classic Kit/Kick', Clap: 'Classic Kit/Clap', Rim: 'Classic Kit/Rim', Shaker: 'Latin Pack/Shekere', Perc: 'World Pack/Conga High', Perc2: 'World Pack/Conga Low', Hat: 'Classic Kit/Closed Hat', Crash: 'Classic Kit/Crash' },
      synths: { Bass: 'Log Drum', Keys: 'E-Piano', Lead: 'Marimba', Pad: 'Warm Pad', Guitar: 'Nylon Guitar' } }, [
      drums('Afro Groove', 16, { Kick: 'x-----x---x-----', Clap: '----x-------x---', Rim: '---x--x----x--x-', Shaker: 'xoxoxoxoxoxoxoxo' }),
      drums('Percussion Party', 32, { Kick: 'x-----x---x-----x-----x---x--x--', Clap: '----x-------x-------x-------x---', Rim: '---x--x----x--x----x--x----x--x-', Shaker: 'xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo', Perc: '--x---x-x---x-----x---x-x---x-x-', Perc2: 'x-----x---x-----x-----x---x-----' }),
      drums('Shaker Intro', 16, { Shaker: 'xoxoxoxoxoxoxoxo', Rim: '---x--x----x--x-' }),
      bass('Log Drum Bass', P, 16, 'x-----x--o--x-5-', { center: 43 }),
      bass('Log Drum Bounce', P, 16, 'x--o--x-x--5--o-', { center: 43 }),
      chords('Afro Keys', 'Keys', P, 16, '--x--x----x--x--', { center: 64 }),
      chords('Guitar Skank', 'Guitar', P, 16, '-x-x-x-x-x-x-x-x', { center: 66 }),
      mel('Marimba Riff', 'Lead', 64, 'B5:2 D6:2 B5:2 A5:2 G5:2 E5:2 D5:4 E5:2 G5:2 E5:2 D5:2 B4:2 D5:2 E5:4 G5:2 E5:2 C6:2 B5:2 G5:2 E5:2 C5:4 A5:2 F#5:2 D5:2 F#5:2 A5:4 D6:4'),
      chords('Soft Pad', 'Pad', P, 16, null, { center: 62 }),
    ], [['Intro', 4, ['Shaker Intro', 'Soft Pad']], ['Verse', 16, ['Afro Groove', 'Log Drum Bass', 'Afro Keys']], ['Chorus', 16, ['Percussion Party', 'Log Drum Bounce', 'Afro Keys', 'Marimba Riff']], ['Bridge', 8, ['Shaker Intro', 'Guitar Skank', 'Soft Pad']], ['Chorus 2', 16, ['Percussion Party', 'Log Drum Bounce', 'Guitar Skank', 'Marimba Riff']], ['Outro', 4, ['Shaker Intro', 'Marimba Riff']]]);
  }

  /* ===================== 11. Chiptune ===================== */
  {
    const P = ['C', 'Am', 'F', 'G'];
    pack('Chiptune', { bpm: 150, swing: 0, key: 'C major', color: '#f7c948', desc: '8-bit game music: square-wave leads, triangle bass and noise drums',
      kit: { Kick: 'Chip Pack/Chip Kick', Snare: 'Chip Pack/Chip Snare', Hat: 'Chip Pack/Chip Hat', Crash: 'Chip Pack/Chip Crash', Perc: 'Synth Pack/Chip Blip' },
      synths: { Bass: 'Chip Triangle', Lead: 'Chip Pulse', Arp: 'Square Lead', Lead2: 'Chip Pulse' } }, [
      drums('Chip Beat', 16, { Kick: 'x-------x-x-----', Snare: '----x-------x---', Hat: 'x-x-x-x-x-x-x-x-' }),
      drums('Level Beat', 32, { Kick: 'x---x---x---x---x---x---x-x-x-x-', Snare: '----x-------x-------x-------x-xx', Hat: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' }),
      drums('Coin Fill', 16, { Snare: 'x-x-x-x-xxxxxxxx', Perc: '--------x---x---' }),
      bass('Triangle Bass', P, 16, 'x-o-x-o-x-o-x-o-'),
      bass('Bouncy Bass', P, 16, 'x-x-o-x-5-x-o-5-'),
      arp('Fast Arp', 'Arp', P, 16, { rate: 1, len: 1, center: 72 }),
      mel('Hero Theme', 'Lead', 64, 'C5:2 E5:2 G5:2 C6:4 B5:2 A5:2 G5:2 A5:2 E5:2 C5:2 E5:4 -:4 F5:2 A5:2 C6:2 F6:4 E6:2 D6:2 C6:2 B5:2 G5:2 D5:2 G5:4 -:4'),
      mel('Bonus Stage', 'Lead', 32, 'G5:1 G5:1 -:1 G5:1 -:1 E5:1 G5:2 C6:2 -:2 G5:2 -:2 E5:2 A5:2 B5:2 A#5:1 A5:2 G5:3 E5:2'),
      oneShot('Chip Crash', 'Crash', 16),
    ], [['Title', 4, ['Fast Arp', 'Triangle Bass']], ['Level 1', 16, ['Chip Beat', 'Triangle Bass', 'Hero Theme']], ['Bonus', 8, ['Level Beat', 'Bouncy Bass', 'Bonus Stage']], ['Level 2', 16, ['Level Beat', 'Bouncy Bass', 'Hero Theme', 'Fast Arp'], 'Chip Crash'], ['Ending', 4, ['Coin Fill', 'Fast Arp']]]);
  }

  /* ===================== 12. Ambient ===================== */
  {
    const P = ['Dmaj7', 'Bm7', 'Gmaj7', 'Asus4'];
    pack('Ambient', { bpm: 72, swing: 0, key: 'D major', color: '#4dd0e1', desc: 'Slow evolving pads, glassy arps and gentle pulses',
      kit: { Kick: 'Lo-Fi Pack/Dusty Kick', Rim: 'Lo-Fi Pack/Rimshot', Shaker: 'Lo-Fi Pack/Shaker', Vinyl: 'Lo-Fi Pack/Vinyl Crackle', Riser: 'FX Pack/Reverse Crash', Bell: 'Lo-Fi Pack/Bell' },
      synths: { Pad: 'Warm Pad', Pad2: 'Supersaw Pad', Arp: 'Glass', Bass: 'Soft Bass', Lead: 'Flute', Strings: 'Strings' } }, [
      drums('Heartbeat', 32, { Kick: 'x-----x-------------------------', Shaker: '--o---o---o---o---o---o---o---o-' }),
      drums('Soft Pulse', 32, { Kick: 'x-------x---------------x-------', Rim: '--------------x---------------x-', Shaker: 'o-o-o-o-o-o-o-o-o-o-o-o-o-o-o-o-', Vinyl: 'x-------------------------------' }),
      chords('Long Pad', 'Pad', P, 16, null, { center: 62 }),
      chords('Shimmer Pad', 'Pad2', P, 16, null, { center: 74 }),
      chords('String Bed', 'Strings', P, 16, null, { center: 57 }),
      arp('Glass Arp', 'Arp', P, 16, { rate: 2, len: 4, center: 78, dir: 'updown' }),
      bass('Drone Bass', P, 16, 'x===============', { center: 38 }),
      mel('Distant Flute', 'Lead', 64, 'F#5:8 E5:4 D5:4 D5:8 C#5:4 B4:4 B4:8 A4:4 B4:4 C#5:8 E5:8'),
      oneShot('Reverse Swell', 'Riser', 64, 48),
    ], [['Dawn', 8, ['Long Pad', 'Drone Bass']], ['Drift', 16, ['Long Pad', 'Glass Arp', 'Heartbeat', 'Drone Bass']], ['Bloom', 16, ['Shimmer Pad', 'String Bed', 'Glass Arp', 'Soft Pulse', 'Distant Flute', 'Drone Bass']], ['Fade', 8, ['Long Pad', 'Glass Arp', 'Reverse Swell']]]);
  }

  /* ===================== 13. Funk & Disco ===================== */
  {
    const P = ['Em9', 'A9', 'Em9', 'A9'];
    pack('Funk & Disco', { bpm: 116, swing: 0.1, key: 'E minor (Dorian)', color: '#ffb300', desc: 'Octave bass, clavinet chops, string runs and horn hits',
      kit: { Kick: 'Live Kit/Punch Kick', Snare: 'Live Kit/Crack Snare', Ghost: 'Live Kit/Ghost Snare', Hat: 'Live Kit/Live Hat', 'Open Hat': 'Classic Kit/Open Hat', Perc: 'Classic Kit/Cowbell', Shaker: 'Lo-Fi Pack/Shaker', Crash: 'Live Kit/Crash' },
      synths: { Bass: 'Funk Bass', Keys: 'Clav', Strings: 'Strings', Brass: 'Brass', Lead: 'Saw Lead' } }, [
      drums('Disco Beat', 16, { Kick: 'x---x---x---x---', Snare: '----x-------x---', Hat: 'x-x-x-x-x-x-x-x-', 'Open Hat': '--x---x---x---x-' }),
      drums('Funk Groove', 32, { Kick: 'x-x-------x--x--x-x-------x-----', Snare: '----x-------x-------x-------x---', Ghost: '-o----o-oo---o---o----o-o--o-oo-', Hat: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', Perc: '--------------------------x-x---' }),
      drums('Hat & Cowbell', 16, { Hat: 'x-x-x-x-x-x-x-x-', Perc: 'x-----x-----x---' }),
      bass('Octave Disco Bass', P, 16, 'xoxoxoxoxoxoxoxo', { center: 40 }),
      bass('Slap Funk Bass', P, 16, 'x--ox-o-x-7o-x5o', { center: 40 }),
      chords('Clav Chops', 'Keys', P, 16, '-x-x-xx--x-x-xx-', { center: 64 }),
      chords('Disco Strings', 'Strings', P, 16, 'x=======--x=====', { center: 69 }),
      chords('Horn Hits', 'Brass', P, 16, 'x=----x-------x=', { center: 66 }),
      mel('String Run', 'Strings', 32, 'B4:1 D5:1 E5:1 F#5:1 G5:1 A5:1 B5:1 D6:1 E6:8 -:16', 1, 'lead'),
      mel('Funky Lead', 'Lead', 64, 'E5:2 -:1 G5:1 A5:2 B5:2 -:2 A5:2 G5:2 E5:2 D5:2 E5:2 G5:4 -:8 B5:2 -:1 D6:1 E6:2 D6:2 B5:2 A5:2 G5:2 A5:2 B5:4 E5:4 -:8'),
      oneShot('Crash', 'Crash', 16),
    ], [['Intro', 4, ['Hat & Cowbell', 'Clav Chops']], ['Groove', 16, ['Funk Groove', 'Slap Funk Bass', 'Clav Chops']], ['Disco Chorus', 16, ['Disco Beat', 'Octave Disco Bass', 'Disco Strings', 'Horn Hits', 'Funky Lead'], 'Crash'], ['Breakdown', 8, ['Hat & Cowbell', 'Slap Funk Bass', 'String Run']], ['Disco Chorus 2', 16, ['Disco Beat', 'Octave Disco Bass', 'Disco Strings', 'Clav Chops', 'Funky Lead'], 'Crash'], ['Outro', 4, ['Funk Groove', 'Clav Chops']]]);
  }

  /* ===================== 14. Rock ===================== */
  {
    const P = ['E5', 'C5', 'G5', 'D5'];
    pack('Rock', { bpm: 128, swing: 0, key: 'E minor', color: '#e53935', desc: 'Live drums, overdriven power chords and a riff',
      kit: { Kick: 'Live Kit/Punch Kick', Snare: 'Live Kit/Crack Snare', Hat: 'Live Kit/Live Hat', Ride: 'Live Kit/Ride', Tom: 'Classic Kit/Low Tom', Tom2: 'Classic Kit/High Tom', Crash: 'Live Kit/Crash' },
      synths: { Guitar: 'Drive Guitar', Guitar2: 'Drive Guitar', Bass: 'Pick Bass', Lead: 'Lead Guitar', Keys: 'Organ' } }, [
      drums('Rock Beat', 16, { Kick: 'x-----x-x-------', Snare: '----x-------x---', Hat: 'x-x-x-x-x-x-x-x-' }),
      drums('Chorus Drums', 32, { Kick: 'x-----x-x-x-----x-----x-x-x---x-', Snare: '----x-------x-------x-------x---', Ride: 'x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-' }),
      drums('Tom Fill', 16, { Tom2: 'x-x-x-x---------', Tom: '--------x-x-x-x-', Kick: 'x-------x-------' }),
      chords('Power Chords', 'Guitar', P, 16, 'x=x=x=x=x=x=x=x=', { center: 46 }),
      chords('Palm Muted 8ths', 'Guitar2', P, 16, 'x-x-x-x-x-x-x-x-', { center: 46 }),
      chords('Big Strums', 'Guitar', P, 16, 'x=======x=======', { center: 46 }),
      bass('Pick Bass', P, 16, 'x-x-x-x-x-x-x-x-', { center: 33 }),
      mel('Main Riff', 'Lead', 32, 'E5:2 G5:2 A5:2 B5:4 A5:2 G5:2 E5:2 D5:4 E5:12', 2),
      mel('Guitar Solo', 'Lead', 64, 'B5:2 D6:2 E6:4 D6:2 B5:2 A5:2 G5:2 E6:2 G6:2 E6:2 D6:2 B5:4 -:4 G5:2 B5:2 C6:4 B5:2 G5:2 E5:4 D5:2 F#5:2 A5:2 D6:2 B5:8'),
      chords('Organ Bed', 'Keys', ['Em', 'C', 'G', 'D'], 16, null, { center: 62 }),
      oneShot('Crash', 'Crash', 16),
    ], [['Intro', 4, ['Main Riff', 'Big Strums']], ['Verse', 16, ['Rock Beat', 'Pick Bass', 'Palm Muted 8ths']], ['Fill', 4, ['Tom Fill', 'Big Strums']], ['Chorus', 16, ['Chorus Drums', 'Pick Bass', 'Power Chords', 'Organ Bed'], 'Crash'], ['Solo', 16, ['Rock Beat', 'Pick Bass', 'Big Strums', 'Guitar Solo']], ['Chorus 2', 16, ['Chorus Drums', 'Pick Bass', 'Power Chords', 'Main Riff'], 'Crash'], ['Outro', 4, ['Big Strums']]]);
  }

  /* ===================== 15. Dubstep ===================== */
  {
    const P = ['Fm', 'Fm', 'Db', 'C'];
    pack('Dubstep', { bpm: 140, swing: 0, key: 'F minor', color: '#9c27b0', desc: 'Half-time drops, wobble bass, sub and big impacts',
      kit: { Kick: 'Live Kit/Punch Kick', Snare: 'Live Kit/Crack Snare', Clap: 'Classic Kit/Clap', Hat: 'Trap Pack/Trap Hat', Crash: 'Classic Kit/Crash', Riser: 'Synth Pack/Riser', Impact: 'FX Pack/Impact', Down: 'FX Pack/Downlifter' },
      synths: { Bass: 'Wobble Bass', Sub: 'Sub 808', Pad: 'Dark Pad', Lead: 'Saw Lead', Arp: 'Pluck' } }, [
      drums('Half-Time Drop', 32, { Kick: 'x-------------x-x---------x-----', Snare: '--------x---------------x-------', Clap: '--------x---------------x-------', Hat: 'x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-' }),
      drums('Build Snares', 32, { Kick: 'x---x---x---x---x-x-x-x-xxxxxxxx', Snare: 'x-------x-------x---x---x-x-xxxx' }),
      drums('Intro Hats', 16, { Hat: 'x-x-x-x-x-x-x-x-' }),
      bass('Wobble', P, 16, 'x=======x===x===', { center: 41 }),
      bass('Wobble Chop', P, 16, 'x==-x-x==--x=-x-', { center: 41 }),
      bass('Sub', P, 16, 'x===============', { center: 29, role: 'Sub' }),
      chords('Dark Pad', 'Pad', P, 16, null, { center: 60 }),
      mel('Intro Lead', 'Lead', 64, 'C6:4 Ab5:4 F5:4 G5:4 Ab5:8 G5:4 F5:4 Ab5:4 F5:4 Db5:4 F5:4 E5:8 G5:8'),
      arp('Pluck Arp', 'Arp', P, 16, { rate: 2, len: 1, center: 72 }),
      oneShot('Impact', 'Impact', 16), oneShot('Riser', 'Riser', 64, 48), oneShot('Downlifter', 'Down', 16),
    ], [['Intro', 8, ['Intro Hats', 'Dark Pad', 'Intro Lead']], ['Build', 4, ['Build Snares', 'Pluck Arp', 'Riser']], ['Drop', 16, ['Half-Time Drop', 'Wobble', 'Sub'], 'Impact'], ['Break', 8, ['Dark Pad', 'Intro Lead', 'Downlifter']], ['Drop 2', 16, ['Half-Time Drop', 'Wobble Chop', 'Sub', 'Pluck Arp'], 'Impact'], ['Outro', 4, ['Intro Hats', 'Dark Pad']]]);
  }

  // resolve each loop part to a channel spec (kind + sound) from its pack
  PACKS.forEach((pk) => pk.loops.forEach((lp) => lp.parts.forEach((pt) => {
    if (pt.steps) { pt.kind = 'sample'; pt.sound = pk.kit[pt.role]; } else { pt.kind = 'synth'; pt.sound = pk.synths[pt.role]; }
    if (!pt.sound) throw new Error(`${pk.name} / ${lp.name}: no sound for role ${pt.role}`);
  })));
  OS.bfLoopPacks = { PACKS, ROLE_MIX };
})();
