// M6 + M8 checks: XP and levels, skill tree, jobs, lens-phased swatches and
// developer notes, wardrobe, completion tracking, map survey, Darkroom photo
// mode, Arcade.exe, every Style Gallery room completed with real physics,
// New Game+, the speedrun timer and Swedish coverage of the new screens.
const { chromium } = require('playwright');
const path = require('path');
const { runRoute } = require('./bot.cjs');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
const SHARDS = ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term'];
const ALL = ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay', 'ascii'];

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.evaluate(() => { PF.Save.reset(); localStorage.removeItem('prismfall-photos'); localStorage.removeItem('prismfall-maps'); });
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.evaluate(() => { window.__run = (sec, each) => { for (let i = 0; i < sec * 60; i++) { if (each) each(i); PF.game.fixed(1 / 60); } }; });

  /* ---------- XP, levels, skill tree ---------- */
  let r = await page.evaluate(async () => {
    const sl = PF.Save.startSlot(0, true); sl.intro = true;
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    PF.game.state = 'pause';
    const lv0 = PF.meta.levelInfo().lv;
    PF.meta.addXP(100 + 140 + 180, true); // to level 4
    const li = PF.meta.levelInfo(), pts = PF.meta.points();
    const hp0 = PF.player.P.maxHp, atk0 = PF.player.P.atkMult;
    const skipK3 = PF.meta.canBuy('k3');
    const b1 = PF.meta.buy('k1'), b2 = PF.meta.buy('s1');
    const hp1 = PF.player.P.maxHp, atk1 = PF.player.P.atkMult;
    const k2 = PF.meta.canBuy('k2');
    PF.meta.respec();
    const after = { pts: PF.meta.points(), hp: PF.player.P.maxHp };
    return { lv0, lv: li.lv, pts, skipK3, b1, b2, hp0, hp1, atk0, atk1, k2, after };
  });
  check('Echo levels up from XP and earns skill points', r.lv0 === 1 && r.lv === 4 && r.pts === 3, JSON.stringify({ lv: r.lv, pts: r.pts }));
  check('skills apply (Hardened Shell +15 HP, Sharp Brush +8%) and unlock in branch order', r.b1 && r.b2 && r.hp1 === r.hp0 + 15 && Math.abs(r.atk1 / r.atk0 - 1.08) < 0.001 && !r.skipK3 && r.k2, JSON.stringify(r));
  check('respec refunds every point', r.after.pts === 3 && r.after.hp === r.hp0, JSON.stringify(r.after));

  /* ---------- jobs ---------- */
  r = await page.evaluate(() => {
    const P = PF.player.P, I = PF.input;
    const measure = () => { PF.player.respawn(0, 0, 0, Math.PI); P.iframes = 0; const m = I.move; I.move = () => ({ x: 0, y: 1 }); __run(1.2); const v = Math.hypot(P.vel.x, P.vel.z); I.move = m; return v; };
    PF.meta.setJob('debugger'); const vDbg = measure();
    PF.meta.setJob('overclocker'); const vOc = measure();
    // two air dashes as Overclocker
    PF.player.respawn(0, 0, 0, Math.PI); __run(0.2);
    I.press('jump'); __run(0.15); I.release('jump');
    const dashes = [];
    for (let k = 0; k < 2; k++) { I.press('dodge'); I.release('dodge'); __run(0.05); dashes.push(P.state); __run(0.25); }
    PF.meta.setJob('compiler');
    const mod = P.mod;
    // Compiler bolt hits an enemy in front
    PF.player.respawn(0, 0, 0, Math.PI); P.facing = Math.PI;
    const e = PF.enemies.spawn('brute', 0, -6, 0); e.state = 'idle';
    __run(0.6); const hp0 = e.hp; PF.player.fireBolt(); __run(1.0, () => { P.iframes = 9; });
    const boltHit = e.hp < hp0;
    PF.enemies.clear(); PF.meta.setJob('debugger');
    return { vDbg, vOc, dashes, bolt: mod.bolt, atk: mod.atk, boltHit };
  });
  check('Overclocker runs 12% faster than Debugger', Math.abs(r.vOc / r.vDbg - 1.12) < 0.02, `${r.vDbg.toFixed(2)} -> ${r.vOc.toFixed(2)}`);
  check('Overclocker gets a second air dash', r.dashes[0] === 'airdash' && r.dashes[1] === 'airdash', r.dashes.join(','));
  check('Compiler fires a homing bolt that damages enemies', r.bolt && r.atk < 1 && r.boltHit, JSON.stringify(r));

  r = await page.evaluate(() => {
    const P = PF.player.P, sl = PF.Save.slot;
    sl.skills = { k1: 1, k2: 1, k3: 1, k4: 1 }; PF.game.applyStats();
    PF.player.respawn(0, 0, 0, Math.PI); P.iframes = 0; P.bootUsed = false;
    const res = PF.player.hurt({ dmg: 999, nx: 0, nz: 1, knock: 1 });
    const survived = P.hp === 1 && PF.player.alive;
    P.iframes = 0; P.state = 'ground';
    PF.player.hurt({ dmg: 999, nx: 0, nz: 1, knock: 1 });
    const second = PF.player.alive;
    PF.player.respawn(0, 0, 0, Math.PI); P.hp = 40; P.calmT = 0;
    __run(7);
    const regen = P.hp;
    sl.skills = {}; PF.game.applyStats();
    return { survived, second, regen };
  });
  check('Second Boot survives one lethal hit per Shard', r.survived && !r.second, JSON.stringify(r));
  check('Self-Repair regenerates out of combat', r.regen > 44, 'hp 40 -> ' + r.regen);

  /* ---------- swatches, developer notes, wardrobe, completion ---------- */
  r = await page.evaluate(async () => {
    const sl = PF.Save.slot; sl.lenses = ['prism', 'silhouette'];
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    PF.game.state = 'pause';
    const placed = PF.meta.placed.map((i) => ({ kind: i.kind, id: i.id, lens: i.lens }));
    const it = PF.meta.placed.find((i) => i.lens === 'silhouette');
    const P = PF.player.P, xp0 = sl.xp, c0 = PF.meta.completion().parts[3][1];
    PF.lens.force('prism');
    const stand = () => { P.pos.set(it.x, it.y - 1.3, it.z); P.prev.copy(P.pos); P.vel.set(0, 0, 0); __run(0.1); };
    stand(); const wrongLens = sl.swatches.length;
    PF.lens.force('silhouette'); stand();
    const got = sl.swatches.includes(it.id);
    PF.meta.setOutfit(it.id);
    const outfit = sl.outfit;
    // a note in a lens we do not own yet stays hidden
    const note = PF.meta.placed.find((i) => i.kind === 'note');
    return { placed, wrongLens, got, xp: sl.xp - xp0, outfit, id: it.id, noteLens: note.lens, noteVisible: note.g.visible, c0, c1: PF.meta.completion().parts[3][1] };
  });
  check('each Shard hides 3 palette swatches and 1 developer note, one lens each', r.placed.length === 4 && r.placed.filter((p) => p.kind === 'swatch').length === 3, r.placed.map((p) => p.kind + ':' + p.lens).join(' '));
  check('a swatch can only be collected in its lens', r.wrongLens === 0 && r.got && r.xp >= 10, JSON.stringify({ wrong: r.wrongLens, got: r.got, xp: r.xp }));
  check('collected swatches can be worn', r.outfit === r.id);
  check('a note in an unowned lens stays hidden', r.noteLens === 'ascii' && r.noteVisible === false);
  check('completion tracks collected swatches', r.c1 === r.c0 + 1, `${r.c0} -> ${r.c1}`);

  // every auto-placed collectible in every Shard stands on solid ground, clear of walls
  r = await page.evaluate(async () => {
    const sl = PF.Save.slot; sl.lenses = ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay', 'ascii'];
    const bad = [], n = {};
    for (const lv of ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term']) {
      PF.game.startShard(lv); await new Promise((r) => setTimeout(r, 900));
      PF.game.state = 'pause';
      n[lv] = PF.meta.placed.length;
      for (const it of PF.meta.placed) {
        const gy = it.y - 1.3, g = PF.world.groundAt(it.x, it.z, 0.4, gy + 0.5);
        const inWall = PF.world.boxes.some((b) => !b.barrier && it.x > b.min.x && it.x < b.max.x && it.z > b.min.z && it.z < b.max.z && b.min.y < gy + 1.8 && b.max.y > gy + 0.3);
        if (!(Math.abs(g - gy) < 0.4) || inWall) bad.push(`${it.id}@${it.x.toFixed(1)},${gy.toFixed(1)},${it.z.toFixed(1)} g=${g.toFixed(2)} wall=${inWall}`);
        // and it can actually be picked up there in its lens
        PF.lens.force(it.lens); const P = PF.player.P; P.pos.set(it.x, gy, it.z); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.iframes = 9; __run(0.1);
        if (!it.taken) bad.push(it.id + ' not collectable');
      }
    }
    return { bad, n, sw: sl.swatches.length, notes: sl.notes.length };
  });
  check('all 32 collectibles sit on solid ground and can be collected', r.bad.length === 0 && Object.values(r.n).every((v) => v === 4) && r.sw === 24 && r.notes === 8, r.bad.slice(0, 4).join(' | ') + ` sw=${r.sw} notes=${r.notes}`);

  /* ---------- map survey + fog of war ---------- */
  r = await page.evaluate(async () => {
    PF.Save.slot.shards.boot = { cleared: true, best: 200 };
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    PF.game.state = 'pause';
    const P = PF.player.P;
    for (let z = 0; z > -60; z -= 1) { P.pos.set(0, 0, z); P.prev.copy(P.pos); P.vel.set(0, 0, 0); __run(0.1); }
    const cells = PF.Save.slot.map.boot.length;
    PF.game.state = 'play';
    PF.game.toOS(); await new Promise((r) => setTimeout(r, 900));
    PF.os.openApp('map');
    const svg = document.querySelectorAll('#osWinBody .mapsvg rect').length;
    const pct = document.querySelector('#osWinBody .maplegend b').textContent;
    PF.os.back();
    return { cells, svg, pct, survey: !!PF.meta.survey('boot') };
  });
  check('map: survey recorded and explored cells tracked as you move', r.survey && r.cells > 10 && r.svg > 20 && parseInt(r.pct) > 0, JSON.stringify(r));

  /* ---------- Darkroom photo mode ---------- */
  r = await page.evaluate(async () => {
    const sl = PF.Save.slot; sl.shards.coast = { cleared: true };
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    PF.game.pause(true);
    const hasBtn = !!document.querySelector('#pauseMenu [data-act=photo]');
    document.querySelector('#pauseMenu [data-act=photo]').click();
    const st = PF.game.state;
    await new Promise((r) => setTimeout(r, 200));
    PF.input.press('light'); PF.input.release('light');           // filter
    await new Promise((r) => setTimeout(r, 100));
    PF.input.press('heavy'); PF.input.release('heavy');           // take photo
    await new Promise((r) => setTimeout(r, 400));
    const roll = PF.darkroom.roll.length, filt = PF.R.renderer.domElement.style.filter;
    PF.input.press('pause'); PF.input.release('pause');
    await new Promise((r) => setTimeout(r, 200));
    const back = PF.game.state;
    PF.game.toOS(); await new Promise((r) => setTimeout(r, 900));
    PF.os.openApp('darkroom');
    const img = !!document.querySelector('#osWinBody .dr-main img');
    document.querySelector('#osWinBody [data-act=drWall]').click();
    const wall = !!PF.Save.slot.wallpaper && document.getElementById('os').classList.contains('haswall');
    PF.os.back();
    return { hasBtn, st, roll, filt, back, img, wall, size: PF.darkroom.roll[0] && PF.darkroom.roll[0].data.length };
  });
  check('photo mode opens from the pause menu, applies filters and saves a photo', r.hasBtn && r.st === 'photo' && r.roll === 1 && r.filt.includes('grayscale') && r.size > 5000, JSON.stringify({ ...r, size: r.size }));
  check('leaving photo mode resumes play; Darkroom shows the photo and sets it as wallpaper', r.back === 'play' && r.img && r.wall);

  /* ---------- Arcade.exe ---------- */
  r = await page.evaluate(async () => {
    const sl = PF.Save.slot; sl.shards.grid = { cleared: true }; sl.shards.ink = { cleared: true };
    const px0 = sl.pixels;
    PF.os.refresh(); PF.os.openApp('arcade');
    const unlocked = [...document.querySelectorAll('#osWinBody [data-act=arcPlay]')].filter((b) => !b.disabled).length;
    document.querySelector('#osWinBody [data-act=arcPlay][data-g=snap]').click();
    await new Promise((r) => setTimeout(r, 300));
    const running = PF.arcade.running;
    const g = PF.arcade.state; g.ready = 0; g.score = 70; g.t = 39.99;
    await new Promise((r) => setTimeout(r, 300));
    const snap = Object.assign({}, sl.arcade.snap), paid = sl.pixels - px0;
    PF.events.emit('press', 'back');
    await new Promise((r) => setTimeout(r, 100));
    const stopped = !PF.arcade.running && !!document.querySelector('#osWinBody [data-act=arcPlay]');
    // vector run: lanes respond to left / right
    document.querySelector('#osWinBody [data-act=arcPlay][data-g=vector]').click(); await new Promise((r) => setTimeout(r, 200));
    PF.arcade.state.ready = 0; PF.events.emit('press', 'left'); const lane = PF.arcade.state.lane;
    PF.events.emit('press', 'back'); await new Promise((r) => setTimeout(r, 100));
    // ink beat: a press on the beat is a PERFECT
    document.querySelector('#osWinBody [data-act=arcPlay][data-g=ink]').click(); await new Promise((r) => setTimeout(r, 200));
    const ig = PF.arcade.state; ig.ready = 0; ig.t = ig.notes[0].t; PF.events.emit('press', 'confirm'); const hit = ig.notes[0].hit;
    PF.events.emit('press', 'back'); await new Promise((r) => setTimeout(r, 100));
    PF.os.back();
    return { unlocked, running, snap, paid, stopped, lane, hit };
  });
  check('Arcade.exe: three games unlock with Shards and run', r.unlocked === 3 && r.running && r.stopped, JSON.stringify(r));
  check('Snap Catch scores a gold medal and pays pixels', r.snap.medal === 3 && r.snap.best === 70 && r.paid === 35, JSON.stringify(r.snap) + ' paid ' + r.paid);
  check('Vector Run changes lanes; Ink Beat judges timing', r.lane === 0 && r.hit === 2, JSON.stringify({ lane: r.lane, hit: r.hit }));

  /* ---------- Style Gallery: every room completed with real physics ---------- */
  const gal = {};
  for (const g of ['popart', 'vapor', 'bauhaus', 'pointil', 'papyrus', 'comic']) {
    const route = await page.evaluate((g) => PF.levels['gal_' + g].route, g);
    const res = await runRoute(page, 'gal_' + g, { setup: { lenses: [], abilities: [], cleared: ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term'] }, route });
    await page.waitForFunction(() => PF.game.state === 'results', null, { timeout: 20000 }).catch(() => {});
    const out = await page.evaluate((g) => ({ state: PF.game.state, rec: PF.Save.slot.gallery[g], par: PF.levels['gal_' + g].par, lens: PF.lens.current, medal: document.querySelector('#resultsBody .medal') && document.querySelector('#resultsBody .medal').textContent }), g);
    gal[g] = { ...res, ...out };
    check(`gallery ${g}: 6 frames, portal, results in its own lens`, res.done && res.frames === 6 && out.state === 'results' && out.rec && out.rec.medal >= 1 && out.lens === g, `bot ${res.t}s, best ${out.rec && out.rec.best}s, par ${out.par}s, medal ${out.medal}, falls ${res.falls}${res.log.length ? ' ' + res.log.join(' ') : ''}`);
    await page.evaluate(() => { document.getElementById('results').classList.add('hidden'); });
  }

  /* ---------- New Game+ ---------- */
  r = await page.evaluate(async () => {
    const sl = PF.Save.slot; sl.finished = true; sl.skills = { s1: 1 }; sl.xp = 500;
    ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term'].forEach((c) => (sl.shards[c] = { cleared: true, best: 100 }));
    PF.game.toOS(); await new Promise((r) => setTimeout(r, 900));
    PF.os.openApp('saves');
    const b = document.querySelector('#osWinBody [data-act=ngplus]');
    b.click(); const confirm = b.textContent; b.click();
    const cleared = Object.values(sl.shards).filter((s) => s.cleared).length;
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    const d = PF.game.difficulty();
    PF.game.state = 'pause';
    const e = PF.enemies.spawn('shardling', 0, -8, 0); const ehp = e.hp; PF.enemies.clear();
    PF.game.state = 'play';
    return { ng: sl.ng, confirm, cleared, hp: d.hp, dmg: d.dmg, keptSkills: !!sl.skills.s1, keptXp: sl.xp >= 500, ehp, pct: PF.meta.completion().parts[0][1] };
  });
  check('New Game+ resets the Shards but keeps level, skills and collectibles', r.ng === 1 && r.cleared === 0 && r.keptSkills && r.keptXp && r.pct === 8, JSON.stringify(r));
  check('New Game+ enemies are tougher', r.hp > 1.4 && r.dmg > 1.3, `hp x${r.hp} dmg x${r.dmg}`);

  /* ---------- speedrun timer + splits ---------- */
  r = await page.evaluate(async () => {
    PF.Save.data.settings.speedrun = true;
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    await new Promise((r) => setTimeout(r, 300));
    const shown = !document.getElementById('srTimer').classList.contains('hidden') && /\d:\d\d\.\d/.test(document.getElementById('srTimer').textContent);
    PF.game.levelTime = 100; PF.game.completeLevel();
    const sl = PF.Save.slot;
    const split1 = sl.run.splits.boot;
    for (const id of ['coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term']) PF.meta.split(id, 50);
    PF.game.toOS(); await new Promise((r) => setTimeout(r, 900));
    PF.os.openApp('terminal');
    const inp = document.getElementById('termIn'); inp.value = 'speedrun'; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const term = document.getElementById('termOut').textContent;
    PF.os.back();
    PF.Save.data.settings.speedrun = false;
    return { shown, split1, best: sl.bestRun && sl.bestRun.t, term: term.includes('best run: 7:30.0') };
  });
  check('speedrun timer shows in-game; splits record per Shard; best run saved', r.shown && r.split1 === 100 && r.best === 450 && r.term, JSON.stringify(r));

  /* ---------- gamepad: Echo.cfg skill tree and job buttons work without a mouse ---------- */
  r = await page.evaluate(async () => {
    const sl = PF.Save.slot; sl.skills = {}; sl.xp = 300;
    PF.os.openApp('echo');
    const items = [...document.querySelectorAll('#osWinBody .btn')];
    const target = items.findIndex((b) => b.dataset.k === 'd1');
    PF.ui.setFocus(0);
    for (let i = 0; i < target; i++) PF.events.emit('press', 'down');
    PF.events.emit('press', 'confirm');
    const job = items.findIndex((b) => b.dataset.job === 'compiler');
    PF.ui.setFocus(job); PF.events.emit('press', 'confirm');
    PF.os.back();
    return { d1: !!sl.skills.d1, job: sl.job };
  });
  check('gamepad: skills and jobs can be chosen with the d-pad', r.d1 && r.job === 'compiler', JSON.stringify(r));

  /* ---------- autosave every 30 s; fullscreen on by default ---------- */
  r = await page.evaluate(async () => {
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    PF.game.state = 'pause';
    const sl = PF.Save.slot; sl.updated = 0;
    __run(20); const early = sl.updated;
    __run(11); const late = sl.updated;
    const icon = document.getElementById('saveIcon').classList.contains('on');
    PF.game.state = 'play';
    return { early, late, icon, fsDefault: PF.Save.data.settings.fullscreen };
  });
  check('autosave fires every 30 s of play, with a save indicator', r.early === 0 && r.late > 0 && r.icon, JSON.stringify(r));
  await page.evaluate(() => { PF.game.pause(true); });
  await page.mouse.click(8, 530); // an empty corner of the pause screen
  await page.waitForTimeout(300);
  const fs = await page.evaluate(() => ({ on: !!document.fullscreenElement, def: PF.Save.data.settings.fullscreen }));
  check('fullscreen is the default and engages on the first gesture', fs.def === true && fs.on, JSON.stringify(fs));
  await page.evaluate(() => { PF.Save.data.settings.fullscreen = false; PF.game.fullscreen(false); PF.game.resume(); });

  /* ---------- Swedish coverage of the new screens ---------- */
  r = await page.evaluate(async () => {
    const miss = new Set(), orig = PF.i18n.t;
    PF.i18n.t = (s, ...a) => { const r = orig(s, ...a); if (r === s && /[a-z]{3}/.test(s) && !/^[a-z0-9_ /.-]+$/.test(s) && !PF.i18n.known(s) && !/[åäöÅÄÖ]/.test(s)) miss.add(s); return r; };
    PF.Save.data.settings.lang = 'sv'; PF.game.applySettings();
    const sl = PF.Save.slot; sl.notes = Object.keys(PF.meta.NOTES); sl.swatches = Object.keys(PF.meta.OUTFITS).filter((k) => k !== 'default');
    PF.game.toOS(); await new Promise((r) => setTimeout(r, 900));
    for (const app of ['echo', 'codex', 'map', 'darkroom', 'arcade', 'gallery', 'saves']) { PF.os.openApp(app); PF.os.back(); }
    PF.game.startGallery('popart'); await new Promise((r) => setTimeout(r, 1200));
    PF.game.levelTime = 30; PF.game.completeLevel();
    PF.game.startShard('boot'); await new Promise((r) => setTimeout(r, 1000));
    PF.game.pause(true); PF.game.enterPhoto(); PF.game.exitPhoto();
    PF.meta.addXP(3000);
    PF.i18n.t = orig;
    PF.Save.data.settings.lang = 'en'; PF.game.applySettings();
    return [...miss];
  });
  check('Swedish: the new apps, gallery, photo mode and level-ups are translated', r.length === 0, r.slice(0, 40).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} meta checks passed`);
  process.exit(failed ? 1 : 0);
})();
