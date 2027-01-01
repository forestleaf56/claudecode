// The stillroom: what grows in the Reach and when, what can be made of it, who knows how, and the slow year of the fen.
// Plain data and rules only. State keeps the numbers (state.js), fights read them (combat.js), props.js grows the plants.

// ---- the year. One round of the fen is 28 days of play and rest; a day is 24 minutes. Day 0 is the water as it always was, so an old save opens on dry feet.
export const YEAR = 28, HIGH = 0.07, LOW = -0.14; // metres. High water is 0.47: nobody is ever asked to stand on ground below 0.55, and the lowest boards lie at 0.50.
export const tideAt = day => { const s = Math.sin(day / YEAR * Math.PI * 2); return s > 0 ? s * HIGH : -s * LOW; };
export const WEEKS = [
  { id: 'rising', name: 'Rising water', text: 'The fen is coming up. Redrush shows along its edge.' },
  { id: 'high', name: 'High water', text: 'The fen is as high as it goes. Redrush everywhere, and no saltroot to be had.' },
  { id: 'falling', name: 'Falling water', text: 'The fen is going down, and leaving salt behind it. Saltroot shows on the mud.' },
  { id: 'low', name: 'Low water', text: 'The fen is as low as it goes. Good digging for saltroot, and the redrush has died back.' },
];
export const weekAt = day => WEEKS[Math.floor((((day / YEAR * 4 + 0.5) % 4) + 4) % 4)] ?? WEEKS[0];
// Which quarter a day falls in, by the water itself: rising from day 25 to 4, high to 11, falling to 18, low to 25.

// ---- plants. land(x, z, ground) says whether it will root there, in so many patches of three; hours, weather and weeks say when it can be picked.
const flat = (g, x, z, s = 0.5) => g.slopeAt(x, z) < s && g.roadAt(x, z) < 0.2 && g.villageAt(x, z) < 0.3;
export const PLANTS = {
  bogbean: { where: 'Wet ground, low down' }, sallowbark: { where: 'Dry ground in the low country' }, kindlecap: { where: 'The northern woods and slopes' }, stillmoss: { where: 'High ground, and the low country far to the south' },
  latchbell: { patches: 36, where: 'Beside the roads', hours: [5, 20], when: 'by day', land: (x, z, g) => flat(g, x, z) && g.heightAt(x, z) > 1 && [[5, 0], [-5, 0], [0, 5], [0, -5]].some(([a, b]) => g.roadAt(x + a, z + b) > 0.4) },
  owlpenny: { patches: 40, where: 'Open meadow', hours: [19, 6], when: 'after dark', land: (x, z, g) => flat(g, x, z, 0.4) && g.heightAt(x, z) > 2 && g.heightAt(x, z) < 42 && g.wetAt(x, z) < 0.35 },
  mistthread: { patches: 32, where: 'Damp hollows', weather: ['mist', 'storm'], hours: [4, 9], either: true, when: 'at daybreak, or in mist or rain', land: (x, z, g) => flat(g, x, z) && g.heightAt(x, z) > 0.8 && g.heightAt(x, z) < 34 && g.wetAt(x, z) > 0.12 },
  cragleek: { patches: 24, where: 'Stony ground, high up', land: (x, z, g) => flat(g, x, z, 0.7) && g.heightAt(x, z) > 58 },
  saltroot: { patches: 30, where: 'The mud at the edge of the fen', weeks: ['falling', 'low'], when: 'while the water is falling or low', land: (x, z, g) => z > 150 && flat(g, x, z) && g.heightAt(x, z) > 0.44 && g.heightAt(x, z) < 1.3 },
  redrush: { patches: 30, where: 'The edge of the fen', weeks: ['rising', 'high'], when: 'while the water is rising or high', land: (x, z, g) => z > 150 && flat(g, x, z) && g.heightAt(x, z) > 0.55 && g.heightAt(x, z) < 1.8 },
  sloeknot: { patches: 36, where: 'The woods', land: (x, z, g) => z < 100 && flat(g, x, z, 0.55) && g.heightAt(x, z) > 9 && g.heightAt(x, z) < 70 },
  ashlily: { patches: 14, where: 'Around the charcoal kilns', near: [500, -50, 210], land: (x, z, g) => flat(g, x, z) && g.heightAt(x, z) > 1 },
};
/** Whether a kind can be picked now. `now` is { hour, weather, week }. A plant marked `either` needs only one of its hours and its weather. */
export function inSeason(kind, now) {
  const p = PLANTS[kind]; if (!p) return true; if (p.weeks && !p.weeks.includes(now.week)) return false;
  const h = !p.hours || (p.hours[0] < p.hours[1] ? now.hour >= p.hours[0] && now.hour < p.hours[1] : now.hour >= p.hours[0] || now.hour < p.hours[1]), w = !p.weather || p.weather.includes(now.weather);
  return p.either ? h || w : h && w;
}

