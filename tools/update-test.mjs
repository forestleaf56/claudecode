// Checks that a page caught by an update reloads once and starts, and that a lasting fault does not loop. Usage: node tools/update-test.mjs <dist>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { renderSlot } from './slot.mjs';
const dist = path.resolve(process.argv[2] ?? 'dist'), { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
let pages = 0, chapters = new Set(), broken = () => false, file = /assets\/quests-/;
const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname, f = path.join(dist, decodeURIComponent(u).replace(/\/$/, '/index.html')); if (u === '/') pages++; if (/assets\/[^/]+\.js$/.test(u)) chapters.add(path.basename(u));
  if (!f.startsWith(dist) || !fs.existsSync(f) || (file.test(u) && broken())) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await renderSlot(); const b = await chromium.launch(); let bad = 0; const url = `http://127.0.0.1:${srv.address().port}/?q=smooth`;
const run = async (name, rule, want) => { pages = 0; chapters = new Set(); broken = rule; const c = await b.newContext({ viewport: { width: 320, height: 180 } }), p = await c.newPage(); await p.goto(url).catch(() => {}); await new Promise(r => setTimeout(r, 1500));
  for (let i = 0; i < 100; i++) { if (await p.evaluate('window.__ready || /could not/.test(document.getElementById("note").textContent)').catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
  if (want) await new Promise(r => setTimeout(r, 15000)); const got = await p.evaluate('({ready:!!window.__ready,errors:(window.__game?.errors??[]).length,note:document.getElementById("note").textContent})').catch(e => ({ e: e.message }));
  const ok = pages === 2 && (want ? got.ready && !got.errors : (got.errors > 0 || !got.ready)); if (!ok) bad++; console.log(ok ? 'ok' : 'FAIL', name, JSON.stringify({ pages, ...got, chapters: ['rolls', 'tally', 'kiln', 'lamps', 'salt'].filter(n => [...chapters].some(x => x.startsWith(n))).length })); await c.close(); };
await run('update while loading', () => pages < 2, true); await run('lasting fault', () => true, false); file = /assets\/index-/; await run('update before the first file', () => pages < 2, true); await run('first file missing for good', () => true, false);
await b.close(); srv.close(); console.log('problems', bad); process.exit(bad ? 1 : 0);
