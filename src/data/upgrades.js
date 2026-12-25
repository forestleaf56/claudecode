// One level bought = one more helping of effect.per. costs[i] is the price of level i+1; gems[i] the thistledown on top.
const step = (base, ratio, n) => Array.from({ length: n }, (_, i) => { const v = base * ratio ** i; const r = v < 1000 ? 10 : v < 10000 ? 50 : 500; return Math.round(v / r) * r; });
const list = [];
const u = (id, name, cat, level, base, ratio, key, per, desc, notes, more = {}) => {
  const { gems, ...effect } = more; list.push({ id, name, cat, desc, level, costs: step(base, ratio, notes.length), gems: gems || notes.map((_, i) => [0, 0, 2, 4, 8][i]), effect: { key, per, ...effect }, notes });
};

// ---- kitchen
u('sharpKnives', 'A Decent Set of Knives', 'kitchen', 2, 90, 2.9, 'cookSpeed', 0.08, 'Quicker work at the chopping block.', ['Sharpened on the back step.', 'Sharpened by someone who knows how.', 'They cut tomatoes by reputation.', 'Bram borrowed one. He gave it back with a bow.'], { station: 'prep' });
u('burrGrinder', 'The Burr Grinder', 'kitchen', 3, 130, 2.9, 'cookSpeed', 0.08, 'Quicker coffee.', ['No more lumps.', 'No more swearing.', 'It purrs. Marmalade is jealous.', 'Ground so evenly that Ferris would like a photograph of it.'], { station: 'espresso' });
u('copperKettle', 'Copper Bottoms', 'kitchen', 3, 120, 2.9, 'cookSpeed', 0.08, 'The kettle boils sooner.', ['Scrubbed until it blushed.', 'Thicker base, shorter wait.', 'It boils even if you watch it.', 'It boils when it hears you on the stairs.'], { station: 'kettle' });
u('ovenStones', 'Oven Stones', 'kitchen', 5, 220, 2.8, 'cookSpeed', 0.08, 'Bakes finish sooner.', ['Steady heat.', 'Steadier heat.', 'Greta put her hand in, and nodded.', 'Heat like a good argument: warm, even, and hard to leave.'], { station: 'oven' });
u('coldDrawers', 'Straw-Packed Drawers', 'kitchen', 6, 240, 2.8, 'cookSpeed', 0.1, 'Quicker cold drinks.', ['The ice lasts until noon.', 'The ice lasts until Tuesday.', 'Cosmo has asked to live in it.'], { station: 'coldbar' });
u('mixerGears', 'Second-Hand Gears', 'kitchen', 8, 380, 2.7, 'cookSpeed', 0.1, 'The mixer turns faster.', ['Fitted by Fitz. Bolted down by Bram.', 'Third gear. There was no third gear before.', 'Whips cream before the cream can object.'], { station: 'mixer' });
u('stoveVents', 'Better Draught', 'kitchen', 10, 520, 2.7, 'cookSpeed', 0.1, 'The stove burns hotter.', ['Swept the chimney. Found a shoe.', 'Swept it again. Found the other one.', 'It roars politely.'], { station: 'stove' });
u('iceHouse', 'The Old Ice House', 'kitchen', 14, 1100, 2.6, 'cookSpeed', 0.1, 'Ice cream churns faster.', ['Dug out from under the ivy.', 'A door that shuts, and a lamp.', 'Winter lives here now, by arrangement.'], { station: 'icecream' });
u('ovenTimer', 'A Very Loud Timer', 'kitchen', 4, 180, 3, 'burnGuard', 3, 'Food waits longer before it burns.', ['Tick, tick, DING.', 'It clears its throat first now.', 'Fitz has added a second bell, in case you ignore the first one.']);
u('recipeBox', 'The Recipe Box', 'kitchen', 5, 300, 2.6, 'menuSlots', 1, 'Room for another dish on the menu.', ['A longer chalkboard.', 'Smaller handwriting.', 'A second column.', 'Noor has devised an index.', 'It folds out. It just keeps folding out.']);
u('marginNotes', 'Notes in the Margin', 'kitchen', 9, 700, 2.5, 'quality', 0.03, 'Everything comes out a little better.', ['"Salt earlier."', '"Butter later."', '"Taste it, you coward."', '"There. Now do that again."', '"I couldn’t have done it better. I could have done it louder."'], { gems: [0, 1, 2, 3, 5] });
u('tastingSpoon', 'The Tasting Spoon', 'kitchen', 11, 900, 2.6, 'masteryXp', 0.1, 'Recipes are mastered faster.', ['Long handle, honest face.', 'It has opinions now.', 'You have stopped measuring.', 'You hear the salt landing.']);
u('larder', 'Shelves Under the Stairs', 'kitchen', 2, 80, 2.7, 'pantry', 20, 'More room in the pantry.', ['Moved the mop.', 'Moved the spiders. They were good about it.', 'Moved a wall.', 'Found a cellar.', 'Found that the cellar has a cellar.']);
u('cakeDome', 'The Glass Domes', 'kitchen', 6, 650, 1, 'displayCase', 1, 'Bakes can be made ahead, and kept on display.', ['Nobody has ever walked past a cake beneath a glass dome.']);

