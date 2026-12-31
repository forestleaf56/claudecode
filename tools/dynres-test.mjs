// Runs the dynamic resolution against simulated phones. Usage: node tools/dynres-test.mjs
import { createDynamicScale } from '../src/render/dynres.js';
let bad = 0;
const run = (name, cpu, gpuFull, want, hz = 90, opts = {}) => { const d = createDynamicScale({ target: 28, min: .5625, ...opts }); let now = 1000, changes = 0, late = 0, ms = 0, low = 1; const end = 600000;
  while (now < end) { const noise = 1 + .12 * Math.sin(now * .37) + (Math.sin(now * .0113) > .995 ? .4 : 0), raw = Math.max(typeof cpu === 'function' ? cpu(now) : cpu, gpuFull * (.25 + .75 * d.scale ** 2)) * noise; ms = Math.ceil(raw / (1000 / hz)) * 1000 / hz; now += ms; if (d.frame(now)) { changes++; if (now > end / 2) late++; } low = Math.min(low, d.scale); }
  const ok = want(d.scale, late, low, d.ms); if (!ok) bad++; console.log(ok ? 'ok' : 'FAIL', name.padEnd(34), JSON.stringify({ scale: d.scale, lowest: low, ms: +d.ms.toFixed(1), changes, lateChanges: late })); };
run('fast phone', 8, 14, (s, l) => s === 1 && !l);
run('processor-bound at 24 fps', 40, 15, (s, l, low) => s > .9 && l <= 4);
run('processor-bound, just over target', 32, 15, (s, l) => s > .9 && l <= 4);
run('graphics-bound, twice too slow', 12, 52, (s, l, low, ms) => s < .85 && ms < 34 && l <= 14);
run('graphics-bound, far too slow', 12, 120, s => s < .65);
run('slow village, then open country', t => t < 200000 ? 45 : 12, 18, s => s > .9);
const smooth = { target: 23, max: .75, step: .88, proof: .08 };
run('Smooth, phone of 31 December', 17, 24, (s, l, low, ms) => ms < 31 && l <= 14, 90, smooth);
run('Smooth, crowded place', 12, 60, s => s < .6, 90, smooth);
run('Smooth, fast phone', 8, 14, (s, l) => s === .75 && !l, 90, smooth);
console.log('problems', bad); process.exit(bad ? 1 : 0);
