import { REGULARS } from './regulars.js';

const rows = (t) => t.trim().split('\n').map((s) => s.trim()).filter(Boolean);

// Anonymous customers. {recipe} {cafe} {hero} are filled in by the sim.
export const MOOD_LINES = {
  greet: rows(`
    Morning! Or is it? The clock says ten past four.
    Is it all right if I just sit? I’ll order. I’ll just sit first.
    I could smell this place from the bridge. Where the bridge was.
    Hello, hello. Don’t get up. Oh, you are up.
    My sister said to try the window seat. My sister is usually wrong.
    I’m not stopping long. I say that everywhere.
    Oh, it’s warm in here. Oh, that’s lovely.
    Do I seat myself, or does the cat do it?`),
  order: rows(`
    I’ll have the {recipe}, please. I’ve been thinking about it since Tuesday.
    One {recipe}. And don’t let me order a second. Unless I ask.
    Is the {recipe} as good as they say? Don’t tell me. Surprise me.
    The {recipe}. My hand’s already pointing at it.
    Could I be a person who has the {recipe}? I think I could.
    {recipe}, if there’s any left. If there isn’t, lie to me gently.
    I had a whole speech ready, but it comes down to {recipe}.
    The usual! ... I’ve never been here before. The {recipe}, then.`),
  orderVague: rows(`
    Something that tastes like a day off.
    What would you have, if you were me and had my morning?
    I want what she’s having. I want it to be her afternoon as well.
    Something with a bit of a hug in it.
    Whatever the fellow in the corner is smiling at.
    You choose. I’ve been choosing things since six.`),
  waiting: rows(`
    No rush. I’ve brought a book. I’ve brought two, in case the first is sad.
    I’m just listening to the kettle.
    Take your time. It’s the first time I’ve sat down since Sunday.
    I’m counting the jars. There are more than there were.
    Somebody carved a heart under this table. Good for them.
    I can smell it. That’s half the fun.`),
  impatient: rows(`
    I don’t want to make a fuss. I’m thinking about one, though.
    Has it perhaps gone out for a walk?
    I’ve read the menu again. I’ve started on the wallpaper.
    My stomach just said something I can’t repeat.
    I’ll give it one more minute. I’ve given it four of those.
    Did I say it aloud? I’m sure I said it aloud.`),
  angry: rows(`
    I have been here so long that I’ve become furniture.
    Right. I’m going to sigh now, and it’s going to be a big one.
    I’ve had shorter winters.
    My tea has had its own birthday.
    I’m not cross. I’m only saying it in this voice.
    If I’d planted it I’d have picked it by now.`),
  leaveAngry: rows(`
    I’ll come back when I’m less hungry. Or more patient.
    No, no. It’s fine. It’s a "door closing firmly" sort of fine.
    I’m going home to eat a raw carrot and think about this.
    Tell the cat I said goodbye. Only the cat.
    Another day, perhaps. A longer one.
    I gave it my whole lunch hour. I’d like it back.`),
  eating: rows(`
    Mm. Shh. Mm.
    Don’t talk to me, I’m in the middle of it.
    I’m making it last. I’m failing.
    There’s something in this. Is it nutmeg? Is it kindness?
    I’ve got it on my sleeve. I don’t care.
    Oh, the corner bit. The corner bit’s the best bit.`),
  delicious: rows(`
    Oh, that’s good. That’s very good. Who do I write to?
    I’d walk back up that hill for this.
    My mother made one like it. Hers was worse. Don’t tell her.
    Well, that’s my Tuesday sorted out.
    I shut my eyes for a second there. Did anyone see?
    That went down like good news.
    You’ve put something extra in it. No? Just you, then.`),
  perfect: rows(`
    I’ve got to sit here for a minute. Please don’t touch me.
    I’ve forgotten what I was worried about. I had a list.
    That was the best thing I’ve ever eaten, and I’ve been to a wedding.
    I’d like to be buried near this.
    Is it all right to cry at a {recipe}? Too late.
    There were bells. Were there bells?
    I want to go back to before I’d had it, so I can have it again.`),
  ok: rows(`
    Yes. That was food.
    Perfectly all right. I’ve no notes. I’ve no feelings, either.
    It did what it said it would.
    Fine! It’s fine. It’s warm.
    I’ve had better. I’ve had it from here, actually.
    Decent. I’ll say decent.`),
  bad: rows(`
    It’s very... brave.
    Is it meant to be this colour?
    I’ll just move it about the plate for a while.
    I think this one had a hard journey.
    My dog would like it. He eats boots.
    Something’s happened to this. Something sad.`),
  pay: rows(`
    That’s worth every button. Oh, you want coins.
    There you are. It ought to be more, but don’t tell the till.
    Keep the change. Buy the plant something.
    I’ve paid more for worse, and said thank you for it.
    Here. And that’s for the fellow doing the washing-up.`),
  tip: rows(`
    A bit extra. For the leaf on the foam.
    That’s for remembering my name. It’s the wrong name, but you were so pleased.
    Take it, take it, before I turn sensible.
    For the kettle fund.
    I found it in my other coat. It must be meant for you.`),
  goodbye: rows(`
    Same time tomorrow? I’ll say no, and then I’ll come.
    Right. Back out into it.
    Cheerio. Mind that door, it’s got moods.
    I feel about two inches taller.
    I’ll tell everybody. Actually, I won’t. I want a seat.
    Goodbye, chair. Goodbye, window.
    Lift, then push. No, the other way. There.`),
  full: rows(`
    Not a chair to be had! Good for you. Bad for me.
    I’ll come back. I’ll come back earlier, and with elbows.
    Is that man finished? He looks finished. He’s ordering again.
    I’d stand, but my knees took a vote.
    Full! In Fennimore Hollow! I’ve got to go and tell my mum.`),
  rain: rows(`
    Can I drip here? Is this a good place to drip?
    I’ve a puddle in each shoe, and they’re not speaking.
    Cosmo told me it’d be glorious.
    Rain on that roof’s better than a fiddle.
    I’m not in for the coffee. I’m in for the ceiling.`),
  hot: rows(`
    I’ve melted. Pour me into something.
    Have you anything cold? Have you a well?
    I walked here entirely in the shade of a cow.
    Even the bees have sat down.
    Could I put my face on that marble for a moment?`),
  cold: rows(`
    I can’t feel my nose. Is it still there? Is it nice?
    Something hot. I don’t need to drink it, only to hold it.
    My moustache has gone crunchy.
    I’ve got three pairs of socks on, and only two of them match.
    Is that the fire? Oh, thank goodness. Hello, fire.`),
  snow: rows(`
    It’s up to my knees out there. I’ve quite tall knees.
    Somebody’s built a snowman in the square, and it looks exactly like the Mayor.
    I followed some paw prints, and here I am.
    Everything’s gone so quiet. I had to come in and hear a spoon.
    I fell over twice, and somebody clapped.`),
  night: rows(`
    I saw the light on. That’s all. I just saw the light on.
    Nobody ought to drink coffee at this hour. One coffee, please.
    It’s a different town after dark. This part’s the same, though.
    The lamps make everybody look like a painting.
    I’ll just have a small something, to walk home on.`),
  cat: rows(`
    The cat’s on my coat. I live here now.
    Who’s this? Who’s THIS? No, I’m asking the cat.
    She’s blinked at me. That’s a yes. I’ve been accepted.
    I came in for the food, but I’m staying for the ears.
    There’s fur in my cake. I’m honoured.`),
  festive: rows(`
    I’ve got ribbon in my hair, and I don’t know how.
    Look at everyone! I didn’t know we HAD everyone!
    My gran danced at this one. She’s still at it, look, over there.
    I only came out for bread.
    Same again! It’s a festival! It’s practically compulsory!`),
  kid: rows(`
    I’m allowed ONE. How big is the biggest one?
    I’ve got my own money. It’s mostly buttons.
    Why’s it called a coffee table if I’m not allowed coffee?
    I can count to a hundred, but I skip the boring ones.
    My tooth fell out in your soup last week. Have you seen it?
    If I finish it all, can I meet the cat?`),
  elder: rows(`
    I sat in this very chair when I was courting. The chair’s worn better.
    They used to do a scone. ... You do a scone? Oh, my word.
    Speak up, dear. Or don’t. I’m only being sociable.
    I’ve been coming here since before that door stuck.
    You’ve her hands. Did anyone ever tell you?
    At my age you have the pudding first. In case.`),
};

