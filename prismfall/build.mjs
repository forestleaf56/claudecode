// Concatenates src/*.js (in filename order) and the vendored Three.js into one
// self-contained index.html. No dependencies: `node build.mjs`.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
let three = readFileSync(join(here, 'vendor/three-r158.min.js'), 'utf8');
// silence the r150+ "build/three.min.js is deprecated" console warning
three = three.replace(/console\.warn\('Scripts "build\/three\.js"[^']*'\)/, 'void 0');
const game = readdirSync(src)
  .filter((f) => f.endsWith('.js'))
  .sort()
  .map((f) => `/* ---- ${f} ---- */\n` + readFileSync(join(src, f), 'utf8'))
  .join('\n');
const shell = readFileSync(join(src, 'shell.html'), 'utf8');
for (const s of [three, game]) if (s.includes('</script')) throw new Error('script contains </script');
const out = shell.split('/*@THREE@*/').join(three).split('/*@GAME@*/').join(game);
writeFileSync(join(here, 'index.html'), out);
console.log(`index.html: ${(out.length / 1024).toFixed(0)} KB (game code ${(game.length / 1024).toFixed(0)} KB)`);
