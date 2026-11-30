/* ==========================================================================
   META (M6 + M8): Echo's level and skill tree, jobs, palette swatches and
   developer notes (lens-phased collectibles), map survey + fog of war,
   completion tracking, New Game+ and the speedrun timer
   ========================================================================== */
PF.meta = (() => {
  const slot = () => PF.Save.slot;
  const T = (...a) => PF.i18n.t(...a);
  const SHARD_IDS = ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term'];

  /* ---------- XP and levels ---------- */
  const MAX_LV = 13;
  const need = (lv) => 60 + lv * 40;
  function levelInfo(xp = (slot() || { xp: 0 }).xp) {
    let lv = 1, x = xp;
    while (lv < MAX_LV && x >= need(lv)) { x -= need(lv); lv++; }
    return { lv, into: x, need: lv < MAX_LV ? need(lv) : 0, max: lv >= MAX_LV };
  }
  const XP = { kill: 6, brute: 12, boss: 120, glyph: 15, clear: 60, swatch: 10, note: 25, fragment: 20 };
  function addXP(n, quiet) {
    const sl = slot();
    if (!sl || !n || !(PF.game.mode === 'story' || PF.game.mode === 'fracture')) return;
    const before = levelInfo(sl.xp).lv;
    sl.xp += n;
    const after = levelInfo(sl.xp).lv;
    PF.events.emit('xp', n);
    if (after > before && !quiet) {
      PF.hud.fanfare(T('LEVEL {0}', after), T('Skill point ready · spend it in Echo.cfg'), '#5ff0c8', 2.4);
      PF.audio.play('fanfare');
    }
  }

  /* ---------- skill tree: three branches of four, bought in order ---------- */
  const BRANCHES = [
    { id: 'kernel', name: 'Kernel', color: '#5ff0c8', desc: 'Integrity and recovery' },
    { id: 'shader', name: 'Shader', color: '#ff5f8f', desc: 'Damage and style' },
    { id: 'driver', name: 'Driver', color: '#5fa8ff', desc: 'Speed and timing' },
  ];
  const SKILLS = [
    { id: 'k1', br: 'kernel', name: 'Hardened Shell', desc: '+15 maximum integrity' },
    { id: 'k2', br: 'kernel', name: 'Firm Guard', desc: 'Guarding takes half the chip damage' },
    { id: 'k3', br: 'kernel', name: 'Self-Repair', desc: 'Out of combat, recover 2 integrity per second' },
    { id: 'k4', br: 'kernel', name: 'Second Boot', desc: 'Once per Shard, survive a lethal hit with 1 integrity' },
    { id: 's1', br: 'shader', name: 'Sharp Brush', desc: '+8% attack damage' },
    { id: 's2', br: 'shader', name: 'Critical Render', desc: 'Hits on staggered foes deal x1.9 instead of x1.5' },
    { id: 's3', br: 'shader', name: 'Heavy Stroke', desc: 'Heavy attacks, spins and plunges deal +20%' },
    { id: 's4', br: 'shader', name: 'Style Shift', desc: 'For 3 s after a lens switch, attacks deal +35%' },
    { id: 'd1', br: 'driver', name: 'Overdrive', desc: '+6% movement speed' },
    { id: 'd2', br: 'driver', name: 'Clock Sync', desc: 'Parry window +40 ms' },
    { id: 'd3', br: 'driver', name: 'Pixel Magnet', desc: 'Pixels fly to you from further away; +15% pixels' },
    { id: 'd4', br: 'driver', name: 'Twin Thrusters', desc: 'One extra air dash' },
  ];
  const JOBS = {
    debugger: { name: 'Debugger', role: 'Melee', color: '#ff5f8f', desc: '+15% combo damage. Combo finishers restore 4 integrity.' },
    compiler: { name: 'Compiler', role: 'Caster', color: '#b07cff', desc: 'Finishers and charged spins also fire a homing bolt. -10% melee damage.' },
    overclocker: { name: 'Overclocker', role: 'Speed', color: '#5fa8ff', desc: '+12% speed, longer dodges, one extra air dash. Take 10% more damage.' },
  };
  const hasSkill = (id) => !!(slot() && slot().skills[id]);
  const spent = () => (slot() ? Object.keys(slot().skills).filter((k) => slot().skills[k]).length : 0);
  const points = () => Math.max(0, levelInfo().lv - 1 - spent());
  function prereq(id) { const s = SKILLS.find((x) => x.id === id); const br = SKILLS.filter((x) => x.br === s.br); const i = br.indexOf(s); return i > 0 ? br[i - 1].id : null; }
  function canBuy(id) { const p = prereq(id); return !hasSkill(id) && points() > 0 && (!p || hasSkill(p)); }
  function buy(id) { if (!canBuy(id)) return false; slot().skills[id] = 1; PF.Save.save(); PF.game.applyStats(); return true; }
  function respec() { const sl = slot(); if (!sl) return; sl.skills = {}; PF.Save.save(); PF.game.applyStats(); }
  function setJob(j) { const sl = slot(); if (!sl || !JOBS[j]) return; sl.job = j; PF.Save.save(); PF.game.applyStats(); }

  // the modifiers the player controller reads (story mode only; the arena is neutral)
  function mods() {
    const m = { hp: 0, atk: 1, comboMul: 1, heavyMul: 1, critMul: 1.5, shiftMul: 1, spd: 1, dodge: 1, airDashes: 1, dmgTaken: 1, guardMul: 1, regen: 0, secondBoot: false, parry: 0, magnet: 1, pixelMul: 1, finisherHeal: 0, bolt: false };
    const sl = slot();
    if (!sl || !(PF.game.mode === 'story' || PF.game.mode === 'fracture')) return m;
    const s = (id) => !!sl.skills[id];
    if (s('k1')) m.hp += 15;
    if (s('k2')) m.guardMul = 0.5;
    if (s('k3')) m.regen = 2;
    if (s('k4')) m.secondBoot = true;
    if (s('s1')) m.atk *= 1.08;
    if (s('s2')) m.critMul = 1.9;
    if (s('s3')) m.heavyMul *= 1.2;
    if (s('s4')) m.shiftMul = 1.35;
    if (s('d1')) m.spd *= 1.06;
    if (s('d2')) m.parry += 0.04;
    if (s('d3')) { m.magnet = 1.8; m.pixelMul = 1.15; }
    if (s('d4')) m.airDashes++;
    if (sl.job === 'debugger') { m.comboMul *= 1.15; m.finisherHeal = 4; }
    if (sl.job === 'compiler') { m.atk *= 0.9; m.bolt = true; }
    if (sl.job === 'overclocker') { m.spd *= 1.12; m.dodge = 1.25; m.airDashes++; m.dmgTaken = 1.1; }
    if (PF.game.mode === 'fracture' && PF.fracture) PF.fracture.mods(m);
    return m;
  }

  /* ---------- palette swatches (cosmetic) and developer notes ---------- */
  // each Shard hides three swatches and one note; each only shows in one lens,
  // so most need a return visit once later lenses are recovered
  const PLACE = {
    boot: { sw: ['silhouette', 'pixel', 'vector'], note: 'ascii' },
    coast: { sw: ['pixel', 'paper', 'toon'], note: 'blueprint' },
    grid: { sw: ['vector', 'silhouette', 'clay'], note: 'ascii' },
    fold: { sw: ['paper', 'pixel', 'blueprint'], note: 'clay' },
    ink: { sw: ['toon', 'vector', 'ascii'], note: 'blueprint' },
    draft: { sw: ['blueprint', 'toon', 'paper'], note: 'clay' },
    kiln: { sw: ['clay', 'prism', 'ascii'], note: 'pixel' },
    term: { sw: ['ascii', 'silhouette', 'prism'], note: 'toon' },
  };
  const OUTFITS = {
    default: { name: 'Factory White', suit: 0xe9e7f7, scarf: 0xff5f8f, visor: 0x5ff0c8, blade: 0x7fd8ff },
    'boot-1': { name: 'Dusk Ember', suit: 0x3a2a3a, scarf: 0xf2a07b, visor: 0xffd8b0, blade: 0xf2a07b },
    'boot-2': { name: 'Cartridge Grey', suit: 0x9a9aa8, scarf: 0x5ff0c8, visor: 0xff5f8f, blade: 0x5ff0c8 },
    'boot-3': { name: 'Night Grid', suit: 0x1a1d33, scarf: 0x5fa8ff, visor: 0x5fa8ff, blade: 0xb07cff },
    'coast-1': { name: 'Seafoam', suit: 0xd8fff4, scarf: 0x3fb8a0, visor: 0xffd84d, blade: 0x5ff0c8 },
    'coast-2': { name: 'Origami Orange', suit: 0xfff0d8, scarf: 0xff9a3d, visor: 0x3d7aff, blade: 0xffb84d },
    'coast-3': { name: 'Sepia Reel', suit: 0xe8dcc0, scarf: 0x2a2018, visor: 0xffe8a0, blade: 0xd9c8a0 },
    'grid-1': { name: 'Neon Cyan', suit: 0x10182a, scarf: 0x00e5ff, visor: 0xff3df0, blade: 0x00e5ff },
    'grid-2': { name: 'Shadow Plum', suit: 0x2a1830, scarf: 0xb07cff, visor: 0xf2a07b, blade: 0xb07cff },
    'grid-3': { name: 'Terracotta', suit: 0xc06a4a, scarf: 0x6a3020, visor: 0xffd0a0, blade: 0xff8f6a },
    'fold-1': { name: 'Washi', suit: 0xf6f0e2, scarf: 0xd04040, visor: 0x303030, blade: 0xffffff },
    'fold-2': { name: 'Moss Pixel', suit: 0x6a8a4a, scarf: 0xd8e870, visor: 0xffffff, blade: 0xd8e870 },
    'fold-3': { name: 'Cyanotype', suit: 0x2a5a9a, scarf: 0xffffff, visor: 0x7fd8ff, blade: 0xffffff },
    'ink-1': { name: 'Inkblot', suit: 0x18140f, scarf: 0xf0e6c8, visor: 0xffffff, blade: 0xf0e6c8 },
    'ink-2': { name: 'Laser Lime', suit: 0x1a2a10, scarf: 0x9bff3d, visor: 0x9bff3d, blade: 0x3dff9b },
    'ink-3': { name: 'Phosphor', suit: 0x0a1a0a, scarf: 0x9bff9b, visor: 0x9bff9b, blade: 0x9bff9b },
    'draft-1': { name: 'Draughtsman', suit: 0xdde8f2, scarf: 0x2a3a50, visor: 0x7fd8ff, blade: 0xffffff },
    'draft-2': { name: 'Cartoon Red', suit: 0xffffff, scarf: 0xe02020, visor: 0x101010, blade: 0xffe040 },
    'draft-3': { name: 'Kraft Paper', suit: 0xc8a878, scarf: 0x6a4a2a, visor: 0xfff0d0, blade: 0xffd8a0 },
    'kiln-1': { name: 'Glaze Blue', suit: 0x3a6ac0, scarf: 0xffd060, visor: 0xffffff, blade: 0xffd060 },
    'kiln-2': { name: 'Prism Violet', suit: 0x2a1a4a, scarf: 0xb07cff, visor: 0xffffff, blade: 0xb07cff },
    'kiln-3': { name: 'Amber Terminal', suit: 0x1a1208, scarf: 0xffb020, visor: 0xffb020, blade: 0xffd060 },
    'term-1': { name: 'Root Access', suit: 0x050805, scarf: 0x3dff3d, visor: 0xff3d3d, blade: 0x3dff3d },
    'term-2': { name: 'Eclipse', suit: 0x101018, scarf: 0xffffff, visor: 0xffd84d, blade: 0xffffff },
    'term-3': { name: 'Full Spectrum', suit: 0xffffff, scarf: 0xff5f8f, visor: 0xb07cff, blade: 0x5ff0c8 },
  };
  const NOTES = {
    'boot-note': { title: 'Dev Note: The First Lens', text: 'We built the Silhouette lens first, by accident: the lights failed on a test build and everything turned into shapes. It looked better than the real thing.' },
    'coast-note': { title: 'Dev Note: Sixteen Colours', text: 'The pixel palette was argued over for a week. Colour 13 is still called "the compromise".' },
    'grid-note': { title: 'Dev Note: Wireframes', text: 'Gridline started as the debug view. Nobody wanted to turn it off, so it became a Shard.' },
    'fold-note': { title: 'Dev Note: Paper Physics', text: 'Echo glides because the paper was too light to fall properly. We called it a feature before anyone could call it a bug.' },
    'ink-note': { title: 'Dev Note: Boiling Lines', text: 'The ink wobble redraws twelve times a second, like old cartoons. At sixty it looked like the world was shivering.' },
    'draft-note': { title: 'Dev Note: Unbuilt', text: 'Every plan-only platform in Draftworks was a real platform in an earlier draft. We cut them and then could not bear to delete them.' },
    'kiln-note': { title: 'Dev Note: Thumbprints', text: 'The clay fingerprints are generated noise, but one of us still checks them for our own prints.' },
    'term-note': { title: 'Dev Note: Plain Text', text: 'ASCII was the last lens and the cheapest: one shader, ten glyphs. It is the one people screenshot most.' },
  };
  const swatchId = (shard, i) => `${shard}-${i + 1}`;
  const SWATCH_TOTAL = SHARD_IDS.length * 3;

  // prop: lens-phased collectible, auto-placed on solid ground beside a level's own anchors
  const placed = [];
  function findSpot(ax, ay, az, used) {
    const W = PF.world;
    const ok = (x, z) => {
      const g = W.groundAt(x, z, 0.45, ay + 1.6);
      if (!(g > ay - 0.35 && g < ay + 0.35)) return null;
      for (const b of W.boxes) {
        if (b.hazard || (b.mover && b.max.y >= g - 0.5)) { if (x > b.min.x - 1 && x < b.max.x + 1 && z > b.min.z - 1 && z < b.max.z + 1) return null; }
        if (!b.barrier && x > b.min.x - 0.5 && x < b.max.x + 0.5 && z > b.min.z - 0.5 && z < b.max.z + 0.5 && b.min.y < g + 2.2 && b.max.y > g + 0.2) return null;
      }
      // keep clear of the edges: all four neighbours must be ground too
      for (const [dx, dz] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) { const g2 = W.groundAt(x + dx, z + dz, 0.2, g + 0.6); if (!(g2 > g - 0.3)) return null; }
      if (used.some((u) => Math.hypot(u.x - x, u.z - z) < 2.2)) return null;
      return g;
    };
    for (const r of [2.6, 3.6, 4.6]) for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.4;
      const x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r;
      const g = ok(x, z); if (g !== null) return { x, y: g, z };
    }
    return null;
  }
  function placeCollectibles(levelId) {
    placed.length = 0;
    const P = PLACE[levelId];
    const sl = slot();
    if (!P || !sl || PF.game.mode !== 'story') return;
    const items = PF.props.items;
    const anchors = items.filter((i) => i.kind === 'checkpoint' || i.kind === 'glyph' || i.kind === 'fragment').map((i) => ({ x: i.x, y: i.kind === 'glyph' ? i.y - 1.2 : i.kind === 'fragment' ? i.y - 1.3 : i.y, z: i.z }));
    if (!anchors.length) return;
    const used = items.map((i) => ({ x: i.x, z: i.z }));
    const want = P.sw.map((lens, i) => ({ kind: 'swatch', id: swatchId(levelId, i), lens })).concat([{ kind: 'note', id: levelId + '-note', lens: P.note }]);
    want.forEach((w, n) => {
      // spread along the level: pick anchors at evenly spaced fractions, then search outward
      const order = anchors.slice().sort((a, b) => b.z - a.z);
      const start = Math.floor(((n + 0.5) / want.length) * order.length);
      let spot = null;
      for (let j = 0; j < order.length && !spot; j++) { const a = order[(start + j) % order.length]; spot = findSpot(a.x, a.y, a.z, used); }
      if (!spot) { const a = order[start % order.length]; spot = { x: a.x, y: a.y, z: a.z }; }
      used.push(spot);
      const have = w.kind === 'swatch' ? sl.swatches.includes(w.id) : sl.notes.includes(w.id);
      const it = PF.props.phased(w.kind, w.id, spot.x, spot.y, spot.z, w.lens, have);
      placed.push(it);
    });
  }
  PF.events.on('collect', (it) => {
    const sl = slot(); if (!sl) return;
    if (it.kind === 'swatch' && !sl.swatches.includes(it.id)) {
      sl.swatches.push(it.id);
      const O = OUTFITS[it.id];
      PF.hud.toast(T('PALETTE SWATCH'), T('{0} · wear it in Echo.cfg', T(O ? O.name : it.id)), '#' + PF.world.LENS_COL[it.lens].toString(16).padStart(6, '0'));
      addXP(XP.swatch);
    }
    if (it.kind === 'note' && !sl.notes.includes(it.id)) {
      sl.notes.push(it.id);
      PF.hud.toast(T('DEVELOPER NOTE'), T(NOTES[it.id].title), '#ffffff');
      addXP(XP.note);
    }
    PF.Save.save();
  });
  function setOutfit(id) { const sl = slot(); if (!sl || (id !== 'default' && !sl.swatches.includes(id))) return; sl.outfit = id; PF.Save.save(); applyOutfit(); }
  function applyOutfit() { const sl = slot(); const o = OUTFITS[(sl && (PF.game.mode === 'story' || PF.game.mode === 'fracture') && sl.outfit) || 'default'] || OUTFITS.default; PF.player.setOutfit(o); }

  /* ---------- map survey + fog of war ---------- */
  const CELL = 6;
  const MAPKEY = 'prismfall-maps';
  let survey = {};
  try { survey = JSON.parse(localStorage.getItem(MAPKEY) || '{}') || {}; } catch (e) { survey = {}; }
  function recordSurvey(levelId) {
    if (!SHARD_IDS.includes(levelId)) return;
    const W = PF.world, r1 = (v) => Math.round(v * 2) / 2;
    const b = W.boxes.filter((x) => !x.barrier && x.max.y > W.killY + 2 && x.w * x.d > 0.5 && !x.hazard).map((x) => [r1(x.min.x), r1(x.min.z), r1(x.max.x), r1(x.max.z), Math.round(x.max.y), x.only ? 1 : 0]);
    const items = PF.props.items.filter((i) => ['glyph', 'fragment', 'checkpoint', 'swatch', 'note', 'exit'].includes(i.kind)).map((i) => [i.kind, i.id || '', r1(i.x), r1(i.z)]);
    survey[levelId] = { b, items, sp: [PF.levels[levelId].spawn.x, PF.levels[levelId].spawn.z] };
    try { localStorage.setItem(MAPKEY, JSON.stringify(survey)); } catch (e) {}
  }
  let seenSet = null, seenLevel = null, markT = 0;
  function seen(levelId) {
    const sl = slot();
    if (seenLevel !== levelId || !seenSet) { seenLevel = levelId; seenSet = new Set((sl && sl.map[levelId]) || []); }
    return seenSet;
  }
  function markExplored(dt) {
    const sl = slot();
    if (!sl || PF.game.mode !== 'story' || !SHARD_IDS.includes(PF.game.levelId)) return;
    markT -= dt; if (markT > 0) return; markT = 0.3;
    const P = PF.player.P, S = seen(PF.game.levelId);
    const cx = Math.floor(P.pos.x / CELL), cz = Math.floor(P.pos.z / CELL);
    let added = false;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { if (dx * dx + dz * dz > 5) continue; const k = (cx + dx) + ',' + (cz + dz); if (!S.has(k)) { S.add(k); added = true; } }
    if (added) sl.map[PF.game.levelId] = [...S];
  }

  /* ---------- completion ---------- */
  const ARCADE_GAMES = ['snap', 'vector', 'ink'];
  const GALLERY_ROOMS = ['popart', 'vapor', 'bauhaus', 'pointil', 'papyrus', 'comic'];
  function medalOf(rec, par) { if (!rec) return 0; return rec <= par ? 3 : rec <= par * 1.35 ? 2 : 1; }
  function completion(sl = slot()) {
    if (!sl) return { pct: 0, parts: [] };
    const clearedN = SHARD_IDS.filter((id) => (sl.shards[id] && sl.shards[id].cleared) || sl.ng > 0).length;
    const up = sl.upgrades.hp + sl.upgrades.atk + sl.upgrades.parry;
    const arc = ARCADE_GAMES.reduce((n, g) => n + ((sl.arcade[g] && sl.arcade[g].medal) || 0), 0);
    const gal = GALLERY_ROOMS.reduce((n, r) => n + ((sl.gallery[r] && sl.gallery[r].medal) || 0), 0);
    const parts = [
      ['Shards restored', clearedN, 8],
      ['Glyphs', sl.glyphs.length, Object.keys(PF.lore).length],
      ['Heart fragments', sl.fragments.length, 8],
      ['Palette swatches', sl.swatches.length, SWATCH_TOTAL],
      ['Developer notes', sl.notes.length, 8],
      ['Skills learned', spent(), SKILLS.length],
      ['Upgrades', up, 9],
      ['Arcade medals', arc, ARCADE_GAMES.length * 3],
      ['Gallery medals', gal, GALLERY_ROOMS.length * 3],
    ];
    const got = parts.reduce((a, p) => a + Math.min(p[1], p[2]) / p[2], 0);
    return { pct: Math.floor((got / parts.length) * 100 + 1e-6), parts };
  }

  /* ---------- New Game+ ---------- */
  // keeps level, skills, job, upgrades, lenses, powers, collectibles and wardrobe;
  // the Shards reset and every enemy hits harder and lasts longer
  function canNewGamePlus() { const sl = slot(); return !!(sl && sl.finished); }
  function newGamePlus() {
    const sl = slot(); if (!canNewGamePlus()) return false;
    sl.ng = (sl.ng || 0) + 1;
    for (const id in sl.shards) sl.shards[id].cleared = false;
    sl.run = { t: 0, splits: {} };
    sl.lastShard = null;
    PF.Save.save();
    return true;
  }
  const ngScale = () => { if (PF.game.mode === 'fracture' && PF.fracture) return PF.fracture.scale(); const sl = slot(); const n = sl && PF.game.mode === 'story' ? Math.min(sl.ng || 0, 3) : 0; return { hp: 1 + n * 0.5, dmg: 1 + n * 0.35 }; };

  /* ---------- speedrun timer: one run per cycle, split per Shard ---------- */
  const fmtT = (s) => { if (s == null) return '--:--.-'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
  function split(levelId, t) {
    const sl = slot(); if (!sl || !SHARD_IDS.includes(levelId)) return;
    sl.run = sl.run || { t: 0, splits: {} };
    if (sl.run.splits[levelId] == null) { sl.run.t += t; sl.run.splits[levelId] = +sl.run.t.toFixed(2); }
    if (SHARD_IDS.every((id) => sl.run.splits[id] != null)) {
      if (!sl.bestRun || sl.run.t < sl.bestRun.t) { sl.bestRun = { t: +sl.run.t.toFixed(2), splits: Object.assign({}, sl.run.splits), ng: sl.ng || 0 }; PF.hud.toast(T('NEW BEST RUN'), fmtT(sl.run.t), '#ffd88a'); }
    }
  }
  const timerEl = document.getElementById('srTimer');
  function updateTimer() {
    const on = PF.Save.data.settings.speedrun && PF.game.state === 'play' && PF.game.mode !== 'arena';
    timerEl.classList.toggle('hidden', !on);
    if (!on) return;
    const sl = slot(), g = PF.game;
    if (g.mode === 'gallery') { timerEl.innerHTML = `<b>${fmtT(g.levelTime)}</b>`; return; }
    const total = sl ? (sl.run ? sl.run.t : 0) + (sl.run && sl.run.splits[g.levelId] == null ? g.levelTime : 0) : g.levelTime;
    const best = sl && sl.bestRun && sl.bestRun.splits[g.levelId];
    timerEl.innerHTML = `<b>${fmtT(total)}</b><span>${T(PF.levels[g.levelId] ? PF.levels[g.levelId].name : '')} ${fmtT(g.levelTime)}</span>${best ? `<small>${T('best split')} ${fmtT(best)}</small>` : ''}`;
  }

  return {
    SHARD_IDS, XP, MAX_LV, BRANCHES, SKILLS, JOBS, OUTFITS, NOTES, PLACE, CELL, ARCADE_GAMES, GALLERY_ROOMS, SWATCH_TOTAL,
    levelInfo, addXP, hasSkill, points, spent, canBuy, buy, respec, setJob, mods, prereq,
    placeCollectibles, setOutfit, applyOutfit, get placed() { return placed; },
    recordSurvey, survey: (id) => survey[id] || null, seen, markExplored,
    completion, medalOf, canNewGamePlus, newGamePlus, ngScale, split, fmtT, updateTimer,
  };
})();
