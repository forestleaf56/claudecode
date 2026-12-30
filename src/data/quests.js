import { say } from './_text.js';

const list = [];
const q = (id, name, giver, level, desc, hint, goals, reward, start, done, requires) => {
  const prev = list[list.length - 1]?.id;
  list.push({ id, kind: 'main', name, giver, level, desc, hint, requires: requires ?? (prev ? [prev] : []), goals, reward, start: say(start), done: say(done) });
};
const g = (type, n, label, more = {}) => ({ type, n, label, ...more });

// ---------------------------------------------------------------- Act one: a door that sticks (m01-m08 teach the game)
q('m01', 'Lift, Then Push', 'odalys', 1, 'The key works. The door has to be persuaded. Have a look around the place that is, against all expectation, yours.', 'Walk around the room. Everything you can use lights up as you come near.',
  [g('visit', 1, 'Walk to the old coffee machine', { station: 'espresso' })], { money: 50, xp: 10 }, `
  narrator neutral | The letter from the solicitor is very short. The key that came with it is very large.
  odalys neutral | "My dear. The door sticks: lift, then push. The rest of it sticks as well, but you’ll find most things only want lifting. O."
  hero surprised | All of this... is mine?`, `
  narrator neutral | Dust, sunlight, eleven chairs in various states of opinion. On the counter lies a book, tied up with kitchen string.
  odalys neutral | "Thistle & Crumb: Receipts," says the cover. Half of its pages have been torn out, quite neatly.`);
q('m02', 'The First Cup', 'odalys', 1, 'The machine is older than you are, and in rather better condition. Make one cup of coffee, for nobody in particular.', 'Stand by the Pip Lever Machine and use it. Pick Hollow House Coffee, then pour steadily and stop at the line.',
  [g('cook', 1, 'Make a Hollow House Coffee', { recipe: 'hollowCoffee' })], { xp: 15, ingredients: { coffeeBeans: 6 } }, `
  odalys neutral | "Page one. If you can make a cup of coffee you can run a café. If you can’t, make a second cup. That’s the whole secret."`, `
  narrator neutral | The smell goes out under the door. Across the square, very slightly, a curtain moves.`);
q('m03', 'Turn the Sign', 'maud', 1, 'There is a woman outside in a postmistress’s cap, looking at her watch. The sign has two sides. It has been showing the same one since autumn.', 'Turn the sign by the door to open. Take an order, make it, and carry it to the table while the patience ring is still green.',
  [g('openCafe', 1, 'Open the café'), g('serve', 3, 'Serve 3 customers')], { money: 60, xp: 20 }, `
  maud neutral | It is eight o’clock. That sign says CLOSED. One of us is mistaken.`, `
  maud neutral | Hm. It’s what I asked for. It’s here.
  narrator happy | You will learn, in time, that this is a rave review.`);
q('m04', 'Somewhere to Sit', 'bram', 1, 'More people came than there were chairs. This is what is known as a good problem. Buy a piece of furniture and find it a home.', 'Open the furniture catalogue, choose something, and place it. Chairs should face a table.',
  [g('buyItem', 1, 'Buy something for the café')], { money: 60, xp: 20, items: { stool_square: 2 } }, `
  bram neutral | Somebody was sat on the windowsill.
  hero shy | I ran out of chairs.
  bram neutral | Windowsill’s not rated for it.`, `
  bram neutral | Good spot, that. ... Bit left.
  bram happy | There.`);
q('m05', 'The Neighbour Price', 'lenka', 1, 'Shelves empty faster than you would think. Lay in some ingredients, then see the day through to its end.', 'Buy ingredients from the market list, then close up when the day winds down. You can also set the pantry to restock itself.',
  [g('buyIngredient', 8, 'Buy 8 ingredients'), g('endDay', 1, 'Finish the day')], { money: 70, xp: 25 }, `
  narrator neutral | Someone has pushed a price list under the door. At the bottom, in red: "NEIGHBOUR PRICE. SAME AS THE ORDINARY PRICE BUT I SMILE. L. VARROW."`, `
  narrator neutral | The first time you turn off the lights yourself, you stand there for a minute in the dark. It doesn’t feel empty. It feels as if it is holding its breath.`);
q('m06', 'A Page Comes Home', 'maud', 2, 'People here are not unfriendly. They have merely got out of practice. Sit down with a few of them and talk.', 'When a regular is at a table, go up to them and talk. A heart bubble means that they have something particular to say.',
  [g('talk', 3, 'Chat with regulars 3 times')], { xp: 30, money: 50, gems: 1 }, `
  maud neutral | You have been open for days, and you have not yet asked me one impertinent question. It is unsettling. Come and be nosy.`, `
  maud neutral | I have something of yours. Your aunt gave it to me the week before she died. "Hold on to this," she said, "until someone asks how you are."
  narrator neutral | It is a page. The torn edge fits the book exactly.
  maud neutral | It appears that she gave them out all over town, the dreadful woman. You will have to talk to EVERYBODY.`);
q('m07', 'Do Not Twist the Cutter', 'gus', 2, 'You have a recipe for scones, an oven shaped like a contented bear, and somebody to say they will not turn out well.', 'Bake at the Brick Belly Oven and serve what comes out. Take bakes out promptly: they will burn if you forget them.',
  [g('serve', 4, 'Serve 4 bakes', { cat: 'bakery' })], { xp: 40, money: 80, ingredients: { flour: 10, butter: 6 } }, `
  gus neutral | Scones, is it? They’ll be flat.`, `
  gus neutral | These aren’t flat.
  gus shy | Not flat at all, these. I’ll have to have another. Just to find out what’s wrong with them.`);
q('m08', 'Form Nine', 'ottoline', 4, 'The mayor has a clipboard. The building is held against the town’s old debt, and you have until the Frost Fair to prove that it can live. Put together a menu worth reading.', 'Learn recipes by levelling up, then switch them on in the menu. A varied menu brings in more kinds of people.',
  [g('menu', 6, 'Have 6 dishes on the menu'), g('level', 4, 'Reach level 4')], { xp: 60, money: 150, gems: 2 }, `
  ottoline neutral | I shall be brief. This café must be a going concern by the Frost Fair, or the town must sell it. I did not invent the arithmetic. I merely sign it.
  hero neutral | And if I can show you that it’s alive?
  ottoline neutral | Then I should be obliged to find another form.`, `
  ottoline neutral | Six dishes. A queue. Someone has laughed on the premises; I heard it from my office.
  ottoline neutral | It is not nothing. I shall write down "not nothing".`);

