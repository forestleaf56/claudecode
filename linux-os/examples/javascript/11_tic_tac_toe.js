// Tic-tac-toe against an unbeatable computer (minimax)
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

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = (b) => { for (const [a, c, d] of LINES) if (b[a] !== ' ' && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.includes(' ') ? null : 'draw'; };

function minimax(b, player) {
  const w = winner(b);
  if (w) return [{ O: 1, X: -1, draw: 0 }[w], -1];
  let best = [player === 'O' ? -2 : 2, -1];
  for (let i = 0; i < 9; i++) {
    if (b[i] !== ' ') continue;
    b[i] = player;
    const [score] = minimax(b, player === 'O' ? 'X' : 'O');
    b[i] = ' ';
    if ((player === 'O' && score > best[0]) || (player === 'X' && score < best[0])) best = [score, i];
  }
  return best;
}

function show(b) {
  for (let r = 0; r < 3; r++) {
    console.log(' ' + [0, 1, 2].map((c) => (b[r * 3 + c] === ' ' ? String(r * 3 + c + 1) : b[r * 3 + c])).join(' | '));
    if (r < 2) console.log('---+---+---');
  }
}

async function main() {
  do {
    const board = Array(9).fill(' ');
    let turn = /^n/i.test(await rl.question('Do you want to start? (y/n) ')) ? 'O' : 'X';
    while (!winner(board)) {
      if (turn === 'X') {
        show(board);
        const spot = (await askInt('Your move (1-9)', board.indexOf(' ') + 1, 1, 9)) - 1;
        if (board[spot] !== ' ') { console.log('That square is taken.'); continue; }
        board[spot] = 'X';
      } else board[minimax(board, 'O')[1]] = 'O';
      turn = turn === 'X' ? 'O' : 'X';
    }
    show(board);
    const w = winner(board);
    console.log(w === 'draw' ? "It's a draw!" : w === 'X' ? 'You win!?' : 'I win!');
  } while (await again());
  rl.close();
}

main();
