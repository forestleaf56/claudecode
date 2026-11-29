// FizzBuzz with a one-liner per number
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


async function main() {
  do {
    const limit = await askInt('Count up to', 30, 1, 1000);
    for (let i = 1; i <= limit; i++) console.log((i % 3 ? '' : 'Fizz') + (i % 5 ? '' : 'Buzz') || i);
  } while (await again());
  rl.close();
}

main();
