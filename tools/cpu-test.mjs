// Script time per frame by system, in play. This part does not depend on the graphics chip. Usage: node tools/cpu-test.mjs <dist> [quality]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { renderSlot } from './slot.mjs';
const dist = path.resolve(process.argv[2] ?? 'dist'), q = process.argv[3] ?? 'smooth', { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const srv = http.createServer((r, s) => { const f = path.join(dist, decodeURIComponent(new URL(r.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(f)] ?? 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await renderSlot();
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 208, height: 96 }, hasTouch: true, isMobile: true }), p = await c.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/?q=${q}`); await p.waitForFunction('window.__ready', null, { timeout: 200000, polling: 300 });
await p.waitForSelector('[data-id="new"], .title [role=button]', { timeout: 30000 }).catch(() => {}); await p.keyboard.press('Enter'); await new Promise(r => setTimeout(r, 6000));
const r = await p.evaluate(async () => {
  const g = __game, R = g.renderer; R.setAnimationLoop(null); const gl = R.getContext(), px = new Uint8Array(4), T = {}, add = (k, ms) => { (T[k] ??= []).push(ms); };
  for (const [k, s] of Object.entries(g.systems)) if (s?.update) { const f = s.update.bind(s); s.update = (...a) => { const t = performance.now(); f(...a); add(k, performance.now() - t); }; }
  const r0 = g.render; g.render = dt => { const t = performance.now(); r0(dt); add('draw calls', performance.now() - t); };
  const sr = R.shadowMap.render; R.shadowMap.render = function (...a) { const t = performance.now(); sr.apply(this, a); add('(of which shadows)', performance.now() - t); };
  for (let i = 0; i < 90; i++) { const t = performance.now(); g.step(1 / 30); add('TOTAL', performance.now() - t); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i % 10 === 9) await new Promise(r => setTimeout(r)); }
  const out = {}; for (const [k, v] of Object.entries(T)) { const w = v.slice(15).sort((a, b) => a - b); out[k] = [+(w.reduce((a, b) => a + b) / w.length).toFixed(2), +w[w.length * .95 | 0].toFixed(2)]; }
  return { out, calls: R.info.render.calls, tris: R.info.render.triangles, top: g.scene.children.map(o => `${o.name || o.type}${o.isLight ? '*' : ''}`), playing: g.quest?.playing, layers: g.scene.children.length };
});
console.log('calls', r.calls, 'triangles', r.tris, 'playing', r.playing); for (const [k, v] of Object.entries(r.out).sort((a, b) => b[1][0] - a[1][0])) console.log(k.padEnd(22), 'mean', v[0], 'p95', v[1]); console.log('scene:', r.top.join(', '));
await b.close(); srv.close(); process.exit(0);
