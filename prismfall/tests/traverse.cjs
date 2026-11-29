// Autopilot traversal: proves each story level can be crossed with real
// player physics (walk, jump, ledge grab, air dash, double jump, movers,
// lens-phased platforms) from spawn to the boss gate. Encounters are
// fast-forwarded (enemies removed) so this tests the *route*, not combat.
// Usage: node tests/traverse.cjs
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, '..', 'index.html');

const ROUTES = {
  boot: [
    [0, -20], [0, -59], [0, -64], [0, -90], [0, -106], [0, -118], [0, -138, 'prism'], [0, -144], [0, -151, 'silhouette'], [0, -156, 'prism'],
    [0, -161, 'silhouette'], [0, -168], [0, -213], [0, -221], [0, -227, null, true], [0, -240, null, true], [0, -247, null, true], [0, -253, null, true],
    [4, -256], [-4, -259], [-4, -263], [0, -266], [0, -277],
  ],
  coast: [
    [0, -20], [-3, -26], [3, -33], [0, -40.5, null, true], [0, -55, null, true], [0, -66], [0, -86], [0, -92], [0, -98], [0, -102],
    [0, -108, 'pixel'], [-5, -112.5, 'pixel'], [0, -117, 'pixel'], [0, -124], [0, -132], [0, -137, 'pixel'], [0, -144, 'prism'],
    [0, -151, 'pixel'], [0, -158, 'silhouette'], [3, -164, 'prism'], [0, -170], [0, -188], [0, -196], [0, -205],
  ],
  grid: [
    [0, -20], [0, -30], [0, -33, null, true], [0, -46, null, true], [0, -56], [0, -77], [0, -82], [0, -88, 'vector'], [0, -92, 'vector'], [0, -103, 'vector'],
    [0, -112], [0, -116, 'vector'], [0, -121.5, 'pixel'], [0, -127, 'vector'], [0, -131], [0, -166], [0, -170], [0, -177], [0, -184],
  ],
  fold: [
    [0, -20], [-3, -27], [3, -35], [0, -44], [0, -50], [0, -70], [0, -76], [0, -83, 'paper'], [0, -101, 'paper'], [0, -108], [0, -111, 'paper'], [0, -112],
    [0, -122, 'paper'], [0, -136, 'paper'], [0, -147], [0, -169], [0, -174], [0, -182], [0, -190],
  ],
  ink: [
    [0, -20], [0, -26], [0, -32], [0, -36], [0, -42], [0, -60], [0, -66], [0, -76, 'toon'], [0, -82, 'toon'], [0, -90], [0, -98, 'toon'], [0, -103, 'toon'],
    [0, -108], [0, -113], [0, -121], [0, -133], [0, -140], [0, -163], [0, -168], [0, -175], [0, -180],
  ],
  draft: [
    [0, -20], [-3, -26], [3, -34], [0, -41, null, true], [0, -48], [0, -52], [0, -69], [0, -75], [0, -86, 'blueprint'], [0, -90, 'blueprint'],
    [0, -102, 'blueprint'], [0, -106], [0, -116], [0, -119.5, 'blueprint'], [0, -123.5, 'blueprint'], [2.5, -127.5, 'blueprint'], [0, -131.5, 'blueprint'],
    [0, -135.5, 'blueprint'], [0, -140], [0, -155], [0, -175], [0, -180], [0, -185], [0, -191],
  ],
  kiln: [
    [3, -24], [3, -28.5], [-3, -29.5], [-3, -33], [0, -36], [0, -42], [0, -50], [0, -69], [0, -74], [0, -81, 'clay', null, 'mold'], [0, -84],
    [0, -87, 'clay', null, 'mold'], [0, -87], [0, -90], [0, -96], [0, -112], [0, -117], [0, -126], [0, -148], [0, -152], [0, -157], [0, -164],
  ],
  term: [
    [0, -20], [0, -26], [0, -34, null, true], [0, -40, null, true], [0, -50], [0, -69], [0, -75], [3.5, -84, 'ascii', null, 'cmd'], [-3.5, -89, 'ascii', null, 'cmd'],
    [0, -92], [0, -106], [0, -118], [0, -121, 'vector'], [0, -127], [0, -141, 'paper'], [0, -146, 'paper'], [0, -149], [0, -155, 'toon'], [0, -163],
    [0, -168, 'blueprint'], [0, -176, 'blueprint'], [0, -180], [0, -186, 'clay', null, 'mold'], [0, -188], [0, -192, 'pixel'], [0, -200], [0, -209], [0, -215],
  ],
};
// what a player would own on arrival at each level
const SETUP = {
  boot: { lenses: [], abilities: [], cleared: [] },
  coast: { lenses: ['prism', 'silhouette'], abilities: [], cleared: ['boot'] },
  grid: { lenses: ['prism', 'silhouette', 'pixel'], abilities: ['snap'], cleared: ['boot', 'coast'] },
  fold: { lenses: ['prism', 'silhouette', 'pixel', 'vector'], abilities: ['snap', 'vdash'], cleared: ['boot', 'coast', 'grid'] },
  ink: { lenses: ['prism', 'silhouette', 'pixel', 'vector', 'paper'], abilities: ['snap', 'vdash', 'fold'], cleared: ['boot', 'coast', 'grid', 'fold'] },
  draft: { lenses: ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon'], abilities: ['snap', 'vdash', 'fold', 'bounce'], cleared: ['boot', 'coast', 'grid', 'fold', 'ink'] },
  kiln: { lenses: ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint'], abilities: ['snap', 'vdash', 'fold', 'bounce', 'xray'], cleared: ['boot', 'coast', 'grid', 'fold', 'ink', 'draft'] },
  term: { lenses: ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay'], abilities: ['snap', 'vdash', 'fold', 'bounce', 'xray', 'mold'], cleared: ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln'] },
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  let failed = 0;
  for (const level of process.argv[2] ? process.argv[2].split(',') : Object.keys(ROUTES)) {
    const res = await page.evaluate(async ({ level, route, setup, nopower }) => {
      const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
      PF.Save.startSlot(2, true);
      const sl = PF.Save.slot; sl.intro = true;
      sl.lenses = setup.lenses.slice(); sl.abilities = setup.abilities.slice(); setup.cleared.forEach((c) => (sl.shards[c] = { cleared: true }));
      if (nopower) PF.game.grantAbility = () => {}; // negative control: pickups grant nothing
      PF.game.startShard(level);
      await new Promise((r) => setTimeout(r, 900));
      PF.game.state = 'pause'; // freeze the real-time loop; we drive fixed steps ourselves
      const P = PF.player.P, W = PF.world, I = PF.input;
      P.god = true;
      PF.cam.st.yaw = 0;
      const origMove = I.move;
      let mv = { x: 0, y: 0 };
      I.move = () => mv; // forward = -z with yaw 0, so move.y=+1 means -z and move.x=+1 means +x
      const safeLog = [], fallLog = []; let actState = null; let wi = 0, t = 0, jumpHold = 0, best = 0, stuckT = 0, lastBest = 0, falls = 0, log = [];
      const dt = 1 / 60;
      const groundTopUnder = (x, z, ylo, yhi, lead = 0) => { let top = null; for (const b of W.boxes) { if (!b.active || b.barrier) continue; const ox = b.mover ? b.mover.dx * 60 * lead : 0, oz = b.mover ? b.mover.dz * 60 * lead : 0; if (x < b.min.x + ox - 0.2 || x > b.max.x + ox + 0.2 || z < b.min.z + oz - 0.2 || z > b.max.z + oz + 0.2) continue; if (b.max.y >= ylo && b.max.y <= yhi && (top === null || b.max.y > top)) top = b.max.y; } return top; };
      while (t < 240 && wi < route.length) {
        const [wx, wz, lens, wait, act] = route[wi];
        PF.cam.st.yaw = 0; // the game's fall handler re-aims the camera; keep stick directions fixed
        // switch lens like a player would: not while standing on a platform that needs the current lens
        if (lens && PF.lens.st.to !== lens) {
          const gb = P.groundBox;
          if (!P.grounded || !gb || !gb.only || gb.only.includes(lens)) PF.lens.switchTo(lens, { quiet: true });
        }
        if (!lens && P.grounded && P.groundBox && P.groundBox.only && !P.groundBox.only.includes(PF.lens.st.to)) {}
        const sx = P.safe.x, sz = P.safe.z;
        if (PF.props.encounters.some((e) => e.state === 'active') || (PF.bosses.active)) { PF.enemies.killAll(); }
        const dx = wx - P.pos.x, dz = wz - P.pos.z, d = Math.hypot(dx, dz);
        const ahead = { x: P.pos.x + (dx / (d || 1)) * 1.1, z: P.pos.z + (dz / (d || 1)) * 1.1 };
        const groundAhead = groundTopUnder(ahead.x, ahead.z, P.pos.y - 0.6, P.pos.y + 0.5) !== null;
        const tgtTop = groundTopUnder(wx, wz, P.pos.y - 6, P.pos.y + 4.2);
        let go = true;
        if (wait && P.grounded && !groundAhead) {
          // only leap for a moving platform when it is present and in range
          const here = groundTopUnder(wx, wz, P.pos.y - 1.2, P.pos.y + 0.6, d / 7.6 + 0.25); // lead a moving platform by the flight time
          if (here === null || d > 7.5) go = false;
        }
        mv = go ? { x: dx / (d || 1), y: -dz / (d || 1) } : { x: 0, y: 0 };
        // actions: strike a clay column / run a terminal node
        if (act === 'mold') {
          const col = W.molds.reduce((b, m) => (Math.hypot((m.min.x + m.max.x) / 2 - wx, (m.min.z + m.max.z) / 2 - wz) < Math.hypot((b.min.x + b.max.x) / 2 - wx, (b.min.z + b.max.z) / 2 - wz) ? m : b), W.molds[0]);
          if (!actState) actState = { up0: col.mold.up, t: 0 };
          if (col.mold.up !== actState.up0) { actState = null; wi++; continue; }
          const cx = clamp(P.pos.x, col.min.x, col.max.x), cz = clamp(P.pos.z, col.min.z, col.max.z);
          if (Math.hypot(cx - P.pos.x, cz - P.pos.z) > 1.4) mv = { x: dx / (d || 1), y: -dz / (d || 1) };
          else { mv = { x: 0, y: 0 }; P.facing = Math.atan2(cx - P.pos.x, cz - P.pos.z); actState.t -= dt; if (actState.t <= 0 && P.state === 'ground') { I.press('light'); I.release('light'); actState.t = 0.6; } }
          PF.game.fixed(dt); t += dt; if (t > 240) break; continue;
        }
        if (act === 'cmd') {
          const node = PF.props.items.filter((i) => i.kind === 'node').reduce((b, n) => (Math.hypot(n.x - wx, n.z - wz) < Math.hypot(b.x - wx, b.z - wz) ? n : b));
          if (node.used) { wi++; continue; }
          if (Math.hypot(node.x - P.pos.x, node.z - P.pos.z) > 1.6) mv = { x: dx / (d || 1), y: -dz / (d || 1) };
          else { mv = { x: 0, y: 0 }; if (Math.random() < 0.1) { I.press('interact'); I.release('interact'); } }
          PF.game.fixed(dt); t += dt; if (t > 240) break; continue;
        }
        if (d < 1.0 && P.grounded && tgtTop !== null && Math.abs(tgtTop - P.pos.y) < 0.6) { wi++; continue; }
        if (P.grounded && go && jumpHold <= 0) {
          const higher = tgtTop !== null && tgtTop > P.pos.y + 0.5 && d < 4.5;
          if (!groundAhead || higher) { I.press('jump'); jumpHold = 0.32; }
        }
        if (!P.grounded && P.vel.y < -1 && jumpHold <= 0) {
          const below = groundTopUnder(P.pos.x, P.pos.z, P.pos.y - 8, P.pos.y + 0.2);
          const needUp = tgtTop !== null && tgtTop > P.pos.y - 0.2;
          if ((below === null || needUp) && P.airJumps > 0 && PF.player.snapActive()) { I.release('jump'); I.press('jump'); jumpHold = 0.3; }
          else if (below === null && P.airDash && d > 2) { I.press('dodge'); I.release('dodge'); }
        }
        // wire wall ahead: Vector Dash through it
        const dirx = dx / (d || 1), dirz = dz / (d || 1);
        const wireAhead = W.boxes.some((b) => b.wire && b.active && b.max.y > P.pos.y + 0.3 && b.min.y < P.pos.y + 1.5 && [0.6, 1.2, 1.8, 2.4].some((k) => { const px = P.pos.x + dirx * k, pz = P.pos.z + dirz * k; return px > b.min.x - 0.4 && px < b.max.x + 0.4 && pz > b.min.z - 0.4 && pz < b.max.z + 0.4; }));
        if (wireAhead && go) {
          if (PF.lens.st.to !== 'vector') PF.lens.switchTo('vector', { quiet: true });
          if (P.state !== 'dodge' && P.state !== 'airdash' && (P.grounded || P.airDash)) { I.press('dodge'); I.release('dodge'); }
        }
        // glide: keep holding jump while falling over a gap in PAPER
        if (!P.grounded && P.vel.y < 0 && PF.player.foldActive() && groundTopUnder(P.pos.x, P.pos.z, P.pos.y - 8, P.pos.y + 0.2) === null) { I.press('jump'); jumpHold = Math.max(jumpHold, 0.2); }
        if (jumpHold > 0) { jumpHold -= dt; if (jumpHold <= 0) I.release('jump'); }
        // falls: respawn synchronously at the last safe spot (the game's own fade uses timers)
        if (P.pos.y < W.killY + 0.5) {
          falls++; if (fallLog.length < 12) fallLog.push(`wp${wi} from ${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)} -> safe ${P.safe.x.toFixed(1)},${P.safe.y.toFixed(1)},${P.safe.z.toFixed(1)}`);
          PF.player.respawn(P.safe.x, P.safe.y, P.safe.z, P.facing, true);
          // resume from the waypoint nearest the respawn point, like a player retrying
          let bj = 0, bd = 1e9; route.forEach(([x, z], j) => { const dd = Math.hypot(x - P.pos.x, z - P.pos.z); if (j <= wi && dd < bd) { bd = dd; bj = j; } });
          wi = Math.min(route.length - 1, bj + 1);
          if (falls > 60) { log.push(safeLog.slice(-6).join(' ; ')); log.push(`too many falls near wp ${wi} (${wx},${wz})`); break; }
        }
        PF.game.fixed(dt);
        if ((P.safe.x !== sx || P.safe.z !== sz) && safeLog.length < 400) safeLog.push(`${P.safe.x.toFixed(1)},${P.safe.y.toFixed(1)},${P.safe.z.toFixed(1)} gb=${P.groundBox ? (P.groundBox.only || 'box') : 'null'} st=${P.state}`);
        t += dt;
        const prog = -P.pos.z;
        if (prog > best + 0.5) { best = prog; stuckT = 0; } else stuckT += dt;
        if (stuckT > 40) { log.push(safeLog.slice(-6).join(' ; ')); log.push(`stuck near ${P.pos.x.toFixed(1)},${P.pos.y.toFixed(1)},${P.pos.z.toFixed(1)} heading to wp ${wi} (${wx},${wz}) state ${P.state}`); break; }
      }
      I.move = origMove; I.release('jump');
      return { done: wi >= route.length, wi, of: route.length, t: t.toFixed(1), falls, pos: [P.pos.x, P.pos.y, P.pos.z].map((v) => v.toFixed(1)).join(','), lenses: PF.Save.slot.lenses.join('+'), fallLog, ability: PF.Save.slot.abilities.join('+'), log };
    }, { level, route: ROUTES[level], setup: SETUP[level], nopower: !!process.env.NOPOWER });
    console.log(`${res.done ? 'PASS' : 'FAIL'}  ${level} route ${res.wi}/${res.of} in ${res.t}s game time, ${res.falls} falls, end ${res.pos}, lenses ${res.lenses}, abilities ${res.ability || '-'} ${res.log.join(' ')}`);
    console.log('  falls: ' + res.fallLog.join(' | '));
    if (!res.done) failed++;
    await page.evaluate(() => { PF.game.state = 'play'; });
  }
  console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no page errors');
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
