// Where the content test starts each quest from, so that every condition is met by somebody. Not used by the game.
const rep = (g, h, s, u) => { g.S.data.rep = { harrowmere: h, saltmarket: s, unlisted: u }; };
export default {
  rolls: { rung(g) { g.S.data.ending = 'ring'; g.flag('told', true); }, broken(g) { g.S.data.ending = 'break'; g.flag('told', false); } },
  thornwake: {
    loved(g) { g.S.data.ending = 'ring'; g.flag('told', true); g.flag('rolls', 'unlisted'); g.give('namestone'); rep(g, 40, 40, 40); g.befriend('tamsin', 3); g.S.data.quests.rolls = { stage: 'held', done: true }; },
    shunned(g) { g.S.data.ending = 'break'; g.flag('told', false); g.flag('rolls', 'saltmarket'); rep(g, -30, -30, -30); g.S.data.quests.rolls = { stage: 'held', done: true }; } },
};
