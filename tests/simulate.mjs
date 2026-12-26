// node tests/simulate.mjs [days] [staff 0|1] [skill] : prints the progression table.
import { createGame } from '../src/game/index.js';
import { bus } from '../src/core/bus.js';
import { createAutoplayer } from './autoplayer.mjs';
export function simulate({ days = 30, staff = true, skill = 0.78, dt = 0.1, seed = 77, quiet = true, rate, onStep } = {}) {
  const game = createGame({ bus }); game.newGame({ seed }); const bot = createAutoplayer(game, { staff, skill, rate }), rows = [], news = new Map(), firsts = {}; let time = 0; const off = [];
  const note = (k) => (p) => { const d = game.state.time.day; news.set(d, [...(news.get(d) || []), k + (p.id ? ' ' + p.id : p.level ? ' ' + p.level : '')]); firsts[k] ??= time; }; for (const e of ['recipe:learned', 'level', 'zone:unlock', 'project:done', 'quest:new', 'regular:met', 'staff:hired', 'pet:adopt', 'festival:start', 'achievement', 'heart', 'quest:done']) off.push(bus.on(e, note(e)));
  off.push(bus.on('day:summary', ({ report }) => { rows.push({ day: report.day, money: game.state.money, lvl: game.state.level, xp: game.state.xp, stars: report.reputation, avg: report.stars, served: report.served, lost: report.lost, net: report.net, wages: report.wages, seats: game.derived.capacity, cozy: game.derived.cozy, norm: +game.derived.cozyNorm.toFixed(2), staff: game.entities.staff.length, recipes: Object.keys(game.state.recipes).length, news: (news.get(report.day) || []).length, hours: +(time / 3600).toFixed(1) }); }));
  let guard = 0; while (rows.length < days && guard++ < (days * 900) / dt) { game.update(dt); bot.step(dt); time += dt; onStep?.(game, time); }
  off.forEach((f) => f()); if (!quiet) { console.table(rows); console.log(bot.log.fails); } return { game, rows, news, firsts, time, bot };
}
if (process.argv[1]?.endsWith('simulate.mjs')) { const r = simulate({ days: +(process.argv[2] || 20), staff: process.argv[3] !== '0', skill: +(process.argv[4] || 0.78), quiet: false }); console.log('first', r.firsts); console.log([...r.news].slice(0, 30).map(([d, n]) => d + ': ' + n.join(', ').slice(0, 230)).join('\n')); console.log(Object.keys(r.game.state.stats).join(' ')); }
