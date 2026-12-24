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
    { id: 'e4b', tier: 3, fork: 'e4', name: 'Clean Stroke', text: 'The first blow on an unhurt enemy deals double.' }] },
  { id: 'guard', name: 'The Guard', line: 'What the shield owes', nodes: [
    { id: 'g1', tier: 0, name: 'Fen Legs', text: '+20 stamina.' },
    { id: 'g2a', tier: 1, fork: 'g2', name: 'Boss and Rim', text: 'The parry window is half as long again.' },
    { id: 'g2b', tier: 1, fork: 'g2', name: 'Wet Leather', text: 'Dodging costs 40% less stamina.' },
    { id: 'g3', tier: 2, name: 'Thick Quilting', text: '+25 health.' },
    { id: 'g4a', tier: 3, fork: 'g4', name: 'Answering Blow', text: 'The blow after a parry deals double.' },
    { id: 'g4b', tier: 3, fork: 'g4', name: 'Stubborn Flame', text: 'Once every 90 seconds, a killing blow leaves you at 25 health.' }] },
  { id: 'tongue', name: 'The Tongue', line: 'What the bells allow', nodes: [
    { id: 't1', tier: 0, name: 'Good Ear', text: 'Tones return 15% sooner.' },
    { id: 't2a', tier: 1, fork: 't2', name: 'Wide Toll', text: 'Toll reaches 40% further.' },
    { id: 't2b', tier: 1, fork: 't2', name: 'Deep Toll', text: 'Toll deals 60% more.' },
    { id: 't3', tier: 2, name: 'Banked Coals', text: 'Ember burns three seconds longer.' },
    { id: 't4a', tier: 3, fork: 't4', name: 'Held Breath', text: 'Stillness all but stops what it touches.' },
    { id: 't4b', tier: 3, fork: 't4', name: 'Change Ringing', text: 'Sounding a tone gives back 25 stamina and takes two seconds from the others.' }] },
];
export const skillById = Object.fromEntries(branches.flatMap(b => b.nodes.map(n => [n.id, { ...n, branch: b.id }])));
export const tones = {
  toll: { name: 'Toll', cooldown: 9, text: 'A struck ring that throws back whatever stands near.' },
  ember: { name: 'Ember', cooldown: 12, text: 'A fan of coals. What it catches goes on burning.' },
  stillness: { name: 'Stillness', cooldown: 18, text: 'A held note. Inside it, everything but you is slow.' },
};
export const foes = {
  husk: { name: 'Husk', xp: 22, loot: [['reedcord', 0.7], ['bogbean', 0.35], ['ironscrap', 0.3]], coin: [2, 6] },
  hound: { name: 'Gale-hound', xp: 28, loot: [['houndtooth', 0.8], ['reedcord', 0.2]], coin: [0, 0] },
  stag: { name: 'Mire-stag', xp: 260, loot: [['tine', 1], ['kindlecap', 1]], coin: [0, 0] },
};
// Standing: what the three peoples of the Reach think of a warden, from -100 to 100.
export const REP = { harrowmere: { name: 'Harrowmere', seat: 'harrowmere' }, saltmarket: { name: 'Saltmarket', seat: 'saltmarket' }, unlisted: { name: 'The Unlisted', seat: 'rookery' } };
export const REPS = [{ id: 'hated', name: 'Shut out', from: -100, price: 1.5 }, { id: 'cold', name: 'Watched', from: -40, price: 1.2 }, { id: 'known', name: 'Known', from: -10, price: 1 }, { id: 'liked', name: 'Welcome', from: 20, price: 0.92 }, { id: 'trusted', name: 'Trusted', from: 50, price: 0.82 }, { id: 'kin', name: 'One of ours', from: 80, price: 0.72 }];
export const repOf = v => REPS.findLast(r => v >= r.from) ?? REPS[0];
export const xpFor = level => 60 + (level - 1) * 55; // to leave this level
export const MAX_LEVEL = 12;
