import { chapter as ch, chatter, face } from './_text.js';

export const REGULARS_A = {
  maud: {
    id: 'maud', name: 'Maud Pennywhistle', role: 'Retired postmistress', pronouns: 'she/her', age: 71, home: 'The Old Post Office',
    look: { body: 'elder', skin: '#fbd3b4', hair: { style: 'bun', color: '#d9d4d6' }, outfit: { style: 'postman', colors: ['#394a5e', '#e9dcc4', '#c9503f'] }, accessories: ['postCap', 'satchel'], face: face('sharp', '#46546e', 'straight', 'pointed', 'small', { glasses: 'halfmoon' }), seed: 101 },
    personality: 'Speaks in telegrams. Knows everybody’s business and considers it a public service.',
    bio: 'Forty-four years of letters, not one lost. She will tell you that before you ask. She will not tell you about the one she is still carrying.',
    loves: ['warm', 'comforting', 'bitter'], favorite: 'hillTea', dislikes: ['spicy', 'cold'], gifts: ['blackTea', 'butter', 'rose'],
    schedule: { hours: [8, 11] }, unlock: { type: 'start' },
    ties: { ottoline: 'Best friends for fifty years. Not speaking for nine.', hazel: 'Reads Hazel her letters aloud, including the ones Hazel wrote.', crumb: 'Holds a letter that should have reached him.' },
    chapters: [
      ch(1, 'Delivery', `
        maud neutral | You are the great-niece. Or the great-nephew. Or the great-something. The handwriting on the will was dreadful.
        hero happy | The great-something. Welcome in.
        maud neutral | Hm. Door sticks. Lift, then push. Your aunt used her hip. I used language.
        maud neutral | I am Maud Pennywhistle. Postmistress. Retired. The post office was retired; I went down with it.
        maud smug | I shall come at eight. I shall have the table by the window. This is not a request, it is a schedule.`,
        [['Eight it is. I’ll have the pot warm.', 'Warm the pot. Hm. Somebody raised you.', 5], ['Which table did Odalys sit at?', 'The one you are leaning on, dear. Do not move. It suits the pair of you.', 6]], { money: 40, ingredients: { blackTea: 6 } }),
      ch(2, 'Forty-Four Years', `
        maud neutral | Forty-four years. Snow, flood, geese. Do you know how many letters I lost?
        hero neutral | None?
        maud smug | Correct. None. One was eaten, but I had the goat write an apology.
        maud neutral | They shut the office the winter after the bridge went. No road, no coach. No coach, no post. Ottoline signed the paper. With my pen.
        maud sad | It was a good pen.`,
        [['Maybe she had no choice.', 'Everyone has a choice, dear. She had it on Tuesday and I heard about it on Thursday.', 2], ['I’m sorry. Forty-four years is a long time.', 'It was very short, actually. That is the trouble with it.', 6]], { items: { shelf_books: 1 }, money: 60 }),
      ch(4, 'Second Class', `
        maud neutral | I have brought you something. Do not make a face about it.
        hero surprised | A recipe? It’s written on the back of a customs form.
        maud neutral | Shortbread. I baked it for the sorting room every Friday. It wants cold hands and a hard heart.
        maud happy | Your aunt said mine was better than hers. In writing. I had it framed.
        maud neutral | Prick it with a fork. Three rows. It is not decoration, it is postage.`, null, { recipe: 'postShortbread', gems: 1 }),
      ch(6, 'Undelivered', `
        maud sad | I said none. I told you none, the first morning. That was not accurate.
        maud sad | There is one letter. It came the week of the Wet Spring, off the last coach, soaked through. The address had run. I could read "Thistle" and nothing else.
        hero neutral | It was for Odalys.
        maud sad | I dried it on the range. I was going to take it over that evening. Then the office was closed, and there were the geese, and it was a week late. Then it was a month late. You would not believe how quickly a thing becomes too late to be merely late.
        maud sad | Nine years. She came in for stamps we no longer sold, and I said good morning to her.`,
        [['You could still deliver it.', 'To whom? She... hm. To you, I suppose you mean. Let me be brave about it for a week or so first.', 6], ['She’d have forgiven you.', 'Yes. That is precisely why I could not face it.', 8], ['Do you still have it with you?', 'In the satchel. Where else would a letter be?', 5]], { gems: 2, money: 150 }),
      ch(8, 'The Good Pen', `
        maud neutral | Ottoline Vane was in here yesterday. At my table.
        hero shy | She asked which one was yours. I think she meant to be found.
        maud neutral | She left this on the saucer. It is my pen. She has had it re-nibbed.
        maud surprised | There was a note. "I should have come on the Tuesday." That is all. No signature. She always did forget to sign things that mattered.
        maud shy | I have written back. One line. I would like you to deliver it, please. You are the nearest thing to a postal service this town has got.`,
        [['Consider it delivered.', 'Good. Properly, now: knock, hand it over, no loitering. Loiter a little. Tell me her face.', 8], ['You could walk it over yourself.', 'It is forty yards, dear. It is a very long forty yards. But... give me my hat.', 10]], { items: { painting_sea: 1 }, points: { ottoline: 25 } }),
      ch(10, 'Return to Sender', `
        maud happy | They have asked me to open the counter again. Two mornings a week. Ottoline proposed it and I seconded it before she could sit down.
        maud neutral | First day, there was a queue. The Oakhollow child posted a frog.
        hero joy | Did you deliver it?
        maud smug | First class.
        maud love | I have a clean record again, thanks to you. None lost. One late. I have decided I can live with late.
        maud neutral | Same time tomorrow. Warm the pot.`, null, { money: 1200, gems: 5, items: { dresser: 1 }, title: 'Honorary Postie' }),
    ],
    chatter: chatter(`
      Tea. Hot. No conversation until the second cup.
      The Finch man is singing in the street again. I have opened a window so as to disapprove properly.
      I do not gossip. I distribute information.
      Your sign is one inch crooked. I have told three people, so it will be mentioned.
      A letter is just a person who could not get away.
      Bram Oakhollow is mending my step. He said four words. I am worried he is unwell.
      Sit up. Not you, dear. The cat.
      [season:3] Snow to the letterbox. In my day we delivered through it, in it and under it.
      [season:0] Spring post. Seed catalogues and declarations. I could always tell which by the weight.
      [weather:rain] It rained like this the week the bridge went. I notice rain now.
      [weather:fog] Fog. I once delivered to the same house four times and got a different answer each go.
      [festival:lanternNight] I have written a name on my lantern. No, you may not see it.
      [project:fountain] The fountain is running. I may have thrown in a stamp. For luck.
      [project:bridge] A coach came in this morning. I stood there like a girl. A sack of post, child. A sack.
      [hearts:7] You may call me Maud. You have been doing so already, but now it is authorised.`),
  },

  bram: {
    id: 'bram', name: 'Bram Oakhollow', role: 'Carpenter', pronouns: 'he/him', age: 45, home: 'Oakhollow Yard',
    look: { body: 'stout', skin: '#e6a97c', hair: { style: 'crop', color: '#6e4028' }, outfit: { style: 'overalls', colors: ['#5d7f4a', '#f3e3bd', '#a5512f'] }, accessories: ['pencil'], face: face('calm', '#7b5130', 'bushy', 'round', 'small', { beard: 'full', blush: 'none' }), seed: 102 },
    personality: 'Enormous, careful, sparing with words. Measures everything twice, including sentences.',
    bio: 'Built half the doors in Fennimore Hollow and can tell who is behind each by how they shut it. Raising Pip on his own, mostly by building whatever she draws.',
    loves: ['hearty', 'savory', 'crunchy'], favorite: 'cheeseToastie', dislikes: ['floral', 'fancy'], gifts: ['cheese', 'ham', 'hazelnut'],
    schedule: { hours: [8, 13] }, unlock: { type: 'start' },
    ties: { pip: 'Her father, and occasionally her suspect.', sunniva: 'Agrees with her about joints. Goes red about everything else.', gus: 'Owes him a new door for the mill.' },
    chapters: [
      ch(1, 'Level', `
        bram neutral | Table’s off.
        hero surprised | Off what?
        bram neutral | Level.
        narrator neutral | He folds a paper napkin four times, slides it beneath one leg, sets a pencil on the tabletop. The pencil stays put. He nods at the pencil.
        bram neutral | Bram. I did the shelves. Long time back.`,
        [['They’re beautiful shelves.', 'They’re straight. ... Thank you.', 5], ['Could you look at the door, too?', 'Door’s not broken. Door’s shy. Lift, then push.', 5]], { money: 50, items: { stool_round: 2 } }),
      ch(2, 'Commission', `
        bram neutral | Pip wants a watchtower.
        hero happy | That sounds like Pip.
        bram neutral | With a moat. We’re on a slope.
        bram shy | Her mother drew the plans for things. I only ever built them. Now Pip draws. Same way of holding the pencil.
        bram happy | So. It’ll have a moat.`,
        [['You’ll need somewhere for the water to go.', 'Hm. Back into the top. Boy Fitz has a pump. ... That might explode. She’d like that.', 6], ['Does she talk about her mother?', 'Asks things, at bedtime. I tell her what I know. Runs out quick. You sort of have to sand the same bit over.', 7]], { items: { crates: 1, table_barrel: 1 }, money: 80 }),
      ch(4, 'Tolerances', `
        bram neutral | Brought my own lunch. Rude, that. Sorry.
        hero surprised | Bram, did you cut that sandwich with a saw?
        bram neutral | Square first. Then a fine saw. Dovetail. Halves don’t slide.
        narrator neutral | He hands over one half. It clicks away from the other with a small, satisfying sound.
        bram happy | Apple’s the trick. Keeps the ham honest. You could sell it. If you had a square.
        bram neutral | I’ve a spare square.`, null, { recipe: 'dovetail', items: { shelf_jars: 1 } }),
      ch(6, 'The Engineer', `
        bram shy | That engineer. For the bridge. Krell.
        hero smug | Sunniva. Yes?
        bram shy | She looked at my trestles. Said, "Finally, somebody who can count." Then she left.
        bram shy | That was Monday.
        hero neutral | Bram, it’s Friday.
        bram neutral | Been thinking what to say back.`,
        [['"Thank you" is traditional.', 'Bit forward. ... No. No, you’re right. Thank you. I’ll practise it on the mule.', 6], ['Build her something.', 'A stool. She stands on a bucket to see the plans. Drives me spare, that bucket. Right. A stool.', 9]], { items: { chair_ladder: 4 }, money: 400, points: { sunniva: 15 } }),
      ch(9, 'Room for One More', `
        bram neutral | Finished the watchtower. Three seats.
        hero happy | You, Pip, and a guest?
        bram shy | Sunniva found the level was out. By a hair. I never miss a hair. I think I left it for her to find.
        bram happy | Pip’s written it up as solved.
        bram neutral | I don’t say much. You know that. So: this place. When I come in, the noise in my head sits down. That’s what you built.
        bram love | It’s level.`, null, { money: 1500, items: { bench_nook: 1, table_farm: 1 }, gems: 4 }),
    ],
    chatter: chatter(`
      Morning.
      Good chair, that. One of mine.
      Table six wobbles. Not now. Eventually.
      Pip says you are under observation. Sorry about that.
      Oak’s patient. Pine’s a gossip. Beech does as it’s told.
      Ate it all. That’s the review.
      Counter’s holding up. So are you.
      [season:2] Leaves down. You can see how the trees are built. Best bit of the year.
      [season:3] Wood shrinks in the cold. Doors get easier. People don’t.
      [weather:rain] Rain’s good. Shows you where the roof’s lying.
      [weather:storm] If anything blows off, keep the pieces.
      [project:bridge] Walked across it. Walked back. Did that a few times.
      [festival:harvestHome] Built the long table for tonight. Everyone’ll fit. I checked with string.
      [hearts:7] Kept you an offcut. Walnut. No reason. It’s just nice to hold.`),
  },

  ines: {
    id: 'ines', name: 'Dr Ines Marrow', role: 'Village doctor', pronouns: 'she/her', age: 52, home: 'Surgery on Tanner Lane',
    look: { body: 'adult', skin: '#b0714a', hair: { style: 'pixie', color: '#8d8894' }, outfit: { style: 'longcoat', colors: ['#7aa7a0', '#fff6e4', '#b5643c'] }, accessories: ['satchel', 'earrings'], face: face('droopy', '#5a3a28', 'straight', 'long', 'smirk', { glasses: 'square', blush: 'none' }), seed: 103 },
    personality: 'Bone-dry, overworked, kinder than she lets on. Has not finished a hot drink since the Wet Spring.',
    bio: 'The only doctor in three valleys, which means the only one who is not allowed to be ill. Prescribes rest constantly. Has read about it.',
    loves: ['bitter', 'caffeinated', 'spicy'], favorite: 'hollowCoffee', dislikes: ['sour', 'cold'], gifts: ['coffeeBeans', 'ginger', 'darkChocolate'],
    schedule: { hours: [8, 18] }, unlock: { type: 'start' },
    ties: { elowen: 'Her niece. Took over the herb garden, then the kitchen, then most of the shelves.', hazel: 'Visits every evening. Not always as a doctor.', gus: 'Has told him to rest that knee eleven times.' },
    chapters: [
      ch(1, 'Take One Cup', `
        ines sleepy | Black coffee. Large. If I fall asleep in it, turn my head to the side.
        hero surprised | Long night?
        ines neutral | Twins. Then a sprain. Then a man convinced he had swallowed a button. He had not. I was wearing it.
        ines smug | Ines Marrow. I am your doctor, whether or not you had plans. You look healthy. It is very suspicious.`,
        [['This one’s on the house.', 'Free coffee for a doctor. You will live to be a hundred. I will personally see to it.', 6], ['When did you last sleep?', 'Define sleep. Define last. Actually, only define coffee, and pour it.', 4]], { money: 50, ingredients: { coffeeBeans: 8 } }),
      ch(2, 'Bedside Manner', `
        ines neutral | Do you know what most people in this town have wrong with them?
        hero neutral | Knees?
        ines neutral | Also knees. No. They sit in my surgery with nothing at all the matter and they talk for twenty minutes. I used to write "lonely" on the card. There is no powder for it.
        ines happy | I have had half as many of those since you opened the door. I came to complain. You are ruining my practice.`,
        [['I’ll try to be worse at this.', 'See that you do. In the meantime, another cup.', 5], ['And who do you talk to for twenty minutes?', '... That is an extremely good question and I am going to be called away now. Listen. Somebody’s knee.', 7]], { money: 120, gems: 1 }),
      ch(4, 'Doctor, Heal Thyself', `
        narrator neutral | Ines has been staring at the menu for some time. She is holding it upside down.
        hero sad | Ines. You’re shaking.
        ines neutral | It is a small fever. I have looked at it. I told myself to go to bed and I was very rude to me.
        hero neutral | Sit. I’m making soup.
        ines sad | My mother’s was carrot, onion, leek. Nothing else. She said if you need more than that you need a priest.
        ines shy | ... This is annoyingly close. Write it down. Call it whatever you like. Sitting down is part of the recipe.`, null, { recipe: 'doctorsBroth', gems: 1 }),
      ch(6, 'The House Call', `
        ines sad | I called on Hazel Dunmore last night. She offered me tea, and asked after my studies. I finished my studies thirty years ago.
        ines neutral | I can set a bone. I can bring down a fever. For this I can sit in a chair and be whoever she needs me to be until it gets dark.
        ines sad | Your aunt did the afternoons, you know. Every day. She never told anyone. I only found out because after she died, nobody came at four.`,
        [['I could take the afternoons.', 'I was not asking. ... I was asking. Thank you. She likes the window seat, and being lied to about cake.', 10], ['It sounds like you’re doing it right.', 'There is no right. There is only turning up. But it was kind of you to say so.', 6]], { points: { hazel: 20 }, money: 400 }),
      ch(9, 'Day Off', `
        ines happy | Observe. A Tuesday. Four in the afternoon. I am sitting down, and nobody is bleeding.
        hero joy | Who’s got the surgery?
        ines smug | Elowen. She passed her examination. She has alphabetised my cupboards and labelled the skeleton. His name is Gerald now.
        ines neutral | I have been handed a cup of coffee every day for a long time. It has always gone cold on some windowsill.
        ines love | This one is still hot at the bottom. I had no idea. It is a completely different drink.`, null, { money: 1800, gems: 4, items: { armchair_wing: 1 } }),
    ],
    chatter: chatter(`
      Coffee. Intravenously, if you have the equipment.
      I prescribe one of those buns. I shall be conducting the trial myself.
      Gus is walking on that knee again. I can hear it from here.
      Nobody has ever died of an extra biscuit. I have checked the literature.
      If anyone asks, I am out. If anyone is bleeding, I am in.
      Elowen has put a plant in my stethoscope drawer. It appears to be thriving.
      Your posture is appalling and your cake is excellent. On balance, carry on.
      [season:3] Half the town has a cough and the other half is about to.
      [season:0] Hay fever. I am surrounded by people weeping at daisies.
      [weather:storm] Someone will be up a ladder in this. Someone is always up a ladder.
      [weather:snow] Eleven slips this morning. Twelve, counting mine, which did not happen.
      [festival:mittenSwap] I put in a pair of surgical gloves. Nobody has laughed yet. They will.
      [festival:frostFair] I am on duty at the ice. By which I mean I am holding a hot drink near it.
      [hearts:7] I sat in the square for ten minutes today. On purpose. I blame you.`),
  },

  gus: {
    id: 'gus', name: 'Gus Tamsin', role: 'Miller', pronouns: 'he/him', age: 63, home: 'Tamsin’s Mill',
    look: { body: 'stout', skin: '#ffe3cf', hair: { style: 'balding', color: '#d9d4d6' }, outfit: { style: 'baker', colors: ['#c9b08a', '#fbf1dc', '#6a4a3c'] }, accessories: ['scarf'], face: face('droopy', '#3a7aa6', 'bushy', 'round', 'small', { beard: 'handlebar', blush: 'rosy' }), seed: 104 },
    personality: 'Cheerfully convinced of disaster. Every compliment arrives inside a complaint.',
    bio: 'The windmill has not turned since the sail tore. Gus grinds by hand, says it is not worth fixing, and climbs up to oil it every single Sunday.',
    loves: ['hearty', 'crunchy', 'savory'], favorite: 'oatCookie', dislikes: ['fancy', 'light'], gifts: ['oats', 'yeast', 'onion'],
    schedule: { hours: [9, 14] }, unlock: { type: 'start' },
    ties: { rook: 'His grandchild. He has no idea what to say to them, so he says "eat something".', bram: 'Best customer, if being owed a door counts.', henrik: 'Thirty years of arguing about whether flour or honey matters more.' },
    chapters: [
      ch(1, 'It Won’t Last', `
        gus neutral | So. You’re opening it up again. Won’t last.
        hero happy | Good morning to you too.
        gus neutral | Is it, though? I’ve brought your flour. It’s not my best. Bit coarse. Bit damp. Probably weevils.
        narrator neutral | It is the softest, whitest flour you have ever put your hand into.
        gus neutral | Gus Tamsin. Miller. For now.`,
        [['This flour is perfect.', 'You wait. Something’ll be wrong with it. Give it time.', 4], ['For now? What happens next?', 'Knees, mostly. Then the roof.', 5]], { ingredients: { flour: 12, oats: 6 }, money: 30 }),
      ch(2, 'Sundays', `
        gus neutral | Seen me up the mill, have you? Sunday?
        hero neutral | You were waving an oil can.
        gus angry | I was not waving. That was falling, briefly.
        gus sad | Sail tore the same night as the bridge. Forty foot of canvas, gone over the ridge like a goose. No sense mending it. No road to send flour down. No sense at all.
        gus neutral | You’ve got to oil it, though. Otherwise it seizes. Then you’d never... well. You’ve just got to oil it.`,
        [['You think it’ll turn again.', 'I do not! ... Don’t go telling people that.', 7], ['Be careful up there.', 'Why? I’m not. Never has been any use, careful.', 4]], { money: 100, ingredients: { flour: 10 } }),
      ch(4, 'Grumble', `
        gus neutral | Made this at five this morning. Couldn’t sleep. It’s come out terrible.
        hero joy | Gus. This bread is extraordinary.
        gus neutral | Dense.
        hero happy | In the best way.
        gus neutral | Be stale tomorrow.
        narrator neutral | It is not stale tomorrow, or the day after. By Thursday it has, if anything, improved.
        gus shy | Rook’s mother used to stand on a box to knead it. You can have the recipe. Nobody else wants it. Rook might. I haven’t asked. You could ask. Don’t say I said.`, null, { recipe: 'grumbleLoaf', points: { rook: 10 } }),
      ch(6, 'Eat Something', `
        gus sad | They don’t talk to me, Rook. I said "morning" and got a look like I’d sold the horse.
        gus sad | Their mum went down the road for work, after the bridge. Meant to be a season. She writes. Rook puts the letters in a tin, unopened. I’ve seen the tin.
        gus neutral | I say, "Eat something." That’s all that comes out. Forty things in here, all lined up, and that’s the one that gets through the door.`,
        [['Maybe that’s the one that means all forty.', '... Hm. Well. Maybe. Doubt they’d know that, though.', 8], ['Show Rook the mill. Right up to the top.', 'It’s filthy up there. There’s bats. ... They’d love that, wouldn’t they?', 10]], { money: 450, points: { rook: 20 } }),
      ch(9, 'Turning', `
        gus joy | It’s going round. You hear it? That’s my ceiling, that is. That’s my floor. Whole house humming like a kettle.
        hero joy | You did it, Gus.
        gus neutral | Rook did the rigging. Hung off the cap by one foot, painting a great black bird on the canvas. I shouted, "Careful!" They shouted back, "No use, careful!" Don’t know where they get it.
        gus happy | They opened the tin. Read me every one. Took all night. She’s coming at Frost Fair, their mum.
        gus shy | I’ve looked at it from every side and I can’t find what’s wrong with it. It’s very unsettling.
        gus love | It might last. There. Don’t let on.`, null, { money: 2000, gems: 4, items: { sacks: 2, hearth: 1 } }),
    ],
    chatter: chatter(`
      Lovely day. It’ll turn.
      That’s a good loaf. Shame about everything else.
      My knee says rain. My knee’s generally right. My other knee’s an optimist.
      Busy in here. You’ll be exhausted by Thursday.
      Not bad. I’ve had worse. I’ve also had better, but he’s dead.
      Don’t mind me. I’m only sat here waiting for it to go wrong.
      Henrik says honey never spoils. Neither do I, and nobody puts me in a jar.
      [season:2] Good harvest. Means a bad one’s due.
      [season:3] Cold enough to freeze the millpond. Went out to look. Slid. Told no one. Told you, now.
      [weather:sunny] Too bright. You can see all the dust.
      [weather:storm] Told you.
      [project:windmill] Listen to that. Every turn, forty pound of flour. And a squeak. I’m keeping the squeak.
      [festival:harvestHome] They’ve asked me to cut the first loaf. My hands are shaking. It’s the cold. Shut up.
      [hearts:7] If this place closes I’d have to eat at home. So don’t. That’s all I’ll say.`),
  },

  pip: {
    id: 'pip', name: 'Pip Oakhollow', role: 'Private detective (aged nine)', pronouns: 'she/her', age: 9, home: 'Oakhollow Yard, the watchtower',
    look: { body: 'child', skin: '#e6a97c', hair: { style: 'pigtails', color: '#94552e' }, outfit: { style: 'longcoat', colors: ['#c9b08a', '#fbf1dc', '#c9503f'] }, accessories: ['beret', 'satchel'], face: face('wide', '#3f7a5a', 'arched', 'button', 'cat', { blush: 'freckles' }), seed: 105 },
    personality: 'Solves crimes that have not been committed yet. Works for biscuits.',
    bio: 'Founder, director and sole employee of the Oakhollow Detective Agency. Her deputy is a rabbit. Her fees are reasonable if you have cake.',
    loves: ['sweet', 'chocolate', 'fruity'], favorite: 'properCocoa', dislikes: ['bitter', 'herbal'], gifts: ['strawberry', 'cocoa', 'carrot'],
    schedule: { hours: [14, 17] }, unlock: { type: 'level', level: 2 },
    ties: { bram: 'Her dad. Cleared of all charges.', noor: 'Informant. Owns the encyclopedias.', sunniva: 'Subject of an ongoing and very hopeful investigation.' },
    chapters: [
      ch(1, 'The Case of the Open Door', `
        pip neutral | Nobody move. This door was shut for six months, and now it’s open. Explain.
        hero happy | I opened it. I live here now.
        pip smug | A likely story. I’ll be writing that down. How do you spell "likely"?
        pip neutral | I’m Pip Oakhollow, of the Oakhollow Detective Agency. This is my notebook. This is my magnifying glass. The glass fell out, but it still works if you squint.`,
        [['I’ll tell you everything I know, detective.', 'They always say that. Then they give me a cookie. That’s a hint.', 6], ['Do you need an assistant?', 'I’ve got one. He’s a rabbit. But you can be a Person of Interest, that’s nearly the same.', 5]], { money: 30, gems: 1 }),
      ch(2, 'The Case of the Missing Crumbs', `
        pip neutral | Fact one. The sign says Thistle and Crumb. Fact two. Thistle was your auntie. Fact three. Who is Crumb?
        hero surprised | I thought it was just... crumbs. Because of the cake.
        pip smug | That’s what they want you to think. It’s got a capital letter! I asked Maud, and she dropped a spoon. Maud never drops things. She’s got a grip like a badger.
        pip happy | I’m opening a file. It’s a big one. I’ve used my good crayon.`,
        [['Keep me informed.', 'I’ll slide reports under the door. If it’s cold I might come in, too.', 6], ['Maybe leave Maud be for a while.', 'All right. A detective’s got to have manners, or nobody confesses.', 6]], { money: 70, items: { news_rack: 1 } }),
      ch(4, 'Sealed with Jam', `
        pip neutral | Is anyone listening?
        hero neutral | There’s only the cat.
        pip neutral | The cat’s fine. The cat’s on retainer. I’m going to give you a secret recipe. My mum made it up. It’s for pancakes, and it’s got honey in the batter, not just on top.
        pip sad | Dad can’t make them. He tries, but he goes all quiet and they burn. So I thought, if you made them, I could bring him here, and it’d just be... breakfast.
        pip happy | You have to swear. On the notebook. Put your hand on the jammy bit.`, null, { recipe: 'secretPancakes', points: { bram: 20 } }),
      ch(5, 'The Case of the Red Ears', `
        pip smug | Exhibit A. When the bridge lady comes in, Dad’s ears go red. Exhibit B. He combed his beard. Exhibit C. He built her a STOOL.
        hero smug | And your conclusion?
        pip sad | He likes her. And I’ve looked for the bad bit, because that’s the job. I looked really hard.
        pip neutral | She answered all nineteen of my questions about cranes. She didn’t do the voice. The one grown-ups do. So there isn’t a bad bit. I just keep thinking there should be one.`,
        [['Your mum’s place isn’t a chair somebody can take.', '... It’s more like the whole tower. Yeah. Okay. Can I have a napkin? For evidence. There’s evidence in my eye.', 10], ['Do you want to talk to your dad about it?', 'I left the file open on his workbench. He wrote on it. "Your mum’d want us to have a third seat." So. That’s that one closed.', 9]], { gems: 2, points: { bram: 10, sunniva: 15 } }),
      ch(7, 'A Deputy Requires a Desk', `
        pip neutral | Inspector Button’s retiring from field work. It’s his back legs. He needs an office job.
        hero surprised | The rabbit.
        pip neutral | He’s very discreet. He’s only bitten one witness. He could work out of here. Under tables, mostly. That’s where people drop things.
        pip shy | He gets lonely when I’m at school. You’re good at that. Lonely things.`, null, { pet: 'inspectorButton', items: { cat_bed: 1 } }),
      ch(10, 'Case Closed', `
        pip joy | I did it! I did it, I did it! Crumb is a PERSON. He’s a clockmaker, he had a yellow waistcoat, and he and your auntie had tea at ten past four every day for twenty-six years, and the clock stopped at ten past four, and that’s not a coincidence, that’s a CLUE.
        pip smug | And I got there from EVIDENCE. So it counts, even if somebody told you first.
        hero love | You worked it all out.
        pip neutral | It’s a sad one, though. I thought solving it would make it not sad.
        pip happy | Dad says some cases you don’t close, you just keep them somewhere nice. So I’m giving you the file. It’s got a ribbon. It’s got jam on, too. Sorry. That’s the agency.`, null, { money: 800, gems: 6, title: 'Person of Interest' }),
    ],
    chatter: chatter(`
      I’m undercover. Act normal. More normal than that.
      One cocoa. Put it on the agency’s account. The agency has four buttons and a conker.
      That lady’s had two cakes. I’m not judging. I’m just recording it.
      Do you know anything about a missing goose? You blinked.
      When I grow up I’m going to be a detective, but taller.
      Inspector Button says hello. He says it by thumping.
      I counted the floorboards. There’s one more than yesterday.
      [season:3] Footprints! The whole town’s covered in clues! This is the best day of my life!
      [season:2] Conkers. That’s currency, that is.
      [weather:rain] Perfect weather for a stake-out. Can I stake out under your counter?
      [weather:fog] The culprit could be ANYWHERE. Or nowhere. Or that’s a lamp-post.
      [festival:muddyBoots] I am the reigning champion of mud. Dad’s so proud he had to sit down.
      [festival:whiskerDay] I’ve interviewed fourteen cats. None of them will talk.
      [festival:frostFair] I’ve been on the ice slide nine times and I’m investigating a tenth.
      [hearts:7] You’ve been moved from Person of Interest to Known Associate. It’s a promotion.`),
  },

  lenka: {
    id: 'lenka', name: 'Lenka Varrow', role: 'Grocer and market trader', pronouns: 'she/her', age: 41, home: 'Varrow’s, on the square',
    look: { body: 'stout', skin: '#f4c19a', hair: { style: 'braids', color: '#c9472f' }, outfit: { style: 'pinafore', colors: ['#c9503f', '#f7e6c4', '#3b4a66'] }, accessories: ['headscarf', 'earrings'], face: face('almond', '#3f7a5a', 'thick', 'small', 'wide', { blush: 'freckles' }), seed: 106 },
    personality: 'Haggles for sport. Loud, generous, allergic to being thanked.',
    bio: 'Learned to bake at Odalys’s elbow, left at twenty-five with a slammed door, and opened a grocer’s thirty paces away. Close enough to keep an eye on things.',
    loves: ['savory', 'fresh', 'hearty'], favorite: 'potatoSkillet', dislikes: ['bitter'], gifts: ['tomato', 'leek', 'cardamom'],
    schedule: { hours: [11, 15] }, unlock: { type: 'level', level: 2 },
    ties: { odalys: 'Her apprentice for eight years. The door in question still has the mark.', henrik: 'Buys all his honey at a price they both call robbery.', marisol: 'Professional rival, personal favourite.' },
    chapters: [
      ch(1, 'Best Price', `
        lenka happy | New face, new till, same terrible floor! Varrow’s. Across the square. Anything you can chop, boil or regret, I sell it.
        lenka smug | I’ll do you the neighbour price. It’s the same as the ordinary price, but I smile.
        hero happy | I’ll take a dozen eggs, then.
        lenka joy | Look at you, not even haggling! Oh, I’m going to have to teach you everything. Say, "That’s robbery."`,
        [['That’s robbery!', 'Louder! Clutch something! There you go, two coppers off and an extra egg.', 7], ['It seems like a fair price, honestly.', 'Oh, sweetheart. Sit down. Who hurt you, that you’d pay full for eggs?', 4]], { ingredients: { egg: 8, apple: 6 }, money: 40 }),
      ch(2, 'Thirty Paces', `
        lenka neutral | She moved the flour bin. It was always there, by the window. When did she move the flour bin?
        hero surprised | You knew this kitchen?
        lenka neutral | Eight years I worked it. Up at four. She’d hum and I’d burn things. Then I said, let’s get a proper sign, a price list, sell in jars. She said, "Bread is not a jar, Lenka." I said a few things. She said nothing. That was worse.
        lenka sad | So I slammed that door there and opened up thirty paces off. I measured it. I wanted her to have to look at my awning.`,
        [['Did you two ever make up?', 'She came in every Saturday and bought one onion. Nine hundred onions, near enough. I never said a thing about it. Neither did she. ... She didn’t even like onions.', 8], ['For what it’s worth, jars are a good idea.', 'THANK you! Sixteen years I’ve waited to hear somebody say that in this room.', 6]], { items: { hutch_jars: 1 }, money: 90 }),
      ch(4, 'Three O’Clock', `
        lenka happy | Quarter to three, market day. Watch. See the tomatoes nobody’s picked? The bendy leek? By tomorrow that’s pig food. By four o’clock, though, it’s a tart.
        lenka neutral | That was hers, that notion. "Nothing’s left over, Lenka. It’s only waiting." I’ve been saying it to customers for years like I thought of it.
        lenka happy | Here. The way I do it, not the way she did. More pepper. Tell people it’s Varrow’s tart. Tell them at the top of your voice.`, null, { recipe: 'marketTart', ingredients: { tomato: 6, leek: 6 } }),
      ch(6, 'The Tin', `
        lenka neutral | I’ve got something of yours. I’ve had it since the funeral. I took it off the shelf while everybody was at the sandwiches.
        hero surprised | A tin of... pink sugar?
        lenka sad | Thistle sugar. Never wrote it down for anybody. She used to let me lick the spoon, and she’d say, "Guess." Eight years of guessing. I never got it.
        lenka sad | I took it so I’d have a bit more time to guess. That’s stealing from the dead, isn’t it? I’ve been giving you good onions ever since.`,
        [['Keep half. We’ll guess together.', 'You great soft... right. Right! Tuesday nights. Bring a spoon and your thickest skin.', 10], ['I think she’d call it borrowing.', 'She’d call it "Lenka, honestly." I’d give the shop to hear it.', 8]], { gems: 3, money: 500, ingredients: { thistleSugar: 2 } }),
      ch(9, 'Guess', `
        lenka joy | Dew! It’s DEW! You pick the thistles with the dew still on, and dry them on the tin roof of the coal shed. The coal shed! That’s why she was always up there in her nightgown!
        hero joy | You got it!
        lenka love | Eight years and then sixteen. I ran all the way over here to tell her. I got to the door. I had my hand on it.
        lenka sad | So I’m telling you.
        lenka happy | I’m putting it in jars. With her name on. Big letters. And you’ll get neighbour price, which is the ordinary price. But I’ll mean the smile.`, null, { money: 2200, gems: 4, ingredients: { thistleSugar: 6 }, items: { spice_drawers: 1 } }),
    ],
    chatter: chatter(`
      What d’you call that? A portion? In my day that was a rumour.
      I’ll swap you two leeks for whatever smells like that.
      Henrik’s put honey up a copper. A COPPER. I respect it.
      Don’t thank me. I come out in hives.
      I could sell this. I could sell this to a man already carrying one.
      Who does your sign? Never mind, I know a fellow. I know every fellow.
      You’ve got flour on your nose. It’s good for business. Leave it.
      [season:0] First radishes! I nearly cried. I DID cry. Onions, I said.
      [season:3] Turnips. Turnips and optimism, that’s what I’ve got in.
      [weather:rain] Rain on the awning. Best sound there is, if you’ve taken the lettuces in. I HAVEN’T TAKEN THE LETTUCES IN.
      [project:market] Eleven stalls! Eleven! I’ve got somebody to undercut again!
      [festival:harvestHome] I’ve given away more today than I sold all month. Tell anybody and I’ll deny it.
      [festival:blossomWake] Petals in the plums. I’m charging extra for it.
      [hearts:7] I had a slammed door in me for sixteen years. You’d be amazed the draught that lets in.`),
  },

  tobias: {
    id: 'tobias', name: 'Tobias Fenn', role: 'Lamplighter', pronouns: 'he/him', age: 34, home: 'Attic above the chandler’s',
    look: { body: 'adult', skin: '#8f5638', hair: { style: 'locs', color: '#2c2430' }, outfit: { style: 'longcoat', colors: ['#394a5e', '#d9e4e4', '#d98a3a'] }, accessories: ['scarf'], face: face('calm', '#b8782c', 'soft', 'round', 'small', { beard: 'short', blush: 'none' }), seed: 107 },
    personality: 'Gentle, nocturnal, trails off when it matters...',
    bio: 'Third-generation lamplighter in a town with no working lamps. Still walks the round every evening, touching each post as he passes, so they do not feel forgotten.',
    loves: ['chocolate', 'comforting', 'warm'], favorite: 'properCocoa', dislikes: ['sour'], gifts: ['cocoa', 'orange', 'vanilla'],
    schedule: { hours: [15, 19] }, unlock: { type: 'level', level: 3 },
    ties: { wren: 'He leaves a light on for her. She thinks it is the moon.', cosmo: 'Night-time company. They argue about stars.', rook: 'Lets them walk the round when they cannot sleep.' },
    chapters: [
      ch(1, 'Good Evening', `
        tobias shy | Oh. You’re still... I saw the window. It’s been dark a while, this one.
        hero happy | Come in, it’s warm.
        tobias shy | I’m the lamplighter. Tobias. I know. There aren’t any... I just do the walk.
        tobias neutral | Thirty-one posts. The gas main cracked in the flood. But if you stop walking a round, you forget the way of it, and then it really is...
        tobias happy | Anyway. Now there’s one lit. Thirty-one, and yours.`,
        [['I’ll leave it on for you every evening.', '... That’s. Thank you. You don’t know how. Thank you.', 8], ['What’s your favourite lamp?', 'Number nineteen. It leans. As if it’s listening.', 6]], { items: { sconce: 1 }, money: 40 }),
      ch(2, 'Number Nineteen', `
        tobias neutral | My grandmother lit them. Then Dad. He used to say you’re not lighting the lamp. You’re lighting the bit of road between it and the next one.
        tobias sad | I had the job four months before the flood. Four months. I’d only just stopped getting the matches wrong.
        hero sad | That’s hardly fair.
        tobias neutral | I still know them all. Seven sticks. Twelve had a wren’s nest in it. A bird, I mean. Not...
        tobias shy | Never mind.`,
        [['Not... Wren the painter?', 'Is it hot in here? It’s the cocoa. It must be the cocoa.', 7], ['We’ll get them lit again.', 'You say that as if it’s an ordinary sentence.', 7]], { money: 110, items: { lamp_paper: 1 } }),
      ch(4, 'A Whole Street’s Worth', `
        tobias happy | I worked something out. If you put orange in cocoa, it stays hot longer. That might not be true. But it feels...
        hero happy | Like it does?
        tobias happy | Yes. Dad made it in a can with a lid, and I’d carry it inside my coat. One end of Chandler Street to the other. It was my first job, really. Carrying the warm bit.
        tobias shy | I wrote it down. The spelling’s... it was dark. I write everything in the dark.`, null, { recipe: 'lamplighterCocoa', gems: 1 }),
      ch(6, 'The Moon, Apparently', `
        tobias shy | She works at night. Wren. On the wall. I hold a lantern round the corner so there’s enough to see by. She said to me, "Isn’t the moon kind this week?"
        hero surprised | Tobias. You didn’t tell her?
        tobias sad | It was cloudy, too. All week.
        tobias shy | I just thought if she knew, she’d have to be grateful. And then I’d never know if she was... or if it was only grateful.`,
        [['Tell her. Before she thanks the moon in person.', 'Cosmo says it’s new moon on Thursday. No moon at all. I suppose that’s a sort of deadline.', 9], ['Let the light speak for you, then.', 'It’s all I’ve ever really... yes. Yes, all right.', 6]], { money: 450, points: { wren: 20 }, items: { lantern_post: 1 } }),
      ch(9, 'All of Them', `
        tobias joy | Thirty-one. I did all thirty-one. My hands were shaking so much I did number seven twice.
        tobias happy | And there was someone at the far end of Chandler Street, by nineteen, covered in blue paint, and she said, "There’s no moon tonight, Tobias."
        hero love | And what did you say?
        tobias shy | I said... well, I didn’t trail off. For once. I got the whole way to the end of the sentence.
        tobias love | You light one window. That’s all you did, that first night. I don’t think you know how far down the road it went.`, null, { money: 2000, gems: 4, items: { lantern_cluster: 1 }, points: { wren: 20 } }),
    ],
    chatter: chatter(`
      Evening. Is it all right if I just sit where it’s...
      I touched the post outside your door. For luck. Its, not mine.
      Cocoa, please. As dark as it gets before it’s sad.
      You can tell the hour by which windows go out. The doctor’s never does.
      I had a thought about that. It’s gone. It was a nice one.
      Moths are only lamplighters who’ve taken it too far.
      Is she... is anyone sitting there? No. No reason.
      [season:3] Longest nights of the year. This is my busy season. Would be. Is.
      [season:1] Midsummer. I get forty minutes of dark, and I’m always in a rush.
      [weather:fog] Fog’s best. The light goes solid. You could lean on it.
      [festival:lanternNight] Everybody does my job tonight. I walk about and... it’s the only time I cry at work.
      [project:lamps] You can see the whole street. End to end. Look. Look at it.
      [project:clocktower] The clock face lights up now. I’m calling it number thirty-two.
      [hearts:7] I used to walk home fast. I’ve started going slow.`),
  },

  hazel: {
    id: 'hazel', name: 'Hazel Dunmore', role: 'Knitter, formerly of Dunmore Farm', pronouns: 'she/her', age: 82, home: 'Rose Cottage',
    look: { body: 'elder', skin: '#ffe3cf', hair: { style: 'curly', color: '#f4f0ea' }, outfit: { style: 'cardigan', colors: ['#d9829a', '#fff3ea', '#6b8f7a'] }, accessories: ['basket', 'necklace'], face: face('calm', '#3a7aa6', 'soft', 'button', 'smile', { glasses: 'round', blush: 'rosy' }), seed: 108 },
    personality: 'Sweet, sly, drifting. Sometimes it is today and sometimes it is forty years ago, and she is good company in both.',
    bio: 'Odalys’s oldest friend. Knits something for everyone in town, and every piece has exactly one dropped stitch, on purpose. Some days she loses the thread of other things.',
    loves: ['creamy', 'comforting', 'sweet'], favorite: 'porchOats', dislikes: ['spicy', 'bitter'], gifts: ['milk', 'rose', 'chamomile'],
    schedule: { hours: [13, 17] }, unlock: { type: 'level', level: 3 },
    ties: { odalys: 'Sixty years of afternoons.', ines: 'Calls her "that nice student".', maud: 'Comes to read to her. They do the voices.' },
    chapters: [
      ch(1, 'There You Are', `
        hazel joy | Odalys! There you are. I was starting to think you’d gone and died.
        narrator neutral | Her hands are very warm. She looks at you for a while, and something in her face quietly rearranges itself.
        hazel shy | No. No, you’re not her, are you? You’ve got her way of standing. Like you’re about to be asked for something.
        hazel happy | I’m Hazel. I do beg your pardon. It comes and goes, you see. Rather like the hot water.`,
        [['I don’t mind at all. Tell me about her.', 'Oh, she was dreadful. She cheated at cards. Sit down, sit down, I’ll tell you all of it.', 8], ['I’m happy to be mistaken for her.', 'What a lovely thing to say. You’re a much better liar than she was.', 7]], { money: 40, items: { rug_braid: 1 } }),
      ch(3, 'Dropped Stitch', `
        hazel happy | Look close. Third row from the cuff. See the little gap? One in every piece. My gran said it’s so the soul can get out if it wants to. I just think it’s friendlier.
        hazel happy | It’s the same with a custard, dear. If it’s perfectly smooth it’s been made by somebody who’s frightened. Leave a wobble.
        hero happy | Will you teach me?
        hazel happy | I’ve just told you. That’s the whole of it. Eggs, milk, cream, sugar, and don’t be frightened. I wrote it on this knitting pattern. Mind you don’t cast it on.`, null, { recipe: 'stitchCustard', gems: 1 }),
      ch(5, 'Four O’Clock', `
        hazel neutral | Is it four? She comes at four. I’ve put the good cups out.
        hero sad | It’s nearly four, Hazel.
        hazel neutral | She goes home first to have tea with him, at ten past, and then she comes to me at half past and tells me what he said. No. That’s not right. That’s the wrong way round, or it’s the wrong year.
        hazel sad | Such a silly quarrel. He said "come with me". She said "stay". And they both thought the other one hadn’t meant it.`,
        [['Who was he, Hazel?', 'Why, Cornelius, dear. Whose name do you think that is on your door?', 9], ['I can stay until half past.', 'Can you? Oh, good. You be her, and I’ll be me, and we’ll have the coffee one with the cream.', 10]], { money: 350, points: { ines: 10 } }),
      ch(6, 'The Bobbin Thief', `
        hazel happy | This one’s been unpicking my wool every night for a month. I thought I was forgetting where I’d got to! Can you imagine the relief? Not my mind at all. Just a criminal.
        narrator neutral | From the bottom of the basket, a pair of round golden eyes regards you without a trace of remorse.
        hazel shy | He’s rather a lot for me, on the stairs. But I’d see him, wouldn’t I, if he lived with you? I’d come in and there he’d be. It’s good to have something in a place that’s sure to know you.`, null, { pet: 'bobbin', items: { cat_tree: 1 } }),
      ch(8, 'A Good Day', `
        hazel happy | I’m having a good day. I want to use it. Get a pencil.
        hazel neutral | She tore the last page in half. The cake, the one for him. She gave me the bottom half, because she said I’d forget I had it, and that was the safest place in the world. Cheeky madam.
        hazel happy | It’s in the lining of the blue tea cosy. I’ve remembered it every day for a year. I just couldn’t always find someone to tell.
        hazel sad | He’s got the top half, if he kept it. He’ll have kept it. He keeps everything, that man. It’s a wonder his pockets don’t strike the hour.`,
        [['Thank you for holding on to it.', 'Well. It turns out I was quite a good hiding place, on the whole.', 9], ['Do you want to see him again?', 'I’d like to tell him she waited. I’d like one of us to say it to him while we’ve still got all the words.', 10]], { gems: 4, money: 600 }),
      ch(10, 'Cast Off', `
        hazel happy | I’ve finished it. Your cardigan. It’s got your aunt’s elbows.
        hero love | Hazel, it’s beautiful. Where’s the dropped stitch?
        hazel smug | You look for it. That’ll keep you busy, some winter.
        hazel neutral | There’ll be days I come in and I don’t know you, dear. I want you to know I’ve thought about that. I’ve decided it’s quite nice, really.
        hazel love | I’ll get to meet you again. You were lovely to meet.`, null, { gems: 6, items: { rocking_chair: 1, rug_floral: 1 }, title: 'Odalys’s Elbows' }),
    ],
    chatter: chatter(`
      Is that new, dear? The ceiling?
      I knitted that. I think. It’s got my mistakes in it.
      You must eat. Have I told you? You must eat.
      I had a dance with a baker once, in this very room. He trod on both my feet and I married him.
      Shh. I’m counting. ... No. It’s gone. Never mind, we’ll have a long sleeve.
      What a lot of young people! Are they yours?
      The cat’s sitting on forty years of experience.
      [season:0] The lambs’ll be out at Dunmore. I can’t hear them from here. I listen anyway.
      [season:3] Everyone’s scarves! I’m walking about in my own handwriting.
      [weather:snow] Oh, look. Somebody’s cast on.
      [weather:rain] She always said rain was only the sky stopping for a cup of tea.
      [festival:mittenSwap] I made forty-one odd mittens. It’s how you get people to talk to each other.
      [festival:lanternNight] There’s hers. The green one. No, dear, you wouldn’t see it. But there it goes.
      [project:clocktower] Ten past four! Did you hear? Somebody ought to put the kettle on.
      [hearts:7] I didn’t remember your name on the way here, but my feet knew where they were going.`),
  },

  henrik: {
    id: 'henrik', name: 'Henrik Solberry', role: 'Beekeeper', pronouns: 'he/him', age: 60, home: 'The Hives, Lavender Slope',
    look: { body: 'adult', skin: '#fbd3b4', hair: { style: 'swept', color: '#f3deb0' }, outfit: { style: 'gardener', colors: ['#e2b863', '#fdf5e2', '#4f7a5a'] }, accessories: ['strawHat'], face: face('narrow', '#3a7aa6', 'bushy', 'long', 'smile', { beard: 'long', blush: 'rosy' }), seed: 109 },
    personality: 'Speaks slowly, on behalf of forty thousand colleagues. Refers all decisions to the bees.',
    bio: 'Keeps nineteen hives and minutes of their meetings. Moved to the Hollow for a quiet life, and has reported some success, apart from the humming.',
    loves: ['floral', 'sweet', 'nutty'], favorite: 'honeyToast', dislikes: ['smoky', 'spicy'], gifts: ['lavender', 'honeyflower', 'almond'],
    schedule: { hours: [9, 13] }, unlock: { type: 'level', level: 4 },
    ties: { linus: 'Trades honey for trout on Thursdays. Neither of them needs that much honey or trout.', gus: 'Old sparring partner.', lenka: 'Buys his honey. Says rude things about it. Buys more.' },
    chapters: [
      ch(1, 'We Have Considered It', `
        henrik neutral | Good morning. We have been discussing you.
        hero surprised | We?
        henrik neutral | The bees and I. A scout came by on Monday. She reported a window box, some toast, and a person singing off key. It was put to the hive.
        henrik happy | You are approved. There were two abstentions. I am Henrik. I only do the talking.`,
        [['Please thank the hive for me.', 'I shall read it into the minutes. They will be insufferable.', 7], ['I don’t sing off key.', 'Forty thousand witnesses, my friend. But sing on. Drones like it.', 5]], { ingredients: { honey: 10 }, money: 40 }),
      ch(2, 'Telling the Bees', `
        henrik neutral | There is a custom. When someone dies, you must go and tell the bees. Knock on the hive, say the name. If you do not, they will leave.
        henrik sad | I told them about Odalys on a grey morning. They stopped. All nineteen hives. I have never heard such a quiet thing.
        henrik neutral | Then one hummed, then the rest. I think they were passing it along.
        henrik neutral | I should like you to come and be introduced. It is only right. They’ve had the one half of the news.`,
        [['I’d be honoured. What do I say?', 'Your name, and that you’re staying. Only say it if it is true. They check.', 9], ['Will they sting?', 'Only if you lie, or wear black. Or a certain kind of hat.', 5]], { items: { plant_lavender: 2 }, money: 110 }),
      ch(4, 'Six Sides', `
        henrik happy | I have a cake. It has been before the committee.
        hero happy | The committee.
        henrik neutral | Draft one was round. This was felt to be naive. Draft two had only one spoon of honey, and I was followed home.
        henrik happy | Three spoons, almonds, six sides. No corner left out. It is the only shape where everyone gets a neighbour. Here. It is all written in the minutes, page forty.`, null, { recipe: 'hiveCake', gems: 1 }),
      ch(6, 'Thursdays', `
        henrik neutral | A question. Suppose a person has traded honey for trout every Thursday for eleven years.
        hero neutral | Suppose.
        henrik shy | And suppose this person does not care for trout.
        hero surprised | Henrik! What have you been doing with them all?
        henrik shy | There is a very happy heron on Lavender Slope.
        henrik sad | He rows an hour to bring it. He stands at the gate and tells me about the river. If I say I don’t like fish, then what is there to stand at the gate for?`,
        [['I think he’d still come.', 'You think so? I will raise it with the bees. ... They are already humming. I believe I have been talked about.', 9], ['Does Linus even like honey?', '... I have never seen him eat it. Not once. Eleven years. Oh. OH.', 11]], { points: { linus: 25 }, money: 450 }),
      ch(9, 'Any Other Business', `
        henrik happy | He has forty-one jars of honey under his boat. Forty-one! He does not even take it in tea.
        hero joy | You two are ridiculous.
        henrik joy | This has been minuted. We now meet on Thursdays, Sundays, and the days next to those. We have soup. I bring nothing. He brings nothing. It is wonderful.
        henrik neutral | The hives have grown too. There are twenty, now. They split in spring, when the house is so full of good things there is no room to be worried in. I think it is so with people.
        henrik love | We knocked, the bees and I, and told your aunt. Someone ought to tell her when it is good news.`, null, { money: 2100, gems: 4, items: { beehive: 2 }, ingredients: { honeyflower: 3 } }),
    ],
    chatter: chatter(`
      The bees send their regards, and a small complaint about the geraniums.
      One must never hurry honey. Or a beekeeper.
      There is a bee on your shoulder. Do not worry. She is only on her break.
      I asked the hive about the weather. They said, "Which bit of it?"
      Your toast today: carried unanimously.
      Gus says flour matters more than honey. I said, ask a bear.
      If you hear me talking to myself, it is a conference call.
      [season:0] They are up! First flight. Two of them went the wrong way. There is always two.
      [season:3] They sleep in a ball, and take turns being on the outside. I think about that a good deal.
      [weather:rain] The bees are at home today, playing cards. I assume.
      [weather:sunny] A perfect flying day. I am practically unemployed.
      [festival:blossomWake] The whole town smells like the inside of a hive. They are beside themselves.
      [project:bandstand] Aurelio hums a middle C now. The bees are very critical of it.
      [hearts:7] In the minutes, you are no longer "the new one". You are "ours".`),
  },

  ottoline: {
    id: 'ottoline', name: 'Ottoline Vane', role: 'Mayor', pronouns: 'she/her', age: 70, home: 'Vane House',
    look: { body: 'elder', skin: '#6f4029', hair: { style: 'topKnot', color: '#d9d4d6' }, outfit: { style: 'robe', colors: ['#8a5a86', '#f4dfd2', '#e2b04c'] }, accessories: ['necklace', 'earrings'], face: face('sharp', '#5a3a28', 'arched', 'long', 'small', { glasses: 'none', blush: 'none' }), seed: 110 },
    personality: 'Upright, precise, addresses everyone as though there were a motion on the table. Terrified of being found out as sentimental.',
    bio: 'Has chaired the Fennimore Hollow council for thirty years, twenty of them unopposed and nine of them alone. Every closed door in the square has her signature on it.',
    loves: ['fancy', 'light', 'sour'], favorite: 'butterCroissant', dislikes: ['hearty', 'smoky'], gifts: ['lemon', 'greenTea', 'rose'],
    schedule: { hours: [10, 12] }, unlock: { type: 'level', level: 4 },
    ties: { maud: 'They have not spoken since the post office closed. They sit so as to be able to see each other not speaking.', aurelio: 'Was engaged to him for eleven days, once. It was a very loud eleven days.', cosmo: 'Ignored his advice for years, then took it, once.' },
    chapters: [
      ch(1, 'Item One', `
        ottoline neutral | Item one. You are operating a café. Item two. You have not submitted Form Nine.
        hero shy | I didn’t know there was a Form Nine.
        ottoline neutral | There was not. I wrote it last night. I have been mayor for thirty years, and nobody has opened anything in nine of them. I had rather lost the habit of the paperwork.
        ottoline neutral | Ottoline Vane. I should tell you plainly that this building is held against the town’s debt. If it does not show itself viable by Frost Fair, I am obliged to sell it. I take no pleasure in it. I take a croissant, if you have one.`,
        [['You’ll have your viability. And your croissant.', 'Confidence. How refreshing. It will be weighed.', 6], ['My aunt loved this place.', 'I am aware of what your aunt loved. ... Good morning.', 4]], { money: 60, gems: 1 }),
      ch(2, 'Minutes', `
        narrator neutral | The mayor has sat down in the one chair that faces the window table, where Maud is reading a newspaper with tremendous force.
        ottoline neutral | I observe that the postmistress takes her tea without sugar now.
        hero neutral | You could ask her about it.
        ottoline neutral | The postmistress and I communicate through the proper channels.
        hero neutral | What are the proper channels?
        ottoline sad | There used to be a post office.`,
        [['I could pass on a message.', 'You may tell her... no. You may tell her nothing. But thank you for the use of the channel.', 6], ['What happened between you?', 'I balanced a column of figures. It came out even. It has never once felt it.', 7]], { money: 130, items: { painting_pears: 1 } }),
      ch(4, 'Off the Record', `
        ottoline neutral | I bake. That is not for the minutes.
        hero surprised | You bake?
        ottoline neutral | Every Sunday, at midnight, with the shutters closed. A drizzle cake. A mayor cannot be seen in an apron; people start asking for things.
        ottoline shy | I take it out to the back step, eat one slice, and put out the rest for the foxes. I have the best-fed foxes in three valleys.
        ottoline neutral | It occurs to me that you serve cake to people. Two lemons. Glaze while hot. If anybody asks, it came from an anonymous source of unimpeachable character.`, null, { recipe: 'councilDrizzle', gems: 1 }),
      ch(6, 'The Tuesday', `
        ottoline sad | The night of the flood we had one vote. We could rebuild the bridge, or we could heat the houses. There was not enough for both. I voted for the houses.
        ottoline neutral | I would do it again. That is what nobody asks me. I would. But then the coach stopped. So the post went. So the market went. Each time, it was only one more signature, and each one was perfectly sensible.
        ottoline sad | I closed the town, you see. Very carefully. In excellent handwriting.`,
        [['You kept people warm.', 'I did. I did do that. ... You are the first person in nine years to put it on that side of the ledger.', 9], ['Then help me open it again.', 'I have been drafting Form Ten. It is an application to un-close things. I invented that one as well.', 10]], { money: 600, points: { maud: 15 } }),
      ch(8, 'Any Objections', `
        ottoline neutral | I brought the deed. The sale of these premises, dated for the Frost Fair. My signature is on it. It lacks only the date.
        narrator neutral | She lays it on the counter, squares its edges, and tears it across once. Then, after some thought, eleven more times.
        ottoline smug | Motion carried.
        ottoline shy | Pennywhistle wrote to me. One line. "It was the Tuesday I minded, Otty, not the post office." Nobody has called me Otty since I was sixty-one.
        ottoline love | Might I have the window table today? There will be two of us.`, null, { money: 1500, gems: 3, points: { maud: 25 } }),
      ch(10, 'Unopposed', `
        ottoline happy | I have announced that I shall not stand next year. There were gasps. Mr Finch’s went on for some time.
        hero surprised | You’re stepping down?
        ottoline smug | I am seventy. I have a friend, a fox who comes when called, and an apron with lemons on it that I intend to wear in public.
        ottoline neutral | Somebody asked who could possibly replace me. I said it hardly matters. The town has a table to sit at now. It can look after itself between meals.
        ottoline love | For the record, and do minute this: I was wrong about you. Wholly. It is the finest error of my career.`, null, { money: 2500, gems: 6, items: { chandelier: 1 }, title: 'Friend of the Council' }),
    ],
    chatter: chatter(`
      I shall have the croissant. Let the record show it was the larger one.
      There are nine chairs out of alignment. I say this with affection. With mounting affection.
      One does not "pop in". One attends.
      I have written to the county about the potholes. I have written to the potholes, too. It got the same result.
      Mr Finch bowed to me. In public. With his whole arm.
      I am not lingering. I am holding a one-person consultation.
      Do stop that child from interviewing the furniture.
      [season:0] The council grass needs cutting. I have, however, tabled it. There are daffodils.
      [season:3] Black ice by the town hall steps. I descended with dignity. Rapidly, but with dignity.
      [weather:sunny] Clement. I approve it.
      [festival:lanternNight] I am told I must "let go of something" into the sky. I have brought Form Nine.
      [festival:frostFair] I skated once. There is a painting. Nobody will ever find that painting.
      [project:market] One hundred and twelve permits. I stamped each one twice, for the pleasure of the noise.
      [hearts:7] The foxes say thank you for the pie. I mean that I say it. The foxes were rude about it.`),
  },

  jasper: {
    id: 'jasper', name: 'Jasper Quill', role: 'Novelist, allegedly', pronouns: 'he/him', age: 28, home: 'Damp room, excellent view',
    look: { body: 'adult', skin: '#ffe3cf', hair: { style: 'wavy', color: '#2c2430' }, outfit: { style: 'scholar', colors: ['#6a4a3c', '#ecd6aa', '#4f8a84'] }, accessories: ['scarf', 'pencil'], face: face('droopy', '#8a5a9a', 'arched', 'pointed', 'smirk', { beard: 'none', blush: 'none' }), seed: 111 },
    personality: 'Melodramatic, broke, sincere underneath. Has written the first sentence of his second novel two hundred and six times.',
    bio: 'His first book sold eleven copies, nine of them to his mother. One review called it "a door that opens onto another, smaller door". He can recite it.',
    loves: ['caffeinated', 'bitter', 'chocolate'], favorite: 'morningCloud', dislikes: ['herbal', 'hearty'], gifts: ['coffeeBeans', 'darkChocolate', 'fig'],
    schedule: { hours: [10, 18] }, unlock: { type: 'level', level: 5 },
    ties: { ambrose: 'Author of the review.', noor: 'Reads his drafts. Corrects his footnotes. Has hope.', aurelio: 'Mutual admiration for each other’s sighs.' },
    chapters: [
      ch(1, 'The First Sentence', `
        jasper sad | "The rain fell." No. "Rain fell." No. "It was the falling rain that..." Oh, what is the use? Coffee. The darkest you have. I wish to see my own despair in it.
        hero happy | One Morning Cloud, coming up.
        jasper surprised | That is a milky drink with a leaf drawn on it.
        jasper shy | ... It is a very nice leaf. Jasper Quill. You will not have heard of me. Nobody has. It is what I’m best known for.`,
        [['What’s the book about?', 'Rain, so far. I’ve got as far as rain.', 5], ['What if it didn’t start with rain?', 'Not start with... I need to sit down. I am sitting down. I need to sit further down.', 7]], { money: 50, items: { shelf_books: 1 } }),
      ch(2, 'A Smaller Door', `
        jasper neutral | "Mister Quill’s debut is a door that opens onto another, smaller door." The Upland Gazette. Page six. Signed, A.P.
        hero neutral | That’s a bit unkind.
        jasper sad | It’s a bit GOOD. That’s what kills me. It’s the best sentence in the entire affair, and I didn’t write it.
        jasper sad | I moved here because it was cheap and no one would ask how the second one was coming. Four hundred people in this town and every one of them has asked.`,
        [['How’s the second one coming?', 'You monster. ... Another coffee, please.', 5], ['Maybe write for the eleven who bought it.', 'Nine were Mother. That leaves two strangers. Two whole strangers. I’d never thought of them as people.', 8]], { money: 130, gems: 1 }),
      ch(4, 'It Was Just Getting', `
        jasper neutral | I had an idea in the bath and ran here. It’s not for the book. It’s for a cake.
        jasper happy | An éclair. Coffee cream. Chocolate all along the top, except that it stops. Two-thirds of the way. Right in the middle of a stroke. As if the baker had been called to the door.
        hero happy | Unfinished.
        jasper joy | People will want to know how it ends! They’ll have to bite it! It’s the only narrative device I’ve ever got to work!`, null, { recipe: 'unfinishedEclair', gems: 1 }),
      ch(6, 'Overheard', `
        jasper shy | May I confess something? I have stopped writing about rain. I’ve been writing about... this. The table by the window. The two old women who won’t look at each other. The man who walks the lamps.
        jasper sad | I didn’t ask any of them. It just came out. Ninety pages. It’s the first thing I’ve done that doesn’t sound as if it’s wearing its father’s coat.
        jasper neutral | I ought to burn it. Oughtn’t I? They’re real. They’re just over there.`,
        [['Read it to them first.', 'Aloud? To their FACES? That is the most frightening thing anyone has ever... Thursday. I’ll do it Thursday. Bring cake. Bring cocoa. Bring a doctor.', 10], ['Is it kind?', 'I think so. I tried to be. I found I wanted to be. That was new as well.', 8]], { money: 500, points: { maud: 10, tobias: 10 } }),
      ch(9, 'The End, and So Forth', `
        jasper joy | It’s finished. The last line is a door opening. A normal-sized door.
        hero joy | Jasper, that’s wonderful! Will the Gazette review it?
        jasper shy | He already has. He was sitting at table four in a false moustache. He’d read it by lunchtime, and then he took the moustache off and just... held the manuscript for a bit.
        jasper neutral | He said, "This one is a house." That’s all he said.
        jasper love | It’s dedicated to a café. I put your name in it. Page one, before the rain. There’s no rain. I took out all the rain.`, null, { money: 2000, gems: 5, items: { bookcase: 1, sofa_two: 1 }, points: { ambrose: 25 } }),
    ],
    chatter: chatter(`
      I have written four words. I’ve deleted five. I’m in debt.
      Don’t clear that cup. I’m using it as a metaphor.
      Do you ever feel like a comma?
      I’m not crying. It’s a stylistic choice.
      Noor says I use too many adjectives. I was devastated, crushed, bereft and aghast.
      Another one of these and I shall be able to see through time.
      Pip asked what I do all day. I said, "I look out of windows." She wrote it down as an alibi.
      [season:2] Autumn. At last, a season that’s making an effort.
      [season:1] It’s very hard to suffer in this heat. I’m managing.
      [weather:rain] No. I’m not writing about it. It’s only trying to get in the book.
      [weather:fog] How dare it. I had that image first.
      [festival:lanternNight] I wrote my worst chapter on a lantern and let it go. It got stuck on the bakery. Typical.
      [project:library] They have put me on a shelf. Under Q! Next to nobody! It’s heaven.
      [hearts:7] I read you a bit? It’s only a bit. It’s forty pages.`),
  },

  elowen: {
    id: 'elowen', name: 'Elowen Sprigg', role: 'Apprentice herbalist', pronouns: 'she/they', age: 19, home: 'The surgery’s back garden',
    look: { body: 'teen', skin: '#8f5638', hair: { style: 'doubleBuns', color: '#4a2f2a' }, outfit: { style: 'tunic', colors: ['#5d7f4a', '#f3e3bd', '#d9829a'] }, accessories: ['flowerCrown', 'basket'], face: face('sparkle', '#3f7a5a', 'soft', 'button', 'wide', { blush: 'freckles' }), seed: 112 },
    personality: 'Enthusiastic at a slight tangent. Introduces plants before introducing herself.',
    bio: 'Came to stay with her aunt Ines for a fortnight, four years ago. Has named every weed in the square and is on speaking terms with most.',
    loves: ['herbal', 'fresh', 'floral'], favorite: 'gardenMint', dislikes: ['smoky', 'chocolate'], gifts: ['chamomile', 'elderflower', 'moonpetal'],
    schedule: { hours: [9, 17] }, unlock: { type: 'level', level: 6 },
    ties: { ines: 'Aunt, employer, cautionary tale.', henrik: 'Consults his bees on pollination matters.', fitz: 'Childhood pen-friends. She grows it, he blows it up.' },
    chapters: [
      ch(1, 'Introductions', `
        elowen joy | Oh, you’ve got Gerald! No, wait. That’s a different fern. Hello, different fern!
        hero happy | And hello, you?
        elowen shy | Me! Yes. Elowen. Sprigg. I’m the herbalist, nearly. This is a sprig of mint. It’s called Terrence. It’s an unfortunate name for me to have round plants, Sprigg. Everybody makes the joke. The mint made it first.
        elowen neutral | Your garden’s asleep, by the way. Not dead. People mix them up. You just have to say good morning to it for a while.`,
        [['Good morning, garden.', 'See? The dandelion definitely heard you. That one’s terribly nosy.', 7], ['Would you show me how to wake it?', 'Yes! Yes yes yes. Bring gloves. No, don’t bring gloves. Bring biscuits.', 6]], { ingredients: { mint: 6 }, items: { plant_fern: 1 }, money: 50 }),
      ch(3, 'For Medicinal Purposes', `
        elowen neutral | Aunt Ines says I’m not to give out tonics until I’ve passed. But she never said drinks. I checked. I asked it in a very particular way.
        elowen happy | Mint, lemon, honey, and the fizzy spring. It wakes up the corners of you. I made a chart. This axis is "how alive", and this one is time, and that bit there is where I fell off the wall.
        hero happy | It’s delicious.
        elowen joy | It’s MEDICINAL. But yes!`, null, { recipe: 'greenhouseTonic', gems: 1 }),
      ch(5, 'Weeds', `
        elowen sad | They want me to pull up the square. All the green between the stones. The council says it’s untidy.
        elowen neutral | Self-heal, pineapple weed, chickweed. That one there is creeping thyme. Somebody planted that. Somebody knelt down, ages ago, and tucked it in between two cobbles so it’d smell nice when you walked over it.
        elowen sad | When everybody left, the weeds came and sat with the place. I don’t think you should throw out whoever stayed.`,
        [['Tell the mayor that. Exactly like that.', 'I’d cry. I’d cry on Form Nine. ... Actually, it might be good for Form Nine.', 9], ['We could label them. Make it a garden.', 'Little signs! Little slate signs! "Hello, I am a chickweed!" Oh, you’re brilliant, hold my basket.', 10]], { money: 350, points: { ottoline: 10 } }),
      ch(7, 'Croak', `
        elowen shy | So I was cleaning the pond at the surgery, and I made a friend, and Aunt Ines says it’s him or the dispensary.
        narrator neutral | A small green frog looks out of the watering can with the settled air of a landlord.
        elowen happy | His name’s Professor Plunk. He eats greenfly. He’s extremely good at listening, and he only does the noise in the evenings. And at dawn. And when it rains. And if you say the word "Thursday".`, null, { pet: 'professorPlunk', items: { stone_frog: 1 } }),
      ch(9, 'Nearly', `
        elowen neutral | I passed. It came in the post. Maud ran with it. RAN.
        hero joy | You did it! You’re not nearly any more!
        elowen shy | I know. It’s strange. I’ve been "nearly" for four years. It’s a comfy word. Nobody expects a nearly to know things.
        elowen sad | They offered me a post in the city. Big glasshouses. Heat that comes up through the floor. I said I’d think about it, and I went out to the square and lay down on the thyme.
        elowen love | And I thought about it. And I’m staying. Somebody knelt down here once and planted something so strangers would have a nice time walking. I’d like to be that, I think. When I grow up. Which is, apparently, Tuesday.`, null, { money: 1700, gems: 4, items: { plant_monstera: 2, trellis: 1 }, points: { ines: 25 } }),
    ],
    chatter: chatter(`
      Your windowsill plant says thank you. It’s being gruff about it.
      Do you know you can eat that? Not the table. The daisy.
      I’m not late. I was talking to a hedge.
      Terrence has had babies. Do you want forty Terrences?
      Aunt Ines slept five hours! I pressed the date in a book.
      Fitz says plants can’t hear. Fitz’s cactus died of loneliness.
      If you rub the leaf and sniff, it’s like shaking hands.
      [season:0] EVERYTHING’S UP. I’ve been saying hello since five o’clock. I’m hoarse.
      [season:2] The leaves aren’t dying. They’re just being let go of. It’s different.
      [season:3] Under all that snow, everybody’s just having a nap. I find that cosy, don’t you?
      [weather:rain] Listen to them all drinking!
      [weather:storm] I’ve brought eleven pots in off the wall. Can they sit with you? They won’t order anything.
      [festival:blossomWake] It’s basically a birthday party for every tree at once.
      [hearts:7] I named one after you. It’s a very good one. It’s a bit stubborn.`),
  },
};
