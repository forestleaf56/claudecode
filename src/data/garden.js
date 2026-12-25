// Crop ids equal ingredient ids. `days` = watered days to first harvest; `regrow` = days until it fruits again (0: replant).
// Out-of-season crops refuse to sprout outdoors; conservatory planters ignore seasons.
const S = [0, 1, 2, 3];
const list = [
  // id, name, seedCost, days, yield, regrow, seasons, level, color, desc
  ['mint', 'Garden Mint', 4, 2, [3, 5], 1, [0, 1, 2], 5, '#5fae6a', 'Forgives everything. A good first friend for a nervous gardener.'],
  ['carrot', 'Crooked Carrot', 5, 3, [3, 5], 0, [0, 1, 2], 5, '#e47a2c', 'Pull gently, laugh at the shape, thank it anyway.'],
  ['strawberry', 'Porch Strawberry', 9, 3, [3, 5], 2, [0, 1], 6, '#d9343f', 'Sends out runners. Will be in the next garden by midsummer.'],
  ['tomato', 'Windowsill Tomato', 8, 4, [4, 6], 2, [1, 2], 8, '#d8432c', 'Wants a stake, a bit of string, and a compliment.'],
  ['lemon', 'Pot Lemon', 16, 5, [3, 5], 3, [1, 2], 9, '#f2cf3a', 'Odalys kept hers in a coal scuttle. It never complained.'],
  ['basil', 'Sweet Basil', 9, 3, [3, 5], 1, [1], 11, '#5a9a3e', 'Pinch the tops. It takes this as encouragement.'],
  ['blueberry', 'Hill Blueberry', 16, 5, [4, 6], 2, [1, 2], 13, '#4b5fa8', 'Slow to start, then impossible to stop.'],
  ['chamomile', 'Sleepy Chamomile', 14, 4, [3, 5], 2, [0, 1], 15, '#f1dc7a', 'Closes its petals at dusk and expects you to do the same.'],
  ['rosemary', 'Gatepost Rosemary', 14, 4, [3, 5], 2, S, 17, '#6f8f6b', 'Grows through snow out of sheer contrariness.'],
  ['raspberry', 'Bramble Raspberry', 18, 5, [4, 6], 2, [1, 2], 19, '#cf3560', 'Fair trade: fruit for scratches.'],
  ['lavender', 'Slope Lavender', 20, 5, [3, 5], 2, [1], 21, '#9279bd', 'Henrik’s bees will want visiting rights.'],
  ['pumpkin', 'Fat Pumpkin', 28, 7, [4, 7], 0, [2], 23, '#e0812b', 'You will hear it in the night, getting bigger.'],
  ['ginger', 'Knuckle Ginger', 24, 6, [4, 6], 0, [1, 2], 25, '#d3a35c', 'Nothing to see for days. All its drama is underground.'],
  ['rose', 'South Wall Rose', 38, 6, [4, 6], 3, [0, 1], 28, '#dd7c92', 'A cutting of a cutting of the one Odalys was given, long ago, by somebody.'],
  ['vanilla', 'Glasshouse Vanilla', 55, 8, [4, 6], 4, [1], 31, '#4a3123', 'Each flower opens for a single morning. Set an alarm.'],
  ['honeyflower', 'Honeyflower', 75, 9, [4, 6], 4, [1, 2], 35, '#f0a93b', 'Nobody has grown it in years. Stand close at dusk and you can hear why they should.'],
];

export const CROPS = Object.fromEntries(list.map(([id, name, seedCost, days, y, regrow, seasons, level, color, desc]) =>
  [id, { id, name, seedCost, days, yield: y, regrow, seasons, level, color, desc }]));
export const CROP_ORDER = list.map((r) => r[0]);

// Beds open in pairs or fours as the garden is cleared (12 in total; see the raisedBeds upgrade for the last six).
export const START_PLOTS = 6;

export const GARDEN_LINES = {
  plant: ['There. Tucked in.', 'Grow however you like, but do grow.', 'A small hole, a small hope.', 'Now we both wait. You are better at it.'],
  water: ['Drink up.', 'There you are. Slowly.', 'The soil goes dark and smells like the start of something.'],
  thirsty: ['The soil is dry as a sermon.', 'Somebody is drooping reproachfully.', 'A leaf taps your ankle. It would like a word about water.'],
  ready: ['Ready when you are.', 'Look at that. Look at that!', 'Heavy enough to bend the stem.'],
  wrongSeason: ['It will not come up in this weather. Neither would you.', 'Wrong season for that one outdoors. The conservatory does not keep a calendar.'],
};
