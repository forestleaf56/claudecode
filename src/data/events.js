import { say } from './_text.js';

export const SEASONS = [
  { id: 'spring', index: 0, name: 'Spring', line: 'The year clears its throat.', arrive: 'The snow lets go of the roofs, one roof at a time. Something green has already started without you.' },
  { id: 'summer', index: 1, name: 'Summer', line: 'Long light, open doors, wasps with opinions.', arrive: 'You wake up warm. By eight the cobbles are, too. Nobody in Fennimore Hollow intends to hurry until autumn.' },
  { id: 'autumn', index: 2, name: 'Autumn', line: 'Everything lets go at once, and makes a party of it.', arrive: 'The first gold leaf comes in under the door as though it had an appointment.' },
  { id: 'winter', index: 3, name: 'Winter', line: 'Short days, long evenings, somebody’s scarf.', arrive: 'The quiet wakes you. Outside, the whole town has been folded up in white and put away safely.' },
];

// customers: footfall multiplier. likes: tags people order more of. chance: per season [spring, summer, autumn, winter].
export const WEATHER = {
  sunny: { id: 'sunny', name: 'Sunny', customers: 1.05, likes: ['cold', 'fresh', 'light'], chance: [0.4, 0.62, 0.36, 0.26], lines: ['Not a cloud. Cosmo said there would be a blizzard, so that is about right.', 'The light comes in sideways and picks out every crumb you missed.', 'A day like a clean plate.'] },
  cloudy: { id: 'cloudy', name: 'Cloudy', customers: 1, likes: ['comforting', 'caffeinated'], chance: [0.24, 0.16, 0.24, 0.22], lines: ['Soft grey light. Everyone looks slightly better in it.', 'The sky has its cardigan on.', 'A day that could go either way and is in no hurry about it.'] },
  rain: { id: 'rain', name: 'Rain', customers: 0.88, likes: ['warm', 'comforting', 'savory'], chance: [0.24, 0.1, 0.2, 0], lines: ['Rain on the glass. The kettle takes it as a compliment.', 'Fewer people, wetter people, staying longer.', 'Every umbrella in town is dripping in your stand.'] },
  storm: { id: 'storm', name: 'Storm', customers: 0.7, likes: ['hearty', 'warm', 'chocolate'], chance: [0.04, 0.07, 0.06, 0], lines: ['Thunder over the ridge. Somebody ought to go and sit with Linus.', 'The windows are humming. Whoever comes in today will need soup.', 'The sort of weather that makes a lit window look like a promise.'] },
  fog: { id: 'fog', name: 'Fog', customers: 0.92, likes: ['warm', 'spicy', 'caffeinated'], chance: [0.08, 0.05, 0.14, 0.12], lines: ['The square has gone. You can hear the fountain, somewhere, minding its own business.', 'People arrive as a hat, then a coat, then a good morning.', 'Marisol has already been out with her jars.'] },
  snow: { id: 'snow', name: 'Snow', customers: 0.85, likes: ['warm', 'creamy', 'chocolate'], chance: [0, 0, 0, 0.4], lines: ['It snowed in the night. There is one set of tracks to your door. They are a cat’s.', 'Everyone who comes in stamps twice and says "Well!"', 'The kind of cold that makes a mug a hand-warmer first and a drink second.'] },
};

