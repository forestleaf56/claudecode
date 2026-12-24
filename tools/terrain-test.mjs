// Checks the baked heights: size, range, site elevations, and a river bed that only ever carves.
import fs from 'node:fs';
const N = 1025, b = fs.readFileSync(new URL('../public/assets/terrain/height.u16', import.meta.url));
const u = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let bad = 0;
const at = (x, z) => u[Math.round((z + 1024) / 2) * N + Math.round((x + 1024) / 2)] / 160 - 8;
const check = (name, ok, info) => { console.log(ok ? 'ok  ' : 'FAIL', name, info); if (!ok) bad++; };
check('samples', u.length === N * N, u.length);
check('no clipping', !u.some(v => v === 0 || v === 65535), '');
for (const [n, x, z, y] of [['harrowmere', 130, 170, 9], ['crag-shrine', 330, -560, 118], ['sunken-belfry', -300, 400, -1]]) check(n, Math.abs(at(x, z) - y) < 0.6, at(x, z).toFixed(2));
const L = JSON.parse(fs.readFileSync(new URL('../src/world/layout.json', import.meta.url))), mask = fs.readFileSync(new URL('../public/assets/terrain/mask.rgba', import.meta.url)), water = (x, z) => mask[(Math.round((z + 1024) / 2) * N + Math.round((x + 1024) / 2)) * 4 + 1] / 255;
for (const s of L.sites) check(`site ${s.id}`, Math.abs(at(s.x, s.z) - s.y) < 0.6 && s.radius >= 25, `${at(s.x, s.z).toFixed(2)} wants ${s.y}`);
const link = (x, z) => Math.min(...[...L.roads, ...L.paths].flat().map(p => Math.hypot(p[0] - x, p[1] - z))); for (const s of L.sites) if (s.id !== 'sunken-belfry') check(`way to ${s.id}`, link(s.x, s.z) <= s.radius + 5, link(s.x, s.z).toFixed(0) + ' m');
const flooded = (x, z, r) => { let n = 0, w = 0; for (let a = -r; a <= r; a += 4) for (let b = -r; b <= r; b += 4) if (a * a + b * b < r * r) { n++; w += water(x + a, z + b) > 0.5; } return w / n; };
for (const [id, lo, hi] of [['parish', 0.15, 0.7], ['eelweirs', 0.08, 0.7], ['blackmere', 0.05, 0.8]]) { const s = L.sites.find(q => q.id === id), f = flooded(s.x, s.z, 80); check(`water at ${id}`, f > lo && f < hi, (f * 100).toFixed(0) + '%'); }
for (const l of L.lakes) { let low = 1e9; for (let a = 0; a < 6.28; a += 0.05) { let top = -1e9; for (let r = l.radius * 0.5; r < l.radius * 2; r += 2) top = Math.max(top, at(l.x + r * Math.cos(a), l.z + r * Math.sin(a))); low = Math.min(low, top); } check(`${l.id} holds its water`, low > l.level, `rim ${low.toFixed(2)} over ${l.level}`); }
{ const q = L.sites.find(s => s.id === 'glassquarry'); let f = 0; for (let z = -70; z < -20; z += 2) f = Math.max(f, at(q.x, q.z + z) - at(q.x, q.z + z + 4)); check('quarry face', f > 6, f.toFixed(1) + ' m in 4 m'); }
for (const [x, z] of [[56, 262], [68, 262], [60, 330], [60, 220]]) check(`river ${x},${z}`, at(x, z) < 9, at(x, z).toFixed(2));
process.exit(bad ? 1 : 0);
