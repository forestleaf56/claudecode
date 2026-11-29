/* ==========================================================================
   ENEMIES: Shardling (fast lunger) and Brute (armoured slammer)
   AI: chase / strafe / windup (telegraph) / strike / recover, attack tokens,
   poise & stagger, knockback & juggles, parry interaction
   ========================================================================== */
PF.enemies = (() => {
  const { world, fx, cam } = PF;
  const scene = PF.R.scene;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  const list = [];
  const MAX_TOKENS = 2;
  const G = 30;

  const TYPES = {
    shardling: { hp: 42, R: 0.55, H: 1.6, speed: 4.8, poise: 26, dmg: 12, trigger: 4.3, windup: 0.55, strikeT: 0.24, lungeV: 14, recover: 0.75, cd: [1.1, 2.2], color: 0xff5f8f, scale: 1, knockRes: 1, armor: false },
    brute: { hp: 150, R: 1.05, H: 2.8, speed: 2.7, poise: 95, dmg: 24, trigger: 3.0, windup: 0.95, strikeT: 0.15, slamR: 3.5, recover: 1.15, cd: [2.0, 3.2], color: 0xb07cff, scale: 1.7, knockRes: 0.3, armor: true },
  };

  const geo = {
    body: new THREE.OctahedronGeometry(0.5, 0),
    shard: new THREE.TetrahedronGeometry(0.16, 0),
    eye: new THREE.BoxGeometry(0.34, 0.07, 0.08),
    fist: new THREE.BoxGeometry(0.5, 0.5, 0.5),
    halo: new THREE.TorusGeometry(0.62, 0.025, 6, 40),
  };

  function buildModel(T) {
    const g = new THREE.Group();
    const inner = new THREE.Group(); inner.position.y = 0.9 * T.scale; g.add(inner);
    const mat = new THREE.MeshStandardMaterial({ color: 0x2c2846, emissive: T.color, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.4, flatShading: true });
    const body = new THREE.Mesh(geo.body, mat);
    body.scale.set(0.95 * T.scale, 1.45 * T.scale, 0.95 * T.scale);
    body.castShadow = true;
    inner.add(body);
    const eyeMat = new THREE.MeshBasicMaterial({ color: T.color, toneMapped: false });
    const eye = new THREE.Mesh(geo.eye, eyeMat);
    eye.position.set(0, 0.12 * T.scale, 0.36 * T.scale); eye.scale.setScalar(T.scale);
    inner.add(eye);
    const halo = new THREE.Mesh(geo.halo, eyeMat);
    halo.rotation.x = Math.PI / 2; halo.scale.setScalar(T.scale); halo.position.y = -0.15 * T.scale;
    inner.add(halo);
    const orbit = new THREE.Group(); inner.add(orbit);
    const shardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: T.color, emissiveIntensity: 0.6, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(geo.shard, shardMat);
      const a = (i / 3) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.85 * T.scale, 0, Math.sin(a) * 0.85 * T.scale);
      s.scale.setScalar(T.scale); s.castShadow = true;
      orbit.add(s);
    }
    const fists = [];
    if (T.slamR) {
      [-1, 1].forEach((sd) => {
        const f = new THREE.Mesh(geo.fist, mat);
        f.position.set(sd * 1.05 * T.scale * 0.75, -0.1, 0.25);
        f.castShadow = true;
        inner.add(f); fists.push(f);
      });
    }
    scene.add(g);
    return { g, inner, body, mat, eye, eyeMat, orbit, shardMat, halo, fists };
  }

  function tokensInUse() { return list.filter((e) => e.alive && (e.state === 'windup' || e.state === 'strike')).length; }

  function spawn(type, x, z) {
    const T = TYPES[type];
    const diff = PF.game.difficulty();
    const e = {
      type, T, R: T.R, H: T.H,
      pos: new THREE.Vector3(x, 0, z), prev: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(),
      facing: 0, hp: Math.round(T.hp * diff.hp), maxHp: Math.round(T.hp * diff.hp), poise: T.poise,
      state: 'spawn', t: 0, cd: 1 + Math.random(), alive: true, flash: 0, strafe: Math.random() < 0.5 ? 1 : -1,
      grounded: true, hitPlayer: false, shownBar: 0, id: Math.random().toString(36).slice(2, 7),
      model: buildModel(T), tele: T.slamR ? fx.telegraph(T.slamR) : null,
      get staggered() { return this.state === 'stagger'; },
      get invuln() { return this.state === 'spawn' || !this.alive; },
    };
    const p = PF.player.P.pos;
    e.facing = Math.atan2(p.x - x, p.z - z);
    e.takeHit = (h) => takeHit(e, h);
    e.model.g.position.copy(e.pos);
    list.push(e);
    fx.presets.spawnPillar(x, z, T.color);
    sfx('spawn');
    return e;
  }

  function setState(e, s) { e.state = s; e.t = 0; }

  function takeHit(e, h) {
    if (e.invuln) return;
    e.hp -= h.dmg;
    e.flash = 0.1;
    e.shownBar = 3;
    e.poise -= h.poise;
    const kr = e.T.knockRes;
    e.vel.x = h.nx * h.knock * kr; e.vel.z = h.nz * h.knock * kr;
    if (h.launch && (!e.T.armor || e.state === 'stagger')) { e.vel.y = h.launch * kr + (e.grounded ? 0 : 2); e.grounded = false; }
    else if (!e.grounded && h.air) e.vel.y = Math.max(e.vel.y, 3); // keep juggles alive
    if (e.hp <= 0) return die(e);
    if (e.poise <= 0 && e.state !== 'stagger') { stagger(e, 1.4); return; }
    const armored = e.T.armor && (e.state === 'windup' || e.state === 'strike');
    if (!armored && e.state !== 'stagger') { setState(e, 'hitstun'); if (e.tele) e.tele.hide(); }
  }

  function stagger(e, dur) {
    setState(e, 'stagger');
    e.stagDur = dur;
    e.poise = 0;
    if (e.tele) e.tele.hide();
    fx.number(e.pos.x, e.pos.y + e.H + 0.6, e.pos.z, 'BREAK', 'txt');
    sfx('crit');
  }

  function die(e) {
    e.alive = false;
    if (e.tele) e.tele.dispose();
    const c = e.T.color;
    fx.presets.shatter(e.pos.x, e.pos.y + e.H * 0.5, e.pos.z, c, e.type === 'brute' ? 30 : 16, e.T.scale);
    cam.shake(e.type === 'brute' ? 0.5 : 0.25);
    PF.game.hitstop(e.type === 'brute' ? 10 : 6);
    sfx('shatter');
    scene.remove(e.model.g);
    e.model.mat.dispose(); e.model.shardMat.dispose(); e.model.eyeMat.dispose();
    PF.events.emit('enemyKilled', e);
  }

  /* ---------- AI ---------- */
  function update(dt) {
    const pl = PF.player;
    const P = pl.P;
    const diff = PF.game.difficulty();
    for (let i = list.length - 1; i >= 0; i--) if (!list[i].alive) list.splice(i, 1);

    for (const e of list) {
      e.prev.copy(e.pos);
      e.t += dt; e.cd -= dt; e.flash -= dt; e.shownBar -= dt;
      const T = e.T;
      const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z;
      const d = Math.hypot(dx, dz);
      const toP = Math.atan2(dx, dz);
      const nx = d > 0.01 ? dx / d : 0, nz = d > 0.01 ? dz / d : 1;
      let mvx = 0, mvz = 0, sp = 0;

      switch (e.state) {
        case 'spawn':
          if (e.t > 0.9) setState(e, 'chase');
          break;
        case 'chase': {
          e.facing = dampAngle(e.facing, toP, 6, dt);
          if (!pl.alive) { sp = T.speed * 0.3; mvx = -nx; mvz = -nz; break; }
          const want = T.trigger - 0.6;
          if (d > want + 1.5) { mvx = nx; mvz = nz; sp = T.speed; }
          else {
            // circle the player while waiting for a token
            mvx = -nz * e.strafe + nx * (d - want) * 0.4; mvz = nx * e.strafe + nz * (d - want) * 0.4;
            sp = T.speed * 0.45;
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
          if (k < 0.75) e.facing = dampAngle(e.facing, toP, 9, dt);
          if (e.type === 'shardling') { mvx = -Math.sin(e.facing); mvz = -Math.cos(e.facing); sp = 1.2; } // rear back
          if (e.tele) e.tele.show(e.pos.x, e.pos.y, e.pos.z, k);
          if (k >= 1) { setState(e, 'strike'); e.hitPlayer = false; strikeStart(e); }
          break;
        }
        case 'strike': {
          if (e.type === 'shardling') {
            e.vel.x = Math.sin(e.facing) * T.lungeV; e.vel.z = Math.cos(e.facing) * T.lungeV;
            if (!e.hitPlayer && d < e.R + 0.42 + 0.7 && Math.abs(P.pos.y - e.pos.y) < 1.6) {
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

      // separation from other enemies
      for (const o of list) {
        if (o === e || !o.alive) continue;
        const sx = e.pos.x - o.pos.x, sz = e.pos.z - o.pos.z;
        const sd = Math.hypot(sx, sz), min = e.R + o.R + 0.3;
        if (sd < min && sd > 0.001) { e.pos.x += (sx / sd) * (min - sd) * 0.5; e.pos.z += (sz / sd) * (min - sd) * 0.5; }
      }
      // keep off the player
      const pd = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z), pmin = e.R + 0.42;
      if (pd < pmin && pd > 0.001 && Math.abs(P.pos.y - e.pos.y) < 1.5 && e.state !== 'strike') {
        e.pos.x += ((e.pos.x - P.pos.x) / pd) * (pmin - pd);
        e.pos.z += ((e.pos.z - P.pos.z) / pd) * (pmin - pd);
      }

      // locomotion + physics
      const ml = Math.hypot(mvx, mvz);
      if (ml > 0) { mvx /= ml; mvz /= ml; }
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
      if (e.pos.y < -10) { e.pos.set(0, 0, 0); e.vel.set(0, 0, 0); }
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
    } else {
      sfx('swing', 0.6);
    }
  }

  function resolveHitOnPlayer(e, dmg, nx, nz, knock, launch) {
    const r = PF.player.hurt({ dmg, nx, nz, knock, launch, src: e });
    if (r === 'parry') {
      stagger(e, e.type === 'brute' ? 2.0 : 1.7);
      e.vel.x = -nx * 6 * e.T.knockRes; e.vel.z = -nz * 6 * e.T.knockRes;
      e.flash = 0.15;
    } else if (r === 'guard') {
      e.vel.x = -nx * 2; e.vel.z = -nz * 2;
      setState(e, 'recover');
    }
  }

  /* ---------- render-time animation ---------- */
  const red = new THREE.Color(0xff2050), white = new THREE.Color(0xffffff), tmpC = new THREE.Color();
  function animate(dt, alpha, time) {
    for (const e of list) {
      if (!e.alive) continue;
      const m = e.model;
      m.g.position.lerpVectors(e.prev, e.pos, alpha);
      m.g.rotation.y = e.facing;
      const T = e.T;
      let bob = Math.sin(time * 3 + e.pos.x) * 0.08;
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
        else { m.fists.forEach((f) => (f.position.y = -0.1 + k * 1.4)); bob += k * 0.3; }
        spin = 1.5 + k * 14;
      } else if (e.state === 'strike') {
        emis = 2.6; tmpC.copy(red);
        if (e.type === 'shardling') { tilt = 0.7; sy = 0.8; sx = 1.15; }
        else { m.fists.forEach((f) => (f.position.y = -0.6)); bob -= 0.3; }
      } else if (e.state === 'recover') {
        const k = clamp(e.t / T.recover, 0, 1);
        emis = 0.1; tilt = 0.4 * (1 - k);
        m.fists.forEach((f) => (f.position.y = lerp(-0.6, -0.1, k)));
      } else if (e.state === 'hitstun') {
        tilt = -0.35; sx = 1.12; sy = 0.88;
      } else if (e.state === 'stagger') {
        tilt = Math.sin(time * 8) * 0.25; emis = 0.05; spin = 0.3;
        tmpC.set(0xffd88a);
      }
      if (e.state !== 'windup') { m.inner.position.x = damp(m.inner.position.x, 0, 20, dt); m.inner.position.z = damp(m.inner.position.z, 0, 20, dt); }
      if (e.flash > 0) { m.mat.emissive.copy(white); m.mat.emissiveIntensity = 2.5; }
      else { m.mat.emissive.copy(tmpC); m.mat.emissiveIntensity = damp(m.mat.emissiveIntensity, emis, 14, dt); }
      m.eyeMat.color.copy(tmpC);
      m.inner.position.y = 0.9 * T.scale + bob;
      m.inner.rotation.x = damp(m.inner.rotation.x, tilt, 12, dt);
      m.inner.scale.set(sx, sy, sx);
      m.orbit.rotation.y += dt * spin;
      m.body.rotation.y += dt * 0.6;
      m.halo.rotation.z += dt * 2;
    }
  }

  function clear() {
    for (const e of list) { if (e.alive) { scene.remove(e.model.g); if (e.tele) e.tele.dispose(); } e.alive = false; }
    list.length = 0;
  }

  return { list, TYPES, spawn, update, animate, clear, stagger,
    killAll() { list.slice().forEach((e) => e.alive && e.takeHit({ dmg: 9999, nx: 0, nz: 1, knock: 0, poise: 0 })); },
  };
})();
