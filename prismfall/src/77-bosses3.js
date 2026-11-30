/* ==========================================================================
   BOSSES (M5)
   ARCHITECT PRIME: Draftworks. Shield held up by Plan Nodes that only exist
                    in BLUEPRINT with X-Ray Plan. T-square sweep, compass
                    slam, drafting strips.
   GORGO THE UNBAKED: Kiln Hollow. Too soft to hurt until a clay column is
                    slammed up under him with Mold. Slam, mud lobs, rolling.
   ROOT: Terminal Depths. Vulnerable only in a cycling lens, borrows every
                    Renderer's moves, raises firewalls taken down at terminal
                    nodes with Command.
   ========================================================================== */
(() => {
  const E = PF.enemies, { fx, cam, world } = PF;
  const B = PF.bosses;
  const scene = PF.R.scene;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  const say = (...l) => PF.dialog.say(l);
  const P = () => PF.player.P;
  const wd = (e) => PF.game.difficulty().windup * (e.phase >= 2 ? 0.85 : 1);
  const set = (e, s) => E.setState(e, s);
  const glow = (c, k = 3) => PF.R.mats.glow(c, k);
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
  function pick(e, seqs) { const seq = seqs[Math.min(e.phase, seqs.length) - 1]; return seq[e.cycle++ % seq.length]; }
  function initBoss(e, sub) { e.state = 'intro'; e.t = 0; e.phase = 1; e.cycle = 0; e.groundY = e.pos.y; B.setActive(e); PF.hud.bossBar(e, sub); }
  function base(e, dt) {
    if (e.state === 'dying') { B.dyingUpdate(e, dt, 3); return true; }
    if (e.state === 'intro') { if (e.t > 2.4) { set(e, 'idle'); e.onIntro && e.onIntro(); } return true; }
    if (e.state === 'stagger') { if (e.t >= e.stagDur) { set(e, 'idle'); e.poise = e.T.poise; } return true; }
    if (e.state === 'recover') { if (e.t > (e.recoverDur || 1.3)) set(e, 'idle'); return true; }
    return false;
  }
  const blockFx = (e, h, c) => { fx.presets.hit(e.pos.x - h.nx * e.R, e.pos.y + 2, e.pos.z - h.nz * e.R, -h.nx, -h.nz, 0.6, c); sfx('guard'); };
  // circle slam with telegraph
  function circleSlam(e, tele, x, z, r, W, dmg) {
    const p = P();
    tele.show(x, e.groundY, z, clamp(e.t / W, 0, 1));
    if (e.t < W) return false;
    tele.hide(); fx.presets.slam(x, z, r); sfx('slam'); cam.shake(0.45);
    const dd = Math.hypot(p.pos.x - x, p.pos.z - z);
    B.hitPlayerIf(dd < r + 0.4 && p.pos.y < e.groundY + 1.2, e, dmg, (p.pos.x - x) / (dd || 1), (p.pos.z - z) / (dd || 1), 8, 6);
    return true;
  }
  // lobbed bomb with a landing telegraph
  function lob(e, tx, tz, color, r = 2.3, dmg = 13) {
    const ox = e.pos.x, oy = e.pos.y + e.H * 0.8, oz = e.pos.z, T = 1.1, g = 20;
    const gy = world.groundAt(tx, tz, 0.3, e.groundY + 2), landY = gy > -1e8 ? gy : e.groundY;
    const tl = fx.telegraph(r, 0xff3060);
    let t = 0;
    E.shoot(ox, oy, oz, (tx - ox) / T, (landY - oy) / T + 0.5 * g * T, (tz - oz) / T, {
      dmg, owner: e, color, size: 0.5, life: 3, noWorld: true,
      onUpdate: (s, sdt) => {
        t += sdt; tl.show(tx, landY, tz, clamp(t / T, 0, 1));
        if (!s.reflected) s.vy -= g * sdt;
        if (s.reflected || s.life <= sdt) tl.dispose();
        if (!s.reflected && s.y <= landY + 0.2 && s.vy < 0) {
          s.life = 0; tl.dispose();
          const p = P(); fx.presets.slam(s.x, s.z, r); sfx('slam'); cam.shake(0.25);
          const dd = Math.hypot(p.pos.x - s.x, p.pos.z - s.z);
          B.hitPlayerIf(dd < r + 0.3 && Math.abs(p.pos.y - landY) < 1.5, e, dmg, (p.pos.x - s.x) / (dd || 1), (p.pos.z - s.z) / (dd || 1), 7, 6);
        }
      },
    });
  }
  // ring of projectiles fanned around the boss (jump them)
  function ringShot(e, n, sp, color, off = 0) {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + off; E.shoot(e.pos.x + Math.sin(a) * (e.R + 0.5), e.groundY + 0.9, e.pos.z + Math.cos(a) * (e.R + 0.5), Math.sin(a) * sp, 0, Math.cos(a) * sp, { dmg: 10, owner: e, color, size: 0.32, life: 2.8 }); }
  }

  /* =================== PLAN NODE (Architect's shield anchors) =================== */
  E.register('plannode', {
    T: { name: 'Plan Node', hp: 30, R: 0.7, H: 1.6, poise: 999, color: 0x7fd8ff, knockRes: 0, drops: 1 },
    noPhysics: true,
    build(e) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7fd8ff, emissiveIntensity: 1.5, flatShading: true });
      const core = mesh(new THREE.OctahedronGeometry(0.5, 0), mat, g, 0, 1.1, 0);
      const cage = mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }), g, 0, 1.1, 0);
      const beam = mesh(new THREE.CylinderGeometry(0.05, 0.05, 30, 6), glow(0x7fd8ff, 2), g, 0, 16, 0);
      scene.add(g);
      return { g, core, cage, beam, mat, eyeMat: mat, shardMat: mat };
    },
    init(e) { e.state = 'chase'; },
    onHit(e, h) { if (PF.lens.st.to !== 'blueprint' || !PF.game.hasAbility('xray')) { blockFx(e, h, 0x7fd8ff); return 'blocked'; } return null; },
    update(e) { e.vel.set(0, 0, 0); if (e.state === 'hitstun' && e.t > 0.2) set(e, 'chase'); },
    animate(e, dt, t) {
      const m = e.model, vis = PF.lens.st.to === 'blueprint';
      m.core.visible = m.cage.visible = vis; m.beam.visible = true;
      m.core.rotation.y = t * 2; m.cage.rotation.y = -t; m.core.position.y = m.cage.position.y = 1.1 + Math.sin(t * 2) * 0.1;
      m.mat.emissiveIntensity = e.flash > 0 ? 4 : 1.5;
    },
  });

  /* =================== ARCHITECT PRIME =================== */
  E.register('architect', {
    T: { name: 'ARCHITECT PRIME', hp: 950, R: 2.2, H: 4, poise: 260, color: 0x7fd8ff, knockRes: 0, drops: 0 },
    boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const steel = new THREE.MeshStandardMaterial({ color: 0xd8ecff, metalness: 0.7, roughness: 0.3, emissive: 0x7fd8ff, emissiveIntensity: 0.15 });
      // drafting titan: protractor torso, compass legs, set-square head, blueprint mantle, T-square arm
      const paperB = new THREE.MeshStandardMaterial({ color: 0x2a5a90, roughness: 0.8, emissive: 0x1a4a80, emissiveIntensity: 0.3, side: THREE.DoubleSide });
      const lineM = glow(0xd8ecff, 1.6);
      const ring = mesh(new THREE.TorusGeometry(2.6, 0.08, 8, 72), steel, inner, 0, 2.6, 0);
      // protractor torso: a half disc with tick marks
      const prot = mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.22, 32, 1, false, -Math.PI / 2, Math.PI), steel, inner, 0, 2.2, 0); prot.rotation.x = Math.PI / 2; prot.rotation.z = Math.PI;
      for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); const tk = mesh(new THREE.BoxGeometry(0.04, i % 3 ? 0.16 : 0.3, 0.05), lineM, inner, Math.cos(a) * 1.2, 2.2 + Math.sin(a) * 1.2, 0.13); tk.rotation.z = a - Math.PI / 2; }
      // compass legs hanging below
      [-1, 1].forEach((sd) => { const leg = mesh(new THREE.CylinderGeometry(0.07, 0.03, 2.4, 8), steel, inner, sd * 0.45, 1.0, 0); leg.rotation.z = sd * 0.2; mesh(new THREE.ConeGeometry(0.07, 0.3, 8), lineM, inner, sd * 0.69, -0.28, 0).rotation.x = Math.PI; });
      mesh(new THREE.SphereGeometry(0.2, 12, 10), steel, inner, 0, 2.25, 0);
      // set-square head with a lens eye
      const sq = new THREE.Shape(); sq.moveTo(-0.7, 0); sq.lineTo(0.7, 0); sq.lineTo(0, 1.25); sq.lineTo(-0.7, 0);
      const hole = new THREE.Path(); hole.moveTo(-0.32, 0.18); hole.lineTo(0.32, 0.18); hole.lineTo(0, 0.75); hole.lineTo(-0.32, 0.18); sq.holes.push(hole);
      mesh(new THREE.ExtrudeGeometry(sq, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), steel, inner, 0, 3.55, -0.06);
      mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20), lineM, inner, 0, 3.95, 0.12);
      // mantle: blueprint sheets fanned behind the shoulders
      for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; const sh = mesh(new THREE.PlaneGeometry(1.1, 1.6), paperB, inner, Math.sin(a) * 1.0, 2.9, -0.45 - Math.cos(a) * 0.2); sh.rotation.set(-0.2, a, a * 0.3); }
      const tsq = new THREE.Group(); tsq.position.y = 2.6; inner.add(tsq);
      mesh(new THREE.BoxGeometry(4.4, 0.25, 0.25), steel, tsq); mesh(new THREE.BoxGeometry(0.25, 2.6, 0.25), steel, tsq, 0, -1.3, 0);
      for (let i = -8; i <= 8; i++) mesh(new THREE.BoxGeometry(0.03, i % 4 ? 0.12 : 0.22, 0.27), lineM, tsq, i * 0.25, 0.05, 0);
      const core = mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7fd8ff, emissiveIntensity: 2, flatShading: true }), inner, 0, 2.55, 0.2);
      const shield = mesh(new THREE.IcosahedronGeometry(3.1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7fd8ff).multiplyScalar(2), wireframe: true, transparent: true, opacity: 0.5, toneMapped: false }), g, 0, 2.6, 0);
      scene.add(g);
      return { g, inner, ring, tsq, core, shield, mat: steel, eyeMat: core.material, shardMat: steel };
    },
    init(e) {
      initBoss(e, 'Renderer of Draftworks');
      e.tele = fx.telegraph(3.2, 0xff3060);
      e.strips = Array.from({ length: 18 }, () => fx.telegraph(1.4, 0xff3060));
      e.rebuilds = 0; e.shield = true;
      spawnNodes(e);
      e.onIntro = () => say('KERN: Architect Prime. Its shield is anchored to Plan Nodes you can only see in BLUEPRINT. Break the nodes, then the Architect.');
    },
    dispose(e) { e.tele.dispose(); e.strips.forEach((s) => s.dispose()); PF.enemies.killWhere((m) => m.enc === 'nodes'); },
    onHit(e, h) {
      if (e.state === 'dying') return 'none';
      if (e.shield && !h.reflect) { blockFx(e, h, 0x7fd8ff); if (!e.shHint || e.shHint < performance.now()) { e.shHint = performance.now() + 6000; PF.hud.hint('Shielded: destroy the Plan Nodes in BLUEPRINT', 2.5); } return 'blocked'; }
      h.dmg = Math.round(h.dmg * (e.shield ? 0.5 : 1.4));
      if (e.phase === 1 && e.hp - h.dmg < e.maxHp * 0.5) { e.phase = 2; PF.hud.banner('REVISION 2', 'Faster drafts', 1.6); }
      return null;
    },
    onDie(e) { B.startDying(e); e.tele.hide(); e.strips.forEach((s) => s.hide()); PF.enemies.killWhere((m) => m.enc === 'nodes'); },
    update(e, dt, { toP }) {
      const p = P();
      e.pos.y = e.groundY;
      if (e.state !== 'dying') B.pushPlayerOut(e);
      // shield bookkeeping
      if (e.state !== 'intro' && e.state !== 'dying') {
        const nodes = E.list.filter((m) => m.alive && m.enc === 'nodes').length;
        if (e.shield && nodes === 0) { e.shield = false; e.exposeT = 11; PF.hud.banner('SHIELD DOWN', 'Strike the Architect!', 1.6); sfx('crit'); fx.flash(0.3); E.stagger(e, 2.5); }
        if (!e.shield && e.rebuilds < 2) { e.exposeT -= dt; if (e.exposeT <= 0) { e.rebuilds++; e.shield = true; spawnNodes(e); PF.hud.banner('REDRAWN', 'New Plan Nodes', 1.4); } }
      }
      if (base(e, dt)) return;
      e.facing = dampAngle(e.facing, toP, 2, dt);
      switch (e.state) {
        case 'idle': if (e.t > 1.0 * wd(e)) { set(e, pick(e, [['tsquare', 'compass', 'draft', 'compass'], ['draft', 'tsquare', 'compass', 'draft', 'compass']])); e.fired = 0; e.target = { x: p.pos.x, z: p.pos.z }; if (e.state === 'draft') e.line = { a: toP }; } break;
        case 'tsquare': {
          if (e.t > 0.6 && e.t < 2.6) { const k = Math.floor((e.t - 0.6) / 0.08); while (e.fired <= k) { const a = e.facing + e.fired * 0.25; E.shoot(e.pos.x + Math.sin(a) * 2.6, e.groundY + 0.9, e.pos.z + Math.cos(a) * 2.6, Math.sin(a) * 9, 0, Math.cos(a) * 9, { dmg: 10, owner: e, color: 0x7fd8ff, size: 0.3, life: 2.4 }); e.fired++; } }
          if (e.t < 0.1 && !e.tHint) { e.tHint = true; PF.hud.hint('T-square sweep: jump the line!', 2); }
          if (e.t > 3) set(e, 'idle');
          break;
        }
        case 'compass':
          if (e.t < 0.6 * wd(e)) { e.target.x = p.pos.x; e.target.z = p.pos.z; }
          if (circleSlam(e, e.tele, e.target.x, e.target.z, 3.2, 1.0 * wd(e), 20)) { set(e, 'recover'); e.recoverDur = 0.9; }
          break;
        case 'draft': {
          const W = 1.1 * wd(e), a = e.line.a, dx = Math.sin(a), dz = Math.cos(a);
          [-3, 0, 3].forEach((off, j) => { for (let i = 0; i < 6; i++) e.strips[j * 6 + i].show(e.pos.x + dx * (3 + i * 2.6) + dz * off, e.groundY, e.pos.z + dz * (3 + i * 2.6) - dx * off, clamp(e.t / W, 0, 1)); });
          if (e.t >= W) {
            e.strips.forEach((s) => s.hide()); sfx('slam'); cam.shake(0.35);
            const rx = p.pos.x - e.pos.x, rz = p.pos.z - e.pos.z, along = rx * dx + rz * dz, perp = rx * dz - rz * dx;
            const hit = along > 2 && along < 18.5 && [-3, 0, 3].some((o) => Math.abs(perp - o) < 1.3) && p.pos.y < e.groundY + 1.2;
            B.hitPlayerIf(hit, e, 18, dz, -dx, 6, 5);
            set(e, 'recover'); e.recoverDur = 1.0;
          }
          break;
        }
      }
    },
    animate(e, dt, t) {
      const m = e.model;
      m.g.position.y = e.groundY + 0.6 + Math.sin(t * 1.3) * 0.2 - (e.state === 'intro' ? 6 * (1 - easeOut(clamp(e.t / 2.2, 0, 1))) : 0);
      m.ring.rotation.x = t * 0.6; m.ring.rotation.y = t * 0.4;
      m.tsq.rotation.y = e.state === 'tsquare' ? e.facing + (e.fired || 0) * 0.25 - m.g.rotation.y : Math.sin(t) * 0.3;
      m.core.rotation.y = t * 2;
      m.shield.visible = e.shield && e.state !== 'dying'; m.shield.rotation.y = t * 0.3;
      m.mat.emissiveIntensity = e.flash > 0 ? 1.5 : e.shield ? 0.15 : 0.6 + Math.sin(t * 10) * 0.3;
    },
  });
  function spawnNodes(e) {
    (PF.game.levelState.archNodes || []).forEach(([x, y, z]) => { const n = E.spawn('plannode', x, z, y, { enc: 'nodes', quiet: true }); n.enc = 'nodes'; });
    fx.flash(0.2); sfx('spawn');
  }

  /* =================== GORGO THE UNBAKED =================== */
  E.register('gorgo', {
    T: { name: 'GORGO THE UNBAKED', hp: 900, R: 2.4, H: 4.4, poise: 99999, color: 0xff8f6a, knockRes: 0, drops: 0 },
    boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const geo = new THREE.IcosahedronGeometry(2.3, 3);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const k = 1 + Math.sin(x * 2.1) * 0.05 + Math.cos(y * 2.7 + z) * 0.05; pos.setXYZ(i, x * k, y * k * 0.9, z * k); }
      geo.computeVertexNormals();
      const clay = new THREE.MeshStandardMaterial({ color: 0xc8643a, roughness: 0.92, emissive: 0xff8f6a, emissiveIntensity: 0 });
      const body = mesh(geo, clay, inner, 0, 2.1, 0);
      const white = new THREE.MeshStandardMaterial({ color: 0xfff0e0 }), black = new THREE.MeshBasicMaterial({ color: 0x1a0d08 });
      [-1, 1].forEach((sd) => { mesh(new THREE.SphereGeometry(0.42, 12, 10), white, inner, sd * 0.75, 2.9, 1.85); mesh(new THREE.SphereGeometry(0.18, 10, 8), black, inner, sd * 0.75, 2.85, 2.2); });
      const mouth = mesh(new THREE.TorusGeometry(0.6, 0.12, 8, 20, Math.PI), black, inner, 0, 1.9, 2.05); mouth.rotation.z = Math.PI;
      const arms = [-1, 1].map((sd) => mesh(new THREE.SphereGeometry(0.8, 12, 10), clay, inner, sd * 2.4, 1.5, 0.4));
      const cracks = mesh(new THREE.IcosahedronGeometry(2.36, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd08a).multiplyScalar(3), wireframe: true, toneMapped: false }), inner, 0, 2.1, 0);
      scene.add(g);
      return { g, inner, body, arms, cracks, mat: clay, eyeMat: white, shardMat: black };
    },
    init(e) {
      initBoss(e, 'Renderer of Kiln Hollow');
      e.tele = fx.telegraph(4.2, 0xff3060);
      e.onMold = (b) => {
        if (!e.alive || e.state === 'dying' || e.state === 'intro') return;
        if (e.pos.x + e.R < b.min.x - 0.6 || e.pos.x - e.R > b.max.x + 0.6 || e.pos.z + e.R < b.min.z - 0.6 || e.pos.z - e.R > b.max.z + 0.6) return;
        const dmg = Math.round(75 * PF.player.P.atkMult);
        e.hp -= dmg; e.flash = 0.2; e.bump = 1;
        fx.number(e.pos.x, e.pos.y + e.H + 0.5, e.pos.z, dmg, 'crit'); fx.presets.shatter(e.pos.x, e.groundY + 1, e.pos.z, 0xc8643a, 18, 1.5);
        cam.shake(0.6); sfx('crit'); PF.game.hitstop(8); e.tele.hide();
        PF.hud.banner('CRACKED!', 'Strike while he hardens', 1.4);
        if (e.hp <= 0) { E.setState(e, 'dying'); B.startDying(e); return; }
        set(e, 'cracked');
      };
      PF.events.on('moldRise', (b) => e.onMold && e.onMold(b));
      e.onIntro = () => say('KERN: Gorgo the Unbaked. Too soft to hurt! Lure him next to a clay column, then strike the column in CLAY to slam it up under him.');
    },
    dispose(e) { e.tele.dispose(); e.onMold = null; },
    onHit(e, h) {
      if (e.state === 'dying') return 'none';
      const cracked = e.state === 'cracked';
      h.dmg = Math.round(h.dmg * (cracked ? 1.6 : 0.15));
      if (!cracked && (!e.softT || e.softT < performance.now())) { e.softT = performance.now() + 4000; fx.number(e.pos.x, e.pos.y + e.H + 0.5, e.pos.z, 'TOO SOFT', 'txt'); }
      if (e.phase === 1 && e.hp - h.dmg < e.maxHp * 0.5) { e.phase = 2; PF.hud.banner('FIRED UP', 'Gorgo rolls faster', 1.6); }
      return null;
    },
    onDie(e) { B.startDying(e); e.tele.hide(); e.onMold = null; },
    update(e, dt, { d, toP, nx, nz }) {
      const p = P();
      e.pos.y = e.groundY;
      if (e.state !== 'dying') B.pushPlayerOut(e);
      if (e.state === 'cracked') { if (e.t > 6) set(e, 'idle'); return; }
      if (base(e, dt)) return;
      const step = (sp) => { e.pos.x += nx * sp * dt; e.pos.z += nz * sp * dt; world.pushOut(e.pos, e.R, e.H, true); };
      switch (e.state) {
        case 'idle':
          e.facing = dampAngle(e.facing, toP, 3, dt);
          if (d > 4.5) step(1.8);
          if (e.t > 1.3 * wd(e)) { set(e, pick(e, [['slam', 'mud', 'slam', 'roll'], ['roll', 'slam', 'mud', 'roll', 'mud']])); e.fired = 0; }
          break;
        case 'slam': if (circleSlam(e, e.tele, e.pos.x, e.pos.z, 4.2, 1.1 * wd(e), 22)) { set(e, 'recover'); e.recoverDur = 1.0; } break;
        case 'mud':
          if (e.t > 0.5 && e.fired < 3 && e.t > 0.5 + e.fired * 0.35) { const a = Math.random() * 6.28; lob(e, p.pos.x + (e.fired ? Math.sin(a) * 3 : 0), p.pos.z + (e.fired ? Math.cos(a) * 3 : 0), 0xc8643a); e.fired++; sfx('heavySwing'); }
          if (e.t > 2) set(e, 'idle');
          break;
        case 'roll': {
          const W = 0.8 * wd(e);
          if (e.t < W) { e.facing = dampAngle(e.facing, toP, 6, dt); e.rollDir = { x: Math.sin(e.facing), z: Math.cos(e.facing) }; break; }
          const sp = e.phase === 2 ? 11 : 9;
          const ox = e.pos.x, oz = e.pos.z;
          e.pos.x += e.rollDir.x * sp * dt; e.pos.z += e.rollDir.z * sp * dt;
          const wall = world.pushOut(e.pos, e.R, e.H, true);
          if (Math.random() < 0.5) fx.presets.dust(e.pos.x, e.groundY, e.pos.z, 3, 1);
          if (!e.hitPlayer && d < e.R + 0.8 && Math.abs(p.pos.y - e.pos.y) < 2) { e.hitPlayer = true; B.hitPlayerIf(true, e, 20, nx, nz, 12, 7); }
          const stuck = Math.hypot(e.pos.x - ox, e.pos.z - oz) < sp * dt * 0.5;
          if (e.t > W + 2.2 || wall || stuck) { e.hitPlayer = false; if (wall || stuck) { cam.shake(0.4); sfx('slam'); } set(e, 'recover'); e.recoverDur = 1.4; }
          break;
        }
      }
    },
    animate(e, dt, t) {
      const m = e.model, s = e.state;
      e.bump = damp(e.bump || 0, 0, 3, dt);
      m.g.position.y = e.groundY + e.bump * 2.5 - (s === 'intro' ? 5 * (1 - easeOut(clamp(e.t / 2.2, 0, 1))) : 0);
      if (s === 'roll' && e.t > 0.8) m.inner.rotation.x += dt * 8; else m.inner.rotation.x = damp(m.inner.rotation.x % (Math.PI * 2), 0, 6, dt);
      const sq = s === 'slam' ? clamp(e.t, 0, 1) * 0.25 : 0;
      m.inner.scale.set(1 + sq * 0.4 + Math.sin(t * 3) * 0.02, 1 - sq + Math.sin(t * 3 + 1) * 0.02, 1 + sq * 0.4);
      m.arms.forEach((a, i) => (a.position.y = 1.5 + Math.sin(t * 2 + i * 3) * 0.2 + (s === 'mud' ? 1.5 : 0)));
      m.cracks.visible = s === 'cracked';
      m.mat.emissiveIntensity = e.flash > 0 ? 1.2 : s === 'cracked' ? 0.35 + Math.sin(t * 8) * 0.15 : 0;
    },
  });

  /* =================== ROOT =================== */
  const LN = (id) => id.toUpperCase();
  E.register('root', {
    T: { name: 'ROOT', hp: 1400, R: 2.0, H: 5.6, poise: 320, color: 0xffffff, knockRes: 0, drops: 0 },
    boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const obsidian = new THREE.MeshStandardMaterial({ color: 0x07070c, metalness: 0.9, roughness: 0.15, emissive: 0xffffff, emissiveIntensity: 0 });
      // obsidian colossus: a faceted hexagonal spire (outline glows in the aura lens), a masked
      // face with an eye slit, a crown of floating shards and two shard hands
      const V2 = (x, y) => new THREE.Vector2(x, y);
      const spireGeo = new THREE.LatheGeometry([V2(0, -2.6), V2(0.55, -2.4), V2(1.05, -1.2), V2(1.2, 0.2), V2(1.0, 1.4), V2(0.75, 2.0), V2(0.35, 2.55), V2(0, 2.75)], 6);
      const mono = mesh(spireGeo, obsidian, inner, 0, 3.1, 0);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(spireGeo, 20), new THREE.LineBasicMaterial({ color: 0xffffff, toneMapped: false }));
      mono.add(edges);
      const maskMat = new THREE.MeshStandardMaterial({ color: 0xe8e8f0, metalness: 0.3, roughness: 0.25 });
      const mask = mesh(new THREE.SphereGeometry(0.62, 6, 4, -Math.PI * 0.42 + Math.PI / 2, Math.PI * 0.84, Math.PI * 0.18, Math.PI * 0.55), maskMat, inner, 0, 4.35, 0.62); mask.rotation.y = Math.PI; mask.scale.set(1.15, 1.3, 0.9);
      const eye = mesh(new THREE.BoxGeometry(0.9, 0.09, 0.1), glow(0xffffff, 4), inner, 0, 4.45, 1.18);
      const shardM = new THREE.MeshStandardMaterial({ color: 0x14141c, metalness: 0.9, roughness: 0.12, flatShading: true });
      const crown = new THREE.Group(); crown.position.y = 6.3; inner.add(crown);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const sh = mesh(new THREE.OctahedronGeometry(0.22, 0), shardM, crown, Math.sin(a) * 0.9, (i % 2) * 0.25, Math.cos(a) * 0.9); sh.scale.set(0.7, 2.6, 0.7); sh.rotation.z = Math.sin(a) * 0.35; sh.rotation.x = -Math.cos(a) * 0.35; }
      [-1, 1].forEach((sd) => { const hand = new THREE.Group(); hand.position.set(sd * 2.3, 3.0, 0.6); inner.add(hand); for (let f = 0; f < 4; f++) { const sh = mesh(new THREE.OctahedronGeometry(0.16, 0), shardM, hand, (f - 1.5) * 0.24 * sd, -0.2 - Math.abs(f - 1.5) * 0.1, 0); sh.scale.set(0.7, 3, 0.7); sh.rotation.z = (f - 1.5) * 0.18 * sd; } mesh(new THREE.OctahedronGeometry(0.35, 0), shardM, hand, 0, 0.3, 0).scale.set(1.2, 0.9, 0.8); });
      [3.0, 3.4].forEach((r, k) => { const gy = mesh(new THREE.TorusGeometry(r, 0.035, 6, 72), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.2), toneMapped: false }), inner, 0, 3.2, 0); gy.rotation.set(Math.PI / 2 + (k ? 0.5 : -0.4), k * 0.7, 0); });
      const orbs = Object.keys(PF.world.LENS_COL).map((id) => mesh(new THREE.OctahedronGeometry(0.28, 0), glow(PF.world.LENS_COL[id], 3), g));
      const aura = mesh(new THREE.TorusGeometry(3, 0.1, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), g, 0, 0.15, 0); aura.rotation.x = Math.PI / 2;
      const fw = mesh(new THREE.IcosahedronGeometry(3.6, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3d3d).multiplyScalar(2), wireframe: true, transparent: true, opacity: 0.6, toneMapped: false }), g, 0, 3, 0);
      scene.add(g);
      return { g, inner, mono, edges, orbs, aura, fw, mat: obsidian, eyeMat: eye.material, shardMat: obsidian };
    },
    init(e) {
      initBoss(e, 'The last process');
      e.tele = fx.telegraph(3.2, 0xff3060); e.cageTele = fx.telegraph(3.2, 0x5fa8ff); e.cage = [];
      e.vulnList = PF.game.ownedLenses().filter((l) => l !== 'ascii');
      e.vi = 0; e.vuln = e.vulnList[0] || 'prism'; e.swapT = 0; e.fwDone = 0;
      e.onIntro = () => say('ROOT: Process ECHO. You have no style of your own. You are a fault.', 'KERN: ROOT is the core itself. It only takes hits in the lens its aura shows, and it changes. Keep switching!');
    },
    dispose(e) { e.tele.dispose(); e.cageTele.dispose(); (e.cage || []).forEach((b) => world.remove(b)); e.cage = []; },
    onHit(e, h) {
      if (e.state === 'dying') return 'none';
      if (e.state === 'firewall') { blockFx(e, h, 0xff3d3d); return 'blocked'; }
      if (PF.lens.st.to !== e.vuln && !h.reflect) {
        blockFx(e, h, PF.world.LENS_COL[e.vuln]);
        if (!e.bh || e.bh < performance.now()) { e.bh = performance.now() + 5000; fx.number(e.pos.x, e.pos.y + e.H + 0.6, e.pos.z, LN(e.vuln) + '!', 'txt'); }
        return 'blocked';
      }
      h.dmg = Math.round(h.dmg * (e.state === 'recover' || e.state === 'stagger' ? 1.4 : 1));
      const k = (e.hp - h.dmg) / e.maxHp;
      if ((e.fwDone === 0 && k < 0.7) || (e.fwDone === 1 && k < 0.35)) { startFirewall(e); h.dmg = 0; }
      return null;
    },
    onDie(e) { B.startDying(e); e.tele.hide(); e.cageTele.hide(); (e.cage || []).forEach((b) => world.remove(b)); e.cage = []; },
    update(e, dt, { d, toP, nx, nz }) {
      const p = P();
      e.pos.y = e.groundY;
      if (e.state !== 'dying') B.pushPlayerOut(e);
      if (e.state !== 'firewall' && e.state !== 'dying' && e.state !== 'intro') {
        e.swapT += dt;
        if (e.swapT > 8) { e.swapT = 0; e.vi = (e.vi + 1) % e.vulnList.length; e.vuln = e.vulnList[e.vi]; sfx('lensShift'); fx.ring(e.pos.x, e.groundY + 0.2, e.pos.z, { color: PF.world.LENS_COL[e.vuln], from: 1, to: 10, life: 0.6 }); PF.hud.hint(PF.i18n.t('ROOT aura: {0}', LN(e.vuln)), 2); }
      }
      if (e.state === 'firewall') {
        if (e.t > 1 && e.t % 3.2 < dt) ringShot(e, 14, 8, 0xff3d3d, e.t);
        if (e.nodesRun >= 4) { e.fwDone++; e.model.fw.visible = false; PF.hud.banner('FIREWALL DOWN', '', 1.4); sfx('crit'); fx.flash(0.4); E.stagger(e, 4); }
        return;
      }
      if (base(e, dt)) return;
      e.facing = dampAngle(e.facing, toP, 3, dt);
      switch (e.state) {
        case 'idle':
          if (e.t > 0.9 * wd(e)) { set(e, pick(e, [['slam', 'volley', 'ring', 'cage', 'gust', 'bombs']])); e.fired = 0; e.target = { x: p.pos.x, z: p.pos.z }; }
          break;
        case 'slam':
          if (e.t < 0.6) { e.target.x = p.pos.x; e.target.z = p.pos.z; }
          if (circleSlam(e, e.tele, e.target.x, e.target.z, 3.2, 1.0 * wd(e), 22)) { set(e, 'recover'); e.recoverDur = 1.1; }
          break;
        case 'volley':
          if (e.t > 0.6 && e.fired < 3 && e.t > 0.6 + e.fired * 0.45) {
            for (let i = 0; i < 7; i++) { const a = toP + (i - 3) * 0.15; E.shoot(e.pos.x + Math.sin(a) * 2.2, e.groundY + 3, e.pos.z + Math.cos(a) * 2.2, Math.sin(a) * 12, (p.pos.y + 1 - e.groundY - 3) / Math.max(d, 4) * 12, Math.cos(a) * 12, { dmg: 10, owner: e, color: PF.world.LENS_COL[e.vuln], size: 0.3 }); }
            e.fired++; sfx('dash');
          }
          if (e.t > 2.2) set(e, 'idle');
          break;
        case 'ring':
          if (e.t > 0.7 && e.fired < 2 && e.t > 0.7 + e.fired * 0.8) { ringShot(e, 20, 9, 0xffffff, e.fired * 0.16); e.fired++; sfx('lensShift'); }
          if (e.t > 2.6) set(e, 'idle');
          break;
        case 'cage': {
          if (!e.cage.length && e.t < 0.1) { e.cageAt = { x: p.pos.x, y: p.pos.y, z: p.pos.z }; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; e.cage.push(world.box(e.cageAt.x + Math.sin(a) * 3.2, e.cageAt.y, e.cageAt.z + Math.cos(a) * 3.2, 0.5, 3, 0.5, { wire: true, edges: false })); } sfx('door'); PF.hud.hint('Cage! VECTOR + {dodge} through the bars', 2); }
          const k = clamp(e.t / (2.4 * wd(e)), 0, 1);
          e.cageTele.show(e.cageAt.x, e.cageAt.y, e.cageAt.z, k);
          if (k >= 1) {
            const dd = Math.hypot(p.pos.x - e.cageAt.x, p.pos.z - e.cageAt.z);
            B.hitPlayerIf(dd < 3, e, 24, 0, 1, 2, 8); sfx('crit');
            e.cage.forEach((b) => world.remove(b)); e.cage = []; e.cageTele.hide();
            set(e, 'recover'); e.recoverDur = 0.8;
          }
          break;
        }
        case 'gust':
          if (e.t > 1.0 * wd(e) && !e.fired) {
            e.fired = 1; sfx('dash'); fx.ring(e.pos.x, e.groundY + 0.2, e.pos.z, { color: 0xffb84d, from: 1, to: 14, life: 0.6 });
            if (p.iframes <= 0 && d < 15) { p.vel.x = nx * 15; p.vel.z = nz * 15; p.vel.y = 8; p.grounded = false; p.state = 'air'; p.t = 0; PF.hud.hint('Glide back in PAPER: hold {jump}', 2); }
          }
          if (e.t > 1.8) set(e, 'idle');
          break;
        case 'bombs':
          if (e.t > 0.5 && e.fired < 4 && e.t > 0.5 + e.fired * 0.3) { const a = Math.random() * 6.28; lob(e, p.pos.x + (e.fired ? Math.sin(a) * 3.5 : 0), p.pos.z + (e.fired ? Math.cos(a) * 3.5 : 0), 0xd9c8a0); e.fired++; }
          if (e.t > 2.4) set(e, 'idle');
          break;
      }
    },
    animate(e, dt, t) {
      const m = e.model;
      m.g.position.y = e.groundY + 0.4 + Math.sin(t) * 0.2 - (e.state === 'intro' ? 8 * (1 - easeOut(clamp(e.t / 2.2, 0, 1))) : 0);
      const c = new THREE.Color(PF.world.LENS_COL[e.vuln] || 0xffffff);
      const open = PF.lens.st.to === e.vuln && e.state !== 'firewall';
      m.edges.material.color.copy(c).multiplyScalar(open ? 3 : 1.2);
      m.aura.material.color.copy(c).multiplyScalar(open ? 4 : 1.5);
      m.orbs.forEach((o, i) => { const a = t * 0.8 + (i / m.orbs.length) * Math.PI * 2; o.position.set(Math.sin(a) * 3.2, 3 + Math.sin(t * 2 + i) * 0.8, Math.cos(a) * 3.2); o.rotation.y = t * 2; });
      m.fw.visible = e.state === 'firewall'; m.fw.rotation.y = t * 0.6;
      m.inner.rotation.y = Math.sin(t * 0.3) * 0.2;
      m.mat.emissiveIntensity = e.flash > 0 ? 0.6 : e.state === 'stagger' ? 0.15 + Math.sin(t * 12) * 0.1 : 0;
    },
  });
  function startFirewall(e) {
    E.setState(e, 'firewall');
    e.nodesRun = 0;
    e.tele.hide(); e.cageTele.hide(); (e.cage || []).forEach((b) => world.remove(b)); e.cage = [];
    PF.hud.banner('FIREWALL', 'Run the terminal nodes', 2);
    say(e.fwDone === 0 ? 'KERN: A firewall! Four terminal nodes around the arena. ASCII lens, then run each one.' : 'KERN: Again! Same trick: run all four nodes.');
    sfx('door'); fx.flash(0.3);
    const pts = PF.game.levelState.rootNodes || [];
    pts.forEach(([x, y, z], i) => PF.props.node(`fw${e.fwDone}-${i}`, x, y, z, { label: `kill -9 ${1000 + i * 7 + e.fwDone * 31}`, onRun: () => { e.nodesRun++; sfx('crit'); } }));
    E.spawn('glitch', e.pos.x + 5, e.pos.z, e.groundY, { enc: 'boss' }); E.spawn('glitch', e.pos.x - 5, e.pos.z, e.groundY, { enc: 'boss' });
  }
})();
