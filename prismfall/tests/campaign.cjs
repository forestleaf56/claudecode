// Whole-game test through the real UI and the player's own save:
// New Game -> boot sequence -> Boot Sector -> boss -> exit portal -> results
// -> PRISM OS -> Launcher -> next Shard ... -> ROOT -> credits -> Terminal.
// Levels are walked by the route bot with real physics using only what the
// save has actually unlocked so far; bosses are finished by script once
// reached (their mechanics are covered by bosses.cjs).
const { chromium } = require('playwright');
const path = require('path');
const { runRoute } = require('./bot.cjs');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ORDER = ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term'];

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.evaluate(() => PF.Save.reset());
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.click('[data-act=newgame]');
  await page.click('[data-act=slotNew][data-slot="0"]');
  await page.waitForFunction(() => PF.game.state === 'bootseq');
  await wait(500); await page.keyboard.press('Enter');

  for (const level of ORDER) {
    if (level !== 'boot') {
      await page.click('[data-app=launcher]');
      const btn = await page.$(`[data-act=enterShard][data-shard=${level}]`);
      check(`${level}: unlocked in the Launcher`, !!btn);
      if (!btn) break;
      await btn.click();
    }
    await page.waitForFunction((l) => PF.game.state === 'play' && PF.game.levelId === l, level, { timeout: 15000 });
    await wait(900);
    const r = await runRoute(page, level, { setup: null });
    check(`${level}: route walked with the save's own unlocks`, r.done, `${r.wi}/${r.of}, ${r.falls} falls, lenses ${r.lenses}, abilities ${r.ability || '-'} ${r.log.join(' ')}`);
    if (!r.done) break;
    // the boss gate trigger is the last waypoint: finish the fight
    const boss = await page.evaluate(() => {
      PF.game.state = 'pause';
      const step = (s) => { for (let i = 0; i < s * 60; i++) PF.game.fixed(1 / 60); };
      for (let i = 0; i < 10 && !(PF.bosses.active && PF.bosses.active.state !== 'intro'); i++) step(0.5);
      const b = PF.bosses.active;
      if (!b) return { ok: false };
      const type = b.type;
      PF.enemies.killWhere((m) => m.enc === 'boss' || m.enc === 'nodes');
      if (type === 'root') b.fwDone = 2;
      b.state = 'idle'; b.hp = 1;
      b.takeHit({ dmg: 9999, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player', reflect: true, heavy: true });
      for (let i = 0; i < 40 && !PF.game.levelState.bossDone; i++) step(0.5);
      step(1);
      if (PF.game.state === 'pause') PF.game.state = 'play';
      return { ok: PF.game.levelState.bossDone, type };
    });
    check(`${level}: boss ${boss.type || '?'} defeated`, boss.ok);
    if (level === 'term') break;
    // walk into the exit portal
    const done = await page.evaluate(() => {
      const ex = PF.props.items.find((i) => i.kind === 'exit');
      if (!ex || !ex.open) return 'no exit';
      PF.game.state = 'pause';
      const P = PF.player.P;
      P.pos.set(ex.x, ex.y, ex.z + 4); P.prev.copy(P.pos);
      for (let i = 0; i < 200; i++) PF.game.fixed(1 / 60); // let the portal arm while standing outside
      P.pos.set(ex.x, ex.y, ex.z + 0.5); P.prev.copy(P.pos);
      for (let i = 0; i < 30 && PF.game.state !== 'results'; i++) PF.game.fixed(1 / 60);
      return PF.game.state;
    });
    check(`${level}: exit portal leads to the results screen`, done === 'results', done);
    await page.click('#resultsBody [data-act=toOS]');
    await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 });
  }
  // ending
  await page.waitForFunction(() => !document.getElementById('credits').classList.contains('hidden'), null, { timeout: 20000 }).catch(() => {});
  check('ROOT defeat rolls the credits', await page.evaluate(() => !document.getElementById('credits').classList.contains('hidden')));
  await page.waitForFunction(() => !document.getElementById('creditsBtn').classList.contains('hidden'), null, { timeout: 10000 }).catch(() => {});
  await page.click('#creditsBtn');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  const fin = await page.evaluate(() => { const s = PF.Save.slot; return { finished: s.finished, cleared: Object.values(s.shards).filter((x) => x.cleared).length, lenses: s.lenses.length, abilities: s.abilities.join('+') }; });
  check('save is finished with all 8 Shards, 9 lenses, 7 powers', fin.finished && fin.cleared === 8 && fin.lenses === 9 && fin.abilities.split('+').length === 7, JSON.stringify(fin));
  await page.click('[data-app=terminal]');
  check('Terminal app is unlocked after the ending', await page.evaluate(() => /Terminal/.test(document.getElementById('osWinTitle').textContent)));
  // reload: Continue resumes the finished save in the OS
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.click('[data-act=continue]');
  await page.waitForFunction(() => PF.game.state === 'bootseq' || PF.game.state === 'os');
  await wait(500); await page.keyboard.press('Enter');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 10000 }).catch(() => {});
  check('Continue after the ending returns to PRISM OS', (await page.evaluate(() => PF.game.state)) === 'os');
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} campaign checks passed`);
  process.exit(failed ? 1 : 0);
})();
