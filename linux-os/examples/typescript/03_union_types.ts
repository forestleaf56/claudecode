// Union types and exhaustive switch: an area calculator
const readline = require('readline/promises');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Ask for a number; pressing Enter uses the default
async function askInt(question: string, def: number, lo = 1, hi = 1e6): Promise<number> {
  for (;;) {
    const text = (await rl.question(`${question} [${def}]: `)).trim();
    if (!text) return def;
    const n = Number(text);
    if (Number.isInteger(n) && n >= lo && n <= hi) return n;
    console.log(`Please enter a number from ${lo} to ${hi}.`);
  }
}
const again = async () => /^y/i.test(await rl.question('Run again? (y/n) '));
type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'square'; side: number }
  | { kind: 'triangle'; base: number; height: number };

function area(s: Shape): number {
  switch (s.kind) {
    case 'circle': return Math.PI * s.radius ** 2;
    case 'square': return s.side ** 2;
    case 'triangle': return (s.base * s.height) / 2;
  }
}

async function main() {
  for (;;) {
    const k = (await rl.question('Shape: (c)ircle, (s)quare, (t)riangle or (q)uit? ')).trim().toLowerCase()[0];
    let shape: Shape;
    if (k === 'c') shape = { kind: 'circle', radius: await askInt('Radius', 1) };
    else if (k === 's') shape = { kind: 'square', side: await askInt('Side', 3) };
    else if (k === 't') shape = { kind: 'triangle', base: await askInt('Base', 4), height: await askInt('Height', 5) };
    else break;
    console.log(`  ${shape.kind} area = ${area(shape).toFixed(2)}`);
  }
  rl.close();
}

main();
