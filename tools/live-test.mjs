// Opens the deployed game on an emulated phone, starts a new game by touch and reports what loaded.
// Usage: node tools/live-test.mjs https://address [out.png]
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium, devices } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const url = process.argv[2], out = process.argv[3] ?? '.shots/live', b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
const c = await b.newContext({ ...devices['Pixel 7 landscape'], viewport: { width: 640, height: 300 }, deviceScaleFactor: 1 }), p = await c.newPage(); let bad = 0, n = 0;
p.on('console', m => { if (m.type() === 'error') { bad++; console.log('ERR', m.text().slice(0, 300)); } }); p.on('pageerror', e => { bad++; console.log('PAGEERR', e.message); }); p.on('requestfailed', r => { bad++; console.log('FAILED', r.url().slice(-80), r.failure()?.errorText); }); p.on('response', r => { n++; if (r.status() >= 400) { bad++; console.log(r.status(), r.url().slice(-100)); } });
const t = Date.now(), at = () => ((Date.now() - t) / 1000 | 0) + 's'; await p.goto(url, { timeout: 60000 });
await p.waitForFunction('window.__ready || document.getElementById("note")?.dataset.stop', null, { timeout: 400000, polling: 500 });
console.log('loaded', at(), n, 'responses', JSON.stringify(await p.evaluate('({ready:!!window.__ready,note:document.getElementById("note").textContent,quality:window.__game?.quality,errors:window.__game?.errors})')));
await p.screenshot({ path: out + '-title.png', timeout: 120000 }).catch(e => console.log('no title shot'));
await p.getByText('New game').first().tap({ timeout: 60000 }).catch(e => { bad++; console.log('TAP', e.message.slice(0, 200)); });
await p.waitForTimeout(15000); console.log('after New game', at(), (await p.evaluate('document.body.innerText')).replace(/\s+/g, ' ').slice(0, 300));
await p.screenshot({ path: out + '-play.png', timeout: 120000 }).catch(e => console.log('no play shot'));
await b.close(); console.log('problems', bad); process.exit(bad ? 1 : 0);
