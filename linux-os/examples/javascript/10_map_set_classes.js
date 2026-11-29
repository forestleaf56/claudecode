// Map, Set and a tiny event emitter: a mini chat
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
class Emitter {
  #handlers = new Map();
  on(event, fn) {
    if (!this.#handlers.has(event)) this.#handlers.set(event, new Set());
    this.#handlers.get(event).add(fn);
    return () => this.#handlers.get(event).delete(fn);
  }
  emit(event, ...args) { this.#handlers.get(event)?.forEach((fn) => fn(...args)); }
}

const chat = new Emitter();
const people = new Set();

async function main() {
  chat.on('message', (who, text) => console.log(`  [${who}] ${text}`));
  chat.on('message', (who) => people.add(who));
  console.log('Type messages as "name: text". Empty line to finish.');
  for (;;) {
    const line = (await rl.question('> ')).trim();
    if (!line) break;
    const [who, ...rest] = line.includes(':') ? line.split(':') : ['anon', line];
    chat.emit('message', who.trim(), rest.join(':').trim());
  }
  console.log(`${people.size} different people chatted: ${[...people].join(', ') || 'nobody'}`);
  rl.close();
}

main();
