import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium, devices } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const s = await createServer({ logLevel: 'error', server: { port: 0, hmr: false } }); await s.listen(); const u = `http://127.0.0.1:${s.httpServer.address().port}/?only=sky`;
const b = await chromium.launch();
for (const [n, o] of [['desktop', {}], ['phone', devices['Pixel 7 landscape']]]) {
  const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', e => console.log(n, 'ERR', e.message));
  await p.clock.install(); await p.goto(u); await p.waitForFunction('window.__ready', null, { timeout: 90000 });
  await p.evaluate('window.n=0;__game.events.on("autosave",()=>n++)');
  const before = await p.evaluate('__game.platform.fullscreen'); await (o.hasTouch ? p.touchscreen.tap(200, 200) : p.mouse.click(200, 200)); 
  await p.waitForFunction('__game.platform.fullscreen', null, { timeout: 8000, polling: 100 }).catch(() => {}); 
  const fs = await p.evaluate('__game.platform.fullscreen'); await p.clock.runFor(61000);
  console.log(n, JSON.stringify({ before, fs, saves: await p.evaluate('n'), touch: await p.evaluate('__game.platform.touch'), q: await p.evaluate('__game.quality') })); await c.close();
}
await b.close(); await s.close();
