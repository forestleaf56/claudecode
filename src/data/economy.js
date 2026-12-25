// Shared balance constants and vocabularies. Pure data: safe to import anywhere.
// The reasoning behind the numbers is in README.md; `node src/data/validate.mjs --economy` prints the model.

export const SEASON_DAYS = 14;               // time.day counts up forever from 1; dayOfSeason = (day-1) % 14 + 1
export const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'];
export const YEAR_DAYS = SEASON_DAYS * 4;

export const START = {
  money: 350, gems: 3,
  pantry: { coffeeBeans: 12, milk: 10, blackTea: 10, sugar: 10, flour: 6, butter: 8, oats: 6, honey: 4 },
  stations: ['espresso', 'kettle', 'prep'],
};

// First player level at which each cooking station can be bought (kitchen recipes respect this).
export const STATION_LEVEL = { espresso: 1, kettle: 1, prep: 1, oven: 2, coldbar: 4, mixer: 6, stove: 8, icecream: 12 };

// Zones are bought once the level is reached. `hall` is open from the start.
export const ZONE_UNLOCKS = {
  hall: { id: 'hall', name: 'The Main Room', level: 1, cost: 0, desc: 'Four walls, one stubborn door, and a floor that has opinions about where you step.' },
  garden: { id: 'garden', name: 'The Kitchen Garden', level: 5, cost: 900, desc: 'Twelve beds under a duvet of bindweed. Odalys grew everything here except patience.' },
  terrace: { id: 'terrace', name: 'The Terrace', level: 9, cost: 4200, desc: 'Sun until six, gossip until eight. Currently seats three crates and a very territorial nettle.' },
  conservatory: { id: 'conservatory', name: 'The Conservatory', level: 16, cost: 15000, desc: 'Boarded up since the Wet Spring. Something in there has been blooming all the same.' },
};

// Menu slots by level, before upgrades.
export const menuSlots = (level) => 5 + Math.floor(level / 3);

// Friendship: total points needed to hold N hearts (index = hearts, 0..10).
export const HEART_POINTS = [0, 15, 40, 80, 130, 190, 260, 340, 430, 530, 650];
export const HEART_GAINS = { serve: 3, servePerfect: 5, lovedTag: 2, favorite: 6, dislikedTag: -2, talk: 2, gift: 6, giftLoved: 12, waitedTooLong: -4 };

// Recipe mastery: xp total for each star (index = stars). One serve = 1, a perfect serve = 2.
export const MASTERY_XP = [0, 10, 30, 70, 140, 250];
export const MASTERY_PRICE = 0.04;           // +4% price per mastery star

// XP for serving a dish of tier t, before quality (x0.7 .. x1.4) and bonuses.
export const xpForServe = (tier) => 3 + tier * 3;

// Footfall per open day before upgrades: grows with level, rating (0..5) and cozy.
export const customersPerDay = (level, stars = 3) => Math.round((7 + level * 0.85) * (0.7 + stars * 0.12));
export const ITEMS_PER_CUSTOMER = 1.45;

// Day clock, minutes from midnight.
export const HOURS = { wake: 6 * 60, open: 8 * 60, close: 18 * 60, lastCall: 19 * 60, bedtime: 23 * 60 };

// Every effect used by upgrades, projects, staff traits, festivals and events.
// mult: 0.1 means +10% (sum all sources, then multiply by 1 + sum). add: plain addition. flag: any value > 0 turns it on.
export const EFFECTS = {
  cookSpeed: { mode: 'mult', text: 'Cooking speed' },
  quality: { mode: 'mult', text: 'Dish quality' },
  price: { mode: 'mult', text: 'Menu prices' },
  tips: { mode: 'mult', text: 'Tips' },
  patience: { mode: 'mult', text: 'Customer patience' },
  customers: { mode: 'mult', text: 'Customers per day' },
  ingredientCost: { mode: 'mult', text: 'Market prices' },
  xp: { mode: 'mult', text: 'Experience' },
  hearts: { mode: 'mult', text: 'Friendship gain' },
  moveSpeed: { mode: 'mult', text: 'Walking speed' },
  staffSpeed: { mode: 'mult', text: 'Staff speed' },
  staffXp: { mode: 'mult', text: 'Staff training' },
  wages: { mode: 'mult', text: 'Wages' },
  gardenGrowth: { mode: 'mult', text: 'Crop growth' },
  gardenYield: { mode: 'mult', text: 'Harvest size' },
  gemChance: { mode: 'mult', text: 'Thistledown finds' },
  masteryXp: { mode: 'mult', text: 'Recipe mastery' },
  cleanliness: { mode: 'mult', text: 'How long things stay clean' },
  sellPrice: { mode: 'mult', text: 'Furniture resale' },
  cozy: { mode: 'add', text: 'Cosiness' },
  pantry: { mode: 'add', text: 'Pantry space' },
  carry: { mode: 'add', text: 'Dishes carried at once' },
  menuSlots: { mode: 'add', text: 'Menu slots' },
  queue: { mode: 'add', text: 'Queue length' },
  plots: { mode: 'add', text: 'Garden plots' },
  staffSlots: { mode: 'add', text: 'Staff places' },
  dailyMoney: { mode: 'add', text: 'Money each morning' },
  rareStock: { mode: 'add', text: 'Rare market stock' },
  lateHours: { mode: 'add', text: 'Minutes open later' },
  burnGuard: { mode: 'add', text: 'Seconds before food burns' },
  autoWater: { mode: 'flag', text: 'Beds water themselves' },
  hints: { mode: 'flag', text: 'Clearer experiment hints' },
  displayCase: { mode: 'flag', text: 'Bakes can be made ahead' },
};
