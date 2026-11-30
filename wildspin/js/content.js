// Unlockable content: cosmetics for the Apple Bank shop and trophies (achievements).
import { LEVELS } from './levels.js';

export const COSMETICS = {
  fur: [
    { id: 'classic', name: 'Classic Red', price: 0, c: ['#d8561e', '#5a2a14', '#fff4e6'] },
    { id: 'arctic', name: 'Arctic', price: 1500, c: ['#e8eef5', '#6a7688', '#ffffff'] },
    { id: 'mint', name: 'Mint', price: 2000, c: ['#4ad8a8', '#1a5a48', '#f0fff8'] },
    { id: 'bubblegum', name: 'Bubblegum', price: 2500, c: ['#ff7ac0', '#8a2a6a', '#fff0fa'] },
    { id: 'midnight', name: 'Midnight', price: 3000, c: ['#3a3a8a', '#15153a', '#c8c8ff'] },
    { id: 'forest', name: 'Forest', price: 3000, c: ['#5aa83a', '#2a4a1a', '#f0ffd0'] },
    { id: 'ember', name: 'Ember', price: 4500, c: ['#2a2226', '#c8301a', '#ff9a4a'] },
    { id: 'cosmic', name: 'Cosmic', price: 6000, c: ['#6a2ad8', '#1a0a4a', '#7af8ff'] },
    { id: 'golden', name: 'Golden', price: 0, req: 'gold_all', c: ['#f2b51a', '#7a4a10', '#fff8d0'] },
    { id: 'ghost', name: 'Phantom', price: 0, req: 'remix_all', c: ['#c8d8f0', '#5a6a8a', '#ffffff'] },
  ],
  scarf: [
    { id: 'yellow', name: 'Sunny', price: 0, c: '#ffd23a' },
    { id: 'red', name: 'Cherry', price: 300, c: '#e8302a' },
    { id: 'blue', name: 'Ocean', price: 300, c: '#2a8af0' },
    { id: 'green', name: 'Leaf', price: 300, c: '#3ac84a' },
    { id: 'purple', name: 'Grape', price: 500, c: '#9a4ae8' },
    { id: 'black', name: 'Shadow', price: 600, c: '#26222a' },
    { id: 'white', name: 'Snow', price: 600, c: '#f4f8ff' },
    { id: 'pink', name: 'Blossom', price: 800, c: '#ff8ac8' },
  ],
  shoe: [
    { id: 'blue', name: 'Blue Kicks', price: 0, c: '#2a7af0' },
    { id: 'red', name: 'Red Racers', price: 400, c: '#e8302a' },
    { id: 'green', name: 'Lime Runners', price: 400, c: '#6ad82a' },
    { id: 'black', name: 'Stealth', price: 700, c: '#222228' },
    { id: 'pink', name: 'Bubble Soles', price: 700, c: '#ff6ab0' },
    { id: 'gold', name: 'Gold Sneaks', price: 2500, c: '#f2c21a' },
  ],
  trail: [
    { id: 'cream', name: 'Breeze', price: 0, c: '#fff4c0' },
    { id: 'cyan', name: 'Frost Spin', price: 800, c: '#7af8ff' },
    { id: 'pink', name: 'Petal Spin', price: 800, c: '#ff8ae0' },
    { id: 'green', name: 'Jungle Spin', price: 1000, c: '#8aff6a' },
    { id: 'fire', name: 'Fire Spin', price: 1800, c: '#ff7a2a' },
    { id: 'void', name: 'Void Spin', price: 2500, c: '#8a4aff' },
  ],
  hat: [
    { id: 'none', name: 'No Hat', price: 0 },
    { id: 'party', name: 'Party Hat', price: 1000 },
    { id: 'flowers', name: 'Flower Crown', price: 1200 },
    { id: 'headphones', name: 'Headphones', price: 1500 },
    { id: 'chef', name: 'Chef Hat', price: 1800 },
    { id: 'propeller', name: 'Propeller Cap', price: 2500 },
    { id: 'pirate', name: 'Pirate Hat', price: 3000 },
    { id: 'tophat', name: 'Top Hat', price: 3500 },
    { id: 'viking', name: 'Viking Helm', price: 4500 },
    { id: 'wizard', name: 'Wizard Hat', price: 6000 },
    { id: 'crown', name: 'Royal Crown', price: 0, req: 'world4' },
    { id: 'halo', name: 'Halo', price: 0, req: 'gems_all' },
  ],
};
export const SLOTS = [['fur', 'Fur'], ['hat', 'Hats'], ['scarf', 'Scarves'], ['shoe', 'Shoes'], ['trail', 'Spin trails']];
export const DEFAULT_EQUIP = { fur: 'classic', hat: 'none', scarf: 'yellow', shoe: 'blue', trail: 'cream' };