const R = (stars, about, text) => ({ stars, about, text });
export const REVIEWS = [
  R(5, 'food', 'I have thought about the {recipe} every day since. My husband has asked me to stop bringing it up at supper.'),
  R(5, 'food', 'The {recipe} made my father say "nice". We’ve told the whole family.'),
  R(5, 'food', 'I ordered one {recipe}. Then one more. Then I moved here.'),
  R(5, 'food', 'You know when you’re small, and someone carries you in from the cart, asleep? It tastes like that.'),
  R(5, 'food', 'I am a hard man to please. Ask anyone. I was pleased.'),
  R(5, 'food', 'Whoever makes the {recipe} at {cafe} has been in love at least twice.'),
  R(5, 'service', '{hero} remembered that I don’t like the crusts. I’d mentioned it once. In spring.'),
  R(5, 'service', 'I hadn’t even decided to be hungry, and there it was, hot.'),
  R(5, 'service', 'Dropped my fork. Had another before it landed.'),
  R(5, 'service', 'I came in crying. Nobody said a word about it. Somebody brought soup.'),
  R(5, 'cozy', 'I sat down at eleven, and it’s now dark. I regret nothing.'),
  R(5, 'cozy', 'It’s like being inside a good coat.'),
  R(5, 'cozy', 'I’ve an armchair at home. We no longer speak.'),
  R(5, 'cozy', 'There’s a corner in {cafe} where the light comes in at four o’clock. I’m not telling you which.'),
  R(5, 'price', 'I tried to pay more. They wouldn’t have it. We compromised on a turnip.'),
  R(5, 'cat', 'A cat slept on my foot for an hour. Best foot I’ve ever had.'),
  R(5, 'cat', 'Five stars to the cat. The cat gave me two. That’s fair.'),
  R(5, 'garden', 'They went outside and PICKED it. I watched. It had been a plant a minute before.'),
  R(5, 'garden', 'The mint in the tea had dew on. I’m quite undone.'),
  R(4, 'food', 'Lovely {recipe}. One star off, because I finished it.'),
  R(4, 'food', 'Very good indeed. I had to undo a button, and it wasn’t even mine.'),
  R(4, 'food', 'Better than my wife’s. Four stars, as she’s reading this.'),
  R(4, 'food', 'The {recipe} was splendid. I’d have liked it to be bigger. I’d like most things to be bigger.'),
  R(4, 'service', 'Friendly, quick, and only slightly on fire.'),
  R(4, 'service', 'Brought me the wrong thing. It was better than the right thing. I’m keeping quiet.'),
  R(4, 'cozy', 'Nice chairs. I’ve sat in a lot of chairs.'),
  R(4, 'cozy', 'Charming place. The door doesn’t like me, but we’re working on it.'),
  R(4, 'cozy', 'Such a pretty room. I bumped into it twice, looking at it.'),
  R(4, 'price', 'Fair prices. I looked for something to complain about, on principle, and got a free biscuit.'),
  R(4, 'cat', 'The cat ate a small part of my lunch. It was a very small part. She was extremely polite.'),
  R(4, 'garden', 'You can hear the bees from the table. I found that I’d stopped talking.'),
  R(4, 'garden', 'Lovely vegetables. One of the carrots looked like my uncle.'),
  R(3, 'food', 'The {recipe} was all right. I’ve been all right myself, lately, so I can’t complain.'),
  R(3, 'food', 'Food: warm. Me: warm. Three stars.'),
  R(3, 'food', 'A solid sandwich sort of an experience. I had the {recipe}.'),
  R(3, 'food', 'I’d have it again, if I was already sitting there.'),
  R(3, 'service', 'It took a little while. I learned some of the wallpaper.'),
  R(3, 'service', 'Everyone was running about. I felt that I ought to help. I dried a cup.'),
  R(3, 'service', 'They forgot my spoon, then brought me two. It averages out.'),
  R(3, 'cozy', 'My table wobbled. I grew to like it. We rocked, a little.'),
  R(3, 'cozy', 'It’s a room. It’s got a roof. There’s potential.'),
  R(3, 'price', 'Not cheap, not dear. I have nothing further to say about money.'),
  R(3, 'cat', 'I wanted to stroke the cat, but there was a queue.'),
  R(3, 'garden', 'The garden’s coming along. So am I. It’s slow.'),
  R(2, 'food', 'The {recipe} and I did not get along.'),
  R(2, 'food', 'It was hot on one side. I’d been hoping for both.'),
  R(2, 'food', 'I believe it had been a {recipe} at some point in the past.'),
  R(2, 'service', 'I waited so long that I made a friend. The friend left.'),
  R(2, 'service', 'I waved. They waved back. That wasn’t what I meant.'),
  R(2, 'cozy', 'There was a draught, and it had my name.'),
  R(2, 'cozy', 'I sat on something. I don’t know what it was. It’s with me now.'),
  R(2, 'price', 'For that much I’d expected to be allowed to keep the plate.'),
  R(1, 'food', 'It fought back.'),
  R(1, 'food', 'I gave it to a goose. The goose has asked for my name and address.'),
  R(1, 'food', 'I’ve eaten my own hat, over a bet. I’d put this second.'),
  R(1, 'service', 'I grew a beard. I’m not a person who grows beards.'),
  R(1, 'service', 'Nobody came. I went into the kitchen in the end and made it myself. It was all right.'),
  R(1, 'cozy', 'I’d have been cosier in the fountain.'),
  R(1, 'cozy', 'The chair resigned while I was sitting on it.'),
  R(1, 'price', 'I paid. I’ve thought about it. I would like to un-pay.'),
];

