/* ==========================================================================
   ENEMIES (M4): Drone (Gridline), Paper Crane (Foldwood), Toon (Inkwell).
   Registered as custom types; they share the base hit/poise/drop logic and
   use 'windup'/'strike' states so the attack-token budget applies.
   ========================================================================== */
(() => {
  const E = PF.enemies, { fx, world, cam } = PF;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  const P = () => PF.player.P;
  const diff = () => PF.game.difficulty();
  const set = (e, s) => E.setState(e, s);

  function common(e, dt) {
    // shared states; returns true when the state was handled here
    if (e.state === 'spawn') { if (e.t > 0.9) set(e, 'chase'); return true; }
    if (e.state === 'hitstun') { e.vel.x = damp(e.vel.x, 0, 6, dt); e.vel.z = damp(e.vel.z, 0, 6, dt); if (e.t > 0.3) set(e, 'chase'); return true; }
    if (e.state === 'stagger') { e.vel.x = damp(e.vel.x, 0, 6, dt); e.vel.z = damp(e.vel.z, 0, 6, dt); if (e.t >= e.stagDur) { set(e, 'chase'); e.poise = e.T.poise; } return true; }
    return false;
  }
  function fly(e, dt, targetY) {
    e.pos.y = damp(e.pos.y, targetY, 3, dt);
    e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt;
    world.pushOut(e.pos, e.R, e.H, false);
  }
  function walk(e, dt) {
    if (!e.grounded || e.vel.y > 0) e.vel.y -= 30 * dt;
    e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.pos.y += e.vel.y * dt;
    const g = world.groundAt(e.pos.x, e.pos.z, e.R, e.pos.y);
    const was = e.grounded;
    if (e.pos.y <= g + (e.grounded ? 0.3 : 0) && e.vel.y <= 0) { e.pos.y = g; e.vel.y = 0; e.grounded = true; }
    else if (e.pos.y > g + 0.3) e.grounded = false;
    world.pushOut(e.pos, e.R, e.H, e.grounded);
    if (e.pos.y < world.killY) E.finalize(e, true);
    return !was && e.grounded;
  }
  function flash(e, dt, emis) {
    const m = e.model;
    if (e.flash > 0) { m.mat.emissive.setRGB(1, 1, 1); m.mat.emissiveIntensity = 2.5; }
    else { m.mat.emissive.set(e.state === 'windup' ? 0xff2050 : e.T.color); m.mat.emissiveIntensity = damp(m.mat.emissiveIntensity, e.state === 'windup' ? 0.6 + e.t * 3 : emis, 12, dt); }
  }
  const glow = (c, k = 3) => PF.R.mats.glow(c, k);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5, flatShading: true }, o));
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }

  /* ---------- DRONE ---------- */
  E.register('drone', {
    T: { name: 'Drone', hp: 30, R: 0.6, H: 0.8, poise: 18, color: 0x5fa8ff, knockRes: 0.8, drops: 4 },
    noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const mat = std(0x1a2440, { emissive: 0x5fa8ff, emissiveIntensity: 0.3, metalness: 0.5 });
      const body = mesh(new THREE.OctahedronGeometry(0.55, 0), mat, inner); body.scale.set(1, 0.45, 1);
      const eye = mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), glow(0x5fa8ff), inner, 0, 0, 0.45);
      const ring = mesh(new THREE.TorusGeometry(0.75, 0.03, 6, 32), glow(0x5fa8ff, 2), inner); ring.rotation.x = Math.PI / 2;
      const rotors = [0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + Math.PI / 4; const r = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12), glow(0xbfe0ff, 1.5), inner, Math.cos(a) * 0.7, 0.12, Math.sin(a) * 0.7); return r; });
      PF.R.scene.add(g);
      return { g, inner, mat, eyeMat: eye.material, shardMat: ring.material, rotors };
    },
    init(e) { e.orbit = Math.random() < 0.5 ? 1 : -1; },
    update(e, dt, { d, toP, nx, nz }) {
      const p = P();
      if (!common(e, dt)) switch (e.state) {
        case 'chase': {
          e.facing = dampAngle(e.facing, toP, 5, dt);
          const want = 6.5;
          let tx = -nz * e.orbit + nx * (d - want) * 0.5, tz = nx * e.orbit + nz * (d - want) * 0.5;
          // leash: stay near home and over solid ground so the player can always reach it
          const hx = e.home.x - e.pos.x, hz = e.home.z - e.pos.z;
          if (Math.hypot(hx, hz) > 9 || world.groundAt(e.pos.x, e.pos.z, 0.3, e.pos.y + 1) < p.pos.y - 3) { tx = hx; tz = hz; e.orbit *= Math.random() < 0.02 ? -1 : 1; }
          const L = Math.hypot(tx, tz) || 1;
          e.vel.x = damp(e.vel.x, (tx / L) * 4, 3, dt); e.vel.z = damp(e.vel.z, (tz / L) * 4, 3, dt);
          if (Math.random() < dt * 0.25) e.orbit *= -1;
          if (e.cd <= 0 && d < 18 && PF.player.alive && E.tokens() < 3 && world.clearLine({ x: e.pos.x, y: e.pos.y + 0.4, z: e.pos.z }, { x: p.pos.x, y: p.pos.y + 1.1, z: p.pos.z })) { set(e, 'windup'); e.windDur = 0.7 * diff().windup; sfx('telegraph', e.windDur); }
          break;
        }
        case 'windup':
          e.facing = dampAngle(e.facing, toP, 8, dt);
          e.vel.x = damp(e.vel.x, 0, 5, dt); e.vel.z = damp(e.vel.z, 0, 5, dt);
          if (e.t >= e.windDur) {
            const ox = e.pos.x + Math.sin(e.facing) * 0.6, oy = e.pos.y + 0.4, oz = e.pos.z + Math.cos(e.facing) * 0.6;
            const dx = p.pos.x - ox, dy = p.pos.y + 1.1 - oy, dz = p.pos.z - oz, L = Math.hypot(dx, dy, dz) || 1;
            E.shoot(ox, oy, oz, dx / L * 13, dy / L * 13, dz / L * 13, { dmg: 9, owner: e, color: 0x5fa8ff, homing: 0.4 });
            sfx('dash'); set(e, 'strike');
          }
          break;
        case 'strike': if (e.t > 0.15) set(e, 'recover'); break;
        case 'recover': if (e.t > 0.9) { set(e, 'chase'); e.cd = 1.6 + Math.random() * diff().cd; } break;
      }
      const ty = (e.state === 'stagger' ? p.pos.y + 0.6 : p.pos.y + 1.9);
      fly(e, dt, Math.max(ty, world.groundAt(e.pos.x, e.pos.z, 0.3, e.pos.y + 1) + 1.2));
    },
    animate(e, dt, t) {
      const m = e.model;
      m.inner.position.y = Math.sin(t * 3 + e.pos.x) * 0.12;
      m.inner.rotation.z = damp(m.inner.rotation.z, -e.vel.x * 0.04, 6, dt);
      m.rotors.forEach((r) => (r.rotation.y += dt * 30));
      m.inner.scale.setScalar(e.state === 'spawn' ? clamp(e.t / 0.9, 0.01, 1) : 1);
      flash(e, dt, 0.3);
    },
  });

  /* ---------- PAPER CRANE ---------- */
  E.register('crane', {
    T: { name: 'Paper Crane', hp: 36, R: 0.6, H: 0.9, poise: 20, color: 0xffb84d, knockRes: 0.8, drops: 4 },
    noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const mat = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffb84d, emissiveIntensity: 0.2, side: THREE.DoubleSide, flatShading: true, roughness: 0.9 });
      const tri = (a, b, c) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); geo.computeVertexNormals(); return geo; };
      mesh(tri([0, 0, 0.7], [0.25, 0, -0.4], [-0.25, 0, -0.4]), mat, inner);
      mesh(tri([0, 0, 0.7], [0, 0.35, -0.2], [0, 0, -0.4]), mat, inner);
      const wings = [-1, 1].map((sd) => { const w = new THREE.Group(); inner.add(w); mesh(tri([0, 0, 0.3], [sd * 1.1, 0.1, -0.1], [0, 0, -0.3]), mat, w); return w; });
      const neck = mesh(new THREE.BoxGeometry(0.06, 0.06, 0.6), mat, inner, 0, 0.25, 0.75); neck.rotation.x = -0.7;
      mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), mat, inner, 0, 0.2, -0.6).rotation.x = 0.6;
      const eye = mesh(new THREE.SphereGeometry(0.05, 6, 4), glow(0xff5f8f), inner, 0, 0.47, 0.98);
      PF.R.scene.add(g);
      return { g, inner, mat, eyeMat: eye.material, shardMat: mat, wings };
    },
    init(e) { e.orbit = Math.random() < 0.5 ? 1 : -1; e.ang = Math.random() * 6; },
    update(e, dt, { d, toP }) {
      const p = P();
      let ty = p.pos.y + 3.4;
      if (!common(e, dt)) switch (e.state) {
        case 'chase': {
          e.ang += dt * 0.7 * e.orbit;
          let tx = p.pos.x + Math.sin(e.ang) * 5, tz = p.pos.z + Math.cos(e.ang) * 5;
          if (Math.hypot(tx - e.home.x, tz - e.home.z) > 9 || world.groundAt(tx, tz, 0.3, p.pos.y + 1) < p.pos.y - 3) { tx = lerp(tx, e.home.x, 0.7); tz = lerp(tz, e.home.z, 0.7); }
          e.vel.x = damp(e.vel.x, (tx - e.pos.x) * 1.5, 3, dt); e.vel.z = damp(e.vel.z, (tz - e.pos.z) * 1.5, 3, dt);
          e.facing = Math.atan2(e.vel.x, e.vel.z);
          if (e.cd <= 0 && PF.player.alive && E.tokens() < 2 && d < 9) { set(e, 'windup'); e.windDur = 0.75 * diff().windup; sfx('telegraph', e.windDur); }
          break;
        }
        case 'windup':
          e.vel.x = damp(e.vel.x, 0, 6, dt); e.vel.z = damp(e.vel.z, 0, 6, dt);
          e.facing = dampAngle(e.facing, toP, 8, dt);
          ty = p.pos.y + 4.2;
          if (e.t >= e.windDur) {
            set(e, 'strike'); e.hitPlayer = false;
            const dx = p.pos.x - e.pos.x, dy = p.pos.y + 0.6 - e.pos.y, dz = p.pos.z - e.pos.z, L = Math.hypot(dx, dy, dz) || 1;
            e.dive = { x: dx / L * 17, y: dy / L * 17, z: dz / L * 17 };
            sfx('dash');
          }
          break;
        case 'strike': {
          e.pos.x += e.dive.x * dt; e.pos.y += e.dive.y * dt; e.pos.z += e.dive.z * dt;
          fx.presets.afterimage(e.pos.x, e.pos.y - 0.5, e.pos.z);
          const dd = Math.hypot(p.pos.x - e.pos.x, p.pos.y + 1 - e.pos.y, p.pos.z - e.pos.z);
          if (!e.hitPlayer && dd < 1.3) { e.hitPlayer = true; const n = Math.hypot(e.dive.x, e.dive.z) || 1; E.resolveHitOnPlayer(e, Math.round(13 * diff().dmg), e.dive.x / n, e.dive.z / n, 6, 3); }
          const g = world.groundAt(e.pos.x, e.pos.z, 0.3, e.pos.y + 0.5);
          if (e.pos.y <= g + 0.05 || e.t > 0.7) { e.pos.y = Math.max(e.pos.y, g); set(e, 'recover'); fx.presets.dust(e.pos.x, e.pos.y, e.pos.z, 6, 0.6); e.groundY = g > -1e8 ? g : e.pos.y; }
          return;
        }
        case 'recover':
          // grounded and dazed: the moment to punish it
          e.vel.x = e.vel.z = 0;
          e.pos.y = damp(e.pos.y, e.groundY, 10, dt);
          if (e.t > 1.5) { set(e, 'chase'); e.cd = 1.8 + Math.random() * diff().cd; }
          return;
      }
      if (e.state === 'stagger') ty = Math.max(world.groundAt(e.pos.x, e.pos.z, 0.3, e.pos.y + 0.5), p.pos.y);
      fly(e, dt, ty);
    },
    animate(e, dt, t) {
      const m = e.model;
      const flap = e.state === 'strike' ? -0.2 : e.state === 'recover' ? 0.5 : Math.sin(t * 9 + e.pos.x) * 0.6;
      m.wings[0].rotation.z = flap; m.wings[1].rotation.z = -flap;
      m.inner.rotation.x = e.state === 'strike' ? 0.6 : e.state === 'windup' ? -0.4 : 0;
      m.inner.position.y = e.state === 'recover' ? 0.3 : 0;
      m.inner.scale.setScalar(e.state === 'spawn' ? clamp(e.t / 0.9, 0.01, 1) : 1.2);
      flash(e, dt, 0.2);
    },
  });

  /* ---------- TOON ---------- */
  E.register('toon', {
    T: { name: 'Toon', hp: 48, R: 0.65, H: 1.4, poise: 30, color: 0xd9c8a0, knockRes: 0.9, drops: 5 },
    noPhysics: true,
    build(e) {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
      const mat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4, emissive: 0xd9c8a0, emissiveIntensity: 0 });
      const white = new THREE.MeshStandardMaterial({ color: 0xf6f0e0, roughness: 0.6 });
      const black = new THREE.MeshBasicMaterial({ color: 0x050505 });
      const body = mesh(new THREE.SphereGeometry(0.6, 18, 14), mat, inner, 0, 0.75, 0);
      [-1, 1].forEach((sd) => {
        const eye = mesh(new THREE.SphereGeometry(0.17, 12, 8), white, inner, sd * 0.2, 0.98, 0.48); eye.scale.set(0.8, 1.25, 0.5);
        mesh(new THREE.SphereGeometry(0.07, 8, 6), black, inner, sd * 0.2, 0.95, 0.58);
        mesh(new THREE.SphereGeometry(0.2, 10, 8), white, inner, sd * 0.78, 0.6, 0.15);
        mesh(new THREE.CapsuleGeometry(0.12, 0.25, 4, 8), mat, inner, sd * 0.25, 0.12, 0.05).rotation.x = Math.PI / 2;
      });
      const mouth = mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 16, Math.PI), white, inner, 0, 0.7, 0.55); mouth.rotation.z = Math.PI;
      const eyeMat = glow(0xd9c8a0, 1);
      PF.R.scene.add(g);
      return { g, inner, body, mat, eyeMat, shardMat: white };
    },
    init(e) { e.hopT = Math.random() * 0.5; },
    update(e, dt, { d, toP, nx, nz }) {
      const p = P();
      const landed = walk(e, dt);
      if (!e.alive) return;
      if (landed) { e.squash = 0.35; if (e.state === 'strike') slam(e); }
      if (common(e, dt)) return;
      e.facing = dampAngle(e.facing, toP, 6, dt);
      switch (e.state) {
        case 'chase':
          e.hopT -= dt;
          if (e.grounded) { e.vel.x = damp(e.vel.x, 0, 10, dt); e.vel.z = damp(e.vel.z, 0, 10, dt); }
          if (e.grounded && e.hopT <= 0 && PF.player.alive) {
            const side = Math.sin(e.t * 1.3) * 0.5;
            const hx = nx - nz * side, hz = nz + nx * side, L = Math.hypot(hx, hz) || 1;
            const tx = e.pos.x + (hx / L) * 2.4, tz = e.pos.z + (hz / L) * 2.4;
            if (world.groundAt(tx, tz, 0.3, e.pos.y + 0.5) > e.pos.y - 1.2) { e.vel.x = (hx / L) * 4.5; e.vel.z = (hz / L) * 4.5; e.vel.y = 6; e.grounded = false; }
            e.hopT = 0.55;
          }
          if (e.grounded && d < 5.5 && e.cd <= 0 && E.tokens() < 2 && Math.abs(p.pos.y - e.pos.y) < 2) { set(e, 'windup'); e.windDur = 0.5 * diff().windup; sfx('telegraph', e.windDur); e.tele = e.tele || fx.telegraph(2.2, 0xff3060); }
          break;
        case 'windup':
          e.vel.x = e.vel.z = 0;
          e.target = { x: p.pos.x, z: p.pos.z };
          if (e.t >= e.windDur) {
            set(e, 'strike');
            const dx = e.target.x - e.pos.x, dz = e.target.z - e.pos.z;
            if (world.groundAt(e.target.x, e.target.z, 0.3, e.pos.y + 0.5) < e.pos.y - 1.2) { set(e, 'recover'); break; }
            e.vel.x = dx / 0.8; e.vel.z = dz / 0.8; e.vel.y = 12; e.grounded = false;
            sfx('jump');
          }
          break;
        case 'strike':
          if (e.tele) e.tele.show(e.target.x, p.pos.y, e.target.z, clamp(e.t / 0.8, 0, 1));
          if (e.t > 2) set(e, 'recover');
          break;
        case 'recover':
          if (e.tele) e.tele.hide();
          e.vel.x = damp(e.vel.x, 0, 8, dt); e.vel.z = damp(e.vel.z, 0, 8, dt);
          if (e.t > 0.8) { set(e, 'chase'); e.cd = 1.5 + Math.random() * diff().cd; }
          break;
      }
    },
    animate(e, dt, t) {
      const m = e.model;
      e.squash = damp(e.squash || 0, 0, 7, dt);
      const st = e.state === 'windup' ? 0.3 : e.grounded ? 0 : -0.2;
      const k = e.squash + st;
      m.inner.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5);
      m.inner.rotation.z = Math.sin(t * 8) * 0.08;
      if (e.state === 'spawn') m.inner.scale.multiplyScalar(clamp(e.t / 0.9, 0.01, 1));
      if (e.flash > 0) { m.mat.emissive.setRGB(1, 1, 1); m.mat.emissiveIntensity = 1.5; } else m.mat.emissiveIntensity = damp(m.mat.emissiveIntensity, e.state === 'windup' ? 0.5 : 0, 10, dt);
    },
  });
  function slam(e) {
    const p = P();
    if (e.tele) e.tele.hide();
    fx.presets.slam(e.pos.x, e.pos.z, 2.2); sfx('slam'); cam.shake(0.25);
    const dd = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
    if (dd < 2.2 + 0.42 && Math.abs(p.pos.y - e.pos.y) < 1) E.resolveHitOnPlayer(e, Math.round(14 * diff().dmg), (p.pos.x - e.pos.x) / (dd || 1), (p.pos.z - e.pos.z) / (dd || 1), 7, 5);
    set(e, 'recover');
  }
})();
