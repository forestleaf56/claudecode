// Hangman - guess the word one letter at a time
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

const WORDS = ['javascript', 'browser', 'function', 'promise', 'keyboard', 'rainbow', 'volcano', 'penguin', 'galaxy', 'library'];

async function main() {
  do {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    const guessed = new Set();
    let misses = 0, won = false;
    while (misses < 6) {
      const shown = [...word].map((c) => (guessed.has(c) ? c : '_')).join(' ');
      console.log(`\n  ${shown}    misses: ${'X'.repeat(misses)}${'.'.repeat(6 - misses)}   tried: ${[...guessed].sort().join(' ') || '-'}`);
      if (!shown.includes('_')) { won = true; break; }
      const g = (await rl.question('Letter (or the whole word): ')).trim().toLowerCase();
      if (g.length > 1) { if (g === word) { won = true; break; } misses++; }
      else if (/^[a-z]$/.test(g) && !guessed.has(g)) { guessed.add(g); if (!word.includes(g)) misses++; }
    }
    console.log(won ? `You got it: ${word}!` : `Out of guesses - the word was '${word}'.`);
  } while (await again());
  rl.close();
}

main();
