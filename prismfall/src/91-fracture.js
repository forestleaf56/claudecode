/* ==========================================================================
   FRACTURE RUNS: the endless mode. A run is a seeded chain of generated
   rooms, each drawn in a random owned style: fights, traversal puzzles built
   from Echo's powers, elites, and a Renderer every fifth room. Between rooms
   you take one of three boons. Depth only ever goes up; death ends the run.
   Prisms earned buy permanent perks. One shared daily run per date, with a
   mutator. Trophies track long-term goals across every mode.
   ========================================================================== */
PF.fracture = (() => {
  const T = (...a) => PF.i18n.t(...a);
  const slot = () => PF.Save.slot;
  const G = () => PF.game;
  const $ = (id) => document.getElementById(id);

  // seeded RNG (mulberry32)
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickR = (r, a) => a[Math.floor(r() * a.length)];

  /* ---------- persistent data (per save slot) ---------- */
  function data() {
    const sl = slot(); if (!sl) return null;
    const f = (sl.fracture = sl.fracture || {});
    f.prisms = f.prisms || 0; f.perks = f.perks || {}; f.best = f.best || { depth: 0, score: 0 };
    f.runs = f.runs || 0; f.kills = f.kills || 0; f.elites = f.elites || 0; f.bosses = f.bosses || {};
    f.daily = f.daily || {}; f.streak = f.streak || { last: '', n: 0 }; f.noHit = f.noHit || 0; f.totalDepth = f.totalDepth || 0;
    return f;
  }
  function unlocked() { const sl = slot(); return !!(sl && ((sl.shards.coast && sl.shards.coast.cleared) || sl.finished || sl.ng > 0)); }

  /* ---------- content tables ---------- */
  const SHARD_BOSS = { boot: 'post', coast: 'spriteKing', grid: 'hydra', fold: 'origamist', ink: 'baron', draft: 'architect', kiln: 'gorgo', term: 'root' };
  const BOSS_NAME = { post: 'POST', spriteKing: 'Sprite King', hydra: 'Raster Hydra', origamist: 'The Origamist', baron: 'Reel Baron', architect: 'Architect Prime', gorgo: 'Gorgo the Unbaked', root: 'ROOT' };
  const SHARD_FOES = { boot: ['shardling', 'brute', 'sentry'], coast: ['crab'], grid: ['drone'], fold: ['crane'], ink: ['toon'], draft: ['compass'], kiln: ['mud'], term: ['glitch'] };
  const LENS_HOME = { prism: 'arena', silhouette: 'boot', pixel: 'coast', vector: 'grid', paper: 'fold', toon: 'ink', blueprint: 'draft', clay: 'kiln', ascii: 'term', popart: 'gal_popart', vapor: 'gal_vapor', bauhaus: 'gal_bauhaus', pointil: 'gal_pointil', papyrus: 'gal_papyrus', comic: 'gal_comic' };
  // traversal segments and what each one needs
  const SEGS = {
    stones: {}, movers: {}, pillars: {},
    phase: { lenses: 2 }, wire: { ability: 'vdash', lens: 'vector' }, slit: { ability: 'fold', lens: 'paper' },
    bounce: { ability: 'bounce', lens: 'toon' }, plan: { ability: 'xray', lens: 'blueprint' }, snap: { ability: 'snap', lens: 'pixel' },
  };
  const BOONS = [
    { id: 'sharp', name: 'Sharpened Brush', desc: '+15% damage', mod: (m) => { m.atk *= 1.15; } },
    { id: 'shell', name: 'Reinforced Shell', desc: '+20 maximum integrity, heal 20', mod: (m) => { m.hp += 20; }, now: () => PF.player.heal(20) },
    { id: 'patch', name: 'Hot Patch', desc: 'Restore 60% integrity', now: () => PF.player.heal(Math.round(PF.player.P.maxHp * 0.6)), repeat: true },
    { id: 'clock', name: 'Overclock', desc: '+8% movement speed', mod: (m) => { m.spd *= 1.08; } },
    { id: 'leech', name: 'Leech Shader', desc: 'Defeating an enemy restores 3 integrity', mod: (m) => { m.leech = (m.leech || 0) + 3; } },
    { id: 'blast', name: 'Volatile Pixels', desc: 'Defeated enemies burst, hurting foes nearby', mod: (m) => { m.blast = (m.blast || 0) + 18; } },
    { id: 'bolt', name: 'Compiler Core', desc: 'Finishers and spins fire a homing bolt', mod: (m) => { m.bolt = true; } },
    { id: 'boot', name: 'Spare Boot Sector', desc: 'Survive one more lethal hit this run', now: (run) => { run.extraBoots++; }, repeat: true },
    { id: 'glass', name: 'Glass Cannon', desc: '+40% damage, -30 maximum integrity', mod: (m) => { m.atk *= 1.4; m.hp -= 30; } },
    { id: 'greed', name: 'Greedy Lens', desc: '+40% prisms from this run', mod: (m) => { m.prismMul = (m.prismMul || 1) * 1.4; } },
    { id: 'parry', name: 'Timing Crystal', desc: 'Parry window +50 ms; parries heal 6', mod: (m) => { m.parry += 0.05; m.parryHeal = (m.parryHeal || 0) + 6; } },
    { id: 'shift', name: 'Style Surge', desc: 'For 3 s after a lens switch, +40% damage', mod: (m) => { m.shiftMul = Math.max(m.shiftMul, 1.4); } },
    { id: 'dash', name: 'Extra Thruster', desc: 'One more air dash', mod: (m) => { m.airDashes++; } },
    { id: 'crit', name: 'Critical Eye', desc: 'Hits on staggered foes deal x2.3', mod: (m) => { m.critMul = Math.max(m.critMul, 2.3); } },
    { id: 'heavy', name: 'Heavy Pigment', desc: 'Heavy attacks, spins and plunges +30%', mod: (m) => { m.heavyMul *= 1.3; } },
    { id: 'combo', name: 'Flow State', desc: 'Combo attacks +20%', mod: (m) => { m.comboMul *= 1.2; } },
    { id: 'guard', name: 'Firewall', desc: 'Take 15% less damage', mod: (m) => { m.dmgTaken *= 0.85; } },
    { id: 'magnet', name: 'Prism Magnet', desc: 'Pixels fly to you from further away', mod: (m) => { m.magnet = Math.max(m.magnet, 2); } },
  ];
  const PERKS = [
    { id: 'vit1', name: 'Vitality I', desc: '+10 maximum integrity in runs', cost: 40 },
    { id: 'vit2', name: 'Vitality II', desc: '+10 more', cost: 90, needs: 'vit1' },
    { id: 'vit3', name: 'Vitality III', desc: '+10 more', cost: 180, needs: 'vit2' },
    { id: 'start', name: 'Head Start', desc: 'Begin every run with a random boon', cost: 120 },
    { id: 'reroll', name: 'Reroll', desc: 'Reroll the boon offer once per run', cost: 100 },
    { id: 'choice', name: 'Fourth Option', desc: 'Boon offers show four choices', cost: 200 },
    { id: 'magnet', name: 'Prism Lens', desc: '+25% prisms earned', cost: 150 },
    { id: 'phoenix', name: 'Phoenix Process', desc: 'Once per run, reboot at half integrity instead of dying', cost: 300 },
  ];
  const MUTATORS = [
    { id: 'glass', name: 'Glass World', desc: 'Everyone deals 50% more damage' },
    { id: 'elite', name: 'Elite Surge', desc: 'Far more elites' },
    { id: 'bounty', name: 'Bounty', desc: 'Double prisms; enemies have 30% more health' },
    { id: 'fragile', name: 'Fragile', desc: 'Half maximum integrity; heal 30 after every room' },
    { id: 'rush', name: 'Boss Rush', desc: 'A Renderer every third room' },
  ];

  /* ---------- run state ---------- */
  let run = null;
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  function lensPool() {
    const sl = slot();
    const base = (sl.lenses.length ? sl.lenses : ['prism']).filter((l) => l !== 'ascii'); // a whole room in glyphs is too hard to read
    PF.levels.GALLERY.forEach((g) => { if (sl.gallery[g.id] && sl.gallery[g.id].medal) base.push(g.lens); });
    return base;
  }
  function start(daily = false) {
    const sl = slot(); if (!sl || !unlocked()) return false;
    const f = data();
    const seed = daily ? today() : (Math.random() * 1e9) | 0;
    const r = rng(seed ^ 0x5bd1e995);
    run = {
      seed, daily, depth: 1, score: 0, kills: 0, elites: 0, bosses: 0, boons: [], extraBoots: 0, phoenix: !!f.perks.phoenix, rerolls: f.perks.reroll ? 1 : 0,
      mutator: daily ? pickR(r, MUTATORS).id : null, prismsFound: 0, started: Date.now(), roomHit: false, cleanRooms: 0,
      bossOrder: shuffle(Object.keys(SHARD_BOSS).filter((s) => (sl.shards[s] && sl.shards[s].cleared) || sl.finished || sl.ng > 0).map((s) => SHARD_BOSS[s]).filter((b) => b !== 'root' || sl.finished), r),
    };
    if (!run.bossOrder.length) run.bossOrder = ['post'];
    if (f.perks.start) { const b = offer(1)[0]; take(b, true); }
    f.runs++; PF.Save.save();
    enterRoom();
    return true;
  }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- room generation ---------- */
  function roomType(n) {
    const every = run.mutator === 'rush' ? 3 : 5;
    if (n % every === 0) return 'boss';
    if (n === 1) return 'combat';
    return n % 3 === 2 ? 'platform' : 'combat';
  }
  function genRoom(n) {
    const r = rng(run.seed * 31 + n * 7919);
    const sl = slot();
    const type = roomType(n);
    const pool = lensPool();
    const lens = pickR(r, pool);
    const owned = sl.lenses.filter((l) => l !== 'ascii');
    const segs = Object.keys(SEGS).filter((k) => {
      const S = SEGS[k];
      if (S.ability && !sl.abilities.includes(S.ability)) return false;
      if (S.lens && !sl.lenses.includes(S.lens)) return false;
      if (S.lenses && owned.length < 2) return false;
      return true;
    });
    const count = type === 'platform' ? 4 : 1;
    if (n <= 2) segs.splice(0, segs.length, 'stones', 'pillars'); // ease in
    const chosen = [];
    for (let i = 0; i < count; i++) { let k = pickR(r, segs); if (chosen[chosen.length - 1] === k && segs.length > 1) k = pickR(r, segs); chosen.push(k); }
    const foes = [];
    Object.keys(SHARD_FOES).forEach((s) => { if ((sl.shards[s] && sl.shards[s].cleared) || s === 'boot' || sl.finished) foes.push(...SHARD_FOES[s]); });
    const boss = type === 'boss' ? run.bossOrder[(Math.floor(n / (run.mutator === 'rush' ? 3 : 5)) - 1) % run.bossOrder.length] : null;
    const pair = shuffle(owned.slice(), r).slice(0, 2);
    return { n, type, lens, segs: chosen, foes, boss, phase: pair, seed: (r() * 1e9) | 0 };
  }

  function buildRoom(spec) {
    const home = PF.levels[LENS_HOME[spec.lens]] || PF.levels.arena;
    const name = T('{0} · {1}', T('Depth {0}', spec.n), PF.lens.info(spec.lens).name);
    return {
      id: 'fracture', name, lens: spec.lens, killY: -14, backdrop: LENS_HOME[spec.lens], fracture: spec,
      spawn: { x: 0, y: 0, z: 6, facing: Math.PI },
      theme: home.theme,
      build(B, L) {
        const r = rng(spec.seed);
        const route = [[0, 2]];
        const ctx = { z: -3, y: 0, route };
        B.slab(0, 4, 12, 14, 0, 1.6, { mat: 'floor' });
        const land = (w = 7, d = 7) => { const c = ctx.z - d / 2; B.slab(0, c, w, d, ctx.y, 1.6); route.push([0, c]); ctx.z -= d; return c; };
        const seg = (k) => SEG_BUILD[k](B, L, ctx, r, spec);
        if (spec.type === 'platform') {
          spec.segs.forEach((k, i) => {
            seg(k);
            const c = land();
            if (i % 2 === 1) L.pickup('prism', 'frac-p' + i, 2.2, ctx.y, c, 0xb07cff, () => { run.prismsFound += 3; PF.hud.toast(T('PRISMS +{0}', 3), '', '#b07cff'); });
          });
          const ec = ctx.z - 5; B.slab(0, ec, 10, 10, ctx.y, 1.6); route.push([0, ec + 2], [0, ec - 1]);
          L.exit(0, ctx.y, ec - 1);
        } else if (spec.type === 'combat') {
          seg(spec.segs[0]); land();
          arena(B, L, ctx, r, spec, route);
        } else {
          seg(spec.segs[0]); land();
          bossArena(B, L, ctx, r, spec, route);
        }
        PF.game.levelState.fracRoute = route;
        // light dressing: a few glowing crystals off the path
        for (let i = 0; i < 6; i++) B.crystal((r() < 0.5 ? -1 : 1) * (9 + r() * 6), ctx.y + 2 + r() * 5, -r() * Math.abs(ctx.z), 0.8 + r(), PF.world.LENS_COL[spec.lens]);
      },
    };
  }
  // traversal segments: each starts at ctx.z (an edge) at height ctx.y and ends at a gap before the next landing
  const SEG_BUILD = {
    stones(B, L, c, r) { for (let i = 0; i < 4; i++) { c.z -= 1.8; const z = c.z - 1.7, x = i % 2 ? 0.8 : -0.8; c.y += 0.5; B.box(x, c.y - 1.5, z, 3.4, 1.5, 3.4, { mat: 'alt', trim: i }); c.route.push([x, z]); c.z -= 3.4; } c.z -= 1.8; },
    movers(B, L, c) { c.route.push([0, c.z + 1]); c.z -= 1.8; B.box(0, c.y - 0.6, c.z - 2, 4, 0.6, 4, { mat: 'alt', trim: 3, move: { to: [0, 0, -6], period: 4 } }); c.route.push([0, c.z - 2, null, true]); c.z -= 11.6; c.route.push([0, c.z - 1.5, null, true]); }, // landing 1.6 past the platform's far stop
    pillars(B, L, c) { for (let i = 0; i < 4; i++) { c.z -= 2.0; const z = c.z - 1.4, x = [0, 0.9, -0.9, 0][i]; B.box(x, c.y - 1.5, z, 2.8, 1.5, 2.8, { mat: 'alt', trim: i + 1 }); c.route.push([x, z]); c.z -= 2.8; } c.z -= 2.0; },
    phase(B, L, c, r, spec) {
      const [a, b] = spec.phase;
      L.trigger({ x: 0, z: c.z + 1, r: 4, y: c.y, onEnter: () => PF.hud.hint(T('Phase stones: switch lens mid-jump ({0} / {1})', PF.lens.info(a).name, PF.lens.info(b).name), 5) });
      for (let i = 0; i < 4; i++) { c.z -= 1.8; const z = c.z - 1.6, ln = i % 2 ? b : a; B.box(0, c.y - 0.6, z, 3.2, 0.6, 3.2, { only: [ln] }); c.route.push([0, z, ln]); c.z -= 3.2; }
      c.z -= 1.8;
    },
    wire(B, L, c) { const z0 = c.z; B.slab(0, z0 - 6, 7, 12, c.y, 1.6); B.box(0, c.y, z0 - 6, 7, 3.2, 0.4, { wire: true }); c.route.push([0, z0 - 3], [0, z0 - 10, 'vector']); c.z -= 12; L.trigger({ x: 0, z: z0 - 2, r: 4, y: c.y, onEnter: () => PF.hud.hint(T('Wire wall: dash through it in VECTOR'), 4) }); },
    slit(B, L, c) { const z0 = c.z; B.slab(0, z0 - 6, 7, 12, c.y, 1.6); B.box(0, c.y, z0 - 6, 7, 3.4, 0.3, { slit: true }); c.route.push([0, z0 - 3], [0, z0 - 10, 'paper']); c.z -= 12; L.trigger({ x: 0, z: z0 - 2, r: 4, y: c.y, onEnter: () => PF.hud.hint(T('Paper slit: walk through it in PAPER'), 4) }); },
    bounce(B, L, c) { const z0 = c.z; B.slab(0, z0 - 3, 7, 6, c.y, 1.6); c.route.push([0, z0 - 4]); c.z -= 6; c.y += 4.2; B.box(0, c.y - 6, c.z - 3, 7, 6, 6, { mat: 'alt', trim: 1 }); c.route.push([0, c.z - 3, 'toon']); c.z -= 6; L.trigger({ x: 0, z: z0 - 2, r: 4, y: c.y - 4.2, onEnter: () => PF.hud.hint(T('Too high: bounce up in TOON'), 4) }); },
    plan(B, L, c) { for (let i = 0; i < 3; i++) { c.z -= 1.6; const z = c.z - 1.2; B.box(0, c.y - 0.5, z, 2.6, 0.5, 2.4, { plan: true }); c.route.push([0, z, 'blueprint']); c.z -= 2.4; } c.z -= 1.6; L.trigger({ x: 0, z: c.z + 12, r: 4, y: c.y, onEnter: () => PF.hud.hint(T('Unbuilt bridge: stand on the plan in BLUEPRINT'), 4) }); },
    snap(B, L, c) { c.z -= 8.6; c.route.push([0, c.z - 3, 'pixel']); L.trigger({ x: 0, z: c.z + 10, r: 4, y: c.y, onEnter: () => PF.hud.hint(T('Wide gap: double jump in PIXEL'), 4) }); },
  };
  function arena(B, L, c, r, spec, route) {
    const S = 20 + Math.floor(r() * 3) * 2, cz = c.z - S / 2, y = c.y;
    B.slab(0, cz, S, S, y, 1.6);
    // cover blocks, kept off the centre line
    for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * (3.5 + r() * (S / 2 - 6)), z = cz + (r() - 0.5) * (S - 8); B.box(x, y, z, 2 + r(), 1.4 + r() * 1.6, 2 + r(), { mat: 'alt', trim: i }); }
    const walls = [B.box(0, y, c.z - 0.3, S, 4, 0.6, { barrier: true }), B.box(0, y, cz - S / 2 + 0.3, S, 4, 0.6, { barrier: true })];
    const d = spec.n, waves = d < 4 ? 1 : d < 10 ? 2 : 3, per = Math.min(7, 3 + Math.floor(d / 3));
    const ech = Math.min(0.55, 0.06 + d * 0.025 + (run.mutator === 'elite' ? 0.3 : 0));
    const W = [];
    for (let w = 0; w < waves; w++) {
      const list = [];
      for (let i = 0; i < per; i++) {
        const t = pickR(r, spec.foes), x = (r() - 0.5) * (S - 6), z = cz + (r() - 0.5) * (S - 6);
        list.push([t, x, z, y, r() < ech ? pickR(r, PF.enemies.ELITE_TRAITS) : false]);
      }
      W.push(list);
    }
    const ec = cz - S / 2 - 4;
    B.slab(0, ec, 8, 8, y, 1.6);
    const ex = L.exit(0, y, ec - 1, { hidden: true });
    L.encounter({ id: 'frac-' + spec.n, x: 0, y, z: cz, r: S / 2 - 1.5, title: T('DEPTH {0}', spec.n), sub: T('Clear the room'), barriers: walls, waves: W, onClear: () => ex.show() });
    route.push([0, c.z - 3], [0, cz], [0, cz - S / 2 + 2], [0, ec + 1], [0, ec - 1]);
    c.z = ec - 4;
  }
  function bossArena(B, L, c, r, spec, route) {
    const S = 30, cz = c.z - S / 2, y = c.y, type = spec.boss;
    B.slab(0, cz, S, S, y, 1.6);
    const st = PF.game.levelState;
    if (type === 'baron') [[-4, 4], [4, 4], [-4, -4], [4, -4]].forEach(([x, z]) => B.box(x, y, cz + z, 2.5, 4.2, 2.5, { mat: 'crate', trim: 1 }));
    if (type === 'gorgo') for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; B.box(Math.sin(a) * 7.5, y, cz + Math.cos(a) * 7.5, 2.4, 3.4, 2.4, { mold: { lo: 0.3, up: false } }); }
    if (type === 'architect') {
      const nodes = [[-10, 6], [10, 6], [0, -11]];
      nodes.forEach(([px, pz]) => {
        B.box(px, y, cz + pz, 3, 4.2, 3, { mat: 'alt', trim: 3 });
        const dx = -px, dz = -pz, L2 = Math.hypot(dx, dz) || 1, ux = dx / L2, uz = dz / L2;
        B.box(px + ux * 4.2, y + 0.7, cz + pz + uz * 4.2, 2.2, 0.5, 2.2, { plan: true });
        B.box(px + ux * 2.6, y + 1.9, cz + pz + uz * 2.6, 2.0, 0.5, 2.0, { plan: true });
      });
      st.archNodes = nodes.map(([x, z]) => [x, y + 4.2, cz + z]);
    }
    if (type === 'root') st.rootNodes = [[-9, y, cz + 8.5], [9, y, cz + 8.5], [-9, y, cz - 8.5], [9, y, cz - 8.5]];
    const door = B.box(0, y, c.z - 0.3, 8, 5, 0.6, { barrier: true });
    const ex = L.exit(0, y, cz, { hidden: true });
    L.trigger({ x: 0, z: c.z - 5, r: 4, y, once: false, onEnter: () => {
      if (PF.bosses.active || st.bossDone) return;
      PF.world.setBarrier(door, true); PF.audio.play('door');
      PF.bosses.start(type, 0, y, cz - 2, 0);
      st.door = door;
    } });
    st.onBoss = (t) => {
      if (t !== type) return;
      PF.world.setBarrier(door, false); st.bossDone = true;
      run.bosses++; const f = data(); f.bosses[type] = (f.bosses[type] || 0) + 1;
      ex.show(); PF.hud.fanfare(T('RENDERER DEFEATED'), T(BOSS_NAME[type]), '#ffd88a', 2.5);
    };
    route.push([0, c.z - 3], [0, c.z - 6], [0, cz + 4], [0, cz]);
    c.z = cz - S / 2;
  }

  /* ---------- flow ---------- */
  function enterRoom() {
    const spec = genRoom(run.depth);
    run.spec = spec; run.roomHit = false;
    PF.levels.fracture = buildRoom(spec);
    PF.game.enterFracture(spec);
  }
  function roomDone() {
    const d = run.depth, spec = run.spec;
    run.score += 100 * d + (spec.type === 'boss' ? 400 : spec.type === 'platform' ? 150 : 0);
    if (!run.roomHit) { run.cleanRooms++; run.score += 50; const f = data(); f.noHit = Math.max(f.noHit, 1); }
    if (run.mutator === 'fragile') PF.player.heal(30);
    PF.events.emit('fractureRoom', run);
    showBoons(spec.type === 'boss');
  }
  function offer(nOpts, rare) {
    const r = Math.random;
    const owned = new Set(run.boons.map((b) => b.id));
    let pool = BOONS.filter((b) => b.repeat || !owned.has(b.id));
    if (rare) pool = pool.filter((b) => b.id !== 'patch');
    const out = [];
    while (out.length < nOpts && pool.length) { const i = Math.floor(r() * pool.length); out.push(pool[i]); pool.splice(i, 1); }
    // a heal is always on offer when hurt
    const P = PF.player.P;
    if (!rare && P.hp < P.maxHp * 0.45 && !out.some((b) => b.id === 'patch')) out[out.length - 1] = BOONS.find((b) => b.id === 'patch');
    return out;
  }
  let current = [];
  function showBoons(rare) {
    const f = data();
    current = offer(f.perks.choice ? 4 : 3, rare);
    renderBoons(rare);
  }
  function renderBoons(rare) {
    const G_ = G();
    G_.state = 'results';
    PF.input.unlockPointer(); PF.input.showTouch(false);
    $('resultsBody').innerHTML = `<div class="rk">${T('DEPTH {0} CLEARED', run.depth)}</div><h2>${T(rare ? 'CHOOSE A RARE BOON' : 'CHOOSE A BOON')}</h2>
      <div class="rgrid"><span>${T('Score')}</span><b>${run.score}</b><span>${T('Integrity')}</span><b>${PF.player.P.hp} / ${PF.player.P.maxHp}</b></div>
      <div class="boons">${current.map((b, i) => `<button class="btn boon" data-act="boon" data-i="${i}"><b>${T(b.name)}</b><span>${T(b.desc)}</span></button>`).join('')}</div>
      ${run.rerolls > 0 ? `<button class="btn" data-act="boonReroll">${T('Reroll ({0})', run.rerolls)}</button>` : ''}
      <button class="btn" data-act="fracQuit">${T('End run and bank prisms')}</button>`;
    $('results').classList.remove('hidden');
    PF.ui.setFocus(0);
  }
  function take(b, silent) {
    run.boons.push({ id: b.id });
    if (b.now) b.now(run);
    if (!silent) PF.audio.play('fanfare');
  }
  function next() {
    $('results').classList.add('hidden');
    run.depth++;
    const f = data(); f.totalDepth++;
    PF.Save.save();
    enterRoom();
  }
  // the run's modifiers on top of Echo's normal stats
  function mods(m) {
    if (!run) return m;
    run.boons.forEach((rb) => { const b = BOONS.find((x) => x.id === rb.id); if (b && b.mod) b.mod(m); });
    const f = data();
    m.hp += ['vit1', 'vit2', 'vit3'].filter((k) => f.perks[k]).length * 10;
    if (run.mutator === 'glass') { m.atk *= 1.5; m.dmgTaken *= 1.5; }
    m.prismMul = (m.prismMul || 1) * (f.perks.magnet ? 1.25 : 1) * (run.mutator === 'bounty' ? 2 : 1);
    return m;
  }
  function scale() {
    if (!run) return { hp: 1, dmg: 1 };
    const d = run.depth;
    return { hp: (1 + d * 0.11) * (run.mutator === 'bounty' ? 1.3 : 1), dmg: 1 + d * 0.06 };
  }
  function hpMul() { return run && run.mutator === 'fragile' ? 0.5 : 1; }
  // death: phoenix and spare boots first, then the run is over
  function onDeath() {
    const P = PF.player.P;
    if (run.extraBoots > 0 || run.phoenix) {
      if (run.extraBoots > 0) run.extraBoots--; else run.phoenix = false;
      P.state = 'ground'; P.hp = Math.round(P.maxHp * 0.5); P.iframes = 2;
      PF.fx.flash(0.6); PF.hud.fanfare(T('REBOOT'), T('Process restored'), '#5ff0c8', 1.6); PF.audio.play('charge');
      PF.events.emit('playerHp');
      return true;
    }
    end(true);
    return false;
  }
  function end(died) {
    if (!run) return;
    const f = data(), sl = slot();
    const m = PF.player.P.mod || {};
    const prisms = Math.round((Math.floor(run.score / 40) + run.prismsFound + run.elites * 2 + run.bosses * 10) * (m.prismMul || 1));
    f.prisms += prisms;
    const fresh = { depth: run.depth > f.best.depth, score: run.score > f.best.score };
    f.best.depth = Math.max(f.best.depth, died ? run.depth - 1 : run.depth); f.best.score = Math.max(f.best.score, run.score);
    if (run.daily) {
      const key = String(run.seed), prev = f.daily[key];
      if (!prev || run.score > prev.score) f.daily[key] = { score: run.score, depth: run.depth };
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yk = String(y.getFullYear() * 10000 + (y.getMonth() + 1) * 100 + y.getDate());
      if (f.streak.last !== key) { f.streak.n = f.streak.last === yk ? f.streak.n + 1 : 1; f.streak.last = key; }
    }
    PF.Save.save();
    const r = run; run = null;
    PF.events.emit('fractureEnd', r);
    G().fractureOver(r, prisms, fresh, died);
  }

  /* ---------- per-kill effects (boons) ---------- */
  PF.events.on('enemyKilled', (e) => {
    if (!run || e.silent || G().mode !== 'fracture') return;
    run.kills++; run.score += e.boss ? 0 : e.elite ? 30 : 5;
    const f = data(); f.kills++;
    if (e.elite) { run.elites++; f.elites++; }
    const m = PF.player.P.mod;
    if (m.leech) PF.player.heal(m.leech);
    if (m.blast && !e.boss) {
      PF.fx.ring(e.pos.x, e.pos.y + 0.5, e.pos.z, { color: 0x5ff0c8, from: 0.4, to: 3.2, life: 0.35 });
      for (const o of PF.enemies.list) if (o.alive && o !== e && !o.boss && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 3.2) o.takeHit({ dmg: Math.round(m.blast * PF.player.P.atkMult), nx: 0, nz: 1, knock: 2, poise: 10, src: 'blast' });
    }
  });
  PF.events.on('playerHp', () => { if (run && PF.player.P.hp < (run.lastHp ?? 1e9)) run.roomHit = true; if (run) run.lastHp = PF.player.P.hp; });

  /* ---------- OS app ---------- */
  function app() {
    const f = data(), sl = slot();
    if (!unlocked()) return `<p>${T('Restore Cartridge Coast to unlock Fracture Runs.')}</p>`;
    const dKey = String(today()), dr = rng(today() ^ 0x5bd1e995), mut = pickR(dr, MUTATORS), dBest = f.daily[dKey];
    return `<p>${T('An endless descent through generated rooms in every style you own. Each fifth room holds a Renderer. Take a boon after every room; death ends the run. Prisms buy permanent perks.')}</p>
      <div class="stats"><div><span>${T('Prisms')}</span><b class="prism">${f.prisms}</b></div><div><span>${T('Best depth')}</span><b>${f.best.depth}</b></div><div><span>${T('Best score')}</span><b>${f.best.score}</b></div><div><span>${T('Runs')}</span><b>${f.runs}</b></div></div>
      <button class="btn" data-act="fracStart">${T('Start a run')}</button>
      <div class="upg"><div><b>${T('Daily run')} · ${dKey.slice(0, 4)}-${dKey.slice(4, 6)}-${dKey.slice(6)}</b><span>${T(mut.name)}: ${T(mut.desc)}</span><br><span>${dBest ? T('Today: {0} points, depth {1}', dBest.score, dBest.depth) : T('Not played today')} · ${T('Streak {0}', f.streak.n)}</span></div>
        <button class="btn" data-act="fracDaily">${T('Play')}</button></div>
      <h3>${T('Perks')}</h3>${PERKS.map((p) => {
        const own = !!f.perks[p.id], ok = !p.needs || f.perks[p.needs];
        return `<div class="upg"><div><b>${T(p.name)}</b><span>${T(p.desc)}</span></div><button class="btn" data-act="fracPerk" data-p="${p.id}" ${own || !ok || f.prisms < p.cost ? 'disabled' : ''}>${own ? T('Owned') : `<span class="prism">${p.cost}</span>`}</button></div>`;
      }).join('')}
      <h3>${T('Renderers defeated in runs')}</h3><p class="dim">${Object.keys(BOSS_NAME).map((b) => `${T(BOSS_NAME[b])} ${f.bosses[b] || 0}`).join(' · ')}</p>`;
  }
  PF.events.on('osAct', ({ act, el }) => {
    if (act === 'fracStart') start(false);
    if (act === 'fracDaily') start(true);
    if (act === 'fracPerk') { const f = data(), p = PERKS.find((x) => x.id === el.dataset.p); if (p && !f.perks[p.id] && f.prisms >= p.cost && (!p.needs || f.perks[p.needs])) { f.prisms -= p.cost; f.perks[p.id] = 1; PF.Save.save(); PF.audio.play('fanfare'); PF.os.refresh(); } }
    if (act === 'boon' && run) { take(current[+el.dataset.i]); next(); }
    if (act === 'boonReroll' && run && run.rerolls > 0) { run.rerolls--; showBoons(false); }
    if (act === 'fracQuit' && run) end(false);
    if (act === 'fracAgain') start(false);
  });

  return {
    BOONS, PERKS, MUTATORS, BOSS_NAME, SEGS, start, end, next, roomDone, onDeath, mods, scale, hpMul, genRoom, buildRoom, app, data, unlocked, rng,
    get run() { return run; }, get offerList() { return current; },
    take(i) { take(current[i]); next(); },
  };
})();