// ---------------------------------------------------------------- Act two: things that only want lifting
q('m09', 'Under the Bindweed', 'elowen', 5, 'Behind the south gate there are twelve beds and a decade of opinion. Clear the kitchen garden.', 'Unlock the kitchen garden, at the east end of the terrace path.',
  [g('zone', 1, 'Unlock the garden', { zone: 'garden' })], { xp: 60, ingredients: { mint: 6, carrot: 6 } }, `
  narrator neutral | Something has been knocking on the back window. It is a branch of mint. It has grown four feet to get there.`, `
  narrator happy | Under the bindweed the soil is black and soft, and has plainly been waiting. There is one glove in it. You find that it fits.`);
q('m10', 'Terrence and Company', 'elowen', 6, 'Plant something. Water it. Resist the urge to dig it up and see how it is getting on.', 'Plant seeds in an empty bed and water them each morning. They grow overnight.',
  [g('plant', 3, 'Plant 3 crops'), g('harvest', 5, 'Harvest 5 ingredients')], { xp: 70, money: 120 }, `
  elowen joy | You’ve got a GARDEN! It’s only been asleep! Now, what you do is, you put a small thing in the ground, and then you’ve got to be brave for about three days.`, `
  elowen happy | You grew that! You! Well, it did most of it. But you were THERE.`);
q('m11', 'Another Pair of Hands', 'ines', 6, 'You have carried the same tray to the same table nine times today, and apologised to it twice. It may be time to hire someone.', 'Look over the staff list and hire a helper. Each one is good at a different job, and is paid daily.',
  [g('hire', 1, 'Hire a member of staff')], { xp: 80, money: 200, gems: 1 }, `
  ines neutral | Medically speaking, you have two arms. I have been watching you try to use four. Hire somebody, before I have to write you up.`, `
  ines smug | And how does it feel, having help?
  hero shy | Strange. Good. Is that them doing the washing-up?
  ines neutral | It is. Don’t go and check it. That’s the cure.`);
q('m12', 'Four Hundred Wishes', 'fitz', 6, 'The fountain in the square has been dry since the Wet Spring. Start by getting the leaves out.', 'Open the town map and put money towards the Dry Fountain. Every project is built in stages.',
  [g('project', 1, 'Clear the fountain basin', { project: 'fountain', stage: 1 })], { xp: 90, money: 100 }, `
  narrator neutral | From the window table, the thing you see most is the fountain. It has three herons, no water, and a sign: DO NOT LET MR CORRIGAN NEAR THIS.
  hero neutral | It’d be nice to hear it, wouldn’t it?
  maud neutral | I beg your pardon. Something in my eye. A fountain, probably.`, `
  pip joy | I counted the coins. Four hundred and nine! One of them’s got a letter scratched on it. It’s a C!`);
q('m13', 'Left-Hand Thread', 'fitz', 7, 'Finish the fountain. Stand well back.', 'Complete every stage of the Dry Fountain.',
  [g('project', 1, 'Restore the fountain', { project: 'fountain' })], { xp: 140, money: 250, gems: 2 }, `
  fitz shy | I know what the sign says. I made the sign necessary. But if somebody would just let me at the valve.`, `
  fitz joy | She gave me this! Your aunt! After the hat business. She said, "When it runs, Fitz. Not if." I’ve had it in my toolbox for two years!
  narrator neutral | It is a page. It smells of oil and lemons.`);
q('m14', 'Thirty-One, and Yours', 'tobias', 9, 'A lamplighter still walks his round every evening in the dark. Give him something to light.', 'Complete the Thirty-One Lamps project.',
  [g('project', 1, 'Relight the lamps', { project: 'lamps' })], { xp: 200, money: 400, gems: 2 }, `
  tobias shy | You asked, before, what it would take. I wrote it down. It’s a lot. I wrote it very small, so that it’d seem like...`, `
  tobias happy | I walked it twice. Once to light them. Then once more just to walk under them.
  narrator neutral | By the light of number nineteen, you can read what’s painted over your own door, under the grime. THISTLE & CRUMB. Someone has gone over the second word in gold.`);
q('m15', 'Too Much Vinegar, Not Enough Nerve', 'noor', 10, 'Odalys never followed a recipe in her life, least of all her own. The gaps in the book are not all missing pages. Some of them are invitations.', 'Use Experiment to combine ingredients you own. The rhymes in the recipe book are hints.',
  [g('learn', 3, 'Discover 3 recipes by experimenting', { unlock: 'experiment' })], { xp: 220, money: 300, gems: 3 }, `
  noor neutral | (There are rhymes in the back. I took them for bad poems. They’re not; they’re instructions. They are ALSO bad poems.)`, `
  noor happy | (Look, in this margin: "C. guessed the cocoa one in four tries. Insufferable all week.")
  hero neutral | C. again.
  noor neutral | (A person with excellent guesses. I’d want to know where he’d gone, if I were you.)`);
q('m16', 'A Picture Can’t Start by Lying', 'wren', 12, 'There is a brown line along the chandler’s wall, at the height of your chest. Wren has decided to stop walking past it.', 'Complete the Flood Wall project.',
  [g('project', 1, 'Finish the mural', { project: 'mural' })], { xp: 300, money: 700, gems: 2 }, `
  wren neutral | I’ll need money for paint, somebody to hold the ladder, and for nobody at all to say "ooh, isn’t it coming on".`, `
  narrator neutral | In the painted doorway of a painted café, Odalys has her sleeves rolled up. Next to her, half turned away, is a man in a yellow waistcoat, with his hat already on.
  hero surprised | Wren. Who’s that?
  wren neutral | Dunno. He was just always there. I drew what I remembered. ... Everyone’s gone a bit quiet, haven’t they?`);
q('m17', 'Nothing’s Left Over', 'lenka', 14, 'One stall does not make a market, however loudly it shouts. Bring back the other ten.', 'Complete the Market Hall project.',
  [g('project', 1, 'Restore the market', { project: 'market' })], { xp: 380, money: 1200, gems: 3 }, `
  lenka neutral | I’ll say it once, and quietly, so mark the date. I could do with some competition.`, `
  lenka neutral | She sent this over with her last Saturday onion. In an envelope. I thought it was the bill. I didn’t open it till after.
  narrator neutral | Tomato soup, for a whole market. In the corner: "L. — it was always a good idea, the jars. O."
  lenka sad | Nobody look at me. I’m doing stocktaking.`);
q('m18', 'Blooming All the Same', 'elowen', 16, 'The boards on the conservatory have been up since the flood. This morning there’s a flower growing out between two of them.', 'Unlock the conservatory. It opens off the east side of the main room.',
  [g('zone', 1, 'Unlock the conservatory', { zone: 'conservatory' }), g('cozy', 300, 'Reach 300 cosiness')], { xp: 450, money: 1500, items: { plant_banana: 1 } }, `
  elowen surprised | There’s something alive in there. No, a NICE something. Listen. You can hear it being green.`, `
  narrator neutral | Nine years without anybody, and it’s a jungle. In the middle, under the vines, there’s a small iron table laid for two. The tea has long since gone. There is a saucer with a lemon tree in it.
  elowen sad | It grew out of a slice of lemon. It just got on with it.`);
