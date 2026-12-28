// Ninefold: nine notched sticks each, laid one against one, face down. High takes the fold, but a stick exactly one under slips beneath and takes it.
// A drawn fold waits, and the next one carries it. Five folds wins. No rendering here: the table itself is drawn by ui/menus.js.
export const NEED = 5, REFILL = 1500; // a cleaned-out purse is full again after this many seconds of play
/** 1 when a takes the fold, -1 when b does, 0 when it waits. */
export const turn = (a, b) => a === b ? 0 : a === b - 1 ? 1 : b === a - 1 ? -1 : a > b ? 1 : -1;
const low = a => a[0], high = a => a.at(-1), mid = a => a[a.length >> 1], some = (a, r) => a[Math.floor(r() * a.length)];
const worth = (m, s) => s.yours.reduce((n, y) => n + turn(m, y), 0), best = (s, from = s.mine) => from.reduce((b, m) => worth(m, s) > worth(b, s) ? m : b, from[0]);
// Whoever will play, what is in their purse, and the habit that a watchful person can learn. s: { mine, yours, last: [mine, yours, who took it], pot, me, you }
export const PLAYERS = {
  tobit: { purse: 30, say: ['Is it me? Is it my go?', 'Did I win? Don\'t tell me.', 'Oh. Well played. Are you still here?'], habit: 'Tobit is asleep for about half of it.', lay: (s, r) => some(s.mine, r) },
  maud: { purse: 45, say: ['I only play for buttons, as a rule.', 'There now. I shall put it towards the roof.', 'I let you have that. You looked thin.'], habit: 'Maud lays the stick just over the last one that you laid.', lay: (s, r) => s.last ? s.mine.find(m => m > s.last[1]) ?? low(s.mine) : some(s.mine, r) },
  stile: { purse: 60, say: ['Knees in. Lay when you like.', 'Sorry goes home with you, then.', 'Hah. My mother would have married you.'], habit: 'Stile loses his temper, and lays his highest after a loss. When he wins he lays small.', lay: (s, r) => !s.last || !s.last[2] ? mid(s.mine) : s.last[2] < 0 ? high(s.mine) : r() < 0.8 ? low(s.mine) : mid(s.mine) },
  ansel: { purse: 60, say: ['I keep no score. You will have to tell me who won.', 'So I am told.', 'Then it is yours. I shall not write it down.'], habit: 'Ansel saves his high sticks for a fold that has waited.', lay: (s, r) => s.pot ? high(s.mine) : s.mine[Math.min(s.mine.length - 1, r() < 0.6 ? 1 : 0)] },
  gudra: { purse: 80, say: ['I do this with eels, mostly.', 'You went flat before that one. Like the water.', 'Well! I never felt that coming at all.'], habit: 'Gudra counts what you have left, and lays what beats most of it.', lay: (s, r) => r() < 0.75 ? best(s) : some(s.mine, r) },
  averil: { purse: 150, say: ['Shall we say that this is hospitality?', 'I will have it entered under sundries.', 'How refreshing. Please do not do it again.'], habit: 'Averil counts, and changes her mind one time in three. She lays low when she is ahead.', lay: (s, r) => { const k = r(); return s.me > s.you + 1 && k < 0.5 ? low(s.mine) : k < 0.67 ? best(s) : some(s.mine, r); } },
};
export function table(who, rnd = Math.random) {
  const P = PLAYERS[who], s = { mine: [1, 2, 3, 4, 5, 6, 7, 8, 9], yours: [1, 2, 3, 4, 5, 6, 7, 8, 9], last: null, pot: 0, me: 0, you: 0, over: null };
  /** The player lays y. Returns [their stick, yours, 1 when they took it, -1 when you did, 0 when it waits]. */
  s.lay = y => {
    if (s.over || !s.yours.includes(y)) return null; const m = P.lay(s, rnd); s.mine.splice(s.mine.indexOf(m), 1); s.yours.splice(s.yours.indexOf(y), 1); const t = turn(m, y);
    if (!t) s.pot++; else { s[t > 0 ? 'me' : 'you'] += 1 + s.pot; s.pot = 0; } s.last = [m, y, t];
    if (s.me >= NEED || s.you >= NEED || !s.mine.length) s.over = s.you > s.me ? 'you' : s.me > s.you ? 'them' : 'even'; return s.last;
  }; return s;
}
/** What somebody still has to lose, given the save's record of them: { won, lost, out, at }. */
export const purse = (who, rec, played) => rec && played - rec.at < REFILL ? Math.max(0, PLAYERS[who].purse - rec.out) : PLAYERS[who].purse;
export function settle(who, rec, stake, over, played) { // out: how much they are down since the purse was last full
  const r = rec && played - rec.at < REFILL ? { ...rec } : { won: rec?.won ?? 0, lost: rec?.lost ?? 0, out: 0, at: Math.round(played) };
  if (over === 'you') { r.won++; r.out += stake; } else if (over === 'them') { r.lost++; r.out = Math.max(0, r.out - stake); } return r;
}
