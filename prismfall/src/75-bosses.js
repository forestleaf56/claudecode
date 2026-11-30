/* ==========================================================================
   BOSSES (Renderers). Registered as custom enemy types so lock-on, hit
   checks, parries and reflected shots all work unchanged.
   POST: Boot Sector. Slams, a jumpable arm sweep, parry-able beep volleys,
         summons in safe mode (phase 2).
   SPRITE KING: Cartridge Coast. Billboarded voxel sprite with a palette
         shield that only breaks in the matching lens, boomerang crown,
         stomp shockwave, falling floor tiles.
   ========================================================================== */
PF.bosses = (() => {
  const { fx, cam, world } = PF;
  const E = PF.enemies;
  const scene = PF.R.scene;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  const say = (...l) => PF.dialog && PF.dialog.say(l);
  let active = null;
  const P = () => PF.player.P;

  /* ---------- shared helpers ---------- */
  function hitPlayerIf(cond, e, dmg, nx, nz, knock = 8, launch = 6) {
    if (!cond || !PF.player.alive) return null;
    return E.resolveHitOnPlayer(e, Math.round(dmg * PF.game.difficulty().dmg), nx, nz, knock, launch);
  }
  function pushPlayerOut(e) {
    const p = P().pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz), min = e.R + 0.42;
    if (d < min && d > 0.001 && p.y < e.pos.y + e.H) { p.x = e.pos.x + (dx / d) * min; p.z = e.pos.z + (dz / d) * min; }
  }
  function dyingUpdate(e, dt, dur = 2.4) {
    if (Math.random() < 0.35) {
      const r = () => (Math.random() - 0.5) * e.R * 2;
      fx.presets.hit(e.pos.x + r(), e.pos.y + Math.random() * e.H, e.pos.z + r(), Math.random() - 0.5, Math.random() - 0.5, 1.2, e.T.color);
      sfx('hit', 1.2); cam.shake(0.15);
    }
    if (e.t >= dur) {
      if (e.C.dispose) e.C.dispose(e);
      E.finalize(e, false);
      fx.presets.shatter(e.pos.x, e.pos.y + e.H * 0.5, e.pos.z, e.T.color, 50, 3);
      fx.flash(0.8); cam.shake(0.9); PF.game.slowmo(0.2, 1.2);
      sfx('crit'); sfx('shatter');
      active = null;
      PF.hud.bossBar(null);
      PF.events.emit('bossDefeated', e.type);
    }
  }
  function startDying(e) {
    E.setState(e, 'dying');
    PF.game.slowmo(0.3, 1.5);
    say('KERN: Renderer signal collapsing…');
    PF.enemies.killWhere((m) => m.enc === 'boss');
  }

  /* =======================================================================
     POST: Power-On Self Test golem
     ======================================================================= */
  const postT = { name: 'POST', hp: 720, R: 2.0, H: 5.4, poise: 220, color: 0xf2a07b, knockRes: 0, drops: 0, scale: 1 };
  E.register('post', {
    T: postT, boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group();
      const stone = new THREE.MeshStandardMaterial({ color: 0x6b6688, roughness: 0.7, metalness: 0.15, emissive: 0xf2a07b, emissiveIntensity: 0.05, flatShading: true });
      const dark = new THREE.MeshStandardMaterial({ color: 0x2a2740, roughness: 0.6 });
      const eye = PF.R.mats.glow(0xf2a07b, 4);
      const coreMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf2a07b, emissiveIntensity: 1.2, flatShading: true });
      // BIOS golem: bevelled chassis, CRT head with a pixel face, vents, pistons, exposed core
      const B = (w, h, d, m, x, y, z, parent = g) => { const o = new THREE.Mesh(PF.world.bevelBox(w, h, d, Math.min(0.14, Math.min(w, h, d) * 0.2)), m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
      const C = (rt, rb, h, m, x, y, z, parent = g, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
      const body = new THREE.Group(); g.add(body);
      const legs = [-0.8, 0.8].map((x) => {
        const thigh = B(0.9, 1.0, 0.9, dark, x, 1.45, 0, body);
        B(1.05, 0.95, 1.1, stone, x, 0.6, 0.02, body);
        B(1.25, 0.34, 1.7, dark, x, 0.17, 0.22, body);
        C(0.32, 0.32, 0.5, dark, x, 1.05, 0.5, body).rotation.x = Math.PI / 2;
        return thigh;
      });
      B(2.1, 0.6, 1.35, dark, 0, 2.05, 0, body);
      const torso = B(2.8, 2.3, 1.7, stone, 0, 3.15, 0, body);
      B(2.95, 0.16, 1.85, eye, 0, 2.0, 0, body);
      [-0.75, 0.75].forEach((x) => B(1.15, 0.85, 0.28, stone, x, 3.75, 0.92, body));
      for (let i = 0; i < 4; i++) B(0.7, 0.07, 0.12, dark, -0.85, 2.55 + i * 0.16, 0.88, body), B(0.7, 0.07, 0.12, dark, 0.85, 2.55 + i * 0.16, 0.88, body);
      const grille = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.09, 8, 24), dark); grille.position.set(0, 3.25, 0.88); body.add(grille);
      [-0.7, 0.7].forEach((x) => { C(0.22, 0.28, 1.3, dark, x, 4.5, -0.75, body); C(0.2, 0.2, 0.12, eye, x, 5.18, -0.75, body); });
      const head = new THREE.Group(); head.position.set(0, 4.75, 0); body.add(head);
      B(1.55, 1.15, 1.3, stone, 0, 0.02, 0, head);
      B(1.75, 0.22, 1.35, dark, 0, -0.55, 0, head);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.75), eye); screen.position.set(0, 0.04, 0.66); head.add(screen);
      // pixel face on the screen: two eyes and a flat mouth, drawn in dark blocks
      [[-0.28, 0.14, 0.18, 0.16], [0.28, 0.14, 0.18, 0.16], [0, -0.18, 0.56, 0.08]].forEach(([x, y, w, h]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), dark); f.position.set(x, 0.04 + y, 0.675); head.add(f); });
      C(0.03, 0.03, 0.7, dark, 0.5, 0.9, -0.2, head, 6);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), eye); tip.position.set(0.5, 1.28, -0.2); head.add(tip);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat); core.position.set(0, 3.25, 0.95); body.add(core);
      const arms = [-1, 1].map((sd) => {
        const pivot = new THREE.Group(); pivot.position.set(sd * 1.75, 4.0, 0); body.add(pivot);
        const sh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), dark); sh.castShadow = true; pivot.add(sh);
        B(0.82, 1.25, 0.82, stone, 0, -0.85, 0, pivot);
        C(0.2, 0.2, 0.6, dark, 0, -1.55, 0, pivot, 10);
        const fist = B(1.35, 1.35, 1.35, dark, 0, -2.15, 0.1, pivot);
        B(1.42, 0.12, 1.42, eye, 0, -1.6, 0.1, pivot);
        [-0.36, 0, 0.36].forEach((x) => B(0.26, 0.3, 0.2, stone, x, -2.55, 0.72, pivot));
        return { pivot, fist };
      });
      const rings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * 0.5, 0.04, 6, 64), PF.R.mats.glow([0xf2a07b, 0xffd88a, 0xff5f8f][i], 2)); r.position.y = 3; g.add(r); return r; });
      scene.add(g);
      return { g, body, legs, torso, head, core, coreMat, arms, rings, stone, eye, mat: stone, eyeMat: eye, shardMat: dark };
    },
    init(e) {
      e.state = 'intro'; e.t = 0; e.phase = 1; e.cycle = 0; e.minions = 0;
      e.groundY = e.pos.y;
      e.tele = fx.telegraph(3.2, 0xff3060);
      e.tele2 = fx.telegraph(10, 0xff3060);
      active = e;
      PF.hud.bossBar(e, 'Power-On Self Test · Renderer of the Boot Sector');
    },
    dispose(e) { e.tele.dispose(); e.tele2.dispose(); },
    onHit(e, h) {
      if (e.state === 'dying') return 'none';
      const exposed = e.state === 'recover' || e.state === 'stagger';
      h.dmg = Math.round(h.dmg * (exposed ? 1.5 : 0.7));
      if (e.phase === 1 && e.hp - h.dmg <= e.maxHp * 0.5) {
        e.phase = 2; e.nextSummon = true;
        PF.hud.banner('SAFE MODE', 'POST is rerouting power', 1.8);
        say('KERN: It is failing its own self-test. Careful, safe mode makes it faster.');
      }
      return null;
    },
    onStagger(e) { e.tele.hide(); e.tele2.hide(); },
    onDie(e) { startDying(e); e.tele.hide(); e.tele2.hide(); },
    update(e, dt, { d, toP, nx, nz }) {
      const p = P();
      const fast = e.phase === 2 ? 0.8 : 1;
      const wd = PF.game.difficulty().windup * fast;
      e.pos.y = e.groundY;
      if (e.state === 'dying') { dyingUpdate(e, dt); return; }
      pushPlayerOut(e);
      switch (e.state) {
        case 'intro':
          if (e.t > 2.6) { E.setState(e, 'idle'); say('KERN: That is POST, the self-test routine. It thinks you are the fault. Watch its fists and the floor.'); }
          break;
        case 'idle': {
          e.facing = dampAngle(e.facing, toP, 3, dt);
          if (d > 7) { e.pos.x += nx * 2.2 * dt; e.pos.z += nz * 2.2 * dt; world.pushOut(e.pos, e.R, e.H, true); }
          if (e.t > 1.1 * fast) {
            const p1 = ['slam', 'beep', 'slam', 'sweep'];
            const p2 = ['slam3', 'beep', 'sweep', 'slam', 'beep2'];
            let next = (e.phase === 1 ? p1 : p2)[e.cycle++ % (e.phase === 1 ? p1 : p2).length];
            if (e.nextSummon && E.list.filter((m) => m.alive && m.enc === 'boss').length < 2) { next = 'summon'; e.nextSummon = false; }
            else if (e.phase === 2 && e.cycle % 6 === 0) e.nextSummon = true;
            E.setState(e, next);
            e.slams = next === 'slam3' ? 3 : 1;
            e.target = { x: p.pos.x, z: p.pos.z };
            sfx('telegraph', 0.9 * wd);
          }
          break;
        }
        case 'slam': case 'slam3': {
          const W = (e.state === 'slam3' ? 0.75 : 1.0) * wd;
          if (e.t < W - 0.35) { e.target.x = p.pos.x; e.target.z = p.pos.z; e.facing = dampAngle(e.facing, toP, 6, dt); }
          e.tele.show(e.target.x, e.groundY, e.target.z, clamp(e.t / W, 0, 1));
          if (e.t >= W) {
            e.tele.hide();
            fx.presets.slam(e.target.x, e.target.z, 3.2);
            sfx('slam'); cam.shake(0.45);
            const dd = Math.hypot(p.pos.x - e.target.x, p.pos.z - e.target.z);
            const n = dd > 0.01 ? { x: (p.pos.x - e.target.x) / dd, z: (p.pos.z - e.target.z) / dd } : { x: nx, z: nz };
            hitPlayerIf(dd < 3.2 + 0.4 && p.pos.y < e.groundY + 1.0, e, 22, n.x, n.z, 9, 7);
            e.slams--;
            if (e.slams > 0) { e.t = 0; sfx('telegraph', 0.75 * wd); }
            else { E.setState(e, 'recover'); e.recoverDur = 1.6; }
          }
          break;
        }
        case 'sweep': {
          const W = 1.0 * wd, S = 1.15;
          if (e.t < W) {
            e.tele2.show(e.pos.x, e.groundY, e.pos.z, e.t / W);
            if (e.t < dt * 1.5) PF.hud.hint('Jump over the sweep!', 1.6);
          } else {
            e.tele2.hide();
            const k = (e.t - W) / S;
            const prev = e.sweepA ?? e.facing;
            e.sweepA = e.facing + k * Math.PI * 2;
            if (!e.sweepHit) {
              const ang = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
              const crossed = Math.abs(wrapAngle(ang - e.sweepA)) < 0.35 || (Math.sign(wrapAngle(ang - prev)) !== Math.sign(wrapAngle(ang - e.sweepA)) && Math.abs(wrapAngle(ang - e.sweepA)) < 1);
              if (crossed && d > 1.6 && d < 10.5 && p.pos.y < e.groundY + 1.1) {
                e.sweepHit = true;
                hitPlayerIf(true, e, 18, Math.sin(e.sweepA + Math.PI / 2), Math.cos(e.sweepA + Math.PI / 2), 10, 5);
              }
            }
            if (Math.random() < 0.6) { const a = e.sweepA, r = 3 + Math.random() * 6; fx.presets.dust(e.pos.x + Math.sin(a) * r, e.groundY, e.pos.z + Math.cos(a) * r, 2, 0.5); }
            if (k >= 1) { e.sweepA = null; e.sweepHit = false; E.setState(e, 'recover'); e.recoverDur = 1.2; }
          }
          break;
        }
        case 'beep': case 'beep2': {
          const W = 0.75 * wd;
          e.facing = dampAngle(e.facing, toP, 8, dt);
          if (!e.beepHint) { e.beepHint = true; say('KERN: Beep codes incoming! Parry them right before impact to send them back.'); }
          const volleys = e.state === 'beep2' ? 2 : 1;
          if (e.t >= W && (e.fired || 0) < volleys && e.t >= W + (e.fired || 0) * 0.6) {
            e.fired = (e.fired || 0) + 1;
            const n = e.phase === 2 ? 7 : 5;
            const ox = e.pos.x + Math.sin(e.facing) * 1.2, oy = e.groundY + 3.3, oz = e.pos.z + Math.cos(e.facing) * 1.2;
            for (let i = 0; i < n; i++) {
              const a = toP + (i - (n - 1) / 2) * 0.16;
              const ty = p.pos.y + 1.1 - oy, L = Math.max(4, d);
              E.shoot(ox, oy, oz, Math.sin(a) * 11, (ty / L) * 11, Math.cos(a) * 11, { dmg: 10, owner: e, color: 0xf2a07b, size: 0.32, life: 3 });
            }
            sfx('dash'); fx.ring(ox, oy, oz, { color: 0xf2a07b, from: 0.3, to: 2, life: 0.25, vertical: true });
          }
          if ((e.fired || 0) >= volleys && e.t > W + volleys * 0.6 + 0.4) { e.fired = 0; E.setState(e, 'idle'); }
          break;
        }
        case 'summon':
          if (e.t > 0.8 && !e.summoned) {
            e.summoned = true;
            [-1, 1].forEach((sd) => { const a = e.facing + sd * 1.3; E.spawn('shardling', e.pos.x + Math.sin(a) * 5, e.pos.z + Math.cos(a) * 5, e.groundY, { enc: 'boss' }); });
          }
          if (e.t > 1.6) { e.summoned = false; E.setState(e, 'idle'); }
          break;
        case 'recover':
          if (e.t > (e.recoverDur || 1.4)) E.setState(e, 'idle');
          break;
        case 'stagger':
          if (e.t >= e.stagDur) { E.setState(e, 'idle'); e.poise = e.T.poise; }
          break;
      }
    },
    animate(e, dt, t) {
      const m = e.model, s = e.state;
      let rise = 1;
      if (s === 'intro') { rise = easeOut(clamp(e.t / 2.2, 0, 1)); m.g.position.y = e.groundY - (1 - rise) * 6; if (Math.random() < 0.4) fx.presets.dust(e.pos.x, e.groundY, e.pos.z, 3, 2); }
      m.g.rotation.y = e.sweepA ?? e.facing;
      const [L, R] = m.arms;
      let lx = 0.1 * Math.sin(t * 1.5), rx = -0.1 * Math.sin(t * 1.5), lz = 0.15, rz = -0.15, kneel = 0, headTilt = 0;
      const W = (s === 'slam3' ? 0.75 : 1.0) * PF.game.difficulty().windup * (e.phase === 2 ? 0.8 : 1);
      if (s === 'slam' || s === 'slam3') { const k = clamp(e.t / W, 0, 1); rx = -3.0 * easeOut(k); if (k > 0.92) rx = -0.8; lx = 0.3; }
      if (s === 'sweep') { lz = 1.45; rz = -1.45; }
      if (s === 'beep' || s === 'beep2') { headTilt = -0.25; lx = rx = -0.5; }
      if (s === 'summon') { lx = rx = -2.6; }
      if (s === 'recover') { rx = -0.6; kneel = 0.4; }
      if (s === 'stagger' || s === 'dying') { kneel = 1.2; lx = rx = 0.4; headTilt = 0.4 + (s === 'dying' ? Math.sin(t * 20) * 0.1 : 0); }
      L.pivot.rotation.x = damp(L.pivot.rotation.x, lx, 10, dt); R.pivot.rotation.x = damp(R.pivot.rotation.x, rx, s.startsWith('slam') ? 25 : 10, dt);
      L.pivot.rotation.z = damp(L.pivot.rotation.z, lz, 8, dt); R.pivot.rotation.z = damp(R.pivot.rotation.z, rz, 8, dt);
      m.body.position.y = damp(m.body.position.y, -kneel, 6, dt);
      m.head.rotation.x = damp(m.head.rotation.x, headTilt, 6, dt);
      const exposed = s === 'recover' || s === 'stagger';
      m.coreMat.emissiveIntensity = exposed ? 3.5 + Math.sin(t * 12) : e.flash > 0 ? 4 : 1.0;
      m.stone.emissiveIntensity = e.flash > 0 ? 0.8 : 0.05;
      m.rings.forEach((r, i) => { r.rotation.x = Math.PI / 2 + Math.sin(t * 0.7 + i) * 0.3; r.rotation.z = t * (0.4 + i * 0.25) * (i % 2 ? -1 : 1); r.visible = s !== 'dying' || Math.random() < 0.5; });
      if (s !== 'intro') m.g.position.y = e.groundY;
    },
  });

  /* =======================================================================
     SPRITE KING
     ======================================================================= */
  const kingT = { name: 'SPRITE KING', hp: 900, R: 2.3, H: 6.2, poise: 260, color: 0xffd84d, knockRes: 0, drops: 0, scale: 1 };
  const KING_MAP = [
    '..KKKKKKKKKKKK..',
    '.KSSSSSSSSSSSSK.',
    '.KSWWKSSSSWWKSK.',
    '.KSWKKSSSSWKKSK.',
    '.KSSSSSRRSSSSSK.',
    '.KSSWWWWWWWWSSK.',
    '..KKWWWWWWWWKK..',
    '.PPPKWWWWWWKPPP.',
    'PPPPPKWWWWKPPPPP',
    'PPWPPPKKKKPPPWPP',
    'PPWPPPPYYPPPPWPP',
    '.PPPPPPPPPPPPPP.',
    '..PPPPP..PPPPP..',
    '..KKKK....KKKK..',
  ];
  const CROWN_MAP = [
    '..Y...YY...Y..',
    '..YY.YYYY.YY..',
    '..YYYYRRYYYY..',
    '..YYYYYYYYYY..',
  ];
  const KCOL = { K: 0x2a1a3a, S: 0xf7c08a, W: 0xf8f4ec, R: 0xe8384a, P: 0x7a3cc8, Y: 0xffd84d, B: 0x3c7ae8 };
  const VOX = 0.36;
  function voxels(map, depth, parentY) {
    const cells = [];
    map.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') for (let k = 0; k < depth; k++) cells.push({ r, c, k, col: KCOL[ch] }); }));
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(VOX, VOX, VOX), new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05, emissive: 0xffffff, emissiveIntensity: 0 }), cells.length);
    const dm = new THREE.Object3D(), col = new THREE.Color();
    const W = map[0].length;
    cells.forEach((cl, i) => {
      dm.position.set((cl.c - (W - 1) / 2) * VOX, parentY + (map.length - 1 - cl.r) * VOX + VOX / 2, (cl.k - (depth - 1) / 2) * VOX);
      dm.updateMatrix(); mesh.setMatrixAt(i, dm.matrix); mesh.setColorAt(i, col.set(cl.col));
    });
    mesh.castShadow = true;
    return mesh;
  }
  const LENS_NAMES = { prism: 'PRISM', pixel: 'PIXEL', silhouette: 'SILHOUETTE', vector: 'VECTOR' };
  E.register('spriteKing', {
    T: kingT, boss: true, noPhysics: true,
    build(e) {
      const g = new THREE.Group();
      const body = new THREE.Group(); g.add(body);
      const sprite = voxels(KING_MAP, 3, 0); body.add(sprite);
      const crown = new THREE.Group();
      const cm = voxels(CROWN_MAP, 2, 0); crown.add(cm);
      scene.add(crown);
      const aura = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.1, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
      aura.rotation.x = Math.PI / 2; aura.position.y = 0.15; g.add(aura);
      const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, wireframe: true, toneMapped: false }));
      shield.position.y = 2.7; g.add(shield);
      scene.add(g);
      return { g, body, sprite, crown, cm, aura, shield, mat: sprite.material, eyeMat: aura.material, shardMat: cm.material };
    },
    init(e) {
      e.state = 'intro'; e.t = 0; e.phase = 1; e.cycle = 0;
      e.groundY = e.pos.y; e.vuln = 'pixel'; e.swapT = 0; e.crownOut = false;
      e.tele = fx.telegraph(4.2, 0xffd84d);
      e.tiles = world.boxes.filter((b) => b.tile);
      e.tiles.forEach((b) => { b.tile.state = 'up'; b.tile.t = 0; });
      active = e;
      PF.hud.bossBar(e, 'Renderer of Cartridge Coast');
    },
    dispose(e) { e.tele.dispose(); scene.remove(e.model.crown); restoreTiles(e); },
    onHit(e, h) {
      if (e.state === 'dying') return 'none';
      const lens = PF.lens.st.to;
      if (lens !== e.vuln && !h.reflect) {
        fx.presets.hit(e.pos.x - h.nx * e.R, e.pos.y + 2.5, e.pos.z - h.nz * e.R, -h.nx, -h.nz, 0.6, PF.world.LENS_COL[e.vuln]);
        sfx('guard');
        e.blocks = (e.blocks || 0) + 1;
        if (e.blocks === 1 || e.blocks % 8 === 0) {
          fx.number(e.pos.x, e.pos.y + e.H + 0.6, e.pos.z, 'SHIELDED', 'txt');
          say('KERN: ' + PF.i18n.t('His palette shield ignores this lens. The aura is {0}: switch to it!', LENS_NAMES[e.vuln]));
        }
        return 'blocked';
      }
      const exposed = e.state === 'recover' || e.state === 'stagger';
      h.dmg = Math.round(h.dmg * (exposed ? 1.5 : 1));
      const k = (e.hp - h.dmg) / e.maxHp;
      if (e.phase === 1 && k <= 0.66) phaseTo(e, 2);
      else if (e.phase === 2 && k <= 0.33) phaseTo(e, 3);
      return null;
    },
    onDie(e) { startDying(e); e.tele.hide(); restoreTiles(e); },
    update(e, dt, { d, toP, nx, nz }) {
      const p = P();
      const wd = PF.game.difficulty().windup * (e.phase === 3 ? 0.85 : 1);
      if (e.state === 'dying') { e.pos.y = e.groundY; dyingUpdate(e, dt, 2.8); return; }
      if (e.state !== 'stomp') { e.facing = dampAngle(e.facing, toP, 5, dt); pushPlayerOut(e); }
      updateTiles(e, dt);
      if (e.phase === 3) {
        e.swapT += dt;
        if (e.swapT > 9) { e.swapT = 0; const opts = ['pixel', 'prism', PF.lens.st.owned.has('silhouette') ? 'silhouette' : 'pixel']; e.vuln = opts[(opts.indexOf(e.vuln) + 1) % opts.length]; sfx('lensShift'); fx.ring(e.pos.x, e.groundY + 0.2, e.pos.z, { color: PF.world.LENS_COL[e.vuln], from: 1, to: 9, life: 0.6 }); PF.hud.hint(PF.i18n.t('Aura: {0}', LENS_NAMES[e.vuln]), 2); }
      }
      switch (e.state) {
        case 'intro':
          if (e.t > 2.4) { E.setState(e, 'idle'); say('KERN: The Sprite King. Every hit must land in the lens his aura shows. Right now: PIXEL.'); }
          break;
        case 'idle':
          if (e.t > 1.0 * wd) {
            const p1 = ['crown', 'stomp', 'crown', 'summon'];
            const p2 = ['stomp', 'tiles', 'crown', 'stomp', 'summon'];
            const p3 = ['tiles', 'crown', 'stomp', 'tiles', 'stomp', 'summon'];
            const seq = e.phase === 1 ? p1 : e.phase === 2 ? p2 : p3;
            let next = seq[e.cycle++ % seq.length];
            if (next === 'summon' && E.list.filter((m) => m.alive && m.enc === 'boss').length >= 2) next = 'crown';
            E.setState(e, next);
            if (next === 'stomp') sfx('telegraph', 0.5);
          }
          break;
        case 'crown': {
          if (!e.crownOut && e.t > 0.55 * wd) {
            e.crownOut = true;
            const ox = e.pos.x, oy = e.groundY + 5.8, oz = e.pos.z;
            const tx = p.pos.x, tz = p.pos.z;
            const dx = tx - ox, dz = tz - oz, L = Math.hypot(dx, dz) || 1;
            const s = E.shoot(ox, oy, oz, (dx / L) * 15, -2.2, (dz / L) * 15, {
              dmg: 14, owner: e, color: 0xffd84d, size: 0.9, life: 4, noWorld: true,
              onUpdate: (sh, sdt) => {
                if (sh.reflected) return;
                if (sh.t > 0.85) { // boomerang home
                  const hx = e.pos.x - sh.x, hy = e.groundY + 5.8 - sh.y, hz = e.pos.z - sh.z, hd = Math.hypot(hx, hy, hz) || 1;
                  sh.vx = damp(sh.vx, (hx / hd) * 17, 5, sdt); sh.vy = damp(sh.vy, (hy / hd) * 17, 5, sdt); sh.vz = damp(sh.vz, (hz / hd) * 17, 5, sdt);
                  if (hd < 1.2) { sh.life = 0; }
                }
                if (sh.y < e.groundY + 1.1 && sh.vy < 0) sh.vy = 0.5;
              },
            });
            s.m.visible = false;
            e.crownShot = s;
            sfx('heavySwing');
          }
          if (e.crownOut && (!e.crownShot || e.crownShot.life <= 0 || !E.shots.includes(e.crownShot))) {
            e.crownOut = false; e.crownShot = null; E.setState(e, 'idle');
          }
          break;
        }
        case 'stomp': {
          const crouch = 0.45 * wd, air = 1.3 * wd;
          if (e.t < crouch) { e.target = { x: p.pos.x, z: p.pos.z }; }
          else if (e.t < crouch + air) {
            const k = (e.t - crouch) / air;
            if (k < 0.75) { e.target.x = damp(e.target.x, p.pos.x, 4, dt); e.target.z = damp(e.target.z, p.pos.z, 4, dt); }
            e.pos.x = damp(e.pos.x, e.target.x, 3, dt); e.pos.z = damp(e.pos.z, e.target.z, 3, dt);
            e.pos.y = e.groundY + Math.sin(k * Math.PI) * 10 * (k < 0.85 ? 1 : 1);
            e.tele.show(e.target.x, e.groundY, e.target.z, k);
          } else if (!e.landed) {
            e.landed = true; e.pos.y = e.groundY; e.tele.hide();
            fx.presets.slam(e.pos.x, e.pos.z, 4.5); sfx('slam'); cam.shake(0.7);
            const dd = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
            hitPlayerIf(dd < 4.2 + 0.4 && p.pos.y < e.groundY + 1.2, e, 24, dd > 0.01 ? (p.pos.x - e.pos.x) / dd : 1, dd > 0.01 ? (p.pos.z - e.pos.z) / dd : 0, 11, 8);
            e.wave = { r: 2, hit: false };
            if (!e.waveHint) { e.waveHint = true; PF.hud.hint('Jump the shockwave!', 1.8); }
          } else {
            // expanding shockwave ring to jump over
            const w = e.wave;
            w.r += dt * 13;
            if (Math.random() < 0.9) { const a = Math.random() * Math.PI * 2; fx.emit('spark', { x: e.pos.x + Math.cos(a) * w.r, y: e.groundY + 0.2, z: e.pos.z + Math.sin(a) * w.r, vy: 3, life: 0.3, size: 0.12, color: 0xffd84d }); }
            if (!e.ringFx) { e.ringFx = true; fx.ring(e.pos.x, e.groundY + 0.15, e.pos.z, { color: 0xffd84d, from: 2, to: 16, life: 1.07 }); }
            const dd = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
            if (!w.hit && Math.abs(dd - w.r) < 0.7 && p.pos.y < e.groundY + 0.7) { w.hit = true; hitPlayerIf(true, e, 12, (p.pos.x - e.pos.x) / dd, (p.pos.z - e.pos.z) / dd, 6, 6); }
            if (w.r > 16) { e.landed = false; e.ringFx = false; E.setState(e, 'recover'); e.recoverDur = 1.5; }
          }
          break;
        }
        case 'tiles': {
          if (e.t < dt * 1.5) {
            const pats = ['rows', 'cols', 'checker', 'ring'];
            const pat = pats[(Math.random() * pats.length) | 0], flip = Math.random() < 0.5;
            let n = 0;
            for (const b of e.tiles) {
              const { ix, iz, keep } = b.tile;
              if (keep) continue;
              const drop = pat === 'rows' ? (iz % 2 === 0) !== flip : pat === 'cols' ? (ix % 2 === 0) !== flip : pat === 'checker' ? ((ix + iz) % 2 === 0) !== flip : (Math.max(Math.abs(ix - 3), Math.abs(iz - 3)) >= 2) !== flip;
              if (drop) { b.tile.state = 'warn'; b.tile.t = 0; n++; }
            }
            sfx('telegraph', 1.3);
            if (!e.tileHint) { e.tileHint = true; say('KERN: Floor tiles are being de-rendered. Get off the flashing ones!'); }
          }
          if (e.t > 1.0) E.setState(e, 'idle');
          break;
        }
        case 'summon':
          if (e.t > 0.7 && !e.summoned) {
            e.summoned = true;
            [-1, 1].forEach((sd) => { const a = e.facing + sd * 1.1; E.spawn('shardling', e.pos.x + Math.sin(a) * 5, e.pos.z + Math.cos(a) * 5, e.groundY, { enc: 'boss' }); });
            if (e.phase >= 2) E.spawn('crab', e.pos.x - Math.sin(e.facing) * 5, e.pos.z - Math.cos(e.facing) * 5, e.groundY, { enc: 'boss' });
          }
          if (e.t > 1.4) { e.summoned = false; E.setState(e, 'idle'); }
          break;
        case 'recover':
          if (e.t > (e.recoverDur || 1.3)) E.setState(e, 'idle');
          break;
        case 'stagger':
          if (e.t >= e.stagDur) { E.setState(e, 'idle'); e.poise = e.T.poise; }
          break;
      }
    },
    animate(e, dt, t) {
      const m = e.model, s = e.state;
      m.g.position.y = e.pos.y;
      m.g.rotation.y = e.facing;
      let sq = 1, lean = 0;
      if (s === 'intro') { const k = clamp(e.t / 2.2, 0, 1); m.body.scale.set(easeOut(k), easeOut(k), easeOut(k)); }
      else m.body.scale.setScalar(1);
      if (s === 'stomp' && e.t < 0.45) sq = 0.85;
      if (s === 'crown' && !e.crownOut) lean = -0.15;
      if (s === 'stagger' || s === 'dying') lean = Math.sin(t * 9) * 0.12;
      if (s === 'idle' || s === 'recover') m.body.position.y = Math.abs(Math.sin(t * 4)) * 0.15;
      m.body.scale.y *= sq; m.body.rotation.x = damp(m.body.rotation.x, lean, 8, dt);
      // crown sits on the head unless thrown
      const sh = e.crownShot;
      if (e.crownOut && sh) { m.crown.position.set(sh.x, sh.y - 0.7, sh.z); m.crown.rotation.y += dt * 14; }
      else { m.crown.position.set(e.pos.x, m.g.position.y + m.body.position.y + 14 * VOX * m.body.scale.y, e.pos.z); m.crown.rotation.y = e.facing; }
      m.crown.visible = s !== 'dying' || e.t < 0.6;
      const lc = new THREE.Color(PF.world.LENS_COL[e.vuln]);
      const open = PF.lens.st.to === e.vuln;
      m.aura.material.color.copy(lc).multiplyScalar(open ? 4 : 2);
      m.aura.scale.setScalar(1 + Math.sin(t * 4) * 0.04);
      m.shield.visible = !open && s !== 'dying';
      m.shield.material.color.copy(lc).multiplyScalar(2);
      m.shield.rotation.y = t * 0.5;
      m.mat.emissiveIntensity = e.flash > 0 ? 0.8 : (s === 'stagger' ? 0.15 + Math.sin(t * 10) * 0.1 : 0);
    },
  });
  function phaseTo(e, n) {
    e.phase = n;
    e.vuln = n === 2 ? 'prism' : 'pixel';
    e.swapT = 0;
    PF.hud.banner('PALETTE SWAP', n === 2 ? 'Aura: PRISM' : 'Aura cycles every few seconds', 2);
    sfx('lensShift'); fx.flash(0.4); cam.shake(0.5);
    fx.ring(e.pos.x, e.groundY + 0.2, e.pos.z, { color: PF.world.LENS_COL[e.vuln], from: 1, to: 12, life: 0.7 });
    const p = P(), dd = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) || 1;
    if (dd < 6) { p.vel.x += (p.pos.x - e.pos.x) / dd * 12; p.vel.z += (p.pos.z - e.pos.z) / dd * 12; p.vel.y = 6; p.grounded = false; }
    say(n === 2 ? 'KERN: He re-skinned! Aura is PRISM now. Switch lens to hurt him.' : 'KERN: Unstable palette, his aura keeps changing. Keep your eyes on the ring!');
  }
  function updateTiles(e, dt) {
    for (const b of e.tiles) {
      const T = b.tile;
      T.t += dt;
      if (T.state === 'warn') {
        const f = Math.floor(T.t * 8) % 2;
        b.mesh.material = f ? world.mats.hazard : T.mat;
        if (T.t > 1.4) { T.state = 'down'; T.t = 0; b.active = false; }
      } else if (T.state === 'down') {
        b.mesh.material = T.mat;
        b.mesh.position.y = T.baseY - Math.min(T.t * T.t * 12, 30);
        if (T.t > 3.2) { T.state = 'rise'; T.t = 0; }
      } else if (T.state === 'rise') {
        b.mesh.position.y = T.baseY - 6 * (1 - easeOut(Math.min(1, T.t / 0.5)));
        if (T.t > 0.5) { T.state = 'up'; b.active = true; b.mesh.position.y = T.baseY; }
      }
    }
  }
  function restoreTiles(e) {
    (e.tiles || []).forEach((b) => { b.tile.state = 'up'; b.active = true; b.mesh.position.y = b.tile.baseY; b.mesh.material = b.tile.mat; });
  }

  return {
    setActive(e) { active = e; }, dyingUpdate, startDying, hitPlayerIf, pushPlayerOut,
    get active() { return active; },
    start(type, x, y, z, facing = 0) {
      if (active && active.alive) return active;
      const e = E.spawn(type, x, z, y, { quiet: true, facing });
      e.enc = null;
      sfx('spawn'); cam.shake(0.4);
      return e;
    },
    reset() {
      if (active) { PF.enemies.killWhere((m) => m === active || m.enc === 'boss'); }
      PF.enemies.shots.slice().forEach(() => {});
      active = null;
      PF.hud.bossBar(null);
    },
  };
})();