q('m19', 'Pass It Along', 'noor', 17, 'Nine thousand books are living in two rooms with one librarian. Get them home.', 'Complete the Library project.',
  [g('project', 1, 'Rebuild the library', { project: 'library' })], { xp: 550, money: 2000, gems: 3 }, `
  noor neutral | (I had to climb over Geography to get out this morning. I think it’s time.)`, `
  noor surprised | (I found the old café ledger, shelved under Fiction. Page one: "Thistlewood & Crumb. Equal partners. He does the clock and the coffee. She does everything else and the talking.")
  hero surprised | Crumb’s a person.
  pip angry | I SAID it had a capital letter!`);
q('m20', 'The Rose Cottage Page', 'hazel', 18, 'Hazel has been hiding something for Odalys. She has told you so three times. She cannot remember where, but she thinks she might if somebody kept her company.', 'Spend time with Hazel: serve her, chat, and bring her small gifts until you share 5 hearts.',
  [g('hearts', 5, 'Reach 5 hearts with Hazel', { regular: 'hazel' })], { xp: 600, money: 1500, gems: 3 }, `
  hazel happy | I’m keeping a secret for you. Isn’t that nice? I’ve forgotten what it is, so it’s perfectly safe.`, `
  hazel joy | The biscuit barrel! It was in the biscuit barrel! I’ve been eating round it since the autumn!
  narrator neutral | Apple cake. There is a ring on the page, from a cup. You take down the odd cup on the end hook. It fits the ring exactly.`);
q('m21', 'A Going Concern', 'ottoline', 19, 'The mayor has taken a table, a pot of tea, and a very long list of figures. It is time for your accounts to be read into the record.', 'Rating rises with quick service, good food, cleanliness and cosiness.',
  [g('stars', 3.5, 'Reach a 3.5 star rating'), g('earn', 6000, 'Earn 6,000')], { xp: 700, money: 2500, gems: 4 }, `
  ottoline neutral | Item one. The matter of the sale. I shall need to see your books. I shall also need another of those croissants, for... comparison.`, `
  ottoline neutral | I have been over it four times. It balances. It more than balances.
  ottoline shy | There is a column here headed "Given away". You gave away two hundred and six bowls of soup.
  hero shy | I can explain that.
  ottoline neutral | Please do not. I was going to ask you to leave it in.`);

// ---------------------------------------------------------------- Act three: the way across
q('m22', 'A Proper Crew', 'odalys', 20, 'You find a rota in the back of the ledger with two names on it, every day, for twenty-six years. Yours could do with a few more.', 'Hire staff until you have four helpers. Training them makes them quicker and better.',
  [g('hire', 4, 'Have 4 staff')], { xp: 800, money: 2500, gems: 2 }, `
  odalys neutral | "Rota. Mon: me & C. Tue: me & C. Wed: me & C. Thu: C. says we should get someone in. Fri: me & C."`, `
  narrator love | Five aprons on the hooks by the kitchen door. You had wondered why she put up so many hooks.`);
q('m23', 'By Heart', 'odalys', 21, 'There comes a day when you reach for the book, and find that you have already done what it says.', 'Dishes gain mastery whenever you serve them. Perfect dishes count double.',
  [g('master', 5, 'Bring 5 recipes to 3 stars', { stars: 3 })], { xp: 900, money: 3000, gems: 3 }, `
  odalys neutral | "Stop reading this. You know how it goes. Look up, there’s somebody at the door."`, `
  narrator neutral | You go a whole day without opening the book. At closing time you open it anyway, only to say good night.`);
q('m24', 'In G', 'aurelio', 22, 'There was going to be a concert, on the evening that the river rose. The programme is still pinned up inside the bandstand. The goat has eaten the second half.', 'Complete the Bandstand project.',
  [g('project', 1, 'Restore the bandstand', { project: 'bandstand' })], { xp: 1100, money: 3500, gems: 3 }, `
  aurelio neutral | I have not asked you for this. I have only sighed near you. For several weeks. With great projection.`, `
  aurelio neutral | They used to waltz to me. Behind the counter, when they supposed that no one was looking. She led.
  hero neutral | Odalys and Mr Crumb.
  aurelio sad | Everyone in this town knew, my dear. We were only waiting for the two of them to find out.`);
q('m25', 'Twist, Loop, Twist', 'aurelio', 23, 'Aurelio believes Odalys may have given him something to keep. He is almost sure that it was not a council summons.', 'Reach 4 hearts with Aurelio, and play host to a crowd.',
  [g('hearts', 4, 'Reach 4 hearts with Aurelio', { regular: 'aurelio' }), g('serve', 40, 'Serve 40 dishes')], { xp: 1200, money: 3000, gems: 3 }, `
  aurelio shy | It is possible that I have been using it as a bookmark. In a score. I do not say which. I have eleven hundred.`, `
  aurelio joy | Page one hundred and twelve of "The Drowned Duke"! Just before he drowns!
  narrator neutral | The page has three sorts of flour on it and, faintly, along the bottom, a line of music in pencil. Three-four time.`);
q('m26', 'Soundings', 'sunniva', 25, 'Every map of the uplands shows a road into Fennimore Hollow, and a small pencil cross where the river is. An engineer has brought a rubber.', 'Finish the first stage of the Wend Bridge.',
  [g('project', 1, 'Survey the river', { project: 'bridge', stage: 1 })], { xp: 1400, money: 3500 }, `
  sunniva neutral | I am ready to begin. There is no money, no stone, and no crew. I have started with less. I have also finished with less, but I do not recommend it.`, `
  linus neutral | That’s the river measured, then. I’ve never seen her written down. Forty-one feet at the shelf. She looks smaller, on paper. Don’t tell her.`);
q('m27', 'Feed the Stonecutters', 'bram', 26, 'Forty people are cutting stone in the cold. Somebody ought to do something about lunch.', 'Get the arches up, and serve hearty food.',
  [g('serve', 40, 'Serve 40 hearty dishes', { tag: 'hearty' }), g('project', 1, 'Raise the arches', { project: 'bridge', stage: 2 })], { xp: 1700, money: 5000, gems: 3 }, `
  bram neutral | They’re good lads. Cold, though.
  hero neutral | How many bowls?
  bram neutral | All of them.`, `
  narrator neutral | From one bank to the other, there is now only one gap left. It is precisely the size of a single stone. People go down in the evenings to look at it.`);
