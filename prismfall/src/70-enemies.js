/* ==========================================================================
   ENEMIES
   Shardling (fast lunger) · Brute (armoured slammer) · Sentry (ranged turret)
   · Crab (front-guarded pincer). Bosses plug in through register().
   AI: chase / strafe / windup (telegraph) / strike / recover, attack tokens,
   poise & stagger, knockback & juggles, ledge avoidance, parry interaction.
   Projectiles can be parried straight back at whoever fired them.
   ========================================================================== */
PF.enemies = (() => {
  const { world, fx, cam } = PF;
  const scene = PF.R.scene;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  const list = [];
  const MAX_TOKENS = 2;
  const G = 30;

  const TYPES = {
    shardling: { name: 'Shardling', hp: 42, R: 0.55, H: 1.6, speed: 4.8, poise: 26, dmg: 12, trigger: 4.3, windup: 0.55, strikeT: 0.24, lungeV: 14, recover: 0.75, cd: [1.1, 2.2], color: 0xff5f8f, scale: 1, knockRes: 1, drops: 3 },
    brute: { name: 'Brute', hp: 150, R: 1.05, H: 2.8, speed: 2.7, poise: 95, dmg: 24, trigger: 3.0, windup: 0.95, strikeT: 0.15, slamR: 3.5, recover: 1.15, cd: [2.0, 3.2], color: 0xb07cff, scale: 1.7, knockRes: 0.3, armor: true, drops: 8 },
    sentry: { name: 'Sentry', hp: 34, R: 0.6, H: 1.9, speed: 0, poise: 22, dmg: 10, trigger: 24, windup: 0.85, strikeT: 0.1, recover: 1.4, cd: [1.4, 2.4], color: 0xffb84d, scale: 1, knockRes: 0, static: true, drops: 4 },
    crab: { name: 'Crab', hp: 56, R: 0.85, H: 1.1, speed: 3.6, poise: 40, dmg: 14, trigger: 2.8, windup: 0.5, strikeT: 0.2, lungeV: 8, recover: 0.8, cd: [1.1, 2.0], color: 0xff7a3c, scale: 1, knockRes: 0.6, frontGuard: true, drops: 5 },
  };
  const CUSTOM = {};

  const geo = {
    body: new THREE.OctahedronGeometry(0.5, 0),
    shard: new THREE.TetrahedronGeometry(0.16, 0),
    eye: new THREE.BoxGeometry(0.34, 0.07, 0.08),
    fist: new THREE.BoxGeometry(0.5, 0.5, 0.5),
    halo: new THREE.TorusGeometry(0.62, 0.025, 6, 40),
    unit: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.6, 1, 10),
    ball: new THREE.SphereGeometry(1, 10, 8),
    // M8 art pass: richer silhouettes
    xtal: (() => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(1, 1, 1); return g; })(),
    core: new THREE.IcosahedronGeometry(1, 1),
    rock: new THREE.DodecahedronGeometry(1, 0),
    dome: new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    claw: (() => { const g = new THREE.ConeGeometry(0.09, 0.62, 4); g.rotateX(Math.PI / 2); return g; })(),
    pincer: (() => { const g = new THREE.ConeGeometry(0.11, 0.5, 4); g.rotateX(Math.PI / 2); g.scale(1, 0.45, 1); return g; })(),
    tower: new THREE.CylinderGeometry(0.42, 0.62, 1.1, 8),
    head: new THREE.SphereGeometry(1, 16, 12),
    lens: new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20),
    ring: new THREE.TorusGeometry(0.5, 0.03, 6, 28),
    barrel: new THREE.CylinderGeometry(0.09, 0.12, 0.6, 10),
  };

  function baseMats(T) {
    return {
      mat: new THREE.MeshStandardMaterial({ color: 0x2c2846, emissive: T.color, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.4, flatShading: true }),
      eyeMat: PF.R.mats.glow(T.color, 3),
      shardMat: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: T.color, emissiveIntensity: 0.6, flatShading: true }),
    };
  }
  function buildModel(type, T) {
    const g = new THREE.Group();
    const inner = new THREE.Group(); g.add(inner);
    const { mat, eyeMat, shardMat } = baseMats(T);
    const m = { g, inner, mat, eyeMat, shardMat, fists: [], orbit: new THREE.Group(), body: null, halo: null, extra: {} };
    const mesh = (gm, mt, sx, sy, sz, x, y, z, parent = inner) => { const o = new THREE.Mesh(gm, mt); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const k = T.scale;
    const crystal = (r, len, mt, x, y, z, rx = 0, rz = 0, parent = inner) => { const o = new THREE.Mesh(geo.xtal, mt); o.scale.set(r, len, r); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; parent.add(o); return o; };
    if (type === 'sentry') {
      // ribbed tower with a turning lens head
      const base = new THREE.Mesh(geo.tower, mat); base.position.y = 0.55; base.castShadow = true; g.add(base);
      for (let i = 0; i < 3; i++) { const rib = new THREE.Mesh(geo.ring, eyeMat); rib.rotation.x = Math.PI / 2; rib.scale.setScalar(0.62 - i * 0.05); rib.position.y = 0.25 + i * 0.35; g.add(rib); }
      inner.position.y = 1.35;
      m.body = mesh(geo.head, mat, 0.62, 0.5, 0.62, 0, 0, 0);
      const lens = mesh(geo.lens, eyeMat, 1, 1, 1, 0, 0.02, 0.46); lens.rotation.x = Math.PI / 2;
      mesh(geo.ring, shardMat, 0.42, 0.42, 0.42, 0, 0.02, 0.47);
      m.extra.barrel = mesh(geo.barrel, mat, 1, 1, 1, 0, -0.16, 0.62); m.extra.barrel.rotation.x = Math.PI / 2;
      [-1, 1].forEach((sd) => crystal(0.1, 0.35, shardMat, sd * 0.42, 0.26, -0.1, 0, sd * -0.5));
      m.halo = mesh(geo.halo, eyeMat, 0.9, 0.9, 0.9, 0, -0.45, 0); m.halo.rotation.x = Math.PI / 2;
      inner.add(m.orbit);
    } else if (type === 'crab') {
      inner.position.y = 0.55;
      m.body = mesh(geo.dome, mat, 0.78, 0.55, 0.62, 0, -0.08, 0);
      mesh(geo.dome, shardMat, 0.6, 0.36, 0.46, 0, 0.1, -0.02); // shell crest
      [-0.3, 0, 0.3].forEach((x) => crystal(0.07, 0.24, shardMat, x, 0.36, -0.08, -0.4, 0));
      [-1, 1].forEach((sd) => {
        const claw = new THREE.Group(); claw.position.set(sd * 0.75, 0.05, 0.55); inner.add(claw);
        mesh(geo.ball, mat, 0.2, 0.18, 0.26, 0, 0, 0.05, claw);
        const upper = mesh(geo.pincer, shardMat, 1, 1, 1, sd * 0.02, 0.08, 0.38, claw); upper.rotation.x = -0.25;
        const lower = mesh(geo.pincer, mat, 0.8, 0.8, 0.8, sd * 0.02, -0.08, 0.34, claw); lower.rotation.x = 0.35;
        m.fists.push(claw);
        for (let i = 0; i < 3; i++) {
          const hip = new THREE.Group(); hip.position.set(sd * 0.62, -0.1, -0.3 + i * 0.3); hip.rotation.z = sd * -0.7; inner.add(hip);
          const a = mesh(geo.unit, mat, 0.42, 0.08, 0.08, sd * 0.2, 0, 0, hip);
          const knee = new THREE.Group(); knee.position.set(sd * 0.4, 0, 0); knee.rotation.z = sd * 1.3; hip.add(knee);
          mesh(geo.xtal, mat, 0.06, 0.28, 0.06, sd * 0.12, 0, 0, knee).rotation.z = sd * Math.PI / 2;
        }
        mesh(geo.ball, eyeMat, 0.06, 0.06, 0.06, sd * 0.2, 0.32, 0.5);
        mesh(geo.unit, mat, 0.03, 0.22, 0.03, sd * 0.2, 0.2, 0.48);
      });
      inner.add(m.orbit);
    } else {
      inner.position.y = 0.9 * k;
      if (T.slamR) {
        // brute: stone golem grown through with crystal
        m.body = new THREE.Group(); inner.add(m.body);
        const torso = mesh(geo.rock, mat, 0.62 * k, 0.7 * k, 0.55 * k, 0, 0.05 * k, 0, m.body);
        mesh(geo.rock, mat, 0.36 * k, 0.3 * k, 0.32 * k, 0, -0.42 * k, 0, m.body);
        [[-0.4, 0.42, -0.1, -0.6], [0.4, 0.42, -0.1, 0.6], [0, 0.55, -0.25, 0], [-0.2, 0.3, -0.4, -0.3], [0.22, 0.2, -0.42, 0.4]].forEach(([x, y, z, r]) => crystal(0.11 * k, 0.42 * k, shardMat, x * k, y * k, z * k, -0.35, r, m.body));
        const core = mesh(geo.core, eyeMat, 0.11 * k, 0.11 * k, 0.11 * k, 0, 0.12 * k, 0.33 * k, m.body);
        mesh(geo.eye, eyeMat, k * 0.8, k * 0.9, k, 0, 0.42 * k, 0.3 * k);
        void torso; void core;
        [-1, 1].forEach((sd) => {
          const fist = new THREE.Group(); fist.position.set(sd * 0.79 * k, -0.1, 0.25); inner.add(fist);
          mesh(geo.rock, mat, 0.3 * k, 0.3 * k, 0.3 * k, 0, 0, 0, fist);
          crystal(0.09 * k, 0.32 * k, shardMat, sd * 0.12 * k, 0.12 * k, 0.1 * k, 0.4, sd * -0.6, fist);
          crystal(0.07 * k, 0.26 * k, shardMat, 0, 0.2 * k, -0.05 * k, -0.2, 0, fist);
          m.fists.push(fist);
        });
      } else {
        // shardling: a crystal cluster around a glowing core, with three blade-claws
        m.body = new THREE.Group(); inner.add(m.body);
        mesh(geo.body, mat, 0.82 * k, 1.35 * k, 0.82 * k, 0, 0, 0, m.body);
        [[0.26, 0.2, 0.12, 0.6, 0.35], [-0.28, 0.12, 0.05, -0.7, 0.3], [0.05, 0.35, -0.25, 0.1, -0.5], [-0.12, -0.3, 0.2, -0.5, 0.8]].forEach(([x, y, z, rz, rx]) => crystal(0.1 * k, 0.34 * k, shardMat, x * k, y * k, z * k, rx, rz, m.body));
        mesh(geo.core, eyeMat, 0.13 * k, 0.13 * k, 0.13 * k, 0, -0.02 * k, 0.12 * k, m.body);
      }
      mesh(geo.eye, eyeMat, k, k, k, 0, 0.12 * k, 0.36 * k);
      m.halo = mesh(geo.halo, eyeMat, k, k, k, 0, -0.15 * k, 0); m.halo.rotation.x = Math.PI / 2;
      inner.add(m.orbit);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const cl = mesh(geo.claw, shardMat, k, k, k, Math.cos(a) * 0.72 * k, -0.35 * k, Math.sin(a) * 0.72 * k, m.orbit);
        cl.rotation.set(0, -a, 0.5); cl.rotateZ(0); cl.lookAt(0, 0.8 * k, 0);
      }
    }
    m.baseY = inner.position.y;
    scene.add(g);
    return m;
  }

  function tokensInUse() { return list.filter((e) => e.alive && !e.T.static && (e.state === 'windup' || e.state === 'strike')).length; }

  function spawn(type, x, z, y = 0, opts = {}) {
    const T = TYPES[type] || CUSTOM[type].T;
    const C = CUSTOM[type];
    const diff = PF.game.difficulty();
    const hp = Math.round(T.hp * diff.hp);
    const e = {
      type, T, C, R: T.R, H: T.H, name: T.name,
      pos: new THREE.Vector3(x, y, z), prev: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(),
      facing: 0, hp, maxHp: hp, poise: T.poise,
      state: 'spawn', t: 0, cd: 1 + Math.random(), alive: true, flash: 0, strafe: Math.random() < 0.5 ? 1 : -1,
      grounded: true, hitPlayer: false, shownBar: 0, id: Math.random().toString(36).slice(2, 7),
      enc: opts.enc || null, boss: !!(C && C.boss),
      get staggered() { return this.state === 'stagger'; },
      get invuln() { return this.state === 'spawn' || this.state === 'intro' || !this.alive || this.state === 'dying'; },
    };
    e.model = C ? C.build(e) : buildModel(type, T);
    e.tele = T.slamR ? fx.telegraph(T.slamR) : null;
    const p = PF.player.P.pos;
    e.facing = opts.facing ?? Math.atan2(p.x - x, p.z - z);
    e.takeHit = (h) => takeHit(e, h);
    e.home = { x, y, z }; e.born = world.time; e.lastHit = world.time;
    e.model.g.position.copy(e.pos);
    // elites: a "glitched" variant with one trait. Fracture runs roll them by depth;
    // New Game+ campaigns get a few too
    let elite = opts.elite;
    if (elite === undefined && !e.boss && !T.static && PF.game.mode === 'story' && PF.Save.slot && PF.Save.slot.ng > 0 && opts.enc && Math.random() < 0.12) elite = true;
    if (elite && !e.boss) makeElite(e, typeof elite === 'string' ? elite : ELITE_TRAITS[Math.floor(Math.random() * ELITE_TRAITS.length)]);
    list.push(e);
    if (C && C.init) C.init(e);
    if (!opts.quiet) { fx.presets.spawnPillar(x, z, T.color); sfx('spawn'); }
    const sl = PF.Save.slot;
    if (sl) sl.seen[type] = sl.seen[type] || 0;
    return e;
  }

  function setState(e, s) { e.state = s; e.t = 0; }

  /* ---------- elite variants ---------- */
  const ELITE_TRAITS = ['swift', 'armored', 'splitting', 'volatile'];
  const ELITE_COL = { swift: 0x5ff0ff, armored: 0xffd84d, splitting: 0xff5fd0, volatile: 0xff4a2a };
  const ELITE_NAME = { swift: 'SWIFT', armored: 'ARMORED', splitting: 'SPLITTING', volatile: 'VOLATILE' };
  function makeElite(e, trait) {
    e.elite = trait;
    const base = e.T;
    e.T = Object.assign(Object.create(base), {
      dmg: Math.round(base.dmg * 1.3), poise: base.poise * 1.6, drops: (base.drops || 3) * 2 + 2,
      speed: (base.speed || 0) * (trait === 'swift' ? 1.45 : 1.08), windup: (base.windup || 0.6) * (trait === 'swift' ? 0.75 : 1),
      cd: trait === 'swift' && Array.isArray(base.cd) ? base.cd.map((c) => c * 0.7) : base.cd,
      name: ELITE_NAME[trait] + ' ' + base.name,
    });
    e.hp = e.maxHp = Math.round(e.maxHp * 2.1); e.poise = e.T.poise;
    const col = ELITE_COL[trait];
    const g = e.model.g;
    g.scale.multiplyScalar(1.2);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.9 * (base.scale || 1), 0.05, 6, 40), PF.R.mats.glow(col, 3.5));
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.08; g.add(halo);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), PF.R.mats.glow(col, 4));
    crown.scale.set(0.7, 1.8, 0.7); crown.position.y = (base.H || 1.6) / 1.2 + 0.5; g.add(crown);
    e.eliteFx = { halo, crown, col: new THREE.Color(col) };
  }
  // what an elite leaves behind
  function eliteDeath(e) {
    if (e.elite === 'splitting') {
      for (let i = 0; i < 2; i++) { const a = Math.random() * Math.PI * 2; spawn('shardling', e.pos.x + Math.cos(a) * 1.2, e.pos.z + Math.sin(a) * 1.2, e.pos.y, { enc: e.enc, quiet: true, elite: false }); }
      fx.ring(e.pos.x, e.pos.y + 0.2, e.pos.z, { color: 0xff5fd0, from: 0.4, to: 3, life: 0.4 });
    }
    if (e.elite === 'volatile') {
      const x = e.pos.x, y = e.pos.y, z = e.pos.z, R = 3.2;
      const tl = fx.telegraph(R, 0xff4a2a); tl.show(x, y, z, 0.7);
      setTimeout(() => {
        tl.hide(); if (tl.dispose) tl.dispose();
        if (PF.game.state !== 'play' && PF.game.state !== 'pause') return;
        fx.presets.slam(x, z, R); sfx('slam'); cam.shake(0.45);
        const P = PF.player.P, d = Math.hypot(P.pos.x - x, P.pos.z - z);
        if (d < R && Math.abs(P.pos.y - y) < 2.5) PF.player.hurt({ dmg: Math.round(18 * PF.game.difficulty().dmg), nx: (P.pos.x - x) / (d || 1), nz: (P.pos.z - z) / (d || 1), knock: 9, launch: 6 });
      }, 700);
    }
  }

  function takeHit(e, h) {
    if (e.invuln) return 'none';
    e.lastHit = world.time;
    if (e.C && e.C.onHit) { const r = e.C.onHit(e, h); if (r) return r; }
    const frontal = Math.sin(e.facing) * -h.nx + Math.cos(e.facing) * -h.nz > 0.34;
    if (e.T.frontGuard && frontal && !h.heavy && e.state !== 'stagger' && e.state !== 'recover' && h.src === 'player') {
      fx.presets.hit(e.pos.x - h.nx * e.R, e.pos.y + e.H * 0.6, e.pos.z - h.nz * e.R, -h.nx, -h.nz, 0.4, 0xffd88a);
      sfx('guard');
      if (!e.guardMsgT || e.guardMsgT < performance.now()) { fx.number(e.pos.x, e.pos.y + e.H + 0.4, e.pos.z, 'GUARD', 'txt'); e.guardMsgT = performance.now() + 1500; }
      PF.player.P.vel.x -= h.nx * 3; PF.player.P.vel.z -= h.nz * 3;
      e.shownBar = 2;
      PF.events.emit('guardBlocked', e);
      return 'blocked';
    }
    if (e.elite === 'armored' && !h.heavy && !h.reflect) {
      h.dmg = Math.max(1, Math.round(h.dmg * 0.45));
      if (!e.armMsgT || e.armMsgT < performance.now()) { fx.number(e.pos.x, e.pos.y + e.H + 0.6, e.pos.z, 'HEAVY!', 'txt'); e.armMsgT = performance.now() + 1800; }
    }
    e.hp -= h.dmg;
    e.flash = 0.1;
    e.shownBar = 3;
    e.poise -= h.poise;
    const kr = e.T.knockRes;
    e.vel.x = h.nx * h.knock * kr; e.vel.z = h.nz * h.knock * kr;
    if (h.launch && kr > 0 && (!e.T.armor || e.state === 'stagger')) { e.vel.y = h.launch * kr + (e.grounded ? 0 : 2); e.grounded = false; }
    else if (!e.grounded && h.air) e.vel.y = Math.max(e.vel.y, 3);
    if (e.hp <= 0) { die(e); return 'kill'; }
    if (e.T.frontGuard && h.heavy && frontal && e.state !== 'stagger') { stagger(e, 1.3); return 'hit'; }
    if (e.poise <= 0 && e.state !== 'stagger') { stagger(e, e.boss ? 3 : 1.4); return 'hit'; }
    const armored = (e.T.armor && (e.state === 'windup' || e.state === 'strike')) || e.boss;
    if (!armored && e.state !== 'stagger') { setState(e, 'hitstun'); if (e.tele) e.tele.hide(); }
    return 'hit';
  }

  function stagger(e, dur) {
    setState(e, 'stagger');
    e.stagDur = dur;
    e.poise = 0;
    if (e.tele) e.tele.hide();
    fx.number(e.pos.x, e.pos.y + e.H + 0.6, e.pos.z, 'BREAK', 'txt');
    sfx('crit');
    if (e.C && e.C.onStagger) e.C.onStagger(e);
  }

  function die(e, silent = false) {
    if (!e.alive) return;
    if (e.C && e.C.onDie && !silent) { e.C.onDie(e); return; } // bosses run their own death sequence, then call finalize
    finalize(e, silent);
  }
  function finalize(e, silent) {
    e.alive = false;
    if (e.tele) e.tele.dispose();
    if (!silent) {
      const c = e.T.color;
      fx.presets.shatter(e.pos.x, e.pos.y + e.H * 0.5, e.pos.z, c, e.type === 'brute' ? 30 : 16, e.boss ? 3 : e.T.scale);
      cam.shake(e.type === 'brute' ? 0.5 : 0.25);
      PF.game.hitstop(e.type === 'brute' ? 10 : 6);
      sfx('shatter');
    }
    scene.remove(e.model.g);
    e.model.g.traverse((o) => { if (o.material && o.material.dispose && !o.material.userData.shared) o.material.dispose(); });
    if (e.elite && !silent) eliteDeath(e);
    PF.events.emit('enemyKilled', Object.assign(e, { silent }));
  }

  /* ---------- projectiles ---------- */
  const shots = [];
  const shotMats = {};
  function shotMat(c) { return shotMats[c] || (shotMats[c] = Object.assign(PF.R.mats.glow(c, 5), { userData: { shared: true } })); }
  function shoot(x, y, z, vx, vy, vz, o = {}) {
    const m = new THREE.Mesh(geo.ball, shotMat(o.color || 0xffb84d));
    m.scale.setScalar(o.size || 0.28);
    m.position.set(x, y, z);
    scene.add(m);
    const s = { m, x, y, z, vx, vy, vz, dmg: o.dmg || 10, owner: o.owner || null, life: o.life || 4, homing: o.homing || 0, size: o.size || 0.28, reflected: false, color: o.color || 0xffb84d, onUpdate: o.onUpdate || null, t: 0, pierce: !!o.pierce, noWorld: !!o.noWorld, pdmg: o.pdmg || 0 };
    if (o.player) s.reflected = true; // player-owned shots hit enemies, never Echo
    shots.push(s);
    return s;
  }
  function removeShot(i) { scene.remove(shots[i].m); shots.splice(i, 1); }
  function updateShots(dt) {
    const P = PF.player.P;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.t += dt; s.life -= dt;
      if (s.onUpdate) s.onUpdate(s, dt);
      if (s.homing && !s.reflected) {
        const dx = P.pos.x - s.x, dy = P.pos.y + 1.1 - s.y, dz = P.pos.z - s.z;
        const d = Math.hypot(dx, dy, dz) || 1, sp = Math.hypot(s.vx, s.vy, s.vz);
        s.vx = damp(s.vx, (dx / d) * sp, s.homing, dt); s.vy = damp(s.vy, (dy / d) * sp, s.homing, dt); s.vz = damp(s.vz, (dz / d) * sp, s.homing, dt);
      }
      const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, nz = s.z + s.vz * dt;
      if (!s.noWorld) {
        const L = Math.hypot(nx - s.x, ny - s.y, nz - s.z) || 1e-6;
        if (world.raycast({ x: s.x, y: s.y, z: s.z }, { x: (nx - s.x) / L, y: (ny - s.y) / L, z: (nz - s.z) / L }, L, true) < L) {
          fx.presets.hit(s.x, s.y, s.z, 0, 0, 0.4, s.color); removeShot(i); continue;
        }
      }
      s.x = nx; s.y = ny; s.z = nz;
      s.m.position.set(s.x, s.y, s.z);
      if (Math.random() < 0.5) fx.emit('spark', { x: s.x, y: s.y, z: s.z, life: 0.25, size: s.size * 0.5, color: s.color, drag: 4 });
      if (!s.reflected) {
        const d = Math.hypot(P.pos.x - s.x, P.pos.y + 1.0 - s.y, P.pos.z - s.z);
        if (d < 0.55 + s.size) {
          const sp = Math.hypot(s.vx, s.vz) || 1;
          const r = PF.player.hurt({ dmg: Math.round(s.dmg * PF.game.difficulty().dmg), nx: s.vx / sp, nz: s.vz / sp, knock: 5, launch: 3, projectile: true });
          if (r === 'parry') {
            s.reflected = true; s.life = 3;
            s.color = 0xffd88a; s.m.material = shotMat(0xffd88a);
            const tgt = s.owner && s.owner.alive ? s.owner : null;
            const spd = Math.hypot(s.vx, s.vy, s.vz) * 1.6 + 6;
            if (tgt) { const dx = tgt.pos.x - s.x, dy = tgt.pos.y + tgt.H * 0.5 - s.y, dz = tgt.pos.z - s.z, dd = Math.hypot(dx, dy, dz) || 1; s.vx = dx / dd * spd; s.vy = dy / dd * spd; s.vz = dz / dd * spd; }
            else { s.vx *= -1.6; s.vy *= -1; s.vz *= -1.6; }
            PF.events.emit('reflect');
          } else if (r !== 'dodged') { removeShot(i); continue; }
        }
      } else {
        for (const e of list) {
          if (!e.alive || e.invuln) continue;
          const d = Math.hypot(e.pos.x - s.x, e.pos.y + e.H * 0.5 - s.y, e.pos.z - s.z);
          if (d < e.R + 0.6 + (e.boss ? e.H * 0.25 : 0)) {
            const sp = Math.hypot(s.vx, s.vz) || 1;
            const dmg = s.pdmg || Math.round(30 * PF.player.P.atkMult);
            e.takeHit({ dmg, nx: s.vx / sp, nz: s.vz / sp, knock: 6, poise: 60, src: 'reflect', heavy: true, reflect: true });
            fx.presets.hit(s.x, s.y, s.z, s.vx / sp, s.vz / sp, 1.2, 0xffd88a);
            fx.number(e.pos.x, e.pos.y + e.H + 0.3, e.pos.z, dmg, 'crit');
            PF.game.hitstop(6); cam.shake(0.3); sfx('crit');
            removeShot(i); s.life = -1;
            break;
          }
        }
        if (s.life < 0) continue;
      }
      if (s.life <= 0) removeShot(i);
    }
  }

  /* ---------- AI ---------- */
  function update(dt) {
    const pl = PF.player;
    const P = pl.P;
    const diff = PF.game.difficulty();
    for (let i = list.length - 1; i >= 0; i--) if (!list[i].alive) list.splice(i, 1);
    updateShots(dt);

    for (const e of list) {
      e.prev.copy(e.pos);
      e.t += dt; e.cd -= dt; e.flash -= dt; e.shownBar -= dt;
      const T = e.T;
      const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z;
      const d = Math.hypot(dx, dz);
      const toP = Math.atan2(dx, dz);
      const nx = d > 0.01 ? dx / d : 0, nz = d > 0.01 ? dz / d : 1;
      let mvx = 0, mvz = 0, sp = 0;

      if (e.C) {
        e.C.update(e, dt, { d, toP, nx, nz });
        if (e.C.noPhysics) continue;
      } else switch (e.state) {
        case 'spawn':
          if (e.t > 0.9) setState(e, 'chase');
          break;
        case 'chase': {
          e.facing = dampAngle(e.facing, toP, T.static ? 4 : 6, dt);
          if (!pl.alive) { sp = T.speed * 0.3; mvx = -nx; mvz = -nz; break; }
          if (T.static) {
            if (d < T.trigger && e.cd <= 0 && world.clearLine({ x: e.pos.x, y: e.pos.y + 1.4, z: e.pos.z }, { x: P.pos.x, y: P.pos.y + 1.1, z: P.pos.z })) {
              setState(e, 'windup'); e.windDur = T.windup * diff.windup; sfx('telegraph', e.windDur);
            }
            break;
          }
          const want = T.trigger - 0.6;
          const strafeK = e.type === 'crab' ? 0.75 : 0.45;
          if (d > want + 1.5) { mvx = nx; mvz = nz; sp = T.speed; }
          else {
            mvx = -nz * e.strafe + nx * (d - want) * 0.4; mvz = nx * e.strafe + nz * (d - want) * 0.4;
            sp = T.speed * strafeK;
            if (Math.random() < dt * 0.3) e.strafe *= -1;
          }
          if (d < T.trigger && e.cd <= 0 && tokensInUse() < MAX_TOKENS && e.grounded && Math.abs(P.pos.y - e.pos.y) < 2.5) {
            setState(e, 'windup');
            e.windDur = T.windup * diff.windup;
            sfx('telegraph', e.windDur);
          }
          break;
        }
        case 'windup': {
          const k = e.t / e.windDur;
          if (k < 0.75 || T.static) e.facing = dampAngle(e.facing, toP, T.static ? 6 : 9, dt);
          if (e.type === 'shardling' || e.type === 'crab') { mvx = -Math.sin(e.facing); mvz = -Math.cos(e.facing); sp = 1.2; }
          if (e.tele) e.tele.show(e.pos.x, e.pos.y, e.pos.z, k);
          if (k >= 1) { setState(e, 'strike'); e.hitPlayer = false; strikeStart(e); }
          break;
        }
        case 'strike': {
          if (e.type === 'shardling' || e.type === 'crab') {
            e.vel.x = Math.sin(e.facing) * T.lungeV; e.vel.z = Math.cos(e.facing) * T.lungeV;
            const reach = e.R + 0.42 + (e.type === 'crab' ? 0.9 : 0.7);
            if (!e.hitPlayer && d < reach && Math.abs(P.pos.y - e.pos.y) < 1.6) {
              e.hitPlayer = true;
              resolveHitOnPlayer(e, Math.round(T.dmg * diff.dmg), nx, nz, 6, 3);
            }
            if (e.t > 0.05) fx.presets.afterimage(e.pos.x, e.pos.y, e.pos.z);
          }
          if (e.t >= T.strikeT) { setState(e, 'recover'); e.vel.x *= 0.3; e.vel.z *= 0.3; }
          break;
        }
        case 'recover':
          e.facing = dampAngle(e.facing, toP, 2, dt);
          if (e.t >= T.recover) { setState(e, 'chase'); e.cd = T.cd[0] + Math.random() * (T.cd[1] - T.cd[0]) * diff.cd; }
          break;
        case 'hitstun':
          if (e.t >= 0.28 && e.grounded) { setState(e, 'chase'); e.cd = Math.max(e.cd, 0.5); }
          break;
        case 'stagger':
          if (Math.random() < 0.15) fx.emit('spark', { x: e.pos.x + Math.cos(e.t * 9) * 0.6, y: e.pos.y + e.H + 0.2, z: e.pos.z + Math.sin(e.t * 9) * 0.6, life: 0.4, size: 0.07, color: 0xffd88a, vy: 1 });
          if (e.t >= e.stagDur) { setState(e, 'chase'); e.poise = T.poise; e.cd = 0.6; }
          break;
      }

      if (!T.static) {
        for (const o of list) {
          if (o === e || !o.alive || o.T.static) continue;
          const sx = e.pos.x - o.pos.x, sz = e.pos.z - o.pos.z;
          const sd = Math.hypot(sx, sz), min = e.R + o.R + 0.3;
          if (sd < min && sd > 0.001) { const k = o.boss ? 1 : 0.5; e.pos.x += (sx / sd) * (min - sd) * k; e.pos.z += (sz / sd) * (min - sd) * k; }
        }
      }
      const pd = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z), pmin = e.R + 0.42;
      if (pd < pmin && pd > 0.001 && Math.abs(P.pos.y - e.pos.y) < 1.5 && e.state !== 'strike') {
        if (T.static || e.boss) { P.pos.x -= ((e.pos.x - P.pos.x) / pd) * (pmin - pd); P.pos.z -= ((e.pos.z - P.pos.z) / pd) * (pmin - pd); }
        else { e.pos.x += ((e.pos.x - P.pos.x) / pd) * (pmin - pd); e.pos.z += ((e.pos.z - P.pos.z) / pd) * (pmin - pd); }
      }
      if (T.static) continue;

      // locomotion + physics
      const ml = Math.hypot(mvx, mvz);
      if (ml > 0) { mvx /= ml; mvz /= ml; }
      // ledge avoidance: never walk off into a drop
      if (sp > 0 && e.grounded) {
        const ax = e.pos.x + mvx * (e.R + 0.7), az = e.pos.z + mvz * (e.R + 0.7);
        if (world.groundAt(ax, az, 0.2, e.pos.y + 0.3) < e.pos.y - 1.2) { sp = 0; e.strafe *= -1; }
      }
      const ctrl = e.state === 'chase' || e.state === 'windup' || e.state === 'recover';
      if (ctrl && e.grounded) {
        e.vel.x = damp(e.vel.x, mvx * sp, 8, dt);
        e.vel.z = damp(e.vel.z, mvz * sp, 8, dt);
      } else if (e.state !== 'strike') {
        const f = e.grounded ? 7 : 0.8;
        e.vel.x = damp(e.vel.x, 0, f, dt); e.vel.z = damp(e.vel.z, 0, f, dt);
      }
      if (!e.grounded || e.vel.y > 0) e.vel.y -= G * (e.state === 'hitstun' && !e.grounded ? 0.55 : 1) * dt;
      e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.pos.y += e.vel.y * dt;
      const g = world.groundAt(e.pos.x, e.pos.z, e.R, e.pos.y);
      if (e.pos.y <= g + (e.grounded ? 0.46 : 0) && e.vel.y <= 0) {
        if (!e.grounded && e.vel.y < -8) fx.presets.dust(e.pos.x, g, e.pos.z, 6, 0.7);
        e.pos.y = g; e.vel.y = 0; e.grounded = true;
      } else if (e.pos.y > g + 0.46) e.grounded = false;
      world.pushOut(e.pos, e.R, e.H, e.grounded);
      if (e.pos.y < world.killY) die(e, true);
    }
  }

  function strikeStart(e) {
    const P = PF.player.P;
    const diff = PF.game.difficulty();
    if (e.tele) e.tele.hide();
    if (e.type === 'brute') {
      fx.presets.slam(e.pos.x, e.pos.z, e.T.slamR);
      sfx('slam');
      const d = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
      cam.shake(clamp(0.6 - d * 0.04, 0.1, 0.6));
      if (d < e.T.slamR + 0.42 && P.pos.y < e.pos.y + 0.9) {
        const nx = d > 0.01 ? (P.pos.x - e.pos.x) / d : 1, nz = d > 0.01 ? (P.pos.z - e.pos.z) / d : 0;
        resolveHitOnPlayer(e, Math.round(e.T.dmg * diff.dmg), nx, nz, 9, 7);
      }
    } else if (e.type === 'sentry') {
      const ox = e.pos.x + Math.sin(e.facing) * 0.9, oy = e.pos.y + 1.3, oz = e.pos.z + Math.cos(e.facing) * 0.9;
      const tx = P.pos.x + P.vel.x * 0.25, ty = P.pos.y + 1.1, tz = P.pos.z + P.vel.z * 0.25;
      const dx = tx - ox, dy = ty - oy, dz = tz - oz, L = Math.hypot(dx, dy, dz) || 1, sp = 12;
      shoot(ox, oy, oz, dx / L * sp, dy / L * sp, dz / L * sp, { dmg: e.T.dmg, owner: e, color: e.T.color, homing: 0.6 });
      sfx('dash');
      fx.ring(ox, oy, oz, { color: e.T.color, from: 0.2, to: 1, life: 0.2, vertical: true });
    } else {
      sfx('swing', 0.6);
    }
  }

  function resolveHitOnPlayer(e, dmg, nx, nz, knock, launch) {
    const r = PF.player.hurt({ dmg, nx, nz, knock, launch, src: e });
    if (r === 'parry') {
      stagger(e, e.boss ? 2.2 : e.type === 'brute' ? 2.0 : 1.7);
      e.vel.x = -nx * 6 * e.T.knockRes; e.vel.z = -nz * 6 * e.T.knockRes;
      e.flash = 0.15;
    } else if (r === 'guard') {
      e.vel.x = -nx * 2; e.vel.z = -nz * 2;
      if (!e.boss) setState(e, 'recover');
    }
    return r;
  }

  /* ---------- render-time animation ---------- */
  const red = new THREE.Color(0xff2050), white = new THREE.Color(0xffffff), tmpC = new THREE.Color();
  function animate(dt, alpha, time) {
    for (const e of list) {
      if (!e.alive) continue;
      const m = e.model;
      m.g.position.lerpVectors(e.prev, e.pos, alpha);
      m.g.rotation.y = e.facing;
      if (e.C) { e.C.animate(e, dt, time); continue; }
      const T = e.T;
      let bob = e.type === 'crab' || T.static ? 0 : Math.sin(time * 3 + e.pos.x) * 0.08;
      let sx = 1, sy = 1, tilt = 0, spin = 1.5;
      let emis = 0.25;
      tmpC.set(T.color);
      if (e.state === 'spawn') {
        const k = clamp(e.t / 0.9, 0, 1);
        sx = sy = easeOut(k); bob -= (1 - k) * 1.5;
      } else if (e.state === 'windup') {
        const k = e.t / e.windDur;
        emis = 0.4 + k * 2.4;
        tmpC.lerp(red, k);
        const j = k * 0.06 * T.scale;
        m.inner.position.x = (Math.random() - 0.5) * j; m.inner.position.z = (Math.random() - 0.5) * j;
        if (e.type === 'shardling') { tilt = -0.5 * k; sy = 1 - 0.15 * k; sx = 1 + 0.1 * k; }
        else if (e.type === 'crab') { m.fists.forEach((f, i) => (f.rotation.y = (i ? -1 : 1) * 0.6 * k)); tilt = -0.2 * k; }
        else if (e.type === 'sentry') { sx = 1 + 0.15 * k; }
        else { m.fists.forEach((f) => (f.position.y = -0.1 + k * 1.4)); bob += k * 0.3; }
        spin = 1.5 + k * 14;
      } else if (e.state === 'strike') {
        emis = 2.6; tmpC.copy(red);
        if (e.type === 'shardling') { tilt = 0.7; sy = 0.8; sx = 1.15; }
        else if (e.type === 'crab') { m.fists.forEach((f, i) => (f.rotation.y = (i ? 1 : -1) * 0.3)); tilt = 0.25; }
        else if (e.type === 'brute') { m.fists.forEach((f) => (f.position.y = -0.6)); bob -= 0.3; }
      } else if (e.state === 'recover') {
        const k = clamp(e.t / T.recover, 0, 1);
        emis = 0.1; tilt = (e.type === 'sentry' ? 0 : 0.4) * (1 - k);
        if (e.type === 'brute') m.fists.forEach((f) => (f.position.y = lerp(-0.6, -0.1, k)));
        if (e.type === 'crab') m.fists.forEach((f) => (f.rotation.y = damp(f.rotation.y, 0, 6, dt)));
      } else if (e.state === 'hitstun') {
        tilt = -0.35; sx = 1.12; sy = 0.88;
      } else if (e.state === 'stagger') {
        tilt = Math.sin(time * 8) * 0.25; emis = 0.05; spin = 0.3;
        tmpC.set(0xffd88a);
      } else if (e.type === 'crab') {
        // scuttle
        m.fists.forEach((f, i) => (f.rotation.x = Math.sin(time * 10 + i * 3) * 0.15 * Math.min(1, len2(e.vel.x, e.vel.z))));
      }
      if (e.state !== 'windup') { m.inner.position.x = damp(m.inner.position.x, 0, 20, dt); m.inner.position.z = damp(m.inner.position.z, 0, 20, dt); }
      if (e.eliteFx) { const ef = e.eliteFx; ef.halo.rotation.z += dt * 3; ef.crown.rotation.y += dt * 4; tmpC.lerp(ef.col, 0.55 + 0.45 * Math.sin(time * 9)); emis = Math.max(emis, 0.5); if (Math.random() < 0.04) { m.inner.position.x += (Math.random() - 0.5) * 0.25; } }
      if (e.flash > 0) { m.mat.emissive.copy(white); m.mat.emissiveIntensity = 2.5; }
      else { m.mat.emissive.copy(tmpC); m.mat.emissiveIntensity = damp(m.mat.emissiveIntensity, emis, 14, dt); }
      m.eyeMat.color.copy(tmpC).multiplyScalar(3);
      m.inner.position.y = m.baseY + bob;
      m.inner.rotation.x = damp(m.inner.rotation.x, tilt, 12, dt);
      m.inner.scale.set(sx, sy, sx);
      m.orbit.rotation.y += dt * spin;
      if (m.body && e.type !== 'crab' && e.type !== 'sentry') m.body.rotation.y += dt * 0.6;
      if (m.halo) m.halo.rotation.z += dt * 2;
    }
  }

  function clear() {
    for (const e of list) { if (e.alive) { scene.remove(e.model.g); if (e.tele) e.tele.dispose(); if (e.C && e.C.dispose) e.C.dispose(e); } e.alive = false; }
    list.length = 0;
    while (shots.length) removeShot(0);
  }
  function killWhere(fn) { list.slice().forEach((e) => { if (e.alive && fn(e)) { e.alive = false; scene.remove(e.model.g); if (e.tele) e.tele.dispose(); if (e.C && e.C.dispose) e.C.dispose(e); } }); }

  return {
    list, shots, TYPES, spawn, ELITE_TRAITS, update, animate, clear, stagger, shoot, setState, finalize, resolveHitOnPlayer, killWhere,
    tokens: () => tokensInUse(),
    register(type, C) { CUSTOM[type] = C; },
    custom: (type) => CUSTOM[type],
    killAll() { list.slice().forEach((e) => e.alive && !e.boss && e.takeHit({ dmg: 9999, nx: 0, nz: 1, knock: 0, poise: 0, heavy: true })); },
  };
})();
