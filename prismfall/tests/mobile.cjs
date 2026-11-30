// Mobile test: phone portrait and landscape with touch. Every screen is
// checked for horizontal overflow, off-screen or overlapping controls and
// tap-target size, and gameplay is driven with real touch drags/taps.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// layout audit run inside the page for the current screen
const audit = () => {
  const W = innerWidth, H = innerHeight, bad = [];
  if (document.documentElement.scrollWidth > W + 1) bad.push('horizontal overflow');
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && !el.closest('.hidden'); };
  const btns = [...document.querySelectorAll('.btn, .tb, #osClose')].filter(vis);
  for (const b of btns) {
    const r = b.getBoundingClientRect();
    const scroller = b.closest('#sheetBody, #osWinBody, #osIcons, .shards');
    if (!scroller && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) bad.push('off-screen: ' + (b.textContent || b.id).trim().slice(0, 20));
    if (Math.min(r.width, r.height) < 30) bad.push('small target: ' + (b.textContent || b.id).trim().slice(0, 20) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  // touch buttons must not overlap each other or key HUD elements
  const tb = [...document.querySelectorAll('#touch .tb')].filter(vis);
  const hudEls = ['hpWrap', 'waveBox', 'lensChip', 'bossBar'].map((id) => document.getElementById(id)).filter((e) => e && vis(e));
  const ov = (a, b) => { const r = a.getBoundingClientRect(), s = b.getBoundingClientRect(); return r.left < s.right - 2 && r.right > s.left + 2 && r.top < s.bottom - 2 && r.bottom > s.top + 2; };
  for (let i = 0; i < tb.length; i++) { for (let j = i + 1; j < tb.length; j++) if (ov(tb[i], tb[j])) bad.push(`overlap ${tb[i].textContent}/${tb[j].textContent}`); for (const h of hudEls) if (ov(tb[i], h)) bad.push(`overlap ${tb[i].textContent}/#${h.id}`); }
  return bad;
};

async function run(vp, tag) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  await page.evaluate(() => PF.Save.reset());
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  const cdp = await ctx.newCDPSession(page);
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const drag = async (x0, y0, dx, dy, ms = 900) => { await touch('touchStart', [[x0, y0]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[x0 + (dx * i) / 8, y0 + (dy * i) / 8]]); await wait(ms / 8); } await touch('touchEnd', []); };
  const shot = (n) => page.screenshot({ path: path.join(OUT, `mobile-${tag}-${n}.png`) });
  const screen = async (n) => { const bad = await page.evaluate(audit); check(`[${tag}] ${n}: layout`, bad.length === 0, bad.slice(0, 4).join('; ')); await shot(n); };

  await screen('title');
  await page.tap('[data-act=newgame]'); await wait(300);
  await screen('slots');
  await page.tap('[data-act=slotNew][data-slot="0"]');
  await page.waitForFunction(() => PF.game.state === 'bootseq', null, { timeout: 5000 });
  await wait(600); await page.tap('#bootseq');
  await page.waitForFunction(() => PF.game.state === 'play', null, { timeout: 12000 }).catch(() => {});
  check(`[${tag}] tap skips the boot sequence`, (await page.evaluate(() => PF.game.state)) === 'play');
  await wait(1500);
  check(`[${tag}] touch controls shown`, await page.evaluate(() => document.body.classList.contains('touch') && document.getElementById('touch').classList.contains('on')));
  await screen('play');
  // move with the left-side virtual stick
  const z0 = await page.evaluate(() => PF.player.P.pos.z);
  await drag(vp.width * 0.2, vp.height * 0.7, 0, -50, 1800);
  check(`[${tag}] left-side drag moves Echo`, (await page.evaluate(() => PF.player.P.pos.z)) < z0 - 1.5);
  // look with the right side
  const yaw0 = await page.evaluate(() => PF.cam.st.yaw);
  await drag(vp.width * 0.6, vp.height * 0.35, -120, 0, 400);
  check(`[${tag}] right-side drag turns the camera`, Math.abs((await page.evaluate(() => PF.cam.st.yaw)) - yaw0) > 0.1);
  // buttons
  await page.evaluate(() => { window.__st = new Set(); const o = PF.player.update; PF.player.update = (dt) => { o(dt); __st.add(PF.player.P.state); }; });
  for (const b of ['jump', 'light', 'dodge']) { await page.tap(`.tb[data-a=${b}]`); await wait(450); }
  const st = await page.evaluate(() => [...__st]);
  check(`[${tag}] JUMP / ATK / DODGE buttons work`, st.includes('air') && st.includes('attack') && st.includes('dodge'), st.join(','));
  // lens wheel by touch (Boot Sector owns PRISM after the pickup; grant it here)
  await page.evaluate(() => PF.game.unlockLens('prism'));
  await page.tap('.tb[data-a=lens]'); await wait(400);
  check(`[${tag}] LENS opens the wheel`, await page.evaluate(() => PF.lens.wheelOpen));
  await screen('wheel');
  const seg = await page.evaluate(() => { const r = document.querySelector('.wseg[data-lens=prism] path').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.touchscreen.tap(seg[0], seg[1]); await wait(900);
  check(`[${tag}] tapping a segment switches lens`, (await page.evaluate(() => PF.lens.st.to)) === 'prism' && !(await page.evaluate(() => PF.lens.wheelOpen)));
  // dialogue + HUD with a boss bar showing
  await page.evaluate(() => { PF.dialog.say(['KERN: A long line of dialogue to check that the box fits on a phone screen without covering the controls.']); PF.hud.bossBar({ name: 'TEST BOSS', hp: 50, maxHp: 100, staggered: false }, 'subtitle'); });
  await wait(1200);
  await screen('dialog');
  await page.evaluate(() => PF.hud.bossBar(null));
  // pause, settings, controls
  await page.tap('#tPause'); await wait(400);
  check(`[${tag}] II pauses`, (await page.evaluate(() => PF.game.state)) === 'pause');
  await screen('pause');
  await page.tap('#pauseMenu [data-act=settings]'); await wait(300);
  await screen('settings');
  const scrollable = await page.evaluate(() => { const b = document.getElementById('sheetBody'); return b.scrollHeight <= b.clientHeight + 2 || getComputedStyle(b).overflowY === 'auto'; });
  check(`[${tag}] settings sheet scrolls if it is taller than the screen`, scrollable);
  await page.evaluate(() => { const b = document.getElementById('sheetBody'); b.scrollTop = b.scrollHeight; });
  await page.tap('#sheetBody [data-act=close]'); await wait(200);
  await page.tap('#pauseMenu [data-act=controls]'); await wait(300);
  await screen('controls');
  await page.evaluate(() => { const b = document.getElementById('sheetBody'); b.scrollTop = b.scrollHeight; });
  await page.tap('#sheetBody [data-act=close]'); await wait(200);
  await page.tap('#pauseMenu [data-act=toOS]');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 });
  await wait(600);
  await page.evaluate(() => { const s = PF.Save.slot; s.glyphs.push('boot1'); s.finished = true; s.shards.boot = { cleared: true, best: 300 }; ['coast', 'grid', 'ink'].forEach((k) => (s.shards[k] = { cleared: true, best: 300 })); s.xp = 600; s.swatches = ['boot-1', 'coast-2']; PF.os.refresh(); });
  await screen('os');
  for (const app of ['launcher', 'echo', 'codex', 'map', 'darkroom', 'arcade', 'gallery', 'terminal', 'saves']) {
    await page.tap(`[data-app=${app}]`); await wait(400);
    await screen('os-' + app);
    await page.tap('#osClose'); await wait(200);
  }
  check(`[${tag}] OS windows open and close by tap`, !(await page.evaluate(() => PF.os.winOpen)));
  // Echo.cfg: buy a skill and pick a job by tap
  await page.tap('[data-app=echo]'); await wait(300);
  await page.evaluate(() => document.querySelector('#osWinBody [data-act=skill][data-k=k1]').scrollIntoView());
  await page.tap('#osWinBody [data-act=skill][data-k=k1]'); await wait(200);
  await page.evaluate(() => document.querySelector('#osWinBody [data-act=job][data-job=overclocker]').scrollIntoView());
  await page.tap('#osWinBody [data-act=job][data-job=overclocker]'); await wait(200);
  const ej = await page.evaluate(() => ({ k1: !!PF.Save.slot.skills.k1, job: PF.Save.slot.job }));
  check(`[${tag}] skills and jobs work by tap`, ej.k1 && ej.job === 'overclocker', JSON.stringify(ej));
  await page.tap('#osClose'); await wait(200);
  // an arcade game, played by tapping
  await page.tap('[data-app=arcade]'); await wait(300);
  await page.tap('#osWinBody [data-act=arcPlay][data-g=vector]'); await wait(1500);
  await screen('arcade-game');
  const lane0 = await page.evaluate(() => PF.arcade.state && PF.arcade.state.lane);
  const cb = await page.evaluate(() => { const r = document.getElementById('arcCanvas').getBoundingClientRect(); return [r.left + r.width * 0.2, r.top + r.height / 2]; });
  await page.tap('#arcCanvas', { position: { x: 20, y: 40 } }); await wait(100);
  const lane1 = await page.evaluate(() => PF.arcade.state && PF.arcade.state.lane);
  check(`[${tag}] arcade responds to taps`, lane0 === 1 && lane1 === 0, `${lane0} -> ${lane1}`);
  await page.tap('#osClose'); await wait(200);
  check(`[${tag}] closing the window stops the game`, !(await page.evaluate(() => PF.arcade.running)));
  // photo mode with touch buttons
  await page.tap('[data-app=launcher]'); await wait(300);
  await page.tap('[data-act=enterShard][data-shard=boot]');
  await page.waitForFunction(() => PF.game.state === 'play' && PF.game.levelId === 'boot', null, { timeout: 10000 }).catch(() => {});
  await wait(800);
  await page.tap('#tPause'); await wait(300);
  await page.tap('#pauseMenu [data-act=photo]'); await wait(400);
  await screen('photo');
  await page.tap('#photoHud [data-ph=filter]'); await page.tap('#photoHud [data-ph=shot]'); await wait(500);
  const ph = await page.evaluate(() => ({ n: PF.darkroom.roll.length, st: PF.game.state }));
  await page.tap('#photoHud [data-ph=exit]'); await wait(300);
  check(`[${tag}] photo mode works by touch`, ph.n >= 1 && ph.st === 'photo' && (await page.evaluate(() => PF.game.state)) === 'play', JSON.stringify(ph));
  await page.tap('#tPause'); await wait(300);
  await page.tap('#pauseMenu [data-act=toOS]');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  await wait(500);
  await page.tap('[data-app=launcher]'); await wait(300);
  await page.tap('[data-act=enterShard][data-shard=coast]');
  await page.waitForFunction(() => PF.game.state === 'play' && PF.game.levelId === 'coast', null, { timeout: 10000 }).catch(() => {});
  check(`[${tag}] Launcher starts a Shard by tap`, (await page.evaluate(() => PF.game.levelId)) === 'coast');
  await page.evaluate(() => PF.game.completeLevel()); await wait(400);
  await screen('results');
  await page.tap('#resultsBody [data-act=toOS]');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => { PF.game.state = 'play'; PF.game.ending(); });
  await page.waitForFunction(() => !document.getElementById('creditsBtn').classList.contains('hidden'), null, { timeout: 20000 }).catch(() => {});
  await wait(4000);
  await screen('credits');
  await page.tap('#creditsBtn');
  await page.waitForFunction(() => PF.game.state === 'os', null, { timeout: 8000 }).catch(() => {});
  check(`[${tag}] credits button works by tap`, (await page.evaluate(() => PF.game.state)) === 'os');
  check(`[${tag}] no page errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
}

(async () => {
  await run({ width: 390, height: 844 }, 'portrait');
  await run({ width: 844, height: 390 }, 'landscape');
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} mobile checks passed`);
  process.exit(failed ? 1 : 0);
})();
