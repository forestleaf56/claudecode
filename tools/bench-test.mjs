// Opens the settings in play, runs the speed test by touch and prints its result. Usage: node tools/bench-test.mjs <dist>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { renderSlot } from './slot.mjs';
const dist = path.resolve(process.argv[2] ?? 'dist'), { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const srv = http.createServer((r, s) => { const f = path.join(dist, decodeURIComponent(new URL(r.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(f)] ?? 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await renderSlot(); let bad = 0;
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 832, height: 384 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('PAGEERR', e.message); }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log('ERR', m.text().slice(0, 300)); } });
const tap = async sel => { await p.waitForSelector(sel, { timeout: 60000 }); await p.evaluate(s => document.querySelector(s).click(), sel); };
await p.goto(`http://127.0.0.1:${srv.address().port}/?q=smooth`); await p.waitForFunction('window.__ready', null, { timeout: 200000, polling: 300 });
await tap('[data-a="new"]'); await p.waitForFunction('__game.quest?.playing', null, { timeout: 60000 }); for (let i = 0; i < 40 && !await p.$('[data-a="settings"]'); i++) { await p.keyboard.press(await p.evaluate('__game.inputLocked') ? 'Enter' : 'p', { delay: 250 }); await new Promise(r => setTimeout(r, 500)); }
await tap('[data-a="settings"]'); await tap('[data-a="phonetest"]');
await p.waitForFunction('__game.benchResult', null, { timeout: 240000, polling: 500 }); console.log(await p.evaluate('__game.benchResult')); await p.screenshot({ path: '.shots/bench.png', timeout: 60000 });
const after = await p.evaluate('({ dynamic: __game.post.dynamic, scale: __game.post.scale, hidden: __game.scene.children.filter(o => !o.visible).map(o => o.name), errors: __game.errors, hud: document.querySelector("#ui .hud").style.visibility })'); await tap('[data-a="back"]'); console.log(JSON.stringify(after), 'locked', await p.evaluate('__game.inputLocked')); if (/stopped/.test(await p.evaluate('__game.benchResult')) || !after.dynamic) bad++;
console.log('problems', bad); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