// ---------------------------------------------------------------- festivals: one major and one small one each season
export const FESTIVALS = {
  muddyBoots: {
    id: 'muddyBoots', name: 'Muddy Boots Day', season: 0, day: 4, major: false,
    desc: 'The first day the ground is properly soft. Everyone walks the parish boundary, falls over in it, and compares results.',
    greeting: say(`
      narrator neutral | There is a row of boots outside your door. No people. Only boots, and a great deal of laughing from the river.
      gus neutral | Forty-one years I’ve done this walk. I’ve fallen in the same ditch thirty-eight times. The other three, it was shut.`),
    recipe: 'mudMousse', supplies: { cocoa: 6, cream: 3, egg: 3 }, bonus: [{ key: 'customers', value: 0.15 }], music: 'jaunty',
    goal: { type: 'serve', tag: 'comforting', n: 6, label: 'Serve 6 comforting dishes to the muddy' }, reward: { money: 120, gems: 2, items: { rug_mat: 1 } }, farewell: 'They leave clean cups and a floor you could plant potatoes in.',
  },
  blossomWake: {
    id: 'blossomWake', name: 'The Blossom Wake', season: 0, day: 11, major: true,
    desc: 'All the plum trees in the Hollow open within a day of one another. The town sits up through the night to see it happen, and pretends not to be sad when the petals fall.',
    greeting: say(`
      narrator neutral | It started before dawn, on Tanner Lane. By breakfast it has reached the square.
      hazel joy | Look, look. They’ve all remembered at once.
      henrik happy | The bees would like it known that they are closed for business and open for pleasure.`),
    recipe: 'blossomRoll', supplies: { strawberry: 6, cream: 4, egg: 4, flour: 4 }, bonus: [{ key: 'customers', value: 0.4 }, { key: 'tips', value: 0.15 }], music: 'blossom',
    goal: { type: 'serve', tag: 'sweet', n: 14, label: 'Serve 14 sweet things under the blossom' }, reward: { money: 350, gems: 4, items: { blossom_tree: 1 } }, farewell: 'Petals in the till, in the flour, in somebody’s hair. You find the last one in midsummer, in a shoe.',
  },
  paperBoats: {
    id: 'paperBoats', name: 'Night of Paper Boats', season: 1, day: 5, major: false,
    desc: 'Fold a boat from something you no longer need: a bill, a map, a bad first draft. Let the Wend have it.',
    greeting: say(`
      noor neutral | (I’ve brought spoiled pages for anyone who hasn’t any regrets handy.)
      jasper sad | I’ve brought two hundred and six.`),
    recipe: 'boatSundae', supplies: { cream: 4, blueberry: 4, orange: 4, sugar: 4 }, bonus: [{ key: 'customers', value: 0.2 }], music: 'river',
    goal: { type: 'serve', tag: 'cold', n: 8, label: 'Serve 8 cold treats on the riverbank' }, reward: { money: 200, gems: 2, items: { pinwheels: 1 } }, farewell: 'The last boat goes round the bend at midnight, listing a little, in good spirits.',
  },
  lanternNight: {
    id: 'lanternNight', name: 'Lantern Night', season: 1, day: 10, major: true,
    desc: 'On the shortest night, each person writes down one thing on a lantern, and lets it go up. You do not have to say what. Most people do not.',
    greeting: say(`
      tobias happy | Everyone’s a lamplighter tonight. I just go round and hold the matches for... it’s nice. It’s really nice.
      hazel neutral | You write a name on it, dear. Or a worry. They weigh about the same.
      hero love | I’ve got one.`),
    recipe: 'lanternBun', supplies: { orange: 6, cardamom: 6, flour: 6, yeast: 6 }, bonus: [{ key: 'customers', value: 0.45 }, { key: 'lateHours', value: 90 }], music: 'lantern',
    goal: { type: 'serve', n: 24, label: 'Serve 24 dishes before the lanterns go up' }, reward: { money: 600, gems: 5, items: { lantern_string: 1 } }, farewell: 'You stay until you can no longer tell which ones are lanterns.',
  },
  whiskerDay: {
    id: 'whiskerDay', name: 'Whisker Day', season: 2, day: 5, major: false,
    desc: 'Honouring the mill cat who, in a year nobody can agree on, ate a mouse who may have been about to eat the last of the seed corn. Cats are served first. Cats expect this.',
    greeting: say(`
      narrator neutral | There are nine cats on the step when you open the door. They have formed a queue. It is the most orderly thing you have ever seen in this town.
      pip smug | Don’t look them in the eye. That’s how they get your wallet.`),
    recipe: 'whiskerCookies', supplies: { darkChocolate: 4, almond: 4, butter: 4, flour: 4 }, bonus: [{ key: 'customers', value: 0.2 }, { key: 'tips', value: 0.1 }], music: 'jaunty',
    goal: { type: 'serve', tag: 'crunchy', n: 8, label: 'Serve 8 crunchy treats' }, reward: { money: 260, gems: 2, items: { painting_cat: 1 } }, farewell: 'The cats depart at dusk, in order of rank. One of them nods to you.',
  },
  harvestHome: {
    id: 'harvestHome', name: 'Harvest Home', season: 2, day: 11, major: true,
    desc: 'One table down the middle of the square, as long as it needs to be. You bring what you grew. If you grew nothing, you bring yourself, and are told firmly that it counts.',
    greeting: say(`
      bram neutral | Table’s up. Hundred and ninety foot.
      lenka joy | Move those pumpkins! No, the OTHER pumpkins!
      ottoline neutral | I declare this harvest gathered. Kindly do not applaud. Oh, very well.`),
    recipe: 'harvestPie', supplies: { pumpkin: 5, apple: 5, cinnamon: 5, mapleSyrup: 5, flour: 5 }, bonus: [{ key: 'customers', value: 0.45 }, { key: 'price', value: 0.1 }], music: 'harvest',
    goal: { type: 'serve', tag: 'hearty', n: 16, label: 'Serve 16 hearty dishes at the long table' }, reward: { money: 900, gems: 5, items: { pumpkin_pile: 1, hay_bales: 1 } }, farewell: 'At the end somebody shakes out the cloth over the grass, for the birds, and for luck, and because that is how it is done.',
  },
  mittenSwap: {
    id: 'mittenSwap', name: 'The Mitten Swap', season: 3, day: 4, major: false,
    desc: 'Put one mitten in the basket, take one out. Somewhere in town, somebody is wearing the other half of your hands.',
    greeting: say(`
      hazel happy | I’ve made forty-one, all odd. It’s the only way to get people to talk to each other in this cold.
      bram shy | Mine’s... quite a small one. Blue. Got engineer’s pencil on it.`),
    recipe: 'mittenBiscuits', supplies: { ginger: 5, honey: 5, butter: 5, flour: 5 }, bonus: [{ key: 'customers', value: 0.15 }, { key: 'hearts', value: 0.5 }], music: 'hearth',
    goal: { type: 'talk', n: 3, label: 'Chat with 3 neighbours about their mittens' }, reward: { money: 320, gems: 3, items: { stockings: 1 } }, farewell: 'You have a green one and a red one. They do not match in the least. They fit.',
  },
  frostFair: {
    id: 'frostFair', name: 'The Frost Fair', season: 3, day: 11, major: true,
    desc: 'The millpond freezes thick enough to carry a stall, a fiddler, and nearly the whole of Fennimore Hollow. Nobody can remember who first suggested it. Everyone claims that it was their gran.',
    greeting: say(`
      ottoline neutral | I have inspected the ice. It is within regulations. I wrote the regulations at the edge of it, in some haste.
      gus neutral | It’ll crack.
      sunniva neutral | It will not. I have calculated it. Twice, once with Mr Finch.`),
    recipe: 'frostGlogg', supplies: { plum: 6, orange: 6, starAnise: 6, cinnamon: 6 }, bonus: [{ key: 'customers', value: 0.5 }, { key: 'price', value: 0.1 }], music: 'frost',
    goal: { type: 'serve', tag: 'warm', n: 24, label: 'Serve 24 warm things to cold hands' }, reward: { money: 1300, gems: 6, items: { winter_tree: 1 } }, farewell: 'The last skater goes round and round in the lamplight long after the music has stopped. You think it might be Ottoline. You say nothing.',
  },
};

