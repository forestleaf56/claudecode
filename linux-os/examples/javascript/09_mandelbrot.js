// Mandelbrot explorer - move around and zoom into the fractal
const readline = require('readline/promises');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Ask for a number; pressing Enter uses the default
async function askInt(question, def, lo = 1, hi = 1e6) {
  for (;;) {
    const text = (await rl.question(`${question} [${def}]: `)).trim();
    if (!text) return def;
    const n = Number(text);
    if (Number.isInteger(n) && n >= lo && n <= hi) return n;
    console.log(`Please enter a number from ${lo} to ${hi}.`);
  }
}
const again = async () => /^y/i.test(await rl.question('Play again? (y/n) '));

const chars = ' .:-=+*#%@';
let cx = -0.6, cy = 0, size = 1.5, depth = 40;

function render() {
  for (let y = 0; y < 20; y++) {
    let line = '';
    for (let x = 0; x < 64; x++) {
      let zr = 0, zi = 0, n = 0;
      const cr = cx + ((x - 32) * size) / 26, ci = cy + ((y - 10) * size) / 10;
      while (zr * zr + zi * zi < 4 && n < depth) { const t = zr * zr - zi * zi + cr; zi = 2 * zr * zi + ci; zr = t; n++; }
      line += chars[Math.floor((n * (chars.length - 1)) / depth)];
    }
    console.log(line);
  }
  console.log(`centre (${cx.toFixed(5)}, ${cy.toFixed(5)})  zoom x${Math.round(1.5 / size)}  detail ${depth}`);
}

async function main() {
  console.log('w/a/s/d = move, + / - = zoom in/out, i = more detail, r = reset, q = quit');
  render();
  for (;;) {
    const cmd = (await rl.question('> ')).trim().toLowerCase();
    if (cmd === 'q') break;
    for (const ch of cmd || '+') {
      if (ch === 'w') cy -= size / 3;
      else if (ch === 's') cy += size / 3;
      else if (ch === 'a') cx -= size / 2;
      else if (ch === 'd') cx += size / 2;
      else if (ch === '+') { size /= 2; depth = Math.min(400, depth + 10); }
      else if (ch === '-') size *= 2;
      else if (ch === 'i') depth = Math.min(400, depth + 30);
      else if (ch === 'r') { cx = -0.6; cy = 0; size = 1.5; depth = 40; }
    }
    render();
  }
  rl.close();
}

main();