/* ==========================================================================
   TROPHIES: long-term goals across every mode; each pays prisms once
   ========================================================================== */
PF.trophies = (() => {
  const T = (...a) => PF.i18n.t(...a);
  const slot = () => PF.Save.slot;
  const F = () => PF.fracture.data() || {};
  const st = () => { const sl = slot(); sl.stats2 = sl.stats2 || {}; return sl.stats2; };
  const cleared = (sl) => Object.values(sl.shards).filter((s) => s.cleared).length;
  const LIST = [
    // campaign
    ['first', 'First Light', 'Restore the Boot Sector', 20, (sl) => !!(sl.shards.boot && sl.shards.boot.cleared) || sl.ng > 0],
    ['half', 'Halfway Rendered', 'Restore four Shards', 40, (sl) => cleared(sl) >= 4 || sl.ng > 0],
    ['finish', 'Prism Restored', 'Defeat ROOT', 100, (sl) => !!sl.finished],
    ['hard', 'Hard Reset', 'Defeat ROOT on Hard', 200, (sl) => !!st().hardWin],
    ['ng1', 'Again, With Feeling', 'Begin New Game+', 60, (sl) => sl.ng >= 1],
    ['ng3', 'Recursion', 'Reach New Game+ 3', 200, (sl) => sl.ng >= 3],
    ['glyphs', 'Archivist', 'Recover all 40 glyphs', 120, (sl) => sl.glyphs.length >= Object.keys(PF.lore).length],
    ['swatch', 'Full Wardrobe', 'Collect all 24 palette swatches', 120, (sl) => sl.swatches.length >= 24],
    ['notes', 'Behind the Scenes', 'Find all 8 developer notes', 80, (sl) => sl.notes.length >= 8],
    ['level', 'Fully Compiled', 'Reach level 13', 100, () => PF.meta.levelInfo().max],
    ['skills', 'Every Branch', 'Learn all 12 skills', 100, () => PF.meta.spent() >= 12],
    ['arcade', 'High Scores', 'Gold in all three arcade games', 120, (sl) => PF.meta.ARCADE_GAMES.every((g) => sl.arcade[g] && sl.arcade[g].medal >= 3)],
    ['gallery', 'Curator', 'Gold in all six gallery rooms', 150, (sl) => PF.meta.GALLERY_ROOMS.every((g) => sl.gallery[g] && sl.gallery[g].medal >= 3)],
    ['complete', 'Completionist', 'Reach 100% completion', 300, () => PF.meta.completion().pct >= 100],
    ['parry', 'Perfect Timing', 'Parry 100 attacks', 60, () => (st().parries || 0) >= 100],
    ['pixels', 'Pixel Hoarder', 'Collect 10,000 pixels in total', 80, () => (st().pixels || 0) >= 10000],
    ['photos', 'Shutterbug', 'Take 10 photos', 30, () => (st().photos || 0) >= 10],
    ['elites', 'Glitch Hunter', 'Defeat 25 elites', 60, () => (F().elites || 0) >= 25],
    ['elites2', 'Bug Bounty', 'Defeat 150 elites', 150, () => (F().elites || 0) >= 150],
    // fracture
    ['d5', 'Into the Fracture', 'Reach depth 5 in a run', 30, () => (F().best || {}).depth >= 5],
    ['d10', 'Deep Render', 'Reach depth 10', 60, () => (F().best || {}).depth >= 10],
    ['d20', 'Kernel Panic', 'Reach depth 20', 120, () => (F().best || {}).depth >= 20],
    ['d30', 'Undefined Behaviour', 'Reach depth 30', 250, () => (F().best || {}).depth >= 30],
    ['d50', 'Stack Overflow', 'Reach depth 50', 500, () => (F().best || {}).depth >= 50],
    ['score', 'Five Digits', 'Score 10,000 in one run', 120, () => (F().best || {}).score >= 10000],
    ['runs', 'Persistent Process', 'Start 25 runs', 80, () => (F().runs || 0) >= 25],
    ['k500', 'Garbage Collector', 'Defeat 500 enemies in runs', 80, () => (F().kills || 0) >= 500],
    ['k3000', 'Memory Sweep', 'Defeat 3,000 enemies in runs', 200, () => (F().kills || 0) >= 3000],
    ['allboss', 'Renderer Rematch', 'Defeat every Renderer in runs', 200, () => Object.keys(PF.fracture.BOSS_NAME).every((b) => (F().bosses || {})[b])],
    ['clean', 'Untouched', 'Clear a room without taking damage', 20, () => (F().noHit || 0) >= 1],
    ['daily', 'Daily Build', 'Play a daily run', 20, () => Object.keys(F().daily || {}).length >= 1],
    ['streak', 'Nightly Build', 'Play the daily run 7 days in a row', 200, () => ((F().streak || {}).n || 0) >= 7],
    ['perks', 'Fully Upgraded', 'Own every perk', 150, () => PF.fracture.PERKS.every((p) => (F().perks || {})[p.id])],
  ];
  const got = () => { const sl = slot(); sl.trophies = sl.trophies || {}; return sl.trophies; };
  let busy = false;
  function check() {
    const sl = slot(); if (!sl || busy) return;
    busy = true;
    const g = got();
    for (const [id, name, , reward, test] of LIST) {
      if (g[id]) continue;
      let ok = false; try { ok = !!test(sl); } catch (e) { ok = false; }
      if (ok) { g[id] = Date.now(); const f = PF.fracture.data(); if (f) f.prisms += reward; PF.hud.toast(T('TROPHY'), T('{0} · +{1} ◆', T(name), reward), '#ffd88a'); }
    }
    busy = false;
    PF.Save.save();
  }
  // counters
  PF.events.on('parry', () => { if (slot()) st().parries = (st().parries || 0) + 1; });
  PF.events.on('pixels', (n) => { if (slot()) st().pixels = (st().pixels || 0) + (n || 1); });
  PF.events.on('photo', () => { if (slot()) { st().photos = (st().photos || 0) + 1; check(); } });
  ['bossDefeated', 'glyph', 'fragment', 'collect', 'fractureRoom', 'fractureEnd', 'xp'].forEach((ev) => PF.events.on(ev, () => setTimeout(check, 50)));
  function app() {
    const g = got(), done = LIST.filter(([id]) => g[id]).length;
    return `<p>${T('Long-term goals across every mode. Each pays prisms once, spendable on Fracture perks.')}</p>
      <div class="stats"><div><span>${T('Trophies')}</span><b>${done}/${LIST.length}</b></div><div><span>${T('Prisms')}</span><b class="prism">${(PF.fracture.data() || {}).prisms || 0}</b></div></div>
      ${LIST.map(([id, name, desc, reward]) => `<div class="glyph${g[id] ? ' got' : ' off'}"><b>${g[id] ? '🏆 ' : ''}${T(name)} <small>+${reward} ◆</small></b><p>${T(desc)}</p></div>`).join('')}`;
  }
  return { LIST, check, app, get got() { return got(); } };
})();
