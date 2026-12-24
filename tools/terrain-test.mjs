// Checks the baked heights: size, range, site elevations, and a river bed that only ever carves.
import fs from 'node:fs';
const N = 1025, b = fs.readFileSync(new URL('../public/assets/terrain/height.u16', import.meta.url));
const u = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let bad = 0;
const at = (x, z) => u[Math.round((z + 1024) / 2) * N + Math.round((x + 1024) / 2)] / 160 - 8;
const check = (name, ok, info) => { console.log(ok ? 'ok  ' : 'FAIL', name, info); if (!ok) bad++; };
check('samples', u.length === N * N, u.length);
check('no clipping', !u.some(v => v === 0 || v === 65535), '');
for (const [n, x, z, y] of [['harrowmere', 130, 170, 9], ['crag-shrine', 330, -560, 118], ['sunken-belfry', -300, 400, -1]]) check(n, Math.abs(at(x, z) - y) < 0.6, at(x, z).toFixed(2));
for (const [x, z] of [[56, 262], [68, 262], [60, 330], [60, 220]]) check(`river ${x},${z}`, at(x, z) < 9, at(x, z).toFixed(2));
process.exit(bad ? 1 : 0);
