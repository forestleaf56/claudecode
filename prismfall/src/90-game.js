/* ==========================================================================
   GAME: states (title/play/pause), fixed-step loop with interpolation,
   hitstop & slow-mo, wave director, pickups, debug overlay, boot
   ========================================================================== */
PF.game = (() => {
  const { input, R, cam, world, fx, hud } = PF;
  const $ = (id) => document.getElementById(id);
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  const DIFF = {
    story: { dmg: 0.5, hp: 0.8, windup: 1.35, cd: 1.4, parry: 0.24 },
    normal: { dmg: 1, hp: 1, windup: 1, cd: 1, parry: 0.16 },
    hard: { dmg: 1.45, hp: 1.2, windup: 0.8, cd: 0.75, parry: 0.11 },
  };

  const G = {
    state: 'boot', hitstopF: 0, timeScale: 1, slowT: 0, slowScale: 1,
    wave: 0, kills: 0, between: 0, queue: [], deathT: 0, runTime: 0, time: 0,
    orbs: [], debug: false, fps: 60, frameMs: 16,
  };
  let acc = 0, last = performance.now();

  /* ---------- pickups (health orbs) ---------- */
  const orbGeo = new THREE.OctahedronGeometry(0.18, 0);
  const orbMat = PF.R.mats.glow(0x5ff0c8, 3);
  function dropOrb(x, y, z, heal) {
    const m = new THREE.Mesh(orbGeo, orbMat);
    m.scale.setScalar(heal > 20 ? 1.6 : 1);
    R.scene.add(m);
    G.orbs.push({ m, x, y: y + 1, z, vx: (Math.random() - 0.5) * 4, vy: 6, vz: (Math.random() - 0.5) * 4, heal, t: 0 });
  }
  function updateOrbs(dt) {
    const P = PF.player.P;
    for (let i = G.orbs.length - 1; i >= 0; i--) {
      const o = G.orbs[i];
      o.t += dt;
      const dx = P.pos.x - o.x, dy = P.pos.y + 1 - o.y, dz = P.pos.z - o.z;
      const d = Math.hypot(dx, dy, dz);
      if (o.t > 0.5 && d < 4 && PF.player.alive) {
        const pull = 22 * (1 - d / 4) + 6;
        o.vx = damp(o.vx, (dx / d) * pull, 8, dt); o.vy = damp(o.vy, (dy / d) * pull, 8, dt); o.vz = damp(o.vz, (dz / d) * pull, 8, dt);
      } else {
        o.vy -= 20 * dt; o.vx *= 0.98; o.vz *= 0.98;
      }
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const g = world.groundAt(o.x, o.z, 0.1, o.y) + 0.35;
      if (o.y < g) { o.y = g; o.vy = Math.abs(o.vy) * 0.45; }
      if ((o.t > 0.5 && d < 1.1 && PF.player.alive) || o.t > 18) {
        if (o.t <= 18) { PF.player.heal(o.heal); sfx('pickup'); }
        R.scene.remove(o.m); G.orbs.splice(i, 1);
      }
    }
  }
  function renderOrbs(time) {
    for (const o of G.orbs) {
      o.m.position.set(o.x, o.y + Math.sin(time * 5 + o.t) * 0.08, o.z);
      o.m.rotation.y = time * 3;
      o.m.visible = o.t < 15 || Math.floor(time * 10) % 2 === 0;
    }
  }
  PF.events.on('enemyKilled', (e) => {
    G.kills++;
    PF.Save.data.progress.kills++;
    hud.wave(G.wave, G.kills);
    if (e.type === 'brute') dropOrb(e.pos.x, e.pos.y, e.pos.z, 30);
    else if (Math.random() < 0.35) dropOrb(e.pos.x, e.pos.y, e.pos.z, 12);
  });

  /* ---------- wave director ---------- */
  function spawnPoint() {
    const P = PF.player.P;
    for (let tries = 0; tries < 40; tries++) {
      const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 13;
      const p = { x: Math.sin(a) * r, y: 0, z: Math.cos(a) * r };
      if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 8) continue;
      const q = { ...p };
      world.pushOut(q, 1.1, 2.8, false);
      if (Math.abs(q.x - p.x) + Math.abs(q.z - p.z) > 0.01) continue;
      if (world.groundAt(p.x, p.z, 1.1, 0) > 0) continue;
      return p;
    }
    return { x: 0, y: 0, z: -14 };
  }
  function startWave(n) {
    G.wave = n;
    const shard = Math.min(2 + n, 7);
    const brutes = n >= 3 ? Math.min(3, Math.floor((n - 1) / 2)) : 0;
    G.queue = [];
    for (let i = 0; i < shard; i++) G.queue.push({ type: 'shardling', t: 0.5 + i * 0.4 });
    for (let i = 0; i < brutes; i++) G.queue.push({ type: 'brute', t: 1.2 + i * 1.1 });
    hud.banner('WAVE ' + n, n === 1 ? 'Boot Sector · Proving Ground' : brutes ? `${shard} shardlings · ${brutes} brute${brutes > 1 ? 's' : ''}` : `${shard} shardlings`, 2.2);
    hud.wave(n, G.kills);
    sfx('wave');
  }
  function updateDirector(dt) {
    for (let i = G.queue.length - 1; i >= 0; i--) {
      const q = G.queue[i];
      q.t -= dt;
      if (q.t <= 0) { const p = spawnPoint(); PF.enemies.spawn(q.type, p.x, p.z); G.queue.splice(i, 1); }
    }
    const alive = PF.enemies.list.filter((e) => e.alive).length;
    PF.audio.setIntensity(alive ? 0.5 + Math.min(0.5, alive * 0.08) : 0.12);
    if (!alive && !G.queue.length && PF.player.alive) {
      if (G.between <= 0) {
        if (G.wave > 0) {
          hud.banner('WAVE CLEARED', `${G.kills} defeated`, 2.2);
          const pr = PF.Save.data.progress;
          if (G.wave > pr.bestWave) pr.bestWave = G.wave;
          PF.Save.save();
        }
        G.between = G.wave > 0 ? 3.2 : 1.2;
      } else {
        G.between -= dt;
        if (G.between <= 0) startWave(G.wave + 1);
      }
    }
    if (!PF.player.alive) {
      G.deathT += dt;
      if (G.deathT > 1.2 && !G.deathShown) { G.deathShown = true; hud.banner('SIGNAL LOST', 'Rebooting process…', 2); }
      if (G.deathT > 3.2) {
        G.deathT = 0; G.deathShown = false;
        fadeFlash(() => {
          PF.enemies.clear(); hud.clear(); G.queue = [];
          PF.player.respawn();
          G.between = 0.8; G.wave = Math.max(0, G.wave - 1);
          G.between = 1;
        });
      }
    }
  }

  /* ---------- fixed step ---------- */
  function fixed(dt) {
    PF.player.update(dt);
    PF.enemies.update(dt);
    updateOrbs(dt);
    updateDirector(dt);
    G.runTime += dt;
  }

  /* ---------- frame ---------- */
  let titleYaw = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const rdt = Math.min(0.1, (now - last) / 1000);
    last = now;
    G.time += rdt;
    G.frameMs = lerp(G.frameMs, rdt * 1000, 0.05);
    input.poll();
    if (input.consume('debug')) toggleDebug();

    let alpha = 1, animDt = rdt;
    PF.lens.update(rdt);
    if (G.state === 'play') {
      if (input.consume('pause')) { pause(true); }
      else {
        if (PF.lens.wheelOpen) G.timeScale = 0.12;
        else if (G.slowT > 0) { G.slowT -= rdt; G.timeScale = G.slowScale; } else G.timeScale = G.debugTime || damp(G.timeScale, G.debugSlow ? 0.3 : 1, 10, rdt);
        acc += rdt * G.timeScale;
        let steps = 0;
        while (acc >= PF.STEP && steps < 6) {
          acc -= PF.STEP; steps++;
          if (G.hitstopF > 0) { G.hitstopF--; continue; }
          fixed(PF.STEP);
        }
        if (steps >= 6) acc = 0;
        alpha = acc / PF.STEP;
        animDt = G.hitstopF > 0 ? 0 : rdt * G.timeScale;
      }
    }
    if (G.state === 'play' || G.state === 'pause') {
      const ad = G.state === 'pause' ? 0 : animDt;
      PF.player.animate(ad, alpha, G.time);
      PF.enemies.animate(ad, alpha, G.time);
      renderOrbs(G.time);
      if (G.state === 'play') cam.update(rdt, PF.player.root.position, PF.player.P.lock && PF.player.P.lock.alive ? PF.player.P.lock.pos : null);
      if (G.photo) { R.camera.position.copy(G.photo.p); R.camera.lookAt(G.photo.l); } // debug photo camera
      fx.update(G.state === 'pause' ? 0 : G.hitstopF > 0 ? rdt * 0.08 : rdt * G.timeScale);
      hud.update(rdt);
      R.followShadow(PF.player.P.pos);
    } else {
      // title: slow orbit around the arena
      titleYaw += rdt * 0.06;
      const c = R.camera;
      c.position.set(Math.sin(titleYaw) * 24, 9 + Math.sin(G.time * 0.2), Math.cos(titleYaw) * 24);
      c.lookAt(0, 2.2, 0);
      PF.player.root.visible = false;
      PF.lens.titleShowcase(rdt);
      fx.update(rdt);
      R.followShadow({ x: 0, z: 0 });
    }
    world.update(rdt, G.time);
    PF.audio.update(rdt);
    R.render(rdt, G.time);
    if (G.debug) updateDebug(rdt);
  }

  /* ---------- flow ---------- */
  const fade = $('fade');
  function fadeFlash(mid) {
    fade.style.transition = 'opacity .35s';
    fade.style.opacity = 1;
    setTimeout(() => { mid && mid(); fade.style.opacity = 0; }, 380);
  }
  function startRun() {
    PF.audio.init();
    fadeFlash(() => {
      $('title').classList.add('hidden');
      $('pause').classList.add('hidden');
      PF.enemies.clear(); fx.clear(); hud.clear();
      G.orbs.forEach((o) => R.scene.remove(o.m)); G.orbs.length = 0;
      G.wave = 0; G.kills = 0; G.between = 0; G.queue = []; G.deathT = 0; G.runTime = 0; G.hitstopF = 0; G.slowT = 0;
      PF.player.respawn();
      PF.player.P.iframes = 0;
      PF.lens.reset();
      G.state = 'play';
      hud.show(true);
      hud.wave(1, 0);
      input.showTouch(true);
      input.clear();
      input.lockPointer();
      PF.audio.music(true);
      PF.Save.data.progress.runs++;
      PF.Save.save();
    });
  }
  function pause(on) {
    if (on && G.state === 'play') {
      G.state = 'pause';
      $('pause').classList.remove('hidden');
      input.unlockPointer();
      input.showTouch(false);
      PF.ui.setFocus(0);
      PF.audio.setIntensity(0.05);
      PF.Save.data.progress.playtime += G.runTime; G.runTime = 0;
      PF.Save.save();
    }
  }
  function resume() {
    if (G.state !== 'pause') return;
    $('pause').classList.add('hidden');
    PF.ui.closeSheet && document.getElementById('sheet').classList.add('hidden');
    G.state = 'play';
    input.clear();
    input.showTouch(true);
    input.lockPointer();
    last = performance.now();
  }
  function toTitle() {
    fadeFlash(() => {
      $('pause').classList.add('hidden');
      PF.enemies.clear(); fx.clear(); hud.clear(); hud.show(false);
      G.orbs.forEach((o) => R.scene.remove(o.m)); G.orbs.length = 0;
      PF.player.respawn();
      G.state = 'title';
      input.showTouch(false);
      PF.audio.music(true);
      PF.audio.setIntensity(0.1);
      showTitle();
    });
  }
  function showTitle() {
    $('title').classList.remove('hidden');
    const b = PF.Save.data.progress.bestWave;
    $('bestTxt').textContent = b ? `Best: wave ${b}` : '';
    PF.ui.setFocus(0);
  }

  /* ---------- debug overlay ---------- */
  const dbg = $('debug');
  function toggleDebug() { G.debug = !G.debug; dbg.classList.toggle('hidden', !G.debug); }
  addEventListener('keydown', (e) => {
    if (!G.debug || G.state !== 'play') return;
    const P = PF.player.P;
    if (e.code === 'KeyG') { P.god = !P.god; hud.banner(P.god ? 'GOD MODE' : 'MORTAL', '', 1); }
    if (e.code === 'KeyN') { const p = spawnPoint(); PF.enemies.spawn('shardling', p.x, p.z); }
    if (e.code === 'KeyB') { const p = spawnPoint(); PF.enemies.spawn('brute', p.x, p.z); }
    if (e.code === 'KeyX') PF.enemies.killAll();
    if (e.code === 'KeyM') G.debugSlow = !G.debugSlow;
    if (e.code === 'KeyH') PF.player.heal(100);
  });
  function updateDebug(dt) {
    G.fps = lerp(G.fps, 1 / Math.max(dt, 1e-3), 0.05);
    const P = PF.player.P, info = R.renderer.info.render;
    dbg.textContent =
      `PRISMFALL ${PF.VERSION}   ${G.fps.toFixed(0)} fps  ${G.frameMs.toFixed(1)} ms\n` +
      `calls ${info.calls}  tris ${(info.triangles / 1000).toFixed(1)}k  pr ${R.pixelRatio.toFixed(2)}\n` +
      `state ${P.state}${P.atkKey && P.state === 'attack' ? ':' + P.atkKey : ''}  grounded ${P.grounded}  hp ${P.hp}\n` +
      `pos ${P.pos.x.toFixed(1)} ${P.pos.y.toFixed(2)} ${P.pos.z.toFixed(1)}  vel ${P.vel.x.toFixed(1)} ${P.vel.y.toFixed(1)} ${P.vel.z.toFixed(1)}\n` +
      `enemies ${PF.enemies.list.length}  wave ${G.wave}  ts ${G.timeScale.toFixed(2)}  device ${input.device}\n` +
      `lens ${PF.lens.current}  last switch ${PF.lens.st.lastSwitchMs.toFixed(2)} ms cpu\n` +
      `[G] god ${P.god ? 'ON' : 'off'}  [N] shardling  [B] brute  [X] kill all  [M] slow ${G.debugSlow ? 'ON' : 'off'}  [H] heal`;
  }

  /* ---------- boot ---------- */
  function boot() {
    PF.Save.load();
    R.init();
    world.build();
    $('ver').textContent = PF.VERSION;
    const unlockAudio = () => { PF.audio.init(); PF.audio.music(true); PF.audio.setIntensity(0.1); removeEventListener('pointerdown', unlockAudio); removeEventListener('keydown', unlockAudio); };
    addEventListener('pointerdown', unlockAudio);
    addEventListener('keydown', unlockAudio);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); PF.Save.save(); } });
    G.state = 'title';
    showTitle();
    requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
    setTimeout(() => { fade.style.opacity = 0; }, 60);
  }

  Object.assign(G, {
    startRun, pause, resume, toTitle, boot, fixed,
    hitstop(f) { G.hitstopF = Math.max(G.hitstopF, Math.round(f)); },
    slowmo(scale, dur) { G.slowScale = scale; G.slowT = Math.max(G.slowT, dur); },
    difficulty: () => DIFF[PF.Save.data.settings.difficulty] || DIFF.normal,
    parryWindow: () => (DIFF[PF.Save.data.settings.difficulty] || DIFF.normal).parry,
  });
  return G;
})();

PF.game.boot();
