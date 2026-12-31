// Where the content test starts each quest from, so that every condition is met by somebody. Not used by the game.
const rep = (g, h, s, u) => { g.S.data.rep = { harrowmere: h, saltmarket: s, unlisted: u }; };
const stock = g => { g.S.data.coin = 2000; for (const k of ['ironscrap', 'bogbean', 'sallowbark', 'reedcord', 'lampglass']) g.give(k, 30); };
export default {
  rolls: { rung(g) { g.S.data.ending = 'ring'; g.flag('told', true); }, broken(g) { g.S.data.ending = 'break'; g.flag('told', false); } },
  thornwake: {
    loved(g) { g.S.data.ending = 'ring'; g.flag('told', true); g.flag('rolls', 'unlisted'); g.give('namestone'); rep(g, 40, 40, 40); g.befriend('tamsin', 3); g.S.data.quests.rolls = { stage: 'held', done: true }; },
    shunned(g) { g.S.data.ending = 'break'; g.flag('told', false); g.flag('rolls', 'saltmarket'); rep(g, -30, -30, -30); g.S.data.quests.rolls = { stage: 'held', done: true }; } },
  hold: { friends(g) { stock(g); rep(g, 40, 40, 40); for (const k of ['joss', 'tamsin', 'kes']) g.befriend(k, 3); }, stranger(g) { stock(g); rep(g, 0, 0, 0); } },
  slip: { rung(g) { g.S.data.ending = 'ring'; }, broken(g) { g.S.data.ending = 'break'; } },
  mule: { told(g) { g.S.data.quests.salt = { stage: 'tell', done: true }; g.flag('perrin', 'told'); }, lied(g) { g.S.data.quests.salt = { stage: 'tell', done: true }; g.flag('perrin', 'lied'); } },
  undercroft: { notes(g) { g.tone('ember'); g.tone('stillness'); g.flag('metAnsel', true); } },
  well: { still(g) { g.tone('stillness'); } },
};
