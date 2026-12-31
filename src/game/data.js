// Items, recipes, wares, skills and tones. Numbers only; behaviour lives in state.js and combat.js.
export const items = {
  // herbs
  bogbean: { name: 'Bogbean', kind: 'herb', value: 3, note: 'White fringes on black water. Settles the blood.' },
  sallowbark: { name: 'Sallow bark', kind: 'herb', value: 3, note: 'Bitter. Chewed for pain, boiled for worse.' },
  kindlecap: { name: 'Kindlecap', kind: 'herb', value: 5, note: 'A shelf fungus that keeps a coal alive for a day.' },
  stillmoss: { name: 'Stillmoss', kind: 'herb', value: 6, note: 'It grows only where no wind reaches.' },
  // spoils
  reedcord: { name: 'Reed cord', kind: 'spoil', value: 4, note: 'Cut from a husk. Somebody braided it once.' },
  houndtooth: { name: 'Gale-hound tooth', kind: 'spoil', value: 9, note: 'Hollow. It whistles if you hold it to the wind.' },
  tine: { name: 'Mire-stag tine', kind: 'spoil', value: 60, note: 'Black as bog oak and heavier.' },
  ironscrap: { name: 'Iron scrap', kind: 'spoil', value: 5, note: 'Hinges, nails, half a ladle.' },
  // tinctures
  redthread: { name: 'Redthread', kind: 'tincture', value: 16, use: 'heal', amount: 55, note: 'Restores 55 health. Tastes of pennies.' },
  longwind: { name: 'Longwind', kind: 'tincture', value: 14, use: 'wind', time: 40, note: 'Stamina returns twice as fast for 40 seconds.' },
  coldedge: { name: 'Coldedge', kind: 'tincture', value: 18, use: 'edge', time: 60, note: 'The axe bites 30% deeper for a minute.' },
  belldrops: { name: 'Bellmetal drops', kind: 'tincture', value: 24, use: 'tones', note: 'All three tones are ready again at once.' },
  // gear
  wardenaxe: { name: "Warden's axe", kind: 'axe', value: 40, damage: 18, note: 'Bearded, plain, reground many times.' },
  callowaxe: { name: 'Callow bit', kind: 'axe', value: 130, damage: 24, note: "Joss Callow's work. No maker's mark; he says you would know." },
  marrowaxe: { name: 'Bell-iron axe', kind: 'axe', value: 260, damage: 29, tone: 0.2, note: "Forged with a sliver of bell. Tones strike 20% harder." },
  quiltcoat: { name: 'Slate quilted coat', kind: 'coat', value: 40, armour: 0.06, note: 'Turns 6% of a blow. Dry, mostly.' },
  hidecoat: { name: 'Hound-hide coat', kind: 'coat', value: 120, armour: 0.16, note: 'Turns 16% of a blow. The wind goes round it.' },
  scalecoat: { name: 'Reach scale coat', kind: 'coat', value: 230, armour: 0.24, slow: 0.08, note: 'Turns 24% of a blow. Stamina returns 8% slower.' },
  tallystick: { name: 'Half a tally stick', kind: 'charm', value: 0, health: 15, note: '+15 health. Nine notches, and a tenth begun.' },
  whistletooth: { name: 'Whistling tooth', kind: 'charm', value: 45, stamina: 15, note: '+15 stamina.' },
  lampglass: { name: 'Lamp glass', kind: 'charm', value: 60, recharge: 0.12, note: 'Tones return 12% sooner.' },
  // hunt rewards: each changes how a fight goes. `perk` is read by combat.js and state.js
  tollcollar: { name: 'Tollgate collar', kind: 'charm', value: 120, perk: 'dodgeback', note: 'Dodge through a blow and 18 stamina comes back.' },
  bridalhook: { name: 'Bridal hook', kind: 'axe', value: 210, damage: 25, perk: 'burnbite', note: 'Bites 30% deeper into anything that is burning.' },
  eelcoat: { name: 'Eelskin coat', kind: 'coat', value: 220, armour: 0.18, slow: -0.18, note: 'Turns 18% of a blow. Stamina returns 18% faster. Never quite dry.' },
  gravewhistle: { name: 'Grave whistle', kind: 'charm', value: 160, perk: 'tollheal', note: 'Each foe the Toll strikes gives back 5 health.' },
  slowmatch: { name: 'Slow-match', kind: 'axe', value: 300, damage: 30, perk: 'heavyburn', note: 'Heavy swings set light to what they hit.' },
  ramhide: { name: 'Slate-ram hide', kind: 'coat', value: 340, armour: 0.3, slow: 0.1, perk: 'stoneguard', note: 'Turns 30% of a blow. Guarding costs a third less. Stamina returns 10% slower.' },
  captainrivet: { name: 'The Captain\'s rivet', kind: 'charm', value: 260, perk: 'parrytoll', note: 'A parry sounds a small Toll of its own.' },
  allclear: { name: 'The all-clear\'s tongue', kind: 'charm', value: 0, perk: 'heavytoll', note: 'A heavy swing that lands sounds a small Toll of its own.' },
  twoknot: { name: 'Two-knot', kind: 'charm', value: 280, perk: 'freeswing', note: 'After a kill, the next three swings cost nothing.' },
  choirstone: { name: 'Choir stone', kind: 'charm', value: 320, perk: 'longstill', note: 'Stillness holds for four seconds longer.' },
  antlerbit: { name: 'Antler-bit', kind: 'axe', value: 480, damage: 38, perk: 'punish', note: 'Deals 30% more to anything staggered.' },
  waybill: { name: 'Scorched waybill', kind: 'quest', value: 0, note: 'One bell, Thornwake, out of Nether Sallow. The ninth of the reed month.' },
  register: { name: 'Register of Nether Sallow', kind: 'quest', value: 0, note: 'Every name has a line through it. The ink is very good.' },
  seal: { name: 'The wardens\' seal', kind: 'quest', value: 0, note: 'A lantern and a thorn. It has been used once too often.' },
  thornwake: { name: 'Thornwake', kind: 'quest', value: 0, note: 'GET UP, LOVE, GET UP. It is lighter than it ought to be.' },
  sawaxe: { name: 'Wing and Thorn', kind: 'axe', value: 260, damage: 27, perk: 'freeswing', note: 'Forged from a saw. After a kill, the next three swings cost nothing.' },
  ferrytoken: { name: 'Netta\'s thole-pin', kind: 'charm', value: 90, stamina: 18, note: '+18 stamina. Worn smooth by somebody who knew how.' },
  falsepaper: { name: 'Kate Ashby\'s paper', kind: 'quest', value: 0, note: 'A perfectly good name.' },
  childlabel: { name: 'A child\'s label', kind: 'charm', value: 0, health: 12, stamina: 8, note: '+12 health, +8 stamina. The name has been ruled through, and written in again above.' },
  emberlantern: { name: 'A very small lantern', kind: 'charm', value: 0, health: 10, recharge: 0.08, note: '+10 health, and tones return 8% sooner. Red glass, a thumb high.' },
  ninthstick: { name: 'The ninth stick', kind: 'charm', value: 0, health: 12, stamina: 12, recharge: 0.06, note: '+12 health, +12 stamina, and tones return 6% sooner. Everybody has lost to you once.' },
  plumbbob: { name: 'Pym\'s plumb bob', kind: 'charm', value: 90, health: 10, stamina: 12, note: '+10 health, +12 stamina. It always knows which way is down.' },
  birchboard: { name: 'A blue-lettered board', kind: 'charm', value: 0, health: 24, note: '+24 health. Your own name. Ansel says that it is only in case.' },
  nanbell: { name: 'Nan Averley\'s hand-bell', kind: 'charm', value: 0, health: 8, stamina: 10, recharge: 0.07, note: '+8 health, +10 stamina, and tones return 7% sooner. In a wind it says who it is, and then that it is cold.' },
  gatewedge: { name: 'A founder\'s wedge', kind: 'charm', value: 110, health: 18, stamina: 8, note: '+18 health, +8 stamina. Off the crane that hung the gate bell. Dorrit did not say why she was giving it to you.' },
  secondnail: { name: 'The second nail', kind: 'charm', value: 0, stamina: 24, note: '+24 stamina. Quill bought a box. She says that it is in case of more.' },
  mendedbadge: { name: 'A mended badge', kind: 'charm', value: 0, health: 16, recharge: 0.05, note: '+16 health, and tones return 5% sooner. The new pin is a darning needle.' },
  daybook: { name: 'The book of what was written', kind: 'charm', value: 0, health: 20, stamina: 20, recharge: 0.08, note: '+20 health, +20 stamina, and tones return 8% sooner. Everybody who wrote something down, and what it was on.' },
  longscarf: { name: 'A scarf, too long', kind: 'charm', value: 0, health: 14, stamina: 10, note: '+14 health, +10 stamina. There were two in the pannier the next week.' },
  // quest
  clapper: { name: "Marrow's clapper", kind: 'quest', value: 0, note: 'Sawn through at the shank. Not rusted. Sawn.' },
  namestone: { name: 'Rubbing of the names', kind: 'quest', value: 0, note: 'One hundred and twelve names in charcoal on sailcloth.' },
  perrinnote: { name: 'Note under the tailboard', kind: 'quest', value: 0, note: '"Sold the salt. Kept the mule. Tell her the hounds had me. P."' },
};
export const recipes = [
  { id: 'redthread', needs: { bogbean: 2, sallowbark: 1 } },
  { id: 'longwind', needs: { sallowbark: 2, bogbean: 1 } },
  { id: 'coldedge', needs: { kindlecap: 1, reedcord: 1, sallowbark: 1 } },
  { id: 'belldrops', needs: { stillmoss: 2, kindlecap: 1 } },
  { id: 'whistletooth', needs: { houndtooth: 3, reedcord: 2 }, smith: true },
  { id: 'hidecoat', needs: { houndtooth: 4, reedcord: 4, ironscrap: 2 }, smith: true },
  { id: 'marrowaxe', needs: { tine: 1, ironscrap: 4 }, smith: true },
];
export const shops = {
  maud: { title: 'Maud Ferrow, herbs and sundries', people: 'harrowmere', sells: ['bogbean', 'sallowbark', 'kindlecap', 'stillmoss', 'redthread', 'longwind', 'lampglass'], markup: 1.4 },
  joss: { title: 'Joss Callow, smith', people: 'harrowmere', sells: ['ironscrap', 'callowaxe', 'scalecoat', 'coldedge'], markup: 1.2, smith: true },
  ines: { title: 'Ines Marl, healer', people: 'unlisted', sells: ['bogbean', 'sallowbark', 'stillmoss', 'redthread', 'longwind'], markup: 1.25 },
  gudra: { title: 'Gudra Sedge, eels and tackle', people: 'harrowmere', sells: ['reedcord', 'bogbean', 'longwind', 'whistletooth'], markup: 1.3 },
};
// Each branch: a root, a fork (choose one, the other closes), a third step, and a final fork.
export const branches = [
  { id: 'edge', name: 'The Edge', line: 'What the axe remembers', nodes: [
    { id: 'e1', tier: 0, name: 'Old Habit', text: 'Axe blows deal 10% more.' },
    { id: 'e2a', tier: 1, fork: 'e2', name: 'Reaping Line', text: 'Light swings sweep wider and strike everyone in reach.' },
    { id: 'e2b', tier: 1, fork: 'e2', name: 'Felling Weight', text: 'Heavy swings deal 35% more and always stagger.' },
    { id: 'e3', tier: 2, name: 'Second Wind', text: 'A kill gives back 20 stamina.' },
    { id: 'e4a', tier: 3, fork: 'e4', name: 'Red Tally', text: 'Each blow within three seconds of the last deals 6% more, up to 30%.' },
    { id: 'e4b', tier: 3, fork: 'e4', name: 'Clean Stroke', text: 'The first blow on an unhurt enemy deals double.' },
    { id: 'e5', tier: 4, ranks: 12, name: 'Long Practice', text: 'Axe blows deal 1.5% more with each rank.' }] },
  { id: 'guard', name: 'The Guard', line: 'What the shield owes', nodes: [
    { id: 'g1', tier: 0, name: 'Fen Legs', text: '+20 stamina.' },
    { id: 'g2a', tier: 1, fork: 'g2', name: 'Boss and Rim', text: 'The parry window is half as long again.' },
    { id: 'g2b', tier: 1, fork: 'g2', name: 'Wet Leather', text: 'Dodging costs 40% less stamina.' },
    { id: 'g3', tier: 2, name: 'Thick Quilting', text: '+25 health.' },
    { id: 'g4a', tier: 3, fork: 'g4', name: 'Answering Blow', text: 'The blow after a parry deals double.' },
    { id: 'g4b', tier: 3, fork: 'g4', name: 'Stubborn Flame', text: 'Once every 90 seconds, a killing blow leaves you at 25 health.' },
    { id: 'g5', tier: 4, ranks: 12, name: 'Weathered', text: '+4 health and +2 stamina with each rank.' }] },
  { id: 'tongue', name: 'The Tongue', line: 'What the bells allow', nodes: [
    { id: 't1', tier: 0, name: 'Good Ear', text: 'Tones return 15% sooner.' },
    { id: 't2a', tier: 1, fork: 't2', name: 'Wide Toll', text: 'Toll reaches 40% further.' },
    { id: 't2b', tier: 1, fork: 't2', name: 'Deep Toll', text: 'Toll deals 60% more.' },
    { id: 't3', tier: 2, name: 'Banked Coals', text: 'Ember burns three seconds longer.' },
    { id: 't4a', tier: 3, fork: 't4', name: 'Held Breath', text: 'Stillness all but stops what it touches.' },
    { id: 't4b', tier: 3, fork: 't4', name: 'Change Ringing', text: 'Sounding a tone gives back 25 stamina and takes two seconds from the others.' },
    { id: 't5', tier: 4, ranks: 12, name: 'Deep Listening', text: 'Tones deal 2.5% more with each rank.' }] },
];
export const skillById = Object.fromEntries(branches.flatMap(b => b.nodes.map(n => [n.id, { ...n, branch: b.id }])));
export const tones = {
  toll: { name: 'Toll', cooldown: 9, text: 'A struck ring that throws back whatever stands near.' },
  ember: { name: 'Ember', cooldown: 12, text: 'A fan of coals. What it catches goes on burning.' },
  stillness: { name: 'Stillness', cooldown: 18, text: 'A held note. Inside it, everything but you is slow.' },
};
export const foes = {
  husk: { name: 'Husk', text: 'What the flood kept of somebody. It walks where they walked, and it is slow until it is close. Its long rake can be parried. Ember dries it out.', xp: 22, loot: [['reedcord', 0.7], ['bogbean', 0.35], ['ironscrap', 0.3]], coin: [2, 6] },
  hound: { name: 'Gale-hound', text: 'It hunts by the sound the wind makes in it. It circles, then comes in a straight line. Stillness takes the wind away.', xp: 28, loot: [['houndtooth', 0.8], ['reedcord', 0.2]], coin: [0, 0] },
  widow: { name: 'Reed-widow', text: 'She weaves. What she weaves is generally the shape of somebody. Fire undoes it.', xp: 60, loot: [['reedcord', 1], ['stillmoss', 0.5]], coin: [0, 0] },
  wight: { name: 'Kiln-wight', text: 'A cold fire in the shape of a guest. It mends itself in ash. Stillness starves it.', xp: 70, loot: [['kindlecap', 0.9], ['ironscrap', 0.6]], coin: [0, 0] },
  ram: { name: 'Slate-ram', text: 'Grown in rings, like the hill. Blades skid off it until something heavy breaks its stance.', xp: 90, loot: [['ironscrap', 1]], coin: [0, 0] },
  eel: { name: 'Lantern-eel', text: 'It carries a light the way a thief does. Do not follow it.', xp: 55, loot: [['belldrops', 0.3], ['reedcord', 0.4]], coin: [0, 0] },
  unrung: { name: 'The Unrung', text: 'Wardens who were never relieved. They keep a drill, and it can be learned. Toll shakes the coat empty.', xp: 85, loot: [['ironscrap', 0.8], ['redthread', 0.3]], coin: [3, 9] },
  tarn: { name: 'The Tarn Mother', text: 'She was given something to mind, and she minded it.', xp: 900, loot: [['belldrops', 1]], coin: [0, 0] },
  ringer: { name: 'The Fourth Ringer', text: 'Orla Venn, warden. She did not leave her post.', xp: 1500, loot: [], coin: [0, 0] },
  stag: { name: 'Mire-stag', text: 'Peat, antler and temper. It cannot turn in a charge. Stand near something it will regret hitting.', xp: 260, loot: [['tine', 1], ['kindlecap', 1]], coin: [0, 0] },
};
// Standing: what the three peoples of the Reach think of a warden, from -100 to 100.
export const REP = { harrowmere: { name: 'Harrowmere', seat: 'harrowmere' }, saltmarket: { name: 'Saltmarket', seat: 'saltmarket' }, unlisted: { name: 'The Unlisted', seat: 'rookery' } };
export const REPS = [{ id: 'hated', name: 'Shut out', from: -100, price: 1.5 }, { id: 'cold', name: 'Watched', from: -40, price: 1.2 }, { id: 'known', name: 'Known', from: -10, price: 1 }, { id: 'liked', name: 'Welcome', from: 20, price: 0.92 }, { id: 'trusted', name: 'Trusted', from: 50, price: 0.82 }, { id: 'kin', name: 'One of ours', from: 80, price: 0.72 }];
export const repOf = v => REPS.findLast(r => v >= r.from) ?? REPS[0];
export const xpFor = level => Math.round(60 + (level - 1) * 55 + Math.max(0, level - 10) ** 1.6 * 14); // to leave this level
export const MAX_LEVEL = 40;
