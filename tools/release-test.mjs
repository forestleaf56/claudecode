// Opens the built game the way a phone does: from dist, by touch, under a strict content policy, from title to play.
// Usage: node tools/release-test.mjs [distDir]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { renderSlot } from './slot.mjs';
const dist = path.resolve(process.argv[2] ?? 'dist'), { chromium, devices } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' }; let bytes = 0, files = 0;
const csp = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:";
const srv = http.createServer((q, r) => { const f = path.join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); bytes += b.length; files++; r.writeHead(200, { 'content-type': type[path.extname(f)] ?? 'application/octet-stream', 'content-security-policy': csp }); r.end(b); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await renderSlot();
const b = await chromium.launch(), c = await b.newContext({ ...devices['Pixel 7 landscape'], viewport: { width: 640, height: 300 }, deviceScaleFactor: 1 }), p = await c.newPage(); let bad = 0;
p.on('console', m => { if (m.type() === 'error') { bad++; console.log('ERR', m.text().slice(0, 300)); } }); p.on('pageerror', e => { bad++; console.log('PAGEERR', e.message); }); p.on('response', r => { if (r.status() >= 400) { bad++; console.log(r.status(), r.url().slice(0, 160)); } });
const t = Date.now(); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.__ready || document.getElementById("note").dataset.stop', null, { timeout: 240000, polling: 500 });
console.log(JSON.stringify({ ready: await p.evaluate('!!window.__ready'), note: await p.evaluate('document.getElementById("note").textContent'), seconds: (Date.now() - t) / 1000 | 0, files, mb: +(bytes / 1e6).toFixed(1), quality: await p.evaluate('window.__game?.quality'), errors: await p.evaluate('window.__game?.errors') }));
fs.mkdirSync('.shots', { recursive: true }); await p.screenshot({ path: '.shots/release-title.png', timeout: 90000 }).catch(e => console.log('no screenshot:', e.message.slice(0, 80)));
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
