// Every tree in the catalog needs three mesh LODs in a GLB and an impostor entry, or it is silently left out of the world.
import fs from 'node:fs';
const cat = fs.readFileSync('src/world/veg/catalog.js', 'utf8'), info = JSON.parse(fs.readFileSync('src/world/veg/impostors.json'));
const { TREES } = await import('data:text/javascript,' + encodeURIComponent(cat));
const names = new Set(), dir = 'public/assets/veg/';
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glb'))) {
  const b = fs.readFileSync(dir + f); if (b.readUInt32LE(8) !== b.length) { console.log('FAIL truncated', f); process.exitCode = 1; continue; }
  for (const n of JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))).nodes) if (n.name) { names.add(n.name); names.add(n.name.replace(/(_\d)_\d$/, '$1')); }
}
const bad = TREES.flatMap(t => [...[0, 1, 2].filter(g => !names.has(`${t}_${g}`)).map(g => `${t}_${g}`), ...(info[t] ? [] : [`${t} impostor`])]);
console.log(bad.length ? 'FAIL missing ' + bad.join(', ') : `ok   ${TREES.length} trees, all LODs and impostors present`); if (bad.length) process.exitCode = 1;
