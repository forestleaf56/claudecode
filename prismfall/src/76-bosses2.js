/* ==========================================================================
   BOSSES (M4)
   RASTER HYDRA: Gridline. Three wire heads: bites, laser bursts, ring sweeps,
                 and wire cages you escape with Vector Dash.
   THE ORIGAMIST: Foldwood. Homing paper cranes, falling sheets, a gust that
                 throws you off the edge (glide back), slit walls (Fold through).
   REEL BARON: Inkwell Studio. Hops with shockwaves, lobbed reel bombs, toon
                 summons, and an intermission up on the gantry (Bounce up).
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
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5, flatShading: true }, o));
  const glow = (c, k = 3) => PF.R.mats.glow(c, k);
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
  function pick(e, seqs) { const seq = seqs[Math.min(e.phase, seqs.length) - 1]; return seq[e.cycle++ % seq.length]; }
  function common(e, dt) {
    if (e.state === 'dying') { B.dyingUpdate(e, dt); return true; }
    if (e.state === 'intro') { if (e.t > 2.4) { set(e, 'idle'); e.onIntro && e.onIntro(); } return true; }
    if (e.state === 'stagger') { if (e.t >= e.stagDur) { set(e, 'idle'); e.poise = e.T.poise; } return true; }
    if (e.state === 'recover') { if (e.t > (e.recoverDur || 1.3)) set(e, 'idle'); return true; }
    return false;
  }
  function exposedMult(e, h) { h.dmg = Math.round(h.dmg * (e.state === 'recover' || e.state === 'stagger' ? 1.5 : 0.85)); }
  function phaseCheck(e, h, at, fn) { if (e.phase === 1 && e.hp - h.dmg <= e.maxHp * at) { e.phase = 2; fn(); } }
  function initBoss(e, sub) { e.state = 'intro'; e.t = 0; e.phase = 1; e.cycle = 0; e.groundY = e.pos.y; B.setActive(e); PF.hud.bossBar(e, sub); }
  function ring(e, r, color) { fx.ring(e.pos.x, e.groundY + 0.15, e.pos.z, { color, from: 1, to: r, life: 0.6 }); }

  /* =================== RASTER HYDRA =================== */
  E.register('hydra', {
    T: { name: 'RASTER HYDRA', hp: 900, R: 3.0, H: 5.2, poise: 240, color: 0x5fa8ff, knockRes: 0, drops: 0 },
    boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group();
      const wire = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5fa8ff).multiplyScalar(2), wireframe: true, toneMapped: false });
      const core = std(0x0a1430, { emissive: 0x5fa8ff, emissiveIntensity: 1.2, metalness: 0.6 });
      mesh(new THREE.IcosahedronGeometry(2.6, 1), wire, g, 0, 2.4, 0);
      const heart = mesh(new THREE.OctahedronGeometry(1.2, 0), core, g, 0, 2.4, 0);
      const heads = [0, 1, 2].map((i) => {
        const neck = [0, 1, 2, 3].map(() => mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), core, g));
        const head = new THREE.Group(); g.add(head);
        const skull = mesh(new THREE.OctahedronGeometry(0.9, 0), core, head); skull.scale.set(0.8, 0.6, 1.6);
        mesh(new THREE.OctahedronGeometry(0.95, 0), wire, head).scale.set(0.85, 0.65, 1.7);
        [-1, 1].forEach((sd) => mesh(new THREE.BoxGeometry(0.12, 0.12, 0.3), glow(0xff5f8f, 4), head, sd * 0.35, 0.2, 0.9));
        return { neck, head, pos: new THREE.Vector3(), lunge: 0 };
      });
      scene.add(g);
      return { g, heart, heads, mat: core, eyeMat: wire, shardMat: core };
    },
    init(e) {
      initBoss(e, 'Renderer of Gridline');
      e.tele = fx.telegraph(2.2, 0xff3060); e.cageTele = fx.telegraph(3.2, 0x5fa8ff);
      e.cage = [];
      e.onIntro = () => say('KERN: The Raster Hydra. Three heads, one core. Hit the core while a head is stuck after biting.');
    },
    dispose(e) { e.tele.dispose(); e.cageTele.dispose(); clearCage(e); },
    onHit(e, h) {
      if (e.state === 'dying') return 'none';
      exposedMult(e, h);
      phaseCheck(e, h, 0.55, () => { PF.hud.banner('RECOMPILING', 'The Hydra builds cages now', 1.8); say('KERN: Wire cages! In VECTOR, dash straight through the bars.'); });
      return null;
    },
    onDie(e) { B.startDying(e); e.tele.hide(); e.cageTele.hide(); clearCage(e); },
    update(e, dt, { d, toP }) {
      const p = P();
      e.pos.y = e.groundY;
      if (e.state !== 'dying') B.pushPlayerOut(e);
      if (common(e, dt)) return;
      if (e.state !== 'bite') e.facing = dampAngle(e.facing, toP, 1.5, dt);
      switch (e.state) {
        case 'idle':
          if (e.t > 1.0 * wd(e)) {
            const next = pick(e, [['bite', 'laser', 'bite', 'sweep'], ['cage', 'bite', 'laser', 'sweep', 'cage', 'bite']]);
            set(e, next); e.shotN = 0;
            if (next === 'bite') { e.head = e.model.heads.reduce((best, hd, i) => (hd.pos.distanceTo(p.pos) < e.model.heads[best].pos.distanceTo(p.pos) ? i : best), 0); e.target = { x: p.pos.x, z: p.pos.z }; sfx('telegraph', 0.8 * wd(e)); }
          }
          break;
        case 'bite': {
          const W = 0.85 * wd(e);
          if (e.t < W - 0.3) { e.target.x = p.pos.x; e.target.z = p.pos.z; }
          e.tele.show(e.target.x, e.groundY, e.target.z, clamp(e.t / W, 0, 1));
          if (e.t >= W) {
            e.tele.hide(); sfx('heavySwing'); fx.presets.slam(e.target.x, e.target.z, 2.2); cam.shake(0.35);
            const dd = Math.hypot(p.pos.x - e.target.x, p.pos.z - e.target.z);
            B.hitPlayerIf(dd < 2.6 && p.pos.y < e.groundY + 1.5, e, 22, (p.pos.x - e.pos.x) / (d || 1), (p.pos.z - e.pos.z) / (d || 1), 8, 5);
            set(e, 'recover'); e.recoverDur = 1.4;
          }
          break;
        }
        case 'laser': {
          const n = Math.floor((e.t - 0.6) / 0.22);
          if (e.t > 0.6 && n >= e.shotN && e.shotN < 9) {
            const hd = e.model.heads[e.shotN % 3];
            const o = hd.pos, dx = p.pos.x - o.x, dy = p.pos.y + 1.1 - o.y, dz = p.pos.z - o.z, L = Math.hypot(dx, dy, dz) || 1;
            E.shoot(o.x, o.y, o.z, dx / L * 14, dy / L * 14, dz / L * 14, { dmg: 9, owner: e, color: 0x5fa8ff, size: 0.3 });
            sfx('dash'); e.shotN++;
          }
          if (e.t > 3) set(e, 'idle');
          break;
        }
        case 'sweep':
          if (e.t > 0.7 && e.shotN < 2 && e.t > 0.7 + e.shotN * 0.7) {
            for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + e.shotN * 0.17; E.shoot(e.pos.x + Math.sin(a) * 3, e.groundY + 0.9, e.pos.z + Math.cos(a) * 3, Math.sin(a) * 9, 0, Math.cos(a) * 9, { dmg: 10, owner: e, color: 0xff5f8f, size: 0.32, life: 2.6 }); }
            sfx('lensShift'); e.shotN++;
            if (!e.sweepHint) { e.sweepHint = true; PF.hud.hint('Jump or dodge through the ring!', 2); }
          }
          if (e.t > 2.4) set(e, 'idle');
          break;
        case 'cage': {
          if (e.t < 0.05 && !e.cage.length) buildCage(e, p.pos.x, p.pos.y, p.pos.z);
          const k = clamp(e.t / (2.4 * wd(e)), 0, 1);
          e.cageTele.show(e.cageAt.x, e.cageAt.y, e.cageAt.z, k);
          if (k >= 1) {
            const dd = Math.hypot(p.pos.x - e.cageAt.x, p.pos.z - e.cageAt.z);
            fx.presets.parry(e.cageAt.x, e.cageAt.y + 1, e.cageAt.z); sfx('crit'); cam.shake(0.4);
            B.hitPlayerIf(dd < 3.0, e, 26, 0, 1, 2, 8);
            clearCage(e); e.cageTele.hide();
            set(e, 'recover'); e.recoverDur = 1.0;
          }
          break;
        }
      }
    },
    animate(e, dt, t) {
      const m = e.model;
      m.g.position.y = e.groundY + (e.state === 'intro' ? -4 * (1 - easeOut(clamp(e.t / 2.2, 0, 1))) : 0);
      m.g.rotation.y = 0;
      m.heart.rotation.y = t * 0.8;
      m.heart.material.emissiveIntensity = e.flash > 0 ? 4 : e.state === 'recover' || e.state === 'stagger' ? 3 + Math.sin(t * 12) : 1.2;
      m.heads.forEach((hd, i) => {
        const a = e.facing + (i - 1) * 0.9;
        let hx = Math.sin(a) * 3.4, hy = 4.4 + Math.sin(t * 1.7 + i * 2) * 0.35, hz = Math.cos(a) * 3.4;
        if (e.state === 'bite' && e.head === i && e.target) {
          const k = clamp(e.t / (0.85 * wd(e)), 0, 1);
          const kk = k < 0.7 ? -0.25 * k : easeOut((k - 0.7) / 0.3);
          hx = lerp(hx, e.target.x - e.pos.x, kk); hz = lerp(hz, e.target.z - e.pos.z, kk); hy = lerp(hy, 0.9, kk);
        } else if (e.state === 'recover' && e.head === i && e.target) { hx = e.target.x - e.pos.x; hz = e.target.z - e.pos.z; hy = 0.9 + e.t * 0.5; }
        hd.head.position.set(hx, hy, hz);
        hd.head.lookAt(m.g.position.x + hx * 2, m.g.position.y + hy - 0.5, m.g.position.z + hz * 2);
        hd.neck.forEach((n, j) => { const k = (j + 1) / 5; n.position.set(hx * k, 2.4 + (hy - 2.4) * k + Math.sin(k * Math.PI) * 0.6, hz * k); });
        hd.pos.set(e.pos.x + hx, e.groundY + hy, e.pos.z + hz);
      });
    },
  });
  function buildCage(e, x, y, z) {
    e.cageAt = { x, y, z };
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; e.cage.push(world.box(x + Math.sin(a) * 3.2, y, z + Math.cos(a) * 3.2, 0.5, 3, 0.5, { wire: true, edges: false })); }
    sfx('door');
  }
  function clearCage(e) { (e.cage || []).forEach((b) => world.remove(b)); e.cage = []; }

  /* =================== THE ORIGAMIST =================== */
  E.register('origamist', {
    T: { name: 'THE ORIGAMIST', hp: 850, R: 1.5, H: 3.8, poise: 220, color: 0xffb84d, knockRes: 0, drops: 0 },
    boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const paper = std(0xfff6e0, { emissive: 0xffb84d, emissiveIntensity: 0.15, side: THREE.DoubleSide, roughness: 0.9 });
      const ink = std(0x2a2033);
      // paper sorceress: layered folded robe, crane-wing arms, beaked head and hat, pleated fan halo
      const accent = std(0xff9a3c, { emissive: 0xff6a1a, emissiveIntensity: 0.12, side: THREE.DoubleSide, roughness: 0.85 });
      [[1.45, 1.7, 0.85, 6, paper, 0], [1.15, 1.5, 1.6, 6, accent, Math.PI / 6], [0.85, 1.3, 2.3, 6, paper, 0]].forEach(([r, h, y, n, m, rot]) => { const c = mesh(new THREE.ConeGeometry(r, h, n, 1, true), m, inner, 0, y, 0); c.rotation.y = rot; });
      const bodice = mesh(new THREE.OctahedronGeometry(0.62, 0), paper, inner, 0, 3.0, 0); bodice.scale.set(1, 1.2, 0.7);
      // wings: two folded triangles each side, like a crane mid-beat
      const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.lineTo(2.4, 0.9); wingShape.lineTo(1.7, -0.35); wingShape.lineTo(0, 0);
      const wingGeo = new THREE.ShapeGeometry(wingShape);
      [-1, 1].forEach((sd) => {
        const w1 = mesh(wingGeo, paper, inner, 0.35 * sd, 3.15, -0.05); w1.scale.set(sd, 1, 1); w1.rotation.set(0.25, sd * 0.35, sd * 0.15);
        const w2 = mesh(wingGeo, accent, inner, 0.35 * sd, 3.05, -0.1); w2.scale.set(sd * 0.75, 0.8, 1); w2.rotation.set(-0.35, sd * 0.6, sd * -0.1);
      });
      const head = mesh(new THREE.OctahedronGeometry(0.42, 0), paper, inner, 0, 3.85, 0); head.scale.set(0.8, 1.1, 0.9);
      const beak = mesh(new THREE.ConeGeometry(0.12, 0.7, 4), accent, inner, 0, 3.85, 0.55); beak.rotation.x = Math.PI / 2;
      mesh(new THREE.ConeGeometry(0.62, 1.5, 4), ink, inner, 0, 4.75, -0.05).rotation.set(-0.15, Math.PI / 4, 0);
      const eye = mesh(new THREE.BoxGeometry(0.46, 0.07, 0.07), glow(0xff5f8f, 4), inner, 0, 3.92, 0.33);
      // pleated fan halo behind the head
      const fan = new THREE.Group(); fan.position.set(0, 3.9, -0.45); inner.add(fan);
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + ((i + 0.5) / 9) * Math.PI; const blade = mesh(new THREE.PlaneGeometry(0.32, 1.6), i % 2 ? paper : accent, fan, Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0); blade.rotation.z = -a; blade.rotation.y = i % 2 ? 0.25 : -0.25; }
      // floating sheets get a centre crease
      const sheetGeo = new THREE.PlaneGeometry(0.9, 1.2, 2, 1); { const pa = sheetGeo.attributes.position; for (let k = 0; k < pa.count; k++) if (Math.abs(pa.getX(k)) < 0.01) pa.setZ(k, 0.18); sheetGeo.computeVertexNormals(); }
      const sheets = [0, 1, 2, 3].map((i) => mesh(sheetGeo, i % 2 ? accent : paper, g));
      scene.add(g);
      return { g, inner, head, sheets, mat: paper, eyeMat: eye.material, shardMat: ink };
    },
    init(e) {
      initBoss(e, 'Renderer of Foldwood');
      e.center = { x: e.pos.x, z: e.pos.z }; e.walls = []; e.wallT = 0;
      e.teles = [0, 1, 2, 3, 4, 5, 6].map(() => fx.telegraph(1.6, 0xff3060));
      e.onIntro = () => say('KERN: The Origamist folds the world around her. Her gusts throw you off the edge: in PAPER, hold jump to glide back.');
    },
    dispose(e) { e.teles.forEach((t) => t.dispose()); clearWalls(e); },
    onHit(e, h) {
      if (e.state === 'dying' || e.state === 'blink') return 'none';
      exposedMult(e, h);
      phaseCheck(e, h, 0.55, () => { PF.hud.banner('FOLD', 'She hides behind paper walls', 1.8); say('KERN: Slit walls. Fold yourself flat in PAPER and walk right through.'); });
      return null;
    },
    onDie(e) { B.startDying(e); e.teles.forEach((t) => t.hide()); clearWalls(e); },
    update(e, dt, { d, toP }) {
      const p = P();
      e.pos.y = e.groundY;
      if (e.wallT > 0) { e.wallT -= dt; if (e.wallT <= 0) clearWalls(e); }
      if (e.state !== 'dying') B.pushPlayerOut(e);
      if (common(e, dt)) return;
      e.facing = dampAngle(e.facing, toP, 4, dt);
      switch (e.state) {
        case 'idle':
          if (e.t > 1.0 * wd(e)) { set(e, pick(e, [['cranes', 'sheet', 'blink', 'gust', 'cranes', 'sheet'], ['walls', 'cranes', 'sheet', 'gust', 'blink', 'cranes']])); e.fired = 0; }
          break;
        case 'cranes':
          if (e.t > 0.6 && !e.fired) {
            e.fired = 1;
            const n = e.phase === 2 ? 7 : 5;
            for (let i = 0; i < n; i++) { const a = e.facing + (i - (n - 1) / 2) * 0.45; E.shoot(e.pos.x + Math.sin(a), e.groundY + 3, e.pos.z + Math.cos(a), Math.sin(a) * 6, 4, Math.cos(a) * 6, { dmg: 9, owner: e, color: 0xffb84d, homing: 1.1, life: 5, size: 0.3 }); }
            sfx('heavySwing');
            if (!e.craneHint) { e.craneHint = true; PF.hud.hint('Parry the cranes to send them back!', 2); }
          }
          if (e.t > 1.6) set(e, 'idle');
          break;
        case 'sheet': {
          const W = 1.1 * wd(e);
          if (e.t < 0.05) e.line = { ax: e.pos.x, az: e.pos.z, dx: Math.sin(toP), dz: Math.cos(toP) };
          const L = e.line;
          e.teles.forEach((tl, i) => tl.show(L.ax + L.dx * (2 + i * 2.2), e.groundY, L.az + L.dz * (2 + i * 2.2), clamp(e.t / W, 0, 1)));
          if (e.t >= W) {
            e.teles.forEach((tl, i) => { tl.hide(); fx.presets.dust(L.ax + L.dx * (2 + i * 2.2), e.groundY, L.az + L.dz * (2 + i * 2.2), 5, 1); });
            sfx('slam'); cam.shake(0.4);
            const rx = p.pos.x - L.ax, rz = p.pos.z - L.az, along = rx * L.dx + rz * L.dz, perp = Math.abs(rx * L.dz - rz * L.dx);
            B.hitPlayerIf(along > 1 && along < 16.5 && perp < 1.7 && p.pos.y < e.groundY + 1.2, e, 22, L.dz, -L.dx, 6, 6);
            set(e, 'recover'); e.recoverDur = 1.3;
          }
          break;
        }
        case 'gust': {
          if (e.t < 1.0 * wd(e)) { if (Math.random() < 0.6) { const a = Math.random() * 6.28, r = 8; fx.emit('spark', { x: e.pos.x + Math.cos(a) * r, y: e.groundY + 1 + Math.random() * 2, z: e.pos.z + Math.sin(a) * r, vx: -Math.cos(a) * 9, vz: -Math.sin(a) * 9, life: 0.8, size: 0.07, color: 0xfff6e0, stretch: 4, drag: 0 }); } }
          else if (!e.gusted) {
            e.gusted = true; sfx('dash'); sfx('slam'); cam.shake(0.3);
            if (p.iframes <= 0 && PF.player.alive && d < 16) {
              const nx = (p.pos.x - e.pos.x) / (d || 1), nz = (p.pos.z - e.pos.z) / (d || 1);
              p.vel.x = nx * 17; p.vel.z = nz * 17; p.vel.y = 8; p.grounded = false; p.state = 'air'; p.t = 0;
              if (!e.gustHint) { e.gustHint = true; PF.hud.hint('Hold {jump} in PAPER to glide back', 3); }
            }
            ring(e, 14, 0xfff6e0);
          }
          if (e.t > 1.8) { e.gusted = false; set(e, 'idle'); }
          break;
        }
        case 'walls':
          if (e.t < 0.05) { buildWalls(e); }
          if (e.t > 0.8) set(e, 'cranes');
          break;
        case 'blink':
          if (e.t > 0.45 && !e.moved) {
            e.moved = true;
            const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 6;
            e.pos.x = e.center.x + Math.sin(a) * r; e.pos.z = e.center.z + Math.cos(a) * r; e.prev.copy(e.pos);
            fx.presets.spawnPillar(e.pos.x, e.pos.z, 0xffb84d);
          }
          if (e.t > 0.9) { e.moved = false; clearWalls(e); set(e, 'idle'); }
          break;
      }
    },
    animate(e, dt, t) {
      const m = e.model, s = e.state;
      let sc = 1;
      if (s === 'intro') sc = easeOut(clamp(e.t / 2.2, 0.01, 1));
      if (s === 'blink') sc = e.t < 0.45 ? 1 - e.t / 0.45 : (e.t - 0.45) / 0.45;
      m.inner.scale.set(Math.max(0.02, sc), 1, Math.max(0.02, sc));
      m.g.position.y = e.groundY + 0.3 + Math.sin(t * 1.5) * 0.15;
      m.inner.rotation.z = s === 'gust' ? Math.sin(t * 20) * 0.05 : 0;
      m.sheets.forEach((sh, i) => { const a = t * 1.2 + (i * Math.PI) / 2; sh.position.set(Math.sin(a) * 2, 2.2 + Math.sin(t * 2 + i) * 0.4, Math.cos(a) * 2); sh.rotation.set(Math.sin(t + i) * 0.4, -a, 0); sh.visible = sc > 0.3; });
      m.mat.emissiveIntensity = e.flash > 0 ? 1.5 : s === 'recover' || s === 'stagger' ? 0.6 + Math.sin(t * 10) * 0.2 : 0.15;
    },
  });
  function buildWalls(e) {
    clearWalls(e);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, r = 3.6;
      const b = world.box(e.pos.x + Math.sin(a) * r, e.groundY, e.pos.z + Math.cos(a) * r, 2.9, 3.2, 0.3, { slit: true });
      b.mesh.rotation.y = a; // visual only: collision box stays axis-aligned and is widened below
      const diag = i % 2 === 1;
      const w = diag ? 2.0 : Math.abs(Math.sin(a)) > 0.7 ? 0.3 : 2.9, dd = diag ? 2.0 : Math.abs(Math.sin(a)) > 0.7 ? 2.9 : 0.3;
      b.min.x = b.mesh.position.x - w / 2; b.max.x = b.mesh.position.x + w / 2; b.min.z = b.mesh.position.z - dd / 2; b.max.z = b.mesh.position.z + dd / 2;
      e.walls.push(b);
    }
    e.wallT = 9; sfx('door');
  }
  function clearWalls(e) { (e.walls || []).forEach((b) => world.remove(b)); e.walls = []; e.wallT = 0; }

  /* =================== REEL BARON =================== */
  E.register('baron', {
    T: { name: 'REEL BARON', hp: 1000, R: 2.0, H: 4.4, poise: 260, color: 0xd9c8a0, knockRes: 0, drops: 0 },
    boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4, emissive: 0xd9c8a0, emissiveIntensity: 0 });
      const grey = std(0x3a3a3a, { roughness: 0.5 });
      const white = std(0xf6f0e0, { flatShading: false });
      mesh(new THREE.SphereGeometry(1.35, 20, 14), black, inner, 0, 1.7, 0);
      const head = new THREE.Group(); head.position.y = 3.3; inner.add(head);
      mesh(new THREE.BoxGeometry(1.7, 1.15, 1.4), grey, head);
      const lens = mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.5, 16), glow(0xfff2c0, 3), head, 0, 0, 0.85); lens.rotation.x = Math.PI / 2;
      const reels = [-0.5, 0.5].map((x) => { const r = new THREE.Group(); r.position.set(x, 0.95, 0); head.add(r); mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 20), black, r); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 6), grey, r).rotation.x = Math.PI / 2; return r; });
      const hands = [-1, 1].map((sd) => mesh(new THREE.SphereGeometry(0.42, 12, 10), white, inner, sd * 1.6, 1.9, 0.3));
      [-1, 1].forEach((sd) => { const f = mesh(new THREE.SphereGeometry(0.45, 12, 8), black, inner, sd * 0.6, 0.25, 0.25); f.scale.set(1, 0.6, 1.6); });
      mesh(new THREE.OctahedronGeometry(0.3, 0), std(0xe84a4a), inner, 0, 2.75, 1.15).scale.set(1.6, 0.8, 0.5);
      scene.add(g);
      return { g, inner, head, reels, hands, lens, mat: black, eyeMat: lens.material, shardMat: grey };
    },
    init(e) {
      initBoss(e, 'Renderer of Inkwell Studio');
      e.tele = fx.telegraph(4.2, 0xff3060); e.bombs = [];
      e.onIntro = () => say('KERN: The Reel Baron! Jump his shockwaves. If he takes to the gantry, bounce up after him in TOON.');
    },
    dispose(e) { e.tele.dispose(); e.bombs.forEach((b) => b.tl.dispose()); e.bombs = []; },
    onHit(e, h) {
      if (e.state === 'dying') return 'none';
      exposedMult(e, h);
      phaseCheck(e, h, 0.6, () => { e.intermission = true; });
      if (e.state === 'gantry') e.gantryDmg = (e.gantryDmg || 0) + h.dmg;
      return null;
    },
    onDie(e) { B.startDying(e); e.tele.hide(); },
    update(e, dt, { d, toP }) {
      const p = P();
      updateBombs(e, dt);
      if (e.state === 'dying') { e.pos.y = damp(e.pos.y, e.groundY, 4, dt); B.dyingUpdate(e, dt); return; }
      if (e.state !== 'hop' && e.state !== 'gantry') { e.pos.y = e.groundY; B.pushPlayerOut(e); }
      if (common(e, dt)) return;
      e.facing = dampAngle(e.facing, toP, 4, dt);
      switch (e.state) {
        case 'idle':
          if (e.intermission) { e.intermission = false; set(e, 'gantry'); PF.hud.banner('INTERMISSION', 'The Baron takes the gantry', 2); sfx('fanfare'); e.home = { x: e.pos.x, z: e.pos.z }; break; }
          if (e.t > 1.0 * wd(e)) { set(e, pick(e, [['hop', 'bombs', 'hop', 'toons'], ['hop', 'bombs', 'bombs', 'hop', 'toons']])); e.fired = 0; }
          break;
        case 'hop': {
          const crouch = 0.45 * wd(e), air = 1.2 * wd(e);
          if (e.t < crouch) e.target = { x: p.pos.x, z: p.pos.z };
          else if (e.t < crouch + air) {
            const k = (e.t - crouch) / air;
            if (k < 0.7) { e.target.x = damp(e.target.x, p.pos.x, 3, dt); e.target.z = damp(e.target.z, p.pos.z, 3, dt); }
            e.pos.x = damp(e.pos.x, e.target.x, 3, dt); e.pos.z = damp(e.pos.z, e.target.z, 3, dt);
            e.pos.y = e.groundY + Math.sin(k * Math.PI) * 8;
            e.tele.show(e.target.x, e.groundY, e.target.z, k);
          } else if (!e.wave) {
            e.pos.y = e.groundY; e.tele.hide();
            fx.presets.slam(e.pos.x, e.pos.z, 4.2); sfx('slam'); cam.shake(0.6);
            const dd = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
            B.hitPlayerIf(dd < 4.4 && p.pos.y < e.groundY + 1.2, e, 22, (p.pos.x - e.pos.x) / (dd || 1), (p.pos.z - e.pos.z) / (dd || 1), 10, 7);
            e.wave = { r: 2, hit: false };
            fx.ring(e.pos.x, e.groundY + 0.15, e.pos.z, { color: 0xd9c8a0, from: 2, to: 15, life: 1.0 });
          } else {
            const w = e.wave; w.r += dt * 13;
            const dd = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
            if (!w.hit && Math.abs(dd - w.r) < 0.7 && p.pos.y < e.groundY + 0.7) { w.hit = true; B.hitPlayerIf(true, e, 12, (p.pos.x - e.pos.x) / (dd || 1), (p.pos.z - e.pos.z) / (dd || 1), 6, 6); }
            if (w.r > 15) { e.wave = null; set(e, 'recover'); e.recoverDur = 1.4; }
          }
          break;
        }
        case 'bombs':
          if (e.t > 0.5 && e.fired < 4 && e.t > 0.5 + e.fired * 0.3) { lob(e, p.pos.x + (Math.random() - 0.5) * 6 * (e.fired ? 1 : 0), p.pos.y, p.pos.z + (Math.random() - 0.5) * 6 * (e.fired ? 1 : 0)); e.fired++; }
          if (e.t > 2.6) set(e, 'idle');
          break;
        case 'toons':
          if (e.t > 0.7 && !e.fired) { e.fired = 1; [-1, 1].forEach((sd) => E.spawn('toon', e.pos.x + Math.sin(e.facing + sd * 1.2) * 5, e.pos.z + Math.cos(e.facing + sd * 1.2) * 5, e.groundY, { enc: 'boss' })); }
          if (e.t > 1.4) set(e, 'idle');
          break;
        case 'gantry': {
          // float above the stage; reachable from the 4.2m pillars (Bounce + ledge grab)
          e.pos.x = damp(e.pos.x, e.home.x, 2, dt); e.pos.z = damp(e.pos.z, e.home.z, 2, dt);
          e.pos.y = damp(e.pos.y, e.groundY + 4.4, 2, dt);
          if (e.t > 1.5 && (e.fired = e.fired || 0) < 20 && e.t > 1.5 + e.fired * 2.0) { lob(e, p.pos.x, p.pos.y, p.pos.z); e.fired++; }
          if (e.t > 16 || (e.gantryDmg || 0) > e.maxHp * 0.15) { e.gantryDmg = 0; e.phase = 2; set(e, 'recover'); e.recoverDur = 1.2; e.pos.y = e.groundY; fx.presets.slam(e.pos.x, e.pos.z, 4); sfx('slam'); }
          break;
        }
      }
    },
    animate(e, dt, t) {
      const m = e.model, s = e.state;
      m.g.position.y = e.pos.y + (s === 'intro' ? -5 * (1 - easeOut(clamp(e.t / 2.2, 0, 1))) : 0);
      m.reels.forEach((r, i) => (r.rotation.z += dt * (s === 'bombs' || s === 'gantry' ? 12 : 4) * (i ? -1 : 1)));
      const sq = s === 'hop' && e.t < 0.45 ? 0.25 : s === 'recover' ? Math.max(0, 0.2 - e.t * 0.3) : 0;
      m.inner.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
      m.inner.rotation.z = Math.sin(t * 6) * 0.05;
      m.hands.forEach((h, i) => (h.position.y = 1.9 + Math.sin(t * 6 + i * 3) * 0.25 + (s === 'bombs' ? 1.2 : 0)));
      if (e.flash > 0) { m.mat.emissive.setRGB(1, 1, 1); m.mat.emissiveIntensity = 1.5; } else m.mat.emissiveIntensity = damp(m.mat.emissiveIntensity, s === 'recover' || s === 'stagger' ? 0.4 : 0, 8, dt);
    },
  });
  function lob(e, tx, ty, tz) {
    const ox = e.pos.x, oy = e.pos.y + 4.3, oz = e.pos.z, T = 1.15, g = 20;
    const gy = world.groundAt(tx, tz, 0.3, ty + 0.5);
    const landY = gy > -1e8 ? gy : ty;
    const tl = fx.telegraph(2.4, 0xff3060);
    const s = E.shoot(ox, oy, oz, (tx - ox) / T, (landY - oy) / T + 0.5 * g * T, (tz - oz) / T, {
      dmg: 12, owner: e, color: 0xd9c8a0, size: 0.45, life: 3, noWorld: true,
      onUpdate: (sh, sdt) => { if (!sh.reflected) sh.vy -= g * sdt; if (!sh.reflected && sh.y <= landY + 0.2 && sh.vy < 0) { sh.life = 0; boom(e, sh.x, landY, sh.z); } },
    });
    e.bombs.push({ s, tl, x: tx, y: landY, z: tz, t: 0 });
    sfx('heavySwing');
  }
  function boom(e, x, y, z) {
    const p = P();
    fx.presets.slam(x, z, 2.4); sfx('slam'); cam.shake(0.3);
    fx.presets.shatter(x, y + 0.5, z, 0x141414, 10, 0.8);
    const dd = Math.hypot(p.pos.x - x, p.pos.z - z);
    B.hitPlayerIf(dd < 2.6 && Math.abs(p.pos.y - y) < 1.5, e, 14, (p.pos.x - x) / (dd || 1), (p.pos.z - z) / (dd || 1), 7, 6);
  }
  function updateBombs(e, dt) {
    for (let i = e.bombs.length - 1; i >= 0; i--) {
      const b = e.bombs[i]; b.t += dt;
      b.tl.show(b.x, b.y, b.z, clamp(b.t / 1.15, 0, 1));
      if (!E.shots.includes(b.s) || b.t > 3) { b.tl.dispose(); e.bombs.splice(i, 1); }
    }
  }
})();
