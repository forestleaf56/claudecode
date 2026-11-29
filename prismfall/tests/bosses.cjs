// Boss mechanics: drives fixed steps directly (fast, deterministic-ish) and
// checks attack cycles, phase changes, reflects, the Sprite King's lens
// shield and tile drops, and the defeat -> lens unlock -> exit flow.
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');

  const setup = (level, lenses, bossPos) => page.evaluate(async ([level, lenses, bossPos]) => {
    PF.Save.startSlot(2, true); const sl = PF.Save.slot; sl.intro = true; sl.lenses = lenses; sl.shards.boot = { cleared: level === 'coast' };
    PF.game.startShard(level);
    await new Promise((r) => setTimeout(r, 900));
    PF.game.state = 'pause';
    const P = PF.player.P; P.god = true;
    P.pos.set(bossPos[0], bossPos[1], bossPos[2]); P.prev.copy(P.pos); P.safe.copy(P.pos);
    window.__run = (sec, each) => { const states = new Set(); for (let i = 0; i < sec * 60; i++) { if (each) each(i); PF.game.fixed(1 / 60); const b = PF.bosses.active; if (b) states.add(b.state); } return [...states]; };
  }, [level, lenses, bossPos]);

  /* ---------------- POST ---------------- */
  await setup('boot', ['prism', 'silhouette'], [0, 8, -277]);
  let r = await page.evaluate(() => { const s = __run(30); const b = PF.bosses.active; return { s, type: b && b.type, hpk: b && b.hp / b.maxHp, playerHit: PF.player.P.iframes > -99 }; });
  check('POST spawns at the arena trigger', r.type === 'post');
  check('POST cycles its attacks', ['slam', 'beep', 'sweep'].every((x) => r.s.includes(x)), r.s.join(','));
  r = await page.evaluate(() => {
    const b = PF.bosses.active, P = PF.player.P;
    // reflect: a beep code fired at the player during the parry window
    P.state = 'parry'; P.t = 0.02; P.iframes = 0; P.facing = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z);
    const hp0 = b.hp;
    const dx = P.pos.x - b.pos.x, dz = P.pos.z - b.pos.z, L = Math.hypot(dx, dz);
    PF.enemies.shoot(P.pos.x - dx / L * 2, P.pos.y + 1, P.pos.z - dz / L * 2, dx / L * 10, 0, dz / L * 10, { owner: b, dmg: 10 });
    for (let i = 0; i < 180; i++) { if (i < 10) { P.state = 'parry'; P.t = 0.02; } PF.game.fixed(1 / 60); }
    return { dmg: hp0 - b.hp };
  });
  check('parried beep code reflects into POST', r.dmg > 0, 'dmg ' + r.dmg);
  r = await page.evaluate(() => {
    const b = PF.bosses.active; b.hp = Math.round(b.maxHp * 0.52);
    b.takeHit({ dmg: 30, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    const s = __run(25);
    return { phase: b.phase, s, minions: PF.enemies.list.filter((m) => m.enc === 'boss').length };
  });
  check('POST enters safe mode at half health', r.phase === 2);
  check('safe mode summons and triple-slams', r.s.includes('summon') && r.s.includes('slam3'), r.s.join(','));
  r = await page.evaluate(async () => {
    const b = PF.bosses.active; b.hp = 5; b.state = 'idle';
    b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    __run(4);
    return { alive: b.alive, done: PF.game.levelState.bossDone, lenses: PF.Save.slot.lenses.join('+'), active: !!PF.bosses.active };
  });
  check('POST defeat unlocks SILHOUETTE and opens the exit', !r.alive && r.done && r.lenses.includes('silhouette') && !r.active, JSON.stringify(r));

  /* ---------------- SPRITE KING ---------------- */
  await setup('coast', ['prism', 'silhouette'], [0, 13.4, -205]);
  r = await page.evaluate(() => { __run(4); const b = PF.bosses.active; return { type: b && b.type, vuln: b && b.vuln }; });
  check('Sprite King spawns', r.type === 'spriteKing' && r.vuln === 'pixel', JSON.stringify(r));
  r = await page.evaluate(() => {
    const b = PF.bosses.active; b.state = 'idle'; b.t = 0;
    PF.lens.force('prism');
    const hp0 = b.hp; const res = b.takeHit({ dmg: 20, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    PF.lens.force('pixel');
    const hp1 = b.hp; const res2 = b.takeHit({ dmg: 20, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    return { res, blockedDmg: hp0 - hp1, res2, dmg: hp1 - b.hp };
  });
  check('palette shield blocks hits in the wrong lens', r.res === 'blocked' && r.blockedDmg === 0);
  check('hits land in the aura lens', r.res2 === 'hit' && r.dmg > 0, 'dmg ' + r.dmg);
  r = await page.evaluate(() => { const s = __run(30); return s; });
  check('King cycles crown, stomp, summon', ['crown', 'stomp', 'summon'].every((x) => r.includes(x)), r.join(','));
  r = await page.evaluate(() => {
    const b = PF.bosses.active; b.hp = Math.round(b.maxHp * 0.68);
    PF.lens.force('pixel'); b.state = 'idle';
    b.takeHit({ dmg: 40, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    let warned = false, dropped = false;
    const s = __run(30, () => { for (const t of b.tiles) { if (t.tile.state === 'warn') warned = true; if (t.tile.state === 'down') dropped = true; } });
    return { phase: b.phase, vuln: b.vuln, warned, dropped, keepUp: b.tiles.filter((t) => t.tile.keep).every((t) => t.active) };
  });
  check('phase 2 swaps the aura to PRISM', r.phase === 2 && r.vuln === 'prism', JSON.stringify(r));
  check('tiles warn, drop, and safe tiles stay', r.warned && r.dropped && r.keepUp);
  r = await page.evaluate(() => {
    const b = PF.bosses.active; b.hp = Math.round(b.maxHp * 0.35); PF.lens.force(b.vuln);
    b.takeHit({ dmg: 30, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    const v0 = b.vuln; __run(12); const v1 = b.vuln;
    return { phase: b.phase, cycled: v0 !== v1 };
  });
  check('phase 3 cycles the aura', r.phase === 3 && r.cycled, JSON.stringify(r));
  r = await page.evaluate(() => {
    const b = PF.bosses.active; b.hp = 5; b.state = 'idle'; PF.lens.force(b.vuln);
    b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    __run(5);
    return { alive: b.alive, done: PF.game.levelState.bossDone, lenses: PF.Save.slot.lenses.join('+'), tilesUp: PF.world.boxes.filter((t) => t.tile).every((t) => t.active) };
  });
  check('King defeat unlocks PIXEL, restores tiles, opens exit', !r.alive && r.done && r.lenses.includes('pixel') && r.tilesUp, JSON.stringify(r));

  check('no page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} boss checks passed`);
  process.exit(failed ? 1 : 0);
})();
