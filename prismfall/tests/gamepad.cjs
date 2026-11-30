// Gamepad-only test: a mocked standard-mapping pad drives every screen.
// No mouse or keyboard input is used after page load.
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, BACK: 8, START: 9, L3: 10, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => {
    window.__pad = { id: 'mock pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [window.__pad];
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.evaluate(() => PF.Save.reset());
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  const tap = async (b, hold = 160) => { await page.evaluate((b) => { __pad.buttons[b].pressed = true; __pad.buttons[b].value = 1; }, b); await wait(hold); await page.evaluate((b) => { __pad.buttons[b].pressed = false; __pad.buttons[b].value = 0; }, b); await wait(160); };
  const stick = (x, y) => page.evaluate(([x, y]) => { __pad.axes[0] = x; __pad.axes[1] = y; }, [x, y]);
  const focused = () => page.evaluate(() => { const f = document.querySelector('.focus'); return f ? f.textContent.trim().slice(0, 40) : ''; });
  const state = () => page.evaluate(() => PF.game.state);
  const focusTo = async (label, max = 12) => { for (let i = 0; i < max; i++) { if ((await focused()).includes(label)) return true; await tap(BTN.DOWN); } return false; };

  // title -> new game -> slot -> skip boot sequence
  check('title focuses New Game', (await focused()).startsWith('New Game'), await focused());
  await tap(BTN.A);
  check('A opens the slot picker', await page.evaluate(() => !document.getElementById('sheet').classList.contains('hidden')));
  await tap(BTN.A);
  await page.waitForFunction(() => PF.game.state === 'bootseq', null, { timeout: 5000 }).catch(() => {});
  await wait(500); await tap(BTN.A);
  await page.waitForFunction(() => PF.game.state === 'play', null, { timeout: 12000 }).catch(() => {});
  check('A skips the boot sequence into Boot Sector', (await state()) === 'play' && (await page.evaluate(() => PF.game.levelId)) === 'boot');
  check('HUD switches to gamepad prompts', await page.evaluate(() => PF.input.device === 'pad'));

  // gameplay with the pad
  const z0 = await page.evaluate(() => PF.player.P.pos.z);
  await stick(0, -1); await page.waitForFunction((z0) => PF.player.P.pos.z < z0 - 2, z0, { timeout: 5000 }).catch(() => {}); await stick(0, 0);
  check('left stick moves Echo', (await page.evaluate(() => PF.player.P.pos.z)) < z0 - 2);
  await page.evaluate(() => { window.__st = new Set(); const o = PF.player.update; PF.player.update = (dt) => { o(dt); __st.add(PF.player.P.state + (PF.player.P.atkKey ? ':' + PF.player.P.atkKey : '')); }; });
  await tap(BTN.A); await wait(400); await tap(BTN.X); await wait(400); await tap(BTN.B); await wait(400); await tap(BTN.LB); await wait(300);
  const st = await page.evaluate(() => [...__st]);
  check('A jumps, X attacks, B dodges, LB parries', st.some((x) => x.startsWith('air')) && st.some((x) => x.startsWith('attack')) && st.some((x) => x.startsWith('dodge')) && st.some((x) => x.startsWith('parry')), st.join(','));

  // pause menu + settings sheet
  await tap(BTN.START);
  check('Start pauses', (await state()) === 'pause');
  check('pause menu navigates to Settings', await focusTo('Settings'));
  await tap(BTN.A);
  const v0 = await page.evaluate(() => PF.Save.data.settings.master);
  await tap(BTN.RIGHT);
  const v1 = await page.evaluate(() => PF.Save.data.settings.master);
  check('d-pad left/right adjusts a setting', v1 > v0, `${v0} -> ${v1}`);
  await tap(BTN.B);
  check('B closes the settings sheet', await page.evaluate(() => document.getElementById('sheet').classList.contains('hidden')));
  await tap(BTN.B);
  check('B resumes play', (await state()) === 'play');

  // to PRISM OS via the pause menu
  await tap(BTN.START);
  await focusTo('Return to PRISM OS'); await tap(BTN.A);
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  check('pause menu returns to PRISM OS', (await state()) === 'os');
  await page.evaluate(() => { const s = PF.Save.slot; s.glyphs.push('boot1', 'boot2'); s.pixels = 500; PF.os.refresh(); });
  check('OS icons take focus', (await focused()).includes('Launcher'), await focused());
  await tap(BTN.RIGHT); await tap(BTN.A);
  check('Echo.cfg opens with A', await page.evaluate(() => PF.os.winOpen));
  let onBuy = false;
  for (let i = 0; i < 30 && !onBuy; i++) { onBuy = await page.evaluate(() => { const f = document.querySelector('#osWinBody .focus'); return !!f && f.dataset.act === 'buy' && f.dataset.k === 'hp'; }); if (!onBuy) await tap(BTN.DOWN); }
  check('upgrade button reachable past the job and skill buttons', onBuy, await focused());
  const hp0 = await page.evaluate(() => PF.Save.slot.upgrades.hp);
  await tap(BTN.A);
  check('A buys an upgrade', (await page.evaluate(() => PF.Save.slot.upgrades.hp)) === hp0 + 1);
  await tap(BTN.B);
  check('B closes the window', !(await page.evaluate(() => PF.os.winOpen)));
  await tap(BTN.RIGHT); await tap(BTN.A);  // focus returned to Echo.cfg; one right is Codex
  const cod = await page.evaluate(() => PF.os.winOpen && document.getElementById('osWinTitle').textContent);
  const sc0 = await page.evaluate(() => document.getElementById('osWinBody').scrollTop);
  await tap(BTN.DOWN); await tap(BTN.DOWN); await wait(400);
  const sc1 = await page.evaluate(() => document.getElementById('osWinBody').scrollTop);
  check('Codex (no buttons) scrolls with the d-pad', /Codex/.test(cod) && sc1 > sc0, `${sc0} -> ${sc1}`);
  await tap(BTN.B);
  check('B closes the Codex', !(await page.evaluate(() => PF.os.winOpen)));
  // settings app from the OS
  await focusTo('Settings', 10); await tap(BTN.A);
  check('Settings app opens the sheet', await page.evaluate(() => !document.getElementById('sheet').classList.contains('hidden')));
  await tap(BTN.B);
  check('B returns to the desktop', (await state()) === 'os' && (await page.evaluate(() => document.getElementById('sheet').classList.contains('hidden'))));

  // results screen -> OS with A
  await page.evaluate(() => { PF.Save.slot.lenses = ['prism', 'silhouette']; PF.Save.slot.shards.boot = { cleared: true }; PF.os.refresh(); });
  for (let i = 0; i < 8 && !(await focused()).includes('Launcher'); i++) await tap(BTN.LEFT);
  await tap(BTN.A);
  check('Launcher opens', await page.evaluate(() => PF.os.winOpen));
  await focusTo('Enter Cartridge Coast', 6); await tap(BTN.A);
  await page.waitForFunction(() => PF.game.state === 'play' && PF.game.levelId === 'coast', null, { timeout: 10000 }).catch(() => {});
  check('Launcher entry starts the next Shard', (await page.evaluate(() => PF.game.levelId)) === 'coast');
  // lens wheel with L3 + stick
  await page.evaluate(() => { PF.lens.setOwned(['prism', 'vector', 'pixel', 'silhouette', 'paper', 'toon', 'blueprint', 'clay', 'ascii']); PF.lens.force('prism'); });
  await page.evaluate(() => { __pad.buttons[10].pressed = true; });
  await wait(300); await page.evaluate(() => { __pad.axes[0] = 1; }); await wait(500);
  const sel = await page.evaluate(() => PF.lens.st.wheelSel);
  await page.evaluate(() => { __pad.buttons[10].pressed = false; __pad.axes[0] = 0; }); await wait(400);
  check('L3 + stick picks a lens on the wheel', sel === 'pixel' && (await page.evaluate(() => PF.lens.st.to)) === 'pixel', String(sel));
  await page.evaluate(() => PF.game.completeLevel());
  await wait(300);
  check('results screen focuses its button', (await focused()).includes('PRISM OS'));
  await tap(BTN.A);
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  check('A leaves the results screen', (await state()) === 'os');

  // terminal node with Back, post-game Terminal app, credits
  await page.evaluate(() => { const s = PF.Save.slot; s.lenses = ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay']; s.abilities = ['snap', 'vdash', 'fold', 'bounce', 'xray', 'mold', 'cmd']; ['coast', 'grid', 'fold', 'ink', 'draft', 'kiln'].forEach((k) => (s.shards[k] = { cleared: true })); PF.game.startShard('term'); });
  await page.waitForFunction(() => PF.game.state === 'play' && PF.game.levelId === 'term', null, { timeout: 10000 });
  await wait(800);
  await page.evaluate(() => { const P = PF.player.P; P.pos.set(3.5, 0, -82.5); P.prev.copy(P.pos); PF.lens.force('ascii'); });
  await wait(300); await tap(BTN.BACK, 250); await wait(300);
  check('Back runs a terminal node', await page.evaluate(() => PF.props.items.find((i) => i.id === 't-open').used));
  await page.evaluate(() => { PF.Save.slot.finished = true; PF.game.state = 'play'; PF.game.ending(); });
  await page.waitForFunction(() => !document.getElementById('creditsBtn').classList.contains('hidden'), null, { timeout: 20000 }).catch(() => {});
  await wait(300); await tap(BTN.A);
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  check('A leaves the credits', (await state()) === 'os');
  await focusTo('>_', 18); await tap(BTN.A); // 13 desktop icons now
  check('Terminal app opens', await page.evaluate(() => /Terminal/.test(document.getElementById('osWinTitle').textContent)));
  await focusTo('status', 10); await tap(BTN.A);
  check('Terminal command buttons run with A', await page.evaluate(() => /shards restored/.test(document.getElementById('termOut').textContent)));
  await tap(BTN.B);
  // Saves -> quit to title, all by pad
  await focusTo('Saves', 18); await tap(BTN.A);
  await focusTo('Quit to title', 20); await tap(BTN.A);
  await page.waitForFunction(() => PF.game.state === 'title', null, { timeout: 8000 }).catch(() => {});
  check('Saves app quits to the title', (await state()) === 'title');
  check('title now offers Continue', (await focused()).startsWith('Continue'), await focused());
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} gamepad checks passed`);
  process.exit(failed ? 1 : 0);
})();