q('m28', 'Four Hundred and Twelve', 'sunniva', 27, 'One stone left. Then everyone in town, all at once, on a bridge, with a table.', 'Complete the Wend Bridge.',
  [g('project', 1, 'Finish the bridge', { project: 'bridge' })], { xp: 2200, money: 8000, gems: 5 }, `
  sunniva neutral | I require four hundred and twelve volunteers.
  hero neutral | There ARE only four hundred and twelve people here.
  sunniva neutral | Yes. I counted.`, `
  maud neutral | A coach. With a post bag on it. Hold my cup, please. HOLD it.`);
q('m29', 'Whoever Comes Back First', 'linus', 28, 'Linus has had a page in a tin beneath his seat for a year, wrapped in oilcloth. "She said to give it you when there was no more call for me," he says. "I’ve been in no hurry."', 'Reach 4 hearts with Linus.',
  [g('hearts', 4, 'Reach 4 hearts with Linus', { regular: 'linus' })], { xp: 2300, money: 6000, gems: 3 }, `
  linus neutral | It’s dry as a bone. I looked after it. I never read it, mind. I did wonder.`, `
  narrator neutral | "Homecoming Pie. For whoever comes back first over the bridge. They will be hungry and they will not say so."
  linus sad | She’d her good shoes on. Every spring. She wasn’t looking at the river, was she? She was looking at the road.`);
q('m30', 'They Will Not Say So', 'odalys', 29, 'The coach comes at noon and at six. Each time, somebody gets down slowly and stands there, looking at things. They come in. They say they’re not hungry.', 'Serve Homecoming Pie.',
  [g('serve', 12, 'Serve 12 Homecoming Pies', { recipe: 'homecomingPie' })], { xp: 2500, money: 8000, gems: 3 }, `
  narrator neutral | You put the pie down in front of them without asking. You were told that they would not say so.`, `
  narrator love | A woman with a grey bit in her hair eats two slices. "I grew up here," she says finally. "I just came to see if..." She looks through the window, up at the mill, and does not finish.`);

// ---------------------------------------------------------------- Act four: ten past four
q('m31', 'Nice and Oiled', 'gus', 30, 'The mill has been oiled every Sunday for nine years, against all advice from the miller.', 'Complete Tamsin’s Mill.',
  [g('project', 1, 'Turn the windmill', { project: 'windmill' })], { xp: 2900, money: 10000, gems: 4 }, `
  gus neutral | I’ve done the sums. It’s not worth it. I’ve done them eleven times. So. When do we start?`, `
  narrator joy | You can hear it all over town: a low, slow hum, with a squeak in it. That night everybody sleeps as if they were children, and somebody else was still up.`);
q('m32', 'One Late', 'maud', 31, 'Maud has something in her satchel which she would like to say out loud.', 'Reach 6 hearts with Maud. When she is ready, she will tell you.',
  [g('hearts', 6, 'Reach 6 hearts with Maud', { regular: 'maud' })], { xp: 3100, money: 6000, gems: 4 }, `
  maud neutral | I shall want the window table. And the door shut. And you, sitting down.`, `
  narrator neutral | She lays a letter on the table. The ink has run into blue flowers. One word is left on the front: Thistle.
  maud sad | Open it, please. I have carried it for as long as I can.
  narrator sad | "My dear Thistle. The bridge is down and the post is slow, and I was a fool. I will wait to hear. If you say come, I’ll swim it. C. Crumb, at Bellamy’s Clocks, Sallowmere."
  maud sad | He waited to hear.`);
q('m33', 'It’ll Still Be Here', 'ottoline', 33, 'The old gate has been chained shut since the last coach. Ottoline has the key. She has always had the key.', 'Complete the Old Gate.',
  [g('project', 1, 'Open the gate', { project: 'gate' })], { xp: 3500, money: 12000, gems: 5 }, `
  ottoline neutral | If a letter is to be sent, it should be sent from a town with its gate open. I find I feel rather strongly about it.`, `
  ottoline love | I have spent nine years afraid that if I opened it, everyone would go. Do you know what has actually happened? A man has come in and asked whether we have any cheese.`);
q('m34', 'I’ll Go Slow', 'saffi', 34, 'There’s a little shop in Sallowmere, with a hundred clocks and one old man. There is a letter nine years late. There’s one person fast enough to be trusted with it.', 'Reach 7 hearts with Saffi, so she can take the letter over.',
  [g('hearts', 7, 'Reach 7 hearts with Saffi', { regular: 'saffi' })], { xp: 3800, money: 9000, gems: 4 }, `
  maud neutral | It wants a covering note. I have written: "This was my fault. She did not get it. She waited." I have not signed it "yours faithfully". It would be a bit late for that.`, `
  saffi sad | He read it standing up. Then he sat down on the floor. Then he asked me what time it was in the Hollow, and I said ten past four, and we both had a bit of a cry, and he gave me a boiled sweet.
  hero neutral | Did he say anything? Is he coming?
  saffi neutral | He said, "I couldn’t face the clock."`);
q('m35', 'In the Margins', 'odalys', 35, 'She did write back. She had simply nowhere to send it. If you hold the book up to the light, then every margin, on every page, for nine years, is a letter.', 'Serve floral dishes, and go on reading.',
  [g('serve', 40, 'Serve 40 floral dishes', { tag: 'floral' }), g('level', 36, 'Reach level 36')], { xp: 4200, money: 12000, gems: 5 }, `
  odalys sad | "C. It is raining again. I made the soup you don’t like, since you’re not here to not like it."
  odalys neutral | "C. Lenka came in for nothing and bought it. I let her."
  odalys neutral | "C. Went to look at the road. Wore the shoes. Nobody on it. Lovely day, though. You’d have been unbearable about the light."`, `
  narrator neutral | The last one is on the inside of the back cover, and the hand is very shaky.
  odalys love | "C. I am going to leave the place to the one who used to sit beneath the counter and ask why. They’ll have to talk to everybody to get the book back together. That ought to do it. If you should turn up: you’re late. The kettle’s on. T."
  narrator neutral | Pinned under it is a recipe: a tart, folded over like an envelope.`);
q('m36', 'Eleven Minutes Past', 'fitz', 37, 'He couldn’t face the clock. So. Mend the clock.', 'Complete the Clock Tower.',
  [g('project', 1, 'Restore the clock tower', { project: 'clocktower' })], { xp: 5000, money: 20000, gems: 8 }, `
  fitz neutral | It’s ninety-one stairs. I’ve got a bucket of sand, a badge, and nobody’s said "Oh, Fitz" since Tuesday. I think we can do it.`, `
  narrator neutral | The six o’clock coach is late. By the time it has pulled in, the lamps are lit. One passenger gets down. He has a small case, and a yellow waistcoat, and he looks up at the clock for a long time.
  narrator neutral | Then he takes out his watch, and very carefully puts it right by the tower.`);
