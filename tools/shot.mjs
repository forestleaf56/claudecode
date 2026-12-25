// Deterministic screenshots under software GL. See ARCHITECTURE.md "Dev workflow".
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs'; import { dirname, resolve } from 'node:path';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require((await import('node:child_process')).execSync('npm root -g').toString().trim() + '/playwright'); }
const a = process.argv.slice(2), opt = { w: 1280, h: 720, t: 1, view: 'game', out: 'shots/out.png', q: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true;
const root = resolve(import.meta.dirname, '..');
const server = await createServer({ root, logLevel: 'error', server: { port: 5200 + Math.floor(Math.random() * 4000), hmr: false, host: '127.0.0.1' }, cacheDir: `/tmp/vite-cache-${process.pid}` });
await server.listen(); const url = server.resolvedUrls.local[0];
const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: +opt.w, height: +opt.h }, deviceScaleFactor: +(opt.dpr || 1), hasTouch: !!opt.mobile, isMobile: !!opt.mobile });
  page.setDefaultTimeout(+(opt.timeout || 180) * 1000);
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(`[${m.type()}]`, m.text().slice(0, 1200)); }); page.on('pageerror', (e) => { console.log('[pageerror]', e.stack || e.message); code = 1; });
  const q = opt.view === 'game' ? `index.html?manual=1&${opt.q}` : `dev.html?manual=1&view=${opt.view}&${opt.q}`;
  await page.goto(url + q); await page.waitForFunction('window.__ready === true');
  if (opt.eval) console.log('eval ->', JSON.stringify(await page.evaluate(opt.eval)));
  await page.evaluate((t) => window.__advance(t), +opt.t);
  const out = resolve(root, opt.out); mkdirSync(dirname(out), { recursive: true }); await page.screenshot({ path: out });
  console.log('saved', out, JSON.stringify(await page.evaluate(() => window.__THREE_INFO?.())));
} catch (e) { console.log('FAILED', e.message); code = 1; } finally { await browser.close(); await server.close(); process.exit(code); }
