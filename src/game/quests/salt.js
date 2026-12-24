// Maud Ferrow wants her salt back, and mentions her nephew second.
const I = 'isaura';
export default { id: 'salt', title: 'Nine Stone of Salt', kind: 'side', giver: 'maud', first: 'cart', stages: {
    cart: { line: 'Look for the salt cart at the end of the east road.', at: 'cart', foes: { kind: 'hound', n: 3, at: [778, 95], r: 11 }, clear: 'look', log: 'Maud Ferrow\'s nephew Perrin took the salt cart east eleven days ago. She would like the salt. She mentions Perrin second.' },
    look: { line: 'Search the cart.', at: 'cart', touch: { label: 'Search the cart', talk: 'cart' }, log: 'The cart is here. So were the hounds.' },
    tell: { line: 'Bring word to Maud Ferrow.', at: 'maud', log: 'No blood on the boards, no salt, no mule. A note under the tailboard. Perrin sold the lot and asks, politely, to be dead.' }
  }, outcomes: { told: g => g.flags.perrin === 'told', lied: g => g.flags.perrin === 'lied' },
  talk: {
    maud: { start: g => g.stage('salt') === 'tell' && !g.done('salt') ? 'tell' : null, topics: [{ t: 'What happened to the salt?', to: 'salt', if: g => !g.started('salt') }, { t: 'Which road did Perrin take?', to: 'wait', if: g => g.active('salt') }], nodes: {
    salt: { say: [['maud', 'Nine stone of it, good grey, gone up the east road with my sister\'s boy eleven days back. Nine stone! You could cure a horse. And Perrin, of course. He\'s only thin, he\'d not last eleven days on what I packed him.']], pick: [
      { t: 'I will look for him.', do: g => g.start('salt') }, { t: 'I have enough to carry.' }] },
    wait: { say: [['maud', 'East road, right to the end, where it gives up. Take a scarf. Did you want anything while you\'re stood there?']], pick: [{ t: 'Show me what you have.', do: g => g.trade('maud') }, { t: 'No.' }] },
    tell: { say: [['maud', 'You\'ve a face like a cold oven. Go on. Was it him, or was it only the salt?']], pick: [
      { t: 'He sold it and ran. He is alive.', to: 'told' }, { t: 'The hounds had him. It was quick.', to: 'lied' }] },
    told: { say: [['maud', 'Sold it. For how much?'], ['', 'You give her the note. She reads it, folds it small, and puts it in the tin with the good cinnamon.'], ['maud', 'Kept the mule, though. He was always soft about that mule. Here. No, take it, I priced it in when I thought I\'d be buying a coffin.']], do: g => { g.flag('perrin', 'told'); g.S.take('perrinnote'); g.S.pay(45); g.S.give('lampglass'); g.finish('salt'); } },
    lied: { say: [['maud', 'Quick. Well. That\'s what people say, isn\'t it, and I\'ve said it myself.'], ['maud', 'I\'ll put his plate up. No, I won\'t, I\'ll leave it. You\'ll have something for your trouble. He\'d a coat on order from Callow, it\'s paid for. It would only sit.']], do: g => { g.flag('perrin', 'lied'); g.S.pay(30); g.S.give('hidecoat'); g.finish('salt'); } },
    } },
    cart: { start: () => 'a', nodes: {
    a: { say: [['', 'A salt cart, tipped to the axle. The traces are unbuckled, not broken. The boards are swept clean.'], ['', 'Under the tailboard, where an aunt would look, there is a note.'], [I, '"Sold the salt. Kept the mule. Tell her the hounds had me."']], do: g => { g.S.give('perrinnote'); g.to('salt', 'tell'); } },
    } },
  },
  close: g => g.flags.perrin && (g.flags.perrin === 'told' ? 'In spring a mule came down the east road by itself with a stone of salt on either side. Maud Ferrow has not mentioned it to anybody, at length.' : 'Maud Ferrow sets two plates. She says it is habit.'),
};