// ---- service
u('goodShoes', 'Sensible Shoes', 'service', 2, 100, 3, 'moveSpeed', 0.06, 'You walk faster.', ['Laced properly, for once.', 'Resoled.', 'Resoled by a man who whistles.', 'You no longer hear your own feet. Neither does anybody else. Sorry, Otis.']);
u('bigTray', 'The Big Tray', 'service', 5, 420, 4.2, 'carry', 1, 'Carry one more dish at a time.', ['Two hands, one tray, three plates.', 'One hand. Show-off.', 'Dot has saluted you.']);
u('seatPads', 'Seat Pads', 'service', 4, 200, 2.6, 'patience', 0.05, 'Customers wait more happily.', ['Hazel had some wool left over.', 'Hazel had some more wool left over.', 'Someone fell asleep waiting. They left a tip.', 'There is a waiting list to wait.', 'Nobody has looked at a clock in here since spring.']);
u('tipJar', 'The Honest Jar', 'service', 7, 480, 2.8, 'tips', 0.05, 'Better tips.', ['It says TIPS on it.', 'It says THANK YOU on it.', 'It has a small painted duck on it.', 'It says nothing on it. It does not need to.']);
u('queueBench', 'A Bench for the Queue', 'service', 8, 600, 3, 'queue', 2, 'More people will wait outside.', ['It seats two, or three friends.', 'With a roof.', 'With a roof, a blanket and a book from Noor.']);
u('aprons', 'Matching Aprons', 'service', 9, 800, 2.7, 'staffSpeed', 0.05, 'Staff work faster.', ['Two pockets.', 'Four pockets.', 'A pocket for the pencil.', 'Names on the front. Milo had his blessed.']);
u('staffRoom', 'The Room Behind the Kitchen', 'service', 7, 900, 2.9, 'staffSlots', 1, 'Room for another member of staff.', ['A hook, a mug, a chair.', 'Another hook, mug, chair.', 'A sofa! Nell called it first.', 'A kettle of their own. Morale is indecent.', 'A window. They look out at you, working.']);
u('trainingDays', 'Slow Mornings', 'service', 12, 1500, 2.7, 'staffXp', 0.15, 'Staff learn faster.', ['An hour before opening, just to practise.', 'Greta said "better" to someone.', 'Greta said "good" to someone. They have framed the spoon.']);

// ---- garden
u('raisedBeds', 'Raised Beds', 'garden', 7, 500, 3, 'plots', 2, 'Two more garden plots.', ['Old scaffold boards, good soil.', 'The nettle has been relocated, with full honours.', 'All twelve beds. She would whistle.']);
u('compost', 'The Heap', 'garden', 8, 420, 2.6, 'gardenGrowth', 0.1, 'Crops grow faster.', ['Tea leaves, eggshells, regrets.', 'It steams.', 'Mr Crane took his hat off to it.', 'You could grow a chair.']);
u('gardenBaskets', 'Deeper Baskets', 'garden', 10, 700, 2.6, 'gardenYield', 0.1, 'Bigger harvests.', ['Willow.', 'Wider willow.', 'You check under the leaves now.', 'You check under the leaves under the leaves.']);
u('rainBarrels', 'Rain Barrels', 'garden', 15, 4800, 1, 'autoWater', 1, 'The beds water themselves every morning.', ['Eleven barrels, forty feet of pipe, and one very proud Fitz.']);