// Odalys’s notes, found in the back of the recipe book. One per entry, in order, on quiet evenings.
export const JOURNAL = {
  notes: [
    { id: 'n01', day: 2, text: 'Rule one. If somebody says they are not hungry, cut it into small pieces and put it near them.' },
    { id: 'n02', day: 4, text: 'The stove likes to be spoken to. Not flattered. It can tell.' },
    { id: 'n03', day: 6, text: 'Rain. Four customers. One of them stayed for three hours and told me about her brother. Best takings of the week.' },
    { id: 'n04', day: 9, text: 'Do not trust a person who has no favourite cup.' },
    { id: 'n05', day: 12, text: 'C. says that the clock is seven minutes fast. I say that everybody else is seven minutes slow.' },
    { id: 'n06', day: 16, text: 'Lenka has burned the buns, dropped the eggs, and invented something marvellous with what was left. Did not tell her it was marvellous. Must tell her.' },
    { id: 'n07', day: 20, text: 'Did not tell her.' },
    { id: 'n08', day: 24, text: 'Lantern Night. Wrote a name on mine. Same one as last year.' },
    { id: 'n09', day: 28, text: 'Small boy in every day for soup. Very serious palate. Says it wants salt. It DOES want salt.' },
    { id: 'n10', day: 33, text: 'Otty came by with a paper for me to sign. She had been crying, and had put powder on over it. I gave her the big slice.' },
    { id: 'n11', day: 38, text: 'You cannot fix people. You can only keep the kettle on, and be in.' },
    { id: 'n12', day: 44, text: 'Hazel called me by her sister’s name today. I answered to it. It’s a nice name.' },
    { id: 'n13', day: 50, text: 'Frost Fair. Danced with the coalman. He has two left feet, and they both landed on mine.' },
    { id: 'n14', day: 56, text: 'A whole year of it. I counted the cups on the hooks this morning. One too many, as ever. I’m not moving it.' },
    { id: 'n15', day: 64, text: 'Went down to look at the road. Took a flask. Sensible, for once: took two cups. Silly, for always.' },
    { id: 'n16', day: 73, text: 'The little one came to stay. Sat beneath the counter all afternoon, asking why. Why’s it called a colander? Why does he not come back? Good questions, both.' },
    { id: 'n17', day: 82, text: 'My hands shake. The scones do not seem to mind.' },
    { id: 'n18', day: 92, text: 'I have begun to give away the pages. People look so worried when you hand them something to look after. And then they stand up straighter.' },
    { id: 'n19', day: 104, text: 'If you’re reading this, you’ve worked out by now that there was never much of a secret. You feed them. You remember what they said. That’s all it is. It takes a lifetime, and it’s over by teatime.' },
    { id: 'n20', day: 120, text: 'Sticky door. Must get C. to see to that hinge. Must remember not to let him.' },
  ],
};