// ---------------------------------------------------------------- ordinary days, and what gets into them
const E = {};
const ev = (id, name, when, weight, cond, who, lines, choices, effects) => {
  E[id] = { id, name, when, weight, ...(cond ? { cond } : {}), who, lines: say(lines), ...(choices ? { choices: choices.map(([text, reply, eff = {}, cost]) => ({ text, reply, ...(cost ? { cost } : {}), effects: eff })) } : {}), ...(effects ? { effects } : {}) };
};
const buff = (key, value, days = 1) => ({ buff: { key, value, days } });

ev('goose', 'The Goose', 'morning', 3, null, 'narrator', `
  narrator neutral | There is a goose in the café. The door was locked. The goose looks at the door, then at you, as if to say that this was never about the door.`,
  [['Offer it an oat cookie.', 'It accepts. It leaves. It has left you something shiny, and you choose to believe it was on purpose.', { gems: 1 }], ['Hold the door and wait.', 'Forty minutes. It walks out like a duchess leaving a disappointing play.', { xp: 15 }], ['Ask it to leave, firmly.', 'It asks you to leave, more firmly.', { customers: -1, xp: 25 }]]);
ev('lostCoach', 'Wrong Turning', 'morning', 3, { level: 4 }, 'narrator', `
  narrator neutral | A walking party has taken the wrong turning at Upper Sallow. They are eleven strong, soaked to the knee, and arguing cheerfully over a map with a dragon on it.`,
  [['"Come in, all of you!"', 'They stay for two hours, and draw your café onto the map, where the bog was.', { customers: 6 }], ['Give them directions and a bag of buns.', '"You’re very kind," says the one at the back. "We’ll tell everyone."', { ...buff('customers', 0.1, 3) }, 20]]);
ev('oldCoin', 'Under the Floorboard', 'morning', 2, null, 'narrator', `
  narrator neutral | The loose board by the dresser has come up. Beneath it is a tobacco tin, and in the tin, some coins and a note in Odalys’s hand: "For a rainy day. (It’s always the rainy ones.)"`,
  [['Spend it on the café.', 'You think that’s probably what she meant.', { money: 120 }], ['Put it back, with a little more.', 'You add a line to the note. Somebody will find it, one day.', { gems: 2 }, 40]]);
ev('kettleSong', 'The Singing Kettle', 'morning', 3, null, 'narrator', `
  narrator happy | The kettle has started to whistle in two notes instead of one. It is a nice interval. It is, unfortunately, extremely catchy.`, null, buff('tips', 0.08, 1));