// ---- comfort
u('beeswax', 'Beeswax and Elbow', 'comfort', 6, 260, 2.8, 'cleanliness', 0.15, 'The café stays clean for longer.', ['It smells of honey and Sunday.', 'Crumbs slide off, apologising.', 'You can see the ceiling in the tables.']);
u('freshFlowers', 'Fresh Flowers', 'comfort', 4, 160, 2.7, 'cozy', 10, 'A cosier café.', ['One jar.', 'One on every table.', 'And one on the till.', 'And one for the ceiling, somehow.', 'Henrik’s bees have asked to be given a key.']);
u('porchLight', 'The Porch Light', 'comfort', 11, 1200, 3, 'lateHours', 30, 'Stay open half an hour later.', ['A bulb and a moth.', 'A better bulb. Several moths.', 'Tobias has given it a number.']);
u('guestBook', 'The Guest Book', 'comfort', 13, 1600, 2.6, 'hearts', 0.06, 'Friendships grow faster.', ['Somebody has drawn a duck.', 'Somebody has corrected the duck.', 'You know people by their handwriting.', 'There are two volumes. Noor has catalogued them.']);

// ---- business
u('priceCards', 'Hand-Lettered Prices', 'business', 10, 1000, 2.6, 'price', 0.03, 'Dishes sell for more.', ['Curlier numbers.', 'Tiny drawings of each dish.', 'Jasper wrote the descriptions. Noor cut them by half.', 'Gold ink.', 'No prices at all, just a small nod. Terrifying. Effective.'], { gems: [0, 1, 2, 3, 5] });
u('bulkOrders', 'A Word with Lenka', 'business', 9, 850, 2.6, 'ingredientCost', -0.04, 'Cheaper ingredients.', ['The neighbour price.', 'The good neighbour price.', 'The "don’t tell Marisol" price.', 'The "Marisol told me what you’re paying" price.', 'She clutched something. You clutched something. It was beautiful.']);
u('signpost', 'Finger-Posts', 'business', 12, 1400, 2.6, 'customers', 0.03, 'More people find you.', ['One at the crossroads.', 'One at Upper Sallow.', 'One that says "You have gone too far."', 'One in the bog, by popular request.', 'You are printed on the map. The dragon has moved over.'], { gems: [0, 1, 2, 3, 5] });
u('foragersBasket', 'Marisol’s Other Blanket', 'business', 18, 3200, 2.6, 'rareStock', 2, 'More rare ingredients each day.', ['Things from the hedge.', 'Things from up the cliff.', 'Things she will only show you if you close the door first.']);
u('ledger', 'The Good Ledger', 'business', 16, 2600, 2.5, 'xp', 0.04, 'More experience.', ['You write down what went right.', 'And what went wrong.', 'And, at the back, who laughed.', 'You have started a second volume.']);
u('luckyTin', 'The Lucky Tin', 'business', 14, 2000, 2.8, 'gemChance', 0.1, 'Find more thistledown.', ['Milo has blessed it.', 'Milo has blessed it on a Thursday.', 'It rattles when it’s empty.']);
u('thriftWindow', 'The Thrift Window', 'business', 7, 350, 3, 'sellPrice', 0.1, 'Old furniture sells for more.', ['A polish and a ribbon.', 'Every chair gets a short biography.']);
u('gildedSign', 'Gold Leaf on Both Words', 'business', 50, 60000, 1, 'customers', 0.1, 'Thistle. Ampersand. Crumb. All of it, shining.', ['Wren did it at dawn. She used up the last of the buttercup yellow first, underneath, so it would be there.'], { gems: [25] });

export const UPGRADES = Object.fromEntries(list.map((x) => [x.id, x]));
export const UPGRADE_ORDER = list.map((x) => x.id);