q('m37', 'A Table for Two', 'crumb', 38, 'He comes in at ten past four. He orders two cups. He drinks one.', 'Get to know Cornelius Crumb. Reach 4 hearts.',
  [g('hearts', 4, 'Reach 4 hearts with Cornelius', { regular: 'crumb' })], { xp: 5500, money: 15000, gems: 5 }, `
  crumb shy | I shan’t get in the way. I only thought that I’d sit, if it’s all the same to you. I’m quite good at it. I’ve had some practice.`, `
  crumb happy | You put two sugars in when you’re worried. She did that. Then she’d take one out again with the spoon.
  hero surprised | I... just did that, didn’t I?
  crumb love | You did, my dear. You did.`);
q('m38', 'The Bottom Half', 'hazel', 40, 'The very last page was torn in two. Half of it is in the safest place in the world.', 'Reach 8 hearts with Hazel, and catch her on a good day.',
  [g('hearts', 8, 'Reach 8 hearts with Hazel', { regular: 'hazel' })], { xp: 6000, money: 12000, gems: 5 }, `
  hazel happy | Is that Cornelius Crumb, over there? He looks dreadful. He looks wonderful. Somebody tell him that he owes me a dance.`, `
  narrator neutral | It was in the lining of the blue tea cosy. "...fold in gently. Do not rush it. Decorate with whatever is flowering. Serves two, or a town."`);
q('m39', 'The Top Half', 'crumb', 42, 'He has kept the other piece in his watch case for nine years, folded down to the size of a stamp.', 'Reach 8 hearts with Cornelius.',
  [g('hearts', 8, 'Reach 8 hearts with Cornelius', { regular: 'crumb' })], { xp: 7000, money: 15000, gems: 8 }, `
  crumb neutral | I should like to put it back in the book myself, if I may. I would only ask that we don’t hurry. I’ve grown rather attached to it being nearly finished.`, `
  narrator neutral | The halves meet. The book is whole. It is heavier than you expected.
  crumb love | "The Ten-Past-Four Cake." There. It’s a silly name.
  odalys love | "It’s a silly name," agrees the margin, in green ink. "We’ll keep it."`);
q('m40', 'Serves Two, or a Town', 'odalys', 43, 'There is one blank leaf at the very end of the book. At the top, in Odalys’s hand, is written: "Yours."', 'Bake the Ten-Past-Four Cake, and share it out.',
  [g('serve', 12, 'Serve 12 slices of the Ten-Past-Four Cake', { recipe: 'tenPastFour' })], { xp: 10000, money: 40000, gems: 20, items: { orrery: 1 }, title: 'Thistle & Crumb & You' }, `
  crumb neutral | Everyone’s coming at ten past four. I told them ten past four. I’ve told them it several times. I have, in fact, wound them.
  hero shy | What if it’s not as good as hers?
  crumb smug | Oh, it won’t be. Hers was awful the first time. We ate it all.`, `
  narrator neutral | The table goes right across the square. Maud and Ottoline are sharing a chair and an argument. Rook’s mother is asleep upon Gus’s shoulder. Tobias has forgotten to light number nineteen, and Wren goes and does it for him. The Mayor is wearing an apron with lemons on it.
  crumb love | Listen.
  narrator neutral | The clock strikes the quarter. It is, by general agreement, one minute slow. Nobody says a word about it.
  hazel love | There you are, dear. I was starting to think you’d gone and died.
  hero love | No. I’m here. I’m staying.
  narrator love | Later, once the lamps have gone out one by one, you sit down with the book and a pen. The kettle has one loud thought. You turn to the last page, and you begin: "Lift, then push."`);

export const QUESTS = Object.fromEntries(list.map((x) => [x.id, x]));
export const MAIN_QUESTS = list.map((x) => x.id);

// ---------------------------------------------------------------- endless requests
// who: a fixed regular, or left out for anyone the player has met. n: [min,max]; the sim scales serve counts with footfall.
const T = [];
const t = (id, name, level, who, text, thanks, goal, days = 2, reward = {}, season) => T.push({ id, name, level, ...(who ? { who } : {}), text, thanks, goal, days, reward: { mult: 1, xpMult: 1, ...reward }, ...(season === undefined ? {} : { season }) });
const serve = (n, more, label) => ({ type: 'serve', n, label, ...more });
const R = { recipe: '{recipe}' }, G = { tag: '{tag}' };

