import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
test('swinging things survive zero, negative and huge time steps', () => {
  const code = `const m = await import('./src/props/physics.js'); const K = Object.values(m).find((c) => /class/.test(String(c)) && /breeze/.test(String(c))); const s = new K({ rotation: { x: 0, z: 0 } }); for (const dt of [-0.05, -0.02, 0, NaN, 0.016, 5]) s.step(dt, 1); if (!Number.isFinite(s.x)) throw new Error("not finite");`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { timeout: 8000, encoding: 'utf8' }); assert.equal(r.signal, null, 'endless loop'); assert.equal(r.status, 0, r.stderr);
});
test('the frame loop never passes negative time on', () => { assert.match(fs.readFileSync('src/main.js', 'utf8'), /Math\.max\(0, now - last\)/); });
