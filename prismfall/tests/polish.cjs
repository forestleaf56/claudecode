// M7 polish checks: performance budget per level, quality tiers, every
// accessibility setting, keyboard remapping, pad layout swap, save-merge
// regression, and Swedish coverage (strings that fall back to English).
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const results = [];
const check = (n, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LEVELS = ['arena', 'boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term'];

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

  /* ---------- performance budget ---------- */
  const calls = {};
  for (const lv of LEVELS) {
    calls[lv] = await page.evaluate(async (lv) => {
      PF.Save.startSlot(2, true).intro = true;
      if (lv === 'arena') PF.game.startArena(); else PF.game.startShard(lv);
      await new Promise((r) => setTimeout(r, 1300));
      const R = PF.R.renderer; R.info.autoReset = false;
      let worst = 0;
      // sample along the level: start, middle and boss area
      for (const z of [0, -90, -180]) {
        const P = PF.player.P; P.pos.z = lv === 'arena' ? 12 : z; P.prev.copy(P.pos); PF.cam.update(0.1, PF.player.root.position, null);
        R.info.reset(); PF.R.render(1 / 60, 0); worst = Math.max(worst, R.info.render.calls);
      }
      R.info.autoReset = true;
      return worst;
    }, lv);
  }
  const over = Object.entries(calls).filter(([, c]) => c >= 300);
  check('every level renders under 300 draw calls', over.length === 0, Object.entries(calls).map(([k, v]) => `${k}:${v}`).join(' '));
  const sim = await page.evaluate(() => { PF.game.state = 'pause'; const t0 = performance.now(); for (let i = 0; i < 300; i++) PF.game.fixed(1 / 60); PF.game.state = 'play'; return (performance.now() - t0) / 300; });
  check('simulation step under 1 ms', sim < 1, sim.toFixed(3) + ' ms/step');
  const low = await page.evaluate(() => { PF.Save.data.settings.quality = 'low'; PF.R.applyQuality(); const r = { shadow: PF.R.sun.castShadow, tier: PF.R.tier.name, bloom: PF.R.tier.bloom, msaa: PF.post.sceneRT.samples, pr: PF.R.pixelRatio }; PF.Save.data.settings.quality = 'high'; PF.R.applyQuality(); r.highShadow = PF.R.sun.castShadow; r.highMsaa = PF.post.sceneRT.samples; PF.Save.data.settings.quality = 'auto'; PF.R.applyQuality(); return r; });
  check('Low tier drops shadows, bloom and MSAA; High restores them', !low.shadow && !low.bloom && low.msaa === 0 && low.highShadow && low.highMsaa === 4, JSON.stringify(low));

  /* ---------- accessibility ---------- */
  const a = await page.evaluate(() => {
    const S = PF.Save.data.settings, P = PF.player.P;
    PF.game.state = 'pause';
    const out = {};
    // assist: hits do not reduce health
    S.assist = true; P.iframes = 0; P.state = 'ground'; P.hp = 50; PF.player.hurt({ dmg: 30, nx: 0, nz: 1, knock: 2 }); out.assistHp = P.hp;
    S.assist = false; P.iframes = 0; P.state = 'ground'; P.hp = 50; PF.player.hurt({ dmg: 30, nx: 0, nz: 1, knock: 2 }); out.normalHp = P.hp;
    // reduce motion: no camera shake or FOV kick
    S.reduceMotion = true; PF.cam.st.trauma = 0; PF.cam.shake(0.8); PF.cam.kick(10); out.rmShake = PF.cam.st.trauma; out.rmKick = PF.cam.st.fovKick;
    S.reduceMotion = false; PF.cam.shake(0.3); out.shake = PF.cam.st.trauma;
    // interface size and big text
    S.uiScale = 1.3; S.bigText = true; PF.game.applySettings();
    out.uis = getComputedStyle(document.documentElement).getPropertyValue('--uis').trim(); out.big = document.body.classList.contains('bigtext');
    S.uiScale = 1; S.bigText = false; PF.game.applySettings();
    PF.game.state = 'play';
    return out;
  });
  check('assist mode prevents damage', a.assistHp === 50 && a.normalHp < 50, JSON.stringify(a));
  check('reduce motion removes shake and FOV kicks', a.rmShake === 0 && a.rmKick === 0 && a.shake > 0);
  check('interface size and large text apply', a.uis === '1.3' && a.big);
  const speed = await page.evaluate(async () => { PF.Save.data.settings.gameSpeed = 0.6; await new Promise((r) => setTimeout(r, 1500)); const ts = PF.game.timeScale; PF.Save.data.settings.gameSpeed = 1; return ts; });
  check('game speed slows the simulation', speed > 0.5 && speed < 0.7, speed.toFixed(2));
  const aid = await page.evaluate(async () => {
    PF.Save.startSlot(2, true).intro = true; PF.Save.slot.lenses = ['prism', 'silhouette']; PF.Save.slot.shards.boot = { cleared: true };
    PF.game.startShard('coast'); await new Promise((r) => setTimeout(r, 1200));
    PF.bosses.start('spriteKing', 0, 13.4, -216, 0);
    PF.Save.data.settings.colorAid = true; await new Promise((r) => setTimeout(r, 500));
    const on = document.getElementById('bossSub').textContent;
    PF.Save.data.settings.colorAid = false; await new Promise((r) => setTimeout(r, 400));
    const off = document.getElementById('bossSub').textContent;
    PF.bosses.reset();
    return { on, off };
  });
  check('colour-blind aid names the boss aura lens', /AURA: PIXEL/.test(aid.on) && !/AURA/.test(aid.off), JSON.stringify(aid));

  /* ---------- remapping + pad layout ---------- */
  await page.evaluate(() => { PF.game.pause(true); PF.ui.openBindings(); });
  await page.click('[data-act=bind][data-a=jump]');
  await page.keyboard.press('KeyV');
  const rb = await page.evaluate(() => ({ jump: PF.input.codesFor('jump'), label: PF.hud.key('jump'), saved: PF.Save.data.settings.keys.KeyV }));
  check('remap: jump moves to V and prompts follow', rb.jump.includes('KeyV') && !rb.jump.includes('Space') && rb.label === 'V' && rb.saved === 'jump', JSON.stringify(rb));
  await page.click('[data-act=bind][data-a=light]');
  await page.keyboard.press('KeyC');
  const steal = await page.evaluate(() => ({ msg: document.querySelector('#sheetBody .sheetSub').textContent, cmd: PF.input.codesFor('interact') }));
  check('remap: stealing a key reports what lost it', /Run terminal command/.test(steal.msg) && steal.cmd.length === 0, steal.msg);
  await page.click('[data-act=bindReset]');
  check('remap: reset restores defaults', await page.evaluate(() => PF.input.codesFor('jump').includes('Space') && PF.input.codesFor('parry').includes('KeyQ')));
  await page.evaluate(() => { document.getElementById('sheet').classList.add('hidden'); PF.game.resume(); });
  const pad = await page.evaluate(() => { PF.Save.data.settings.padLayout = 'nintendo'; PF.game.applySettings(); PF.input.clear(); const ev = []; const h = (x) => ev.push(x); PF.events.on('press', h);
    window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [__pad];
    __pad.buttons[1].pressed = true; PF.input.poll(); __pad.buttons[1].pressed = false; PF.input.poll();
    __pad.buttons[0].pressed = true; PF.input.poll(); __pad.buttons[0].pressed = false; PF.input.poll();
    PF.Save.data.settings.padLayout = 'xbox'; PF.game.applySettings(); return ev; });
  check('Nintendo layout swaps A/B', pad[0] === 'jump' && pad[1] === 'dodge', pad.join(','));

  /* ---------- save merge regression: map fields survive reload ---------- */
  await page.evaluate(() => { PF.Save.startSlot(0, true); const s = PF.Save.slot; s.shards.boot = { cleared: true, best: 123 }; s.seen.crab = 4; PF.Save.data.settings.keys = { KeyZ: 'jump' }; PF.Save.save(); });
  await page.reload();
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  const persisted = await page.evaluate(() => ({ boot: PF.Save.data.slots[0].shards.boot, crab: PF.Save.data.slots[0].seen.crab, key: PF.Save.data.settings.keys.KeyZ }));
  check('shard progress, bestiary and key bindings survive a reload', persisted.boot && persisted.boot.cleared && persisted.crab === 4 && persisted.key === 'jump', JSON.stringify(persisted));
  await page.evaluate(() => { PF.Save.data.settings.keys = {}; PF.Save.save(); PF.game.applySettings(); });

  /* ---------- Swedish ---------- */
  const sv = await page.evaluate(async () => {
    const miss = new Set();
    const orig = PF.i18n.t;
    PF.i18n.t = (s, ...a) => { const r = orig(s, ...a); if (r === s && /[a-z]{3}/.test(s) && !/^[a-z0-9_ /.-]+$/.test(s) && !PF.i18n.known(s) && !/[åäöÅÄÖ]/.test(s)) miss.add(s); return r; };
    PF.Save.data.settings.lang = 'sv'; PF.game.applySettings(); PF.game.showTitle();
    const title = document.querySelector('#titleMenu [data-act=newgame]').textContent;
    PF.ui.openSettings(); const settings = document.querySelector('#sheetBody h2').textContent; PF.ui.closeSheet();
    PF.ui.openControls(); PF.ui.closeSheet();
    // tour: every level's arrival (dialogue + banner), the OS and its apps
    const sl = PF.Save.startSlot(1, true); sl.intro = true; sl.finished = true; sl.lenses = ['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay', 'ascii']; sl.abilities = ['snap', 'vdash', 'fold', 'bounce', 'xray', 'mold', 'cmd'];
    for (const k of ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term']) { sl.shards[k] = { cleared: true, best: 100 }; }
    Object.keys(PF.lore).forEach((k) => sl.glyphs.push(k)); ['shardling', 'brute', 'crab', 'drone', 'post'].forEach((k) => (sl.seen[k] = 1));
    for (const lv of ['boot', 'coast', 'grid', 'fold', 'ink', 'draft', 'kiln', 'term']) {
      PF.game.startShard(lv); await new Promise((r) => setTimeout(r, 900));
      PF.game.state = 'pause'; const P = PF.player.P; P.pos.set(0, PF.levels[lv].spawn.y, -1); for (let i = 0; i < 30; i++) PF.game.fixed(1 / 60); PF.game.state = 'play';
      for (let i = 0; i < 6; i++) PF.dialog.skip();
    }
    PF.game.pause(true); const pause = document.querySelector('#pauseMenu .btn').textContent; PF.game.resume();
    PF.game.toOS(); await new Promise((r) => setTimeout(r, 900));
    const os = [];
    for (const app of ['launcher', 'echo', 'codex', 'arena', 'saves']) { PF.os.openApp(app); os.push(document.getElementById('osWinTitle').textContent); PF.os.back(); }
    PF.i18n.t = orig;
    return { title, settings, pause, os, miss: [...miss] };
  });
  check('Swedish: menus, settings and OS are translated', sv.title === 'Nytt spel' && sv.settings === 'INSTÄLLNINGAR' && sv.pause === 'Fortsätt' && sv.os.some((x) => x.includes('Startare')), JSON.stringify({ t: sv.title, s: sv.settings, p: sv.pause, os: sv.os }));
  check('Swedish: no untranslated text on the toured screens', sv.miss.length === 0, sv.miss.slice(0, 12).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} polish checks passed`);
  process.exit(failed ? 1 : 0);
})();
