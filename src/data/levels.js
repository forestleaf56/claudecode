import { RECIPES } from './recipes.js';
import { INGREDIENTS } from './ingredients.js';
import { CROPS } from './garden.js';
import { ZONE_UNLOCKS } from './economy.js';
import { UPGRADES } from './upgrades.js';
import { STAFF } from './staff.js';
import { PETS } from './pets.js';
import { PROJECTS } from './projects.js';
import { REGULARS } from './regulars.js';

export const MAX_LEVEL = 50;

// xp needed to go from level l-1 to level l. Tuned against the model in README.md.
const need = (l) => { const k = l - 1, v = 26 * k + 4.2 * k * k + 0.155 * k ** 3; return Math.round(v / 10) * 10; };

const TITLES = { 5: 'Keeper of the Kettle', 10: 'Known on Tanner Lane', 15: 'Friend of the Queue', 20: 'Pride of the Square', 25: 'Bridge Builder', 30: 'Baker of Good News', 35: 'Hollow Born, or Near Enough', 40: 'The Second Ampersand', 45: 'Legend of the Uplands', 50: 'Thistle’s Own' };
const TEXT = [, 'The door sticks. You will get used to it.',
  'You have stopped burning things. Mostly.', 'Somebody asked for "the usual". You knew what it was.', 'The till has begun to close on the first try.', 'Things are growing out the back, some of them on purpose.',
  'A child waved at you in the street. You are a landmark now.', 'You catch yourself humming. It was her tune.', 'The floorboard by the stove no longer creaks at you. It only mentions things.', 'People have begun to bring their guests to look at you.', 'Double figures. Gus says it is all downhill from here.',
  'You found your own handwriting in the recipe book, and it looked quite at home.', 'There is a cup that everybody knows is yours.', 'You can tell who it is by how they push the door.', 'You have burned the roof of your mouth on every item on the menu, in the line of duty.', 'The queue has made friends with itself.',
  'Glass, leaves, and a table for two. Somebody loved this room.', 'You gave directions to a stranger, without once having to think.', 'You know which stair Fitz mended, because it is the one that whistles.', 'The mayor has used the word "asset".', 'Twenty. The sign needs straightening again, and that is how you know it is home.',
  'It smells of far away in here, and of toast.', 'A man who was certainly not a critic has asked how you spell "butter".', 'You slept through the night, and the bread rose anyway.', 'Somebody named a hen after you. She is a good hen.', 'You can hear hammering from the river. It sounds like a heart starting.',
  'There is flour in your ears, permanently. It suits you.', 'You have been told a secret by almost everybody. None of them were the same secret.', 'The roses on the south wall have forgiven the winter.', 'They sell postcards of you in Lower Sallow. The likeness is poor. The cake is perfect.', 'Thirty. You no longer count the scones. The scones count you.',
  'Vanilla on your sleeves, and the mill turning.', 'Greta said "hm" in a new key.', 'You found the first frost, and put it in a bowl.', 'A table for six asked whether they could just stay until spring.', 'Something in the garden has started to hum at dusk.',
  'You have run out of hooks for the aprons. Bram is on it.', 'Ninety-one stairs. You know them all.', 'He took his hat off in the doorway. So did you, and you weren’t wearing one.', 'The night was so clear that you left the door open to let it in.', 'Forty. You got the good teapot down, and did not put it back.',
  'Lenka got the sugar right. You could hear her all the way across the square.', 'You carry it in slowly now. You like to see them see it.', 'There are two moons tonight. You made one of them.', 'Somebody wept in the soup. It was well seasoned already.', 'There is a queue at the gate. It’s singing.',
  'You no longer remember what you were afraid of, that first morning.', 'It snowed on your birthday. Everyone came in to tell you, one at a time.', 'Tobias asked if you ever sleep. You said, "Do you?" You had cocoa.', 'You drew a map of the town from memory, and only left out the bog.', 'Lift, then push. The door has never stuck since. You do it anyway.'];

const unlocksAt = (l) => {
  const out = [], add = (kind, id, text) => out.push({ kind, id, text });
  if (l > 1) for (const z of Object.values(ZONE_UNLOCKS)) if (z.level === l) add('zone', z.id, z.name);
  for (const r of Object.values(RECIPES)) if (r.unlock.type === 'level' && r.unlock.level === l) add('recipe', r.id, r.name);
  for (const p of Object.values(PROJECTS)) if (p.level === l) add('project', p.id, p.name);
  for (const r of Object.values(REGULARS)) if (r.unlock.type === 'level' && r.unlock.level === l) add('regular', r.id, r.name);
  for (const s of Object.values(STAFF)) if (s.unlock.type === 'level' && s.unlock.level === l) add('staff', s.id, s.name);
  for (const c of Object.values(CROPS)) if (c.level === l) add('crop', c.id, c.name);
  for (const u of Object.values(UPGRADES)) if (u.level === l) add('upgrade', u.id, u.name);
  for (const p of Object.values(PETS)) if (p.unlock.type === 'level' && p.unlock.level === l) add('pet', p.id, p.name);
  if (l > 1) for (const i of Object.values(INGREDIENTS)) if (i.level === l && i.source !== 'garden') add('ingredient', i.id, i.name);
  if (l > 1 && l % 3 === 0) add('slot', 'menu', 'One more dish on the menu');
  return out;
};

let total = 0;
// Furniture unlocks live in props/catalog.js (ITEMS[type].unlock.level); show them alongside these.
export const LEVELS = Array.from({ length: MAX_LEVEL }, (_, i) => {
  const level = i + 1, xp = level === 1 ? 0 : need(level); total += xp;
  return { level, xp, total, ...(TITLES[level] ? { title: TITLES[level] } : {}), text: TEXT[level], unlocks: unlocksAt(level), reward: level === 1 ? {} : { money: Math.round((30 + level * level * 6) / 10) * 10, ...(level % 5 === 0 ? { gems: 2 + level / 10 | 0 } : level % 2 === 0 ? { gems: 1 } : {}) } };
});
