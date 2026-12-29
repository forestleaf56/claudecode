// Which rarer kinds are fetched, offered and fought near each boss fight. On Smooth there must be none: the stand-ins fight there.  Usage: node tools/actor-near.mjs <distDir> [quality]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { renderSlot } from './slot.mjs';
const dist = path.resolve(process.argv[2]), q = process.argv[3] ?? 'smooth', { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm' };
const srv = http.createServer((r, s) => { const f = path.join(dist, decodeURIComponent(new URL(r.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': T[f.split('.').pop()] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await renderSlot();
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 480, height: 240 } }), got = []; let bad = 0; p.on('request', r => { const m = r.url().match(/beast_\w+/); if (m) got.push(m[0]); }); p.on('pageerror', e => { bad++; console.log('PAGEERR', e.message); });
await p.goto(`http://127.0.0.1:${srv.address().port}/?q=${q}`); await p.waitForFunction('window.__game && window.__ready', null, { timeout: 200000, polling: 300 }); console.log('at the start:', got.splice(0).join(' '));
const r = await p.evaluate(async () => {
  const g = window.__game, Q = g.quest, out = []; g.renderer.setAnimationLoop(null); Q.begin(); const wait = ms => new Promise(r => setTimeout(r, ms)), C = g.systems.creatures;
  const go = async (x, z, n = 40) => { g.player.position.set(x, g.ground.heightAt(x, z), z); for (let i = 0; i < n; i++) { C.update(.1, i * .1); if (i % 5 === 0) await wait(120); } };
  const kinds = () => g.creatureKinds.join(' '); out.push(['kinds at the start', kinds()]);
  const quests = Q.engine.quests, had = g.game.data.quests; g.time.hour = 21; for (const id in quests) for (const [st, s] of Object.entries(quests[id].stages ?? {})) { if (!s.foes || !['tarn', 'wight', 'unrung', 'ringer'].includes(s.foes.kind)) continue;
    g.game.data.quests = { [id]: { stage: st } }; const o = Q.at(s.foes.at, id); await go(o.x + 400, o.z); const far = kinds(); await go(o.x + 120, o.z); const near = kinds(); g.player.position.set(o.x + 60, g.ground.heightAt(o.x + 60, o.z), o.z); for (let i = 0; i < 60; i++) { g.time.hour = 21; g.systems.quests.update(.1, i * .1); C.update(.1, i * .1); if (i % 10 === 0) await wait(40); }
    out.push([id + '.' + st, s.foes.kind, 'far off: ' + far, 'near: ' + near, 'in the fight: ' + g.creatures.filter(c => Math.hypot(c.position.x - o.x, c.position.z - o.z) < 40).map(c => c.kind).join(' ')]); await go(o.x + 400, o.z); out.push(['after leaving', kinds()]); }
  return { out, sys: Object.keys(g.systems) };
});
for (const l of r.out) console.log(l.join(' | ')); console.log('systems', r.sys.join(' ')); console.log('fetched:', got.join(' ')); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
