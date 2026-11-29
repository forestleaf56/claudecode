// Generator functions and recursion: all permutations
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
function* permutations(items) {
  if (items.length <= 1) { yield items; return; }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const p of permutations(rest)) yield [items[i], ...p];
  }
}

async function main() {
  do {
    const word = (await rl.question('Letters to shuffle [abcd]: ')).trim().slice(0, 7) || 'abcd';
    const all = [...new Set([...permutations([...word])].map((p) => p.join('')))];
    console.log(all.slice(0, 30).join(' ') + (all.length > 30 ? ' ...' : ''));
    console.log(`${all.length} different arrangements`);
  } while (await again());
  rl.close();
}

main();
