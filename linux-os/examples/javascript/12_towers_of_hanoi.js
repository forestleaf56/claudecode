// Towers of Hanoi - YOU solve it! Move all disks from A to C, never a big disk on a small one.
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

function draw(pegs, n) {
  for (let level = n - 1; level >= 0; level--) {
    let row = '';
    for (const p of 'ABC') {
      const d = pegs[p][level];
      row += (d ? ' '.repeat(n - d) + '[' + '='.repeat(2 * d - 1) + ']' + ' '.repeat(n - d) : ' '.repeat(n) + '|' + ' '.repeat(n)) + '  ';
    }
    console.log(row);
  }
  console.log(('-'.repeat(2 * n + 1) + '  ').repeat(3));
  console.log([...'ABC'].map((p) => ' '.repeat(n) + p + ' '.repeat(n) + '  ').join(''));
}

// best next move to get disks 1..k onto target
function hint(pegs, k, target) {
  if (k === 0) return null;
  const src = Object.keys(pegs).find((p) => pegs[p].includes(k));
  if (src === target) return hint(pegs, k - 1, target);
  const other = 'ABC'.replace(src, '').replace(target, '');
  return hint(pegs, k - 1, other) || [src, target];
}

async function main() {
  do {
    const n = await askInt('How many disks', 3, 1, 8);
    const pegs = { A: Array.from({ length: n }, (_, i) => n - i), B: [], C: [] };
    let moves = 0, quit = false;
    console.log("Type a move like 'AC' (from A to C), 'h' for a hint or 'q' to give up.");
    while (pegs.C.length < n) {
      draw(pegs, n);
      const cmd = (await rl.question(`Move ${moves + 1}: `)).trim().toUpperCase().replace(/\s|TO/g, '');
      if (cmd === 'Q') { quit = true; break; }
      if (cmd === 'H') { const [a, b] = hint(pegs, n, 'C'); console.log(`Hint: move the top disk from ${a} to ${b}`); continue; }
      const [a, b] = cmd;
      if (cmd.length !== 2 || !pegs[a] || !pegs[b] || a === b) { console.log('Type two peg letters, like AC.'); continue; }
      if (!pegs[a].length) console.log(`Peg ${a} is empty!`);
      else if (pegs[b].length && pegs[b].at(-1) < pegs[a].at(-1)) console.log("You can't put a bigger disk on a smaller one!");
      else { pegs[b].push(pegs[a].pop()); moves++; }
    }
    if (!quit) {
      draw(pegs, n);
      const best = 2 ** n - 1;
      console.log(`Solved in ${moves} moves! ` + (moves === best ? "Perfect - that's the minimum!" : `(The minimum is ${best}.)`));
    }
  } while (await again());
  rl.close();
}

main();
