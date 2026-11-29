// map, filter, reduce, find, some, every, sort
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
const people = [
  { name: 'Ada', age: 36, lang: 'Analytical Engine' },
  { name: 'Grace', age: 85, lang: 'COBOL' },
  { name: 'Linus', age: 54, lang: 'C' },
  { name: 'Guido', age: 68, lang: 'Python' },
];

async function main() {
  console.log('People:', people.map((p) => `${p.name} (${p.age})`).join(', '));
  do {
    const min = await askInt('Show people older than', 50, 0, 120);
    const older = people.filter((p) => p.age > min);
    console.log(older.length ? `Older than ${min}: ${older.map((p) => p.name).join(', ')}` : 'Nobody!');
    console.log('Average age of them:', older.length ? (older.reduce((s, p) => s + p.age, 0) / older.length).toFixed(1) : '-');
    const lang = (await rl.question('Find who uses which language? [Python]: ')).trim() || 'Python';
    const fan = people.find((p) => p.lang.toLowerCase() === lang.toLowerCase());
    console.log(fan ? `${fan.name} uses ${fan.lang}` : `Nobody here uses ${lang}`);
  } while (await again());
  rl.close();
}

main();