ev('flourDelivery', 'One Sack Too Many', 'morning', 3, { met: 'gus' }, 'gus', `
  gus neutral | I’ve miscounted. You’ve got a sack extra. It’s probably a bad one.
  hero happy | Is it a bad one?
  gus neutral | No.`, null, { ingredients: { flour: 10 }, points: { gus: 3 } });
ev('eggSurplus', 'Productive Hens', 'morning', 3, null, 'narrator', `
  narrator neutral | Somebody has left two dozen eggs on the step with a note: "PLEASE. THEY WON’T STOP."`, null, { ingredients: { egg: 14 } });
ev('milkShort', 'No Milk Today', 'morning', 2, { level: 3 }, 'narrator', `
  narrator neutral | The cart from Dunmore Farm has not come. The cow called Margaret Elizabeth has got into the lane, and will discuss it with nobody.`,
  [['Walk up and talk to Margaret Elizabeth.', 'You tell her about your week. She walks home beside you, carrying nothing, but companionably.', { ingredients: { milk: 12 }, xp: 20 }], ['Buy in from Lenka.', 'She charges the neighbour price, and smiles.', { ingredients: { milk: 10 } }, 25]]);
ev('beeSwarm', 'A Visiting Swarm', 'morning', 2, { season: 0, met: 'henrik' }, 'henrik', `
  henrik neutral | Good morning. Do not be alarmed. There are nine thousand of my colleagues on your sign.
  henrik neutral | They are house-hunting. They have heard good things.`,
  [['Let them finish their meeting.', 'They hum there until noon, in the shape of a small brown bear. People come from three streets away to look.', { customers: 4, points: { henrik: 6 }, ingredients: { honey: 6 } }], ['Ask if they could meet a little further along.', 'Henrik passes it on. There is a pause. "They say you had only to ask," he says, visibly moved.', { points: { henrik: 4 }, ingredients: { honey: 3 } }]]);
ev('signTilt', 'One Inch Crooked', 'morning', 2, { met: 'maud' }, 'maud', `
  maud neutral | Your sign. It was one inch crooked. It is now one and a half. I am not made of patience.`,
  [['Climb up and fix it.', 'You get it perfectly level. "Hm," says Maud. "It looks smug." By lunchtime it has slipped an inch.', { points: { maud: 5 }, xp: 10 }], ['"It’s character."', '"It is negligence with a ribbon on," says Maud, and looks rather pleased with that.', { points: { maud: 3 } }]]);
ev('paintSpill', 'Fourteen Tins of Blue', 'morning', 2, { met: 'wren' }, 'wren', `
  wren shy | So. Funny story. There’s a bit of blue outside your door. It’s shaped like Portly Hill. It’s about the size of Portly Hill.`,
  [['"Leave it. It’s cheerful."', 'By noon a dozen children are playing at being fish.', { customers: 3, points: { wren: 6 } }], ['Turn it into something together.', 'It becomes a pond. A painted duck appears in it overnight. Nobody confesses.', { points: { wren: 8 }, gems: 1 }, 15]]);
ev('fitzTest', 'A Small Favour', 'morning', 2, { met: 'fitz' }, 'fitz', `
  fitz joy | I’ve built a thing that stirs! Automatically! Can I try it on your batter? It’s safe! It’s only ever got loose the once!`,
  [['"Go on, then."', 'It stirs superbly. It then stirs the curtains. The batter, though, has never been so smooth.', { ...buff('cookSpeed', 0.12, 2), points: { fitz: 7 } }], ['"Outside, Fitz."', 'You watch it stir the hedge. He takes careful notes. The hedge has never looked better.', { points: { fitz: 4 }, xp: 15 }]]);
ev('pipStakeout', 'Stake-Out', 'open', 3, { met: 'pip' }, 'pip', `
  pip neutral | I need to hide under your counter. For work. How long can I stay?`,
  [['"As long as you’re quiet."', 'She lasts nine minutes, which is a personal best. She has found four coins and a hairpin.', { money: 24, points: { pip: 5 } }], ['"Only if you help with the washing up."', '"Undercover," she says, tying on the apron. "Good thinking."', { ...buff('staffSpeed', 0.05, 1), points: { pip: 6 } }]]);
ev('hiccups', 'The Hiccups', 'open', 2, null, 'narrator', `
  narrator neutral | The gentleman at table two has had the hiccups for eleven minutes. Everyone in the café has become involved.`,
  [['Suggest a spoonful of honey.', 'Silence. He hiccups once more, softly, as if remembering someone. Then nothing. The room applauds.', { hearts: 1, xp: 20 }], ['Jump out at him.', 'It does not work on him. It does cure the lady at table five of a headache she had not mentioned.', { money: 30 }]]);