export function resolveLook(equip = {}) {
  const e = { ...DEFAULT_EQUIP, ...equip };
  const get = (slot) => COSMETICS[slot].find((i) => i.id === e[slot]) || COSMETICS[slot][0];
  return { fur: get('fur').c, scarf: get('scarf').c, shoe: get('shoe').c, trail: get('trail').c, hat: get('hat').id };
}

const normalIdx = LEVELS.filter((l) => !l.boss).map((l) => l.index);
const bossIdx = LEVELS.filter((l) => l.boss).map((l) => l.index);
const st = (s, k) => s.stats[k] || 0;
const lvl = (s, key) => s.levels[key] || {};
const countGems = (s, remix) => normalIdx.reduce((n, i) => n + ((lvl(s, (remix ? 'r' : '') + i).gems || []).length), 0);
const medals = (s, m) => normalIdx.filter((i) => { const t = lvl(s, i).medal; return t && (m === 'any' || (m === 'gold' ? t === 'gold' : m === 'silver' ? t !== 'bronze' : true)); }).length;

/** Trophies: check(save) -> [progress, goal]. reward = apples added to the bank. */
export const ACHIEVEMENTS = [
  { id: 'first', name: 'First Steps', desc: 'Clear Coconut Cove', reward: 100, check: (s) => [lvl(s, 0).done ? 1 : 0, 1] },
  { id: 'world1', name: 'Crab Cracker', desc: 'Defeat King Pincher', reward: 300, check: (s) => [lvl(s, 3).done ? 1 : 0, 1] },
  { id: 'world2', name: 'Bug Buster', desc: 'Defeat Scarabus', reward: 400, check: (s) => [lvl(s, 7).done ? 1 : 0, 1] },
  { id: 'world3', name: 'Ice Breaker', desc: 'Defeat Brrrutus', reward: 500, check: (s) => [lvl(s, 11).done ? 1 : 0, 1] },
  { id: 'world4', name: 'Isle Saviour', desc: 'Defeat Dr. Vexley (unlocks the Royal Crown)', reward: 1000, check: (s) => [lvl(s, 15).done ? 1 : 0, 1] },
  { id: 'remix1', name: 'Night Owl', desc: 'Clear any Night Remix stage', reward: 300, check: (s) => [LEVELS.some((l) => lvl(s, 'r' + l.index).done) ? 1 : 0, 1] },
  { id: 'remix_boss', name: 'Nightmare Ender', desc: 'Defeat all 4 Nightmare bosses', reward: 2000, check: (s) => [bossIdx.filter((i) => lvl(s, 'r' + i).done).length, 4] },
  { id: 'remix_all', name: 'Creature of the Night', desc: 'Clear all 16 Night Remix stages (unlocks Phantom fur)', reward: 3000, check: (s) => [LEVELS.filter((l) => lvl(s, 'r' + l.index).done).length, 16] },
  { id: 'gems10', name: 'Shiny!', desc: 'Collect 10 gems', reward: 300, check: (s) => [countGems(s) + countGems(s, true), 10] },
  { id: 'gems_classic', name: 'Gem Hunter', desc: 'Collect all 24 Classic gems', reward: 1500, check: (s) => [countGems(s), 24] },
  { id: 'gems_all', name: 'Gem Legend', desc: 'Collect all 48 gems (unlocks the Halo)', reward: 5000, check: (s) => [countGems(s) + countGems(s, true), 48] },
  { id: 'perfect', name: 'Crate Expectations', desc: 'Break every crate in a level', reward: 200, check: (s) => [Object.values(s.levels).some((v) => (v.gems || []).includes('crates')) ? 1 : 0, 1] },
  { id: 'deathless', name: 'Untouchable', desc: 'Clear a level without losing a life', reward: 300, check: (s) => [st(s, 'deathlessClears') ? 1 : 0, 1] },
  { id: 'deathless10', name: 'Flawless Ten', desc: 'Clear 10 levels without losing a life', reward: 1200, check: (s) => [st(s, 'deathlessClears'), 10] },
  { id: 'medal1', name: 'On the Clock', desc: 'Earn any Time Trial medal', reward: 200, check: (s) => [medals(s, 'any') ? 1 : 0, 1] },
  { id: 'gold1', name: 'Speed Demon', desc: 'Earn a gold Time Trial medal', reward: 500, check: (s) => [medals(s, 'gold') ? 1 : 0, 1] },
  { id: 'silver_all', name: 'Silver Streak', desc: 'Earn silver or better on all 12 trials', reward: 2500, check: (s) => [medals(s, 'silver'), 12] },
  { id: 'gold_all', name: 'Golden Paws', desc: 'Earn gold on all 12 trials (unlocks Golden fur)', reward: 5000, check: (s) => [medals(s, 'gold'), 12] },
  { id: 'run500', name: 'Jogger', desc: 'Reach 500 m in a Wild Run', reward: 200, check: (s) => [Math.max(0, ...Object.values(s.endless.best)), 500] },
  { id: 'run2000', name: 'Marathoner', desc: 'Reach 2,000 m in a Wild Run', reward: 1000, check: (s) => [Math.max(0, ...Object.values(s.endless.best)), 2000] },
  { id: 'run5000', name: 'Unstoppable', desc: 'Reach 5,000 m in a Wild Run', reward: 3000, check: (s) => [Math.max(0, ...Object.values(s.endless.best)), 5000] },
  { id: 'runall', name: 'World Tourist', desc: 'Reach 1,000 m in a Wild Run in every world', reward: 2000, check: (s) => [['jungle', 'desert', 'ice', 'lava'].filter((k) => (s.endless.best[k] || 0) >= 1000).length, 4] },
  { id: 'daily1', name: 'Daily Dasher', desc: 'Play a Daily Run', reward: 150, check: (s) => [st(s, 'dailies') ? 1 : 0, 1] },
  { id: 'daily7', name: 'Creature of Habit', desc: 'Play 7 Daily Runs', reward: 1000, check: (s) => [st(s, 'dailies'), 7] },
  { id: 'daily30', name: 'Dedicated', desc: 'Play 30 Daily Runs', reward: 4000, check: (s) => [st(s, 'dailies'), 30] },
  { id: 'apples1k', name: 'Apple a Day', desc: 'Collect 1,000 apples', reward: 200, check: (s) => [st(s, 'apples'), 1000] },
  { id: 'apples10k', name: 'Orchard Owner', desc: 'Collect 10,000 apples', reward: 1500, check: (s) => [st(s, 'apples'), 10000] },
  { id: 'apples50k', name: 'Apple Tycoon', desc: 'Collect 50,000 apples', reward: 5000, check: (s) => [st(s, 'apples'), 50000] },
  { id: 'crates500', name: 'Box Breaker', desc: 'Break 500 crates', reward: 400, check: (s) => [st(s, 'crates'), 500] },
  { id: 'crates3k', name: 'Demolition Expert', desc: 'Break 3,000 crates', reward: 2000, check: (s) => [st(s, 'crates'), 3000] },
  { id: 'booms', name: 'Kaboom', desc: 'Set off 50 BOOM or VOLT crates', reward: 400, check: (s) => [st(s, 'booms'), 50] },
  { id: 'enemies100', name: 'Pest Control', desc: 'Defeat 100 enemies', reward: 300, check: (s) => [st(s, 'enemies'), 100] },
  { id: 'enemies1k', name: 'Island Guardian', desc: 'Defeat 1,000 enemies', reward: 2500, check: (s) => [st(s, 'enemies'), 1000] },
  { id: 'stomps', name: 'Stomp Champ', desc: 'Stomp 150 enemies', reward: 600, check: (s) => [st(s, 'stomps'), 150] },
  { id: 'boomkills', name: 'Boomerang Ace', desc: 'Defeat 100 enemies with the boomerang', reward: 800, check: (s) => [st(s, 'boomKills'), 100] },
  { id: 'slams', name: 'Ground Pounder', desc: 'Defeat 40 enemies with a slam', reward: 600, check: (s) => [st(s, 'slamKills'), 40] },
  { id: 'spins', name: 'Tornado', desc: 'Spin 5,000 times', reward: 800, check: (s) => [st(s, 'spins'), 5000] },
  { id: 'powerups', name: 'Powered Up', desc: 'Collect 100 power-ups', reward: 600, check: (s) => [st(s, 'powerups'), 100] },
  { id: 'lives', name: 'Nine Lives', desc: 'Have 25 lives at once', reward: 500, check: (s) => [s.player.lives, 25] },
  { id: 'shop1', name: 'Window Shopper', desc: 'Buy something in the shop', reward: 100, check: (s) => [st(s, 'purchases') ? 1 : 0, 1] },
  { id: 'shop20', name: 'Fashionista', desc: 'Own 20 shop items', reward: 2000, check: (s) => [st(s, 'purchases'), 20] },
  { id: 'hours', name: 'Islander', desc: 'Play for 3 hours', reward: 1500, check: (s) => [Math.floor((s.playTime || 0) / 60), 180] },
  { id: 'all', name: 'Wildspin Master', desc: 'Earn every other trophy', reward: 10000, check: (s) => [s.ach.filter((a) => a !== 'all').length, ACHIEVEMENTS.length - 1] },
];

export function dailySeed(date = new Date()) {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
  return { key: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, seed: y * 10000 + m * 100 + d };
}
