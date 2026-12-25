// stats run 1..5: speed (how quickly they work), skill (quality), charm (tips and patience). wage is per open day.
const face = (eyes, eyeColor, brows, nose, mouth, x = {}) => ({ eyes, eyeColor, brows, nose, mouth, beard: 'none', blush: 'soft', glasses: 'none', ...x });
const T = (id, name, desc, key, value, more = {}) => ({ id, name, desc, effect: { key, value, ...more } });
const L = (level) => ({ type: 'level', level });

export const STAFF = {
  juniper: {
    id: 'juniper', name: 'Juniper Marsh', pronouns: 'she/her', age: 22, role: 'barista', hire: 300, wage: 18, unlock: L(4), stats: { speed: 3, skill: 2, charm: 4 },
    look: { body: 'adult', skin: '#e6a97c', hair: { style: 'ponytail', color: '#c9472f' }, outfit: { style: 'barista', colors: ['#2f8f86', '#fbf1dc', '#c9472f'] }, accessories: ['hairBow'], face: face('round', '#3f7a5a', 'soft', 'button', 'wide', { blush: 'freckles' }), seed: 201 },
    bio: 'Has had fourteen jobs in five years and been adored at each of them. Leaves when she gets too good at things. She has a plan to be bad at this one for as long as possible.',
    traits: [T('regularsFriend', 'Remembers names', 'Customers wait more happily near her.', 'patience', 0.08), T('latteDoodles', 'Doodler', 'Draws in the foam. Mostly ducks.', 'tips', 0.04)],
    lines: { hire: 'I’m brilliant for about six months, and then I get wanderlust. Fair warning! When do I start?', idle: ['That one’s supposed to be a duck. So is that one.', 'I know everyone’s order. I don’t know everyone’s surname. Priorities.', 'Do we have a pet? Can we have another pet?'], tired: 'My feet have started a separate conversation.', levelUp: 'Oh no. I’m getting good at it.' },
  },
  otis: {
    id: 'otis', name: 'Otis Pemberly', pronouns: 'he/him', age: 47, role: 'waiter', hire: 420, wage: 20, unlock: L(5), stats: { speed: 2, skill: 3, charm: 5 },
    look: { body: 'adult', skin: '#54301f', hair: { style: 'crop', color: '#2c2430' }, outfit: { style: 'waiter', colors: ['#41506e', '#fbe8dc', '#b9455a'] }, accessories: ['bowtie'], face: face('calm', '#5a3a28', 'arched', 'long', 'smile', { beard: 'moustache', blush: 'none' }), seed: 202 },
    bio: 'Served at three embassies and a floating restaurant that is no longer floating. So polite that he once apologised to a door and then held it for itself.',
    traits: [T('impeccable', 'Impeccable', 'Tips improve when he carries the tray.', 'tips', 0.1), T('unhurried', 'Unhurried', 'Glides. Does not hasten.', 'staffSpeed', -0.05, { role: 'waiter' })],
    lines: { hire: 'I should be honoured. I have brought my own gloves, and a second pair for them.', idle: ['The gentleman at two would like nothing at all. I have brought him some.', 'One does not drop a tray. One sets it down, with immediate effect.', 'Your bow is crooked. Allow me. There. You were always this tall.'], tired: 'I wonder if I might lean. Only slightly. Only on the wall.', levelUp: 'You are too kind. I shall endeavour to deserve it retroactively.' },
  },
  greta: {
    id: 'greta', name: 'Greta Thimble', pronouns: 'she/her', age: 59, role: 'baker', hire: 650, wage: 26, unlock: L(7), stats: { speed: 3, skill: 5, charm: 1 },
    look: { body: 'stout', skin: '#ffe3cf', hair: { style: 'bun', color: '#8d8894' }, outfit: { style: 'baker', colors: ['#b9455a', '#fbe8dc', '#41506e'] }, accessories: ['bakerHat'], face: face('narrow', '#46546e', 'thick', 'round', 'small', { blush: 'rosy' }), seed: 203 },
    bio: 'Forty years at the ovens. Communicates in taps, grunts and perfect pastry. Rumoured to have smiled at a brioche in her thirties.',
    traits: [T('coldHands', 'Cold hands', 'Better bakes. Colder handshakes.', 'quality', 0.1, { station: 'oven' }), T('timekeeper', 'Knows without looking', 'Rarely lets anything burn.', 'burnGuard', 3)],
    lines: { hire: 'I start at four. You start at five. We don’t talk till six.', idle: ['Butter’s wrong. I’ve told it.', 'Hm.', 'That’s not a crumb structure. That’s a cry for help.'], tired: 'I’m not tired. The dough’s tired. I’m sitting with it.', levelUp: 'Hm. Good. Don’t make a thing of it.' },
  },
  milo: {
    id: 'milo', name: 'Milo Sparrow', pronouns: 'he/him', age: 19, role: 'cleaner', hire: 260, wage: 14, unlock: L(5), stats: { speed: 4, skill: 2, charm: 2 },
    look: { body: 'teen', skin: '#f4c19a', hair: { style: 'tousled', color: '#4a2f2a' }, outfit: { style: 'tunic', colors: ['#93a85a', '#fbf2d8', '#8a4a5e'] }, accessories: ['necklace', 'headband'], face: face('wide', '#7b5130', 'soft', 'small', 'small', { blush: 'soft' }), seed: 204 },
    bio: 'Deeply superstitious. Will not sweep towards a doorway, over a crack, or on the third of anything. The floor is spotless and extremely lucky.',
    traits: [T('luckyBroom', 'Lucky broom', 'Turns up more thistledown than seems likely.', 'gemChance', 0.1), T('spotless', 'Spotless', 'Things stay clean for longer.', 'cleanliness', 0.1)],
    lines: { hire: 'I dreamed about a teapot, and then I saw your sign. So I sort of have to work here.', idle: ['Don’t step there. No reason. Just... not today.', 'I found a button! That’s good news for a stranger.', 'I’ve salted the doorstep. And the soup. Those were separate.'], tired: 'It’s the third. I shouldn’t even be standing.', levelUp: 'I KNEW it! I saw two magpies and a man called Terry!' },
  },
  thea: {
    id: 'thea', name: 'Thea Rosethorn', pronouns: 'she/her', age: 34, role: 'gardener', hire: 550, wage: 20, unlock: L(8), stats: { speed: 3, skill: 4, charm: 2 },
    look: { body: 'adult', skin: '#cf8d5e', hair: { style: 'sideBraid', color: '#2c2430' }, outfit: { style: 'gardener', colors: ['#5d7f4a', '#f3e3bd', '#a5512f'] }, accessories: ['strawHat', 'basket'], face: face('sharp', '#3f7a5a', 'thick', 'pointed', 'smirk', { blush: 'none' }), seed: 205 },
    bio: 'Competitive about marrows. Feuds with slugs on a first-name basis. Once grew a pumpkin so large that it was briefly listed as a residence.',
    traits: [T('greenThumb', 'Green everything', 'Crops grow faster.', 'gardenGrowth', 0.12), T('slugWar', 'At war with Keith', 'Keith is a slug. Bigger harvests.', 'gardenYield', 0.08)],
    lines: { hire: 'Show me your worst bed. ... Oh, that’s DISGUSTING. When can I start?', idle: ['Keith’s back.', 'A tomato’s just a slow firework.', 'I don’t talk to plants. I issue instructions.'], tired: 'If I kneel down now, you’ll have to water me.', levelUp: 'Put it on the shed. Under the marrow certificate.' },
  },
  caspian: {
    id: 'caspian', name: 'Caspian Wye', pronouns: 'he/him', age: 41, role: 'host', hire: 900, wage: 28, unlock: L(10), stats: { speed: 2, skill: 3, charm: 5 },
    look: { body: 'adult', skin: '#f4c19a', hair: { style: 'swept', color: '#2c2430' }, outfit: { style: 'longcoat', colors: ['#8a5a86', '#f4dfd2', '#e2b04c'] }, accessories: ['topHat', 'bowtie'], face: face('almond', '#8a5a9a', 'arched', 'pointed', 'smirk', { beard: 'goatee', blush: 'none' }), seed: 206 },
    bio: 'Retired stage magician. Retired suddenly, in fact, from a locked box. Greets each guest as though they had just been produced from a hat.',
    traits: [T('misdirection', 'Misdirection', 'Queues feel shorter.', 'patience', 0.12), T('fullHouse', 'Plays to the back row', 'More people wander in.', 'customers', 0.04)],
    lines: { hire: 'I accept! In fact, you will find I accepted in this sealed envelope, which has been in your apron all morning.', idle: ['Is THIS your table?', 'Nothing up my sleeve. I’ve looked. I’m missing a dove.', 'A good door is just a curtain that means it.'], tired: 'For my next trick: a chair.', levelUp: 'And I didn’t even need the mirrors!' },
  },
  dot: {
    id: 'dot', name: 'Dot Larkin', pronouns: 'she/her', age: 20, role: 'waiter', hire: 1100, wage: 30, unlock: L(12), stats: { speed: 5, skill: 2, charm: 3 },
    look: { body: 'teen', skin: '#8f5638', hair: { style: 'doubleBuns', color: '#d9829a' }, outfit: { style: 'dress', colors: ['#e07a4a', '#fff4de', '#3f5f8a'] }, accessories: ['headband', 'earrings'], face: face('sparkle', '#7b5130', 'soft', 'button', 'wide', { blush: 'rosy' }), seed: 207 },
    bio: 'Waits tables on roller skates. Has never spilled a drink. Has, on four occasions, spilled herself and saved the drink.',
    traits: [T('skates', 'On wheels', 'Serves noticeably faster.', 'staffSpeed', 0.1, { role: 'waiter' }), T('wideTurns', 'Wide turns', 'Carries one more plate.', 'carry', 1)],
    lines: { hire: 'Is that a slope in the floor? Oh, I’m going to LOVE it here.', idle: ['Mind your toes!', 'I don’t walk in on people. I arrive.', 'New personal best! Table six in four seconds!'], tired: 'I’m just rolling now. I’m not even steering.', levelUp: 'New wheels! NEW WHEELS!' },
  },
  ferris: {
    id: 'ferris', name: 'Ferris Gullane', pronouns: 'they/them', age: 36, role: 'barista', hire: 1800, wage: 38, unlock: L(15), stats: { speed: 2, skill: 5, charm: 2 },
    look: { body: 'adult', skin: '#fbd3b4', hair: { style: 'pixie', color: '#d9d4d6' }, outfit: { style: 'scholar', colors: ['#7aa7a0', '#fff6e4', '#b5643c'] }, accessories: ['necktie', 'pencil'], face: face('sharp', '#2f8f8a', 'straight', 'long', 'small', { glasses: 'round', blush: 'none' }), seed: 208 },
    bio: 'Holds two degrees in extraction. Owns nine thermometers and trusts one. Weighs the water.',
    traits: [T('precision', 'To the tenth of a gram', 'Superb coffee.', 'quality', 0.12, { station: 'espresso' }), T('notebook', 'Keeps notes', 'Recipes improve faster.', 'masteryXp', 0.15)],
    lines: { hire: 'I’ll need a scale, a silence, and the name of whoever has been storing beans above the oven.', idle: ['Ninety-three degrees. Not ninety-four. Ninety-four is a tragedy.', 'It has notes of plum, slate, and somebody’s anorak.', 'I’m not frowning. I’m calibrating.'], tired: 'My error bars are getting wider.', levelUp: 'Statistically significant.' },
  },
  nell: {
    id: 'nell', name: 'Nell Overby', pronouns: 'she/her', age: 28, role: 'baker', hire: 2200, wage: 40, unlock: L(17), stats: { speed: 5, skill: 3, charm: 3 },
    look: { body: 'adult', skin: '#ffe3cf', hair: { style: 'curly', color: '#d99a3a' }, outfit: { style: 'baker', colors: ['#7aa7a0', '#fff6e4', '#e0a03a'] }, accessories: ['headscarf'], face: face('round', '#3a7aa6', 'soft', 'button', 'wide', { blush: 'freckles' }), seed: 209 },
    bio: 'One half of the Overby twins. Finishes her brother’s sentences, sandwiches and shifts. Bakes at double speed because it used to be a race.',
    traits: [T('race', 'Everything’s a race', 'Bakes finish sooner.', 'cookSpeed', 0.1, { station: 'oven' }), T('twinN', 'Better together', 'Extra quick when Ned is on shift too.', 'staffSpeed', 0.05)],
    lines: { hire: 'Is Ned here? Has he asked yet? HA! First!', idle: ['Done! ... Who else is done? Nobody? DONE!', 'I’m eleven minutes older. It’s never come up. I bring it up.', 'If the bread’s late, that was Ned.'], tired: 'Tell Ned I won. Then wake me up.', levelUp: 'Does NED have one of these?' },
  },
  ned: {
    id: 'ned', name: 'Ned Overby', pronouns: 'he/him', age: 28, role: 'cleaner', hire: 1500, wage: 28, unlock: L(18), stats: { speed: 3, skill: 4, charm: 4 },
    look: { body: 'adult', skin: '#ffe3cf', hair: { style: 'curly', color: '#d99a3a' }, outfit: { style: 'overalls', colors: ['#7aa7a0', '#fff6e4', '#e0a03a'] }, accessories: ['headscarf'], face: face('round', '#3a7aa6', 'soft', 'button', 'smile', { blush: 'freckles', beard: 'stubble' }), seed: 210 },
    bio: 'The other half. Doesn’t mind losing, which Nell finds unbearable. Polishes things until they look surprised.',
    traits: [T('elbowGrease', 'Elbow grease', 'The room stays lovely for longer.', 'cleanliness', 0.15), T('twinM', 'Better together', 'Lifts the whole team’s mood.', 'staffXp', 0.1)],
    lines: { hire: 'Nell got here first, didn’t she? That’s all right. I stopped for a nice look at the river.', idle: ['You can see your face in that. You’ve a kind face.', 'Nell’s winning. I don’t know at what.', 'I let the spider stay. She does the corners.'], tired: 'I might just polish this bit. Sat down. With my eyes shut.', levelUp: 'Don’t tell Nell. Actually, do. She loves a goal.' },
  },
  basil: {
    id: 'basil', name: 'B. Crane', pronouns: 'he/him', age: 51, role: 'gardener', hire: 2600, wage: 36, unlock: L(21), stats: { speed: 2, skill: 5, charm: 3 },
    look: { body: 'stout', skin: '#6f4029', hair: { style: 'bald', color: '#2c2430' }, outfit: { style: 'overalls', colors: ['#6a4a3c', '#ecd6aa', '#93a85a'] }, accessories: ['strawHat'], face: face('droopy', '#5a3a28', 'bushy', 'round', 'small', { beard: 'full', blush: 'none' }), seed: 211 },
    bio: 'The B stands for Basil. He is a gardener named Basil, he has heard it, whatever you are about to say, and he would rather you said it to the thyme.',
    traits: [T('patientSoil', 'Listens to soil', 'Remarkably full harvests.', 'gardenYield', 0.18), T('thrift', 'Saves his own seed', 'The market costs a little less.', 'ingredientCost', -0.04)],
    lines: { hire: 'It’s Mr Crane. Just Mr Crane. ... Who told you? Was it the parsley?', idle: ['Nobody say anything. I’m pruning the basil.', 'Soil’s just everybody who was here before, being helpful.', 'You can’t rush a leek. I’ve sat with some.'], tired: 'Going to go and lie down with the compost. It’s warm. It doesn’t make jokes.', levelUp: 'Hm. Grew, did I? It’ll be the manure.' },
  },
  rosalind: {
    id: 'rosalind', name: 'Rosalind Achebe', pronouns: 'she/her', age: 63, role: 'host', hire: 4200, wage: 55, unlock: L(25), stats: { speed: 3, skill: 4, charm: 5 },
    look: { body: 'stout', skin: '#54301f', hair: { style: 'afro', color: '#d9d4d6' }, outfit: { style: 'dress', colors: ['#e0a03a', '#fff4de', '#8a5a86'] }, accessories: ['necklace', 'earrings'], face: face('sparkle', '#5a3a28', 'arched', 'round', 'wide', { blush: 'rosy' }), seed: 212 },
    bio: 'Raised five children, eleven nephews and a village hall. Calls everyone "my darling" and means a slightly different thing by it each time.',
    traits: [T('everybodysAunt', 'Everybody’s aunt', 'Friendships grow faster.', 'hearts', 0.12), T('eatUp', '"You’ll have pudding"', 'Customers spend a little more.', 'price', 0.04)],
    lines: { hire: 'My darling, I started ten minutes ago. That table was in the wrong place.', idle: ['You are too thin, my darling. You, the coat stand.', 'Nobody leaves my door hungry. It’s your door? We’ll share.', 'Sit. Sit! You can be sad after soup.'], tired: 'My darling, my hips have resigned. The rest of me will be along presently.', levelUp: 'Oh, my DARLING.' },
  },
  ivo: {
    id: 'ivo', name: 'Ivo Tamarack', pronouns: 'he/him', age: 33, role: 'barista', hire: 6500, wage: 70, unlock: L(30), stats: { speed: 5, skill: 5, charm: 2 },
    look: { body: 'stout', skin: '#cf8d5e', hair: { style: 'topKnot', color: '#2c2430' }, outfit: { style: 'barista', colors: ['#394a5e', '#d9e4e4', '#d98a3a'] }, accessories: ['scarf'], face: face('calm', '#46546e', 'thick', 'round', 'small', { beard: 'long', blush: 'none' }), seed: 213 },
    bio: 'Two metres tall, says perhaps nine words a week, and pours a rosetta that made a grown man write to his brother. Used to fell trees. Prefers cups.',
    traits: [T('stillness', 'Stillness', 'Fast without ever hurrying.', 'cookSpeed', 0.12, { station: 'espresso' }), T('gentleGiant', 'Gentle giant', 'Whole room feels safer.', 'cozy', 15)],
    lines: { hire: '... Yes.', idle: ['...', 'Good cup.', 'There is a ladybird. I will wait.'], tired: '... Chair.', levelUp: '... Oh.' },
  },
  percy: {
    id: 'percy', name: 'Persimmon "Percy" Quillon', pronouns: 'they/them', age: 26, role: 'waiter', hire: 9000, wage: 85, unlock: L(36), stats: { speed: 5, skill: 4, charm: 5 },
    look: { body: 'adult', skin: '#b0714a', hair: { style: 'wavy', color: '#8a5fa0' }, outfit: { style: 'waiter', colors: ['#2f8f86', '#fbf1dc', '#e0a03a'] }, accessories: ['hairFlower', 'bowtie'], face: face('almond', '#b8782c', 'thin', 'small', 'smirk', { blush: 'soft' }), seed: 214 },
    bio: 'Left the grandest dining room in the capital, mid-service, tray in hand, because somebody there clicked their fingers. They still have the tray.',
    traits: [T('capitalManners', 'Capital manners', 'Handsome tips.', 'tips', 0.15), T('twoTrays', 'The famous tray', 'Carries two more plates.', 'carry', 2)],
    lines: { hire: 'One condition. If a person clicks their fingers at me, I am allowed to click back.', idle: ['Table two is in love. Table three has noticed. Bring table two the good spoons.', 'I once served a king. He dunks.', 'In the capital they’d fold that napkin into a swan. Here, they’d ask if the swan was all right. I prefer here.'], tired: 'Glamorous collapse in five, four...', levelUp: 'Naturally. ... No, thank you. Really. Nobody there ever said it.' },
  },
};
