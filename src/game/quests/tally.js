// Wick has run out of stick to count on.
const I = 'isaura';
export default { id: 'tally', title: 'The Tally Stick', kind: 'side', giver: 'wick', first: 'farm', stages: {
    farm: { line: 'Go to Oxbow Farm, on the west road.', at: 'farm', touch: { label: 'Approach the doorway', talk: 'dannel' }, log: 'Wick and a brother called Dannel cut a tally stick between them, half each. Dannel went home to Oxbow Farm for the other half. The west road has been under water since.' },
    back: { line: 'Return to Wick.', at: 'wick', log: 'Dannel was still at the farm, counting. The stick is in your coat.' }
  }, outcomes: { told: g => g.flags.wick === 'told', kept: g => g.flags.wick === 'kept' },
  talk: {
    wick: { start: g => g.stage('tally') === 'back' && !g.done('tally') ? 'back' : null, topics: [{ t: 'What are you counting?', to: 'stick', if: g => !g.started('tally') }, { t: 'Tell me about the farm.', to: 'wait', if: g => g.active('tally') }], nodes: {
    stick: { say: [['wick', 'Days. Dannel has the other half of the stick. He went home to Oxbow for it because we forgot. He said ten days at the most.'], [I, 'How many is it now?'], ['wick', 'I ran out of stick.']], pick: [{ t: 'I will go to Oxbow and look.', do: g => g.start('tally') }, { t: 'I cannot promise anything.' }] },
    wait: { say: [['wick', 'It\'s the farm with no door. It had one.']] },
    back: { say: [['wick', 'You\'ve got it. You\'ve got the stick.'], ['wick', 'It fits. See? Is he coming after?']], pick: [
      { t: 'No, Wick. He died at the farm.', to: 'told' }, { t: 'He has gone further on. He sent you this.', to: 'kept' }] },
    told: { say: g => [['wick', '...Was he by himself?'], [I, g.flags.dannel === 'soft' ? 'Not at the end.' : 'I was there. It was fast.'], ['wick', 'You keep it. It\'s finished. You don\'t have to do the notches any more when it\'s finished.']], do: g => { g.flag('wick', 'told'); g.S.give('tallystick'); g.finish('tally'); } },
    kept: { say: [['wick', 'Further on where?'], [I, 'South, I think.'], ['wick', 'Then I\'ll need a new stick. You have the old one. So you don\'t lose count.']], do: g => { g.flag('wick', 'kept'); g.S.give('tallystick'); g.finish('tally'); } },
    } },
    dannel: { start: () => 'a', nodes: {
    a: { say: [['', 'The husk by the doorframe does not turn round. It is cutting a notch in the post with a thumbnail, and then another, and then another. Half a stick is pushed through its belt.']], pick: [
      { t: 'Sound the Toll, softly, and let it finish.', to: 'soft' }, { t: 'Use the axe.', to: 'hard' }] },
    soft: { say: [['', 'You ring it as low as the bell will go. The hand stops. It puts its forehead against the post, the way a boy does when it is his turn to count and the others are hiding.'], ['', 'After that it is only reeds, and a coat.']], do: g => { g.flag('dannel', 'soft'); g.S.xp(40); g.to('tally', 'back'); } },
    hard: { say: [['', 'It is over at once. You take the stick, and cut the last notch yourself.']], do: g => { g.flag('dannel', 'axe'); g.S.xp(40); g.to('tally', 'back'); } },
    } },
  },
  close: g => g.flags.wick && (g.flags.wick === 'told' ? 'Wick planted half a stick by the west road. It was sallow wood, and it took.' : 'Wick is on the fourth stick, and asks everyone who comes up from the south.'),
};
