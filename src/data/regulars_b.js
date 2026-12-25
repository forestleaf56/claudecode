import { chapter as ch, chatter, face } from './_text.js';

export const REGULARS_B = {
  noor: {
    id: 'noor', name: 'Noor Thackeray', role: 'Librarian without a library', pronouns: 'she/her', age: 37, home: 'Two rooms, nine thousand books',
    look: { body: 'adult', skin: '#cf8d5e', hair: { style: 'hime', color: '#2c2430' }, outfit: { style: 'cardigan', colors: ['#2f8f86', '#fbf1dc', '#c9472f'] }, accessories: ['necklace', 'satchel'], face: face('almond', '#7b5130', 'straight', 'small', 'small', { glasses: 'round', blush: 'none' }), seed: 113 },
    personality: 'Whispers, even outdoors. Speaks in footnotes. Ferocious about returns.',
    bio: 'When the library roof came in she moved nine thousand books to her own two rooms by wheelbarrow, in the rain, alone, in order. She now lends from the wheelbarrow.',
    loves: ['comforting', 'nutty', 'light'], favorite: 'greenHush', dislikes: ['crunchy'], gifts: ['greenTea', 'plum', 'rosemary'],
    schedule: { hours: [10, 16] }, unlock: { type: 'level', level: 7 },
    ties: { jasper: 'His most honest reader, poor man.', pip: 'Lends her one encyclopedia volume at a time. They are up to "Gravel".', rook: 'Leaves poetry where they will find it.' },
    chapters: [
      ch(1, 'Overdue', `
        noor neutral | (Excuse me. I’m whispering. It’s a habit. I’ve tried shouting; it came out as a slightly firmer whisper.)
        noor neutral | I’m looking for "Preserves and Pickles of the Upland Valleys", borrowed by O. Thistlewood. It’s eleven years overdue.
        hero shy | Oh no. How much is the fine?
        noor neutral | Four thousand and fifteen pence.*
        noor smug | *(I waived it in my head about ten years ago. But I do want the book back.)`,
        [['I’ll turn the place upside down.', '(Please don’t. Things fall out from between the pages that way. Just look gently.)', 6], ['Could I borrow something, while you’re here?', '(Could you... oh. Oh, yes. Wait there. Let me get the wheelbarrow.)', 8]], { money: 60, items: { shelf_books: 1 } }),
      ch(2, 'Marginalia', `
        noor surprised | You found it. And she’s written in it. She has written in a library book. In INK.
        hero sad | I’m so sorry.
        noor neutral | "Too much vinegar, not enough nerve." "This man has never met a plum." "C. says this one tastes like his mother’s curtains; make again to annoy him."
        noor shy | ... I ought to be appalled. I’m going to need to sit with it for a few days. Purely to assess the damage.*
        noor happy | *(It’s the best book I’ve ever read.)`,
        [['Who’s C., do you think?', '(Someone who was allowed to be rude about the jam. I’d look for a person she loved, if I were you.)', 8], ['Keep it. It’s the library’s.', '(There isn’t a... Thank you. For saying it as though there were.)', 8]], { money: 140, gems: 1 }),
      ch(4, 'Improves with Keeping', `
        noor neutral | This was my grandmother’s loaf. You steep the fruit in tea overnight, bake it, wrap it up, and then hide it from yourself for two weeks.
        hero happy | Two whole weeks?
        noor smug | (It’s not at its best until it’s late. I find that a very restful quality in a cake.)
        noor happy | I’ve stamped the recipe. It’s due back never.`, null, { recipe: 'overdueLoaf', gems: 1 }),
      ch(6, 'In Order', `
        noor sad | I’ll tell you what I’ve told nobody. The night the roof came in, I didn’t save them all. I had one barrow. I had to choose.
        noor sad | You’d think you’d take the rare ones. I took the ones with the most stamps in. The worn-out ones, the picture books with jam on. I left four first editions to drown, and I took "Hettie the Unhelpful Duck".
        noor neutral | I’ve never put that in the record.`,
        [['You took the ones that were loved.', '(...I’m going to need you to stop being kind in such a specific way. I’m wearing my good glasses.)', 10], ['Could I borrow "Hettie the Unhelpful Duck"?', '(There’s a waiting list. It’s you and Dr Marrow.)', 9]], { money: 550, items: { bookcase: 1 } }),
      ch(9, 'Quiet, Please', `
        noor joy | IT’S OPEN! THE DOORS ARE OPEN! I CARRIED "HETTIE" IN MYSELF!
        narrator surprised | It is the first time anyone has ever heard her at full volume. In the street, a dog sits down.
        noor shy | (Sorry. Goodness. Sorry.)
        noor happy | (Pip was the first one in. She wants volume H to Z, all at once. And Rook’s in the window seat with their boots on the cushion, and I looked at those boots, and I said nothing at all. I’m thinking of having it framed.)
        noor love | (I’ve put your aunt’s jam book in the glass case. "Do not remove." I want people to know you can write in the margins and still be kept.)`, null, { money: 2200, gems: 4, items: { bookcase_grand: 1 }, points: { rook: 15 } }),
    ],
    chatter: chatter(`
      (One Green Hush, please. In both senses.)
      (That man is using a biscuit as a bookmark. I’m choosing peace.)
      (I’ve matched everyone here to a book. You’re a slim volume with an unexpected map.)
      (Jasper’s taken out a thesaurus. Heaven help us. Cease, desist, refrain.)
      (Do you know this café has excellent acoustics for not talking?)
      (I put the wheelbarrow in your bicycle rack. I hope that’s all right. It’s mostly thrillers.)
      (People return books with things in them. Tickets. Leaves. Once, a kipper.)
      [season:3] (Winter’s peak borrowing. Everyone wants something thick.)
      [season:1] (Sand. In the spines. Every summer, sand. We’re four days from the sea.)
      [weather:rain] (I’ve covered the barrow with a tarpaulin and two of my coats. They need them more.)
      [weather:snow] (Doesn’t it sound marvellous? Snow is the only weather that whispers back.)
      [festival:paperBoats] (Mine’s a page from a ruined atlas. I thought it might like to see some of it.)
      [project:library] (You can hear the pages turning, if you stand by the stairs. That’s the building breathing.)
      [hearts:7] (I’ve made you a library card. Number one. I’d been saving it.)`),
  },

  saffi: {
    id: 'saffi', name: 'Saffi Dar', role: 'Bicycle courier', pronouns: 'she/her', age: 24, home: 'Wherever the bike is',
    look: { body: 'adult', skin: '#b0714a', hair: { style: 'highPony', color: '#2c2430' }, outfit: { style: 'hoodie', colors: ['#e07a4a', '#fff4de', '#2f8f86'] }, accessories: ['backpack', 'headband'], face: face('wide', '#5a3a28', 'thick', 'small', 'wide', { blush: 'rosy' }), seed: 114 },
    personality: 'Talks the way she rides: fast, downhill, no hands.',
    bio: 'Delivers to six villages the long way round because of the bridge. Eleven extra miles a day. She has calculated how many times round the world that makes and is annoyed about it.',
    loves: ['fresh', 'cold', 'light'], favorite: 'icedHollow', dislikes: ['bitter', 'hearty'], gifts: ['orange', 'sparklingWater', 'tomato'],
    schedule: { hours: [8, 12] }, unlock: { type: 'level', level: 8 },
    ties: { maud: 'Maud times her with a stopwatch.', fitz: 'Tests his bicycle improvements. Has the scars.', linus: 'He ferries her over when she is late, which is always.' },
    chapters: [
      ch(1, 'Forty Seconds', `
        saffi joy | Hi, hi, sorry, bike’s in your hedge, hedge is fine, I’m Saffi, I’ve got forty seconds, what’s cold?
        hero surprised | Iced coffee?
        saffi happy | You’re a genius, I love you, who are you? No, tell me next time. I’ve got a parcel for Upper Sallow and a live hen for a man called Keith.
        saffi joy | It’s so much closer over the bridge! There’s no bridge! I say that every day! BYE!`,
        [['See you tomorrow!', 'YES! DIFFERENT HEDGE!', 6], ['You forgot your change!', 'KEEP IT! IT’S HEAVY!', 5]], { money: 80 }),
      ch(3, 'No Hands', `
        saffi neutral | Problem. Lunch. If I stop, I’m late. If I don’t stop, I’m hungry, and if I eat soup on a bike I am covered in soup and ALSO in a river.
        hero neutral | You need something you can hold.
        saffi happy | So I invented this. Egg, spinach, tomato, rolled up tight. I tested it on Tanner Lane at, um, a speed. Nothing fell out but me.
        saffi joy | You make them, I’ll carry them, everybody on my route gets lunch! That’s six villages! That’s so many lunches! Put your name on the paper!`, null, { recipe: 'downhillRoll', gems: 1 }),
      ch(5, 'Eleven Miles', `
        saffi neutral | Can I have a slow drink?
        hero surprised | A slow one? Are you all right?
        saffi sad | I did the sum. It’s eleven extra miles, every day, for five years. I’ve ridden most of the way round the entire world, and where I’ve got to is here. The same corner. By the same hedge.
        saffi sad | People keep telling me I should go somewhere. As if I don’t GO somewhere. I go somewhere all day long.`,
        [['Where would you go, if you could just go?', 'I’d go straight over. That’s all. Just once, straight over the river, and come home by teatime.', 9], ['You’re the reason those villages still know us.', '... I hadn’t thought about it from their end. I always see them from the front.', 9]], { money: 350 }),
      ch(7, 'Sallowmere', `
        saffi neutral | So I’ve got a thing. In Sallowmere there’s a man in a little shop, with about a hundred clocks, and he always tips me with a boiled sweet and asks, "What’s the time in the Hollow?"
        saffi neutral | And I say, "Ten past four," because, you know. It’s always ten past four here. The clock’s broken. It’s a joke.
        saffi sad | And he laughs every time. But yesterday I stayed a second too long, tying my shoe. And he wasn’t laughing.
        hero surprised | Saffi. Was there a yellow waistcoat?
        saffi surprised | How did you KNOW that?`,
        [['Could you take him a letter?', 'Could I? I’ve never wanted to carry anything so much in my life.', 10], ['Say nothing yet. Let Maud decide.', 'Right. Yes. It’s Maud’s to send. I’ll go slow. I’ll go so slow.', 9]], { gems: 3, money: 500, points: { maud: 15 } }),
      ch(9, 'Straight Over', `
        saffi joy | Fourteen minutes! There and back! FOURTEEN! I went over with no hands! Sunniva was shouting, but it was happy shouting! I think!
        hero joy | You came home by teatime.
        saffi happy | I came home by ELEVENSES. I’ve got the whole afternoon. What do people do with an afternoon?
        saffi shy | I thought I’d leave, you know, once it was built. That was the plan. Over and off and gone.
        saffi love | But I got to the other side, and I looked back, and there’s this sort of glow, that’s your window. And I thought, oh. That’s what the bridge is for. It’s for getting to there from here, AND the other thing.`, null, { money: 1800, gems: 4, items: { globe: 1, rug_carpet: 1 } }),
    ],
    chatter: chatter(`
      Can’t stop, hi, love the plants, bye! Actually, one more minute.
      I’ve got grease on your doorknob. It’ll open better now.
      A man tipped me a turnip. A good turnip! I’m not complaining!
      Is it still Tuesday? It’s been Tuesday since Monday.
      I beat my record and nobody was watching except a cow.
      Maud said "adequate". ADEQUATE! I nearly fell off!
      If you ever need anything taken anywhere, that’s literally what I do.
      [season:0] Lambs on the road. I had to get off and discuss it with them.
      [season:3] I’ve put rope round my tyres. Fitz’s idea. If I’m not back by four, it was Fitz’s idea.
      [weather:rain] I’m not wet. I’m aerodynamic.
      [weather:sunny] Tailwind! The whole way! I didn’t even pedal! I sang!
      [weather:storm] I rode with my mouth open. Mistake.
      [festival:paperBoats] I raced mine. It’s not a race? Well, I won.
      [hearts:7] I sat down for a whole cup today. That’s because of you. Don’t tell the bike.`),
  },

  fitz: {
    id: 'fitz', name: 'Fitz Corrigan', role: 'Inventor and pump mechanic', pronouns: 'he/him', age: 29, home: 'The shed with no roof',
    look: { body: 'adult', skin: '#ffe3cf', hair: { style: 'spiky', color: '#e0713a' }, outfit: { style: 'overalls', colors: ['#3f5f8a', '#f6ead2', '#e0a03a'] }, accessories: ['pencil', 'necktie'], face: face('wide', '#2f8f8a', 'thick', 'pointed', 'wide', { glasses: 'square', blush: 'freckles' }), seed: 115 },
    personality: 'Boundless, singed, always one small adjustment away from success.',
    bio: 'Fitz’s inventions work perfectly, once. The roof of his shed is currently in a field near Upper Sallow; the farmer has asked to keep it.',
    loves: ['crunchy', 'sweet', 'nutty'], favorite: 'almondTwice', dislikes: ['floral', 'light'], gifts: ['hazelnut', 'chili', 'mapleSyrup'],
    schedule: { hours: [11, 16] }, unlock: { type: 'level', level: 9 },
    ties: { saffi: 'Test pilot. Also the reason he stammers.', elowen: 'Old friend. Safety officer, unofficially.', sunniva: 'Terrified of her. Copies her handwriting.' },
    chapters: [
      ch(1, 'Stand Back', `
        fitz joy | Don’t touch the box!
        hero surprised | What does the box do?
        fitz neutral | It’s a self-buttering toast rack. It’s perfectly safe. It’s only that the butter’s a bit... keen.
        narrator neutral | There is a noise like a sneeze. When the smoke clears, there is butter on the ceiling, and the toast is exactly as it was.
        fitz happy | Buttered the wrong thing, but it DID butter! Fitz Corrigan. I’m paying for the ceiling. In instalments.`,
        [['It’s a lovely even coat, though.', 'You SEE it! Nobody ever sees it! Eighteen square feet from one pat!', 7], ['Maybe aim it at the toast next time.', 'Aim. AIM. Hang on, let me write that down.', 6]], { money: 80, ingredients: { butter: 10 } }),
      ch(2, 'Water Pressure', `
        fitz neutral | You know the fountain? I fixed it two years ago. It ran for nine minutes. Then it took the hat off a councillor and the councillor off the bench.
        hero shy | Is that why it’s dry?
        fitz sad | They asked me not to go within ten yards. I still think I’m right about the valve. I could feel it. It was a left-hand thread. Everyone was so cross that I never got to say so.
        fitz sad | It’s not the bangs I mind. It’s the way people say "Oh, FITZ," afterwards. As if it’s my surname.`,
        [['I’d like to hear about the valve.', 'You... all of it? With the diagram? Clear the table. Move that cake. No, bring the cake.', 10], ['Oh, Fitz.', '... You did it nicely, though. It’s different when it’s nice.', 5]], { money: 160, gems: 1 }),
      ch(4, 'Yield Point', `
        fitz joy | All right, so there’s this moment with toffee. Just before it’s ruined. If you stop it right THERE, it’ll shatter like a window. In a good way.
        hero neutral | How do you know when "there" is?
        fitz happy | You ruin eleven! That’s how you know anything! Then you put it in a waffle, so all the bangs are on the inside where they belong.
        fitz shy | Saffi had two. She said, "That’s really good, Fitz." Not "Oh, Fitz". Just... Fitz. With a full stop.`, null, { recipe: 'boomWaffle', gems: 1 }),
      ch(6, 'Adjustments', `
        fitz shy | I’ve built her a bicycle bell. It took five months. It’s got a tiny bellows in it, and it does the first four notes of that song she’s always getting wrong.
        hero love | Fitz, that’s lovely. Did it explode?
        fitz sad | No! That’s what worries me! I’ve tested it forty times, and it just keeps working! What if I give it to her, and THEN it goes?`,
        [['Then you’ll fix it. You’re good at after.', 'Good at after. ... I AM good at after. I’ve had SO much practice.', 9], ['Some things just work, you know.', 'Do they? Has anyone written that down? I feel that should be more widely known.', 8]], { money: 600, points: { saffi: 25 } }),
      ch(9, 'It Works', `
        fitz neutral | She rang the bell.
        hero happy | And?
        fitz joy | All the way over the bridge. You can hear it from here. Ding ding ding diiing. She’s still singing it wrong. I’d tuned it to match the wrong way. She noticed. She stopped the bike.
        fitz shy | Nobody’s ever stopped the bike.
        fitz happy | The council wrote. Properly. With a stamp. "Town Engineer (Water, Clocks and Miscellaneous)". There’s a badge. And I’m to have a roof.
        fitz love | You listened about the valve. It was a left-hand thread the whole time, you know. I just needed one person to hold the diagram.`, null, { money: 2000, gems: 4, items: { orrery: 1 } }),
    ],
    chatter: chatter(`
      It’s fine! It’s meant to hiss!
      Do you need that spoon? How badly?
      I had eyebrows on Monday.
      Small question, purely theoretical: is your roof insured?
      I’ve invented a thing that tells you when it’s raining. It’s a hole.
      Saffi said "good morning" to me and I said "Wednesday". It was Thursday.
      Your oven could be so much hotter. No? No. Good. Well, offer’s there.
      [season:3] I’ve built a snow-melting engine. It works! There’s a lake in my shed.
      [season:2] The mice have moved into the prototype. They’ve improved it.
      [weather:storm] Lightning! FREE! And everyone just lets it go into the ground!
      [weather:sunny] Good drying weather. Everything I own is wet, for a reason I’d rather not go into.
      [festival:lanternNight] I offered to help with the lanterns. Everyone said "NO" at the same time. It was like a choir.
      [project:fountain] Left. Hand. Thread. I could weep. I’ve got it on a badge.
      [hearts:7] If you ever want anything automated. Anything at all. I’d be SO careful.`),
  },

  aurelio: {
    id: 'aurelio', name: 'Aurelio Finch', role: 'Opera singer, retired; conductor, hopeful', pronouns: 'he/him', age: 70, home: 'Rooms over the haberdasher',
    look: { body: 'stout', skin: '#cf8d5e', hair: { style: 'swept', color: '#f4f0ea' }, outfit: { style: 'waiter', colors: ['#b9455a', '#fbe8dc', '#41506e'] }, accessories: ['topHat', 'bowtie'], face: face('almond', '#5a3a28', 'arched', 'long', 'wide', { beard: 'moustache', blush: 'rosy' }), seed: 116 },
    personality: 'Enters rooms. Sings his order. Generous with praise, his own first.',
    bio: 'Sang the great houses for forty years and retired to the Hollow when the high notes did. Runs a town band consisting, at present, of himself and a drum.',
    loves: ['fancy', 'creamy', 'caffeinated'], favorite: 'mochaLantern', dislikes: ['light', 'fresh'], gifts: ['cream', 'cherry', 'fig'],
    schedule: { hours: [11, 17] }, unlock: { type: 'level', level: 10 },
    ties: { ottoline: 'Eleven glorious days engaged. He still has the ring. She still has the bill.', cosmo: 'Has blamed his career’s end on Cosmo’s forecast for so long that it has become a sort of friendship.', henrik: 'Accompanied, uninvited, by the bees.' },
    chapters: [
      ch(1, 'Overture', `
        aurelio joy | Aaah-VAAAH-nti! What an acoustic! What a floor! Who has been hiding this room from me?
        hero surprised | It’s... always been across the road from you.
        aurelio happy | Finch! Aurelio Finch! You have heard me. No? You have heard OF me. No? Splendid! A fresh audience! They are so rare, at my age, and so seldom seated!
        aurelio neutral | I shall sing my order. You will hear it once. Mo-chaaaa.`,
        [['Bravo!', 'Stop. Stop! More.', 7], ['With cream or without?', 'WITH! Always WITH! What is a life WITHOUT?', 6]], { money: 90, items: { mandolin: 1 } }),
      ch(2, 'Interval', `
        narrator neutral | The café is empty. Aurelio sits with his hat on his knee. He is humming something very quietly, and stops each time at the same place.
        aurelio sad | It goes up, there. It wants to go up. And I have not got the stairs any more.
        aurelio sad | I was to sing it on the bandstand. My farewell. A clear evening was promised. Bellweather promised it! That was the night of the flood. I had my hat on. I never sang it. I never said goodbye to it at all.`,
        [['Sing it lower.', 'LOWER? My dear child, that is... hm. It is a sort of a... hmmm. In G? You have given me a very shocking idea.', 9], ['Sing it here. There’s only me.', 'Only one? My dear, one is the hardest house there is. ... Give me a moment. I shall need water, and the key.', 9]], { money: 170, gems: 1 }),
      ch(4, 'Third Act', `
        aurelio joy | I have composed! Attend! A scoop, alone, pale, in a tall glass. Enter: the coffee! Black! Burning! She melts! He cools! They are BOTH doomed!
        hero happy | So... ice cream with coffee poured on it.
        aurelio neutral | You have no soul. Yes. With hazelnuts.
        aurelio happy | You must pour it at the table. In front of them. Never in the kitchen. Tragedy must be SEEN.`, null, { recipe: 'ariaAffogato', gems: 1 }),
      ch(6, 'Auditions', `
        aurelio neutral | My band. I have a drum. I have young Tamsin, from the mill, on something that was a bass before they painted it. I have the Solberry bees.
        aurelio surprised | And yesterday, through a shuttered window at midnight, I heard someone sing a descant over a mixing bowl. It was perfect. Cold and perfect, like a star.
        hero surprised | Not... Ottoline?
        aurelio shy | She does not know I heard. Eleven days we were engaged. I was so busy being listened to. I never asked if she sang.`,
        [['Ask her now.', 'At seventy! With these knees! ... I shall not kneel. I shall lean, significantly.', 9], ['Apologise first. Then ask.', '... Yes. That is the harder part. You direct very well, for a person with jam on your sleeve.', 11]], { money: 650, points: { ottoline: 20, rook: 10 } }),
      ch(9, 'Farewell Performance', `
        aurelio happy | You were there. You saw. They stood UP.
        hero joy | You sang it in G.
        aurelio joy | In G! Like an old coat! And when it came to the stair I could not climb, I simply opened my hand, and there, from the back, in the wrong hat, was that woman’s voice, going up it for me. As if it was nothing. As if she’d only stepped out to fetch something.
        aurelio neutral | I have been given flowers in nine capitals. I threw them all out. I have kept every petal from that bandstand floor.
        aurelio love | It was my farewell, yes. I have scheduled another for Thursday. And one in the spring.`, null, { money: 2300, gems: 4, items: { gramophone: 1, cello: 1 } }),
    ],
    chatter: chatter(`
      Dolce! Dolce! And also a fork!
      I do not hum. I rehearse, with the door closed.
      That spoon just fell in a perfect A flat. Do it again.
      Forty years I ate after midnight. Now I am in bed by nine, with a biscuit. It is just as good. Do not tell the tenors.
      The Mayor nodded to me. A half-nod. From her, that is an aria.
      Your cat has excellent breath support.
      If anybody asks, I am incognito. IN-COG-NI-TOOOO.
      [season:0] The blackbird on your gutter is flat, but he has such commitment!
      [season:3] The cold! My throat! Two scarves! Speak to me only of soup!
      [weather:rain] Applause! On the roof! Listen! They want an encore!
      [weather:sunny] At last, a decent follow-spot.
      [festival:harvestHome] I have been asked to keep it "short". I looked the word up. Fascinating.
      [project:bandstand] Every evening at seven. It is free. It is worth a great deal more.
      [hearts:7] When you wash up, you sing. Did you know? You are nearly good. I say this to no one.`),
  },

  cosmo: {
    id: 'cosmo', name: 'Cosmo Bellweather', role: 'Weather forecaster and stargazer', pronouns: 'he/him', age: 58, home: 'The Observatory (a loft with a hole)',
    look: { body: 'adult', skin: '#8f5638', hair: { style: 'afro', color: '#8d8894' }, outfit: { style: 'poncho', colors: ['#3f5f8a', '#f6ead2', '#e0a03a'] }, accessories: ['scarf'], face: face('round', '#5a3a28', 'arched', 'round', 'smile', { beard: 'goatee', glasses: 'tiny', blush: 'none' }), seed: 117 },
    personality: 'Sunny, apologetic, wrong. Always carries both an umbrella and a parasol.',
    bio: 'Has forecast the weather for thirty-one years with an accuracy of nearly four per cent. People check with him so they know what to rule out.',
    loves: ['cold', 'fruity', 'sweet'], favorite: 'sunnyOrange', dislikes: ['savory', 'bitter'], gifts: ['ice', 'blueberry', 'starAnise'],
    schedule: { hours: [12, 18] }, unlock: { type: 'level', level: 11 },
    ties: { aurelio: 'Owes him one clear evening.', tobias: 'They keep the same hours.', ottoline: 'He gave her the forecast that night.' },
    chapters: [
      ch(1, 'Outlook', `
        cosmo joy | Good day! And what a day! Not a cloud! Dry as a biscuit until Sunday!
        narrator neutral | It begins, gently, to rain on him, through the open door.
        cosmo happy | Ah. Yes. Well, there’s today, and then there’s the trend.
        cosmo happy | Cosmo Bellweather. The weather, that’s me. I don’t cause it. People do ask.`,
        [['What about tomorrow?', 'Tomorrow! Snow! ... Bring a sun hat.', 6], ['Have you thought of forecasting the opposite?', 'I tried that. I was wrong about that as well. It’s rather a gift.', 7]], { money: 90, items: { umbrella_stand: 1 } }),
      ch(2, 'The Other Sky', `
        cosmo neutral | Everyone supposes I do weather because I’m fond of it. I can’t abide it. It gets in the way.
        hero neutral | Of what?
        cosmo joy | Of the STARS! It’s only that nobody pays you to say, "Tonight, Tuesday: the Ladle, a bit left." But I’m never wrong about them. Not once. You could set your life by them.
        cosmo shy | If I forecast the stars, I’d be the most accurate man alive. But no one’s ever asked if they’ll need a coat for it.`,
        [['Will I need a coat for it?', '... Yes. Half past nine. There’ll be Saturn. Oh, thank you. Thank you for asking me that.', 9], ['The Ladle?', 'And the Lesser Spoon! And the Colander, but you do need to squint.', 7]], { money: 180, gems: 1 }),
      ch(4, 'Mostly Orange', `
        cosmo happy | I had an idea for hot days! So of course it snowed. So I drank it in the snow. And do you know, it was better!
        cosmo happy | A ball of ice cream, orange, and that fizzy spring of yours. It comes up all in a cloud. Cumulus! See? Fair weather cloud. That’s the only one I ever get right.
        hero happy | It’s sunshine in a glass.
        cosmo joy | With a forty per cent chance of getting up your nose!`, null, { recipe: 'wrongFloat', gems: 1 }),
      ch(6, 'Fine and Dry', `
        cosmo sad | Nine years ago, the last week of spring, Ottoline came up my stairs herself. "Mr Bellweather. Do we need to open the sluices?" There was a concert. She didn’t want to spoil the concert.
        cosmo sad | I said, "Fine and dry, madam."
        narrator sad | He turns his little glasses over and over in his fingers.
        cosmo sad | I make a lot of jokes about being wrong. I noticed that if you make them first, people don’t look at you in the other way. The way I look at me.`,
        [['It was a flood, Cosmo. You didn’t make the river.', 'No. I didn’t. I only told everybody it was asleep.', 8], ['Has anyone told you they forgive you?', 'I’ve never... said it aloud to be forgiven. Until now. I don’t think. Is it still raining? No? It’s only me, then.', 11]], { money: 700, points: { ottoline: 10, aurelio: 10 } }),
      ch(9, 'Clear Skies', `
        cosmo neutral | Ottoline came up my stairs again. She’s seventy. There are sixty-two of them. She said, "Mr Bellweather, there is to be a concert. Shall we need the sluices?"
        hero surprised | What did you say?
        cosmo shy | I said, "I don’t know." First time in thirty-one years. "I don’t know, madam. But I’ve been down to look at the river, and I’ll sit by it all night with a bell."
        cosmo happy | And it was clear! It was the clearest night I’ve ever seen! And Finch sang, and I sat by the sluice with my bell and never rang it, and every single star came out, exactly where I’d said.
        cosmo love | They’ve made me Town Astronomer. I do Tuesdays. "Bring a coat," I tell them. "Bring a coat, just in case."`, null, { money: 2200, gems: 4, items: { telescope: 1, rug_moon: 1 } }),
    ],
    chatter: chatter(`
      Lovely and mild. Is that hail?
      I’m seventy per cent sure of the soup.
      My seaweed says rain, my knee says sun, my hat’s already wet.
      It’s not wrong. It’s early.
      Did you see the Lesser Spoon last night? Nobody did. It was behind me being wrong.
      I brought an umbrella for you. And a parasol. And a small sledge.
      Gus says it’ll all end badly. I said it’d be fine. We shook hands. One of us is a genius.
      [season:1] Expect frost.
      [season:3] A heatwave, I shouldn’t wonder.
      [weather:snow] I said there’d be "some sort of a something". I’m counting it.
      [weather:sunny] See! SEE! I said that! A week last Thursday!
      [weather:storm] I’ve sat down by the river. Just to keep an eye. Could I have something hot to take back?
      [festival:lanternNight] Two hundred new stars, and I know who lit every one of them.
      [hearts:7] Tonight: clear, still, and full of nice surprises. That one’s not a forecast. I’m just telling you.`),
  },

  wren: {
    id: 'wren', name: 'Wren Adeyemi', role: 'Muralist', pronouns: 'she/they', age: 31, home: 'A ladder, mostly',
    look: { body: 'adult', skin: '#6f4029', hair: { style: 'afro', color: '#4f8a84' }, outfit: { style: 'overalls', colors: ['#e2b863', '#fdf5e2', '#c9503f'] }, accessories: ['earrings', 'necklace'], face: face('almond', '#7b5130', 'arched', 'round', 'smirk', { blush: 'soft' }), seed: 118 },
    personality: 'Wry, colour-drunk, restless. Has left every town she ever loved a little before it could leave her.',
    bio: 'Grew up in the Hollow, left the year of the flood, painted walls in eleven cities. Came back "for a weekend" with one bag and fourteen tins of blue.',
    loves: ['fruity', 'floral', 'fresh'], favorite: 'blueberryPancake', dislikes: ['smoky', 'bitter'], gifts: ['blueberry', 'raspberry', 'rose'],
    schedule: { hours: [13, 18] }, unlock: { type: 'level', level: 12 },
    ties: { tobias: 'Went to school with him. Remembers him as "the boy who held the door".', rook: 'Found them painting the back of the mill. Gave notes, and a better brush.', ottoline: 'Has a mural permit signed in gold ink.' },
    chapters: [
      ch(1, 'Wrong Yellow', `
        wren neutral | That’s the wrong yellow.
        hero surprised | Sorry?
        wren happy | Your sign. It used to be yellower. Like the inside of a buttercup. I used to stare at it from the coach stop when I was twelve, planning my escape.
        wren smug | Wren. I’m not staying. I’m here for a weekend. I’ve been here for a weekend since the thaw.`,
        [['Would you paint it for me?', 'See, that’s how it starts. That’s how they get you. ... What have you got in the way of brushes?', 8], ['What brought you back?', 'Ran out of blue. Everywhere else’s sky is slightly off.', 7]], { money: 100, items: { painting_hills: 1 } }),
      ch(2, 'The Wall', `
        wren neutral | There’s a wall on the side of the chandler’s. Forty feet. Do you know what’s on it? A flood line. Brown, about so high, right the way along. Everyone walks past it, and nobody looks at it.
        wren sad | I left that week. Everybody was carrying furniture, and I got on the last coach with my portfolio. I was twenty-two. I told myself I’d only be in the way.
        hero neutral | You were twenty-two.
        wren sad | So were some of the people carrying furniture.`,
        [['You’re back now.', 'For the weekend.', 6], ['Paint the wall, Wren.', 'I’ve already primed it. I did it at three in the morning so I wouldn’t have to have decided.', 9]], { money: 190, gems: 1 }),
      ch(4, 'Edible Palette', `
        wren happy | Give me your ingredients and don’t look. Red. White. That blueberry’s practically indigo, look at it, it’s showing off. Gold to finish.
        hero joy | It looks like a sunset fell in a glass.
        wren happy | You eat it from the top down, and everything’s separate and gorgeous, and by the end it’s all gone a sort of mauve, and THAT’s the best bit. Nobody tells you that about colours. Or people. Write that down. No, don’t. It sounds better if you forget it.`, null, { recipe: 'paintersParfait', gems: 1 }),
      ch(6, 'No Moon', `
        wren neutral | Question. How many nights running can there be a moon?
        hero shy | Um.
        wren smug | Because I’ve had lovely soft light over my left shoulder for sixteen nights. In the same spot. It’s about six foot tall. It has a cough.
        wren shy | I’ve been waiting for him to say something. He holds that lantern so still. I’ve painted a whole river by it, and I didn’t tell him that I knew, because then he might stop.`,
        [['He’s afraid you’d only be grateful.', 'Grateful! I’ve been putting in extra FISH so it’d take longer!', 11], ['Paint him in.', '... By nineteen, the one that leans. Oh, that’s good. That’s where he’ll be.', 11]], { money: 650, points: { tobias: 25 } }),
      ch(9, 'The Weekend', `
        wren happy | It’s done. Forty feet. I left the flood line in. I painted the river up to it, exactly, and above it there’s everybody. Carrying things. Tables, lamps, cakes, each other.
        hero love | Is that Odalys? In the doorway, with her sleeves rolled up?
        wren sad | She gave me a sandwich for the coach. That week. She didn’t ask why I was going. She said, "It’ll still be here, chick. We’re not a train."
        wren happy | I put myself in, too. Bottom right. Carrying one end of a sofa.
        wren love | I’ve unpacked the bag. There was still a sandwich wrapper in the side pocket. So. What are you doing this weekend? I’m staying in.`, null, { money: 2400, gems: 5, items: { gallery_wall: 1, folding_screen: 1 }, points: { tobias: 15 } }),
    ],
    chatter: chatter(`
      I’m on a break. From what? From the rest of my life. Is there jam?
      You’ve got the most beautiful damp patch. Don’t fix it. It’s a heron.
      This table’s burnt umber. That chair’s burnt toast. I can’t switch it off.
      If I left tomorrow, would you save me one of those? Good. I’m not going to. Just asking.
      Blue tea towel. Orange cat. Whoever arranged this deserves a prize.
      Rook asked me if black is a colour. We were there four hours.
      Somebody’s fed my ladder to a goat. Long story. Good goat.
      [season:2] Look at it out there. No restraint at all. Vulgar. I love it.
      [season:3] White’s never white. That snow’s violet. Go on, look properly.
      [weather:rain] Can’t paint in this. What a tragedy. Is the pancake thing on?
      [weather:fog] Somebody’s rubbed out the hills. I’d have kept one.
      [festival:blossomWake] Pink. PINK. All right, all right, I heard you.
      [project:mural] A kid touched the river and checked if his hand was wet. Best review I’ll ever get.
      [hearts:7] I drew you. You weren’t looking. You never are. You’re always seeing to somebody.`),
  },

  rook: {
    id: 'rook', name: 'Rook Tamsin', role: 'Poet; also sixteen', pronouns: 'they/them', age: 16, home: 'The mill, top floor',
    look: { body: 'teen', skin: '#ffe3cf', hair: { style: 'bob', color: '#2c2430' }, outfit: { style: 'hoodie', colors: ['#394a5e', '#e9dcc4', '#8a5a86'] }, accessories: ['beanie', 'necklace'], face: face('droopy', '#46546e', 'thin', 'small', 'small', { blush: 'none' }), seed: 119 },
    personality: 'Says little, notices everything. Sarcasm as raincoat.',
    bio: 'Sits in the corner with the view of the door. Writes on receipts, sleeves, and once on a pear. Would hate you to know how closely they listen.',
    loves: ['bitter', 'chocolate', 'smoky'], favorite: 'almondCocoa', dislikes: ['floral', 'light'], gifts: ['darkChocolate', 'cherry', 'wildMushroom'],
    schedule: { hours: [15, 19] }, unlock: { type: 'level', level: 13 },
    ties: { gus: 'Grandad. "He says eat something. I say no. That’s the whole conversation."', wren: 'Would never say "hero" out loud.', tobias: 'Walks the round with him on bad nights. Neither of them mentions it.' },
    chapters: [
      ch(1, 'Corner', `
        rook neutral | Is that taken?
        hero neutral | The corner? No, go ahead.
        rook neutral | Cool.
        narrator neutral | Forty minutes pass.
        rook neutral | It’s Rook. In case you need to, like, shout "fire".`,
        [['Hi, Rook. Stay as long as you like.', '... Okay.', 7], ['Can I get you anything?', 'Something dark. No, that’s not a bit. I just like it.', 6]], { money: 100 }),
      ch(2, 'Receipts', `
        narrator neutral | Rook has left. On the back of the bill, in tiny capitals:
        rook neutral | "THE KETTLE HAS ONE LOUD THOUGHT / AND EVERYBODY STOPS TO HEAR IT OUT. / I HAVE ABOUT A HUNDRED. / NOBODY’S MADE TEA."
        narrator neutral | You keep it. The next day they see it pinned up behind the till, and go very still.
        rook angry | That was private.
        hero shy | I’m sorry. I’ll take it down.
        rook neutral | ... No. Just. Straighten it.`,
        [['It’s really good.', 'It’s a receipt. ... You think the "tea" bit works?', 8], ['I’ll keep a stack of blank ones by the corner.', 'Whatever. Yeah. Blue pen, though. Not black. Everyone thinks I’d want black.', 9]], { money: 200, gems: 1 }),
      ch(4, 'Black Cloud', `
        rook neutral | Your menu’s so cheerful. "Morning Cloud." "Tuesday Orange." What if it’s not that kind of morning?
        hero neutral | What would you have, then?
        rook neutral | Double coffee. Cocoa. Oat milk, but don’t make a leaf. Don’t make anything. Just leave it like weather.
        narrator neutral | It comes out near-black, with a pale edge like the hem of a storm. Rook looks into it for some time.
        rook happy | Huh. That’s what it looks like in there. Okay. You can sell it. Somebody else might be having one.`, null, { recipe: 'blackCloud', gems: 1 }),
      ch(6, 'The Tin', `
        rook neutral | Mum writes every week. I don’t open them. Grandad thinks I’m angry.
        hero neutral | Aren’t you?
        rook sad | If I don’t open them, they’re all still... they could all say she’s coming back. There’s a hundred and forty of them. That’s a hundred and forty times it might say it.
        rook sad | It’s stupid. It’s a stupid cat-in-a-box thing.
        hero sad | It isn’t stupid.`,
        [['What if you opened just one?', 'Which, though? ... First one. No. Last one. No. Ugh. I’ll ask Grandad. He’d love a decision to worry about.', 10], ['You could write back without opening them.', '... Just tell her stuff. Not answer. That’s kind of brutal. That’s kind of good.', 10]], { money: 700, points: { gus: 25 } }),
      ch(7, 'A Second Black Cloud', `
        rook shy | So this one’s been living behind the flour bins. She doesn’t trust anybody, she scratched Grandad, and she’s got a really rude face. She’s perfect.
        narrator neutral | A small black cat regards you from the depths of Rook’s hood, with one yellow eye.
        rook neutral | It’s too loud for her now, with the mill going. She needs a corner. With a view of the door.
        rook shy | I know a good one.`, null, { pet: 'umbra', items: { floor_cushion: 2 } }),
      ch(9, 'Open Mic', `
        rook neutral | I read one. At the bandstand. Out loud. With my actual mouth.
        hero joy | I was there. I heard.
        rook shy | I know. I read it at you. You’re supposed to pick one person. Noor said.
        rook happy | Mum came for Frost Fair. She’s got a grey bit in her hair, here. She’d kept the first thing I ever wrote her. It was a drawing of a potato. Underneath it said "I AM FINE."
        rook love | She’s moving back. Not for a season. I didn’t say anything. I said, "Eat something." And then Grandad cried in the pantry for an hour, so, you know. Good night, overall.`, null, { money: 2200, gems: 5, items: { mirror_sun: 1 }, title: 'Keeper of the Corner' }),
    ],
    chatter: chatter(`
      ...
      It’s fine. The coffee. It’s, like, really fine.
      I’m not smiling, I’m squinting.
      That guy said "exspresso". I’m saying nothing. I’m writing it down.
      Do the lights have to be so... no, leave them. It’s all right.
      Pip asked if I’m a vampire. I said "part-time".
      Someone put a poetry book under my table. Weird. Weirdly good.
      [season:2] This is my season. Everyone else is just visiting it.
      [season:1] Why is it so bright? Who asked for that?
      [weather:rain] Finally.
      [weather:storm] Can I have the window seat? Just for this.
      [festival:whiskerDay] I made her a bow tie. She destroyed it. I respect her so much.
      [festival:lanternNight] I wrote a poem on mine. Nobody’s going to read it. That’s sort of the point.
      [project:windmill] That’s my bird on the sail. You can only read it when it’s moving.
      [hearts:7] If anyone’s ever horrible to you in here, I’ve got a hundred and forty really cutting couplets.`),
  },

  linus: {
    id: 'linus', name: 'Linus Otterby', role: 'Ferryman and fisherman', pronouns: 'he/him', age: 57, home: 'The Patient Heron (a boat)',
    look: { body: 'adult', skin: '#e6a97c', hair: { style: 'tousled', color: '#8d8894' }, outfit: { style: 'fisherman', colors: ['#4f8a84', '#f3e3bd', '#e0a03a'] }, accessories: ['sailorCap', 'scarf'], face: face('narrow', '#2f8f8a', 'thick', 'round', 'smile', { beard: 'short', blush: 'rosy' }), seed: 120 },
    personality: 'Slow river of a man. Tells stories that bend and bend, and arrive exactly where they meant to.',
    bio: 'Bought a rowing boat the week the bridge went, as a stopgap. Nine years on he has carried everyone in the valley across at least once, and remembers what each of them was worried about.',
    loves: ['savory', 'smoky', 'warm'], favorite: 'leekPotato', dislikes: ['sweet', 'fancy'], gifts: ['trout', 'potato', 'ham'],
    schedule: { hours: [12, 16] }, unlock: { type: 'level', level: 14 },
    ties: { henrik: 'Rows an hour every Thursday with a fish.', sunniva: 'Building the thing that ends his job. He brings her sandwiches.', saffi: 'Once rowed her and a live hen across in a gale.' },
    chapters: [
      ch(1, 'Crossing', `
        linus neutral | Afternoon. Don’t mind the drips. I’m about two-thirds river.
        linus happy | Linus. I run the ferry. Well, I run the oars. The ferry sort of thinks about it.
        linus happy | I took your great-aunt over every spring. She’d sit in the bow and never say why. She’d look at the far bank for a bit, then she’d say, "Right, Linus. That’s that," and we’d come home.`,
        [['She never got out?', 'Never once. Had her good shoes on every time, though.', 8], ['What do I owe you for the crossing, one day?', 'A story. Or a sandwich. Exchange rate’s about even.', 6]], { money: 110, ingredients: { trout: 4 } }),
      ch(2, 'What the River Says', `
        linus neutral | Folk talk, in a boat. It’s that you’re all facing the same way. Nobody has to look at anybody.
        linus neutral | I’ve heard proposals and confessions. Had a lad practise the same apology eleven times, there and back. I never charged him for the back.
        hero happy | Did it work?
        linus happy | She was waiting on the jetty. She’d been practising hers.`,
        [['Is there anything you’d say, if somebody else was rowing?', '... Heh. There’s a man with some bees. But the wind’s not right for it.', 10], ['You’re a sort of ferry for that, too.', 'Now that’s a thing to say to a wet man at half past two. Thank you.', 7]], { money: 200, gems: 1 }),
      ch(4, 'Moored', `
        linus happy | You want your chowder thick enough that the spoon stands up and has a look round.
        linus neutral | Potatoes first, so they give up a bit. Leeks after. The trout last, off the heat, and with your hat off. He was just going about his day.
        hero happy | You really take your hat off?
        linus neutral | You ought to, for anybody who’s fed you.`, null, { recipe: 'ferryChowder', ingredients: { trout: 6 } }),
      ch(6, 'The Drawing', `
        linus neutral | Krell showed me the drawing. For the bridge. It’s beautiful. Three arches, like a hare going over a field.
        hero sad | And after it opens... the ferry?
        linus happy | Oh, nobody’ll need a ferry.
        narrator neutral | He says it kindly, as if you were the one losing a boat.
        linus sad | I’ve been voting for that bridge nine years. I’ll cut the ribbon if they ask me. It’s only that I was nobody much, before. I mended nets. Then I was the way across.`,
        [['People will still want to go slowly.', 'Slowly. ... Not to get over. Just to be on it. Hm. Hmm! There’s a fellow might bring his bees.', 11], ['You were never just the way across.', 'Well. I’ll row home on that one. It’ll do me for a good few miles.', 9]], { money: 750, points: { sunniva: 15, henrik: 15 } }),
      ch(9, 'Downstream', `
        linus joy | Fourteen bookings! For a boat that doesn’t go anywhere! You get in, I row you round the bend, we look at a heron, and I bring you back where you started!
        hero joy | And people pay for that?
        linus happy | They pay extra if I don’t talk. Best trade I’ve ever been in.
        linus shy | He comes along on Sundays. Sits in the bow. We’d eleven years of jars and fish to get through, so there’s been a fair bit to say. Turns out he can’t stand trout. Turns out I can’t stand honey. I laughed so hard I lost an oar.
        linus love | I asked the river what your auntie was looking at, all those springs. It just kept going. So I reckon that was the answer. Right, then. That’s that. Are you coming aboard?`, null, { money: 2300, gems: 4, items: { fish_tank: 1 }, points: { henrik: 20 } }),
    ],
    chatter: chatter(`
      I’ll have what’s hot. I’m not fussy, I’m damp.
      River’s high. She’s in a mood. I said good morning and kept walking.
      Never met a soup that needed hurrying.
      Had a heron look at me today like I owed him money.
      That fellow with the bees been in? No reason. What was he wearing?
      You can tell a lot about people by how they step into a boat. You’d go in with both feet.
      If you hear a splash, give it a minute. It’s usually fine.
      [season:0] Ducklings. Nine. I held up the whole ferry. Nobody minded.
      [season:3] River’s got a skin on it by morning. I have to knock before I go in.
      [weather:rain] It’s only the river coming to see where I live.
      [weather:fog] Can’t see the far bank. You just have to row like it’s there.
      [festival:paperBoats] Two hundred little boats, and every one of them’s got more sense of direction than mine.
      [project:bridge] I lean on it, evenings. Good height for leaning. She did that on purpose, I think.
      [hearts:7] There’s a seat in the bow with your name on. I mean it, I carved it. Spelled it right and everything.`),
  },

  marisol: {
    id: 'marisol', name: 'Marisol Teague', role: 'Peddler and forager', pronouns: 'she/her', age: 48, home: 'A yellow caravan, this week',
    look: { body: 'adult', skin: '#cf8d5e', hair: { style: 'long', color: '#94552e' }, outfit: { style: 'traveller', colors: ['#a5512f', '#efd9ae', '#2f6f78'] }, accessories: ['headscarf', 'earrings', 'backpack'], face: face('sharp', '#b8782c', 'thick', 'long', 'smirk', { blush: 'freckles' }), seed: 121 },
    personality: 'Tall tales, short stays, quick hands. Every price comes with a story and every story has a price.',
    bio: 'Has been arriving in Fennimore Hollow twice a year for twenty years, always on her way to somewhere better, which she has never yet described in any detail.',
    loves: ['spicy', 'fancy', 'smoky'], favorite: 'ploughBoard', dislikes: ['comforting', 'creamy'], gifts: ['cardamom', 'chili', 'starAnise'],
    schedule: { hours: [9, 15] }, unlock: { type: 'level', level: 16 },
    ties: { lenka: 'They undercut each other for love.', cosmo: 'Bought a "genuine cloud" from her. Still has the jar.', crumb: 'Sells a certain clockmaker his boiled sweets.' },
    chapters: [
      ch(1, 'One Careful Owner', `
        marisol smug | You look like a person who needs a spoon that belonged to an admiral.
        hero neutral | Did it, though?
        marisol smug | It belonged to a person who admired. Marisol Teague. I’ve mushrooms that glow, sugar that sulks, and a chestnut that’s seen the sea. Everything’s genuine. Not everything’s true.
        marisol happy | I never stay long. Kettle’s on, though, is it?`,
        [['Stay for one cup.', 'One. I’ve somewhere to be. I’ve always somewhere to be. ... Is that cake?', 7], ['How much for the spoon?', 'For you? A sandwich. And I’ll throw in the story of how I lost the other eleven.', 7]], { ingredients: { chestnut: 4, wildMushroom: 2 }, money: 80 }),
      ch(2, 'The Better Place', `
        marisol neutral | You know I’ve sold the same map nine times? "The road to the Better Place." Folk love it. It’s got a dragon in the corner.
        hero happy | Where does it go?
        marisol smug | Round the back of Upper Sallow and into a bog.
        marisol neutral | Nobody’s ever brought one back. I used to think it’s because they were embarrassed. Now I wonder if they get about as far as the first good inn, and forget what they’d wanted it for.`,
        [['Have you ever found it?', 'Me? I drew it. You can’t live in a place you drew. You’d know where all the mistakes are.', 9], ['I’ll take one. With the dragon.', 'Ha! Tenth. Put it on your wall. It’s safest there.', 7]], { money: 220, gems: 1 }),
      ch(4, 'Second Cup', `
        marisol neutral | Here’s a true one. Every place I stop, I put something in the tea. That’s how I keep my diary. Cardamom from the port. Ginger from a woman who won a horse from me at cards.
        hero happy | And from here?
        marisol neutral | Here I’d nothing to put in. I thought about it all night. Then your auntie, this was years back, she poured me a second cup without asking. Nobody does that, to a peddler. You get the one.
        marisol shy | So that’s what it tastes of, at the end there. It’s the second cup. You’ll have to pour it yourself.`, null, { recipe: 'caravanChai', ingredients: { cardamom: 4, ginger: 4 } }),
      ch(6, 'Axle', `
        marisol neutral | Axle’s gone. Terrible. I’ll be stuck for weeks. Tragic, really.
        hero smug | Bram says he fixed your axle on Monday.
        marisol angry | Bram Oakhollow has said four words since the spring, and he uses them on THAT?
        marisol sad | All right. I went to go. I had the horse in and everything. I got as far as the gate, and the horse stopped. He just looked back over his shoulder. Daft animal. He’s got used to a particular carrot.`,
        [['We can always have more carrots.', 'Don’t. Don’t be nice, I’ve no defences against it. I’ve only got prices.', 10], ['It’s all right to want to stay.', 'It is not all right! I’ve twenty years of stories that end with me leaving! What am I meant to do with the last page?', 11]], { money: 800, points: { lenka: 20, bram: 10 } }),
      ch(9, 'Fixed Address', `
        marisol neutral | Varrow’s given me a stall. By the pump. She says it’s so she can watch me. I said a stall’s only a caravan that’s given up. She said, "Well?"
        marisol happy | I took the wheels off. They’re over the door, all four. It looks quite smart. If anybody asks, I can have them back on in an hour.
        hero happy | Can you?
        marisol smug | I’ve sold the bolts.
        marisol love | I drew a new map, look. It’s got the river, the mill, your door. I put the dragon in at the window table, reading a paper. It’s Maud. Don’t tell Maud.
        marisol love | It’s not for sale. That’s how you can tell it’s genuine.`, null, { money: 2500, gems: 5, ingredients: { moonpetal: 3, wildMushroom: 6 }, items: { sweet_stand: 1 } }),
    ],
    chatter: chatter(`
      That’s a lovely till. I could get you a lovelier one. It fell off a lovelier café.
      I’m off tomorrow. First light. Is there any more of that?
      A duke cried into this scarf. Two coppers.
      You ever need moonpetals, you come to me. Don’t ask what I was doing up a cliff.
      Your Dr Marrow asked if my cough remedy works. I said, "Madam, you’ll never cough at a party again."
      Trust nobody who says "trust me". Trust me.
      Your spoons are far too honest.
      [season:2] Chestnut weather. I’ve got more scars than stock.
      [season:3] Roads are shut. What a shame. What a crying shame. Two sugars.
      [weather:fog] I’ve sold fog. In a jar. The trick’s the label.
      [weather:sunny] I don’t trust it. What’s it want?
      [festival:frostFair] Everything’s half price! It was double yesterday!
      [project:gate] They’ve left the gate open all night. In my trade that’s practically a love letter.
      [hearts:7] I told a story in Lower Sallow, and it was about here, and it was true, and they paid me MORE.`),
  },

  sunniva: {
    id: 'sunniva', name: 'Sunniva Krell', role: 'Bridge engineer', pronouns: 'she/her', age: 39, home: 'A site hut with very good curtains',
    look: { body: 'adult', skin: '#fbd3b4', hair: { style: 'sideBraid', color: '#f0c35a' }, outfit: { style: 'overalls', colors: ['#4b5a78', '#e9dcc4', '#c9503f'] }, accessories: ['headband', 'pencil'], face: face('sharp', '#3a7aa6', 'straight', 'small', 'small', { blush: 'none' }), seed: 122 },
    personality: 'Exact, blunt, secretly enormous sweet tooth. Apologises with numbers.',
    bio: 'Has built fourteen bridges. The one that fell in Fennimore Hollow was not hers. It was her mother’s.',
    loves: ['sweet', 'crunchy', 'nutty'], favorite: 'cherryMuffin', dislikes: ['spicy', 'sour'], gifts: ['raspberry', 'hazelnut', 'butter'],
    schedule: { hours: [8, 17] }, unlock: { type: 'level', level: 18 },
    ties: { bram: '"His tolerances are remarkable." This is the most romantic sentence she has ever said.', linus: 'Asked his permission before she asked the council’s.', pip: 'Respects her methods.' },
    chapters: [
      ch(1, 'Load', `
        sunniva neutral | This chair will bear one hundred and ninety kilograms. That one, a hundred and forty. I would not sit on that one.
        hero shy | Good morning. Is that... a request?
        sunniva neutral | Sunniva Krell. Engineer. I am here to look at a hole where a bridge was. I need coffee, a flat surface, and no conversation about how it will be lovely when it is done.
        narrator neutral | She orders a muffin. Then, very quietly, without raising her eyes from the plans, four more.`,
        [['Are those for the crew?', '... There is no crew. ... I would prefer that this were not discussed.', 8], ['Flat surface: that table. Bram levelled it.', 'It is level to a tenth of a degree. Who is Bram?', 9]], { money: 200 }),
      ch(2, 'Fatigue', `
        sunniva neutral | I have finished my survey. Do you want the polite version?
        hero neutral | The true one.
        sunniva neutral | The old bridge was sound. The maths was sound. It was built for the greatest flood in two hundred years of records. Then there was a greater one.
        sunniva sad | It was not a mistake. I have been over it, and over it. I had hoped to find a mistake.
        hero surprised | Hoped to?
        sunniva neutral | A mistake can be corrected. Good afternoon. Two muffins. No. Three.`,
        [['Why does it matter so much to you?', 'It matters to be accurate. ... That was not accurate. Ask me again some other time.', 8], ['Maybe the correction is just building the next one.', 'That is a sentimental way of putting something entirely correct. I have written it down.', 9]], { money: 260, gems: 1 }),
      ch(4, 'Seven Layers', `
        sunniva neutral | I cannot cook. I can, however, stack.
        narrator neutral | She unrolls a technical drawing of a cake, in three elevations, with load arrows.
        sunniva happy | The crisp layers are in compression. The cream resists shear, poorly, but it has other qualities. The raspberries are keystones. You will notice that it does not lean.
        hero joy | Sunniva, this is a work of art.
        sunniva shy | It is a work of hazelnuts. My mother drew bridges on napkins. I drew cakes on the back. I have never shown anybody one.`, null, { recipe: 'keystoneSlice', gems: 2 }),
      ch(6, 'Ingrid Krell', `
        sunniva sad | It was my mother’s bridge. Ingrid Krell. Her name was on a brass plate, on the north side. I found it in the mud on my first morning. I have it in the hut, in a sock.
        sunniva sad | She read about the flood in a newspaper. She was already ill. Nobody was hurt, but she did not believe them. She asked me every day: "Are you certain nobody was on it?" I had rung the council. I was certain. She asked anyway.
        sunniva sad | I took this contract because the maths was sound. And because I wanted to come here, and count everyone.`,
        [['Everyone’s here, Sunniva. Everyone’s fine.', 'Four hundred and twelve. I have the list. ... I have been ticking them off when they come in for coffee.', 11], ['Put the plate on the new bridge.', 'It would be irregular. ... North side. I would have to move a bolt. I have already moved the bolt.', 11]], { money: 900, points: { bram: 20, linus: 10 } }),
      ch(9, 'Live Load', `
        sunniva neutral | The test is this. You put the greatest expected load upon the structure, and you stand beneath it. It is traditional. It concentrates the engineer.
        hero surprised | You stood UNDER it?
        sunniva happy | I asked for forty tonnes of gravel. Mayor Vane sent the town. All of them. They brought a table. Bram had brought a stool, and he stood beneath with me, and looked up, and said, "Not a hair."
        sunniva shy | He held my hand. It was forty-one seconds. I was not counting. I was counting.
        sunniva love | I have been offered a viaduct in the south. I have declined. I have a stool here, and a seat in a watchtower, and an extremely thorough nine-year-old. Mother would have wanted the figures. Four hundred and twelve, plus one.`, null, { money: 2600, gems: 5, items: { fountain: 1 }, points: { bram: 25, pip: 15 } }),
    ],
    chatter: chatter(`
      Coffee. One sugar. Exactly one. Then please leave the bowl.
      Your shelf brackets are excellent. I realise that is an unusual thing to say. I will not be taking it back.
      A croissant is ninety per cent air. It should not work. I find it inspiring.
      I am not eating cake. I am studying its failure modes.
      The Oakhollow child asked how much a cloud weighs. I told her. We were both delighted.
      Eleven people have told me it will be lovely when it is done.
      That beam has another two hundred years in it. You may relax.
      [season:3] Cold contracts steel. It does the same to people, but they buy more buns.
      [season:0] The river is up nine centimetres. I look at it. It looks at me.
      [weather:rain] I am aware that it is raining. I have a gauge. I have three gauges.
      [weather:storm] I will sit here, if I may. Facing the river. It is only a preference.
      [festival:harvestHome] I calculated the trestle’s limit. It will hold all the pies. I was asked to check again, with the pies.
      [project:bridge] A child skipped across it today. Resonance was negligible. I went back to the hut and had a moment.
      [hearts:7] I have revised my estimate of you upward. Twice. There is no upper bound in the notes.`),
  },

  ambrose: {
    id: 'ambrose', name: 'Ambrose Pell', role: 'Food critic (in disguise)', pronouns: 'he/him', age: 55, home: 'The inn, under four names',
    look: { body: 'adult', skin: '#f4c19a', hair: { style: 'sidePart', color: '#4a2f2a' }, outfit: { style: 'longcoat', colors: ['#5d7f4a', '#f3e3bd', '#a5512f'] }, accessories: ['necktie', 'satchel'], face: face('narrow', '#46546e', 'arched', 'pointed', 'smirk', { beard: 'handlebar', glasses: 'tiny', blush: 'none' }), seed: 123 },
    personality: 'Acid pen, mortifying disguises, a heart he has filed under miscellaneous.',
    bio: 'The most feared palate in the uplands. Believes nobody has ever seen through a moustache of his. Everybody has seen through all of them.',
    loves: ['fancy', 'creamy', 'light'], favorite: 'pearTart', dislikes: ['crunchy', 'cold'], gifts: ['vanilla', 'pistachio', 'fig'],
    schedule: { hours: [12, 15] }, unlock: { type: 'level', level: 22 },
    ties: { jasper: 'Reviewed his first novel. Has thought about it since.', odalys: 'She fed him for a whole winter when he was seven.', aurelio: 'Once gave him a rave. Has regretted the encouragement.' },
    chapters: [
      ch(1, 'An Ordinary Farmer', `
        ambrose smug | Good day. I am an ordinary farmer. I have come from my ordinary farm.
        narrator neutral | His moustache is on upside down. He is holding a turnip as though it might ring.
        hero neutral | Welcome! What do you farm?
        ambrose surprised | ... Turnip.
        ambrose neutral | Just the one. It is a very exclusive farm. I shall have the pear tart. I shall be eating it for no reason, and I shall not be taking notes. What is your surname? How do you spell it?`,
        [['Enjoy your tart, Mr Turnip.', 'Thank you. You have been completely deceived. By which I mean served.', 7], ['Your moustache is slipping.', 'It’s a rural moustache. They roam.', 7]], { money: 300 }),
      ch(2, 'Column Inches', `
        ambrose neutral | I am today a visiting bishop. Bless this, and so on. Might I ask: does nobody here send anything back?
        hero neutral | Not often. Why?
        ambrose neutral | I have sent back a great many things. Soups. Chefs. A wedding cake, once, from the wedding.
        ambrose sad | One gets the most marvellous letters when one is cruel. "How I laughed!" I have three drawers of them. Do you know how many I have received for being kind? One. It was from a baker. I have never known where to file it.`,
        [['What did it say?', '"Thank you, I nearly stopped." That’s all. I nearly stopped, too, having read it.', 9], ['More tart, Your Grace?', 'My child, you are a comfort. Two slices. And bless the cream.', 6]], { money: 380, gems: 1 }),
      ch(4, 'Table Four', `
        ambrose shy | I’m a lighthouse-keeper. No. Oh, bother it, I’m so tired, and the beard itches.
        ambrose neutral | Ambrose Pell. The Upland Gazette. You’ll have hated me for years, I expect.
        hero happy | We’ve known since the turnip.
        ambrose surprised | ... And you went on bringing me the good fork?
        ambrose sad | I was here before. Not as a bishop. I was seven. We’d had a bad year, my mother and I. A tall woman gave me soup every day for a winter, and said I was her "taster". She’d ask, very seriously, "Well? What does it want?" I’d say, "Salt." She’d put in salt. I’ve been doing that job ever since. I just forgot the bit where you’re grateful.`,
        [['So... what does it want?', '... Nothing. It doesn’t want anything at all. Would you excuse me? It’s the beard.', 11], ['She’d have been proud of you.', 'She’d have been proud of about a third of me. But she’d have started there.', 10]], { money: 900, gems: 2 }),
      ch(6, 'What Rises', `
        ambrose neutral | I have never told a soul I can cook. A critic who cooks is just a man with a glass house and a very good arm.
        ambrose happy | It’s a soufflé. Everyone’s so frightened of them. You must fold as if you’re trying not to wake it. And then, this is the vital part, you must not open the door to check. You have to believe in it, from the other side of the glass.
        hero happy | That doesn’t sound like you at all.
        ambrose shy | No. It’s awful, isn’t it? I got it out of a review I never published.`, null, { recipe: 'criticSouffle', gems: 2 }),
      ch(9, 'Page One', `
        ambrose neutral | I’ve filed my piece. They wanted three hundred words. I sent nine.
        hero neutral | Should I be worried?
        ambrose happy | "Go. Sit by the window. Say what you’re hungry for."
        narrator neutral | You count them on your fingers. It is ten. He waits until you have noticed.
        ambrose smug | One extra. On the house.
        ambrose shy | They put it on page one. I’ve given up the column. I’m writing something longer. Mr Quill is being very patient with my adverbs.
        ambrose love | Three drawers of letters, I’ve burned. I kept the baker’s. I’ve worked out where it goes. It goes in my coat.`, null, { money: 5000, gems: 6, items: { table_marble: 2 }, title: 'Reviewed on Page One' }),
    ],
    chatter: chatter(`
      I am a simple shepherd. Baa. That is what we say.
      Pretend you do not know me. No, more convincingly. You keep smiling.
      This crust is either an accident or a triumph. I shall need another to be sure.
      I once described a pie as "structurally pessimistic". Gus wrote to me. He took it as a compliment.
      Seasoned correctly. I’m quite shaken.
      Is this chair for customers, or is it a personality test?
      The child in the beret has offered to teach me about disguises. I’ve booked in for Wednesday.
      [season:3] Today I’m a snowman. It’s very difficult to hold the fork.
      [season:1] Wool beard in midsummer. One suffers for the craft.
      [weather:rain] My eyebrows have come off. Kindly look at the cake.
      [festival:harvestHome] I’ve judged pies for thirty years. Today I was handed one and told just to eat it. Imagine.
      [festival:mittenSwap] I’ve got somebody’s mitten. It has a dropped stitch. I may never take it off.
      [project:library] They’ve shelved me next to Mr Quill. P, Q. We’re neighbours. It’s rather nice.
      [hearts:7] Between ourselves, I’ve run out of moustaches. I thought I might come as me.`),
  },

  crumb: {
    id: 'crumb', name: 'Cornelius Crumb', role: 'Clockmaker', pronouns: 'he/him', age: 78, home: 'The clock-tower room',
    look: { body: 'elder', skin: '#b0714a', hair: { style: 'balding', color: '#f4f0ea' }, outfit: { style: 'scholar', colors: ['#e0a03a', '#fff4de', '#7a4630'] }, accessories: ['bowtie'], face: face('calm', '#7b5130', 'bushy', 'long', 'smile', { beard: 'moustache', glasses: 'halfmoon', blush: 'soft' }), seed: 124 },
    personality: 'Courtly, precise, grieving. Winds things when he is nervous: watches, music boxes, once a fork.',
    bio: 'The other half of the sign. He crossed the bridge one spring morning with a quarrel unfinished and a part for the clock on order, and by evening there was no bridge.',
    loves: ['comforting', 'floral', 'fancy'], favorite: 'hillTea', dislikes: ['spicy'], gifts: ['blackTea', 'rose', 'honeyflower'],
    schedule: { hours: [15, 18] }, unlock: { type: 'quest', quest: 'm36' },
    ties: { odalys: 'Tea at ten past four, for twenty-six years.', maud: 'Received, at last, one letter. Late. Intact.', hazel: 'Has the other half of the page, and of the story.', fitz: 'His new apprentice. The workshop now has a bucket of sand.' },
    chapters: [
      ch(1, 'Ten Past Four', `
        narrator neutral | He has been standing outside for some time. When he comes in, he lifts the door, then pushes.
        crumb shy | Forgive me. I seem to have... yes. The hinge. I always meant to see to that hinge.
        crumb neutral | I’d like a table for two, if it’s no trouble. I know there’s only one of me. I should like to be reminded of it properly.
        hero love | The window table, Mr Crumb. The pot’s warm.
        crumb sad | Ah. You know, I practised this. I had a whole sentence. I’ve been carrying it for nine years, and I find it was addressed to somebody else.`,
        [['You can say it anyway. I’ll listen.', '"I should have said please." There. It’s not a very long one, is it? For the weight of it.', 12], ['Shall I pour two cups?', '... Yes. Hers with the milk in first. It’s quite wrong. I told her so nine thousand times.', 12]], { money: 500 }),
      ch(2, 'The Part', `
        crumb neutral | I was only going to Sallowmere for an escape wheel. Brass. The size of a biscuit. The tower clock had begun to lose a minute a week.
        crumb sad | There was a commission there as well. The cathedral. Two years’ work. I said, "Come with me." She said, "Stay." We were each so very sure that the other one was being asked the easier thing. So I took my hat.
        crumb sad | By the time the water was down, the road was gone, and I had written, and she had not answered. I thought: well, there is your answer. One gets so good at reading silence. One forgets it can be merely the post.`,
        [['She wrote back. In the recipe book. For years.', 'She... in the margins? She always did argue in margins. May I? No. Not yet. Let me clean my glasses first. They’re perfectly clean. Let me clean them.', 13], ['She went to the river every spring, with her good shoes on.', 'The brown ones? With the button? ... Oh, my dear. Oh, my dear old girl.', 13]], { money: 700, gems: 2 }),
      ch(4, 'Winding', `
        crumb neutral | Young Corrigan is a remarkable mechanic. He overwound a carriage clock yesterday, and it left the building.
        crumb happy | I find I like the noise. I’d got the shop in Sallowmere so quiet. A hundred clocks, all correct. It’s a dreadful sound, a hundred clocks agreeing with each other.
        crumb neutral | Odalys kept hers seven minutes fast, "to have something in hand". It’s still seven minutes fast. You never corrected it.
        hero shy | I didn’t like to.
        crumb happy | No. Nor shall I.`,
        [['What would you do with seven minutes?', 'I’d get here at three minutes past. And I’d wait for her, for once.', 11], ['Would you teach me to wind it?', 'Eleven turns. Never twelve. At twelve it feels taken for granted.', 10]], { items: { clock_tall: 1 }, money: 900 }),
      ch(6, 'Twelve to a Plate', `
        crumb happy | I have been baking. Do not be alarmed. It is really only clockwork, with eggs.
        crumb neutral | Almond, vanilla, coffee. And her pink sugar, which Miss Varrow let me have after a very thorough interview. Each one is painted with an hour. They are to be eaten in any order one likes. That was the hard part, for me. I made the four last.
        hero happy | And there’s an extra one. With no numbers on.
        crumb love | That’s for when you’re not counting.`, null, { recipe: 'clockMacaron', gems: 2 }),
      ch(8, 'Half a Page', `
        crumb neutral | Hazel Dunmore gave me a tea cosy yesterday. She told me, "She waited, Cornelius. She was furious, and she waited. I was to tell you both things."
        crumb sad | We sat for an hour. For some of it she thought I was the coalman. She was extremely stern with me about the coal.
        crumb love | I’ve joined the page. I used the good glue. It’s a cake we always meant to put on the menu, and we never could agree on the name. She’s written hers at the top, and crossed out mine. Then, underneath, in different ink, she’s crossed out hers, and written mine back in.`,
        [['What was your name for it?', 'Oh, it wasn’t clever. I just called it after the best part of the day.', 14], ['She forgave you.', 'She did, didn’t she? In front of a CAKE. She’d never have said so to my face.', 13]], { money: 1500, gems: 4, points: { hazel: 20 } }),
      ch(10, 'Losing a Minute', `
        crumb neutral | The tower clock is losing a minute a week again. Corrigan is beside himself. He’s worked out exactly why.
        hero neutral | Can it be fixed?
        crumb smug | In about ten minutes. I have asked him not to.
        crumb happy | You see, somebody will have to go up, every week, and put it right. They’ll grumble about the stairs. They’ll take a flask. They’ll look out over the whole town, with its lamps lit, and give it back its minute. I won’t always be able to do it. I thought you’d like it to be a job, and not only a clock.
        crumb love | I had twenty-six years, you know. And then nine that I got wrong. And then you put a light on in the window, and I’ve had all this. She’d say I was spoiled. She’d say sit down, Cornelius, it’s ten past.`, null, { money: 6000, gems: 10, items: { dragon_teapot: 1 }, title: 'Keeper of the Minute' }),
    ],
    chatter: chatter(`
      Good afternoon. Am I early? I do hope I’m early.
      That clock is four seconds slow. I’ve said nothing. I’m quite proud of myself.
      A cup of tea is a very accurate unit of time, if you don’t rush it.
      I wound your pepper mill. I do apologise. My hands get ideas.
      She used that chip in the counter as a ruler. "One chip of butter." It’s how you got short scones.
      Corrigan asked what happens if you put a spring in backwards. We both know, now.
      Seventy-eight. I’m told it’s a lot. It went by in about a fortnight.
      [season:0] She liked the first week of spring. She said it was the year clearing its throat.
      [season:3] Cold slows a pendulum, very slightly. Winter really is longer. I’ve measured it.
      [weather:rain] I used to be frightened of this sound. It’s only rain. It’s only ever been rain.
      [weather:snow] Snow on the hands of the clock. Nobody in town will know what time it is. How restful.
      [festival:lanternNight] I sent one up. It had nine years of letters in it, folded very small. It flew beautifully. I’m told she always did say I was full of hot air.
      [festival:blossomWake] I proposed under that tree, every spring for eleven years. She said, "Ask me next year." It was our joke. I never missed a year, and then I missed nine.
      [hearts:7] You’ve her way of not saying anything while somebody’s having a cry. It’s a very great talent.`),
  },
};
