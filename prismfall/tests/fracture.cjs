// Fracture Runs + elites + trophies: a long run through the real UI with the
// autopilot traversing every generated room (real physics), each puzzle
// segment type traversed on its own, boons, depth scaling, death, perks,
// the daily seed, elite traits and trophy rewards.
const { chromium } = require('playwright');
const path = require('path');
const { runRoute } = require('./bot.cjs');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
const DEPTH = +(process.env.DEPTH || 16);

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
  await page.evaluate(() => {
    PF.Save.data.settings.fullscreen = false;
    const sl = PF.Save.startSlot(0, true); sl.intro = true; sl.finished = true;
    sl.lenses = ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay', 'ascii']; sl.abilities = ['snap', 'vdash', 'fold', 'bounce', 'xray', 'mold', 'cmd'];
    ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term'].forEach((k) => (sl.shards[k] = { cleared: true, best: 100 }));
    PF.Save.save();
    window.__step = (sec) => { for (let i = 0; i < sec * 60; i++) PF.game.fixed(1 / 60); };
  });
  const toPortal = () => page.evaluate(() => {
    // walk out of and back into the portal like a player (it arms only when entered)
    if (PF.game.state === 'results') return 'results'; // already walked into an open portal
    PF.game.state = 'pause';
    const ex = PF.props.items.find((i) => i.kind === 'exit'); const P = PF.player.P;
    // a Renderer still standing (the bot can arrive during its intro): finish it the way the bot does
    for (let k = 0; k < 1200 && !(ex.open); k++) {
      const bb = PF.bosses.active;
      if (bb && bb.alive && !['intro', 'dying'].includes(bb.state)) { bb.hp = 0; if (bb.C && bb.C.onDie) bb.C.onDie(bb); }
      P.iframes = 9; __step(1 / 60);
    }
    if (!ex.open) return 'closed';
    P.pos.set(ex.x, ex.y, ex.z + 3); P.prev.copy(P.pos); __step(0.3);
    P.pos.set(ex.x, ex.y, ex.z); P.prev.copy(P.pos);
    for (let k = 0; k < 300 && PF.game.state === 'pause'; k++) __step(1 / 60);
    return PF.game.state;
  });

  /* ---------- a long run, started from the OS app ---------- */
  await page.evaluate(() => PF.game.toOS()); await page.waitForFunction(() => PF.game.state === 'os');
  await page.waitForTimeout(400);
  await page.click('[data-app=fracture]');
  await page.click('#osWinBody [data-act=fracStart]');
  await page.waitForFunction(() => PF.game.state === 'play' && PF.game.mode === 'fracture', null, { timeout: 10000 });
  const rooms = [];
  let ok = true;
  for (let d = 1; d <= DEPTH && ok; d++) {
    await page.waitForFunction((d) => PF.game.state === 'play' && PF.fracture.run && PF.fracture.run.depth === d && PF.world.level && PF.world.level.fracture === PF.fracture.run.spec, d, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(700);
    const spec = await page.evaluate(() => { const s = PF.fracture.run.spec; return { type: s.type, lens: s.lens, segs: s.segs.join('+'), boss: s.boss, route: PF.game.levelState.fracRoute, hpMul: PF.game.difficulty().hp }; });
    const res = await runRoute(page, 'fracture', { setup: null, route: spec.route, killBoss: true });
    const st = await toPortal();
    const boons = await page.evaluate(() => document.querySelectorAll('#resultsBody [data-act=boon]').length);
    rooms.push(`${d}:${spec.type}/${spec.lens}/${spec.segs}${spec.boss ? '/' + spec.boss : ''} ${res.done ? 'ok' : 'STUCK ' + res.log.join(' ')} falls ${res.falls} hp x${spec.hpMul.toFixed(2)}`);
    ok = res.done && st === 'results' && boons >= 3;
    if (!ok) { console.log('room failed', JSON.stringify({ seed: await page.evaluate(() => PF.fracture.run && PF.fracture.run.seed), d, spec: { ...spec, route: undefined }, st, boons, res: { done: res.done, wi: res.wi, of: res.of, log: res.log, falls: res.falls } })); break; }
    await page.click('#resultsBody [data-act=boon][data-i="0"]');
  }
  console.log(rooms.join('\n'));
  check(`a run of ${DEPTH} generated rooms is traversed with real physics, bosses included`, ok && rooms.length === DEPTH, `${rooms.length} rooms`);
  const info = await page.evaluate(() => ({ boons: PF.fracture.run.boons.length, bosses: PF.fracture.run.bosses, kills: PF.fracture.run.kills, score: PF.fracture.run.score, hp: PF.game.difficulty().hp }));
  check('boons stack, Renderers fall, enemies scale with depth', info.boons >= DEPTH - 1 && info.bosses >= Math.floor(DEPTH / 5) && info.hp > 2, JSON.stringify(info));

  /* ---------- death ends the run and banks prisms ---------- */
  await page.waitForFunction(() => PF.game.state === 'play', null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(600);
  let r = await page.evaluate(async () => {
    const f = PF.fracture.data(), p0 = f.prisms;
    const P = PF.player.P; P.iframes = 0; P.mod.secondBoot = false; P.bootUsed = true;
    PF.fracture.run.extraBoots = 0; PF.fracture.run.phoenix = false; P.god = false; // no spare reboots; the bot leaves god mode on
    PF.player.hurt({ dmg: 99999, nx: 0, nz: 1, knock: 1 });
    for (let i = 0; i < 200 && PF.game.state !== 'results'; i++) { await new Promise((r) => setTimeout(r, 30)); }
    return { st: PF.game.state, run: !!PF.fracture.run, prisms: f.prisms - p0, best: f.best.depth, title: document.querySelector('#resultsBody .rk').textContent };
  });
  check('death ends the run, shows results and banks prisms', r.st === 'results' && !r.run && r.prisms > 50 && r.best >= DEPTH - 1 && /TERMINATED/.test(r.title), JSON.stringify(r));

  /* ---------- every puzzle segment, traversed on its own ---------- */
  const segResults = {};
  for (const seg of ['stones', 'movers', 'pillars', 'phase', 'wire', 'slit', 'bounce', 'plan', 'snap']) {
    await page.evaluate((seg) => {
      PF.fracture.start(false);
      const spec = PF.fracture.genRoom(3); spec.type = 'platform'; spec.segs = [seg, seg, seg, seg]; spec.n = 3;
      PF.fracture.run.depth = 3; PF.fracture.run.spec = spec;
      PF.levels.fracture = PF.fracture.buildRoom(spec);
      PF.game.enterFracture(spec);
    }, seg);
    // wait until the new room is actually live (shader warm-up can outlast a fixed delay)
    await page.waitForFunction(() => PF.world.level && PF.world.level.fracture === PF.fracture.run.spec && PF.game.state === 'play', null, { timeout: 15000 });
    await page.waitForTimeout(200);
    const route = await page.evaluate(() => PF.game.levelState.fracRoute);
    const res = await runRoute(page, 'fracture', { setup: null, route });
    segResults[seg] = res.done ? `ok (${res.falls} falls)` : `STUCK wp${res.wi}/${res.of} ${res.log.slice(-1)}`;
    await page.evaluate(() => { PF.game.state = 'pause'; PF.fracture.end(false); });
  }
  check('every traversal puzzle (stones, movers, pillars, phase, wire, slit, bounce, plan, snap) can be crossed', Object.values(segResults).every((v) => v.startsWith('ok')), JSON.stringify(segResults));

  /* ---------- elites ---------- */
  r = await page.evaluate(async () => {
    PF.fracture.start(false); await new Promise((r) => setTimeout(r, 1200));
    PF.game.state = 'pause'; PF.enemies.clear();
    const P = PF.player.P;
    const n = PF.enemies.spawn('shardling', P.pos.x, P.pos.z - 4, P.pos.y, { elite: false });
    const a = PF.enemies.spawn('brute', P.pos.x + 3, P.pos.z - 6, P.pos.y, { elite: 'armored' });
    const s = PF.enemies.spawn('shardling', P.pos.x - 3, P.pos.z - 6, P.pos.y, { elite: 'splitting' });
    __step(1.2);
    const hpN = n.maxHp, hpE = s.maxHp;
    const a0 = a.hp; a.takeHit({ dmg: 40, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }); const light = a0 - a.hp;
    const a1 = a.hp; a.takeHit({ dmg: 40, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player', heavy: true }); const heavy = a1 - a.hp;
    const before = PF.enemies.list.filter((e) => e.alive).length;
    s.takeHit({ dmg: 99999, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player', heavy: true }); __step(0.5);
    const after = PF.enemies.list.filter((e) => e.alive && e.type === 'shardling').length;
    const res = { hpN, hpE, light, heavy, before, after, name: a.T.name, halo: !!a.eliteFx };
    PF.enemies.clear(); PF.fracture.end(false);
    return res;
  });
  check('elites: double health, armored shrugs off light hits, splitting bursts into shardlings', r.hpE > r.hpN * 2 && r.light < r.heavy && r.after >= 3 && r.halo && /ARMORED/.test(r.name), JSON.stringify(r));

  /* ---------- boons change stats; perks; phoenix ---------- */
  r = await page.evaluate(async () => {
    const f = PF.fracture.data(); f.prisms += 1000;
    PF.fracture.start(false); await new Promise((r) => setTimeout(r, 1200));
    const atk0 = PF.player.P.atkMult;
    const run = PF.fracture.run; run.boons.push({ id: 'sharp' }); PF.game.applyStats();
    const atk1 = PF.player.P.atkMult;
    PF.fracture.end(false);
    return { atk0, atk1 };
  });
  check('a boon changes Echo\'s stats for the run', Math.abs(r.atk1 / r.atk0 - 1.15) < 0.01, JSON.stringify(r));
  await page.evaluate(() => PF.game.toOS()); await page.waitForFunction(() => PF.game.state === 'os'); await page.waitForTimeout(400);
  await page.click('[data-app=fracture]');
  for (const p of ['vit1', 'phoenix', 'reroll', 'choice']) await page.click(`#osWinBody [data-act=fracPerk][data-p=${p}]`);
  r = await page.evaluate(() => PF.fracture.data().perks);
  check('perks can be bought in Fracture.exe', r.vit1 && r.phoenix && r.reroll && r.choice, JSON.stringify(r));
  await page.click('#osWinBody [data-act=fracStart]');
  await page.waitForFunction(() => PF.game.state === 'play' && PF.game.mode === 'fracture', null, { timeout: 10000 });
  await page.waitForTimeout(600);
  r = await page.evaluate(async () => {
    const P = PF.player.P; const max = P.maxHp; P.iframes = 0; P.mod.secondBoot = false;
    PF.player.hurt({ dmg: 99999, nx: 0, nz: 1, knock: 1 });
    for (let i = 0; i < 100 && !PF.player.alive; i++) await new Promise((r) => setTimeout(r, 30));
    const revived = PF.player.alive && PF.game.state === 'play' && !!PF.fracture.run;
    PF.game.state = 'pause'; PF.game.completeLevel();
    const offered = PF.fracture.offerList.length, reroll = !!document.querySelector('#resultsBody [data-act=boonReroll]');
    PF.fracture.end(false);
    return { max, revived, offered, reroll };
  });
  check('perks apply: +10 integrity, Phoenix reboot, four choices, reroll', r.max >= 110 && r.revived && r.offered === 4 && r.reroll, JSON.stringify(r));

  /* ---------- the daily run is the same for everyone today ---------- */
  r = await page.evaluate(async () => {
    PF.fracture.start(true); const a = PF.fracture.run; const s1 = JSON.stringify(PF.fracture.genRoom(4)); const m = a.mutator, seed = a.seed; PF.fracture.end(false);
    PF.fracture.start(true); const s2 = JSON.stringify(PF.fracture.genRoom(4)); const m2 = PF.fracture.run.mutator; PF.fracture.end(false);
    PF.fracture.start(false); const s3 = JSON.stringify(PF.fracture.genRoom(4)); PF.fracture.end(false);
    const f = PF.fracture.data();
    return { same: s1 === s2 && m === m2, differs: s1 !== s3, m, seed, streak: f.streak.n, logged: Object.keys(f.daily).length };
  });
  check('daily run: same rooms and mutator every time today; normal runs differ; streak tracked', r.same && r.differs && !!r.m && r.streak >= 1 && r.logged >= 1, JSON.stringify(r));

  /* ---------- trophies ---------- */
  r = await page.evaluate(async () => {
    PF.trophies.check(); await new Promise((r) => setTimeout(r, 200));
    const g = PF.trophies.got;
    PF.game.toOS(); await new Promise((r) => setTimeout(r, 900));
    PF.os.openApp('trophies'); const shown = document.querySelectorAll('#osWinBody .glyph').length; PF.os.back();
    return { d5: !!g.d5, d10: !!g.d10, daily: !!g.daily, finish: !!g.finish, n: Object.keys(g).length, shown, total: PF.trophies.LIST.length };
  });
  check('trophies unlock from progress and are listed in the Trophies app', r.d5 && r.d10 && r.daily && r.finish && r.shown === r.total && r.total >= 30, JSON.stringify(r));

  /* ---------- early access: after Cartridge Coast, runs use only what you own ---------- */
  r = await page.evaluate(() => {
    const sl = PF.Save.startSlot(1, true); sl.intro = true; sl.lenses = ['prism', 'silhouette', 'pixel']; sl.abilities = ['snap']; sl.shards.boot = { cleared: true }; sl.shards.coast = { cleared: true };
    const unlocked = PF.fracture.unlocked();
    PF.fracture.start(false);
    const specs = Array.from({ length: 30 }, (_, i) => PF.fracture.genRoom(i + 1));
    const bosses = [...new Set(specs.filter((s) => s.boss).map((s) => s.boss))], segs = [...new Set(specs.flatMap((s) => s.segs))], lenses = [...new Set(specs.map((s) => s.lens))];
    PF.fracture.end(false);
    return { unlocked, bosses, segs, lenses };
  });
  check('early runs only use owned powers, lenses and Renderers', r.unlocked && r.bosses.every((b) => ['post', 'spriteKing'].includes(b)) && r.segs.every((s) => ['stones', 'movers', 'pillars', 'phase', 'snap'].includes(s)) && r.lenses.every((l) => ['prism', 'silhouette', 'pixel'].includes(l)), JSON.stringify(r));

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} fracture checks passed`);
  process.exit(failed ? 1 : 0);
})();