// ---- what is made. dregs: what a dose leaves behind in her. foes: who an oil is for.
const T = (name, value, use, dregs, short, note, o = {}) => ({ name, kind: 'tincture', value, use, dregs, short, note, ...o }), O = (name, value, use, short, note, o = {}) => ({ name, kind: 'oil', value, use, time: 300, blows: 24, short, note, ...o }); // an oil is worn off by the blows that land, or dries in five minutes
export const OILS = { pitch: ['husk', 'widow'], whistle: ['hound', 'stag', 'eel', 'tarn'], quench: ['wight'], bellrub: ['unrung', 'ringer'], slate: ['ram'] };
export const brews = {
  redthread: T('Redthread', 16, 'heal', 10, 'Restores 55 health', 'Tastes of pennies.', { amount: 55 }),
  deepthread: T('Deepthread', 38, 'heal', 25, 'Restores two thirds of all your health', 'Red to the bottom of the glass. One is a mercy, and two are a mistake.', { share: 2 / 3 }),
  longwind: T('Longwind', 14, 'wind', 20, 'Stamina returns twice as fast for 40 seconds', 'It tastes the way that the top of a hill feels.', { time: 40 }),
  belldrops: T('Bellmetal drops', 24, 'tones', 15, 'All three tones are ready again at once', 'You can feel it in your fillings.'),
  tollwater: T('Tollwater', 20, 'tollwater', 12, 'Toll strikes half as hard again for 90 seconds', 'Rain that has stood in a bell. It wants to be let out.', { time: 90 }),
  coalmilk: T('Coalmilk', 20, 'coalmilk', 12, 'What Ember lights burns half as long again, for 90 seconds', 'White, and warm however long you leave it.', { time: 90 }),
  hushwater: T('Hushwater', 26, 'hushwater', 25, 'Stillness is wider and holds five seconds longer, for a minute', 'Pour it out and it does not splash.', { time: 60 }),
  eelease: T('Eel\'s ease', 18, 'eelease', 15, 'Swim and wade nearly as fast as you walk, for 5 minutes', 'Gudra says that you stop noticing the taste. She does not say when.', { time: 300 }),
  owleye: T('Owl-eye', 18, 'owleye', 15, 'Your lantern throws twice as far for 8 minutes', 'Everything has an edge to it, and some things have two.', { time: 480 }),
  hushfoot: T('Hushfoot', 24, 'hushfoot', 20, 'Beasts notice you at half the distance for 4 minutes', 'You will want to check that you are still there.', { time: 240 }),
  cordial: T('Carter\'s cordial', 18, 'cordial', 15, 'Running costs no stamina for 4 minutes, outside a fight', 'The mule had it first, and the mule is thirty.', { time: 240 }),
  slipwater: T('Slipwater', 42, 'slipwater', 40, 'Everything loses sight of you for 8 seconds, or until you strike', 'Somebody was just here.', { time: 8 }),
  honeytongue: T('Honeytongue', 20, 'honeytongue', 10, 'Traders give you a fifth more and ask an eighth less, for 5 minutes', 'You hear yourself being reasonable.', { time: 300 }),
  slateblood: T('Slateblood', 30, 'slateblood', 35, 'Blows do a quarter less harm for 45 seconds. Stamina returns a third slower', 'It is like being a wall. It is a good deal like being a wall.', { time: 45 }),
  rootwine: T('Rootwine', 22, 'rootwine', 20, 'For a minute no blow breaks your swing or spills your drink', 'You stand where you were put.', { time: 60 }),
  secondwick: T('Second wick', 70, 'secondwick', 60, 'If you fall within 2 minutes, you get up with a third of your health, once', 'Ines makes you say who is to be told, before she will show you how.', { time: 120 }),
  scour: T('Scouring draught', 14, 'scour', 0, 'Clears the dregs, and ends every other tincture. Not in a fight', 'Stand near a hedge.'),
  mistsalt: T('Mist salt', 22, 'sky', 0, 'Burn it, and mist comes down', 'A pinch on the coals. Then you wait, and feel foolish, and then you cannot see your feet.', { sky: 'mist', verb: 'Burn' }),
  fairsalt: T('Fair salt', 22, 'sky', 0, 'Burn it, and the sky clears', 'Pym swears by it, in the sense that he swears when it works.', { sky: 'clear', verb: 'Burn' }),
  coldedge: O('Coldedge', 18, 'edge', 'The axe bites 30% deeper into anything, for 14 blows', 'It smokes a little on a warm day.', { blows: 14 }),
  reedpitch: O('Reed pitch', 20, 'pitch', 'Bites half as deep again into husks and reed-widows. Nothing it cuts can mend itself', 'It never quite dries. Nor will they.'),
  whistlegrease: O('Whistle grease', 24, 'whistle', 'Bites half as deep again into hounds, stags and eels', 'Stops the hollow in a tooth, and what a hound is, mostly, is hollow.'),
  quenchoil: O('Quenching oil', 28, 'quench', 'Bites half as deep again into kiln-wights, and into anything that is burning', 'The sound that it makes is the sound of somebody being told no.'),
  bellrub: O('Founder\'s rub', 30, 'bellrub', 'Bites half as deep again into the Unrung, and into anything Hollow', 'Takes the green off a bell in a night, and the wearer out of a coat.'),
  slatebite: O('Slate-bite', 30, 'slate', 'Bites half as deep again into slate-rams, and Plated hides turn nothing', 'It will go through a table if you put it down on one.'),
  stilloil: O('Stillmoss oil', 20, 'still', 'What it cuts moves a third slower for 4 seconds', 'The axe seems to take its time. So does everybody else.'),
  silkoil: O('Widow\'s oil', 34, 'silk', 'Shrouded things are solid to it, and Bonded ones stand alone', 'She made it to hold things together. It is not fussy about which things.'),
};
/** The bottle behind a running effect. */
const BY_USE = Object.fromEntries(Object.values(brews).map(b => [b.use, b]));
export const brewOf = use => BY_USE[use] ?? null;
export const wares = { // plants and remains
  latchbell: { name: 'Latchbell', kind: 'herb', value: 3, note: 'Shuts at dusk with a click. Opens things: a throat, a purse, a road.' },
  owlpenny: { name: 'Owl-penny', kind: 'herb', value: 5, note: 'A white coin on a stalk, and only after dark. Good for the eyes, and for not being seen.' },
  mistthread: { name: 'Mistthread', kind: 'herb', value: 6, note: 'Grey wool on the grass. It is gone when the sun gets to it. It hides what it is put with.' },
  cragleek: { name: 'Crag leek', kind: 'herb', value: 5, note: 'Grows in no soil at all, out of spite. Hardens whatever it is boiled in.' },
  saltroot: { name: 'Saltroot', kind: 'herb', value: 4, note: 'The fen leaves it when it goes. It bites metal, and it draws the weather.' },
  redrush: { name: 'Redrush', kind: 'herb', value: 5, note: 'It comes up with the water, red to the waterline. It puts the blood back.' },
  sloeknot: { name: 'Sloeknot', kind: 'herb', value: 4, note: 'Sour, tough, tied to its tree. It holds on, and it helps you to.' },
  ashlily: { name: 'Ash-lily', kind: 'herb', value: 5, note: 'The first thing up after a fire. Burns clean, and leaves things clean.' },
  bogtallow: { name: 'Bog tallow', kind: 'spoil', value: 5, note: 'What the peat makes of anybody, in the end. It carries an oil better than oil does.' },
  galegland: { name: 'Gale gland', kind: 'spoil', value: 9, note: 'It still breathes, a little. Hounds find each other with it, and lose each other.' },
  widowsilk: { name: 'Widow silk', kind: 'spoil', value: 14, note: 'It ties mist to a fence-post. In tallow it would do for an axe.' },
  eellamp: { name: 'Eel lamp', kind: 'spoil', value: 14, note: 'It goes on shining for a week. A light that does not know that it is out.' },
};
// ---- how it is made. from: where the way of it comes from. Two or three different things, never the same set twice, so that trying can find it.
//   base: known from the start. who: a person teaches it (ask, say; `if` and `why` when they will not teach just anybody). page: it is written beside one of the finds. Otherwise only trying will do.
export const brewing = {
  redthread: { needs: { bogbean: 2, sallowbark: 1 }, base: true }, longwind: { needs: { sallowbark: 2, bogbean: 1 }, base: true }, coldedge: { needs: { kindlecap: 1, reedcord: 1, sallowbark: 1 }, base: true }, belldrops: { needs: { stillmoss: 2, kindlecap: 1 }, base: true },
  cordial: { needs: { sallowbark: 1, latchbell: 2 }, who: 'maud', ask: 'What do carters drink?', say: [['maud', 'Oh, it\'s only sallow bark, and latchbell to open the legs up. One and two. My mother gave it to the mule, and then she gave it to my father, and you couldn\'t catch either of them.']] },
  honeytongue: { needs: { latchbell: 1, sloeknot: 2 }, who: 'maud', if: g => g.rep('harrowmere') >= 8, why: 'Harrowmere must think better of you first', ask: 'How do you get such prices?', say: [['maud', 'Now that\'s cheek. I\'ll tell you, mind, because you\'ve been good to us. Sloeknot, two, to hold your ground. Latchbell, so that they open first.'], ['maud', 'And don\'t you ever use it on me. I\'ll know. I\'ll be ever so pleased with you, and I\'ll know.']] },
  deepthread: { needs: { bogbean: 2, redrush: 1, owlpenny: 1 }, who: 'ines', ask: 'Is there anything stronger than Redthread?', say: [['ines', 'There is always something stronger. Bogbean, two. Redrush, while the water is up. Owl-penny, picked at night, and do not ask me why, because I have asked it myself.'], ['ines', 'It sits in you for a long while. If you are drinking it twice in one fight, then you are in the wrong fight.']] },
  scour: { needs: { bogbean: 1, ashlily: 1 }, who: 'ines', ask: 'What do I do about the dregs?', say: [['ines', 'You could stop putting them there. No? Bogbean and ash-lily, one of each. It takes out everything, the good with the bad. It cannot tell them apart. I sympathise.']] },
  secondwick: { needs: { kindlecap: 1, redrush: 1, eellamp: 1 }, who: 'ines', if: g => g.rep('unlisted') >= 20, why: 'the Unlisted must welcome you first', ask: 'And if I am killed?', say: [['ines', 'Then you ought to have come to me yesterday.'], ['ines', 'Sit. An eel\'s lamp, kindlecap to keep it, redrush to give it something to burn. You go out, and then you do not. Once. Who shall I tell, if it is twice?'], ['isaura', 'Tell the bells.'], ['ines', 'That is not a person. I will put down Ansel.']] },
  eelease: { needs: { bogtallow: 1, saltroot: 1 }, who: 'gudra', ask: 'How do you stand the water?', say: [['gudra', 'I don\'t stand it. I go round. Tallow, off the drowned, they\'ve no more use for it. Saltroot, when the water goes down and shows you where. Rub it in, drink what\'s left. After that it takes you for one of its own.']] },
  slatebite: { needs: { cragleek: 1, saltroot: 1, ironscrap: 1 }, who: 'joss', ask: 'What cuts a slate-ram?', say: [['joss', 'Nothing.'], ['', 'He goes on filing. After some time he puts down the file.'], ['joss', 'Crag leek. Saltroot. A nail. Leave it till the nail\'s gone.']] },
  coalmilk: { needs: { kindlecap: 1, ashlily: 2 }, who: 'tobit', ask: 'How do you keep a fire in?', say: [['tobit', 'You talk to it. No. That\'s for afterwards. Ash-lilies, there\'s hundreds, they come up where we\'ve been. Two of those and a kindlecap, and it\'s like milk, it\'s like warm milk, I could just'], ['', 'He sleeps for as long as it takes you to write it down.']] },
  reedpitch: { needs: { bogtallow: 1, kindlecap: 1 }, who: 'tobit', if: g => g.flags.metTobit, ask: 'Do the husks ever come up here?', say: [['tobit', 'They did once. They stood round the edge, where it\'s warm. Amos had the pitch brush in his hand, that\'s kindlecap in tallow, and he just sort of, he painted one. It didn\'t get better again. They generally get better.']] },
  hushfoot: { needs: { stillmoss: 1, owlpenny: 1 }, who: 'kes', ask: 'How is it that nobody hears you?', say: [['kes', 'I don\'t talk about my boots, for a start.'], ['kes', 'Stillmoss for the feet. Owl-penny, so that whatever looks at you gets a look at something else. Drink it, wait for a crow to land near you. If it does, you\'re done.']] },
  slipwater: { needs: { mistthread: 1, galegland: 1, owlpenny: 1 }, who: 'kes', if: g => g.rep('unlisted') >= 12, why: 'the Unlisted must know you better first', ask: 'What if I am seen?', say: [['kes', 'Then be somewhere else. Mistthread, an owl-penny, and the gland out of a hound. That\'s the bit they find each other with. You break it, and nobody can find anybody.'], ['kes', 'You get about eight breaths. Don\'t spend them hitting something.']] },
  tollwater: { needs: { latchbell: 2, ironscrap: 1 }, who: 'drey', ask: 'Did the old wardens have a drink of their own?', say: [['drey', 'Several, and I kept the cellar. But you mean tollwater. Two latchbells and a bit of iron, left to stand until it hums.'], ['drey', 'It was for the husks, we said. In truth, we liked to hear ourselves.']] },
  hushwater: { needs: { stillmoss: 1, mistthread: 2 }, who: 'luth', ask: 'It is very quiet up here.', say: [['luth', 'Isn\'t it? You can take some down with you, if you like. Stillmoss, and mistthread, twice as much, before the sun has it. Shall I tell you the difficult part?'], ['luth', 'You mustn\'t stir it.']] },
  fairsalt: { needs: { saltroot: 1, latchbell: 1, ashlily: 1 }, who: 'pym', ask: 'How do you survey in this weather?', say: [['pym', 'I decline to have it. Saltroot, latchbell, ash-lily, in equal parts, upon a hot coal. The sky opens within the minute. I cannot publish it, for I should have to say how I found out.']] },
  owleye: { needs: { owlpenny: 2, sloeknot: 1 }, page: 'lowreach.1', say: 'On the back of the slate, small: "For the watch, on thick nights. Two owl-pennies, a sloeknot, steep. You will see her lamp from here to the bar."' },
  stilloil: { needs: { stillmoss: 1, bogtallow: 1 }, page: 'windstair.1', say: 'Under it: "Nan has put stillmoss in the tallow for the hinges, and now the door takes a quarter of an hour to shut. I have done my axe with it."' },
  quenchoil: { needs: { mistthread: 1, stillmoss: 1, bogtallow: 1 }, page: 'kilns.1', say: 'Lower down: "For the poker, if it says your name again. Mistthread, stillmoss, tallow. It cannot abide it."' },
  slateblood: { needs: { cragleek: 2, ironscrap: 1 }, page: 'glassquarry.0', say: 'Beside the lowest line there is something else: "Two crag leeks and a nail, before the deep cut. Then if it comes down on you, it has to ask."' },
  rootwine: { needs: { cragleek: 1, saltroot: 1, sloeknot: 1 }, page: 'tarnhold.1', say: 'Pinned underneath: "Cellar: the rootwine is for drill and not for Sundays. Sloeknot, crag leek, saltroot. Brother Emmet had three glasses, and could not be moved for the hymn."' },
  bellrub: { needs: { saltroot: 1, ironscrap: 1, bogtallow: 1 }, page: 'saltmarket.3', say: 'On the other side of the tag: "To take the green off her before anybody sees. Saltroot, iron filings, tallow. Wear gloves. It rings your knuckles."' },
  mistsalt: { needs: { mistthread: 1, saltroot: 1 } }, whistlegrease: { needs: { houndtooth: 1, bogtallow: 1 } }, silkoil: { needs: { widowsilk: 1, bogtallow: 1 } },
};
// What can be guessed about the ones that nobody teaches.
const RUMOUR = { mistsalt: 'Something that hides, and something that draws the weather.', whistlegrease: 'There must be a way to stop a whistle. Tallow would carry it.', silkoil: 'A reed-widow leaves silk. Tallow carries things to an axe.' };
/** What is made, in the order of the page. */
export const brewIds = Object.keys(brews);
export const recipeList = Object.entries(brewing).map(([id, r]) => ({ id, needs: r.needs }));
/** Known from the start, learned, or written beside a page that has been read, whenever that was. */
export const knows = (id, d) => { const r = brewing[id]; return !!r && (!!r.base || !!d.brews?.[id] || (!!r.page && !!d.finds?.includes(r.page))); };
/** The recipe that a set of different things makes, or null. */
export const matchMix = kinds => { const k = [...new Set(kinds)].sort().join(); return brewIds.find(id => brewing[id] && Object.keys(brewing[id].needs).sort().join() === k) ?? null; };
/** The most kinds out of `kinds` that belong together in one recipe not yet known. Two or more is worth saying. */
export const nearMix = (kinds, d) => { let b = 0; for (const id of brewIds) if (brewing[id] && !knows(id, d)) { const n = Object.keys(brewing[id].needs), h = kinds.filter(k => n.includes(k)).length; if (h > b) b = h; } return b; };
/** What this person would teach next, as a line to choose, or null. */
export const lessonOf = (who, g) => { const id = brewIds.find(i => brewing[i]?.who === who && !knows(i, g.S.data) && (!brewing[i].if || brewing[i].if(g))); return id ? { t: brewing[id].ask, to: 'brew-' + id } : null; };
export const lessons = Object.entries(brewing).filter(([, r]) => r.who);
export const written = page => Object.keys(brewing).find(id => brewing[id].page === page) ?? null;
/** For a recipe not yet known: where to look for it. */
export const hintFor = (id, name, place) => { const r = brewing[id]; return r.who ? `Ask ${name(r.who)}${r.why ? `, though ${r.why}` : ''}.` : r.page ? `Somebody wrote it down at ${place(r.page.split('.')[0])}.` : RUMOUR[id] ?? ''; };

// ---- the honest limit. Every dose leaves dregs. They settle by themselves in a few minutes, and at once with a night's sleep.
export const FULL = 100, HEAVY = 60, SETTLE = 0.4; // she can hold FULL; from HEAVY on doses heal half and stamina comes back slower; SETTLE a second
export const BELT = 4;
