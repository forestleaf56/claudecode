// People beyond the first seven, and everyone's own conversation: what they say when no quest wants a word.
// `model` and `job` name what actors/npcs already has. Until it draws them, quests.js uses a plain figure built from `build`.
import { before } from './again.js';
import { lessons } from './tinctures.js';
import { near } from './sites.js';
const at = (id, dx, dz) => { const [x, z] = near(id, dx, dz); return { x, z }; };
const look = (coat, cloak, hair, skin, height) => ({ coat, cloak, hair, skin, height });
export const people = {
  averil: { name: 'Averil Stroud', title: 'Factor of Saltmarket', ...at('saltmarket', -6, -8), yaw: 0.6, model: 'carter', tint: 0xc9b089, job: 'talk', build: look(0x5a3b2c, 0x2c2622, 0x3a2a20, 0x9a6b4c, 1.72) },
  perrin: { name: 'Perrin Ferrow', title: 'Mule-hand', ...at('saltmarket', 14, 9), yaw: -1.2, model: 'fisher', tint: 0xb8a88a, job: 'sweep', build: look(0x6d5f45, 0x54503e, 0x6a4526, 0xc79a7c, 1.78) },
  quill: { name: 'Bettany Quill', title: 'Clerk of the board', ...at('saltmarket', 7, -8.5), own: true, yaw: 0.3, model: 'crone', tint: 0xa9b8c2, job: 'greet', build: look(0x39444c, 0x2b3238, 0x8d8a84, 0xb98f72, 1.6) },
  dorrit: { name: 'Dorrit Haim', title: 'Bell-founder', ...at('saltmarket', -15, 7), yaw: 1.3, model: 'peatman', tint: 0xd0a884, job: 'smith', build: look(0x4a3026, 0x33261f, 0xa85a2a, 0x8a5a3c, 1.7) },
  stile: { name: 'Old Stile', title: 'Keeper of the sticks', ...at('saltmarket', 9, 2), yaw: -2.4, model: 'chandler', tint: 0xa9a694, job: 'sit', build: look(0x514d43, 0x3b3a36, 0xe0dccf, 0xa87c5e, 1.66) },
  kes: { name: 'Kes Ashlar', title: 'Scout of the Unlisted', ...at('rookery', 8, 11), yaw: 2.4, model: 'nell', tint: 0x8fa08a, job: 'greet', build: look(0x33402f, 0x2a3328, 0x1d1a17, 0x7d553c, 1.71) },
  ansel: { name: 'Ansel Rook', title: 'Keeper of no list', ...at('rookery', -3, -4), yaw: 0.8, model: 'fisher', tint: 0x9aa39a, job: 'sit', build: look(0x454a42, 0x2f3530, 0xcfcabc, 0xb08a6c, 1.77) },
  ines: { name: 'Ines Marl', title: 'Healer', ...at('rookery', -12, 6), yaw: 1.7, model: 'wren', tint: 0xb7c2a4, job: 'cook', build: look(0x5b6a4d, 0x3c4636, 0x2b201a, 0x6f4a34, 1.64) },
  gudra: { name: 'Gudra Sedge', title: 'Eel-fisher', ...at('eelweirs', -5, 6), yaw: 0.4, model: 'nell', tint: 0xa7b3b0, job: 'gut-eels', build: look(0x3e4c4e, 0x2d393b, 0x77706a, 0xb58a6c, 1.68) },
  tobit: { name: 'Tobit Cole', title: 'Charcoal burner', ...at('kilns', 7, 5), yaw: -2, model: 'peatman', tint: 0x7d7770, job: 'stack-peat', build: look(0x2d2a27, 0x211f1d, 0x15130f, 0x5c4030, 1.75) },
  linnet: { name: 'Linnet Vance', title: 'Glass-cutter', ...at('glassquarry', -9, 10), yaw: 2.7, model: 'wren', tint: 0x9caab4, job: 'chop', build: look(0x3a4650, 0x2a333a, 0xb07a3c, 0xc79a7c, 1.63) },
  pym: { name: 'Osric Pym', title: 'Surveyor', ...at('blackmere', 30, 14), yaw: -1.6, model: 'mower', tint: 0xd9c4a8, job: 'greet', build: look(0x6b5a3a, 0x4a4230, 0x9a8a70, 0xc79a7c, 1.8) },
  corrin: { name: 'Corrin Ashby', title: 'Porter of Tarnhold', x: -569.6, z: -343.4, yaw: 0.2, model: 'fisher', tint: 0xa8a08e, job: 'greet', build: look(0x4a463c, 0x35322c, 0xd8d2c4, 0xb08a6c, 1.74) },
  drey: { name: 'Halloran Drey', title: 'Warden, once', ...at('windstair', 4, 6), yaw: 0.2, model: 'chandler', tint: 0xb0a48c, job: 'sit', build: look(0x6a4a24, 0x5a3d1c, 0xe4e0d6, 0xa87c5e, 1.81) },
};
const I = 'isaura', rung = g => g.ending === 'ring', bye = t => ({ t });
export const trees = {
  edda: { start: g => g.S.data.finale ? 'end' : g.stage('main') === 'after' ? (rung(g) ? 'ring' : 'break') : 'busy', nodes: {
    busy: { hub: true, say: [['edda', 'You have a task and I have a ledger. Neither of us is getting shorter.']], pick: [bye('Good day, reeve.')] },
    ring: { hub: true, say: [['edda', 'Forty roofs, I said. It was thirty-one. I had allowed for a worse tide.'], ['edda', 'We are building on the hill. I have put a bell-post in the plan. It was not costed.']], pick: [bye('I will leave you to it.')] },
    break: { hub: true, say: [['edda', 'Quiet nights. People say how well they sleep.'], ['edda', 'I have begun writing the names down, from memory. I have fourteen.']], pick: [bye('I will leave you to it.')] },
    end: { hub: true, say: [['edda', 'The ledger balances. I went over it four times, looking for what was wrong.'], ['edda', 'I believe that is only what it looks like.']], pick: [bye('Sleep well, Edda.')] } } },
  tamsin: { start: g => g.ending ? 'after' : g.stage('main') === 'reeve' ? 'early' : 'idle', nodes: {
    early: { say: [['tamsin', 'Boat\'s shut. See the reeve.']] },
    idle: { hub: true, say: [['tamsin', 'Over?']], pick: [{ t: 'Take me across.', do: g => g.ferry('west') }, bye('Not now.')] },
    after: { hub: true, say: g => rung(g) ? [['tamsin', 'Went past there last night. No lights.'], ['tamsin', 'I waved. Felt stupid.']] : [['tamsin', 'Just reeds now.'], ['tamsin', 'Keep looking for the one that waved.']], pick: [{ t: 'Take me across.', do: g => g.ferry('west') }, bye('Look after yourself, Tamsin.')] } } },
  luth: { start: g => g.ending ?? 'idle', nodes: {
    idle: { hub: true, say: [['luth', 'Isn\'t it a long way to come for a view? Stay as long as you like. The wind does most of the talking.']], pick: [bye('I will sit a while.')] },
    ring: { hub: true, say: [['luth', 'So that\'s what an evening sounds like. Did you know I\'d forgotten?']], pick: [bye('Good evening, brother.')] },
    break: { hub: true, say: [['luth', 'Do you hear that? No. Nor do I. I keep listening for it, isn\'t that odd?']], pick: [bye('Good evening, brother.')] } } },
  maud: { start: g => g.flags.metMaud ? 'shop' : 'open', nodes: {
    open: { hub: true, say: [['maud', 'Now you\'re somebody who eats out of a pocket, I can always tell. Herbs, salt, string. Well, not salt. Don\'t start me on the salt.']], do: g => g.flag('metMaud'), pick: [{ t: 'Show me what you have.', do: g => g.trade('maud') }, bye('Another time.')] },
    shop: { hub: true, say: [['maud', 'Mind the step, it\'s damp. Everything\'s damp. What\'ll it be?']], pick: [{ t: 'Show me what you have.', do: g => g.trade('maud') }, bye('Only passing.')] } } },
  joss: { start: g => g.flags.metJoss ? 'shop' : 'open', nodes: {
    open: { hub: true, say: [['joss', 'Axe.'], ['', 'He holds out a hand for it, turns it over once, and gives it back.'], ['joss', 'It\'ll do. I do better.']], do: g => g.flag('metJoss'), pick: [{ t: 'Show me.', do: g => g.trade('joss') }, { t: 'What would you make from a mire-stag\'s tine?', to: 'tine' }, bye('Not today.')] },
    tine: { say: [['joss', 'Something I\'d want to see come back.']], pick: [{ t: 'Show me what you have.', do: g => g.trade('joss') }, bye('I will remember that.')] },
    shop: { hub: true, say: [['joss', 'Warden.']], pick: [{ t: 'Show me what you have.', do: g => g.trade('joss') }, { t: 'You are quiet today.', to: 'quiet' }, bye('Nothing.')] },
    quiet: { say: [['joss', 'Yes.']], pick: [{ t: 'Show me what you have.', do: g => g.trade('joss') }, bye('Good talk.')] } } },
  wick: { start: g => g.done('tally') ? 'after' : g.flags.metWick ? 'again' : 'open', nodes: {
    open: { hub: true, say: [['wick', 'Are you a real warden? You can say no.'], [I, 'I am.'], ['wick', 'What\'s the most things you\'ve ever counted?']], do: g => g.flag('metWick'), pick: [{ t: 'Nine hundred and six geese.', to: 'geese' }, bye('I have to go.')] },
    geese: { hub: true, say: [['wick', 'That\'s a good amount.']], pick: [bye('It took all day.')] },
    again: { hub: true, say: [['wick', 'You came past before. That\'s twice.']], pick: [bye('Keep counting.')] },
    after: { hub: true, say: g => g.flags.wick === 'told' ? [['wick', 'I\'m counting swallows now. They come back, so you have to do it twice.']] : [['wick', 'Forty-one. It\'s a long way south, isn\'t it?']], pick: [bye('Goodbye, Wick.')] } } },
  hob: { start: g => g.done('lamps') ? 'after' : 'open', nodes: {
    open: { hub: true, say: [['hob', 'Evening. Is it evening? She\'ll be glad of a clear one.'], [I, 'Who will?'], ['hob', 'The Marigold. Six hands and my wife. Out for eel, nineteen years come spring. She draws very little, so she might come in anywhere. Hence the lamps.']], pick: [{ t: 'Nineteen years, Hob.', to: 'years' }, bye('I hope she comes in.')] },
    years: { hub: true, say: [['hob', 'I can count, thank you. I counted oil.']], pick: [bye('Good night, Hob.')] },
    after: { hub: true, say: g => g.flags.lamps === 'lit' ? [['hob', 'Clear tonight. She\'ll see it for miles.']] : [['hob', 'I slept till nine. Nobody had told me about nine.']], pick: [bye('Good night, Hob.')] } } },
  averil: { start: g => g.S.data.finale ? 'end' : g.flags.metAveril ? (g.rep('saltmarket') < -20 ? 'cold' : 'hub') : 'open', nodes: {
    open: { hub: true, say: [['averil', 'A warden. You will take something hot, and you will let me pretend it is hospitality.'], ['averil', 'Averil Stroud. I am Factor here, which means that when it rains it is my fault, and when it stops there is a fee.']], do: g => g.flag('metAveril'), pick: [{ t: 'What does Saltmarket want with wardens?', to: 'want' }, bye('Another time, Factor.')] },
    want: { hub: true, say: [['averil', 'Dry roads. Counted carts. A dead man or two fewer on the verge, because it puts people off their dinner.'], ['averil', 'I pay for all three, promptly, and I do not ask how the counting was done.']], pick: [bye('I will bear it in mind.')] },
    hub: { hub: true, say: g => g.rep('saltmarket') > 40 ? [['averil', 'You have a chair here. It has had a cushion put on it, and there was a vote.']] : [['averil', 'Warden. If it is good news, sit. If it is bad news, sit, and I shall stand.']], pick: [bye('Nothing today.')] },
    cold: { hub: true, say: [['averil', 'You will forgive me if I do not get up. I have been advised that you are expensive.']], pick: [bye('Then I will not stay.')] },
    end: { hub: true, say: [['averil', 'Do you know, nobody has haggled all week. It is very nearly restful.']], pick: [bye('It will pass.')] } } },
  perrin: { start: g => g.done('salt') ? 'open' : 'shy', nodes: {
    shy: { say: [['perrin', 'Me? No. I\'m just with the mule. We\'re not from anywhere. Neither of us.']] },
    open: { hub: true, say: g => g.flags.perrin === 'told' ? [['perrin', 'You told her. No, it\'s all right. It\'s better. It\'s a lot worse, but it\'s better.']] : [['perrin', 'So I\'m dead. That\'s good of you, that\'s, thank you. I thought it would feel like more of a holiday.']], pick: [bye('Look after the mule.')] } } },
  quill: { start: g => g.flags.metQuill ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['quill', 'Name. No, I have it. Venn, warden, one axe. I had you down for Thursday.'], ['quill', 'This is the board. A thing eats somebody, somebody\'s cousin pays, I write a slip. You bring me proof and I throw the slip away. That is the only part I enjoy.']], do: g => g.flag('metQuill'), pick: [{ t: 'Show me the board.', do: g => g.board() }, bye('Later.')] },
    hub: { hub: true, say: [['quill', 'Still attached at all corners, I see. Noted.']], pick: [{ t: 'Show me the board.', do: g => g.board() }, bye('Not today.')] } } },
  dorrit: { start: g => g.flags.metDorrit ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['dorrit', 'Other side! Other side, I\'m deaf on that one. Forty years of standing next to what I make.'], ['dorrit', 'Bells, warden. And bits of bells. You wake one, there\'ll be a rune cut in the rim. Bring me the rubbing and I\'ll put it in your axe or your tones, and you\'ll hear the difference. I won\'t!']], do: g => g.flag('metDorrit'), pick: [{ t: 'Show me the runes.', do: g => g.bench('runes') }, bye('Another day.')] },
    hub: { hub: true, say: [['dorrit', 'Speak up! And stand there, no, there. Good. What\'s cracked?']], pick: [{ t: 'Runes.', do: g => g.bench('runes') }, bye('Nothing is cracked.')] } } },
  stile: { start: g => g.flags.metStile ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['stile', 'Sit, if you\'ve knees that do it. Nine sticks, nine folds, and one of us goes home sorry. Do you play?'], ['stile', 'Everybody plays. Some of them do it with sticks.']], do: g => g.flag('metStile'), pick: [{ t: 'Teach me.', to: 'rules' }, bye('I have work.')] },
    rules: { say: [['stile', 'Each stick is notched one to nine. You\'ve the same nine as me. We both lay one, face down, and turn. High takes the fold. But if yours is exactly one under mine, yours slips beneath, and takes it.'], ['stile', 'A drawn fold waits, and the next one carries it. Five folds wins. That\'s all there is. My mother was married over less.'], ['stile', 'Anybody will play you, now that you know. Watch what they do when they lose.']], do: g => g.flag('sticks'), pick: [{ t: 'Deal.', do: g => g.play('stile') }, bye('I will think about it.')] },
    hub: { hub: true, say: [['stile', 'Back again, and with pockets. I like that in a person.']], pick: [{ t: 'One game.', do: g => g.play('stile') }, { t: 'Remind me how it goes.', to: 'rules' }, bye('Only passing.')] } } },
  kes: { start: g => g.flags.metKes ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['kes', 'That\'s near enough. You walk like somebody with a pension.'], [I, 'Wardens do not get pensions.'], ['kes', 'No. I\'ve seen where they stop.']], do: g => g.flag('metKes'), pick: [bye('I will come back slower.')] },
    hub: { hub: true, say: g => g.trust('kes') > 2 ? [['kes', 'Two on the ridge, one asleep. All ours. You can stop looking at the ridge.']] : [['kes', 'You\'re louder than you were yesterday. New boots?']], pick: [bye('Keep well, Kes.')] } } },
  ansel: { start: g => g.S.data.finale ? 'end' : g.flags.metAnsel ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['ansel', 'Ansel Rook. Formerly under-clerk of Nether Sallow. Struck, the ninth of the reed month, in my own hand. I was given the page to copy, you see, and I had got as far as R.']], do: g => g.flag('metAnsel'), pick: [{ t: 'What is a struck name?', to: 'struck' }, bye('I am sorry for it.')] },
    struck: { hub: true, say: [['ansel', 'A person whose parish has a line through them. They cannot buy, sell, marry, cross a bridge or be buried. They may, of course, stand about.'], ['ansel', 'There are sixty-three of us standing about.']], pick: [bye('That is a good many.')] },
    hub: { hub: true, say: [['ansel', 'Sit by the fire. We do not write down who has had the chair.']], pick: [bye('Thank you, Ansel.')] },
    end: { hub: true, say: [['ansel', 'Somebody asked me my name on the road yesterday, and I told them, and they said good morning. I had to go and stand behind a tree.']], pick: [bye('Good morning, Ansel Rook.')] } } },
  ines: { start: g => g.flags.metInes ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['ines', 'Bleeding? No. Then hold this. Higher. Good, you can let go. Ines Marl.'], ['ines', 'I trade in anything that grows and nothing that is owed.']], do: g => g.flag('metInes'), pick: [{ t: 'Show me what you have.', do: g => g.trade('ines') }, bye('I will not keep you.')] },
    hub: { hub: true, say: [['ines', 'Tongue. Fine. What do you need?']], pick: [{ t: 'Show me what you have.', do: g => g.trade('ines') }, bye('Only a look.')] } } },
  gudra: { start: g => g.flags.metGudra ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['gudra', 'There\'s a sort of weather where the water goes flat before anything has happened, and you find you\'ve stopped talking. It\'s been like that since about the feast.'], ['gudra', 'Gudra. Mind the knives, they\'re where I put them.']], do: g => g.flag('metGudra'), pick: [{ t: 'Show me what you have.', do: g => g.trade('gudra') }, bye('I will mind them.')] },
    hub: { hub: true, say: [['gudra', 'It\'ll rain, or it\'ll think about it. Eels don\'t mind which.']], pick: [{ t: 'Show me what you have.', do: g => g.trade('gudra') }, bye('Good fishing.')] } } },
  tobit: { start: g => g.flags.metTobit ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['tobit', 'Sorry. I was, no, I was awake. You have to sit up with them, the kilns, or they get ideas. Four nights. Five? What was I saying?'], [I, 'Your name.'], ['tobit', 'Was I? Tobit.']], do: g => g.flag('metTobit'), pick: [bye('Get some sleep, Tobit.')] },
    hub: { hub: true, say: [['tobit', 'Don\'t lean on that one. Or that one. You can lean on me, if you like, I\'ve gone out.']], pick: [bye('Go to bed.')] } } },
  linnet: { start: g => g.flags.metLinnet ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['linnet', 'Mind the edge! And that edge. It\'s mostly edges. Linnet, how do you do, don\'t shake hands, I\'m full of splinters.'], ['linnet', 'Black glass, best in the world, makes a lovely window if you never want to see out.']], do: g => g.flag('metLinnet'), pick: [bye('I will watch my feet.')] },
    hub: { hub: true, say: [['linnet', 'Eight fingers, both eyes, not dead. That\'s a good week, that\'s practically a holiday.']], pick: [bye('Stay lucky.')] } } },
  pym: { start: g => g.flags.metPym ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['pym', 'You are standing on my baseline. Thank you. Osric Pym, licensed surveyor, two hundred and eleven chains from anybody with whom I should care to dine.'], ['pym', 'That is a tarn, seven fathoms by the chart. I have let down forty, and something handed me back the lead.']], do: g => g.flag('metPym'), pick: [bye('Handed it back?')] },
    hub: { hub: true, say: [['pym', 'Forty-one fathoms today. I do not care for the direction in which this is going.']], pick: [bye('Keep off the edge.')] } } },
  corrin: { start: g => g.flags.gate ? 'free' : 'hub', nodes: {
    hub: { hub: true, say: [['corrin', 'Mind the step. There isn\'t one, but there will be.']], pick: [bye('I will mind it.')] },
    free: { hub: true, say: g => [g.flags.gate === 'open' ? ['corrin', 'Evening. It\'s open. It\'s always open. Wipe your feet.'] : ['corrin', 'I had a lie-in. I had one yesterday, too. I may be getting the way of it.']], pick: [bye('Good evening, Corrin.')] } } },
  drey: { start: g => g.flags.metDrey ? 'hub' : 'open', nodes: {
    open: { hub: true, say: [['drey', 'That is a warden\'s coat. We wore them longer.'], ['drey', 'Halloran Drey. I had the northern stair for eleven years, and then I had it for thirty more, without anybody asking me to.']], do: g => g.flag('metDrey'), pick: [bye('It is a cold post, warden.')] },
    hub: { hub: true, say: [['drey', 'We used to say a post is only stone, until you leave it.']], pick: [bye('Keep the fire in.')] } } },
};
for (const id in before) trees[id].nodes.before = { say: before[id], pick: [{ t: 'Perhaps.' }] };
for (const [id, r] of lessons) trees[r.who].nodes['brew-' + id] = { say: r.say, do: g => g.S.learnBrew(id), pick: [{ t: 'I will remember that.', to: 'hub' }] };
