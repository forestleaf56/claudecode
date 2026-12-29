// Relative cost of a frame with a fight in view: a boss against her stand-ins. Software rendering here: compare the numbers with each other, never with a phone.
// cpu is the processor time the software renderer spent per frame: unlike ms it hardly changes when other programs run.
// Usage: node tools/actor-cost.mjs <distDir> <quality> tarn:1,husk:7,none:0,tarn:1,... [out-prefix]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { renderSlot } from './slot.mjs';
const [dir, q, who, out] = process.argv.slice(2), dist = path.resolve(dir), { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const srv = http.createServer((r, s) => { const f = path.join(dist, decodeURIComponent(new URL(r.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(f)] ?? 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await renderSlot();
// Galaxy A15 held sideways: 892 x 412 CSS pixels at 2.625
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 892, height: 412 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true }), p = await c.newPage(); let bad = 0;
p.on('console', m => { if (m.type() === 'error') { bad++; console.log('ERR', m.text().slice(0, 400)); } }); p.on('pageerror', e => { bad++; console.log('PAGEERR', e.message); });
await p.goto(`http://127.0.0.1:${srv.address().port}/?q=${q}`); await p.waitForFunction('window.__ready', null, { timeout: 200000, polling: 300 });
const gpuPid = () => { const all = execSync('ps -eo pid=,ppid=,args=').toString().split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean), up = new Map(all.map(m => [m[1], m[2]])); return all.find(m => { if (!/--type=gpu-process/.test(m[3])) return false; for (let k = m[1]; k && k !== '0'; k = up.get(k)) if (+k === process.pid) return true; return false; })?.[1]; };
const pid = gpuPid(); await p.exposeFunction('cpuMs', () => { const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) * 10; });
const r = await p.evaluate(async who => {
  const g = window.__game, R = g.renderer; R.setAnimationLoop(null); const gl = R.getContext(), px = new Uint8Array(4), cam = g.camera, s = g.ground.layout.spawn, res = [], pics = []; if (g.post) g.post.dynamic = false; g.time.hour = 10;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (const w of who.split(',')) {
    const [kind, n] = w.split(':'), cs = []; let cx = s.x, cz = s.z; const dx = s.x / Math.hypot(s.x, s.z), dz = s.z / Math.hypot(s.x, s.z);
    if (+n) await g.loadCreature?.(kind);
    for (let i = 0; i < +n; i++) { const a = i - (n - 1) / 2, c = g.spawnCreature(kind, cx + dx * (9 + Math.abs(a)) - dz * a * 1.7, cz + dz * (9 + Math.abs(a)) + dx * a * 1.7, { yaw: Math.atan2(-dx, -dz), passive: true }); c.pin = true; cs.push(c); }
    if (g.view) g.view.pos = [cx, g.ground.heightAt(cx, cz) + 2, cz]; const pl = g.player?.pos ?? g.player?.position; if (pl) pl.set(cx, g.ground.heightAt(cx, cz), cz); for (let i = 0; i < 8; i++) { g.systems.creatures.update(1 / 30, i / 30); await wait(20); }
    cam.position.set(cx, g.ground.heightAt(cx, cz) + 2.4, cz); cam.lookAt(cx + dx * 10, g.ground.heightAt(cx + dx * 10, cz + dz * 10) + 1.4, cz + dz * 10); cam.updateMatrixWorld();
    let k = 0; const f = () => { for (const q of ['sky', 'terrain', 'water', 'vegetation', 'village', 'creatures']) g.systems[q]?.update?.(1 / 30, 5 + k++ / 30); cam.updateMatrixWorld(); g.render(1 / 30); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    for (let i = 0; i < 4; i++) f(); R.info.autoReset = false; R.info.reset(); f(); const calls = R.info.render.calls, tris = R.info.render.triangles; R.info.autoReset = true;
    const c0 = await cpuMs(); for (let i = 0; i < 12; i++) f(); res.push({ w, cpu: Math.round((await cpuMs() - c0) / 12), calls, tris, seen: cs.filter(c => c.root?.visible ?? c.group?.visible ?? true).length }); f(); pics.push(R.domElement.toDataURL('image/jpeg', .85));
    for (const c of cs) c.remove();
  }
  window.__pics = pics; return { tier: g.tier ?? g.quality, lite: !!g.lite, res, errors: g.errors };
}, who);
if (out) for (const [i, u] of (await p.evaluate('window.__pics')).entries()) if (i < 3) fs.writeFileSync(`${out}-${i}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
for (const x of r.res) console.log(JSON.stringify(x)); console.log(r.tier, 'lite', r.lite, 'errors', JSON.stringify(r.errors)); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
