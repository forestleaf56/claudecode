// Act one, What the Water Keeps: why the bell at Marrow rings with nobody to ring it.
const I = 'isaura';
export default { id: 'main', title: 'What the Water Keeps', kind: 'main', act: 1, giver: 'edda', first: 'reeve', stages: {
    reeve: { line: 'Speak with the reeve of Harrowmere.', at: 'edda', log: 'A letter reached the wardens in autumn, unsigned and in a clerk\'s hand. A bell is ringing in the Sallow Reach where there is no bell. Harrowmere keeps a reeve. Start there.' },
    ferry: { line: 'Find the ferrywoman at the landing.', at: 'tamsin', log: 'Edda Pell says the bell rings from the drowned parish west of the river, and that the dead walk to it. Tamsin Reck runs the ferry. She has seen more than the reeve would like.' },
    landing: { line: 'Clear the landing.', at: [102, 262], foes: { kind: 'husk', n: 3, at: [105, 266], r: 7 }, clear: 'ferry2', log: 'Husks have come up at the landing: the drowned, bound round with reed. Tamsin will not take a boat out with them behind her.' },
    ferry2: { line: 'Speak with Tamsin.', at: 'tamsin', log: 'The landing is quiet. Tamsin owes a crossing.' },
    belfry: { line: 'Cross the river to the Sunken Belfry.', at: 'belfry', foes: { kind: 'husk', n: 4, at: [-256, 427], r: 8 }, clear: 'marrow', log: 'The belfry of Nether Sallow still stands, up to its knees in the fen. The ringing comes from there.' },
    marrow: { line: 'Look at the bell.', at: 'bell', touch: { label: 'Look at the bell', talk: 'marrow', r: 4.2 }, log: 'The husks have stopped. The bell has not.' },
    weir: { line: 'Follow the river north to Thrush Weir.', at: 'weir', foes: { kind: 'hound', n: 3, at: [-52, -148], r: 10 }, clear: 'thrush', log: 'Three bells once told the river where to stop: Marrow at the belfry, Thrush at the weir, Candle on the crag. Marrow\'s clapper has been sawn out. If Thrush still hangs, it may say when.' },
    thrush: { line: 'Wake the bell called Thrush.', at: 'thrush', touch: { label: 'Strike the bell', talk: 'thrush' }, log: 'Gale-hounds had made a den under the weir bell. It hangs whole, and nobody has rung it in forty years.' },
    shrine: { line: 'Climb to the Crag Shrine.', at: 'luth', log: 'A wreath at the weir, this year\'s, tied with a priest\'s knot. Somebody at the Crag Shrine has been leaving them.' },
    reeve2: { line: 'Take the clapper back to the reeve.', at: 'edda', log: 'In the flood year Harrowmere had grey-lung on its doorstep and one bridge between it and the sick. Four people went to the belfry with a saw. Brother Luth held the light. He says Edda Pell should tell the rest.' },
    stag: { line: 'Return to the belfry.', at: 'belfry', foes: { kind: 'stag', n: 1, at: [-259, 425], r: 1 }, clear: 'choice', on: g => g.hour(19.1), log: 'The clapper can be hung again. Something has come to stand over the bell in the meantime: a mire-stag, with bell-rope in its antlers.' },
    choice: { line: 'Decide what the bell is for.', at: 'bell', touch: { label: 'Hang the clapper', talk: 'choice', r: 4.2 }, log: 'Ring Marrow, and the water goes back where it was turned from: the drowned lie down, and Harrowmere\'s low half goes under. Break it, and the dead stop where they stand, nameless, and nobody living loses a doorstep.' },
    after: { line: '', log: 'It is done. The Reach is quieter, one way or the other.' }
  }, outcomes: { ring: g => g.S.data.ending === 'ring', break: g => g.S.data.ending === 'break' },
  talk: {
    edda: { start: g => ({ reeve: 'open', reeve2: 'truth', stag: 'waiting', choice: 'waiting' })[g.stage('main')] ?? null, nodes: {
    open: { say: [['edda', 'You are the warden. You are also four weeks later than the letter allowed for.'], [I, 'The letter had no name on it.'], ['edda', 'No. It had a stamp, and the stamp cost two clips. Sit, or do not.']], pick: [
      { t: 'Tell me about the bell.', to: 'bell' }, { t: 'You did not write it.', to: 'letter' }, { t: 'What does the work pay?', to: 'pay' }] },
    letter: { say: [['edda', 'I did not. If I learn who did, I shall deduct the stamp.'], ['edda', 'You are here now, and the road was not free. Ask me something useful.']], pick: [{ t: 'The bell, then.', to: 'bell' }, { t: 'What does the work pay?', to: 'pay' }] },
    pay: { say: [['edda', 'Sixty clips. Thirty of them exist at present.'], [I, 'And the other thirty?'], ['edda', 'Would depend on there being a harvest, and therefore on you.']], pick: [{ t: 'Tell me about the bell.', to: 'bell' }] },
    bell: { say: [['edda', 'West of the river there was a parish, Nether Sallow. The flood took it. Forty years this winter. Item: one church, one belfry, one bell.'], ['edda', 'Since harvest the bell rings at night. Since the bell, the drowned get up. We have lost two men, eleven sheep and the use of the west road.']], pick: [
      { t: 'How many drowned with the parish?', to: 'count' }, { t: 'A bell under water does not ring.', to: 'wet' }] },
    count: { say: [['edda', 'I would have to look it up.'], [I, 'You had the sheep by heart.'], ['edda', 'The sheep were this year.']], do: g => g.flag('askedCount', true), to: 'go' },
    wet: { say: [['edda', 'So I have told people. They continue to hear it.']], to: 'go' },
    go: { say: [['edda', 'Tamsin Reck keeps the ferry. She will be rude to you; it is not personal. Make it stop, warden. I do not need to be told how.']], do: g => { g.S.pay(30); g.to('main', 'ferry'); } },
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
    } },
    tamsin: { start: g => ({ ferry: 'open', ferry2: 'cross', landing: 'fight' })[g.stage('main')] ?? null, nodes: {
    open: { say: [['tamsin', 'No.'], [I, 'I have not asked yet.'], ['tamsin', 'You want the belfry. Everyone with an axe wants the belfry. Then I\'ve an empty boat and a wet seat.']], pick: [
      { t: 'What have you seen over there?', to: 'seen' }, { t: 'I will pay for the seat.', to: 'seat' }] },
    seen: { say: [['tamsin', 'Lights, low down. Folk walking home from church. Same dozen, same path, every night.'], ['tamsin', 'One waves. I don\'t wave back.']], to: 'up' },
    seat: { say: [['tamsin', 'Dead ones always say that.']], to: 'up' },
    up: { say: [['', 'Up the bank, something steps out of the reeds, and then two more.'], ['tamsin', 'That\'s this side. They\'ve not come this side before.'], ['tamsin', 'Well? You brought the axe.']], do: g => g.to('main', 'landing') },
    fight: { say: [['tamsin', 'Less talk. Behind you.']] },
    cross: { say: [['tamsin', 'Right. You\'re not all cloak, then.'], ['tamsin', 'The one on the left was Peter Ashlar. Mended my gran\'s roof. Before.'], ['tamsin', 'I\'ll take you over. Any hour. No charge. Don\'t thank me, it makes me want to charge.']], pick: [
      { t: 'Did you write to the wardens?', to: 'wrote' }, { t: 'Take me across.', do: g => { g.to('main', 'belfry'); g.ferry('west'); } }, { t: 'I will find my own way.', do: g => g.to('main', 'belfry') }] },
    wrote: { say: [['tamsin', 'Can\'t write.'], ['tamsin', '...Paid someone who can. Two clips for the stamp. Robbery.']], do: g => g.flag('letter', true), pick: [{ t: 'Take me across.', do: g => { g.to('main', 'belfry'); g.ferry('west'); } }, { t: 'I will walk.', do: g => g.to('main', 'belfry') }] },
    } },
    luth: { start: g => g.stage('main') === 'shrine' ? 'open' : null, nodes: {
    open: { say: [['luth', 'Did you ring her? Thrush? I heard it from here, and I thought, well, is that my age or is that a bell?'], [I, 'You leave the wreaths.'], ['luth', 'Wouldn\'t you?']], pick: [
      { t: 'I found this in the belfry.', to: 'clapper' }, { t: 'Who were you to Nether Sallow?', to: 'who' }] },
    who: { say: [['luth', 'Their priest. Eight months. Can you be a shepherd for eight months? I kept bees longer.']], to: 'clapper' },
    clapper: { say: [['', 'He looks at the sawn end for some time, and does not touch it.'], ['luth', 'Four of us. There was a saw, and a ladder, and a jug. I held the light. I\'ve wondered since whether that is better or worse than the saw.'], ['luth', 'There was sickness over there. Did they tell you? They will. It\'s true. It\'s what makes it hard to hold.']], pick: [
      { t: 'You let them drown.', to: 'yes' }, { t: 'Why did you stay up here?', to: 'stay' }] },
    yes: { say: [['luth', 'Yes.'], ['luth', 'I\'ve tried it with more words. It doesn\'t improve.']], to: 'candle' },
    stay: { say: [['luth', 'Is there anywhere else you can see both banks from?']], to: 'candle' },
    candle: { say: [['luth', 'Marrow has no tongue and she rings regardless. What do you call that? I call it being asked a question.'], ['luth', 'Take Candle\'s note with you. She was always the warm one. And take that iron back to Edda Pell. She had the ladder. Let her tell you the rest; hasn\'t she been waiting to be asked longer than I have?']], do: g => { g.tone('ember'); g.to('main', 'reeve2'); } },
    } },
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
    choice: { start: () => 'a', nodes: {
    a: { say: g => g.flags.c1 || g.flags.c2 ? [['', 'They are still waiting.']] : [['', 'You carry the clapper up the ladder and hang it. The shank takes the new pin without complaint. Across the river there are a few lights in Harrowmere, low down, along the quay.'], ['', 'Around the belfry the reeds have filled with people. They are not coming any closer. They seem to be waiting for you to begin.']], pick: [
      { t: 'What do I owe the drowned?', to: 'dead', if: g => !g.flags.c1 }, { t: 'What do I owe the living?', to: 'live', if: g => !g.flags.c2 },
      { t: 'Ring Marrow. Give the water back.', do: g => g.end('ring') }, { t: 'Break the bell. Let the living keep their ground.', do: g => g.end('break') }] },
    dead: { say: [[I, 'A hundred and twelve people were told by one man, across a river, in a wind.']], do: g => g.flag('c1', true), to: 'a' },
    live: { say: [[I, 'Most of Harrowmere was not born. They did not hold a saw. They have barley in.']], do: g => g.flag('c2', true), to: 'a' },
    } },
  },
  // The page between act one and act two.
  epilogue: {
    ring: { title: 'The Water Goes Home', pages: g => [
      'You ring it nine times, for the nine who died that first week. On the ninth the river gets up out of its bed like someone who has heard their name.',
      'The drowned go down the church path in twos. One of them waves toward the ferry.',
      g.flags.told ? 'Harrowmere was already on the hill when the quay went under. Edda Pell had told them why. They stood and watched it, and nobody said the sum was wrong, and nobody said that it was right.' : 'Harrowmere ran for the hill with what it could carry. In the morning people said the river had done it, as the river had done it before. Edda Pell did not correct them.',
      'You slept two nights in a stranger\'s loft. On the third there was a letter under the door. This one was signed.'] },
    break: { title: 'Dry Ground', pages: g => [
      'It takes eleven blows. Bronze that old does not ring when it goes. It coughs.',
      'In the reeds they stop where they stand. By morning they are reeds. You could walk through them and not know.',
      g.S.count('namestone') ? 'You have the rubbing. One hundred and twelve names on a yard of sailcloth. You read it twice by the lantern, and the second time you count.' : 'There was a list, scratched on the rim. It is in a great many pieces now, and you did not read it.',
      'You slept two nights in a stranger\'s loft. On the third there was a letter under the door. This one was signed.'] },
  },
};
