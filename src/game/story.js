// What the Water Keeps: quests and spoken lines of the Sallow Reach. Original to Thornwake.
// Stage: { line: caption, log: journal text, at: [x,z] | place | npc id, foes?, clear?: next stage once foes fall }
// Node: { say: [[speaker, text], ...], pick?: [{ t, to?, if?, do? }], to?, do? }. Speaker '' is narration.
export const places = {
  landing: [97, 250], farBank: [14, 268], belfry: [-255, 427], bell: [-292, 404], weir: [-66, -154], thrush: [-64, -152],
  shrine: [330, -560], cart: [786, 93], farm: [-567, 247], lampkeeper: [141, 703], lamps: [[207, 927], [16, 796], [-43, 691]],
};
// Ground the story needs open. Vegetation can keep trees and shrubs out of these: [x, z, radius].
export const clearings = [[-62, -152, 14], [-40, -136, 6], [262, -199, 6], [786, 93, 9], [-567, 247, 9], [-255, 427, 12], [207, 927, 7]];
export const waypoints = [
  { id: 'harrowmere', name: 'Harrowmere', at: [134, 204] }, { id: 'belfry', name: 'The Sunken Belfry', at: [-254, 386] },
  { id: 'weir', name: 'Thrush Weir', at: [-40, -136] }, { id: 'northroad', name: 'Birch Gate', at: [262, -199] },
  { id: 'shrine', name: 'Crag Shrine', at: [318, -536] }, { id: 'eastroad', name: 'Salt Road End', at: [750, 100] },
  { id: 'west', name: 'Oxbow Farm', at: [-528, 268] }, { id: 'south', name: 'Low Reach', at: [156, 690] },
];
export const quests = {
  main: { title: 'What the Water Keeps', kind: 'main', first: 'reeve', stages: {
    reeve: { line: 'Speak with the reeve of Harrowmere.', at: 'edda', log: 'A letter reached the wardens in autumn, unsigned and in a clerk\'s hand. A bell is ringing in the Sallow Reach where there is no bell. Harrowmere keeps a reeve. Start there.' },
    ferry: { line: 'Find the ferrywoman at the landing.', at: 'tamsin', log: 'Edda Pell says the bell rings from the drowned parish west of the river, and that the dead walk to it. Tamsin Reck runs the ferry. She has seen more than the reeve would like.' },
    landing: { line: 'Clear the landing.', at: [102, 262], foes: { kind: 'husk', n: 3, at: [105, 266], r: 7 }, clear: 'ferry2', log: 'Husks have come up at the landing: the drowned, bound round with reed. Tamsin will not take a boat out with them behind her.' },
    ferry2: { line: 'Speak with Tamsin.', at: 'tamsin', log: 'The landing is quiet. Tamsin owes a crossing.' },
    belfry: { line: 'Cross the river to the Sunken Belfry.', at: 'belfry', foes: { kind: 'husk', n: 4, at: [-256, 427], r: 8 }, clear: 'marrow', log: 'The belfry of Nether Sallow still stands, up to its knees in the fen. The ringing comes from there.' },
    marrow: { line: 'Look at the bell.', at: 'bell', log: 'The husks have stopped. The bell has not.' },
    weir: { line: 'Follow the river north to Thrush Weir.', at: 'weir', foes: { kind: 'hound', n: 3, at: [-52, -148], r: 10 }, clear: 'thrush', log: 'Three bells once told the river where to stop: Marrow at the belfry, Thrush at the weir, Candle on the crag. Marrow\'s clapper has been sawn out. If Thrush still hangs, it may say when.' },
    thrush: { line: 'Wake the bell called Thrush.', at: 'thrush', log: 'Gale-hounds had made a den under the weir bell. It hangs whole, and nobody has rung it in forty years.' },
    shrine: { line: 'Climb to the Crag Shrine.', at: 'luth', log: 'A wreath at the weir, this year\'s, tied with a priest\'s knot. Somebody at the Crag Shrine has been leaving them.' },
    reeve2: { line: 'Take the clapper back to the reeve.', at: 'edda', log: 'In the flood year Harrowmere had grey-lung on its doorstep and one bridge between it and the sick. Four people went to the belfry with a saw. Brother Luth held the light. He says Edda Pell should tell the rest.' },
    stag: { line: 'Return to the belfry.', at: 'belfry', foes: { kind: 'stag', n: 1, at: [-259, 425], r: 1 }, clear: 'choice', log: 'The clapper can be hung again. Something has come to stand over the bell in the meantime: a mire-stag, with bell-rope in its antlers.' },
    choice: { line: 'Decide what the bell is for.', at: 'bell', log: 'Ring Marrow, and the water goes back where it was turned from: the drowned lie down, and Harrowmere\'s low half goes under. Break it, and the dead stop where they stand, nameless, and nobody living loses a doorstep.' },
    after: { line: '', log: 'It is done. The Reach is quieter, one way or the other.' } } },
  salt: { title: 'Nine Stone of Salt', kind: 'side', first: 'cart', stages: {
    cart: { line: 'Look for the salt cart at the end of the east road.', at: 'cart', foes: { kind: 'hound', n: 3, at: [778, 95], r: 11 }, clear: 'look', log: 'Maud Ferrow\'s nephew Perrin took the salt cart east eleven days ago. She would like the salt. She mentions Perrin second.' },
    look: { line: 'Search the cart.', at: 'cart', log: 'The cart is here. So were the hounds.' },
    tell: { line: 'Bring word to Maud Ferrow.', at: 'maud', log: 'No blood on the boards, no salt, no mule. A note under the tailboard. Perrin sold the lot and asks, politely, to be dead.' } } },
  tally: { title: 'The Tally Stick', kind: 'side', first: 'farm', stages: {
    farm: { line: 'Go to Oxbow Farm, on the west road.', at: 'farm', log: 'Wick and a brother called Dannel cut a tally stick between them, half each. Dannel went home to Oxbow Farm for the other half. The west road has been under water since.' },
    back: { line: 'Return to Wick.', at: 'wick', log: 'Dannel was still at the farm, counting. The stick is in your coat.' } } },
  lamps: { title: 'A Light for the Marigold', kind: 'side', first: 'see', stages: {
    see: { line: 'See to the three lamps of the Low Reach.', at: 'nextlamp', log: 'Hob Arle has kept three lamps burning for a boat called the Marigold, nineteen years out. His knees are done. He asks you to see to the lamps. He does not say which way.' },
    hob: { line: 'Return to Hob Arle.', at: 'hob', log: 'All three lamps are seen to.' } } },
};
const I = 'isaura';
export const talk = {
  edda: { start: g => {
    const s = g.stage('main'); if (g.S.data.ending) return g.S.data.ending === 'ring' ? 'afterRing' : 'afterBreak';
    return s === 'reeve' ? 'open' : s === 'reeve2' ? 'truth' : ['stag', 'choice'].includes(s) ? 'waiting' : 'busy';
  }, nodes: {
    open: { say: [['edda', 'You are the warden. You are also four weeks later than the letter allowed for.'], [I, 'The letter had no name on it.'], ['edda', 'No. It had a stamp, and the stamp cost two clips. Sit, or do not.']], pick: [
      { t: 'Tell me about the bell.', to: 'bell' }, { t: 'You did not write it.', to: 'letter' }, { t: 'What does the work pay?', to: 'pay' }] },
    letter: { say: [['edda', 'I did not. If I learn who did, I shall deduct the stamp.'], ['edda', 'You are here now, and the road was not free. Ask me something useful.']], pick: [{ t: 'The bell, then.', to: 'bell' }, { t: 'What does the work pay?', to: 'pay' }] },
    pay: { say: [['edda', 'Sixty clips. Thirty of them exist at present.'], [I, 'And the other thirty?'], ['edda', 'Would depend on there being a harvest, and therefore on you.']], pick: [{ t: 'Tell me about the bell.', to: 'bell' }] },
    bell: { say: [['edda', 'West of the river there was a parish, Nether Sallow. The flood took it. Forty years this winter. Item: one church, one belfry, one bell.'], ['edda', 'Since harvest the bell rings at night. Since the bell, the drowned get up. We have lost two men, eleven sheep and the use of the west road.']], pick: [
      { t: 'How many drowned with the parish?', to: 'count' }, { t: 'A bell under water does not ring.', to: 'wet' }] },
    count: { say: [['edda', 'I would have to look it up.'], [I, 'You had the sheep by heart.'], ['edda', 'The sheep were this year.']], do: g => g.flag('askedCount', true), to: 'go' },
    wet: { say: [['edda', 'So I have told people. They continue to hear it.']], to: 'go' },
    go: { say: [['edda', 'Tamsin Reck keeps the ferry. She will be rude to you; it is not personal. Make it stop, warden. I do not need to be told how.']], do: g => { g.S.pay(30); g.to('main', 'ferry'); } },
    busy: { say: [['edda', 'You have a task and I have a ledger. Neither of us is getting shorter.']] },
    waiting: { say: [['edda', 'You know where it is. I have nothing to add to the account.']] },
    truth: { say: [['edda', 'Is it done?'], ['', 'You put the clapper on her ledger. It leaves a ring of wet on the page.'], ['edda', 'Ah.'], ['edda', 'That was my father\'s saw. It was never any good after.']], pick: [
      { t: 'Luth told me about the grey-lung.', to: 'why' }, { t: 'Say what you did.', to: 'say' }] },
    say: { say: [['edda', 'I was nineteen. I held the ladder.'], ['edda', 'Without Marrow the river would turn west. We knew that. We told them to be out by the Friday. We told one man, across the water, in a wind.']], to: 'why' },
    why: { say: [['edda', 'They had nine dead in a week and they were coming over the bridge to us with their children in barrows. We had sixty here, and no sickness.'], ['edda', 'I have done that sum every night since. It comes out the same. I do not find that helps.']], pick: [
      { t: 'One hundred and twelve. I took a rubbing.', to: 'names', if: g => g.S.count('namestone') }, { t: 'And the bell now?', to: 'now' }] },
    names: { say: [['', 'She reads the cloth from the top. She does not skip.'], ['edda', 'Orla Venn. Was that...'], [I, 'It is a common name.'], ['edda', 'Yes. It was a common sort of place.']], do: g => g.flag('names', true), to: 'now' },
    now: { say: [['edda', 'You are a warden. You can hang that thing and ring it properly, and the water will go back to the bed it had. This side. The quay, the lower lane, the barley. Forty roofs.'], ['edda', 'Or you can put an axe through the bell. Then there is nothing for them to get up for. Nor anything to call them by.']], pick: [
      { t: 'Harrowmere should hear this from you.', to: 'told' }, { t: 'I will keep it between us.', to: 'kept' }] },
    told: { say: [['edda', '...Yes. I had rather hoped you would be a worse sort of person.'], ['edda', 'I will ring the meeting-pan at dusk. Go and do whichever it is. I would rather not know beforehand.']], do: g => { g.flag('told', true); g.to('main', 'stag'); } },
    kept: { say: [['edda', 'That is a kindness, I think. I am out of practice at telling.'], ['edda', 'Go on, then. Before I make it into a sum.']], do: g => { g.flag('told', false); g.to('main', 'stag'); } },
    afterRing: { say: [['edda', 'Forty roofs, I said. It was thirty-one. I had allowed for a worse tide.'], ['edda', 'We are building on the hill. I have put a bell-post in the plan. It was not costed.']] },
    afterBreak: { say: [['edda', 'Quiet nights. People say how well they sleep.'], ['edda', 'I have begun writing the names down, from memory. I have fourteen.']] },
  } },
  tamsin: { start: g => { const s = g.stage('main'); if (g.S.data.ending) return 'after'; return s === 'ferry' ? 'open' : s === 'ferry2' ? 'cross' : s === 'landing' ? 'fight' : s === 'reeve' ? 'early' : 'idle'; }, nodes: {
    early: { say: [['tamsin', 'Boat\'s shut. See the reeve.']] },
    open: { say: [['tamsin', 'No.'], [I, 'I have not asked yet.'], ['tamsin', 'You want the belfry. Everyone with an axe wants the belfry. Then I\'ve an empty boat and a wet seat.']], pick: [
      { t: 'What have you seen over there?', to: 'seen' }, { t: 'I will pay for the seat.', to: 'seat' }] },
    seen: { say: [['tamsin', 'Lights, low down. Folk walking home from church. Same dozen, same path, every night.'], ['tamsin', 'One waves. I don\'t wave back.']], to: 'up' },
    seat: { say: [['tamsin', 'Dead ones always say that.']], to: 'up' },
    up: { say: [['', 'Up the bank, something steps out of the reeds, and then two more.'], ['tamsin', 'That\'s this side. They\'ve not come this side before.'], ['tamsin', 'Well? You brought the axe.']], do: g => g.to('main', 'landing') },
    fight: { say: [['tamsin', 'Less talk. Behind you.']] },
    cross: { say: [['tamsin', 'Right. You\'re not all cloak, then.'], ['tamsin', 'The one on the left was Peter Ashlar. Mended my gran\'s roof. Before.'], ['tamsin', 'I\'ll take you over. Any hour. No charge. Don\'t thank me, it makes me want to charge.']], pick: [
      { t: 'Did you write to the wardens?', to: 'wrote' }, { t: 'Take me across.', do: g => { g.to('main', 'belfry'); g.ferry('west'); } }, { t: 'I will find my own way.', do: g => g.to('main', 'belfry') }] },
    wrote: { say: [['tamsin', 'Can\'t write.'], ['tamsin', '...Paid someone who can. Two clips for the stamp. Robbery.']], do: g => g.flag('letter', true), pick: [{ t: 'Take me across.', do: g => { g.to('main', 'belfry'); g.ferry('west'); } }, { t: 'I will walk.', do: g => g.to('main', 'belfry') }] },
    idle: { say: [['tamsin', 'Over?']], pick: [{ t: 'Take me across.', do: g => g.ferry('west') }, { t: 'Not now.' }] },
    after: { say: g => g.S.data.ending === 'ring' ? [['tamsin', 'Went past there last night. No lights.'], ['tamsin', 'I waved. Felt stupid.']] : [['tamsin', 'Just reeds now.'], ['tamsin', 'Keep looking for the one that waved.']], pick: [{ t: 'Take me across.', do: g => g.ferry('west') }, { t: 'Look after yourself, Tamsin.' }] },
  } },
  luth: { start: g => { const s = g.stage('main'); if (g.S.data.ending) return g.S.data.ending; return s === 'shrine' ? 'open' : 'idle'; }, nodes: {
    idle: { say: [['luth', 'Isn\'t it a long way to come for a view? Stay as long as you like. The wind does most of the talking.']] },
    open: { say: [['luth', 'Did you ring her? Thrush? I heard it from here, and I thought, well, is that my age or is that a bell?'], [I, 'You leave the wreaths.'], ['luth', 'Wouldn\'t you?']], pick: [
      { t: 'I found this in the belfry.', to: 'clapper' }, { t: 'Who were you to Nether Sallow?', to: 'who' }] },
    who: { say: [['luth', 'Their priest. Eight months. Can you be a shepherd for eight months? I kept bees longer.']], to: 'clapper' },
    clapper: { say: [['', 'He looks at the sawn end for some time, and does not touch it.'], ['luth', 'Four of us. There was a saw, and a ladder, and a jug. I held the light. I\'ve wondered since whether that is better or worse than the saw.'], ['luth', 'There was sickness over there. Did they tell you? They will. It\'s true. It\'s what makes it hard to hold.']], pick: [
      { t: 'You let them drown.', to: 'yes' }, { t: 'Why did you stay up here?', to: 'stay' }] },
    yes: { say: [['luth', 'Yes.'], ['luth', 'I\'ve tried it with more words. It doesn\'t improve.']], to: 'candle' },
    stay: { say: [['luth', 'Is there anywhere else you can see both banks from?']], to: 'candle' },
    candle: { say: [['luth', 'Marrow has no tongue and she rings regardless. What do you call that? I call it being asked a question.'], ['luth', 'Take Candle\'s note with you. She was always the warm one. And take that iron back to Edda Pell. She had the ladder. Let her tell you the rest; hasn\'t she been waiting to be asked longer than I have?']], do: g => { g.tone('ember'); g.to('main', 'reeve2'); } },
    ring: { say: [['luth', 'So that\'s what an evening sounds like. Did you know I\'d forgotten?']] },
    break: { say: [['luth', 'Do you hear that? No. Nor do I. I keep listening for it, isn\'t that odd?']] },
  } },
  maud: { start: g => { const s = g.stage('salt'); return s === 'tell' ? 'tell' : g.done('salt') ? 'shop' : s ? 'wait' : 'open'; }, nodes: {
    open: { say: [['maud', 'Now you\'re somebody who eats out of a pocket, I can always tell. Herbs, salt, string. Well, not salt. Don\'t start me on the salt.']], pick: [
      { t: 'What happened to the salt?', to: 'salt' }, { t: 'Show me what you have.', do: g => g.trade('maud') }, { t: 'Another time.' }] },
    salt: { say: [['maud', 'Nine stone of it, good grey, gone up the east road with my sister\'s boy eleven days back. Nine stone! You could cure a horse. And Perrin, of course. He\'s only thin, he\'d not last eleven days on what I packed him.']], pick: [
      { t: 'I will look for him.', do: g => g.start('salt') }, { t: 'I have enough to carry.' }] },
    wait: { say: [['maud', 'East road, right to the end, where it gives up. Take a scarf. Did you want anything while you\'re stood there?']], pick: [{ t: 'Show me what you have.', do: g => g.trade('maud') }, { t: 'No.' }] },
    tell: { say: [['maud', 'You\'ve a face like a cold oven. Go on. Was it him, or was it only the salt?']], pick: [
      { t: 'He sold it and ran. He is alive.', to: 'told' }, { t: 'The hounds had him. It was quick.', to: 'lied' }] },
    told: { say: [['maud', 'Sold it. For how much?'], ['', 'You give her the note. She reads it, folds it small, and puts it in the tin with the good cinnamon.'], ['maud', 'Kept the mule, though. He was always soft about that mule. Here. No, take it, I priced it in when I thought I\'d be buying a coffin.']], do: g => { g.flag('perrin', 'told'); g.S.take('perrinnote'); g.S.pay(45); g.S.give('lampglass'); g.finish('salt'); } },
    lied: { say: [['maud', 'Quick. Well. That\'s what people say, isn\'t it, and I\'ve said it myself.'], ['maud', 'I\'ll put his plate up. No, I won\'t, I\'ll leave it. You\'ll have something for your trouble. He\'d a coat on order from Callow, it\'s paid for. It would only sit.']], do: g => { g.flag('perrin', 'lied'); g.S.pay(30); g.S.give('hidecoat'); g.finish('salt'); } },
    shop: { say: [['maud', 'Mind the step, it\'s damp. Everything\'s damp. What\'ll it be?']], pick: [{ t: 'Show me what you have.', do: g => g.trade('maud') }, { t: 'Only passing.' }] },
  } },
  joss: { start: g => g.flags.metJoss ? 'shop' : 'open', nodes: {
    open: { say: [['joss', 'Axe.'], ['', 'He holds out a hand for it, turns it over once, and gives it back.'], ['joss', 'It\'ll do. I do better.']], do: g => g.flag('metJoss', true), pick: [{ t: 'Show me.', do: g => g.trade('joss') }, { t: 'What would you make from a mire-stag\'s tine?', to: 'tine' }, { t: 'Not today.' }] },
    tine: { say: [['joss', 'Something I\'d want to see come back.']], pick: [{ t: 'Show me what you have.', do: g => g.trade('joss') }, { t: 'I will remember that.' }] },
    shop: { say: [['joss', 'Warden.']], pick: [{ t: 'Show me what you have.', do: g => g.trade('joss') }, { t: 'You are quiet today.', to: 'quiet' }, { t: 'Nothing.' }] },
    quiet: { say: [['joss', 'Yes.']], pick: [{ t: 'Show me what you have.', do: g => g.trade('joss') }, { t: 'Good talk.' }] },
  } },
  wick: { start: g => { const s = g.stage('tally'); return s === 'back' ? 'back' : g.done('tally') ? 'after' : s ? 'wait' : 'open'; }, nodes: {
    open: { say: [['wick', 'Are you a real warden? You can say no.'], [I, 'I am.'], ['wick', 'What\'s the most things you\'ve ever counted?']], pick: [{ t: 'Nine hundred and six geese.', to: 'geese' }, { t: 'What are you counting?', to: 'stick' }, { t: 'I have to go.' }] },
    geese: { say: [['wick', 'That\'s a good amount.']], to: 'stick' },
    stick: { say: [['wick', 'Days. Dannel has the other half of the stick. He went home to Oxbow for it because we forgot. He said ten days at the most.'], [I, 'How many is it now?'], ['wick', 'I ran out of stick.']], pick: [{ t: 'I will go to Oxbow and look.', do: g => g.start('tally') }, { t: 'I cannot promise anything.' }] },
    wait: { say: [['wick', 'It\'s the farm with no door. It had one.']] },
    back: { say: [['wick', 'You\'ve got it. You\'ve got the stick.'], ['wick', 'It fits. See? Is he coming after?']], pick: [
      { t: 'No, Wick. He died at the farm.', to: 'told' }, { t: 'He has gone further on. He sent you this.', to: 'kept' }] },
    told: { say: g => [['wick', '...Was he by himself?'], [I, g.flags.dannel === 'soft' ? 'Not at the end.' : 'I was there. It was fast.'], ['wick', 'You keep it. It\'s finished. You don\'t have to do the notches any more when it\'s finished.']], do: g => { g.flag('wick', 'told'); g.S.give('tallystick'); g.finish('tally'); } },
    kept: { say: [['wick', 'Further on where?'], [I, 'South, I think.'], ['wick', 'Then I\'ll need a new stick. You have the old one. So you don\'t lose count.']], do: g => { g.flag('wick', 'kept'); g.S.give('tallystick'); g.finish('tally'); } },
    after: { say: g => g.flags.wick === 'told' ? [['wick', 'I\'m counting swallows now. They come back, so you have to do it twice.']] : [['wick', 'Forty-one. It\'s a long way south, isn\'t it?']] },
  } },
  hob: { start: g => { const s = g.stage('lamps'); return s === 'hob' ? 'back' : g.done('lamps') ? 'after' : s ? 'wait' : 'open'; }, nodes: {
    open: { say: [['hob', 'Evening. Is it evening? She\'ll be glad of a clear one.'], [I, 'Who will?'], ['hob', 'The Marigold. Six hands and my wife. Out for eel, nineteen years come spring. She draws very little, so she might come in anywhere. Hence the lamps.']], pick: [
      { t: 'Nineteen years, Hob.', to: 'years' }, { t: 'Do the lamps need seeing to?', to: 'ask' }, { t: 'I hope she comes in.' }] },
    years: { say: [['hob', 'I can count, thank you. I counted oil.']], to: 'ask' },
    ask: { say: [['hob', 'There\'s three, down the Low Reach, and my knees have retired without me. If you were going that way, you might see to them.'], [I, 'Light them, or put them out?'], ['hob', 'I said see to them.']], pick: [{ t: 'I will see to them.', do: g => g.start('lamps') }, { t: 'Not tonight.' }] },
    wait: { say: [['hob', 'One by the south road, one on the flat, one near the water. You can\'t miss them. That\'s the notion of them.']] },
    back: { say: [['hob', 'I watched from the step.']], to: 'verdict' },
    verdict: { say: g => g.lampsLit() >= 2 ? [['hob', 'All that light. You could read by it, if you\'d a book, and somebody.'], ['hob', 'Another winter, then. I\'d got used to thinking you might not. Take this. The oil\'s good.']] : [['hob', 'Dark, isn\'t it? There\'s stars down there. I\'d not seen them in the water since she went.'], ['hob', 'I believe I\'ll go in to bed. Take this. I shan\'t want it.']], do: g => { g.flag('lamps', g.lampsLit() >= 2 ? 'lit' : 'dark'); g.S.pay(35); g.S.give('belldrops', 2); g.finish('lamps'); } },
    after: { say: g => g.flags.lamps === 'lit' ? [['hob', 'Clear tonight. She\'ll see it for miles.']] : [['hob', 'I slept till nine. Nobody had told me about nine.']] },
  } },
  // Things that are not people.
  marrow: { start: () => 'a', nodes: {
    a: { say: [['', 'You climb what is left of the ladder. The bell hangs over black water, humming. Nothing has struck it.'], ['', 'There is no clapper. You find it below, in the silt between two stones: a tongue of iron as long as your arm, cut through at the shank. A saw did this, and took its time.']], pick: [
      { t: 'Read the names on the rim.', to: 'names' }, { t: 'Take the clapper.', to: 'take' }] },
    names: { say: [['', 'MARROW CALLS THE WATER HOME. Under that, scratched later and by many hands, a list. The last few are very small, as if a child had been held up to write them.'], [I, 'One hundred and twelve.'], ['', 'You lay sailcloth over the bronze and rub it with charcoal until they come through.']], do: g => { g.S.give('namestone'); g.S.xp(30); }, to: 'take' },
    take: { say: [[I, 'There were three of you. Marrow, Thrush, Candle.'], ['', 'The hum drops by a tone, as if something had turned its head north.']], do: g => { g.S.give('clapper'); g.to('main', 'weir'); } },
  } },
  thrush: { start: () => 'a', nodes: {
    a: { say: [['', 'A small bell, green all over, in a frame meant for a larger one. Somebody has hung a wreath on it: rowan, still red.'], ['', 'You strike it once with the back of the axe.'], ['', 'The weir stops. Not the sound of it: the water. For the length of one breath it stands in the air like glass, and then remembers itself.']], pick: [{ t: 'Keep the note.', to: 'b' }] },
    b: { say: [['', 'You hold the lantern up until the glass takes the sound.'], [I, 'A priest\'s knot, on the wreath. And a long walk down from the crag to tie it.']], do: g => { g.tone('stillness'); g.to('main', 'shrine'); } },
  } },
  cart: { start: () => 'a', nodes: {
    a: { say: [['', 'A salt cart, tipped to the axle. The traces are unbuckled, not broken. The boards are swept clean.'], ['', 'Under the tailboard, where an aunt would look, there is a note.'], [I, '"Sold the salt. Kept the mule. Tell her the hounds had me."']], do: g => { g.S.give('perrinnote'); g.to('salt', 'tell'); } },
  } },
  dannel: { start: () => 'a', nodes: {
    a: { say: [['', 'The husk by the doorframe does not turn round. It is cutting a notch in the post with a thumbnail, and then another, and then another. Half a stick is pushed through its belt.']], pick: [
      { t: 'Sound the Toll, softly, and let it finish.', to: 'soft' }, { t: 'Use the axe.', to: 'hard' }] },
    soft: { say: [['', 'You ring it as low as the bell will go. The hand stops. It puts its forehead against the post, the way a boy does when it is his turn to count and the others are hiding.'], ['', 'After that it is only reeds, and a coat.']], do: g => { g.flag('dannel', 'soft'); g.S.xp(40); g.to('tally', 'back'); } },
    hard: { say: [['', 'It is over at once. You take the stick, and cut the last notch yourself.']], do: g => { g.flag('dannel', 'axe'); g.S.xp(40); g.to('tally', 'back'); } },
  } },
  lamp: { start: () => 'a', nodes: {
    a: { say: [['', 'The flame is down to a blue bead. There is oil in the can beneath, and a snuffer on a chain. Somebody has scratched a small boat into the glass.']], pick: [
      { t: 'Fill it and trim the wick.', do: g => g.lamp(true) }, { t: 'Put it out.', do: g => g.lamp(false) }, { t: 'Leave it for now.' }] },
  } },
  choice: { start: () => 'a', nodes: {
    a: { say: g => g.flags.c1 || g.flags.c2 ? [['', 'They are still waiting.']] : [['', 'You carry the clapper up the ladder and hang it. The shank takes the new pin without complaint. Across the river there are a few lights in Harrowmere, low down, along the quay.'], ['', 'Around the belfry the reeds have filled with people. They are not coming any closer. They seem to be waiting for you to begin.']], pick: [
      { t: 'What do I owe the drowned?', to: 'dead', if: g => !g.flags.c1 }, { t: 'What do I owe the living?', to: 'live', if: g => !g.flags.c2 },
      { t: 'Ring Marrow. Give the water back.', do: g => g.end('ring') }, { t: 'Break the bell. Let the living keep their ground.', do: g => g.end('break') }] },
    dead: { say: [[I, 'A hundred and twelve people were told by one man, across a river, in a wind.']], do: g => g.flag('c1', true), to: 'a' },
    live: { say: [[I, 'Most of Harrowmere was not born. They did not hold a saw. They have barley in.']], do: g => g.flag('c2', true), to: 'a' },
  } },
};
// Closing pages, chosen by ending and by what the player did on the way.
export const epilogue = {
  ring: { title: 'The Water Goes Home', pages: g => [
    'You ring it nine times, for the nine who died that first week. On the ninth the river gets up out of its bed like someone who has heard their name.',
    'The drowned go down the church path in twos. One of them waves toward the ferry.',
    g.flags.told ? 'Harrowmere was already on the hill when the quay went under. Edda Pell had told them why. They stood and watched it, and nobody said the sum was wrong, and nobody said that it was right.' : 'Harrowmere ran for the hill with what it could carry. In the morning people said the river had done it, as the river had done it before. Edda Pell did not correct them.',
    ...side(g), 'The wardens\' book has one line for the Sallow Reach. You wrote it on the road, on your knee. Marrow, Thrush and Candle: sounding.'] },
  break: { title: 'Dry Ground', pages: g => [
    'It takes eleven blows. Bronze that old does not ring when it goes. It coughs.',
    'In the reeds they stop where they stand. By morning they are reeds. You could walk through them and not know.',
    g.S.count('namestone') ? 'You have the rubbing. One hundred and twelve names on a yard of sailcloth. You nail it inside the meeting-house door at Harrowmere, where it will be in the way.' : 'There was a list, scratched on the rim. It is in a great many pieces now, and you did not read it.',
    g.flags.told ? 'Edda Pell told the village at dusk, standing on a chair. Three families left. The barley came in well.' : 'The barley came in well. Edda Pell sold the surplus and wrote down what it fetched, and beside the figure, small, a second figure, with no heading.',
    ...side(g), 'The wardens\' book has one line for the Sallow Reach. You wrote it on the road, on your knee. Marrow: silent.'] },
};
function side(g) {
  const f = g.flags, out = [];
  if (f.perrin) out.push(f.perrin === 'told' ? 'In spring a mule came down the east road by itself with a stone of salt on either side. Maud Ferrow has not mentioned it to anybody, at length.' : 'Maud Ferrow sets two plates. She says it is habit.');
  if (f.wick) out.push(f.wick === 'told' ? 'Wick planted half a stick by the west road. It was sallow wood, and it took.' : 'Wick is on the fourth stick, and asks everyone who comes up from the south.');
  if (f.lamps) out.push(f.lamps === 'lit' ? 'Three lamps burn in the Low Reach. No boat has come in by them. Several people have.' : 'The Low Reach is dark now, and Hob Arle sleeps through it.');
  return out;
}
