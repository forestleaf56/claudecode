// Usage: node tools/shot.mjs --view village[,vista] --out .shots/x.png [--only sky,terrain] [--w 1280 --h 720] [--js "expr"]
import { renderSlot } from './slot.mjs';
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const { chromium } = createRequire(path.join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const list = arg('view', 'village').split(','), out = arg('out', '.shots/shot.png'); fs.mkdirSync(path.dirname(out), { recursive: true });
await renderSlot();
const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false } }); await server.listen();
const browser = await chromium.launch(); let bad = 0;
for (const v of list) {
  const page = await browser.newPage({ viewport: { width: +arg('w', 1280), height: +arg('h', 720) } }), t0 = Date.now();
  page.on('console', m => { if (m.type() === 'error') { bad++; console.log('ERR', m.text().slice(0, 1500)); } }); page.on('pageerror', e => { bad++; console.log('PAGEERR', e.message); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?view=${v}${arg('only') ? '&q=low&only=' + arg('only') : ''}`);
  await page.waitForFunction('window.__ready', null, { timeout: 540000 });
  if (arg('js')) console.log('JS', JSON.stringify(await page.evaluate(arg('js'))));
  await page.evaluate('__game.step(1/30)'); await page.addStyleTag({ content: '#load{display:none!important}' });
  const f = list.length > 1 ? out.replace(/(\.\w+)$/, `-${v}$1`) : out; await page.screenshot({ path: f, timeout: 300000 });
  console.log(f, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(await page.evaluate('({calls:__game.renderer.info.render.calls,tris:__game.renderer.info.render.triangles,errors:__game.errors})')));
  await page.close();
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
