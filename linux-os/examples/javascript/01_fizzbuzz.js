// FizzBuzz - the counting game: take turns with the computer
// Say the next number, but Fizz for multiples of 3, Buzz for 5 and FizzBuzz for both.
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

const answer = (n) => (n % 3 ? '' : 'Fizz') + (n % 5 ? '' : 'Buzz') || String(n);

async function main() {
  do {
    let lives = await askInt('How many lives', 3, 1, 9), n = 1, best = 0;
    console.log("I start! Type your answer when it's your turn.");
    while (lives > 0) {
      console.log(`Computer: ${answer(n)}`);
      n++;
      const reply = (await rl.question(`You (${'♥'.repeat(lives)}): `)).trim();
      if (reply.toLowerCase() === answer(n).toLowerCase()) best = n;
      else { lives--; console.log(`Oops! The answer was ${answer(n)}.`); }
      n++;
    }
    console.log(`Game over - you got as far as ${best}.`);
  } while (await again());
  rl.close();
}

main();
