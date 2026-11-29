// Closures keep private state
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
function makeCounter(start = 0) {
  let count = start;
  return { increment: () => ++count, decrement: () => --count, value: () => count };
}

async function main() {
  const counter = makeCounter(await askInt('Start counting from', 0, -1000, 1000));
  for (;;) {
    const cmd = (await rl.question(`Count is ${counter.value()}. (+) up, (-) down, (q)uit: `)).trim();
    if (cmd === '+') counter.increment();
    else if (cmd === '-') counter.decrement();
    else if (cmd === 'q' || cmd === '') break;
  }
  console.log('Final count:', counter.value());
  rl.close();
}

main();