ev('proposal', 'A Ring in the Pudding', 'open', 2, { level: 8 }, 'narrator', `
  narrator shy | A young man with extremely clean ears slides something small and bright across the counter. "Could it go in a cake?" he whispers. "Without her eating it?"`,
  [['Put it on top, where it can be seen.', 'She sees it. She says yes before he has finished falling off the chair.', { hearts: 2, money: 90 }], ['Tell him to just ask.', 'He walks over. He opens his mouth. She says, "I thought you’d never." It’s the best thing you serve all day.', { hearts: 1, gems: 2 }]]);
ev('chessMatch', 'Move Forty-One', 'open', 2, { level: 6 }, 'narrator', `
  narrator neutral | Two old men have been playing the same game of chess in your corner since Monday. They have ordered one tea. They are using the sugar bowl as a rook.`,
  [['Refill the tea.', 'One of them looks up. "Is it Thursday?" he says, wonderingly.', { hearts: 1 }, 6], ['Ask who’s winning.', '"We are," they both say.', { xp: 25 }]]);
ev('wrongCoat', 'The Wrong Coat', 'open', 2, null, 'narrator', `
  narrator neutral | Somebody has gone home in somebody else’s coat, who has gone home in somebody else’s. There is one coat left on the stand. It belongs to no one present. It is nice.`,
  [['Start a list and sort it out.', 'It takes five households and a pot of tea. By the end, two families who had not spoken since the flood have arranged a supper.', { hearts: 1, xp: 30 }], ['Leave the coat where it is.', 'It is still there in the evening. The day after, it’s gone, and there’s a jar of plums hanging in its place.', { ingredients: { plum: 6 } }]]);
ev('foodFight', 'Diplomatic Incident', 'open', 2, { level: 5 }, 'narrator', `
  narrator surprised | Two children have disagreed about a bun. One of them has thrown the bun. The bun has struck the Mayor.`,
  [['Hand the Mayor a bun.', 'She considers it, and the child, and thirty years of public service. It is an excellent throw.', { hearts: 2, money: -10 }], ['Declare an amnesty.', 'Ottoline has it minuted. "The bun," she dictates, "was not at fault."', { points: { ottoline: 4 }, xp: 25 }]]);
ev('buskers', 'Three Fiddles and a Spoon', 'open', 3, { season: [0, 1, 2] }, 'narrator', `
  narrator happy | A family of travelling players has set up outside. The youngest is on the spoons, and is very much the star.`,
  [['Bring them out something to eat.', 'They play until closing, and nobody who passes manages to keep on passing.', { customers: 5 }, 25], ['Ask to borrow a turn on the spoons.', 'You are dreadful. It draws a crowd.', { customers: 3, xp: 20 }]]);
ev('inspector', 'Form Twenty-Two', 'open', 1, { level: 9 }, 'narrator', `
  narrator neutral | A small man with a large briefcase is running one finger along the top of your doorframe. "County," he says. "Hygiene. I’m not here."`,
  [['"Then you won’t be wanting cake."', 'He looks at the cake. He looks at his form. "I could be here for ten minutes," he says.', { ...buff('customers', 0.08, 3) }], ['Show him the kitchen, all of it.', 'He finds nothing to write down, and seems lost. You give him a pencil and he draws your cat.', { xp: 60, gems: 1 }]]);
ev('rivalCart', 'Cut-Price Coffee', 'open', 2, { level: 10 }, 'narrator', `
  narrator neutral | A man has parked a cart opposite with a sign: COFFEE, HALF PRICE. Yours is still a queue. His is a man, and a sign.`,
  [['Take him over a proper cup.', 'He drinks it. He is silent for some time. Then he turns his sign round, writes on the back, and holds it up: GO THERE.', { customers: 5 }], ['Leave him be.', 'By three he is at your corner table with his feet in a bucket. It turns out he’s called Neville and has had a very hard year.', { money: 40, xp: 30 }]]);
ev('storyHour', 'Story Hour', 'open', 2, { met: 'noor' }, 'noor', `
  noor neutral | (There are fourteen children in my kitchen and it’s raining in the pantry. Might I read to them here? We’ll be very quiet.)
  narrator neutral | They will not be very quiet.`,
  [['"Of course. I’ll do cocoa."', 'Hettie the Unhelpful Duck gets a standing ovation, a second reading, and one marriage proposal.', { points: { noor: 8 }, hearts: 1 }, 18], ['"Only if I can do the duck’s voice."', 'It turns out you have a gift. A small girl asks you to sign her hand.', { points: { noor: 7 }, xp: 40 }]]);
