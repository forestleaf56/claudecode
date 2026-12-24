// Hob Arle keeps three lamps for a boat nineteen years out.
import { places } from '../story.js';
const I = 'isaura', seen = (g, on) => { const i = g.touching(); g.flag('lamp' + i, on); g.sfx(on ? 'light' : 'snuff'); g.mark(); };
export default { id: 'lamps', title: 'A Light for the Marigold', kind: 'side', giver: 'hob', first: 'see', stages: {
    see: { line: 'See to the three lamps of the Low Reach.', at: 'next', touches: places.lamps.map((at, i) => ({ id: i, at, label: 'See to the lamp', talk: 'lamp' })), then: 'hob', log: 'Hob Arle has kept three lamps burning for a boat called the Marigold, nineteen years out. His knees are done. He asks you to see to the lamps. He does not say which way.' },
    hob: { line: 'Return to Hob Arle.', at: 'hob', log: 'All three lamps are seen to.' }
  }, outcomes: { lit: g => g.flags.lamps === 'lit', dark: g => g.flags.lamps === 'dark' },
  talk: {
    hob: { start: g => g.stage('lamps') === 'hob' && !g.done('lamps') ? 'back' : null, topics: [{ t: 'Do the lamps need seeing to?', to: 'ask', if: g => !g.started('lamps') }, { t: 'Where are the lamps, again?', to: 'wait', if: g => g.active('lamps') }], nodes: {
    ask: { say: [['hob', 'There\'s three, down the Low Reach, and my knees have retired without me. If you were going that way, you might see to them.'], [I, 'Light them, or put them out?'], ['hob', 'I said see to them.']], pick: [{ t: 'I will see to them.', do: g => g.start('lamps') }, { t: 'Not tonight.' }] },
    wait: { say: [['hob', 'One by the south road, one on the flat, one near the water. You can\'t miss them. That\'s the notion of them.']] },
    back: { say: [['hob', 'I watched from the step.']], to: 'verdict' },
    verdict: { say: g => g.lampsLit() >= 2 ? [['hob', 'All that light. You could read by it, if you\'d a book, and somebody.'], ['hob', 'Another winter, then. I\'d got used to thinking you might not. Take this. The oil\'s good.']] : [['hob', 'Dark, isn\'t it? There\'s stars down there. I\'d not seen them in the water since she went.'], ['hob', 'I believe I\'ll go in to bed. Take this. I shan\'t want it.']], do: g => { g.flag('lamps', g.lampsLit() >= 2 ? 'lit' : 'dark'); g.S.pay(35); g.S.give('belldrops', 2); g.finish('lamps'); } },
    } },
    lamp: { start: () => 'a', nodes: {
    a: { say: [['', 'The flame is down to a blue bead. There is oil in the can beneath, and a snuffer on a chain. Somebody has scratched a small boat into the glass.']], pick: [
      { t: 'Fill it and trim the wick.', do: g => seen(g, true) }, { t: 'Put it out.', do: g => seen(g, false) }, { t: 'Leave it for now.' }] },
    } },
  },
  close: g => g.flags.lamps && (g.flags.lamps === 'lit' ? 'Three lamps burn in the Low Reach. No boat has come in by them. Several people have.' : 'The Low Reach is dark now, and Hob Arle sleeps through it.'),
};
