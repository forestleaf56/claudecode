// Headless smoke test: boots the game, plays a scripted sequence, checks
// for errors and core behaviours, and writes screenshots to tests/out/.
// Usage: node tests/smoke.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  (' + info + ')' : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|net::/.test(m.text())) errors.push(m.text()); });

  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game && PF.game.state === 'title', null, { timeout: 20000 });
  await wait(1200);
  await page.screenshot({ path: path.join(OUT, '01-title.png') });
  check('boots to title', true);

  // save round-trip
  const saved = await page.evaluate(() => { PF.Save.data.settings.sens = 1.7; PF.Save.save(); PF.Save.data.settings.sens = 1; PF.Save.load(); return PF.Save.data.settings.sens; });
  check('save round-trips', saved === 1.7, 'sens=' + saved);
  const exp = await page.evaluate(() => { const t = PF.Save.exportText(); PF.Save.data.settings.sens = 0.5; PF.Save.importText(t); return PF.Save.data.settings.sens; });
  check('save export/import', exp === 1.7);

  await page.click('[data-act=arena]');
  await page.waitForFunction(() => PF.game.state === 'play', null, { timeout: 5000 });
  check('starts run', true);
  await wait(1500); // let the first post-load frames settle
  // record every physics-step state change (headless frames are slow, so sampling by wall-clock is unreliable)
  await page.evaluate(() => {
    window.__log = [];
    const orig = PF.player.update;
    PF.player.update = (dt) => { orig(dt); const P = PF.player.P; const k = P.state + (P.state === 'attack' ? ':' + P.atkKey : ''); if (__log[__log.length - 1] !== k) __log.push(k); };
  });
  const mark = () => page.evaluate(() => __log.length);
  const since = (m) => page.evaluate((m) => __log.slice(m), m);

  // movement
  const p0 = await page.evaluate(() => ({ ...PF.player.P.pos }));
  await page.keyboard.down('KeyW');
  await page.waitForFunction((p0) => Math.hypot(PF.player.P.pos.x - p0.x, PF.player.P.pos.z - p0.z) > 2, p0, { timeout: 4000 }).catch(() => {});
  await page.keyboard.up('KeyW');
  const p1 = await page.evaluate(() => ({ ...PF.player.P.pos }));
  const moved = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  check('moves with keyboard', moved > 2, moved.toFixed(2) + 'm');

  // jump
  await page.evaluate(() => { window.__maxY = 0; const o = PF.player.update; window.__restore = o; PF.player.update = (dt) => { o(dt); __maxY = Math.max(__maxY, PF.player.P.pos.y); }; });
  await page.keyboard.down('Space'); await wait(700); await page.keyboard.up('Space'); // held past the apex even at low frame rates
  await wait(500);
  const jy = await page.evaluate(() => { PF.player.update = __restore; return __maxY; });
  check('jumps (held)', jy > 1.8, 'apex=' + jy.toFixed(2));
  await wait(900);
  const grounded = await page.evaluate(() => PF.player.P.grounded);
  check('lands', grounded);

  // wave 1 spawns
  await page.waitForFunction(() => PF.enemies.list.length > 0, null, { timeout: 8000 });
  await wait(1200);
  await page.screenshot({ path: path.join(OUT, '02-wave1.png') });
  check('wave 1 spawns enemies', true);

  // combat: put a shardling right in front of the player and attack
  await page.evaluate(() => {
    PF.player.P.god = true;
    const P = PF.player.P, e = PF.enemies.list[0];
    e.pos.set(P.pos.x + Math.sin(P.facing) * 1.6, 0, P.pos.z + Math.cos(P.facing) * 1.6);
    e.prev.copy(e.pos); e.state = 'chase'; e.cd = 5;
    window.__e = e; window.__hp = e.hp;
  });
  // drive fixed steps directly so the check does not depend on headless frame timing
  const dmg = await page.evaluate(() => {
    const st = PF.game.state; PF.game.state = 'pause';
    const P = PF.player.P; P.state = 'ground'; P.atk = null; P.iframes = 0;
    for (let i = 0; i < 3; i++) { PF.input.press('light'); PF.input.release('light'); for (let k = 0; k < 18; k++) PF.game.fixed(1 / 60); }
    PF.game.state = st;
    return window.__hp - (window.__e.alive ? window.__e.hp : 0);
  });
  check('light combo damages enemy', dmg > 0, 'dmg=' + dmg);
  await page.screenshot({ path: path.join(OUT, '03-combat.png') });

  // lock-on
  await page.keyboard.press('Tab');
  await wait(200);
  const locked = await page.evaluate(() => !!PF.player.P.lock);
  check('lock-on acquires target', locked);

  // parry: force an enemy strike into the parry window
  const parry = await page.evaluate(async () => {
    const P = PF.player.P;
    const e = PF.enemies.list.find((x) => x.alive && x.type === 'shardling');
    if (!e) return 'no enemy';
    P.iframes = 0; P.state = 'ground'; P.atk = null;
    e.pos.set(P.pos.x + Math.sin(P.facing) * 1.0, 0, P.pos.z + Math.cos(P.facing) * 1.0); e.prev.copy(e.pos);
    const m = __log.length;
    PF.input.press('parry'); PF.input.release('parry');
    await new Promise((r) => setTimeout(r, 400));
    const entered = __log.slice(m).includes('parry');
    // window test independent of frame timing
    P.state = 'parry'; P.t = 0.05; P.iframes = 0;
    const inWin = PF.player.hurt({ dmg: 10, nx: -Math.sin(P.facing), nz: -Math.cos(P.facing), knock: 3, src: e });
    P.state = 'parry'; P.t = 0.5; P.iframes = 0;
    const late = PF.player.hurt({ dmg: 10, nx: -Math.sin(P.facing), nz: -Math.cos(P.facing), knock: 3, src: e });
    return (entered ? 'entered' : 'no-entry') + ' ' + inWin + ' ' + late;
  });
  check('parry: input enters parry, window parries, late press guards', parry === 'entered parry guard', parry);

  // dodge (deterministic: no enemies, grounded, read the per-step log)
  await page.evaluate(() => { PF.enemies.clear(); PF.game.queue.length = 0; const P = PF.player.P; P.state = 'ground'; P.atk = null; P.iframes = 0; P.vel.set(0, 0, 0); P.pos.y = 0; P.grounded = true; });
  await wait(300);
  const md = await mark();
  await page.keyboard.press('ShiftLeft');
  await wait(500);
  const dseq = await since(md);
  check('dodge', dseq.includes('dodge'), dseq.join(' > '));

  // heavy charge -> spin
  await wait(600);
  await page.evaluate(() => { PF.enemies.clear(); PF.game.queue.length = 0; PF.game.between = 99; PF.player.P.iframes = 0; });
  const m1 = await mark();
  await page.keyboard.down('KeyK');
  // hold until the charge completes in game time (headless frames are slow and uneven)
  await page.waitForFunction(() => PF.player.P.charged || PF.player.P.atkKey === 'spin', null, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('KeyK');
  await wait(600);
  const seq = await since(m1);
  check('charged heavy becomes spin', seq.includes('attack:spin'), seq.join(' > '));

  // brute + slam telegraph screenshot
  await page.evaluate(() => {
    const P = PF.player.P;
    const b = PF.enemies.spawn('brute', P.pos.x + 4, P.pos.z - 3);
    b.state = 'chase'; b.t = 0;
  });
  await wait(2500);
  await page.screenshot({ path: path.join(OUT, '04-brute.png') });

  // kill everything, wave clears and next wave starts
  const nw = await page.evaluate(() => {
    const st = PF.game.state; PF.game.state = 'pause';
    PF.game.queue.length = 0; PF.enemies.killAll(); PF.game.between = 0;
    for (let i = 0; i < 900 && PF.game.wave < 2; i++) PF.game.fixed(1 / 60);
    PF.game.state = st;
    return PF.game.wave;
  });
  check('next wave starts', nw >= 2, 'wave ' + nw);

  // ledge grab + climb: record every physics step (headless frames are slow)
  const ledge = await page.evaluate(async () => {
    PF.enemies.clear(); PF.game.queue.length = 0; PF.game.between = 99;
    const P = PF.player.P;
    // the 3.4m pillar is too tall to auto-mantle, so the jump must end in a ledge grab
    P.pos.set(-11, 0, 6.9); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.facing = 0; P.state = 'ground'; P.atk = null;
    PF.cam.snapBehind(0);
    const seen = new Set(); let topY = 0;
    const st = PF.game.state; PF.game.state = 'pause';
    PF.input.press('up'); PF.input.press('jump');
    for (let i = 0; i < 200; i++) {
      PF.game.fixed(1 / 60);
      seen.add(P.state); if (P.grounded) topY = Math.max(topY, P.pos.y);
      if (P.state === 'ground' && seen.has('climb')) PF.input.release('up');
    }
    PF.input.release('jump'); PF.input.release('up');
    PF.game.state = st;
    return { hang: seen.has('hang'), climb: seen.has('climb'), topY };
  });
  check('ledge grab', ledge.hang);
  check('climbs onto ledge', ledge.climb && ledge.topY > 3.3, 'top y=' + ledge.topY.toFixed(2));

  // ---- lenses (M2) ----
  await page.evaluate(() => { window.__mixSeen = 0; const o = PF.lens.update; PF.lens.__o = o; PF.lens.update = (dt) => { o(dt); __mixSeen = Math.max(__mixSeen, PF.post.U.uMix.value); }; });
  await page.keyboard.press('Digit2');
  await page.waitForFunction(() => PF.lens.current === 'vector' && PF.lens.st.t >= 1, null, { timeout: 6000 }).catch(() => {});
  const q = await page.evaluate(() => ({ cur: PF.lens.current, mix: __mixSeen, ms: PF.lens.st.lastSwitchMs, audio: PF.audio.lens, a: PF.post.U.uLensA.value, m: PF.post.U.uMix.value }));
  check('quick key switches lens with a transition', q.cur === 'vector' && q.mix > 0.3 && q.a === 3 && q.m === 0, JSON.stringify(q));
  check('lens switch CPU cost < 4 ms', q.ms < 4, q.ms.toFixed(3) + ' ms');
  check('music/SFX re-voiced to lens', q.audio === 'vector');
  await page.keyboard.down('KeyE'); await wait(300);
  const opened = await page.evaluate(() => PF.lens.wheelOpen && PF.game.timeScale < 0.2);
  await page.keyboard.down('KeyS'); await wait(400);
  await page.keyboard.up('KeyS'); await page.keyboard.up('KeyE');
  await page.waitForFunction(() => PF.lens.current === 'paper' && PF.lens.st.t >= 1, null, { timeout: 6000 }).catch(() => {});
  const w = await page.evaluate(() => ({ cur: PF.lens.current, open: PF.lens.wheelOpen }));
  check('lens wheel opens with slowed time', opened);
  check('lens wheel selects by direction (down = Paper on the 9-lens wheel)', w.cur === 'paper' && !w.open, JSON.stringify(w));
  for (const id of ['pixel', 'blueprint', 'clay', 'ascii', 'prism']) {
    await page.evaluate((id) => PF.lens.switchTo(id), id);
    await page.waitForFunction((id) => PF.lens.current === id && PF.lens.st.t >= 1, id, { timeout: 6000 }).catch(() => {});
    await page.screenshot({ path: path.join(OUT, `08-lens-${id}.png`) });
  }
  check('all lenses reachable', (await page.evaluate(() => PF.lens.current)) === 'prism');
  // rapid switching mid-transition must not break state
  const rapid = await page.evaluate(async () => {
    for (const id of ['vector', 'pixel', 'silhouette', 'vector']) { PF.lens.switchTo(id); await new Promise((r) => setTimeout(r, 30)); }
    for (let i = 0; i < 80 && PF.lens.st.t < 1; i++) await new Promise((r) => setTimeout(r, 100));
    return PF.lens.current + ' ' + PF.post.U.uLensA.value + ' ' + PF.post.U.uMix.value;
  });
  check('rapid re-switching settles cleanly', rapid === 'vector 3 0', rapid);
  await page.evaluate(() => { PF.lens.update = PF.lens.__o; PF.lens.switchTo('prism'); });

  await page.keyboard.press('Escape');
  await wait(100);
  const ps = await page.evaluate(() => PF.game.state);
  check('pauses', ps === 'pause');
  await page.screenshot({ path: path.join(OUT, '05-pause.png') });
  await page.click('#pauseMenu [data-act=settings]');
  await wait(200);
  await page.screenshot({ path: path.join(OUT, '06-settings.png') });
  await page.click('#sheetBody [data-act=close]');
  await page.click('[data-act=resume]');
  await wait(100);
  check('resumes', (await page.evaluate(() => PF.game.state)) === 'play');

  // frame time sample
  const ms = await page.evaluate(() => PF.game.frameMs);
  console.log('INFO  avg frame time (swiftshader, not representative):', ms.toFixed(1), 'ms');

  // mobile viewport screenshot
  const mob = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  mob.on('pageerror', (e) => errors.push('mobile: ' + e.message));
  await mob.goto(url);
  await mob.waitForFunction(() => window.PF && PF.game.state === 'title');
  await mob.tap('[data-act=arena]');
  await mob.waitForFunction(() => PF.game.state === 'play');
  await wait(2500);
  await mob.screenshot({ path: path.join(OUT, '07-mobile.png') });

  check('no page/console errors', errors.length === 0, errors.slice(0, 5).join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
