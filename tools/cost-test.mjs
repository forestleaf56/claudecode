// Relative cost of a frame on a phone-sized screen, per quality. Software rendering here: compare the numbers with each other, never with a phone.
// cpu is the processor time the software renderer spent per frame: unlike ms it hardly changes when other programs run.
// Usage: node tools/cost-test.mjs <distDir> <quality> [out.png]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { renderSlot } from './slot.mjs';
const [dir, q, out] = process.argv.slice(2), dist = path.resolve(dir), { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const srv = http.createServer((r, s) => { const f = path.join(dist, decodeURIComponent(new URL(r.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(f)] ?? 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await renderSlot();
// Galaxy A15 held sideways: 892 x 412 CSS pixels at 2.625
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 892, height: 412 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true }), p = await c.newPage(); let bad = 0;
p.on('console', m => { if (m.type() === 'error') { bad++; console.log('ERR', m.text().slice(0, 400)); } }); p.on('pageerror', e => { bad++; console.log('PAGEERR', e.message); });
await p.goto(`http://127.0.0.1:${srv.address().port}/?q=${q}`); await p.waitForFunction('window.__ready', null, { timeout: 200000, polling: 300 });
const gpuPid = () => { const all = execSync('ps -eo pid=,ppid=,args=').toString().split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean), up = new Map(all.map(m => [m[1], m[2]])); return all.find(m => { if (!/--type=gpu-process/.test(m[3])) return false; for (let k = m[1]; k && k !== '0'; k = up.get(k)) if (+k === process.pid) return true; return false; })?.[1]; };
const pid = gpuPid(); await p.exposeFunction('cpuMs', () => { const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) * 10; });
const r = await p.evaluate(async HOUR => {
  const g = window.__game, R = g.renderer; R.setAnimationLoop(null); const gl = R.getContext(), px = new Uint8Array(4), cam = g.camera, s = g.ground.layout.spawn, res = {}; if (g.post) g.post.dynamic = false; g.time.hour = HOUR;
  for (const [name, x, z, tx, tz, h] of [['village', s.x, s.z, 0, 0, 2.6], ['meadow', s.x, s.z, s.x * 2, s.z * 2, 2.6]]) {
    cam.position.set(x, g.ground.heightAt(x, z) + h, z); cam.lookAt(tx, g.ground.heightAt(tx, tz) + 2, tz); cam.updateMatrixWorld();
    const f = () => { for (const k of ['sky', 'terrain', 'water', 'vegetation', 'village']) g.systems[k]?.update?.(1 / 30, 5); cam.updateMatrixWorld(); g.render(1 / 30); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    for (let i = 0; i < 3; i++) f(); const t = [], cpu0 = await cpuMs(); for (let i = 0; i < 6; i++) { const a = performance.now(); f(); t.push(performance.now() - a); } t.sort((a, b) => a - b); res[name] = { cpu: Math.round((await cpuMs() - cpu0) / 6), ms: Math.round(t[1]), draws: R.info.render.calls, tris: R.info.render.triangles };
    if (name === 'village') { // who draws what: wrap renderBufferDirect for one frame
      const by = {}, o0 = R.renderBufferDirect; R.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) { const c0 = R.info.render.calls, t0 = R.info.render.triangles; o0.apply(this, arguments); let n = obj; const nm = []; while (n && n.type !== 'Scene') { if (n.name) nm.unshift(n.name); n = n.parent; } const k = (scene ? '' : 'SHADOW ') + (nm.slice(0, 2).join('/') || obj.type) + ':' + (mat.name || mat.type.replace('Mesh', '').replace('Material', '')); const e = by[k] ??= [0, 0]; e[0] += R.info.render.calls - c0; e[1] += R.info.render.triangles - t0; };
      f(); R.renderBufferDirect = o0; res.by = Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => `${k} ${v[0]}d ${Math.round(v[1] / 1000)}k`); }
    if (name === 'village') { f(); window.__png = R.domElement.toDataURL('image/png'); }
  }
  return { tier: g.tier ?? g.quality, size: [R.domElement.width, R.domElement.height], ...res, errors: g.errors };
}, +(process.env.HOUR ?? 10));
if (out) fs.writeFileSync(out, Buffer.from((await p.evaluate('window.__png')).split(',')[1], 'base64'));
const { by, ...rest } = r; console.log(JSON.stringify(rest)); if (process.env.BY) console.log(by.join('\n')); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