ev('candleEvening', 'The Lamps Go Out', 'evening', 2, { level: 7 }, 'narrator', `
  narrator neutral | Every light in the street goes out at once. From the direction of Fitz’s shed there comes a small, clear "Sorry!"`,
  [['Light every candle you own.', 'Nobody goes home. Somebody starts a song. When the lamps come back on, somebody else gets up and turns yours off again.', { money: 80, hearts: 1 }, 10], ['Send everyone home with a candle each.', 'You stand at the door and watch the little lights go away from each other, down all the different streets.', { gems: 1, hearts: 1 }]]);
ev('nightCat', 'Somebody at the Back Door', 'evening', 2, { level: 3 }, 'narrator', `
  narrator neutral | Two eyes by the coal shed. When you look, they close. When you look away, they are nearer.`,
  [['Leave out a saucer.', 'In the morning it is clean, and there is one muddy paw print exactly in the centre, like a seal on a letter.', { special: 'catVisit', gems: 1 }], ['Sit on the step and say nothing.', 'You are both very good at it.', { xp: 25, special: 'catVisit' }]]);
ev('lateGuest', 'After Closing', 'evening', 2, { level: 5 }, 'narrator', `
  narrator neutral | The chairs are up and the sign is turned when somebody taps at the glass. A young mother, a sleeping baby, and a look that you have seen on Ines.`,
  [['Take one chair back down.', 'She drinks her tea in four minutes, without a word. At the door she says, "That was the whole of today." You know what she means.', { hearts: 1, xp: 35 }], ['Pack her a box to take home.', 'The next day there’s a drawing pushed under the door. It might be you. It might be a horse. You pin it up.', { gems: 1, xp: 15 }, 12]]);
ev('starGazing', 'The Ladle, a Bit Left', 'evening', 2, { met: 'cosmo', weather: ['sunny', 'cloudy'] }, 'cosmo', `
  cosmo joy | Come outside, come out! Bring a coat! It’s exactly where I said that it would be!`,
  [['Go out in your apron.', 'He shows you Saturn. It is very small and entirely real. You had not known you were going to cry about it.', { points: { cosmo: 8 }, xp: 30 }], ['Call everybody else out, too.', 'Nineteen people stand in the road with their heads back. Nobody says anything for almost a minute.', { points: { cosmo: 6 }, hearts: 1 }]]);
ev('letterHome', 'Dictation', 'evening', 1, { met: 'hazel' }, 'hazel', `
  hazel neutral | Would you write a letter for me, dear? My hands won’t hold the line. It’s to my husband. I know. I know he is. I like to keep him up to date.`,
  [['Write down every word.', '"...and there’s someone nice at the café now," she finishes. "You’d like their elbows." You fold it. She puts it in her knitting.', { points: { hazel: 10 } }], ['Ask her what he’d write back.', 'She laughs until she has to hold the table. "Oh, he’d say, where’s my tea?"', { points: { hazel: 9 }, xp: 15 }]]);
ev('frozenPump', 'Frozen Pump', 'morning', 3, { season: 3 }, 'narrator', `
  narrator neutral | The pump is frozen. The bucket is frozen to the pump. A sparrow is standing on the bucket, reviewing the situation.`,
  [['Boil snow.', 'It takes an hour and it tastes, very faintly, of the sky.', { xp: 25 }], ['Send for Fitz.', 'He fixes it with a candle, a trumpet and a run-up. There’s hot water now. There had never been hot water.', { ...buff('cookSpeed', 0.08, 3), points: { fitz: 4 } }, 20]]);
ev('snowedIn', 'Snowed In', 'open', 2, { season: 3, weather: 'snow', level: 5 }, 'narrator', `
  narrator neutral | The snow has reached the sills. Nobody can get in. More to the point, nobody can get out.`,
  [['"Then I suppose it’s supper."', 'You use up everything in the pantry that is leaning. Gus tells a story with a happy ending, by accident.', { hearts: 2, xp: 50 }, 20], ['Hand round shovels.', 'They dig a path to your door before they dig one to their own.', { customers: 4, money: 50 }]]);
ev('leafPile', 'A Very Good Pile', 'morning', 3, { season: 2 }, 'narrator', `
  narrator neutral | You have swept all of the leaves into one enormous, perfect heap. You lean on the broom. The heap looks at you.`,
  [['Jump in.', 'You were not alone in there. Inspector Button is furious.', { xp: 30, gems: 1 }], ['Leave it for the children.', 'There are eleven children in it by ten o’clock. Also Doctor Marrow.', { customers: 3 }]]);
