import { say } from './_text.js';

// state.projects[id] = number of finished stages. Each stage needs its money and items handed over, then plays `beat`.
export const PROJECTS = {
  fountain: {
    id: 'fountain', name: 'The Dry Fountain', level: 6, lead: 'fitz',
    desc: 'Three stone herons around a basin full of leaves. It has not run properly since the Wet Spring, except for the nine minutes nobody talks about.',
    stages: [
      { name: 'Clear the basin', cost: 400, beat: say(`
        narrator neutral | It takes a morning. Under the leaves: eleven buttons, a boot, a wooden duck on wheels, and four hundred green coins.
        pip surprised | Those are WISHES. You can’t spend those. That’s stealing from the future.
        maud neutral | Put them back when you are done. In the same order, if possible.`) },
      { name: 'Mend the herons', cost: 700, beat: say(`
        bram neutral | Middle one’s lost its beak.
        hero neutral | Can you carve a new one?
        bram neutral | Out of stone? No. Out of oak. ... It’ll look like it’s eating a biscuit.
        bram happy | I don’t mind that.`) },
      { name: 'The left-hand thread', cost: 900, items: { butter: 6 }, beat: say(`
        fitz shy | Everybody’s come. They’re all standing a very long way back.
        narrator neutral | He turns the valve the other way. Left. Something deep under the square clears its throat.
        fitz surprised | Oh.
        narrator joy | One heron coughs. Then all three stand up straight in white water, and somewhere behind you Maud Pennywhistle laughs out loud, and pretends it was Gus.`) },
    ],
    bonus: [{ key: 'customers', value: 0.05 }, { key: 'patience', value: 0.04 }], bonusText: 'Passers-by stop to look: 5% more customers, a little more patient.',
    done: say(`
      narrator happy | It is a small fountain. By evening everyone has found a reason to walk past it.
      hazel happy | Listen to that. The square’s got its voice back. I’d forgotten it was a contralto.`),
  },
  lamps: {
    id: 'lamps', name: 'Thirty-One Lamps', level: 9, requires: 'fountain', lead: 'tobias',
    desc: 'The gas main cracked in the flood. The posts are still here, a bit crooked, being visited every evening by one man with nothing to light.',
    stages: [
      { name: 'Straighten the posts', cost: 1200, beat: say(`
        bram neutral | All plumb. Except nineteen.
        tobias shy | Could you leave nineteen? It’s just that it’s always...
        bram neutral | Didn’t touch it.`) },
      { name: 'Mend the main', cost: 2000, beat: say(`
        ines neutral | I’m told Fitz is working underground, with gas, and a hammer.
        elowen neutral | It’s fine! He’s got a bucket!
        ines neutral | I’ll be at the surgery. I’ll put out the big bandages.`) },
      { name: 'Glass and mantles', cost: 2800, items: { cocoa: 8 }, beat: say(`
        tobias neutral | It’s got to be done at dusk. Not dark. There’s about nine minutes when it’s... you want to catch it before it knows.
        narrator neutral | One. Two. He walks, he reaches up, he moves on. Windows open above the shops. Nobody calls out. Seven sticks, and he waits for it.
        tobias surprised | There’s people coming out. Why’s everybody coming out?
        hero love | They want to walk home the long way, Tobias.`) },
    ],
    bonus: [{ key: 'lateHours', value: 60 }, { key: 'tips', value: 0.05 }], bonusText: 'Lit streets: stay open an hour later, and evening guests tip better.',
    done: say(`
      narrator happy | From the ridge you can see it now: a loose gold thread, one stitch slightly crooked.
      gus neutral | Gas bill’ll be shocking.
      gus shy | ... Looks all right, though.`),
  },
  mural: {
    id: 'mural', name: 'The Flood Wall', level: 12, requires: 'lamps', lead: 'wren',
    desc: 'Forty feet of brick with a brown line along it at about the height of your chest. Everybody knows what it is. Nobody looks.',
    stages: [
      { name: 'Scrape and prime', cost: 2200, beat: say(`
        wren neutral | It’s white now. A great big blank. Do you know how rude that is? It just stands there, ASKING.
        rook neutral | Nice line, though. The brown one. You going to cover it?
        wren neutral | Everyone keeps asking me that. ... No. You can’t start a picture by lying.`) },
      { name: 'Fourteen tins of blue', cost: 3300, items: { blueberry: 8 }, beat: say(`
        narrator neutral | The river goes in first. It takes all fourteen tins, and eight punnets of blueberries.
        wren smug | They’re for me. I’m on a ladder all night. An artist needs fruit.`) },
      { name: 'Everybody', cost: 4500, beat: say(`
        wren neutral | I’m doing the people. Tell them just to walk past normally.
        narrator joy | Nobody in Fennimore Hollow has ever walked past anything less normally. Aurelio goes by nine times. Ottoline goes once, in profile, very slowly.
        henrik neutral | You have forgotten the bees.
        wren happy | Top left. All forty thousand. I did them with a toothpick.`) },
    ],
    bonus: [{ key: 'cozy', value: 40 }, { key: 'hearts', value: 0.1 }], bonusText: 'The town sees itself: +40 cosiness, and friendships grow 10% faster.',
    done: say(`
      ottoline sad | She has painted me carrying a mattress.
      hero neutral | Did you carry a mattress?
      ottoline shy | Four. I had supposed that nobody saw.`),
  },
  market: {
    id: 'market', name: 'The Market Hall', level: 14, requires: 'fountain', lead: 'lenka',
    desc: 'An iron roof, forty hooks, and one stall. Lenka has been holding a weekly market by herself for nine years, out of spite.',
    stages: [
      { name: 'Patch the roof', cost: 4000, beat: say(`
        lenka happy | Nine years I’ve sold cabbages under that hole. I know every drip by name. That one’s Dennis.
        bram neutral | Fixed.
        lenka surprised | ... Bye, Dennis.`) },
      { name: 'Eleven stalls', cost: 7000, beat: say(`
        lenka joy | Write to them! Cheese from Lower Sallow! The pickle sisters! That awful man with the brushes!
        hero happy | You said you hated the man with the brushes.
        lenka love | I DO! Oh, I’ve MISSED it!`) },
      { name: 'First bell', cost: 9000, items: { apple: 20, tomato: 12, cheese: 8 }, beat: say(`
        narrator neutral | Six in the morning. She has the bell rope wound round her fist, and she isn’t pulling it.
        lenka shy | What if nobody comes?
        maud neutral | Somebody is standing on my foot, Lenka Varrow, and there are sixty people standing on theirs. Ring the wretched bell.`) },
    ],
    bonus: [{ key: 'ingredientCost', value: -0.12 }, { key: 'rareStock', value: 4 }], bonusText: 'Competition at last: ingredients cost 12% less, with more rare goods each day.',
    done: say(`
      lenka joy | He undercut me on leeks! In front of everybody! The NERVE!
      narrator love | You have never seen anyone so happy.`),
  },
  library: {
    id: 'library', name: 'The Library', level: 17, requires: 'market', lead: 'noor',
    desc: 'The roof came down in the Wet Spring. The books live in Noor’s kitchen, bath, and wardrobe, in order.',
    stages: [
      { name: 'A roof, first of all', cost: 7000, beat: say(`
        noor neutral | (I’ll be standing in the middle of it, on the night of the first rain. I won’t believe it otherwise.)
        narrator neutral | It rains on the Thursday. She stands there for two hours with her palms turned up. They stay dry.`) },
      { name: 'Nine miles of shelf', cost: 12000, beat: say(`
        bram neutral | It’s not nine miles.
        noor neutral | (It’s a figure of speech.)
        bram neutral | It’s four hundred and eleven feet. ... I’ll do a bit extra.`) },
      { name: 'The long line', cost: 16000, items: { greenTea: 12, plum: 8 }, beat: say(`
        narrator neutral | There is one wheelbarrow and nine thousand books. So the town stands in a line from Noor’s kitchen to the library steps, four hundred people long, and passes them along.
        gus neutral | "Hettie the Unhelpful Duck"? This has got jam on it.
        ines happy | Careful with that one. It’s mine next.
        narrator love | It takes until midnight. Tobias holds the lamp. Not one is out of order.`) },
    ],
    bonus: [{ key: 'masteryXp', value: 0.25 }, { key: 'hints', value: 1 }, { key: 'xp', value: 0.05 }], bonusText: 'Every cookbook in the uplands: recipes master 25% faster, clearer experiment hints, 5% more experience.',
    done: say(`
      noor shy | (I had a speech. It’s four pages. I’m just going to say: come in.)`),
  },
  bandstand: {
    id: 'bandstand', name: 'The Bandstand', level: 20, requires: 'mural', lead: 'aurelio',
    desc: 'Eight posts and a wedding-cake roof, with a goat in it. There was to be a farewell concert here on the evening the river rose.',
    stages: [
      { name: 'Evict the goat', cost: 8000, items: { carrot: 12 }, beat: say(`
        aurelio angry | He has eaten the overture!
        maud neutral | I know that goat. He owes me a letter.
        narrator neutral | It takes twelve carrots, one aria, and Ottoline saying "Sir" in a particular tone.`) },
      { name: 'Raise the roof', cost: 16000, beat: say(`
        sunniva neutral | The dome is not structurally necessary.
        aurelio surprised | Not NECESSARY? Madam! Neither is the KNEE of a DANCER! Neither is the MOON!
        sunniva neutral | ... I will allow for the dome.`) },
      { name: 'A clear evening', cost: 23000, beat: say(`
        cosmo shy | I went down to look at the river. I’m going to sit by it, if that’s all right. I’ve got a bell.
        aurelio neutral | Bellweather. Nine years I have blamed you for the rain.
        cosmo sad | I know.
        aurelio shy | I have been thinking it was a very good excuse. I do not think I could have sung it, that night. I think I was relieved. Here. It is a chair. For by the river. You will hear perfectly well from there.`) },
    ],
    bonus: [{ key: 'tips', value: 0.12 }, { key: 'customers', value: 0.05 }], bonusText: 'Music every evening: 12% better tips and 5% more customers.',
    done: say(`
      narrator love | He sings it in G. When it climbs beyond him, he opens his hand, and another voice goes up for it from the back of the crowd.
      ottoline shy | Somebody had to.`),
  },
  bridge: {
    id: 'bridge', name: 'The Wend Bridge', level: 25, requires: 'bandstand', lead: 'sunniva',
    desc: 'Two stumps and a gap. On the far side the coach road goes on, over the hill, to everywhere else.',
    stages: [
      { name: 'Soundings', cost: 12000, beat: say(`
        sunniva neutral | I need to know where the bed is firm. The charts are nine years old.
        linus neutral | There’s a shelf, there. Then it drops. Then there’s gravel, that’s good all the way over to the alder. I’ve been putting an oar on it four times a day.
        sunniva surprised | That is ... extremely precise. Why are you helping me?
        linus happy | Well. You’ll want to put it in the right place.`) },
      { name: 'Three arches', cost: 28000, items: { potato: 20, leek: 12, trout: 6 }, beat: say(`
        narrator neutral | Forty people cut stone through the short days, and you feed every one of them. Linus’s chowder goes out in milk churns.
        bram neutral | She checks every joint.
        hero neutral | Do you mind?
        bram shy | I leave the last one a bit proud. So she’s got something to say.`) },
      { name: 'The keystone', cost: 40000, beat: say(`
        sunniva neutral | It is only the last stone. Structurally, they all matter equally.
        narrator neutral | She is holding a brass plate in a grey wool sock. KRELL, it says, and beneath the old date there is room for another.
        sunniva sad | I would like the town to stand on it now, please. All four hundred and twelve. I will be underneath.`) },
    ],
    bonus: [{ key: 'customers', value: 0.15 }, { key: 'price', value: 0.05 }], bonusText: 'The coach road is open: 15% more customers, and travellers pay 5% more.',
    done: say(`
      narrator joy | It holds. Of course it holds. Saffi is the first one over, no hands, ringing a bell.
      narrator neutral | Behind her, at walking pace, comes the first coach in nine years. The driver looks down at the square, the fountain, the lamps.
      narrator love | "Is this Fennimore Hollow?" he says. "I was told that it had closed."`),
  },
  windmill: {
    id: 'windmill', name: 'Tamsin’s Mill', level: 29, requires: 'bridge', lead: 'gus',
    desc: 'It has not turned since a sail went over the ridge "like a goose". Its miller has oiled it every Sunday regardless.',
    stages: [
      { name: 'Find the sail', cost: 18000, beat: say(`
        gus surprised | A farmer’s wife brought this. Nine years, it’s been the roof on her hen house. Says she’s sorry. Says they were very happy hens.
        rook neutral | It’s got a massive hole in it.
        gus neutral | Well, it would have.
        rook neutral | I could do something with a hole.`) },
      { name: 'Dress the stones', cost: 30000, beat: say(`
        gus neutral | You’ve got to cut the furrows by hand. Mine shake a bit now.
        narrator neutral | Rook takes the chisel off him without saying anything. He puts his hands over theirs for the first cut, and then he doesn’t need to.
        gus shy | ... That’s it. That’s how your mum held it.`) },
      { name: 'Let go the brake', cost: 42000, items: { oats: 20, hazelnut: 10 }, beat: say(`
        gus neutral | It won’t work.
        rook neutral | Grandad.
        gus neutral | I’m only saying.
        rook happy | Grandad. Eat something, and pull the lever.`) },
    ],
    bonus: [{ key: 'ingredientCost', value: -0.08 }, { key: 'cookSpeed', value: 0.1 }], bonusText: 'Flour as fine as smoke: ingredients cost 8% less and everything cooks 10% faster.',
    done: say(`
      narrator joy | There is a great black bird painted around the mended hole. Standing still, it is a mess of lines. Turning, it flies.`),
  },
  gate: {
    id: 'gate', name: 'The Old Gate', level: 33, requires: 'windmill', lead: 'ottoline',
    desc: 'Two towers and an arch, chained shut since the coach stopped. The sign on it says CLOSED in excellent handwriting.',
    stages: [
      { name: 'Cut the chain', cost: 22000, beat: say(`
        ottoline neutral | I have the key. I have always had the key. I carried it in my reticule for nine years, in case I should wake up braver.
        maud neutral | Well? Are you awake?
        ottoline shy | Hold my hat, Maud.`) },
      { name: 'Mend the towers', cost: 36000, beat: say(`
        marisol happy | I’ve been in and out of six hundred gates. Do you know what you look at first? It’s not the arch. It’s whether somebody’s swept.
        narrator neutral | In the morning, somebody has swept.`) },
      { name: 'New words over the arch', cost: 50000, items: { rose: 10, rosemary: 10 }, beat: say(`
        ottoline neutral | The council has debated the inscription for eleven hours. There were forty-one proposals. Mr Quill’s ran to four stanzas.
        hero neutral | What did you choose?
        narrator love | COME IN, it says. And on the other side, where you see it as you leave: IT’LL STILL BE HERE.
        wren sad | That’s ... who told them that? That’s what she said to me.`) },
    ],
    bonus: [{ key: 'customers', value: 0.12 }, { key: 'gemChance', value: 0.15 }], bonusText: 'An open gate: 12% more customers, and travellers leave thistledown behind.',
    done: say(`
      narrator happy | They leave it open that night, and every night after. Hush the fox is the first to use it. She does so as if it had been built for her.`),
  },
  clocktower: {
    id: 'clocktower', name: 'The Clock Tower', level: 37, requires: 'gate', lead: 'fitz',
    desc: 'Stopped at ten past four. For nine years nobody in the square has made a plan without first subtracting something.',
    stages: [
      { name: 'Ninety-one stairs', cost: 30000, beat: say(`
        narrator neutral | At the top, dust, pigeons, and a great brass movement, all in order but for one gap the size of a biscuit.
        fitz surprised | It’s not broken. It’s waiting for a part.
        narrator neutral | On the ledge stand two teacups. One of them has the milk in first.`) },
      { name: 'Clean the movement', cost: 48000, beat: say(`
        fitz neutral | Six hundred pieces. I’ve laid them all out in the town hall, in order. Nobody sneeze.
        henrik neutral | The bees have a suggestion about the third wheel.
        fitz surprised | ... They’re RIGHT.`) },
      { name: 'The escape wheel', cost: 72000, items: { blackTea: 20, honeyflower: 6 }, beat: say(`
        saffi neutral | I’ve got a parcel. It’s from a shop in Sallowmere. It’s for "The Town Clock, Fennimore Hollow". There’s no sender on it.
        narrator neutral | Inside, wrapped in a yellow waistcoat, is a small brass wheel. It has been polished so often, by somebody’s thumb, that the edges are soft.
        fitz shy | It’s nine years old, this. He’s had it the whole time.`) },
    ],
    bonus: [{ key: 'xp', value: 0.1 }, { key: 'price', value: 0.08 }, { key: 'dailyMoney', value: 400 }], bonusText: 'Time moves again: 10% more experience, 8% better prices, and 400 a day from the town fund.',
    done: say(`
      narrator neutral | It ticks. You had all forgotten it had a tick. The big hand shivers, thinks it over, and moves to eleven minutes past four.
      narrator neutral | Everyone in the square looks up. Nobody says a word.
      hazel love | There. Now we can get on.`),
  },
};
export const PROJECT_ORDER = ['fountain', 'lamps', 'mural', 'market', 'library', 'bandstand', 'bridge', 'windmill', 'gate', 'clocktower'];
export const projectCost = (p) => p.stages.reduce((s, q) => s + q.cost, 0);
