// Promises and async/await: a coffee shop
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
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MENU = { e: ['Espresso', 2], l: ['Latte', 4], a: ['Americano', 3], c: ['Cappuccino', 5] };

async function brew(name, seconds) {
  console.log(`  Starting ${name}...`);
  await sleep(seconds * 250);
  console.log(`  ${name} is ready!`);
  return name;
}

async function main() {
  do {
    const order = (await rl.question('Order drinks: (e)spresso (l)atte (a)mericano (c)appuccino, e.g. "ela": ')).trim().toLowerCase() || 'ela';
    const drinks = [...order].filter((k) => MENU[k]).map((k) => MENU[k]);
    if (!drinks.length) { console.log('Nothing on the menu matched.'); continue; }
    const t0 = Date.now();
    const done = await Promise.all(drinks.map(([n, s]) => brew(n, s)));
    console.log(`All ${done.length} drinks done in ${((Date.now() - t0) / 1000).toFixed(1)}s (brewed in parallel).`);
  } while (await again());
  rl.close();
}

main();
