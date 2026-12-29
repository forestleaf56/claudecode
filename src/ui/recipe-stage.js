// What each crafting minigame puts on the counter for a given recipe. Pure data in, plain names out: tests/recipe-stage.test.mjs
// checks every recipe, so a picture can never show an ingredient the recipe does not have.
const has = (r, id) => !!r.ingredients?.[id];
const ids = (r) => Object.keys(r.ingredients || {});

// things a knife can be shown cutting, best subject first; the value is the drawing
export const CUTS = { onion: 'onion', leek: 'leek', carrot: 'carrot', pumpkin: 'pumpkin', potato: 'potato', tomato: 'tomato', mushroom: 'mushroom', fig: 'fig', trout: 'fish', apple: 'apple', cheese: 'cheese', ham: 'ham' };
/** -> { shape, id }: what lies on the board. Bread dishes cut the loaf that the flour became. */
export function chopSubject(r) {
  if (has(r, 'flour')) return { shape: r.serve?.kind === 'roll' ? 'wrap' : 'loaf', id: 'flour' };
  const most = ids(r).filter((k) => CUTS[k]).sort((a, b) => r.ingredients[b] - r.ingredients[a] || Object.keys(CUTS).indexOf(a) - Object.keys(CUTS).indexOf(b))[0];
  return { shape: CUTS[most] || 'loaf', id: most || ids(r)[0] };
}

/** where the pieces lie on the board and where the knife may meet them: every mark crosses food, never the gap between two pieces */
export const PIECES = { row: { at: [102, 184, 266], half: 36, cuts: [86, 124, 184, 246, 284], jitter: 4 }, onion: { at: [112, 246], half: 46, cuts: [90, 132, 206, 246, 286], jitter: 6 }, whole: { at: [184], half: 118, cuts: [92, 136, 180, 224, 268], jitter: 12 } };
export const piecesOf = (shape) => (shape === 'onion' ? PIECES.onion : ['loaf', 'wrap', 'leek', 'carrot', 'pumpkin', 'fish'].includes(shape) ? PIECES.whole : PIECES.row);
export const cutMarks = (shape, rnd) => { const p = piecesOf(shape); return p.cuts.map((x) => x + (rnd() - 0.5) * p.jitter); };

// how an ingredient looks while it is being stirred: [shape, melts away]
const CHUNK = { flour: ['powder', 1], sugar: ['powder', 1], thistleSugar: ['powder', 1], cocoa: ['powder', 1], cinnamon: ['powder', 1], butter: ['cube', 1], egg: ['yolk', 1], oats: ['grain'], rice: ['grain'], chickpea: ['pea'], strawberry: ['berry'], blueberry: ['berry'], snowberry: ['berry'], hazelnut: ['nut'], pistachio: ['nut'], elderflower: ['petal'], fig: ['berry'], chili: ['ring'], tomato: ['cube'], cheese: ['cube', 1], onion: ['ring'], coconut: ['petal'], wildMushroom: ['slice'], ice: ['cube', 1], lemon: ['ring'] };
/** -> [{ id, shape, melts }]: what floats in the bowl. Liquids are the mixture itself. */
export const mixChunks = (r) => ids(r).filter((k) => CHUNK[k]).map((id) => ({ id, shape: CHUNK[id][0], melts: !!CHUNK[id][1] }));
/** dishes cooked on the stove are stirred in a pan, everything else in a bowl */
export const mixVessel = (r) => (['bowl', 'omelette'].includes(r.serve?.kind) || has(r, 'rice') ? 'pan' : 'bowl');
/** baked batters start out pale: the colour of the finished dish comes later */
export const rawBatter = (r) => ['pancake', 'waffle', 'omelette'].includes(r.serve?.kind) && !has(r, 'chili');

/** cup with a bag, glass pot with loose leaves, or a pan for poaching and mulling */
export const steepVessel = (r) => (r.serve?.kind === 'teapot' ? 'pot' : r.serve?.kind === 'cup' && !has(r, 'plum') ? 'cup' : 'pan');
/** the solid things that sit in the water */
export const steepParts = (r) => ids(r).filter((k) => !['milk', 'honey', 'sugar', 'cream'].includes(k));
export const steepHint = (r) => (has(r, 'pear') ? 'Lift the pears out when the hand reaches gold.' : steepVessel(r) === 'pan' ? 'Take it off the heat when the hand reaches gold.' : 'Lift the leaves out when the hand reaches gold.');

/** what the drink is poured into and what it is poured from */
export const pourVessel = (r) => (r.serve?.kind === 'cup' ? { into: 'mug', from: 'coffee' } : r.serve?.kind === 'parfait' ? { into: 'coupe', from: 'coffee' } : { into: 'glass', from: has(r, 'coffeeBeans') ? 'coffee' : 'jug' });
/** things already waiting in the glass or on its rim */
export const pourExtras = (r) => ({ ice: has(r, 'ice'), fizz: has(r, 'sparklingWater'), scoop: r.serve?.kind === 'parfait' || (has(r, 'cream') && r.serve?.kind === 'glass'), rim: ids(r).find((k) => ['orange', 'lemon'].includes(k)) || null, sprig: ids(r).find((k) => ['mint', 'basil', 'cherry', 'snowberry'].includes(k)) || null });

/** what goes in the milk jug, and what waits in the cup beside it */
export const steamMilk = (r) => ids(r).find((k) => ['milk', 'oatMilk', 'cream'].includes(k)) || 'milk';

// toppings: showiest first. Plain ingredients turn into what a baker makes of them.
const TOP = { strawberry: ['berry'], raspberry: ['berry'], blueberry: ['berry'], cherry: ['berry'], snowberry: ['berry'], rose: ['bloom'], lavender: ['sprig'], moonpetal: ['bloom'], honeyflower: ['bloom'], chestnut: ['nut'], pistachio: ['nut'], almond: ['nut'], hazelnut: ['nut'], darkChocolate: ['chocolate'], coffeeBeans: ['bean'], orange: ['slice'], thistleSugar: ['crystal'], ginger: ['ginger'], vanilla: ['vanilla'], chili: ['chili'], cream: ['swirl'], yogurt: ['swirl'], honey: ['drop'], egg: ['meringue'], butter: ['rosette'], sugar: ['crystal'], flour: ['crumb'] };
/** -> three { id, form } made from the recipe's own ingredients */
export const toppings = (r) => { const order = Object.keys(TOP); return ids(r).filter((k) => TOP[k]).sort((a, b) => order.indexOf(a) - order.indexOf(b)).slice(0, 3).map((id) => ({ id, form: TOP[id][0] })); };
export const DECOR_BASE = { wholeCake: 'cake', cakeSlice: 'cake', cookie: 'cookies', macaron: 'macarons', eclair: 'eclair', roll: 'roll', parfait: 'sundae', icecream: 'sundae', waffle: 'waffle', tart: 'tart' };
export const decorBase = (r) => DECOR_BASE[r.serve?.kind] || 'cake';