export const PET_LINES = {
  cat: ['She has knocked it off the table. She is looking at you while she does it.', 'A long, slow blink. In cat, this is a sonnet.', 'She is asleep on tomorrow’s menu. It may have to be shorter.', 'She would like to be on the other side of the door. Either side.'],
  dog: ['He has greeted the same man four times. The man has been in once.', 'Somebody said "walk" in a sentence about something else. There is no going back now.', 'His whole back half is wagging. The front half is trying to look professional.'],
  rabbit: ['Thump.', 'Nose going at a tremendous rate. He is either thinking or smelling a carrot. It is the same thing.', 'He has flopped over sideways. This is a great honour.'],
  bird: ['She has added a trill. Nobody asked for a trill. It’s wonderful.', 'She is throwing seeds at the floor, one at a time, and watching each of them land.'],
  frog: ['...', 'Plunk.', 'He has moved four inches since this morning. It has been a big day.'],
  hedgehog: ['A snuffle, a pause, a very small sneeze.', 'He is a ball at the moment. Please leave a message.'],
  duck: ['He has walked in, looked at everybody, and walked out. We have been inspected.', 'He would like it known that he was here first.'],
  fox: ['Gone. There is a warm place on the bench where she was.', 'She has brought you a glove. It is somebody’s glove. She does not say whose.'],
};

/** A regular's plain chatter, handy for ambient speech bubbles. */
export const chatterOf = (id) => (REGULARS[id]?.chatter || []).map((c) => (typeof c === 'string' ? c : c.text));
