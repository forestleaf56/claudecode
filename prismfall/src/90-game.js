/* ==========================================================================
   GAME: states (title / bootseq / os / play / pause), modes (story, arena),
   fixed-step loop with interpolation, hitstop & slow-mo, level loading,
   death / fall / checkpoint flow, results, arena wave director, debug, boot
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
  const ALL_LENSES = ['prism', 'vector', 'pixel', 'silhouette', 'paper', 'toon', 'blueprint', 'clay', 'ascii'];

  const G = {
    state: 'boot', mode: 'arena', levelId: null, levelState: {},
    hitstopF: 0, timeScale: 1, slowT: 0, slowScale: 1,
    wave: 0, kills: 0, between: 0, queue: [], deathT: 0, runTime: 0, time: 0, levelTime: 0, levelDeaths: 0,
    orbs: [], debug: false, fps: 60, frameMs: 16, fallT: 0,
  };
  let acc = 0, last = performance.now();
  const slot = () => PF.Save.slot;

  /* ---------- progression helpers ---------- */
  function ownedLenses() {
    if (G.mode === 'arena') return ALL_LENSES;
    if (G.mode === 'gallery') return [PF.levels[G.levelId].lens];
    if (G.mode === 'fracture') { const sl = slot(); const own = new Set(sl ? sl.lenses : ['prism']); own.add(PF.levels.fracture.lens); return [...ALL_LENSES.filter((l) => own.has(l)), ...[...own].filter((l) => !ALL_LENSES.includes(l))]; }
    const sl = slot();
    const set = new Set(sl ? sl.lenses : ['prism']);
    const L = PF.levels[G.levelId];
    if (L && L.lens) set.add(L.lens);
    return ALL_LENSES.filter((l) => set.has(l));
  }
  function unlockLens(id) {
    const sl = slot();
    let fresh = false;
    if (sl && !sl.lenses.includes(id)) { sl.lenses.push(id); fresh = true; }
    PF.lens.setOwned(ownedLenses());
    PF.Save.save();
    syncTouchButtons();
    return fresh;
  }
  function grantAbility(id) { const sl = slot(); if (sl && !sl.abilities.includes(id)) sl.abilities.push(id); PF.Save.save(); world.lensChanged(PF.lens.st.to); syncTouchButtons(); }
  function hasAbility(id) { if (G.mode === 'arena') return true; if (G.mode === 'gallery') return false; const sl = slot(); return !!(sl && sl.abilities.includes(id)); }
  // touch buttons appear only once they do something
  function syncTouchButtons() {
    input.touchButton('interact', hasAbility('cmd'));
    input.touchButton('lens', ownedLenses().length > 1);
  }
  function applyStats() {
    syncTouchButtons();
    const sl = slot();
    const mod = PF.meta.mods();
    PF.meta.applyOutfit();
    if ((G.mode !== 'story' && G.mode !== 'fracture') || !sl) { PF.player.setStats({ maxHp: 100, atk: 1, mod }); return; }
    const hpMul = G.mode === 'fracture' ? PF.fracture.hpMul() : 1;
    PF.player.setStats({ maxHp: Math.max(20, Math.round((100 + sl.fragments.length * 10 + sl.upgrades.hp * 20 + mod.hp) * hpMul)), atk: (1 + sl.upgrades.atk * 0.1) * mod.atk, mod });
  }
  let saveIconT = 0;
  function autosave(show) {
    if (show) { const el = $('saveIcon'); el.querySelector('span').textContent = t('Saved'); el.classList.add('on'); clearTimeout(saveIconT); saveIconT = setTimeout(() => el.classList.remove('on'), 1600); }
    const sl = slot();
    if (sl) { sl.playtime += G.runTime; }
    PF.Save.data.stats.playtime += G.runTime;
    G.runTime = 0;
    PF.Save.save();
  }

  /* ---------- health orbs (dropped by enemies) ---------- */
  const orbGeo = new THREE.OctahedronGeometry(0.18, 0);
  const orbMat = PF.R.mats.glow(0x5ff0c8, 3);
  orbMat.userData.shared = true;
  function dropOrb(x, y, z, heal) {
    const m = new THREE.Mesh(orbGeo, orbMat);
    m.scale.setScalar(heal > 20 ? 1.6 : 1);
    R.scene.add(m);
    G.orbs.push({ m, x, y: y + 1, z, vx: (Math.random() - 0.5) * 4, vy: 6, vz: (Math.random() - 0.5) * 4, heal, t: 0 });
  }
  function clearOrbs() { G.orbs.forEach((o) => R.scene.remove(o.m)); G.orbs.length = 0; }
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
      } else { o.vy -= 20 * dt; o.vx *= 0.98; o.vz *= 0.98; }
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const g = world.groundAt(o.x, o.z, 0.1, o.y) + 0.35;
      if (o.y < g) { o.y = g; o.vy = Math.abs(o.vy) * 0.45; }
      if ((o.t > 0.5 && d < 1.1 && PF.player.alive) || o.t > 18 || o.y < world.killY) {
        if (o.t <= 18 && d < 1.2) { PF.player.heal(o.heal); sfx('pickup'); }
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
    if (e.silent || e.boss) return;
    G.kills++;
    PF.Save.data.stats.kills++;
    const sl = slot();
    if (sl && G.mode === 'story') sl.seen[e.type] = (sl.seen[e.type] || 0) + 1;
    PF.meta.addXP(e.type === 'brute' || e.type === 'crab' ? PF.meta.XP.brute : PF.meta.XP.kill);
    if (G.mode === 'arena') {
      hud.wave(G.wave, G.kills);
      if (e.type === 'brute') dropOrb(e.pos.x, e.pos.y, e.pos.z, 30);
      else if (Math.random() < 0.35) dropOrb(e.pos.x, e.pos.y, e.pos.z, 12);
    } else {
      PF.props.dropPixels(e.pos.x, e.pos.y, e.pos.z, e.T.drops || 3);
      if (e.type === 'brute') dropOrb(e.pos.x, e.pos.y, e.pos.z, 30);
      else if (Math.random() < 0.25) dropOrb(e.pos.x, e.pos.y, e.pos.z, 12);
    }
  });
  PF.events.on('bossDefeated', (type) => {
    if (G.levelState.onBoss) G.levelState.onBoss(type);
    const sl = slot();
    if (sl) sl.seen[type] = (sl.seen[type] || 0) + 1;
    PF.meta.addXP(PF.meta.XP.boss);
    PF.audio.setIntensity(0.2);
    autosave();
  });
  PF.events.on('glyph', () => PF.meta.addXP(PF.meta.XP.glyph));
  PF.events.on('fragment', () => PF.meta.addXP(PF.meta.XP.fragment));
  PF.events.on('playerDead', () => { G.deathT = 0; G.deathShown = false; G.levelDeaths++; const sl = slot(); if (sl && G.mode === 'story') sl.deaths++; });
  PF.events.on('playerFell', () => {
    if (G.fallT > 0 || G.state !== 'play') return;
    G.fallT = 1;
    sfx('hurt'); fx.hurt(0.6);
    fadeFlash(() => {
      const P = PF.player.P;
      const s = P.safe;
      const g = world.groundAt(s.x, s.z, 0.42, s.y + 0.1);
      const cp = PF.props.respawnPoint;
      if (g > s.y - 0.5 && g < s.y + 0.5) PF.player.respawn(s.x, g, s.z, P.facing, true);
      else if (cp) PF.player.respawn(cp.x, cp.y, cp.z, cp.facing, true);
      else { const sp = PF.levels[G.levelId].spawn; PF.player.respawn(sp.x, sp.y, sp.z, sp.facing, true); }
      if (!PF.Save.data.settings.assist) P.hp = Math.max(1, P.hp - 15);
      P.iframes = 1.2;
      cam.snapBehind(P.facing);
      PF.events.emit('playerHp');
      G.fallT = 0;
    }, 0.25);
  });

  /* ---------- arena wave director ---------- */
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
    const extra = n >= 2 ? Math.min(2, Math.floor(n / 2)) : 0;
    G.queue = [];
    for (let i = 0; i < shard; i++) G.queue.push({ type: 'shardling', t: 0.5 + i * 0.4 });
    for (let i = 0; i < brutes; i++) G.queue.push({ type: 'brute', t: 1.2 + i * 1.1 });
    for (let i = 0; i < extra; i++) G.queue.push({ type: i % 2 ? 'crab' : 'sentry', t: 1.6 + i * 0.8 });
    hud.banner('WAVE ' + n, n === 1 ? 'Proving Ground · simulation, all lenses' : `${G.queue.length} hostiles`, 2.2);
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
    if (!alive && !G.queue.length && PF.player.alive) {
      if (G.between <= 0) {
        if (G.wave > 0) {
          hud.banner('WAVE CLEARED', `${G.kills} defeated`, 2.2);
          if (G.wave > PF.Save.data.arena.bestWave) PF.Save.data.arena.bestWave = G.wave;
          PF.Save.save();
        }
        G.between = G.wave > 0 ? 3.2 : 1.2;
      } else {
        G.between -= dt;
        if (G.between <= 0) startWave(G.wave + 1);
      }
    }
  }
  function updateDeath(dt) {
    if (PF.player.alive) return;
    G.deathT += dt;
    if (G.mode === 'fracture') {
      if (G.deathT > 1.0 && !G.deathShown) { G.deathShown = true; if (PF.fracture.onDeath()) { G.deathT = 0; G.deathShown = false; } }
      return;
    }
    if (G.deathT > 1.2 && !G.deathShown) { G.deathShown = true; hud.banner('SIGNAL LOST', 'Rebooting process…', 2); }
    if (G.deathT > 3.2) {
      G.deathT = -99;
      fadeFlash(() => {
        G.deathT = 0; G.deathShown = false;
        PF.enemies.clear(); clearOrbs(); hud.clear();
        if (G.mode === 'arena') {
          G.queue = []; PF.player.respawn(0, 0, 12, Math.PI);
          G.wave = Math.max(0, G.wave - 1); G.between = 1;
        } else respawnAtCheckpoint();
      });
    }
  }
  function respawnAtCheckpoint() {
    PF.props.resetActiveEncounters();
    PF.bosses.reset();
    if (G.levelState.door) PF.world.setBarrier(G.levelState.door, false);
    const cp = PF.props.respawnPoint || PF.levels[G.levelId].spawn;
    PF.player.respawn(cp.x, cp.y, cp.z, cp.facing);
    cam.snapBehind(cp.facing);
    PF.dialog.clear();
    hud.area();
  }

  /* ---------- fixed step ---------- */
  function fixed(dt) {
    world.fixedUpdate(dt);
    PF.player.update(dt);
    PF.enemies.update(dt);
    updateOrbs(dt);
    if (G.mode === 'arena') {
      updateDirector(dt);
      const alive = PF.enemies.list.filter((e) => e.alive).length;
      PF.audio.setIntensity(alive ? 0.5 + Math.min(0.5, alive * 0.08) : 0.12);
    } else {
      PF.props.fixedUpdate(dt);
      const boss = PF.bosses.active && PF.bosses.active.alive;
      PF.audio.setBoss(!!boss && PF.bosses.active.state !== 'dying');
      const alive = PF.enemies.list.filter((e) => e.alive).length;
      PF.audio.setIntensity(boss ? 1 : alive ? 0.55 + Math.min(0.4, alive * 0.08) : 0.15);
      G.levelTime += dt;
      PF.meta.markExplored(dt);
    }
    updateDeath(dt);
    G.runTime += dt;
    // autosave every 30 s of play
    if (G.mode !== 'arena' && slot() && (G.autoT = (G.autoT || 0) + dt) >= 30) { G.autoT = 0; autosave(true); }
  }

  /* ---------- frame ---------- */
  let orbitYaw = 0;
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
    PF.meta.updateTimer();
    if (G.state === 'photo') { photoFrame(rdt); return; }
    if (G.state === 'play') {
      if (input.consume('pause')) pause(true);
      else {
        if (input.consume('confirm')) PF.dialog.skip();
        if (PF.lens.wheelOpen) G.timeScale = 0.12;
        else if (G.slowT > 0) { G.slowT -= rdt; G.timeScale = G.slowScale; } else G.timeScale = G.debugTime || damp(G.timeScale, (G.debugSlow ? 0.3 : 1) * (PF.Save.data.settings.gameSpeed || 1), 10, rdt);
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
    if (G.state === 'play' || G.state === 'pause' || G.state === 'results') {
      const ad = G.state === 'play' ? animDt : 0;
      PF.player.animate(ad, alpha, G.time);
      PF.enemies.animate(ad, alpha, G.time);
      renderOrbs(G.time);
      if (G.state === 'play') cam.update(rdt, PF.player.root.position, PF.player.P.lock && PF.player.P.lock.alive ? PF.player.P.lock.pos : null);
      fx.update(G.state !== 'play' ? 0 : G.hitstopF > 0 ? rdt * 0.08 : rdt * G.timeScale);
      if (G.mode !== 'arena') PF.props.update(rdt, G.time);
      hud.update(rdt);
      if (G.state === 'play') PF.dialog.update(rdt * Math.max(G.timeScale, 0.5));
      R.followShadow(PF.player.P.pos);
    } else {
      // title + OS: slow orbit around the current backdrop
      orbitYaw += rdt * (G.state === 'os' ? 0.05 : 0.06);
      const c = R.camera, os = G.state === 'os';
      const r = os ? 26 : 24;
      c.position.set(Math.sin(orbitYaw) * r, (os ? 6 : 9) + Math.sin(G.time * 0.2), Math.cos(orbitYaw) * r);
      c.lookAt(os ? 6 : 0, os ? 0 : 2.2, 0);
      PF.player.root.visible = false;
      if (G.state === 'title') PF.lens.titleShowcase(rdt);
      fx.update(rdt);
      R.followShadow({ x: 0, z: 0 });
    }
    world.update(rdt, G.time);
    PF.audio.update(rdt);
    if (G.debug) { R.renderer.info.autoReset = false; R.renderer.info.reset(); }
    R.render(rdt, G.time);
    if (G.debug) { G.calls = R.renderer.info.render.calls; G.tris = R.renderer.info.render.triangles; R.renderer.info.autoReset = true; }
    if (G.debug) updateDebug(rdt);
  }

  /* ---------- flow ---------- */
  const fade = $('fade');
  function fadeFlash(mid, hold = 0.38) {
    fade.style.transition = 'opacity .35s';
    fade.style.opacity = 1;
    setTimeout(() => { mid && mid(); fade.style.opacity = 0; }, hold * 1000);
  }
  function hideScreens() { ['title', 'pause', 'sheet', 'results', 'bootseq', 'credits'].forEach((id) => $(id).classList.add('hidden')); PF.os.hide(); }
  function clearPhoto() {
    if (!G.photo) return;
    G.photo = null; $('photoHud').classList.add('hidden'); document.body.classList.remove('photo'); R.renderer.domElement.style.filter = ''; PF.player.root.visible = true;
  }
  function resetRuntime() {
    clearPhoto();
    PF.enemies.clear(); PF.bosses.reset(); fx.clear(); hud.clear(); PF.dialog.clear(); clearOrbs();
    G.wave = 0; G.kills = 0; G.between = 0; G.queue = []; G.deathT = 0; G.hitstopF = 0; G.slowT = 0; G.levelTime = 0; G.levelDeaths = 0; G.fallT = 0;
  }
  const MOTES = {
    arena: { c: 0xb07cff, n: 150, vy: 0.2, size: 0.05 }, hub: { c: 0xb07cff, n: 220, vy: 0.25, size: 0.08 },
    boot: { c: 0xffd8b0, n: 220, vy: 0.15, size: 0.06, drift: 0.3 }, coast: { c: 0xffffff, n: 120, vy: 0.08, size: 0.05, drift: 0.7 },
    grid: { c: 0x5fa8ff, n: 260, vy: 0.7, size: 0.07, drift: 0.05 }, fold: { c: 0xfff6e0, n: 170, vy: -0.6, size: 0.13, drift: 0.9 },
    ink: { c: 0x1a1410, n: 220, vy: -0.08, size: 0.05, dark: true }, draft: { c: 0xffffff, n: 180, vy: 0.12, size: 0.05 },
    kiln: { c: 0xff8f4a, n: 260, vy: 1.1, size: 0.07, drift: 0.4 }, term: { c: 0x9bff9b, n: 320, vy: -2.4, size: 0.06, drift: 0 },
  };
  function loadLevel(id, mode) {
    resetRuntime();
    G.mode = mode; G.levelId = id; G.levelState = {};
    PF.props.clear();
    const L = PF.levels[id];
    PF.lens.setOwned(ownedLenses());
    PF.lens.force(L.lens || 'prism');
    world.load(L);
    PF.meta.placeCollectibles(id);
    PF.meta.recordSurvey(id);
    PF.player.P.bootUsed = false;
    fx.ambient(MOTES[id] || MOTES[L.backdrop] || (L.gallery || L.fracture ? { c: PF.world.LENS_COL[L.lens], n: 160, vy: 0.2, size: 0.07, drift: 0.4 } : null));
    PF.audio.setSong(L.fracture ? (/^(gal_|arena)/.test(L.backdrop) ? 'hub' : L.backdrop) : L.gallery ? 'hub' : id);
    try { R.renderer.compile(R.scene, R.camera); } catch (e) {} // warm shaders during the fade, not mid-play
    applyStats();
    const s = L.spawn;
    PF.player.respawn(s.x, s.y, s.z, s.facing);
    PF.player.P.iframes = 0;
    cam.snapBehind(s.facing);
    cam.st.pitch = 0.32;
  }
  /* ---------- fullscreen (default on; browsers require a user gesture) ---------- */
  function fullscreen(on) {
    const d = document, el = d.documentElement;
    try {
      if (on && !d.fullscreenElement && el.requestFullscreen) { const p = el.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); }
      else if (!on && d.fullscreenElement && d.exitFullscreen) { const p = d.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  const wantFs = () => { if (PF.Save.data.settings.fullscreen) fullscreen(true); };
  function enterPlay() {
    G.autoT = 0;
    G.state = 'play';
    hud.show(true, G.mode === 'arena' ? 'arena' : 'story');
    const sl = slot(), J = sl && (G.mode === 'story' || G.mode === 'fracture') ? PF.meta.JOBS[sl.job] : null;
    $('jobName').textContent = G.mode === 'fracture' && PF.fracture.run ? `${t('FRACTURE')} · ${t('DEPTH {0}', PF.fracture.run.depth)}` : G.mode === 'gallery' ? t('GALLERY') : J ? `${t(J.name).toUpperCase()} · ${t('LV')} ${PF.meta.levelInfo().lv}` : t('SIMULATION');
    if (G.mode === 'arena') hud.wave(1, 0);
    input.showTouch(true);
    input.clear();
    input.lockPointer();
    PF.audio.music(true);
    last = performance.now();
  }
  function startArena() {
    PF.audio.init(); wantFs();
    fadeFlash(() => {
      hideScreens();
      loadLevel('arena', 'arena');
      PF.Save.data.stats.runs++;
      PF.Save.save();
      enterPlay();
    });
  }
  function startShard(id) {
    PF.audio.init(); wantFs();
    fadeFlash(() => {
      hideScreens();
      loadLevel(id, 'story');
      const sl = slot();
      if (sl && sl.shards.boot && sl.shards.boot.cleared) ['prism', 'silhouette'].forEach((l) => { if (!sl.lenses.includes(l)) sl.lenses.push(l); });
      PF.lens.setOwned(ownedLenses());
      if (sl) { sl.lastShard = id; sl.shards[id] = sl.shards[id] || { cleared: false, best: null, runs: 0 }; sl.shards[id].runs++; }
      PF.Save.save();
      enterPlay();
      const L = PF.levels[id];
      hud.banner(t(L.name).toUpperCase(), t('Shard {0} · {1}', PF.levels.SHARDS.findIndex((s) => s.id === id) + 1, t(PF.levels.SHARDS.find((s) => s.id === id).style)), 2.6);
    }, 0.5);
  }
  function completeLevel() {
    if (G.mode === 'gallery') return completeGallery();
    if (G.mode === 'fracture') return PF.fracture.roomDone();
    const sl = slot();
    const id = G.levelId;
    const t = G.levelTime;
    if (sl) {
      const rec = (sl.shards[id] = sl.shards[id] || { cleared: false, best: null, runs: 1 });
      PF.meta.addXP(rec.cleared ? 20 : PF.meta.XP.clear, true);
      rec.cleared = true;
      if (!rec.best || t < rec.best) rec.best = t;
      PF.meta.split(id, t);
    }
    autosave();
    sfx('fanfare');
    G.state = 'results';
    input.unlockPointer(); input.showTouch(false);
    const c = PF.props.counts();
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const L = PF.levels[id];
    $('resultsBody').innerHTML = `<div class="rk">${PF.i18n.t('SHARD RESTORED')}</div><h2>${PF.i18n.t(L.name).toUpperCase()}</h2>
      <div class="rgrid"><span>${PF.i18n.t('Time')}</span><b>${fmt(t)}</b><span>${PF.i18n.t('Glyphs')}</span><b>${c.glyphs} / ${c.glyphTotal}</b><span>${PF.i18n.t('Swatches and notes')}</span><b>${PF.meta.placed.filter((i) => i.taken).length} / ${PF.meta.placed.length}</b><span>${PF.i18n.t('Echo level')}</span><b>${PF.meta.levelInfo().lv}</b><span>${PF.i18n.t('Pixels collected')}</span><b>${PF.props.levelPixels}</b><span>${PF.i18n.t('Reboots')}</span><b>${G.levelDeaths}</b></div>
      <button class="btn" data-act="toOS">${PF.i18n.t('Return to PRISM OS')}</button>`;
    $('results').classList.remove('hidden');
    PF.ui.setFocus(0);
  }
  /* ---------- Style Gallery (M8) ---------- */
  function startGallery(room) {
    PF.audio.init(); wantFs();
    const lv = PF.levels.GALLERY.find((g) => g.id === room || g.level === room);
    if (!lv) return;
    fadeFlash(() => {
      hideScreens();
      loadLevel(lv.level, 'gallery');
      G.galleryRoom = lv.id;
      enterPlay();
      hud.banner(t(lv.name).toUpperCase(), t('Style Gallery · collect 6 frames · par {0}', PF.meta.fmtT(lv.par)), 2.4);
    }, 0.5);
  }
  function completeGallery() {
    const sl = slot();
    const lv = PF.levels.GALLERY.find((g) => g.level === G.levelId);
    const tm = +G.levelTime.toFixed(2);
    let rec = null, fresh = false;
    if (sl) {
      rec = sl.gallery[lv.id] = sl.gallery[lv.id] || { best: null, medal: 0, runs: 0 };
      rec.runs++;
      if (!rec.best || tm < rec.best) { rec.best = tm; fresh = true; }
      rec.medal = Math.max(rec.medal, PF.meta.medalOf(tm, lv.par));
    }
    autosave();
    sfx('fanfare');
    G.state = 'results';
    input.unlockPointer(); input.showTouch(false);
    const medal = PF.meta.medalOf(tm, lv.par);
    const MN = ['', 'BRONZE', 'SILVER', 'GOLD'], MC = ['', '#d08a4a', '#cfd6e0', '#ffd84d'];
    $('resultsBody').innerHTML = `<div class="rk">${t('STYLE GALLERY')}</div><h2>${t(lv.name).toUpperCase()}</h2>
      <div class="medal" style="--mc:${MC[medal]}">${t(MN[medal])}</div>
      <div class="rgrid"><span>${t('Time')}</span><b>${PF.meta.fmtT(tm)}${fresh ? ' ★' : ''}</b><span>${t('Best')}</span><b>${PF.meta.fmtT(rec && rec.best)}</b><span>${t('Gold')}</span><b>${PF.meta.fmtT(lv.par)}</b><span>${t('Silver')}</span><b>${PF.meta.fmtT(lv.par * 1.35)}</b></div>
      <button class="btn" data-act="galRetry">${t('Try again')}</button>
      <button class="btn" data-act="toOS">${t('Return to PRISM OS')}</button>`;
    $('results').classList.remove('hidden');
    PF.ui.setFocus(0);
  }
  PF.events.on('osAct', ({ act, el }) => {
    if (act === 'galRetry') { $('pause').classList.add('hidden'); startGallery(G.galleryRoom); }
    if (act === 'gallery') startGallery(el.dataset.room);
    if (act === 'photo') enterPhoto();
  });

  /* ---------- Fracture Runs ---------- */
  function enterFracture(spec) {
    PF.audio.init(); wantFs();
    const carry = spec.n > 1 ? PF.player.P.hp : null;
    const run = PF.fracture.run;
    fadeFlash(() => {
      if (!run || PF.fracture.run !== run || run.spec !== spec) return; // the run ended or moved on during the fade
      hideScreens();
      loadLevel('fracture', 'fracture');
      if (carry != null) { PF.player.P.hp = Math.max(1, Math.min(carry, PF.player.P.maxHp)); PF.events.emit('playerHp'); }
      enterPlay();
      const kind = { combat: 'Fight', platform: 'Traverse', boss: 'Renderer' }[spec.type];
      const sub = t('{0} · {1}', PF.lens.info(spec.lens).name, t(kind));
      hud.banner(t('DEPTH {0}', spec.n), run.mutator ? t('{0} · {1}', sub, t(PF.fracture.MUTATORS.find((m) => m.id === run.mutator).name)) : sub, 2.2);
    }, 0.45);
  }
  function fractureOver(r, prisms, fresh, died) {
    G.state = 'results'; $('pause').classList.add('hidden');
    input.unlockPointer(); input.showTouch(false); hud.show(false);
    sfx(died ? 'death' : 'fanfare');
    const f = PF.fracture.data();
    $('resultsBody').innerHTML = `<div class="rk">${t(died ? 'PROCESS TERMINATED' : 'RUN BANKED')}${r.daily ? ' · ' + t('DAILY') : ''}</div><h2>${t('DEPTH {0}', died ? r.depth - 1 : r.depth)}</h2>
      <div class="rgrid"><span>${t('Score')}</span><b>${r.score}${fresh.score ? ' ★' : ''}</b><span>${t('Defeated')}</span><b>${r.kills}</b><span>${t('Elites')}</span><b>${r.elites}</b><span>${t('Renderers')}</span><b>${r.bosses}</b><span>${t('Boons')}</span><b>${r.boons.length}</b><span>${t('Prisms earned')}</span><b class="prism">+${prisms}</b><span>${t('Best depth')}</span><b>${f.best.depth}</b></div>
      <button class="btn" data-act="fracAgain">${t('New run')}</button>
      <button class="btn" data-act="toOS">${t('Return to PRISM OS')}</button>`;
    $('results').classList.remove('hidden');
    PF.ui.setFocus(0);
    autosave();
  }

  /* ---------- New Game+ ---------- */
  function newGamePlus() {
    if (!PF.meta.newGamePlus()) return false;
    PF.os.notify('KERN', t('New Game+ {0}: the Shards have reset and every Renderer is stronger.', slot().ng));
    PF.os.refresh();
    return true;
  }

  /* ---------- photo mode (Darkroom) ---------- */
  const FILTERS = [['None', ''], ['Mono', 'grayscale(1) contrast(1.15)'], ['Sepia', 'sepia(0.85) contrast(1.05)'], ['Vivid', 'saturate(1.6) contrast(1.1)'], ['Cool', 'hue-rotate(-25deg) saturate(1.25)'], ['Noir', 'grayscale(1) contrast(1.7) brightness(0.92)']];
  function darkroomOpen() { const sl = slot(); return G.mode !== 'arena' && !!(sl && ((sl.shards.coast && sl.shards.coast.cleared) || sl.ng > 0)); }
  function photoLenses() {
    const sl = slot();
    const base = G.mode === 'gallery' ? [] : ownedLenses();
    const gal = PF.levels.GALLERY.filter((g) => (sl && sl.gallery[g.id] && sl.gallery[g.id].medal) || (G.mode === 'gallery' && g.level === G.levelId)).map((g) => g.lens);
    return base.concat(gal.filter((l) => !base.includes(l)));
  }
  function enterPhoto() {
    if (G.state !== 'pause' || !darkroomOpen()) return;
    $('pause').classList.add('hidden');
    G.state = 'photo';
    const c = R.camera;
    const dir = new THREE.Vector3(); c.getWorldDirection(dir);
    G.photo = { p: c.position.clone(), yaw: Math.atan2(-dir.x, -dir.z), pitch: Math.asin(clamp(dir.y, -1, 1)), filter: 0, lenses: photoLenses(), li: 0, origin: c.position.clone(), lens0: PF.lens.st.to, hideEcho: false };
    G.photo.li = Math.max(0, G.photo.lenses.indexOf(PF.lens.st.to));
    PF.lens.setOwned(G.photo.lenses.concat(ALL_LENSES.filter((l) => ownedLenses().includes(l))));
    hud.show(false);
    $('photoHud').classList.remove('hidden'); document.body.classList.add('photo');
    input.clear();
    input.showTouch(true);
    input.lockPointer();
    renderPhotoHud();
  }
  function exitPhoto() {
    if (G.state !== 'photo') return;
    $('photoHud').classList.add('hidden'); document.body.classList.remove('photo');
    R.renderer.domElement.style.filter = '';
    PF.player.root.visible = true;
    PF.lens.setOwned(ownedLenses());
    if (ownedLenses().includes(G.photo.lens0)) PF.lens.force(G.photo.lens0); else PF.lens.force(ownedLenses()[0]);
    G.photo = null;
    G.state = 'pause';
    resume();
  }
  function renderPhotoHud() {
    const ph = G.photo, L = PF.lens.info(ph.lenses[ph.li] || PF.lens.st.to);
    const k = (a) => `<kbd>${String(PF.hud.key(a)).replace(' (hold)', '')}</kbd>`;
    $('photoHud').innerHTML = `<div class="ph-top"><b>${t('PHOTO MODE')}</b><span style="color:${L.color}">${L.name}</span><span>${t('Filter')}: ${t(FILTERS[ph.filter][0])}</span></div>
      <div class="ph-keys">${k('heavy')} ${t('take photo')} · ${k('light')} ${t('filter')} · ${k('lens')} ${t('lens')} · ${k('parry')} ${t('hide Echo')} · ${k('jump')}/${k('dodge')} ${t('up/down')} · ${k('pause')} ${t('exit')}</div>
      <div class="ph-btns"><button class="btn" data-ph="shot">◉ ${t('Photo')}</button><button class="btn" data-ph="filter">${t('Filter')}</button><button class="btn" data-ph="lens">${t('Lens')}</button><button class="btn" data-ph="echo">${t('Echo')}</button><button class="btn" data-ph="exit">${t('Exit')}</button></div>`;
    R.renderer.domElement.style.filter = FILTERS[ph.filter][1];
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ph]'); if (!b || G.state !== 'photo') return;
    e.stopPropagation();
    photoAct(b.dataset.ph);
  });
  function photoAct(a) {
    const ph = G.photo; if (!ph) return;
    if (a === 'shot') { G.wantShot = true; sfx('parry'); fx.flash(0); }
    if (a === 'filter') { ph.filter = (ph.filter + 1) % FILTERS.length; renderPhotoHud(); sfx('ui'); }
    if (a === 'lens' && ph.lenses.length) { ph.li = (ph.li + 1) % ph.lenses.length; PF.lens.force(ph.lenses[ph.li]); renderPhotoHud(); sfx('lensShift'); }
    if (a === 'echo') { ph.hideEcho = !ph.hideEcho; sfx('ui'); }
    if (a === 'exit') exitPhoto();
  }
  function photoFrame(rdt) {
    const ph = G.photo;
    if (input.consume('pause') || input.consume('back')) { exitPhoto(); return; }
    if (input.consume('heavy')) photoAct('shot');
    if (input.consume('light')) photoAct('filter');
    if (input.consume('lens')) photoAct('lens');
    if (input.consume('parry')) photoAct('echo');
    for (let i = 1; i <= 9; i++) if (input.consume('lens' + i)) { const id = PF.lens.LENSES[i - 1].id; const j = ph.lenses.indexOf(id); if (j >= 0) { ph.li = j; PF.lens.force(id); renderPhotoHud(); } }
    const st = PF.Save.data.settings;
    const look = input.takeLook(), pl = input.padLook();
    ph.yaw -= (look.x * 0.0025 + pl.x * 2.4 * rdt) * (st.sens || 1);
    ph.pitch = clamp(ph.pitch - (look.y * 0.0025 + pl.y * 2.0 * rdt) * (st.sens || 1) * (st.invertY ? -1 : 1), -1.4, 1.4);
    const m = input.move(), sp = 6 * rdt;
    const fx_ = -Math.sin(ph.yaw), fz = -Math.cos(ph.yaw);
    ph.p.x += (fx_ * m.y + -fz * m.x) * sp; ph.p.z += (fz * m.y + fx_ * m.x) * sp;
    ph.p.y += ((input.held('jump') ? 1 : 0) - (input.held('dodge') ? 1 : 0)) * sp;
    // stay within a bubble around where photo mode started
    const off = ph.p.clone().sub(ph.origin); if (off.length() > 18) ph.p.copy(ph.origin).add(off.setLength(18));
    const c = R.camera;
    c.position.copy(ph.p);
    c.lookAt(ph.p.x + Math.sin(ph.yaw + Math.PI) * Math.cos(ph.pitch), ph.p.y + Math.sin(ph.pitch), ph.p.z + Math.cos(ph.yaw + Math.PI) * Math.cos(ph.pitch));
    PF.player.root.visible = !ph.hideEcho;
    PF.player.animate(0, 1, G.time); PF.enemies.animate(0, 1, G.time); renderOrbs(G.time);
    fx.update(0);
    if (G.mode !== 'arena') PF.props.update(rdt, G.time);
    world.update(rdt, G.time);
    PF.audio.update(rdt);
    R.render(rdt, G.time);
    if (G.wantShot) { G.wantShot = false; PF.darkroom.capture(R.renderer.domElement, FILTERS[ph.filter][1], PF.lens.info(PF.lens.st.to).name, t(PF.levels[G.levelId].name)); }
  }

  /* ---------- ending ---------- */
  function ending() {
    const sl = slot();
    unlockLens('ascii');
    if (G.levelId === 'term' && G.mode === 'story') { PF.meta.split('term', G.levelTime); PF.meta.addXP(PF.meta.XP.clear, true); }
    if (sl && PF.Save.data.settings.difficulty === 'hard') { sl.stats2 = sl.stats2 || {}; sl.stats2.hardWin = true; }
    if (sl) { sl.finished = true; const rec = (sl.shards.term = sl.shards.term || { cleared: false, best: null, runs: 1 }); rec.cleared = true; if (!rec.best || G.levelTime < rec.best) rec.best = G.levelTime; }
    autosave();
    PF.hud.fanfare('PRISM RESTORED', 'ROOT has been rewritten', '#ffffff', 5);
    PF.dialog.say(['KERN: …it is quiet. All nine styles are running together. That has never happened before.', 'KERN: ROOT wanted one right way to draw the world. You proved it needs all of them.', 'KERN: Thank you, ECHO. Come home.']);
    setTimeout(() => {
      fadeFlash(() => {
        G.state = 'results';
        input.unlockPointer(); input.showTouch(false); hud.show(false);
        const lens = (id, n) => `<span style="color:#${PF.world.LENS_COL[id].toString(16).padStart(6, '0')}">${n}</span>`;
        const c = sl ? t('{0}/{1} glyphs · {2} heart fragments · {3} min · {4} reboots', sl.glyphs.length, Object.keys(PF.lore).length, sl.fragments.length, Math.floor(sl.playtime / 60), sl.deaths) : '';
        $('creditsRoll').innerHTML = `<h1 class="logo">PRISMFALL</h1><p class="ck">${t('PRISM RESTORED')}</p>
          <p>${lens('prism', 'Prism')} · ${lens('silhouette', 'Silhouette')} · ${lens('pixel', 'Pixel')} · ${lens('vector', 'Vector')} · ${lens('paper', 'Paper')} · ${lens('toon', 'Toon')} · ${lens('blueprint', 'Blueprint')} · ${lens('clay', 'Clay')} · ${lens('ascii', 'ASCII')}</p>
          <h3>${t('Renderers')}</h3><p>${['POST', 'Sprite King', 'Raster Hydra', 'The Origamist', 'Reel Baron', 'Architect Prime', 'Gorgo the Unbaked', 'ROOT'].map((x) => t(x)).join(' · ')}</p>
          <h3>${t('Starring')}</h3><p>${t('ECHO, a process with no style of its own')}<br>${t('KERN, what was left of the kernel')}</p>
          <h3>${t('Made of')}</h3><p>${t('One HTML file. Every model, texture, sound and note is generated in code.')}<br>${t('Rendering by Three.js r158 (MIT).')}</p>
          <h3>${t('Your run')}</h3><p>${c}</p>
          <p class="ck">${t('Thank you for playing.')}</p>`;
        $('credits').classList.remove('hidden');
        $('creditsBtn').textContent = t('Return to PRISM OS');
        PF.audio.setIntensity(0.3);
        const roll = $('creditsRoll'); roll.style.animation = 'none'; void roll.offsetWidth; roll.style.animation = '';
        setTimeout(() => { $('creditsBtn').classList.remove('hidden'); PF.ui.setFocus(0); }, 2500);
      }, 0.6);
    }, 6000);
  }
  function pause(on) {
    if (!on || G.state !== 'play') return;
    G.state = 'pause';
    const story = G.mode !== 'arena';
    $('pauseMenu').innerHTML = [
      ['resume', 'Resume'],
      G.mode === 'arena' ? ['restartArena', 'Restart simulation'] : G.mode === 'fracture' ? ['fracQuit', 'End run and bank prisms'] : ['restartCp', 'Restart from checkpoint'],
      G.mode === 'gallery' ? ['galRetry', 'Restart time trial'] : null,
      darkroomOpen() ? ['photo', 'Photo mode'] : null,
      slot() && G.mode !== 'fracture' ? ['toOS', 'Return to PRISM OS'] : null,
      ['controls', 'Controls'], ['settings', 'Settings'], ['quit', 'Quit to Title'],
    ].filter(Boolean).map(([a, l]) => `<button class="btn" data-act="${a}">${t(l)}</button>`).join('');
    $('pauseSub').textContent = story ? `${t(PF.levels[G.levelId].name)} · ${t('{0} pixels', slot() ? slot().pixels : 0)}` : `${t('Proving Ground')} · ${t('wave {0}', G.wave)}`;
    $('pause').querySelector('h2').textContent = t('PAUSED');
    $('pause').classList.remove('hidden');
    input.unlockPointer();
    input.showTouch(false);
    PF.ui.setFocus(0);
    PF.audio.setIntensity(0.05);
    autosave();
  }
  function resume() {
    if (G.state !== 'pause') return;
    $('pause').classList.add('hidden');
    $('sheet').classList.add('hidden');
    enterPlay();
  }
  function restartCheckpoint() {
    fadeFlash(() => { $('pause').classList.add('hidden'); PF.enemies.clear(); clearOrbs(); hud.clear(); respawnAtCheckpoint(); enterPlay(); });
  }
  function toTitle() {
    fadeFlash(() => {
      hideScreens();
      resetRuntime(); hud.show(false);
      PF.props.clear();
      world.load(PF.levels.arena);
      fx.ambient(MOTES.arena); PF.audio.setSong('title');
      PF.player.respawn(0, 0, 12, Math.PI);
      G.state = 'title'; G.mode = 'arena'; G.levelId = 'arena';
      input.showTouch(false); input.unlockPointer();
      PF.lens.setOwned(ALL_LENSES); PF.lens.reset();
      PF.audio.music(true); PF.audio.setIntensity(0.1);
      showTitle();
    });
  }
  function toOS() {
    fadeFlash(() => {
      hideScreens();
      resetRuntime(); hud.show(false);
      PF.props.clear();
      G.mode = 'story'; G.levelId = 'hub';
      PF.lens.setOwned(ALL_LENSES); PF.lens.force('prism');
      world.load(PF.levels.hub);
      fx.ambient(MOTES.hub); PF.audio.setSong('hub');
      G.state = 'os';
      input.showTouch(false); input.unlockPointer();
      PF.audio.setIntensity(0.08);
      PF.os.show();
    });
  }
  function showTitle() {
    const sl = PF.Save.data.active >= 0 ? PF.Save.data.slots[PF.Save.data.active] : null;
    const any = PF.Save.data.slots.some(Boolean);
    $('titleMenu').innerHTML = [
      sl ? ['continue', 'Continue', slotLabel(sl)] : null,
      ['newgame', 'New Game', ''],
      any ? ['load', 'Load Game', ''] : null,
      ['arena', 'Proving Ground', PF.Save.data.arena.bestWave ? t('Best: wave {0}', PF.Save.data.arena.bestWave) : 'Sandbox'],
      ['controls', 'Controls', ''], ['settings', 'Settings', ''],
    ].filter(Boolean).map(([a, l, s]) => `<button class="btn" data-act="${a}">${t(l)}<small>${t(s)}</small></button>`).join('');
    $('ver').textContent = PF.VERSION;
    document.querySelector('#title .tag').childNodes[0].textContent = t('Build') + ' ';
    $('titleFoot').textContent = t('Keyboard & mouse · Gamepad · Touch · Nine lenses');
    $('title').classList.remove('hidden');
    PF.ui.setFocus(0);
  }
  function slotLabel(sl) {
    const n = Object.values(sl.shards).filter((s) => s.cleared).length;
    const m = Math.floor(sl.playtime / 60);
    return t('{0}/8 shards · {1} min', n, m);
  }
  function openSlots(mode) {
    const S = PF.Save.data.slots;
    $('sheetBody').innerHTML = `<h2>${t(mode === 'new' ? 'NEW GAME' : 'LOAD GAME')}</h2>
      <p class="sheetSub">${t(mode === 'new' ? 'Choose a slot. Starting over an existing slot erases it.' : 'Choose a save to continue.')}</p>
      ${S.map((sl, i) => `<button class="btn slotbtn" data-act="${mode === 'new' ? 'slotNew' : 'slotLoad'}" data-slot="${i}" ${mode === 'load' && !sl ? 'disabled' : ''}>
        <span class="sn">${t('SLOT {0}', i + 1)}</span>${sl ? `${slotLabel(sl)} · ${t('{0} pixels', sl.pixels)}<small>${new Date(sl.updated).toLocaleDateString()}</small>` : `<em>${t('Empty')}</em>`}</button>`).join('')}
      <button class="btn" data-act="close" style="margin-top:10px">${t('Back')}</button>`;
    $('sheet').classList.remove('hidden');
    PF.ui.setFocus(0);
  }
  function chooseSlot(i, fresh) {
    if (fresh && PF.Save.data.slots[i] && !G.confirmOverwrite) {
      G.confirmOverwrite = i;
      const b = document.querySelector(`[data-slot="${i}"]`);
      if (b) b.innerHTML = `<span class="sn">${t('SLOT {0}', i + 1)}</span><b style="color:var(--p1)">${t('Erase and start over? Press again.')}</b>`;
      return;
    }
    G.confirmOverwrite = null;
    PF.Save.startSlot(i, fresh);
    $('sheet').classList.add('hidden');
    $('title').classList.add('hidden');
    const sl = slot();
    if (fresh || !sl.intro) bootSequence(true, () => { sl.intro = true; PF.Save.save(); startShard('boot'); });
    else bootSequence(false, toOS);
  }

  /* ---------- boot sequence ---------- */
  function bootSequence(long, done) {
    PF.audio.init();
    G.state = 'bootseq';
    const el = $('bootseq'), out = $('bootText');
    el.classList.remove('hidden');
    out.textContent = '';
    const sl = slot();
    const restored = sl ? Object.values(sl.shards).filter((s) => s.cleared).length : 0;
    const lines = long ? [
      'PRISM BIOS v0.93 · (c) Prism Workstations',
      'Memory check ............ 65536K OK',
      'Render core ............. FAULT',
      '  > core temperature exceeded, emergency split',
      '  > 8 render shards detached, 0 responding',
      'Kernel .................. DEGRADED (KERN online)',
      'Searching for recovery process ...',
      '  > found: ECHO.proc (no style, all styles)',
      'Mounting shard 1/8: BOOT SECTOR',
      'Launching ECHO …',
    ] : [
      'PRISM BIOS v0.93',
      'Render core ............. ' + (restored ? `${restored}/8 SHARDS RESTORED` : 'FAULT'),
      'Kernel .................. KERN online',
      'Starting PRISM OS (recovery mode) …',
    ];
    let i = 0, ch = 0, done2 = false;
    const finish = () => { if (done2) return; done2 = true; G.skipBoot = null; clearInterval(iv); removeEventListener('keydown', skip); el.removeEventListener('pointerdown', skip); input.clear(); fadeFlash(() => { el.classList.add('hidden'); done(); }); };
    const skip = (e) => { if (e.type === 'keydown' && e.repeat) return; finish(); };
    const iv = setInterval(() => {
      if (i >= lines.length) { if (++ch > 20) finish(); return; }
      const L = lines[i];
      ch += 3;
      out.textContent = lines.slice(0, i).map((x) => t(x)).join('\n') + (i ? '\n' : '') + t(L).slice(0, ch) + '▌';
      if (ch >= t(L).length) { i++; ch = 0; sfx('boot'); }
    }, 22);
    setTimeout(() => { addEventListener('keydown', skip); el.addEventListener('pointerdown', skip); G.skipBoot = finish; }, 300);
  }

  /* ---------- debug overlay ---------- */
  const dbg = $('debug');
  function toggleDebug() { G.debug = !G.debug; dbg.classList.toggle('hidden', !G.debug); }
  addEventListener('keydown', (e) => {
    if (!G.debug || G.state !== 'play') return;
    const P = PF.player.P;
    const near = () => { const a = P.facing; return { x: P.pos.x + Math.sin(a) * 6, z: P.pos.z + Math.cos(a) * 6 }; };
    if (e.code === 'KeyG') { P.god = !P.god; hud.banner(P.god ? 'GOD MODE' : 'MORTAL', '', 1); }
    if (e.code === 'KeyN') { const p = G.mode === 'arena' ? spawnPoint() : near(); PF.enemies.spawn('shardling', p.x, p.z, P.pos.y); }
    if (e.code === 'KeyB') { const p = G.mode === 'arena' ? spawnPoint() : near(); PF.enemies.spawn('brute', p.x, p.z, P.pos.y); }
    if (e.code === 'KeyX') PF.enemies.killAll();
    if (e.code === 'KeyM') G.debugSlow = !G.debugSlow;
    if (e.code === 'KeyH') PF.player.heal(999);
  });
  function updateDebug(dt) {
    G.fps = lerp(G.fps, 1 / Math.max(dt, 1e-3), 0.05);
    const P = PF.player.P, info = R.renderer.info.render;
    dbg.textContent =
      `PRISMFALL ${PF.VERSION}   ${G.fps.toFixed(0)} fps  ${G.frameMs.toFixed(1)} ms\n` +
      `calls ${G.calls || 0}  tris ${((G.tris || 0) / 1000).toFixed(1)}k  pr ${R.pixelRatio.toFixed(2)}  tier ${R.tier.name}  boxes ${world.boxes.length}\n` +
      `${G.state}/${G.mode} ${G.levelId}  player ${P.state}${P.atkKey && P.state === 'attack' ? ':' + P.atkKey : ''}  hp ${P.hp}/${P.maxHp}\n` +
      `pos ${P.pos.x.toFixed(1)} ${P.pos.y.toFixed(2)} ${P.pos.z.toFixed(1)}  vel ${P.vel.x.toFixed(1)} ${P.vel.y.toFixed(1)} ${P.vel.z.toFixed(1)}\n` +
      `enemies ${PF.enemies.list.length}  shots ${PF.enemies.shots.length}  ts ${G.timeScale.toFixed(2)}  lens ${PF.lens.current}\n` +
      `[G] god ${P.god ? 'ON' : 'off'}  [N] shardling  [B] brute  [X] kill all  [M] slow ${G.debugSlow ? 'ON' : 'off'}  [H] heal`;
  }

  /* ---------- boot ---------- */
  // apply accessibility / presentation settings that live outside the sim
  function applySettings() {
    const st = PF.Save.data.settings;
    input.applyBindings();
    document.documentElement.style.setProperty('--uis', st.uiScale || 1);
    document.body.classList.toggle('bigtext', !!st.bigText);
    document.body.classList.toggle('reduce-motion', !!st.reduceMotion);
    if (PF.i18n) PF.i18n.apply();
  }
  function boot() {
    PF.Save.load();
    applySettings();
    R.init();
    G.mode = 'arena'; G.levelId = 'arena';
    world.load(PF.levels.arena);
    fx.ambient(MOTES.arena);
    $('ver').textContent = PF.VERSION;
    // first gesture goes fullscreen when the setting is on (the default)
    const firstFs = () => { wantFs(); removeEventListener('pointerup', firstFs); removeEventListener('keyup', firstFs); };
    addEventListener('pointerup', firstFs); addEventListener('keyup', firstFs);
    addEventListener('pagehide', () => { if (slot() && G.state !== 'title') autosave(); });
    const unlockAudio = () => { PF.audio.init(); PF.audio.music(true); PF.audio.setIntensity(0.1); removeEventListener('pointerdown', unlockAudio); removeEventListener('keydown', unlockAudio); };
    addEventListener('pointerdown', unlockAudio);
    addEventListener('keydown', unlockAudio);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); autosave(); } });
    G.state = 'title';
    showTitle();
    requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
    setTimeout(() => { fade.style.opacity = 0; }, 60);
  }

  Object.assign(G, {
    startArena, startShard, pause, resume, ending, toTitle, toOS, boot, fixed, completeLevel, restartCheckpoint, openSlots, chooseSlot, showTitle,
    unlockLens, grantAbility, hasAbility, applyStats, autosave, ownedLenses, slotLabel, applySettings,
    startRun: startArena, // used by the M0-M2 tests
    hitstop(f) { G.hitstopF = Math.max(G.hitstopF, Math.round(f)); },
    slowmo(scale, dur) { G.slowScale = scale; G.slowT = Math.max(G.slowT, dur); },
    difficulty: () => {
      const d = DIFF[PF.Save.data.settings.difficulty] || DIFF.normal;
      const ng = PF.meta.ngScale();
      return ng.hp === 1 && ng.dmg === 1 ? d : Object.assign({}, d, { hp: d.hp * ng.hp, dmg: d.dmg * ng.dmg });
    },
    parryWindow: () => {
      const sl = slot();
      return (DIFF[PF.Save.data.settings.difficulty] || DIFF.normal).parry + (G.mode === 'story' && sl ? sl.upgrades.parry * 0.025 : 0) + PF.player.P.mod.parry;
    },
    enterFracture, fractureOver, startGallery, enterPhoto, exitPhoto, darkroomOpen, newGamePlus, fullscreen,
  });
  return G;
})();

PF.game.boot();
