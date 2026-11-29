// Three sorting algorithms compared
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
function bubbleSort(arr) {
  const a = [...arr];
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < a.length - i - 1; j++)
      if (a[j] > a[j + 1]) [a[j], a[j + 1]] = [a[j + 1], a[j]];
  return a;
}
const quickSort = (a) => (a.length < 2 ? a : [...quickSort(a.slice(1).filter((x) => x < a[0])), a[0], ...quickSort(a.slice(1).filter((x) => x >= a[0]))]);
function mergeSort(a) {
  if (a.length < 2) return a;
  const left = mergeSort(a.slice(0, a.length >> 1)), right = mergeSort(a.slice(a.length >> 1)), out = [];
  while (left.length && right.length) out.push(left[0] <= right[0] ? left.shift() : right.shift());
  return [...out, ...left, ...right];
}

async function main() {
  do {
    const typed = (await rl.question('Numbers to sort, separated by spaces (Enter for random): ')).trim();
    const data = typed ? typed.split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n)) : Array.from({ length: 12 }, () => Math.floor(Math.random() * 100));
    console.log('Input: ', data.join(' '));
    for (const [name, fn] of [['Bubble', bubbleSort], ['Quick', quickSort], ['Merge', mergeSort]]) {
      const t0 = performance.now();
      const out = fn(data);
      console.log(`${name.padEnd(7)}${out.join(' ')}  (${(performance.now() - t0).toFixed(3)} ms)`);
    }
  } while (await again());
  rl.close();
}

main();
