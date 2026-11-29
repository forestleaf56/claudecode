// Story systems: new game -> boot sequence -> Boot Sector, native lens,
// collectibles, checkpoints, death/fall respawn, encounter reset, OS upgrade
// purchase, and save persistence across a reload (Continue -> PRISM OS).
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.evaluate(() => PF.Save.reset());
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  check('fresh title offers New Game, no Continue', await page.evaluate(() => !!document.querySelector('[data-act=newgame]') && !document.querySelector('[data-act=continue]')));
  await page.click('[data-act=newgame]');
  await page.click('[data-act=slotNew][data-slot="1"]');
  await page.waitForFunction(() => PF.game.state === 'bootseq');
  check('new game plays the boot sequence', true);
  await wait(600); await page.keyboard.press('Enter');
  await page.waitForFunction(() => PF.game.state === 'play' && PF.game.levelId === 'boot', null, { timeout: 15000 });
  let r = await page.evaluate(() => ({ lens: PF.lens.current, owned: [...PF.lens.st.owned].join('+'), kern: PF.dialog.busy }));
  check('Boot Sector starts in SILHOUETTE with only that lens', r.lens === 'silhouette' && r.owned === 'silhouette', JSON.stringify(r));
  await wait(1200);
  check('KERN speaks on arrival', await page.evaluate(() => PF.dialog.busy || document.getElementById('dialog').classList.contains('show')));
  await page.evaluate(() => { PF.game.state = 'pause'; window.step = (s) => { for (let i = 0; i < s * 60; i++) PF.game.fixed(1 / 60); }; });

  r = await page.evaluate(() => {
    const P = PF.player.P, sl = PF.Save.slot;
    const px0 = sl.pixels;
    P.pos.set(0, 0, -8); P.prev.copy(P.pos); step(1.5);   // walk over the pixel line
    P.pos.set(6, 0, -19); P.prev.copy(P.pos); step(0.5);   // glyph boot1
    return { px: sl.pixels - px0, glyph: sl.glyphs.includes('boot1') };
  });
  check('pixels collect into the slot', r.px > 0, '+' + r.px);
  check('glyph recovered into the slot', r.glyph);
  r = await page.evaluate(() => {
    const P = PF.player.P;
    P.pos.set(0, 4.4, -106); P.prev.copy(P.pos); step(0.5);
    const cp = PF.props.respawnPoint;
    return { id: cp && cp.id };
  });
  check('checkpoint activates', r.id === 'b1', JSON.stringify(r));
  r = await page.evaluate(() => {
    const P = PF.player.P;
    P.pos.set(0, 4.4, -100); P.prev.copy(P.pos); P.safe.set(0, 4.4, -100);
    P.pos.set(0, 4.4, -99.5); P.vel.set(0, 0, 0);
    P.pos.y = -20; // fall into the void
    PF.game.state = 'play'; PF.game.fixed(1 / 60);
    return new Promise((res) => setTimeout(() => { PF.game.state = 'pause'; res({ y: P.pos.y, z: P.pos.z, hp: P.hp, max: P.maxHp }); }, 900));
  });
  check('falling returns Echo to safe ground with a penalty', r.y > 4 && r.hp < r.max, JSON.stringify(r));
  r = await page.evaluate(async () => {
    const P = PF.player.P;
    P.pos.set(0, 4.4, -189); P.prev.copy(P.pos); step(1.5);  // trigger encounter 2
    const active = PF.props.encounters.find((e) => e.id === 'b-e2').state;
    P.hp = 1; PF.player.hurt({ dmg: 50, nx: 0, nz: 1, knock: 1 });
    PF.game.state = 'play'; await new Promise((r) => setTimeout(r, 200)); PF.game.state = 'pause';
    for (let i = 0; i < 260; i++) PF.game.fixed(1 / 60);
    await new Promise((r) => setTimeout(r, 900));
    const enc = PF.props.encounters.find((e) => e.id === 'b-e2').state;
    return { active, enc, alive: PF.player.alive, z: P.pos.z.toFixed(1), barriers: PF.world.boxes.filter((b) => b.barrier && b.active).length, deaths: PF.Save.slot.deaths };
  });
  check('death resets the encounter and respawns at the checkpoint', r.active === 'active' && r.enc === 'idle' && r.alive && r.barriers === 0 && r.deaths === 1, JSON.stringify(r));

  // softlock guards: an encounter enemy stuck outside the arena, or one nobody can reach for a long time,
  // must not keep the barriers up forever
  r = await page.evaluate(() => {
    PF.game.state = 'pause';
    const P = PF.player.P; P.god = true;
    P.pos.set(0, 4.4, -75); P.prev.copy(P.pos);
    const enc = PF.props.encounters.find((e) => e.id === 'b-e1');
    for (let i = 0; i < 120; i++) PF.game.fixed(1 / 60);
    const ens = PF.enemies.list.filter((e) => e.alive && e.enc === 'b-e1');
    const started = enc.state;
    ens.forEach((e) => { e.pos.set(60, 4.4, -75); e.prev.copy(e.pos); });   // knocked far out of the arena
    for (let i = 0; i < 240; i++) PF.game.fixed(1 / 60);
    return { started, n: ens.length, after: enc.state, barriers: PF.world.boxes.filter((b) => b.barrier && b.active).length };
  });
  check('watchdog removes encounter enemies stranded outside the arena', r.started === 'active' && r.n > 0 && r.after === 'cleared' && r.barriers === 0, JSON.stringify(r));
  r = await page.evaluate(() => {
    const P = PF.player.P;
    P.pos.set(0, 4.4, -189); P.prev.copy(P.pos);
    const enc = PF.props.encounters.find((e) => e.id === 'b-e2');
    if (enc.state !== 'idle') { enc.state = 'idle'; }
    for (let i = 0; i < 200; i++) PF.game.fixed(1 / 60);
    // pretend nobody could touch them for 80 s (e.g. stuck on an unreachable ledge)
    const t = PF.world.time;
    PF.enemies.list.filter((e) => e.alive && e.enc === 'b-e2').forEach((e) => { e.born = e.lastHit = t - 80; e.state = 'recover'; e.t = -999; });
    for (let w = 0; w < 4 && enc.state === 'active'; w++) { for (let i = 0; i < 60; i++) PF.game.fixed(1 / 60); PF.enemies.list.filter((e) => e.alive && e.enc === 'b-e2').forEach((e) => { e.born = e.lastHit = PF.world.time - 80; }); }
    return { after: enc.state };
  });
  check('watchdog clears fights left untouched for 75 s', r.after === 'cleared', JSON.stringify(r));
  await page.evaluate(() => { PF.game.state = 'play'; });

  // OS: upgrade purchase, then persistence across reload
  r = await page.evaluate(() => { PF.Save.slot.pixels = 120; PF.game.state = 'play'; PF.game.toOS(); return true; });
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 });
  await page.click('[data-app=echo]');
  await page.click('[data-act=buy][data-k=hp]');
  r = await page.evaluate(() => ({ hp: PF.Save.slot.upgrades.hp, px: PF.Save.slot.pixels }));
  check('Echo.cfg upgrade spends pixels', r.hp === 1 && r.px === 80, JSON.stringify(r));
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  check('Continue appears after reload', await page.evaluate(() => !!document.querySelector('[data-act=continue]')));
  await page.click('[data-act=continue]');
  await page.waitForFunction(() => PF.game.state === 'bootseq' || PF.game.state === 'os');
  await wait(500); await page.keyboard.press('Enter');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 10000 });
  r = await page.evaluate(() => { const s = PF.Save.slot; return { glyphs: s.glyphs.join(), up: s.upgrades.hp, deaths: s.deaths }; });
  check('save persists across reload', r.glyphs.includes('boot1') && r.up === 1 && r.deaths === 1, JSON.stringify(r));
  check('no page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} story checks passed`);
  process.exit(failed ? 1 : 0);
})();
