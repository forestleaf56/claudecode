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

  const ALL = ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon'];
  const powers = () => page.evaluate(() => { PF.Save.slot.abilities = ['snap', 'vdash', 'fold', 'bounce']; });

  /* ---------------- RASTER HYDRA ---------------- */
  await setup('grid', ALL, [0, 0, -184]); await powers();
  r = await page.evaluate(() => { const s = __run(28); const b = PF.bosses.active; return { type: b && b.type, s }; });
  check('Hydra spawns and cycles bite, laser, sweep', r.type === 'hydra' && ['bite', 'laser', 'sweep'].every((x) => r.s.includes(x)), r.s.join(','));
  r = await page.evaluate(() => {
    const b = PF.bosses.active, P = PF.player.P;
    b.hp = Math.round(b.maxHp * 0.57); b.takeHit({ dmg: 30, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    b.state = 'idle'; b.t = 5; b.cycle = 0;
    P.pos.set(6, 0, -190); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.state = 'ground';
    let built = 0; __run(0.3, () => { built = Math.max(built, PF.world.boxes.filter((x) => x.wire).length); });
    const at = b.cageAt;
    // escape: VECTOR + dash outward through the bars
    PF.lens.force('vector'); P.facing = 0; P.state = 'ground';
    const mv = PF.input.move; PF.input.move = () => ({ x: 1, y: 0 }); PF.cam.st.yaw = 0;
    PF.input.press('dodge'); PF.input.release('dodge');
    __run(0.7);
    PF.input.move = mv;
    const out = Math.hypot(P.pos.x - at.x, P.pos.z - at.z);
    __run(3);
    return { phase: b.phase, built, out: out.toFixed(1), left: PF.world.boxes.filter((x) => x.wire).length };
  });
  check('phase 2 builds a 12-bar wire cage', r.phase === 2 && r.built - r.left === 12, JSON.stringify(r));
  check('Vector Dash escapes the cage through the bars', +r.out > 3.3 && r.left === r.built - 12, JSON.stringify(r));
  r = await page.evaluate(() => { const b = PF.bosses.active; b.hp = 5; b.state = 'idle'; b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }); __run(4); return { done: PF.game.levelState.bossDone, lenses: PF.Save.slot.lenses.join('+') }; });
  check('Hydra defeat opens the exit', r.done, JSON.stringify(r));

  /* ---------------- THE ORIGAMIST ---------------- */
  await setup('fold', ALL, [0, -2.5, -190]); await powers();
  r = await page.evaluate(() => {
    const P = PF.player.P; let pushed = 0;
    const s = __run(30, () => { P.iframes = 0; });
    // deterministic gust check: start a gust and stand within its range
    const b = PF.bosses.active;
    PF.enemies.setState(b, 'gust'); b.gusted = false;
    P.pos.set(b.pos.x + 5, b.groundY, b.pos.z); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.state = 'ground'; P.grounded = true;
    for (let i = 0; i < 90; i++) { P.iframes = 0; PF.game.fixed(1 / 60); pushed = Math.max(pushed, Math.hypot(P.vel.x, P.vel.z)); }
    return { type: b && b.type, s, pushed: pushed.toFixed(1) };
  });
  check('Origamist spawns and cycles cranes, sheet, gust, blink', r.type === 'origamist' && ['cranes', 'sheet', 'gust', 'blink'].every((x) => r.s.includes(x)), r.s.join(','));
  check('gust throws Echo outward', +r.pushed > 12, 'speed ' + r.pushed);
  r = await page.evaluate(() => {
    const b = PF.bosses.active, P = PF.player.P;
    b.hp = Math.round(b.maxHp * 0.57); b.takeHit({ dmg: 30, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    b.state = 'idle'; b.t = 5; b.cycle = 0;
    const base = PF.world.boxes.filter((x) => x.slit).length;
    __run(0.2);
    const walls = PF.world.boxes.filter((x) => x.slit).length - base;
    window.__slitBase = base;
    const tryWalk = (lens) => {
      PF.lens.force(lens);
      P.pos.set(b.pos.x + 6, b.groundY, b.pos.z); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.state = 'ground';
      const mv = PF.input.move; PF.input.move = () => ({ x: -1, y: 0 }); PF.cam.st.yaw = 0;
      for (let i = 0; i < 50; i++) { b.state = 'recover'; b.t = 0; PF.game.fixed(1 / 60); }
      PF.input.move = mv;
      return Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z);
    };
    const blocked = tryWalk('prism'), folded = tryWalk('paper');
    return { walls, blocked: blocked.toFixed(1), folded: folded.toFixed(1) };
  });
  check('phase 2 raises slit walls that block normally', r.walls >= 8 && +r.blocked > 3.3, JSON.stringify(r));
  check('Fold walks through the slit walls', +r.folded < 3.3, JSON.stringify(r));
  r = await page.evaluate(() => { const b = PF.bosses.active; b.hp = 5; b.state = 'idle'; b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }); __run(4); return { done: PF.game.levelState.bossDone, slits: PF.world.boxes.filter((x) => x.slit).length - __slitBase }; });
  check('Origamist defeat opens the exit and clears walls', r.done && r.slits === 0, JSON.stringify(r));

  /* ---------------- REEL BARON ---------------- */
  await setup('ink', ALL, [0, 0, -180]); await powers();
  r = await page.evaluate(() => { const s = __run(30); const b = PF.bosses.active; return { type: b && b.type, s }; });
  check('Baron spawns and cycles hop, bombs, toons', r.type === 'baron' && ['hop', 'bombs', 'toons'].every((x) => r.s.includes(x)), r.s.join(','));
  r = await page.evaluate(() => {
    const b = PF.bosses.active, P = PF.player.P;
    PF.enemies.killWhere((m) => m.enc === 'boss');
    b.state = 'idle'; b.t = 0; b.pos.set(0, 0, -190); b.prev.copy(b.pos);
    b.hp = Math.round(b.maxHp * 0.62); b.takeHit({ dmg: 30, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    __run(3);
    const st = b.state, y = (b.pos.y - b.groundY).toFixed(1);
    // stand on a pillar and swing
    P.pos.set(-2.9, 4.2, -187.1); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.state = 'ground'; P.grounded = true; P.iframes = 0;
    PF.lens.force('toon');
    const hp0 = b.hp;
    for (let i = 0; i < 4; i++) { P.facing = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z); PF.input.press('light'); PF.input.release('light'); for (let k = 0; k < 24; k++) PF.game.fixed(1 / 60); }
    return { st, y, dmg: hp0 - b.hp, onPillar: P.pos.y.toFixed(1) };
  });
  check('intermission lifts the Baron onto the gantry', r.st === 'gantry' && +r.y > 3.5, JSON.stringify(r));
  check('Baron is hittable from the 4.2m pillars', r.dmg > 0, JSON.stringify(r));
  r = await page.evaluate(() => {
    // the pillars need Bounce: a normal jump cannot reach the ledge, a TOON jump can
    const P = PF.player.P, b = PF.bosses.active; b.state = 'recover'; b.t = -99;
    const tryClimb = (lens) => {
      PF.lens.force(lens);
      P.pos.set(-4, 0, -183.6); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.state = 'ground'; P.grounded = true;
      const mv = PF.input.move; PF.input.move = () => ({ x: 0, y: 1 }); PF.cam.st.yaw = 0;
      PF.input.press('jump'); let top = 0;
      for (let i = 0; i < 150; i++) { if (i === 20) PF.input.release('jump'); PF.game.fixed(1 / 60); if (P.grounded) top = Math.max(top, P.pos.y); }
      PF.input.move = mv;
      return top;
    };
    return { normal: tryClimb('prism').toFixed(1), toon: tryClimb('toon').toFixed(1) };
  });
  check('pillars need Squash & Stretch', +r.normal < 1 && +r.toon > 4, JSON.stringify(r));
  r = await page.evaluate(() => { const b = PF.bosses.active; b.hp = 5; b.state = 'idle'; b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }); __run(5); return { done: PF.game.levelState.bossDone }; });
  check('Baron defeat opens the exit', r.done, JSON.stringify(r));

  const ALL9 = ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay', 'ascii'];
  const powers9 = () => page.evaluate(() => { PF.Save.slot.abilities = ['snap', 'vdash', 'fold', 'bounce', 'xray', 'mold', 'cmd']; PF.world.lensChanged(PF.lens.st.to); });

  /* ---------------- ARCHITECT PRIME ---------------- */
  await setup('draft', ALL9, [0, 6, -191]); await powers9();
  r = await page.evaluate(() => {
    const s = __run(26); const b = PF.bosses.active;
    const nodes = PF.enemies.list.filter((m) => m.alive && m.enc === 'nodes');
    PF.lens.force('prism'); const r1 = b.takeHit({ dmg: 20, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    const r2 = nodes[0].takeHit({ dmg: 20, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    PF.lens.force('blueprint');
    const r3 = nodes[0].takeHit({ dmg: 99, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    return { type: b && b.type, s, n: nodes.length, r1, r2, r3 };
  });
  check('Architect spawns with 3 Plan Nodes and cycles tsquare, compass, draft', r.type === 'architect' && r.n === 3 && ['tsquare', 'compass', 'draft'].every((x) => r.s.includes(x)), JSON.stringify(r));
  check('shield blocks; nodes only break in BLUEPRINT', r.r1 === 'blocked' && r.r2 === 'blocked' && r.r3 === 'kill', JSON.stringify(r));
  r = await page.evaluate(() => {
    const b = PF.bosses.active;
    PF.enemies.list.filter((m) => m.alive && m.enc === 'nodes').forEach((n) => n.takeHit({ dmg: 99, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }));
    __run(0.2);
    const hp0 = b.hp; const res = b.takeHit({ dmg: 20, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    return { shield: b.shield, res, dmg: hp0 - b.hp };
  });
  check('breaking all nodes drops the shield', !r.shield && r.res === 'hit' && r.dmg > 0, JSON.stringify(r));
  r = await page.evaluate(() => { const b = PF.bosses.active; b.hp = 5; b.state = 'idle'; b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }); __run(5); return { done: PF.game.levelState.bossDone, nodes: PF.enemies.list.filter((m) => m.alive && m.enc === 'nodes').length }; });
  check('Architect defeat opens the exit', r.done && r.nodes === 0, JSON.stringify(r));

  /* ---------------- GORGO ---------------- */
  await setup('kiln', ALL9, [0, 0, -164]); await powers9();
  r = await page.evaluate(() => {
    const s = __run(30); const b = PF.bosses.active;
    const hp0 = b.hp; b.state = 'idle'; b.takeHit({ dmg: 40, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    return { type: b && b.type, s, soft: hp0 - b.hp };
  });
  check('Gorgo spawns and cycles slam, mud, roll', r.type === 'gorgo' && ['slam', 'mud', 'roll'].every((x) => r.s.includes(x)), r.s.join(','));
  check('Gorgo shrugs off normal hits', r.soft > 0 && r.soft < 10, 'dmg ' + r.soft);
  r = await page.evaluate(() => {
    const b = PF.bosses.active, P = PF.player.P;
    const col = PF.world.molds.find((m) => !m.mold.up) || PF.world.molds[0];
    if (col.mold.up) PF.world.toggleMold(col);
    __run(0.5);
    const cx = (col.min.x + col.max.x) / 2, cz = (col.min.z + col.max.z) / 2;
    b.state = 'idle'; b.t = -99; b.pos.set(cx + 0.5, b.groundY, cz + 0.5); b.prev.copy(b.pos);
    // strike the column in CLAY from beside it
    PF.lens.force('clay');
    P.pos.set(cx, b.groundY, cz + 2.0); P.prev.copy(P.pos); P.state = 'ground'; P.grounded = true; P.iframes = 99;
    P.facing = Math.PI;
    const hp0 = b.hp;
    PF.input.press('light'); PF.input.release('light');
    for (let i = 0; i < 40; i++) { b.t = -99; PF.game.fixed(1 / 60); }
    return { up: col.mold.up, state: b.state, dmg: hp0 - b.hp };
  });
  check('striking a column in CLAY slams it up under Gorgo', r.up && r.state === 'cracked' && r.dmg >= 60, JSON.stringify(r));
  r = await page.evaluate(() => { const b = PF.bosses.active; const hp0 = b.hp; b.takeHit({ dmg: 40, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }); return { dmg: hp0 - b.hp }; });
  check('cracked Gorgo takes full damage', r.dmg >= 60, JSON.stringify(r));
  r = await page.evaluate(() => { const b = PF.bosses.active; b.hp = 5; b.state = 'cracked'; b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' }); __run(5); return { done: PF.game.levelState.bossDone }; });
  check('Gorgo defeat opens the exit', r.done, JSON.stringify(r));

  /* ---------------- ROOT + ending ---------------- */
  await setup('term', ALL9, [0, 6.8, -215]); await powers9();
  r = await page.evaluate(() => {
    const s = __run(40, () => { PF.player.P.iframes = 1; }); const b = PF.bosses.active;
    const v = b.vuln; const other = ['prism', 'pixel'].find((x) => x !== v);
    PF.lens.force(other); const r1 = b.takeHit({ dmg: 10, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    PF.lens.force(v); b.state = 'idle'; const hp0 = b.hp; const r2 = b.takeHit({ dmg: 10, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    return { type: b && b.type, s, r1, r2, dmg: hp0 - b.hp, swaps: b.vi };
  });
  check('ROOT spawns and borrows every Renderer move', r.type === 'root' && ['slam', 'volley', 'ring', 'cage', 'gust', 'bombs'].every((x) => r.s.includes(x)), r.s.join(','));
  check('ROOT is only hurt in its aura lens, which cycles', r.r1 === 'blocked' && r.r2 === 'hit' && r.dmg > 0 && r.swaps >= 1, JSON.stringify(r));
  r = await page.evaluate(() => {
    const b = PF.bosses.active, P = PF.player.P;
    b.hp = Math.round(b.maxHp * 0.72); PF.lens.force(b.vuln); b.state = 'idle';
    b.takeHit({ dmg: 40, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    const st = b.state;
    const nodes = PF.props.items.filter((i) => i.kind === 'node' && i.id.startsWith('fw0'));
    const blocked = b.takeHit({ dmg: 40, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    PF.lens.force('ascii');
    for (const n of nodes) { P.pos.set(n.x + 1, n.y, n.z); P.prev.copy(P.pos); P.iframes = 99; for (let k = 0; k < 4; k++) { PF.input.press('interact'); PF.input.release('interact'); PF.game.fixed(1 / 60); } }
    __run(0.2);
    return { st, nodes: nodes.length, blocked, ran: nodes.filter((n) => n.used).length, after: b.state, fw: b.fwDone };
  });
  check('firewall: 4 terminal nodes, invulnerable until all run in ASCII', r.st === 'firewall' && r.nodes === 4 && r.blocked === 'blocked' && r.ran === 4 && r.after === 'stagger' && r.fw === 1, JSON.stringify(r));
  r = await page.evaluate(async () => {
    const b = PF.bosses.active; b.hp = 5; b.fwDone = 2; b.state = 'idle'; PF.lens.force(b.vuln);
    b.takeHit({ dmg: 50, nx: 0, nz: -1, knock: 0, poise: 0, src: 'player' });
    __run(6);
    PF.game.state = 'play';
    const t0 = performance.now();
    while (document.getElementById('credits').classList.contains('hidden') && performance.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 200));
    return { finished: PF.Save.slot.finished, credits: !document.getElementById('credits').classList.contains('hidden'), term: PF.Save.slot.shards.term && PF.Save.slot.shards.term.cleared };
  });
  check('ROOT defeat rolls the credits and finishes the save', r.finished && r.credits && r.term, JSON.stringify(r));
  await page.waitForFunction(() => !document.getElementById('creditsBtn').classList.contains('hidden'), null, { timeout: 8000 }).catch(() => {});
  await page.click('#creditsBtn');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  r = await page.evaluate(() => {
    PF.os.openApp('terminal');
    const i = document.getElementById('termIn'); i.value = 'status'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    return { os: PF.game.state, out: document.getElementById('termOut').textContent };
  });
  check('post-game Terminal app runs commands', r.os === 'os' && /shards restored: \d\/8/.test(r.out), r.out.slice(-120));

  check('no page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} boss checks passed`);
  process.exit(failed ? 1 : 0);
})();