t('word', 'Word Gets Round', 1, null, '{who} has been telling everyone about your {recipe}. They would hate to be made a liar of. Could you serve {n}?', 'I knew it. I told them. I’m going to be unbearable.', serve([3, 5], R, 'Serve {n} {recipe}'));
t('craving', 'A Particular Craving', 1, null, '{who} woke up wanting {recipe} and it has not worn off. Make plenty: it’s catching. {n} should do.', 'That’s the one. That’s the exact one.', serve([3, 6], R, 'Serve {n} {recipe}'));
t('something', 'Something of That Sort', 2, null, '"I don’t know what I want," says {who}. "Only that it should be something {tag}. And for my friends as well." There are {n} of them.', 'How did you know? I didn’t know.', serve([4, 7], G, 'Serve {n} {tag} dishes'));
t('bestfoot', 'Best Foot Forward', 2, null, '{who} has relatives coming to inspect the town. Do you think you could manage {n} perfect dishes while they’re watching?', 'My aunt said "Hm!" with an exclamation mark.', { type: 'perfect', n: [2, 4], label: 'Serve {n} perfect dishes' }, 2, { mult: 1.3 });
t('elevenses', 'Elevenses', 1, null, 'It is nearly eleven, and {who} considers that the town is dangerously low on coffee. {n} cups ought to stabilise it.', 'I can see colours again.', serve([4, 7], { cat: 'coffee' }, 'Serve {n} coffees'));
t('potofit', 'Several Pots of It', 1, 'maud', 'There is a meeting about the hedges. It will run long. It always runs long. I require {n} teas.', 'The hedge question remains open. The tea was satisfactory.', serve([4, 6], { cat: 'tea' }, 'Serve {n} teas'));
t('bakesale', 'For a Good Cause', 3, null, '{who} is raising funds to buy the goat a bell, so that people can hear it coming. Bake for the sale: {n} should do it.', 'We’ve got the bell. The goat ate it. We can hear him from the inside.', serve([4, 7], { cat: 'bakery' }, 'Serve {n} bakes'));
t('longshift', 'Feed the Shift', 4, 'ines', 'Two broken wrists and a baby since dawn. My waiting room is living on barley sugar. Savoury things, please, {n} of them.', 'Colour has returned to several people. One of them was me.', serve([4, 7], { cat: 'savory' }, 'Serve {n} savoury dishes'));
t('till', 'A Decent Day’s Takings', 2, null, '{who} has bet Gus you’ll have a good few days. Gus has bet that you won’t, and is rather hoping to lose. Take {n}.', 'Gus paid up. He was thrilled. He was furious about how thrilled he was.', { type: 'earn', n: [120, 180], label: 'Earn {n}' }, 3);
t('gossip', 'Do the Rounds', 2, 'maud', 'I’m told that everybody is perfectly well. I do not believe it for an instant. Have a chat with {n} of them, and report.', 'Exactly as I suspected. They ARE all well. How irritating.', { type: 'talk', n: [3, 5], label: 'Chat with regulars {n} times' });
t('kindness', 'A Small Something', 3, null, '{who} has noticed that somebody in town is having a rotten week, and won’t say who. Give {n} gifts, and you’re bound to hit the right one.', 'You got them. I won’t say which. They kept the paper.', { type: 'gift', n: [2, 3], label: 'Give {n} gifts' }, 3, { gems: 1 });
t('curious', 'What Would Happen If', 9, 'fitz', 'I dreamed about a recipe, and it was only smells. Would you try some things? Any things? {n} goes?', 'Nothing blew up! ... Still, it’s all data!', { type: 'experiment', n: [2, 3], label: 'Experiment {n} times' }, 3, { gems: 1 });
t('digin', 'Dig In', 6, 'elowen', 'The beds look ever so lonely with gaps in them. Could you plant {n} somethings? They don’t mind what, they just like the company.', 'They’re already whispering!', { type: 'plant', n: [3, 5], label: 'Plant {n} crops' });
t('pick', 'Picked This Morning', 6, null, '{who} swears you can taste how long ago a thing was picked. Harvest {n} from the garden and prove it.', 'This morning. Quarter to seven. The left-hand side.', { type: 'harvest', n: [6, 10], label: 'Harvest {n} ingredients' }, 3);
t('cropfor', 'Straight from the Bed', 7, null, '{who} would like some {crop}, and wants it from your garden and nobody else’s. {n} ought to be enough.', 'Still got the soil on. Lovely.', { type: 'harvest', n: [3, 5], crop: '{crop}', label: 'Harvest {n} {crop}' }, 4, { mult: 1.3 });
t('watering', 'Thirsty Work', 6, 'elowen', 'I listened at the gate. They’re parched. {n} good drinks, please, and say something nice while you’re pouring.', 'Oh, they’ve perked up! Did you do a voice? You did a voice.', { type: 'water', n: [6, 10], label: 'Water {n} times' });
t('pipcase', 'The Case of the Empty Tin', 3, 'pip', 'There were some biscuits in this tin. Now there aren’t. I need {n} sweet things, to stage a reconstruction.', 'Case closed. It was me. I’ve let myself off with a warning.', serve([4, 7], { tag: 'sweet' }, 'Serve {n} sweet dishes'));
t('bramlunch', 'Lunch for the Yard', 4, 'bram', 'Six at the yard this week. Eat like twelve. Hearty. {n}.', 'Full. All of them. Quiet, too. Good.', serve([4, 7], { tag: 'hearty' }, 'Serve {n} hearty dishes'));
t('guscheer', 'Against All Expectation', 3, 'gus', 'I bet you can’t get {n} crunchy things out without one of them going soggy.', 'All crunchy. Well. I hope you’re pleased. I am. I hate it.', serve([4, 6], { tag: 'crunchy' }, 'Serve {n} crunchy dishes'));
t('nightcap', 'Something for the Cold Walk', 4, 'tobias', 'If people had something warm in them, then they might stay out a bit. Under the lights, I mean. {n}, maybe? If it’s not...', 'They stayed. They stood about. It was sort of a party. Nobody’d planned it.', serve([5, 8], { tag: 'warm' }, 'Serve {n} warm dishes'));
t('hazelsoft', 'Nothing with Corners', 4, 'hazel', 'I’ve the knitting circle on, dear, and there’s not a good tooth among us. {n} creamy things, if you’d be so kind.', 'Not a crumb left! And we got a whole sleeve done!', serve([4, 7], { tag: 'creamy' }, 'Serve {n} creamy dishes'));
t('henriktaste', 'A Tasting Committee', 22, 'henrik', 'The hive has asked what flowers taste like to a person. I could not say. Serve {n} floral dishes, and I shall take evidence.', 'I have reported back. They said, "Yes, that’s about right."', serve([3, 5], { tag: 'floral' }, 'Serve {n} floral dishes'), 3, { mult: 1.2 });
t('ottolinefancy', 'Visiting Dignitaries', 6, 'ottoline', 'The mayor of Upper Sallow is coming to be polite at me. I intend to win. {n} fancy dishes, if you please.', 'He asked for the recipe. I told him it was classified. A magnificent afternoon.', serve([3, 6], { tag: 'fancy' }, 'Serve {n} fancy dishes'), 2, { mult: 1.25 });
t('jasperfuel', 'Chapter Eleven', 5, 'jasper', 'I am at the hard part. There are {n} coffees between me and the end of this chapter. I can see it. It’s waving.', 'I’ve finished it! It’s terrible! I can fix terrible!', serve([5, 8], { tag: 'caffeinated' }, 'Serve {n} caffeinated dishes'));
t('noorquiet', 'Reading Day', 7, 'noor', '(Six of us, one long table, no talking. Something light, that doesn’t rustle. {n}, please.)', '(Three people sighed at once. It was perfect.)', serve([4, 7], { tag: 'light' }, 'Serve {n} light dishes'));
t('saffirun', 'Six Villages, One Bag', 8, 'saffi', 'I told Lower Sallow about you and now they want lunch! All of them! Fresh stuff! {n}! I’ve got a big bag! I’ve got TWO bags!', 'They cried! Somebody gave me a DUCK! I gave it back!', serve([5, 8], { tag: 'fresh' }, 'Serve {n} fresh dishes'));
t('aureliodrama', 'After the Performance', 10, 'aurelio', 'There will be a supper. There MUST be a supper. A song without a supper is only a noise! {n} dishes, and let them be DRAMATIC!', 'They wept into the plates! I wept into everybody’s plates!', serve([6, 9], {}, 'Serve {n} dishes'), 1, { mult: 1.3 });
t('cosmocold', 'Heatwave Expected', 11, 'cosmo', 'It’s going to be scorching! Get in {n} cold things! ... Why are you looking at me like that? Why have you got your scarf on?', 'It sleeted. But people do like an ice cream in the sleet, it turns out!', serve([4, 7], { tag: 'cold' }, 'Serve {n} cold dishes'));
t('wrencolour', 'Colour Study', 12, 'wren', 'I need to look at fruit. Not to paint. Just to have fruit happening near me. {n} fruity things, near the window.', 'That was so much better than painting. Don’t tell painting.', serve([5, 8], { tag: 'fruity' }, 'Serve {n} fruity dishes'));
t('rookdark', 'Not That Kind of Morning', 13, 'rook', 'There’s a thing on for people who don’t like things. So, like, me and some others. Bitter stuff. {n}.', 'It was all right. Nobody was sincere for, like, two hours. It was lovely.', serve([4, 7], { tag: 'bitter' }, 'Serve {n} bitter dishes'));
t('linussmoke', 'Off the River', 14, 'linus', 'Six wet men and a net. They won’t ask. They’ll just stand there dripping. Something savoury, {n} of them, and they’ll sing for you.', 'You heard the singing? Sorry about the third verse.', serve([5, 8], { tag: 'savory' }, 'Serve {n} savory dishes'));
t('marisolspice', 'A Hot Tip', 16, 'marisol', 'I’ve sold a man a cure for the cold. It’s your cooking. Give {n} people something spicy before he gets here.', 'He says it works! I’m as surprised as anyone!', serve([4, 7], { tag: 'spicy' }, 'Serve {n} spicy dishes'), 2, { mult: 1.2 });
t('sunnivatest', 'Repeatability', 18, 'sunniva', 'One perfect result may be luck. I should like to see {n}. In sequence is not required, but it would be admired.', 'Within tolerance. All of them. I am ... moved is the word, I believe.', { type: 'perfect', n: [4, 7], label: 'Serve {n} perfect dishes' }, 2, { mult: 1.35 });
t('ambrosecover', 'Purely Hypothetical', 22, 'ambrose', 'Suppose a perfectly ordinary goatherd wanted {n} servings of {recipe}. For his goats. His goats are extremely discerning.', 'The goats were enchanted. One of them wept.', serve([4, 7], R, 'Serve {n} {recipe}'), 2, { mult: 1.4 });
t('crumbtea', 'By the Quarter', 38, 'hazel', 'I should like the whole square to sit down at the same moment, dear. Just the once, just to hear it. {n} teas would do it.', 'Did you hear? All the cups at once. Like a very small bell.', serve([6, 10], { cat: 'tea' }, 'Serve {n} teas'), 2, { mult: 1.5, gems: 1 });
t('dozen', 'Prep Ahead', 3, null, '{who} remarks that Odalys always had a tray of {recipe} ready before anybody asked. Make {n}.', 'There it is. It felt like walking in ten years ago.', { type: 'cook', n: [4, 6], recipe: '{recipe}', label: 'Make {n} {recipe}' });
t('walkers', 'The Ridge Walkers', 5, null, 'A rambling club is coming down off the ridge. {who} says they are cheerful, muddy, and hungry in a way that has a sound. {n} dishes.', 'They’ve put us in their book. Under "Reasons to Go Wrong at Upper Sallow".', serve([8, 12], {}, 'Serve {n} dishes'), 2);
t('choir', 'Choir Practice', 6, null, 'The choir has lost its hall, on account of the choir. {who} has offered your café. They run on {tag} things: {n}.', 'They sang the thank-you. In parts. It took eleven minutes.', serve([5, 8], G, 'Serve {n} {tag} dishes'));
t('newbaby', 'Somebody New', 7, null, 'There’s a new person in town. She is eight pounds and very cross. {who} is getting up a hamper for the parents: {n} comforting things.', 'They cried at the soup. They cried at the hamper. They’ve not slept. But they were nice tears.', serve([5, 8], { tag: 'comforting' }, 'Serve {n} comforting dishes'), 2, { gems: 1 });
t('chocolateemergency', 'A Chocolate Emergency', 10, null, '{who} arrives out of breath. "I can’t explain. There’s been a letter. Chocolate. {n}. Quickly."', 'It was good news, it turned out. We ate it all anyway.', serve([4, 7], { tag: 'chocolate' }, 'Serve {n} chocolate dishes'));
t('nutty', 'The Squirrel Question', 11, null, '{who} says the squirrels have had all the hazelnuts and people are feeling left out. Redress the balance: {n} nutty dishes.', 'One of the squirrels came to watch through the window. It looked impressed.', serve([4, 6], { tag: 'nutty' }, 'Serve {n} nutty dishes'));
t('herbs', 'Doctor’s Recommendation', 9, 'ines', 'Everyone in town is a bit grey. It’s nothing serious, it’s Tuesday. Something herbal, for {n} of them.', 'Pinker. Marginally pinker. I’ll call it a cure.', serve([3, 6], { tag: 'herbal' }, 'Serve {n} herbal dishes'));
t('sour', 'Pulling Faces', 9, 'pip', 'I’m doing research into the faces that people pull. I need {n} people to eat something sour. I’ll be under the table with a pencil.', 'Mayor Vane’s was the best. It went all the way round to being a smile.', serve([3, 6], { tag: 'sour' }, 'Serve {n} sour dishes'));
t('dessertfirst', 'Pudding First', 8, null, '{who} has turned over a new leaf. The leaf says that life’s short. {n} desserts, please, and we’ll see about dinner.', 'I didn’t have dinner. I regret nothing.', serve([5, 8], { cat: 'dessert' }, 'Serve {n} desserts'));
t('coldjug', 'Something in a Jug', 5, null, 'It’s sticky out, and {who} has just found nine people asleep on the fountain steps. Cold drinks, {n} of them, and quietly.', 'One of them woke up and said, "Is it heaven?" I said, "It’s Thursday."', serve([4, 7], { cat: 'cold' }, 'Serve {n} cold drinks'), 2, {}, 1);
t('springclean', 'Spring Cleaning', 5, null, 'The whole town has its rugs out, and is hitting them. It’s hungry work and, {who} says, deeply satisfying. {n} dishes.', 'I found my other shoe! From before the flood!', serve([8, 12], {}, 'Serve {n} dishes'), 2, {}, 0);
t('firstpick', 'First Pickings', 7, 'henrik', 'The first of the season should be eaten outdoors by somebody who is not in a hurry. {n} fruity dishes. We’ll watch.', 'Nobody hurried. It was minuted.', serve([5, 8], { tag: 'fruity' }, 'Serve {n} fruity dishes'), 2, {}, 0);
t('riverday', 'Down to the River', 14, 'linus', 'Everyone’s got their feet in. I’ve been asked to ferry the snacks. Cold ones, {n}, and I’ll try not to sit on them.', 'Sat on one. Didn’t tell them which.', serve([5, 8], { tag: 'cold' }, 'Serve {n} cold dishes'), 2, {}, 1);
t('haymaking', 'Haymaking', 9, 'gus', 'They’re getting the hay in. It’ll rain. They’ll want fresh things, though, before it does. {n}.', 'It never rained. I stood out there with an umbrella like an idiot.', serve([5, 8], { tag: 'fresh' }, 'Serve {n} fresh dishes'), 2, {}, 1);
t('leafsoup', 'Soup Weather', 8, 'lenka', 'Smell that? That’s the first proper soup day of the year, that is. Savoury! Hot! {n} of them! And tell people where you got your leeks!', 'Sold out of leeks! OUT of them! I could kiss you! I won’t! I might!', serve([6, 9], { tag: 'savory' }, 'Serve {n} savory dishes'), 2, {}, 2);
t('conkers', 'Conker Season', 6, 'pip', 'The tournament’s on Saturday. It’s very violent. Everyone needs {n} sweet things for their nerves.', 'I came second. I was robbed. I’m investigating.', serve([5, 8], { tag: 'sweet' }, 'Serve {n} sweet dishes'), 2, {}, 2);
t('preserves', 'Putting Things By', 9, 'lenka', 'It all comes ripe at once, doesn’t it? Every year, like it’s never met itself. Harvest {n}, quick, before it’s jam on the ground.', 'Forty jars. FORTY. And yes, I know what she’d have said, and yes, I’m doing it anyway.', { type: 'harvest', n: [8, 14], label: 'Harvest {n} ingredients' }, 3, {}, 2);
t('coldsnap', 'Cold Snap', 6, 'ines', 'Everybody who comes in gets something hot in both hands. That’s not a suggestion. I’ve a pad. {n}.', 'No frostbite. Two marriages. I’m not saying there’s a link.', serve([7, 11], { tag: 'warm' }, 'Serve {n} warm dishes'), 2, {}, 3);
t('longnight', 'The Longest Night', 9, 'tobias', 'It’s sixteen hours of dark tomorrow. People get a bit... Would you do comforting things? {n}? I’ll keep them lit if you keep them fed.', 'Nobody went home early. I heard laughing at number thirty.', serve([6, 9], { tag: 'comforting' }, 'Serve {n} comforting dishes'), 2, { gems: 1 }, 3);
t('sledges', 'Sledge Traffic', 7, 'bram', 'Portly Hill’s busy. They come down fast. Come up slow. Hot chocolate, or thereabouts. {n}.', 'Only the one hedge. Good day.', serve([4, 7], { tag: 'chocolate' }, 'Serve {n} chocolate dishes'), 2, {}, 3);
t('menurehearsal', 'Rehearsal Dinner', 15, null, '{who} is nervous about a dinner. The dinner isn’t for a month. They want to practise on {n} servings of {recipe}.', 'I’m still nervous. But I’m full.', serve([4, 7], R, 'Serve {n} {recipe}'), 2, { mult: 1.15 });
t('anniversary', 'Forty Years on Thursday', 12, null, '{who} knows a couple who had their first date here. He spilled the soup; she married him regardless. {n} fancy dishes, for luck.', 'He spilled the soup. She laughed for a full minute.', serve([4, 7], { tag: 'fancy' }, 'Serve {n} fancy dishes'), 2, { mult: 1.2, gems: 1 });
t('bigtakings', 'The Roof Fund', 14, 'ottoline', 'The town hall roof is less a roof than a suggestion. I propose a percentage of your takings. Earn {n}, and the council will be dry.', 'It is dry. I have sat beneath it, in a storm, looking up. I recommend it.', { type: 'earn', n: [160, 240], label: 'Earn {n}' }, 3, { mult: 1.2 });
t('apprentices', 'Showing Them How', 17, null, 'Three young bakers have come over the hill to watch you work. {who} says not to be nervous. {n} perfect ones, then.', 'They took notes. They drew your HANDS.', { type: 'perfect', n: [4, 7], label: 'Serve {n} perfect dishes' }, 2, { mult: 1.4 });
t('coachcrowd', 'Off the Noon Coach', 27, null, '{who} has seen the coach from the ridge. It’s got people on the ROOF. You will want {n} dishes, and possibly a deep breath.', 'They’ve asked when the next one is. I said, "Of what?" They said, "Of any of it."', serve([14, 20], {}, 'Serve {n} dishes'), 2, { mult: 1.2 });
t('capitalorder', 'An Order from the Capital', 30, null, 'A letter on very thick paper. Someone in the capital has heard about your {recipe}. {n}, packed for travelling. {who} is carrying the letter about to show people.', 'They’ve written back! It just says "MORE", underlined.', { type: 'cook', n: [8, 12], recipe: '{recipe}', label: 'Make {n} {recipe}' }, 3, { mult: 1.5, gems: 1 });
t('oldfriends', 'Catching Up', 9, 'hazel', 'You’ve been so busy, dear. When did you last just sit down with people? {n} good chats. Doctor’s orders. Well, knitter’s.', 'There. Now you’ve got a bit of colour in you.', { type: 'talk', n: [4, 7], label: 'Chat with regulars {n} times' }, 3, { gems: 1 });
t('giftround', 'Doorstep Business', 12, null, 'Somebody keeps leaving small presents on doorsteps, and {who} suspects it might be fun. Join in: {n} gifts.', 'It’s been me the whole time. I just wanted company.', { type: 'gift', n: [3, 5], label: 'Give {n} gifts' }, 4, { gems: 1 });
t('mirrorglaze', 'Up to Scratch', 24, 'ambrose', 'A lighthouse-keeper of my acquaintance claims that nothing perfect has ever been baked north of the river. {n} times, please, and I shall write to him.', 'I have written to him. I was insufferable. Thank you.', { type: 'perfect', n: [6, 9], label: 'Serve {n} perfect dishes' }, 3, { mult: 1.5 });
t('gardenparty', 'Garden Party', 13, 'elowen', 'It’s Terrence’s birthday. All the Terrences’. Something herbal, for {n} guests. The guests are people. Mostly.', 'He’s never had a party! He’s grown an inch!', serve([4, 7], { tag: 'herbal' }, 'Serve {n} herbal dishes'), 2, { mult: 1.15 });
t('restock', 'Good Neighbours', 3, 'lenka', 'I over-ordered. I don’t want to talk about it. Buy {n} of anything, and I’ll owe you one.', 'We’re square. You’ve got the look of a person with a full pantry. It suits you.', { type: 'buyIngredient', n: [20, 30], label: 'Buy {n} ingredients' }, 2);

export const ORDER_TEMPLATES = T;
