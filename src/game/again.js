// The Second Ringing. The story starts over; the warden does not. What she is, owns, has mended, raised, read and learned stays with her.
// Everybody else has forgotten, except in the way that one forgets a tune.
const KEEP = /^(hold|gate$|temper$|sticks$|rookeryTold$|met-)/;
/** The data of a finished game, turned back to its first evening. Changes nothing in what it is given. */
export function ringAgain(d, fresh, items) {
  const n = { ...fresh }; for (const k of ['level', 'xp', 'points', 'coin', 'skills', 'practice', 'equip', 'tones', 'found', 'kills', 'played', 'bells', 'hunts', 'hunt', 'board', 'bestiary', 'finds', 'nine', 'runes', 'difficulty', 'brews', 'mixes', 'belt', 'hand']) n[k] = d[k] ?? fresh[k];
  n.items = Object.fromEntries(Object.entries(d.items).filter(([k]) => items[k] && items[k].kind !== 'quest')); n.flags = Object.fromEntries(Object.entries(d.flags).filter(([k]) => KEEP.test(k)));
  for (const k in n.equip) if (n.equip[k] && !n.items[n.equip[k]]) n.equip = { ...n.equip, [k]: null };
  if (d.quests.hold?.done) n.quests = { hold: d.quests.hold }; n.cycle = (d.cycle ?? 0) + 1; return n;
}
// Asked of anybody whom she met the last time.
export const before = {
  edda: [['edda', 'I have your name in the ledger. I have it here twice. The second is in my writing, and I have not written it yet.'], ['edda', 'I expect that there is a reason. I generally find that I am it.']],
  maud: [['maud', 'Have we? I\'ve a coat put by for you. I\'d put it by before you came in. Now why would I do that? It\'s got your elbows in it.']],
  tamsin: [['tamsin', 'You sat down in the dry bit. Nobody finds the dry bit. It took me a year to find the dry bit.']],
  joss: [['joss', 'I know that axe.'], ['', 'He looks at the place where he has not yet put his mark.'], ['joss', 'No. I don\'t.']],
  wick: [['wick', 'I dreamed you. You had bigger boots. You said that you\'d be right back, and then you were.']],
  hob: [['hob', 'Everything\'s been before, at my age. I thought that I heard an oar last night. I thought, oh, this is the one where she comes in. Then I thought, which one?']],
  luth: [['luth', 'Did you ring her the last time, or did you break her? No, don\'t tell me. I\'ve been sitting here with both of them, and they get on quite well.']],
  averil: [['averil', 'I had a paper drawn up to pay you, and could not think for what. I have kept it. It is made out for the correct amount.']],
  quill: [['quill', 'You are down for Thursday. You are also down for a Thursday that I cannot find.'], ['quill', 'I dislike it very much. Please do not do whatever it is again.']],
  dorrit: [['dorrit', 'What? Before? Bells are always before! You only hear it once it\'s left!']],
  stile: [['stile', 'You\'ve a way of sitting down as if you\'d already lost to me. Or I to you. It\'s nine sticks, there\'s only so many ways it goes.']],
  kes: [['kes', 'You didn\'t step on it.'], ['isaura', 'On what?'], ['kes', 'The loose board. Everybody steps on it, the first time.']],
  ansel: [['ansel', 'I have a feeling of having told you something important. If I did, then please forget it. If I did not, then I am about to.']],
  ines: [['ines', 'You have a scar that I sewed. That is my knot, nobody else is so vain about it. When did I sew that?']],
  gudra: [['gudra', 'Water\'s been round before. All of it. It goes up, and comes down as rain, and it\'s the same water. I don\'t see why you shouldn\'t.']],
  tobit: [['tobit', 'I\'ve been awake for so long that I think I\'ve gone round. Is this the first time, or is it the one where I get some sleep?']],
  linnet: [['linnet', 'There\'s a window I did, or I\'ve got to do, and you\'re in it. You\'re at the front, holding something up. I\'ve got the pane cut. I don\'t know what for.']],
  pym: [['pym', 'My first reading this morning was in the book already. In ink. To two places. I have checked it, and it is correct, and I have had to have a lie-down.']],
  drey: [['drey', 'I was going to tell you something, and I had the feeling that you had been very decent about it.'], ['drey', 'I shall tell you anyway. I do not think I should be let off because you remember.']],
};
