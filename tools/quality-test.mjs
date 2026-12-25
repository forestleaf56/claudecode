// Checks quality precedence: URL, then saved setting, then device default; damaged data must not stop the game.
import { renderSlot } from './slot.mjs';
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
await renderSlot();
const s = await createServer({ logLevel: 'error', server: { port: 0, hmr: false } }); await s.listen();
const base = `http://127.0.0.1:${s.httpServer.address().port}/?only=none`, b = await chromium.launch();
const cases = [['&q=smooth', null, 'smooth'], ['', '{"quality":"smooth"}', 'smooth'], ['', null, 'high'], ['', '{"quality":"medium"}', 'medium'], ['&q=low', '{"quality":"medium"}', 'low'], ['', '{broken', 'high'], ['', '{"quality":"silly"}', 'high'], ['&view=vista', '{"quality":"low"}', 'high']];
const ok = await Promise.all(cases.map(async ([url, saved, want]) => {
  const c = await b.newContext(); if (saved) await c.addInitScript(v => localStorage.setItem('thornwake.settings', v), saved);
  const p = await c.newPage(); await p.goto(base + url); await p.waitForFunction('window.__ready', null, { timeout: 50000 });
  const got = await p.evaluate('__game.tier'); console.log(got === want ? 'ok  ' : 'FAIL', url || '-', saved, got); await c.close(); return got === want;
}));
await b.close(); await s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
