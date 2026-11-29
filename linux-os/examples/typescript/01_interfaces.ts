// Interfaces and type annotations: a tiny library
const readline = require('readline/promises');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Ask for a number; pressing Enter uses the default
async function askInt(question: string, def: number, lo = 1, hi = 1e6): Promise<number> {
  for (;;) {
    const text = (await rl.question(`${question} [${def}]: `)).trim();
    if (!text) return def;
    const n = Number(text);
    if (Number.isInteger(n) && n >= lo && n <= hi) return n;
    console.log(`Please enter a number from ${lo} to ${hi}.`);
  }
}
const again = async () => /^y/i.test(await rl.question('Run again? (y/n) '));
interface Book {
  title: string;
  author: string;
  year: number;
  rating?: number;
}

async function main() {
  const library: Book[] = [
    { title: 'Dune', author: 'Frank Herbert', year: 1965, rating: 5 },
    { title: 'Neuromancer', author: 'William Gibson', year: 1984 },
    { title: 'The Hobbit', author: 'J. R. R. Tolkien', year: 1937, rating: 4 },
  ];

  function describe(book: Book): string {
    const stars = book.rating ? ' ' + '*'.repeat(book.rating) : '';
    return `"${book.title}" by ${book.author} (${book.year})${stars}`;
  }

  for (;;) {
    const cmd = (await rl.question('(l)ist books, (a)dd a book, or (q)uit? ')).trim().toLowerCase()[0];
    if (cmd === 'l') library.slice().sort((a: Book, b: Book) => a.year - b.year).forEach((b: Book) => console.log('  ' + describe(b)));
    else if (cmd === 'a') {
      const title = (await rl.question('Title: ')).trim();
      const author = (await rl.question('Author: ')).trim();
      const year = await askInt('Year', 2000, 0, 2100);
      const rating = await askInt('Rating 1-5 (0 for none)', 0, 0, 5);
      const book: Book = { title, author, year, ...(rating ? { rating } : {}) };
      library.push(book);
      console.log('Added', describe(book));
    } else if (cmd === 'q' || cmd === undefined) break;
  }
  rl.close();
}

main();