ev('heatwave', 'Too Hot to Argue', 'open', 3, { season: 1, weather: 'sunny' }, 'narrator', `
  narrator neutral | It is so hot that the butter has given up. Two people have fallen asleep in the shade of a third.`,
  [['Wheel the ice tub out to the street.', 'You sell nothing for ten minutes, because everybody has their faces in it. Then you sell everything.', { money: 90, customers: 3 }, 15], ['Close the shutters, whisper, serve slowly.', 'It becomes the sort of afternoon that people remember as an entire summer.', { ...buff('patience', 0.15, 2) }]]);
ev('frogRain', 'After the Rain', 'morning', 2, { weather: ['rain', 'storm'] }, 'narrator', `
  narrator neutral | There are frogs. Not a plague of them. More of a committee.`,
  [['Escort them back to the river.', 'It takes a bucket and nine trips. On the last, one of them turns round and says, clearly, "Plunk."', { xp: 30 }], ['Let them sort it out themselves.', 'By lunch they have formed two lines and left. Something has eaten all your greenfly.', { ...buff('gardenYield', 0.15, 3) }]]);
ev('mushroomNight', 'Glowing, Slightly', 'morning', 2, { level: 16, met: 'marisol' }, 'marisol', `
  marisol smug | I’ve got too many of these. They’re keeping the horse awake.
  narrator neutral | The basket is, very gently, lighting up the underside of her chin.`,
  [['Take them off her hands.', '"No charge," she says, and looks as shocked as you are.', { ingredients: { wildMushroom: 4 }, points: { marisol: 4 } }], ['Insist on paying.', 'She takes it. She bites the coin. "Genuine," she says, and it’s you that she’s looking at.', { ingredients: { wildMushroom: 6 }, points: { marisol: 9 } }, 40]]);
ev('mysteryParcel', 'No Return Address', 'morning', 2, { level: 8 }, 'narrator', `
  narrator neutral | A parcel, nine years late, addressed in blue pencil to THE CAFÉ. Inside, somebody long ago has packed a single perfect cup in a great deal of straw.`,
  [['Put it on the shelf with the others.', 'It fits the empty hook exactly. You had thought that hook was a spare.', { gems: 2 }], ['Use it for the next person through the door.', 'It is a child, who takes it in both hands and is, for the first time in her life, careful.', { hearts: 1, xp: 30 }]]);
ev('bookFound', 'Between the Pages', 'evening', 2, { level: 6 }, 'narrator', `
  narrator neutral | A slip of paper falls out of Odalys’s recipe book. It isn’t a recipe. It’s a list: "Buy string. Be nicer to Lenka. Fix the hinge (C. to do!). Buy more string."`,
  [['Pin it up in the kitchen.', 'You buy some string. It does seem to help.', { ...buff('quality', 0.06, 3) }], ['Put it back where it was.', 'Some things are a bookmark for a reason.', { gems: 1, xp: 20 }]]);
ev('goatReturns', 'The Goat', 'open', 2, { level: 10 }, 'narrator', `
  narrator surprised | The goat is in the café. It is eating the menu. It appears to be reading it first.`,
  [['Take its order.', 'It would like the salad. It pays with someone else’s glove.', { xp: 35, customers: 2 }], ['Shout for Maud.', 'Maud says one word to it. You did not catch the word. The goat did.', { points: { maud: 6 } }]]);
ev('schoolTrip', 'Two by Two', 'open', 2, { level: 7, season: [0, 1, 2] }, 'narrator', `
  narrator neutral | Twenty children in pairs, holding a rope. At the front, a teacher with the eyes of someone who has counted to twenty nine hundred times today.`,
  [['Cookies for everyone.', 'There’s silence. It is the first silence that she has heard since Monday. She writes you a letter about it.', { hearts: 1, customers: 4 }, 30], ['Coffee for the teacher.', 'You put her in the armchair and count the children for her. There are twenty-one. Nobody can account for it.', { xp: 45, gems: 1 }]]);
ev('lostTooth', 'Evidence', 'open', 2, null, 'narrator', `
  narrator surprised | A small boy holds up a toffee. There is a tooth in it. He is overjoyed. His mother is less so.`,
  [['Wrap it in a napkin, with a ribbon.', 'He carries it home in both hands, like a crown.', { hearts: 1 }], ['Offer him soup.', '"I’ll be able to drink it through the HOLE," he says, awed.', { money: 18, xp: 15 }]]);
ev('honestThief', 'An Honest Thief', 'evening', 1, { level: 9 }, 'narrator', `
  narrator neutral | At closing you find a coin on the counter and a note: "I took a bun last winter when I had no money. Sorry. It was a really good bun."`,
  [['Keep the coin.', 'You put it in a frame, next to nothing in particular.', { gems: 1 }], ['Leave a bun on the step, with a note.', 'In the morning, the bun is gone. So’s the note. There’s a new note. It just says "!!!"', { hearts: 1, xp: 25 }]]);
