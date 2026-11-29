// Autopilot traversal: proves each story level can be crossed with real
// player physics (walk, jump, ledge grab, dashes, glides, double jumps, movers,
// lens-phased platforms, clay columns, terminal nodes) from spawn to the boss
// gate. Encounters are fast-forwarded so this tests the *route*, not combat.
// Usage: node tests/traverse.cjs [level,level]   (NOPOWER=1 for the negative control)
const { chromium } = require('playwright');
const path = require('path');
const { ROUTES, runRoute } = require('./bot.cjs');
const url = 'file://' + path.join(__dirname, '..', 'index.html');

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.PF && PF.game.state === 'title');
  let failed = 0;
  for (const level of process.argv[2] ? process.argv[2].split(',') : Object.keys(ROUTES)) {
    const res = await runRoute(page, level, { nopower: !!process.env.NOPOWER });
    console.log(`${res.done ? 'PASS' : 'FAIL'}  ${level} route ${res.wi}/${res.of} in ${res.t}s game time, ${res.falls} falls, end ${res.pos}, lenses ${res.lenses}, abilities ${res.ability || '-'} ${res.log.join(' ')}`);
    if (res.fallLog.length) console.log('  falls: ' + res.fallLog.join(' | '));
    if (!res.done) failed++;
  }
  console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no page errors');
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
