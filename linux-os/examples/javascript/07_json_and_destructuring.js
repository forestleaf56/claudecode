// JSON parsing, destructuring, spread and optional chaining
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
const forecast = JSON.parse(`{
  "Reykjavik": { "coords": { "lat": 64.14, "lon": -21.94 }, "days": [ { "day": "Mon", "temp": 3 }, { "day": "Tue", "temp": 5 }, { "day": "Wed", "temp": -1 } ] },
  "Lisbon":    { "coords": { "lat": 38.72, "lon": -9.14 },  "days": [ { "day": "Mon", "temp": 18 }, { "day": "Tue", "temp": 21 }, { "day": "Wed", "temp": 19 } ] },
  "Tokyo":     { "coords": { "lat": 35.68, "lon": 139.69 }, "days": [ { "day": "Mon", "temp": 12 }, { "day": "Tue", "temp": 9 }, { "day": "Wed", "temp": 14 } ] }
}`);

async function main() {
  do {
    const city = (await rl.question(`City (${Object.keys(forecast).join(', ')}) [Lisbon]: `)).trim() || 'Lisbon';
    const key = Object.keys(forecast).find((c) => c.toLowerCase() === city.toLowerCase());
    const { coords: { lat, lon } = {}, days = [] } = forecast[key] ?? {};
    if (!key) { console.log(`No forecast for ${city}.`); continue; }
    console.log(`${key} is at ${lat}, ${lon}`);
    const [first, ...rest] = days;
    console.log(`First day: ${first.day} ${first.temp}°C, then ${rest.map((d) => `${d.day} ${d.temp}°C`).join(', ')}`);
    console.log('Warmest:', days.reduce((a, b) => (a.temp > b.temp ? a : b)).day, '· wind:', forecast[key].wind?.speed ?? 'unknown');
  } while (await again());
  rl.close();
}

main();
