/* ==========================================================================
   ENEMIES (M5): Compass (Draftworks), Mud + Mudlet (Kiln Hollow),
   Glitch (Terminal Depths)
   ========================================================================== */
(() => {
  const E = PF.enemies, { fx, world, cam } = PF;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  const P = () => PF.player.P;
  const diff = () => PF.game.difficulty();
  const set = (e, s) => E.setState(e, s);
  const glow = (c, k = 3) => PF.R.mats.glow(c, k);
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
  function common(e, dt) {
    if (e.state === 'spawn') { if (e.t > 0.9) set(e, 'chase'); return true; }
    if (e.state === 'hitstun') { e.vel.x = damp(e.vel.x, 0, 6, dt); e.vel.z = damp(e.vel.z, 0, 6, dt); if (e.t > 0.3) set(e, 'chase'); return true; }
    if (e.state === 'stagger') { e.vel.x = damp(e.vel.x, 0, 6, dt); e.vel.z = damp(e.vel.z, 0, 6, dt); if (e.t >= e.stagDur) { set(e, 'chase'); e.poise = e.T.poise; } return true; }
    return false;
  }
  function walk(e, dt) {
    if (!e.grounded || e.vel.y > 0) e.vel.y -= 30 * dt;
    // never walk off a ledge on purpose
    if (e.grounded && Math.hypot(e.vel.x, e.vel.z) > 0.5 && e.state === 'chase') {
      const sp = Math.hypot(e.vel.x, e.vel.z);
      if (world.groundAt(e.pos.x + (e.vel.x / sp) * (e.R + 0.7), e.pos.z + (e.vel.z / sp) * (e.R + 0.7), 0.2, e.pos.y + 0.3) < e.pos.y - 1.2) { e.vel.x = e.vel.z = 0; }
    }
    e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.pos.y += e.vel.y * dt;
    const g = world.groundAt(e.pos.x, e.pos.z, e.R, e.pos.y);
    if (e.pos.y <= g + (e.grounded ? 0.3 : 0) && e.vel.y <= 0) { e.pos.y = g; e.vel.y = 0; e.grounded = true; }
    else if (e.pos.y > g + 0.3) e.grounded = false;
    world.pushOut(e.pos, e.R, e.H, e.grounded);
    if (e.pos.y < world.killY) E.finalize(e, true);
  }
  function flash(e, dt, base = 0.2) {
    const m = e.model;
    if (e.flash > 0) { m.mat.emissive.setRGB(1, 1, 1); m.mat.emissiveIntensity = 2.5; }
    else { m.mat.emissive.set(e.state === 'windup' ? 0xff2050 : e.T.color); m.mat.emissiveIntensity = damp(m.mat.emissiveIntensity, e.state === 'windup' ? 0.6 + e.t * 3 : base, 12, dt); }
  }

  /* ---------- COMPASS: walks in, spreads its legs, spins ---------- */
  E.register('compass', {
    T: { name: 'Compass', hp: 52, R: 0.7, H: 2.2, poise: 34, color: 0x7fd8ff, knockRes: 0.7, drops: 5 },
    noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const mat = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, metalness: 0.7, roughness: 0.3, emissive: 0x7fd8ff, emissiveIntensity: 0.2 });
      const hinge = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 14), mat, inner, 0, 2.0, 0); hinge.rotation.x = Math.PI / 2;
      const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.y = 2.0; inner.add(p); mesh(new THREE.BoxGeometry(0.12, 2.0, 0.12), mat, p, 0, -1.0, 0); mesh(new THREE.ConeGeometry(0.08, 0.3, 6), glow(0x7fd8ff, 3), p, 0, -2.1, 0).rotation.x = Math.PI; return p; });
      const eye = mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0xff5f8f), inner, 0, 2.0, 0.2);
      PF.R.scene.add(g);
      return { g, inner, legs, mat, eyeMat: eye.material, shardMat: mat };
    },
    update(e, dt, { d, toP, nx, nz }) {
      walk(e, dt);
      if (!e.alive || common(e, dt)) return;
      const p = P();
      switch (e.state) {
        case 'chase':
          e.facing = dampAngle(e.facing, toP, 6, dt);
          e.vel.x = damp(e.vel.x, d > 2.4 ? nx * 3.6 : 0, 6, dt); e.vel.z = damp(e.vel.z, d > 2.4 ? nz * 3.6 : 0, 6, dt);
          if (d < 3.2 && e.cd <= 0 && E.tokens() < 2 && e.grounded) { set(e, 'windup'); e.windDur = 0.7 * diff().windup; sfx('telegraph', e.windDur); }
          break;
        case 'windup': e.vel.x = damp(e.vel.x, 0, 8, dt); e.vel.z = damp(e.vel.z, 0, 8, dt); if (e.t >= e.windDur) { set(e, 'strike'); e.hitPlayer = false; sfx('heavySwing'); } break;
        case 'strike':
          e.spin = (e.spin || 0) + dt * 22;
          e.vel.x = damp(e.vel.x, nx * 2, 4, dt); e.vel.z = damp(e.vel.z, nz * 2, 4, dt);
          if (!e.hitPlayer && d < 2.7 && Math.abs(p.pos.y - e.pos.y) < 1.5) { e.hitPlayer = true; E.resolveHitOnPlayer(e, Math.round(14 * diff().dmg), nx, nz, 7, 3); }
          if (Math.random() < 0.7) { const a = e.spin; fx.emit('spark', { x: e.pos.x + Math.sin(a) * 2.2, y: e.pos.y + 0.2, z: e.pos.z + Math.cos(a) * 2.2, life: 0.2, size: 0.08, color: 0x7fd8ff }); }
          if (e.t > 0.8) { set(e, 'recover'); }
          break;
        case 'recover': e.vel.x = damp(e.vel.x, 0, 8, dt); e.vel.z = damp(e.vel.z, 0, 8, dt); if (e.t > 1.0) { set(e, 'chase'); e.cd = 1.4 + Math.random() * diff().cd; } break;
      }
    },
    animate(e, dt, t) {
      const m = e.model, s = e.state;
      const spread = s === 'windup' ? lerp(0.25, 1.45, clamp(e.t / (e.windDur || 0.7), 0, 1)) : s === 'strike' ? 1.5 : s === 'recover' ? 0.8 : 0.25;
      m.legs[0].rotation.z = damp(m.legs[0].rotation.z, spread, 12, dt); m.legs[1].rotation.z = damp(m.legs[1].rotation.z, -spread, 12, dt);
      m.inner.rotation.y = s === 'strike' ? (e.spin || 0) : damp(m.inner.rotation.y, 0, 8, dt);
      m.inner.position.y = s === 'strike' ? -0.6 : Math.abs(Math.sin(t * 6)) * 0.1 * Math.min(1, len2(e.vel.x, e.vel.z));
      m.inner.scale.setScalar(s === 'spawn' ? clamp(e.t / 0.9, 0.01, 1) : 1);
      flash(e, dt);
    },
  });

  /* ---------- MUD + MUDLET: clay hoppers; mud splits in two ---------- */
  const toon = E.custom('toon');
  function mudBuild(scale) {
    return (e) => {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const geo = new THREE.IcosahedronGeometry(0.62, 2);
      const pos = geo.attributes.position, r = PF.makeRng(7);
      for (let i = 0; i < pos.count; i++) { const k = 1 + (r() - 0.5) * 0.22; pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * 0.85, pos.getZ(i) * k); }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ color: 0xc86a3c, roughness: 0.9, emissive: 0xff8f6a, emissiveIntensity: 0 });
      mesh(geo, mat, inner, 0, 0.6, 0);
      const white = new THREE.MeshStandardMaterial({ color: 0xfff0e0 }), black = new THREE.MeshBasicMaterial({ color: 0x1a0d08 });
      [-1, 1].forEach((sd) => { mesh(new THREE.SphereGeometry(0.13, 10, 8), white, inner, sd * 0.2, 0.8, 0.46); mesh(new THREE.SphereGeometry(0.06, 8, 6), black, inner, sd * 0.2, 0.8, 0.57); });
      g.scale.setScalar(scale);
      PF.R.scene.add(g);
      return { g, inner, mat, eyeMat: white, shardMat: black };
    };
  }
  E.register('mud', Object.assign({}, toon, {
    T: { name: 'Mud', hp: 40, R: 0.65, H: 1.2, poise: 26, color: 0xff8f6a, knockRes: 0.9, drops: 4 },
    build: mudBuild(1),
    onDie(e) {
      [-1, 1].forEach((sd) => { const m = E.spawn('mudlet', e.pos.x + sd * 0.9, e.pos.z, e.pos.y, { enc: e.enc, quiet: true }); m.state = 'chase'; m.vel.y = 6; m.vel.x = sd * 3; m.grounded = false; });
      E.finalize(e, false);
    },
  }));
  E.register('mudlet', Object.assign({}, toon, {
    T: { name: 'Mudlet', hp: 14, R: 0.4, H: 0.7, poise: 8, color: 0xff8f6a, knockRes: 1, drops: 1 },
    build: mudBuild(0.55),
  }));

  /* ---------- GLITCH: blinks beside you and slashes ---------- */
  E.register('glitch', {
    T: { name: 'Glitch', hp: 34, R: 0.55, H: 1.7, poise: 20, color: 0xff3d9a, knockRes: 1, drops: 4 },
    noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const mat = new THREE.MeshStandardMaterial({ color: 0x220a18, emissive: 0xff3d9a, emissiveIntensity: 0.4, flatShading: true, transparent: true, opacity: 0.9 });
      const bits = [];
      for (let i = 0; i < 9; i++) { const b = mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), i % 3 ? mat : glow(0x9bff9b, 2), inner, (Math.random() - 0.5) * 0.7, 0.3 + i * 0.16, (Math.random() - 0.5) * 0.5); bits.push(b); }
      const eye = mesh(new THREE.BoxGeometry(0.5, 0.08, 0.1), glow(0xff3d9a, 4), inner, 0, 1.45, 0.3);
      PF.R.scene.add(g);
      return { g, inner, bits, mat, eyeMat: eye.material, shardMat: mat };
    },
    update(e, dt, { d, toP, nx, nz }) {
      walk(e, dt);
      if (!e.alive || common(e, dt)) return;
      const p = P();
      e.facing = dampAngle(e.facing, toP, 10, dt);
      switch (e.state) {
        case 'chase':
          // hover at mid range, drifting sideways
          e.vel.x = damp(e.vel.x, (-nz * 2 + nx * (d - 6) * 0.6), 4, dt); e.vel.z = damp(e.vel.z, (nx * 2 + nz * (d - 6) * 0.6), 4, dt);
          if (e.cd <= 0 && E.tokens() < 2 && PF.player.alive && e.grounded) { set(e, 'blink'); e.blinked = false; sfx('lensShift'); }
          break;
        case 'blink':
          if (e.t > 0.3 && !e.blinked) {
            // reappear 2.2 m from Echo at a free spot with ground
            for (let k = 0; k < 8; k++) {
              const a = p.facing + Math.PI * (0.5 + Math.random()) * (Math.random() < 0.5 ? 1 : -1);
              const x = p.pos.x + Math.sin(a) * 2.2, z = p.pos.z + Math.cos(a) * 2.2;
              const g = world.groundAt(x, z, 0.4, p.pos.y + 1);
              if (Math.abs(g - p.pos.y) < 1) { e.pos.set(x, g, z); e.prev.copy(e.pos); break; }
            }
            e.blinked = true; fx.presets.spawnPillar(e.pos.x, e.pos.z, 0xff3d9a);
          }
          if (e.t > 0.45) { set(e, 'windup'); e.windDur = 0.5 * diff().windup; sfx('telegraph', e.windDur); }
          break;
        case 'windup': e.vel.x = e.vel.z = 0; if (e.t >= e.windDur) { set(e, 'strike'); e.hitPlayer = false; sfx('swing', 1.3); } break;
        case 'strike':
          if (!e.hitPlayer && d < 2.9 && Math.abs(p.pos.y - e.pos.y) < 1.5) { e.hitPlayer = true; E.resolveHitOnPlayer(e, Math.round(13 * diff().dmg), nx, nz, 6, 3); }
          if (e.t > 0.2) set(e, 'recover');
          break;
        case 'recover': if (e.t > 0.9) { set(e, 'chase'); e.cd = 2 + Math.random() * diff().cd; } break;
      }
    },
    animate(e, dt, t) {
      const m = e.model, s = e.state;
      const ascii = PF.lens.st.to === 'ascii';
      m.g.visible = s !== 'blink' || e.t > 0.3 ? true : Math.floor(t * 30) % 2 === 0;
      m.mat.opacity = ascii ? 1 : 0.55 + Math.sin(t * 23) * 0.15;
      m.bits.forEach((b, i) => { b.position.x += (Math.random() - 0.5) * 0.04; b.position.x = clamp(b.position.x, -0.4, 0.4); b.rotation.y = t * (1 + i * 0.3); });
      m.inner.scale.setScalar(s === 'spawn' ? clamp(e.t / 0.9, 0.01, 1) : s === 'strike' ? 1.25 : 1);
      flash(e, dt, 0.4);
    },
  });
})();