ev('twinTrouble', 'Overby Versus Overby', 'open', 2, { staff: 'nell' }, 'nell', `
  nell joy | Ned says he can carry nine cups! I can carry TEN!
  narrator surprised | There’s a pause, of the sort that comes before crockery.`,
  [['"Prove it. With the tin ones."', 'It’s a draw. Nell demands a recount.', { ...buff('staffSpeed', 0.12, 2) }], ['"I need you both in one piece."', '"Technically we started as one piece," says Ned, from somewhere behind a tower of saucers.', { xp: 40 }]]);
ev('staffBirthday', 'Somebody’s Birthday', 'morning', 2, { staff: true, level: 6 }, 'narrator', `
  narrator happy | There’s a paper crown on the hook with the aprons. Nobody will say whose birthday it is. Everybody is grinning at everybody else.`,
  [['Bake something with candles in.', 'It turns out to be nobody’s. They only wanted to see if you’d do it. There’s cake, though.', { ...buff('staffSpeed', 0.15, 2), hearts: 1 }, 30], ['Everybody gets a turn in the crown.', 'You serve until dusk in a crown with a lamb chop drawn on it. Tips are remarkable.', { ...buff('tips', 0.15, 1) }]]);
ev('gardenGnome', 'He Was Not There Yesterday', 'morning', 2, { zone: 'garden' }, 'narrator', `
  narrator neutral | There is a small stone man in the carrots. He has a fishing rod. He was not there yesterday.`,
  [['Let him stay.', 'The carrots come up straighter near him. You prefer not to think about why.', { ...buff('gardenGrowth', 0.2, 3) }], ['Ask Pip to investigate.', 'She interviews him for an hour. "He’s good," she reports. "Didn’t crack once."', { points: { pip: 5 }, xp: 20 }]]);
ev('moleMail', 'Molehills', 'morning', 2, { zone: 'garden', season: [0, 2] }, 'narrator', `
  narrator neutral | Seven molehills, in a line, leading from the garden gate to the back step. It has the feeling of a message.`,
  [['Fill the pots with the lovely loose soil.', 'Best potting compost in three valleys. You leave out a worm by way of thanks.', { ...buff('gardenYield', 0.2, 3) }], ['Follow them the other way.', 'They end at the old plum tree. Under it, there’s a rusted trowel with an O burned into its handle.', { gems: 2 }]]);
ev('sunSpot', 'The Patch of Sun', 'open', 2, { weather: 'sunny' }, 'narrator', `
  narrator happy | There’s a patch of sun on the floor. The cats, the dogs, two pensioners and a postbag are all in it. As it moves, so do they.`, null, buff('patience', 0.1, 1));
ev('perfectDay', 'Nothing Whatsoever', 'open', 2, { level: 4 }, 'narrator', `
  narrator love | Nothing happens. The door opens and closes. Somebody laughs. You dry a cup. You find yourself thinking, quite distinctly: remember this one.`, null, { gems: 1, xp: 20 });
ev('coachParty', 'The Noon Coach', 'open', 3, { project: 'bridge' }, 'narrator', `
  narrator happy | The noon coach has a loose wheel and thirty hungry passengers. The driver takes off his hat to you. "Nobody’s in any hurry," he says. "Are we?" Nobody is.`,
  [['Push the tables together.', 'By the time the wheel is mended, none of them can find their gloves, their tickets, or any reason to leave.', { customers: 8 }], ['Send trays out to the bridge.', 'They eat with their legs hanging over the river. Linus rows underneath, taking orders for seconds.', { customers: 5, points: { linus: 6 } }]]);
ev('millFlour', 'Fine as Smoke', 'morning', 2, { project: 'windmill' }, 'gus', `
  gus shy | First sack off the top stone. It’s ... all right. It’s all right! I’ve checked it for weevils and everything. I don’t know what to do with myself.`, null, { ingredients: { flour: 20, oats: 10 }, points: { gus: 5 }, buff: { key: 'quality', value: 0.05, days: 2 } });
ev('minuteOwed', 'The Weekly Minute', 'evening', 2, { project: 'clocktower' }, 'narrator', `
  narrator neutral | It’s your turn to give the clock back its minute. Ninety-one stairs, a flask of tea, a brass key that fits your hand.`,
  [['Take your time coming down.', 'All of the lamps are lit. You can see your own window. From up here it looks like the first one.', { gems: 2, xp: 60 }], ['Take somebody with you.', 'You sit on the ledge with your legs dangling, passing the cup back and forth. Neither of you mentions the time.', { hearts: 2 }]]);

export const EVENTS = E;
