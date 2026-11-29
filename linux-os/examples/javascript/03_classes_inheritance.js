// Classes, inheritance, getters and static methods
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
class Shape {
  constructor(name) { this.name = name; }
  get area() { return 0; }
  describe() { return `${this.name} with area ${this.area.toFixed(2)}`; }
  static largest(shapes) { return shapes.reduce((a, b) => (a.area > b.area ? a : b)); }
}
class Circle extends Shape {
  constructor(r) { super('Circle'); this.r = r; }
  get area() { return Math.PI * this.r ** 2; }
}
class Rect extends Shape {
  constructor(w, h) { super('Rectangle'); this.w = w; this.h = h; }
  get area() { return this.w * this.h; }
}

const shapes = [];

async function main() {
  for (;;) {
    const kind = (await rl.question('Add a (c)ircle, (r)ectangle, or (d)one? ')).trim().toLowerCase()[0];
    if (kind === 'c') shapes.push(new Circle(await askInt('Radius', 2, 1, 1000)));
    else if (kind === 'r') shapes.push(new Rect(await askInt('Width', 3, 1, 1000), await askInt('Height', 5, 1, 1000)));
    else if (kind === 'd' || kind === undefined) break;
    else continue;
    console.log('Added', shapes[shapes.length - 1].describe());
  }
  if (shapes.length) {
    shapes.forEach((s) => console.log(' -', s.describe()));
    console.log('Largest:', Shape.largest(shapes).describe());
  } else console.log('No shapes - bye!');
  rl.close();
}

main();
