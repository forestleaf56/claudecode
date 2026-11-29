// ASCII Mandelbrot - zoom in on interesting spots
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
const again = async () => /^y/i.test(await rl.question('Run again? (y/n) '));
const SPOTS = [[-0.6, 0, 1.5], [-0.745, 0.11, 0.06], [-1.25, 0, 0.25], [0.28, 0.008, 0.02]];

async function main() {
  const chars = ' .:-=+*#%@';
  do {
    console.log('Spots: 1 = whole set, 2 = seahorse valley, 3 = antenna, 4 = elephant valley');
    const [cx, cy, size] = SPOTS[(await askInt('Which spot', 1, 1, 4)) - 1];
    const depth = await askInt('Detail (iterations)', 40, 10, 400);
    for (let y = 0; y < 22; y++) {
      let line = '';
      for (let x = 0; x < 70; x++) {
        let zr = 0, zi = 0, n = 0;
        const cr = cx + ((x - 35) * size) / 30, ci = cy + ((y - 11) * size) / 12;
        while (zr * zr + zi * zi < 4 && n < depth) { const t = zr * zr - zi * zi + cr; zi = 2 * zr * zi + ci; zr = t; n++; }
        line += chars[Math.floor((n * (chars.length - 1)) / depth)];
      }
      console.log(line);
    }
  } while (await again());
  rl.close();
}

main();
