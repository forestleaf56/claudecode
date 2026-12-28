// Pure data (no three / DOM import) so the headless sim can load it.
//
// ITEMS[type] = { name, cat, size:[w,d] (metres = grid cells at rot 0), price, cozy, desc, unlock:{level}, styles:[{id,name,colors:[..]}],
//   station, tier, speed, slots     – working stations (speed multiplies cooking speed, slots = dishes at once)
//   base                            – type of tier 1 in an upgrade family (espresso2.base === 'espresso'), next = next tier type
//   seats  : number of people that can SIT on the item itself (chairs, sofas, picnic table)
//   places : number of diners a TABLE serves (chairs stand on neighbouring cells)
//   surface: number of dishes that fit on top
//   wall   : true -> hangs on the north/west wall. Model origin = point on the wall plane at floor height, model grows to +z; blocks no floor cell
//   hang   : true -> hangs from the ceiling beam; blocks no floor cell
//   walkable: true -> rugs, blocks nothing
//   outdoor: true -> looks at home on terrace/garden (works indoors too)
//   season : 0..3 festival stock, only sold in that season (spring, summer, autumn, winter)
//   h      : height in metres (tooltips, bubbles)
//   anchors: { work:{x,z,rot}, queue:{x,z,rot}, seat:[{x,y,z,rot}], surface:[{x,y,z}] } local, metres, rot in radians (0 = facing +z)
// }
// The default style is styles[0]. colors: [main, second, accent].
const S = (id, name, ...colors) => ({ id, name, colors });
export const WOOD = { honey: '#f4d29c', walnut: '#875138', cherry: '#a94d35', birch: '#fbeed6', driftwood: '#c9b99e', ebony: '#5f3f3e' };
export const PAINT = { cream: '#f3e3c2', teal: '#3f9a92', rose: '#d98b86', sage: '#94ae78', navy: '#41608a', mustard: '#e0ab3f', brick: '#b9513d', plum: '#80506f', sky: '#86bccb' };
const woods = [S('honey', 'Worn ash', WOOD.honey, PAINT.teal, PAINT.mustard), S('walnut', 'Walnut', WOOD.walnut, PAINT.brick, PAINT.cream), S('birch', 'Pale birch', WOOD.birch, PAINT.sage, PAINT.rose), S('cherry', 'Cherry', WOOD.cherry, PAINT.navy, PAINT.mustard), S('ebony', 'Smoked oak', WOOD.ebony, PAINT.plum, PAINT.cream)];
const painted = [S('teal', 'Verdigris', PAINT.teal, WOOD.honey, PAINT.mustard), S('cream', 'Clotted cream', PAINT.cream, WOOD.walnut, PAINT.brick), S('rose', 'Dusty rose', PAINT.rose, WOOD.birch, PAINT.teal), S('sage', 'Sage', PAINT.sage, WOOD.honey, PAINT.cream), S('navy', 'Harbour blue', PAINT.navy, WOOD.honey, PAINT.mustard), S('brick', 'Paprika', PAINT.brick, WOOD.walnut, PAINT.cream)];
const cabinet = [S('honey', 'Walnut and ash', WOOD.walnut, WOOD.honey, PAINT.teal), ...painted.slice(0, 5), S('walnut', 'Smoked oak', WOOD.ebony, WOOD.honey, PAINT.brick)];
const both = [...woods.slice(0, 4), ...painted.slice(0, 5)];
// pieces that read as one dark mass against the floor: counters (pale top), chairs, case furniture, curios
const dk = S('honey', 'Old walnut', WOOD.walnut, PAINT.teal, PAINT.mustard), counters = [S('honey', 'Walnut and ash', WOOD.walnut, WOOD.honey, PAINT.mustard), S('walnut', 'Smoked oak', WOOD.ebony, WOOD.honey, PAINT.cream), ...both.slice(2)];
const smoked = S('walnut', 'Smoked oak', WOOD.ebony, PAINT.brick, PAINT.cream), oldWoods = [dk, smoked, ...woods.slice(2, 4)], oldBoth = [...oldWoods, ...painted.slice(0, 5)];
const sofa = [S('teal', 'Verdigris', PAINT.teal, WOOD.walnut, PAINT.mustard), S('brick', 'Paprika', PAINT.brick, WOOD.walnut, PAINT.cream), S('rose', 'Dusty rose', PAINT.rose, WOOD.honey, PAINT.cream), S('sage', 'Sage', PAINT.sage, WOOD.honey, PAINT.rose), S('mustard', 'Mustard', PAINT.mustard, WOOD.walnut, PAINT.teal), S('plum', 'Damson', PAINT.plum, WOOD.ebony, PAINT.mustard), S('cream', 'Clotted cream', PAINT.cream, WOOD.walnut, PAINT.rose)];
/** same styles, another one first: the first is only what the shop shows, saved items carry their own style id */
const lead = (id, l) => [l.find((q) => q.id === id), ...l.filter((q) => q.id !== id)];
const shade = [S('cream', 'Parchment', '#ffe7b5', WOOD.walnut, '#c8963c'), S('rose', 'Rosehip', '#f3a494', WOOD.walnut, '#c8963c'), S('teal', 'Lagoon', '#7fc7b8', WOOD.honey, '#c8963c'), S('mustard', 'Sunflower', '#f6c254', WOOD.ebony, '#c06a40')];
const pots = [S('terracotta', 'Terracotta', '#c9663f', '#efd9ab', '#8a4a32'), S('teal', 'Verdigris', '#2f9c8f', '#f0d9a8', '#c9593f'), S('cream', 'Glazed cream', '#f1dfbb', '#4e7da0', '#b9513d'), S('navy', 'Inkwell', '#3d5c86', '#f3e3c2', '#e0ab3f'), S('rose', 'Rose glaze', '#d98b86', '#fbeed5', '#80506f')];
const iron = [S('verdigris', 'Verdigris', '#3b8279', '#efe6d4', '#d9a441'), S('ink', 'Ink black', '#4b4350', '#efe6d4', '#c9663f'), S('ivory', 'Ivory', '#efe2c6', '#e6b9a8', '#3f9a92'), S('rust', 'Red oxide', '#a94e3a', '#efe6d4', '#e0ab3f')];
const rugs = [S('brick', 'Madder', '#a8433a', '#efd6a0', '#2f7f7a'), S('teal', 'Lagoon', '#2f827c', '#f1ddb0', '#c8593f'), S('navy', 'Midnight', '#3a5480', '#f0dcb4', '#d9a13d'), S('sage', 'Meadow', '#7f9d62', '#f5e7c4', '#c8705c'), S('rose', 'Rosewater', '#cf837b', '#f8e9ce', '#7d4c66')];

const W = (z = 0.95, rot = Math.PI) => ({ x: 0, z, rot });
const work = { work: W() };
const PI = Math.PI;
export const ITEMS = {};
const add = (type, name, cat, size, price, level, cozy, desc, extra = {}) => { ITEMS[type] = { name, cat, size, price, unlock: { level }, cozy, ...extra, desc }; };
/** station family: tiers = [[name, price, level, cozy, desc, size?], ...] */
const family = (id, h, tiers, extra = {}) => tiers.forEach(([name, price, level, cozy, desc, size = [1, 1]], i) => add(i ? id + (i + 1) : id, name, 'station', size, price, level, cozy, desc,
  { station: id, tier: i + 1, base: id, ...(tiers[i + 1] ? { next: id + (i + 2) } : {}), speed: [1, 1.3, 1.7][i], slots: [1, 2, 3][i], h, styles: cabinet, anchors: work, ...extra }));

// ---- stations ----
family('espresso', 1.6, [['Pip Lever Machine', 180, 1, 2, 'A single lever, a lot of heart, and a gauge that wobbles when it is happy.'], ['Copperbelly Two-Group', 1400, 6, 7, 'Two groups, warm cups on top and copper pipes polished every morning.'], ['The Grand Aquilina', 6800, 15, 18, 'A winged brass showpiece. Regulars go quiet when it starts to purr.', [2, 1]]]);
family('kettle', 1.55, [['Little Flame Kettle', 90, 1, 2, 'An enamel kettle over a blue flame. Whistles in tune, mostly.'], ['Twin Kettle Range', 950, 5, 6, 'Two spouts, two flames and a rack of tea tins.'], ['Samovar of Many Winters', 4600, 13, 16, 'A towering tea urn that has never once been allowed to go cold.']]);
family('coldbar', 1.6, [['Ice Tub & Shaker', 160, 2, 2, 'A tub of chipped ice, fruit syrups and one very dented shaker.'], ['Tiled Cold Bar', 1250, 7, 7, 'Drink dispensers with brass taps, and a trough of cracked ice.'], ['Glacier Fountain Bar', 5400, 14, 15, 'Three fountains, frosted glass and syrups in every colour of July.', [2, 1]]]);
family('oven', 1.9, [['Brick Belly Oven', 240, 1, 4, 'Small, sooty and stubbornly good at bread.'], ['Enamel Range Oven', 1700, 6, 8, 'Two glowing windows and a rail for the tea towels.'], ['Hearthstone Double Oven', 7600, 16, 20, 'Domed brickwork, twin fires, and room for a feast.', [2, 1]]]);
family('stove', 1.6, [['Two-Ring Stove', 200, 2, 2, 'A pot, a pan and a bit of patience.'], ['Farmhouse Stove', 1500, 7, 7, 'Four rings under a hanging row of copper pans.'], ['Chef Hood Range', 6400, 15, 16, 'A grand canopy, six rings and the smell of every good Sunday.', [2, 1]]]);
family('prep', 1.45, [['Chopping Block', 80, 1, 2, 'An honest block with an honest knife.'], ['Baker\'s Bench', 780, 5, 6, 'Marble slab, rolling pin and flour in places you will find next week.'], ['Master Prep Island', 3900, 12, 13, 'Drawers for everything and a rack of herbs within reach.', [2, 1]]]);
family('mixer', 1.55, [['Crank Mixing Bowl', 140, 2, 2, 'A big bowl and a hand crank. Good for the arms.'], ['Dollop Stand Mixer', 1150, 6, 6, 'Rounded, cheerful and never misses a lump.'], ['Twin Dollop Deluxe', 4800, 14, 14, 'Two bowls spinning at once. Mesmerising.', [2, 1]]]);
family('icecream', 1.7, [['Churn Bucket', 220, 3, 3, 'Ice, salt, cream and a good long song.'], ['Three Scoop Parlour', 1600, 8, 8, 'Three tubs under a striped awning.'], ['Rainbow Gelato Cart', 6200, 15, 18, 'Eight flavours beneath a scalloped canopy. Children sense it from afar.', [2, 1]]]);
const reg = { work: { x: 0, z: -0.95, rot: 0 }, queue: { x: 0, z: 1.05, rot: PI } };
family('register', 1.45, [['Dented Till', 60, 1, 1, 'The drawer sticks. Give it a friendly thump.'], ['Brass Register', 1100, 6, 7, 'Rings like a tiny chapel with every sale.'], ['Peacock Register', 5200, 14, 17, 'Enamel feathers, gold keys and a most satisfying bell.']], { anchors: reg });
family('display', 1.45, [['Cake Stand Counter', 110, 1, 3, 'Glass domes keep the crumbs in and the gazes out.'], ['Curved Pastry Case', 1300, 5, 9, 'Two lit shelves of temptation.', [2, 1]], ['Patisserie Theatre', 5900, 13, 20, 'Three tiers, brass trim and a spotlight for the star cake.', [2, 1]]], { surface: 6, anchors: reg });
family('sink', 1.5, [['Stone Trough Sink', 70, 1, 1, 'Cold water and a brush with opinions.'], ['Farmhouse Sink', 850, 5, 5, 'A deep apron sink with a swan-neck tap and a plate rack.', [2, 1]]]);
family('pantry', 2.1, [['Pantry Shelf', 90, 1, 2, 'Sacks below, jars above, onions wherever they fit.'], ['Larder Cupboard', 980, 5, 7, 'Mesh doors, cool shelves and a string of garlic.'], ['Grand Larder', 4400, 12, 15, 'Rows and rows of jars, with a ladder to reach the good jam.', [2, 1]]]);

// ---- counters ----
const top = (n, y = 0.95, dx = 0.5) => ({ surface: n, h: y, anchors: { work: W(), surface: Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * dx, y, z: 0 })) } });
add('counter', 'Plank Counter', 'counter', [1, 1], 45, 1, 1, 'Sturdy, scrubbed and just the right height for leaning on.', { styles: counters, ...top(2) });
add('counter_long', 'Long Counter', 'counter', [2, 1], 85, 1, 2, 'Two metres of elbow room.', { styles: counters, ...top(4, 0.95, 0.48) });
add('counter_panel', 'Panelled Counter', 'counter', [1, 1], 160, 4, 3, 'Raised panels and a rounded lip.', { styles: [...lead('sage', painted), ...woods.slice(0, 2)], ...top(2) });
add('counter_tile', 'Tiled Counter', 'counter', [1, 1], 240, 6, 4, 'Hand-glazed tiles, no two quite the same.', { styles: painted, ...top(2) });
add('counter_marble', 'Marble Counter', 'counter', [1, 1], 420, 9, 6, 'Cool stone on a painted base. Pastry adores it.', { styles: lead('cream', painted), ...top(2) });
add('counter_corner', 'Corner Counter', 'counter', [1, 1], 95, 3, 2, 'Turns a row of counters into a proper bar.', { styles: counters, ...top(1) });
add('counter_bar', 'Cooper\'s Bar', 'counter', [2, 1], 560, 8, 7, 'Built around two old barrels. Smells faintly of apples.', { styles: woods, ...top(4, 0.95, 0.48) });
add('counter_open', 'Open Shelf Counter', 'counter', [1, 1], 190, 5, 4, 'Shows off your bowls and hides nothing.', { styles: counters, ...top(2) });

// ---- tables ----
const table = (n, r, y = 0.72) => ({ places: n, surface: n, h: y, anchors: { surface: n === 1 ? [{ x: 0, y, z: 0 }] : n === 2 ? [{ x: 0, y, z: r }, { x: 0, y, z: -r }] : Array.from({ length: n }, (_, i) => ({ x: Math.sin(i * PI * 2 / n) * r, y, z: Math.cos(i * PI * 2 / n) * r })) } });
const long = (n, y = 0.72) => ({ places: n, surface: n, h: y, anchors: { surface: Array.from({ length: n }, (_, i) => ({ x: (Math.floor(i / 2) - (n / 2 - 1) / 2) * (n > 4 ? 0.9 : 0.95), y, z: i % 2 ? -0.24 : 0.24 })) } });
add('table_stump', 'Tree Slice Table', 'table', [1, 1], 40, 1, 2, 'Count the rings while your tea cools.', { styles: [S('oak', 'Oak', '#dcae6c', '#8a6242'), S('birch', 'Birch', '#efdcb4', '#d9d0bd'), S('cherry', 'Cherry', '#c77f55', '#6a4335')], ...table(2, 0.2) });
add('table_square', 'Scrubbed Square Table', 'table', [1, 1], 55, 1, 1, 'Four legs, four elbows, one candle.', { styles: both, ...table(4, 0.27) });
add('table_round', 'Pedestal Round Table', 'table', [1, 1], 90, 2, 2, 'A turned pedestal with lion-ish feet.', { styles: both, ...table(4, 0.27) });
add('table_bistro', 'Bistro Table', 'table', [1, 1], 130, 3, 3, 'Curled iron legs and a marble top for two.', { styles: iron, ...table(2, 0.2) });
add('table_low', 'Low Tea Table', 'table', [1, 1], 150, 4, 4, 'For floor cushions and long conversations.', { styles: woods, ...table(2, 0.24, 0.4) });
add('table_barrel', 'Barrel Table', 'table', [1, 1], 120, 3, 3, 'Once held cider. Now holds court.', { styles: woods, ...table(2, 0.2, 0.85) });
add('table_lace', 'Tablecloth Table', 'table', [1, 1], 260, 6, 6, 'A cloth that falls in proper folds, edged with lace.', { styles: [S('check', 'Red gingham', '#c4473c', '#fbf0da', '#f3e3c2'), S('teal', 'Teal gingham', '#2f8f86', '#fbf0da', '#f3e3c2'), S('mustard', 'Mustard gingham', '#d99a2e', '#fff4db', '#f3e3c2'), S('plum', 'Damson gingham', '#80506f', '#fbeee2', '#f3e3c2')], ...table(4, 0.26) });
add('table_mosaic', 'Mosaic Table', 'table', [1, 1], 380, 8, 7, 'Broken plates, put back together better.', { styles: iron, ...table(4, 0.26) });
add('table_long', 'Trestle Table', 'table', [2, 1], 170, 3, 3, 'Seats four, or two and a very large map.', { styles: both, ...long(4) });
add('table_farm', 'Farmhouse Feast Table', 'table', [3, 1], 480, 7, 8, 'Six people, one loaf, no hurry.', { styles: woods, ...long(6) });
add('table_marble', 'Salon Table', 'table', [2, 1], 900, 11, 11, 'Fluted legs, brass feet and a slab of rose marble.', { styles: lead('cream', painted), ...long(4) });
add('table_window', 'Window Bar', 'table', [2, 1], 210, 4, 4, 'A tall narrow bar for watching the street go by.', { styles: woods, places: 2, surface: 2, h: 0.95, anchors: { surface: [{ x: -0.48, y: 0.95, z: 0 }, { x: 0.48, y: 0.95, z: 0 }] } });

// ---- seats ----
const sit = (n = 1, y = 0.45, z = 0.02) => ({ seats: n, anchors: { seat: Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * 0.82, y, z, rot: 0 })) } });
add('stool_square', 'Joiner\'s Stool', 'seat', [1, 1], 20, 1, 1, 'Four splayed legs and a seat cut from one plank.', { styles: both, h: 0.46, ...sit() });
add('stool_round', 'Milking Stool', 'seat', [1, 1], 25, 1, 1, 'Three legs never wobble.', { styles: both, h: 0.46, ...sit() });
add('stool_bar', 'Bar Stool', 'seat', [1, 1], 60, 3, 2, 'High perch with a padded top and a brass foot ring.', { styles: lead('brick', sofa), h: 0.7, ...sit(1, 0.68) });
add('chair_ladder', 'Ladderback Chair', 'seat', [1, 1], 45, 1, 2, 'Woven seat, gently curved rungs.', { styles: oldBoth, h: 1.05, ...sit() });
add('chair_spindle', 'Spindle Chair', 'seat', [1, 1], 70, 2, 2, 'A fan of turned spindles under a steamed bow.', { styles: oldBoth, h: 1.05, ...sit() });
add('chair_bistro', 'Bentwood Chair', 'seat', [1, 1], 95, 3, 3, 'Loops of steam-bent beech.', { styles: oldWoods, h: 1.0, ...sit() });
add('chair_heart', 'Heartback Chair', 'seat', [1, 1], 110, 4, 4, 'Someone carved a heart in it. Nobody admits who.', { styles: [...lead('rose', painted), ...woods.slice(0, 1)], h: 1.05, ...sit() });
add('chair_cushion', 'Tied Cushion Chair', 'seat', [1, 1], 140, 5, 4, 'A buttoned cushion with proper bows.', { styles: lead('rose', sofa), h: 1.0, ...sit(1, 0.5) });
add('chair_garden', 'Curlicue Garden Chair', 'seat', [1, 1], 120, 4, 3, 'Wrought iron with leaves in its back.', { styles: iron, h: 1.0, outdoor: true, ...sit() });
add('pouf', 'Tufted Pouf', 'seat', [1, 1], 85, 3, 3, 'Half seat, half pudding.', { styles: lead('mustard', sofa), h: 0.45, ...sit(1, 0.42, 0) });
add('floor_cushion', 'Floor Cushions', 'seat', [1, 1], 65, 4, 3, 'A squashy stack for low tables.', { styles: lead('plum', sofa), h: 0.25, ...sit(1, 0.22, 0) });
add('rocking_chair', 'Rocking Chair', 'seat', [1, 1], 320, 7, 7, 'Creaks in three-quarter time.', { styles: oldBoth, h: 1.15, ...sit() });
add('armchair_wing', 'Wingback Armchair', 'seat', [1, 1], 420, 6, 8, 'Tall wings keep out draughts and small talk.', { styles: lead('mustard', sofa), h: 1.2, ...sit(1, 0.47, 0.06) });
add('armchair_tub', 'Tub Armchair', 'seat', [1, 1], 360, 5, 7, 'Round, plush and difficult to leave.', { styles: lead('sage', sofa), h: 0.9, ...sit(1, 0.46, 0.08) });
add('sofa_two', 'Cottage Sofa', 'seat', [2, 1], 680, 7, 11, 'Two seats and a population of cushions.', { styles: lead('cream', sofa), h: 0.95, ...sit(2, 0.47, 0.08) });
add('sofa_button', 'Buttoned Settee', 'seat', [2, 1], 1500, 12, 18, 'Rolled arms, deep buttons, secrets down the back.', { styles: lead('rose', sofa), h: 1.0, ...sit(2, 0.47, 0.08) });
add('chaise', 'Swooning Chaise', 'seat', [2, 1], 1250, 11, 15, 'For poets and people pretending to be.', { styles: lead('plum', sofa), h: 0.95, ...sit(1, 0.47, 0.06) });
add('bench_plank', 'Plank Bench', 'seat', [2, 1], 75, 2, 2, 'Pegged joints, no nails.', { styles: both, h: 0.46, ...sit(2) });
add('bench_nook', 'Reading Nook Bench', 'seat', [2, 1], 520, 8, 10, 'A storage bench heaped with cushions and a folded quilt.', { styles: lead('navy', painted), h: 1.0, ...sit(2, 0.5, 0.06) });

// ---- lights ----
const lite = (h, extra = {}) => ({ styles: shade, h, light: true, ...extra });
add('lamp_floor', 'Fringed Floor Lamp', 'light', [1, 1], 85, 2, 4, 'A pleated shade with a tasselled hem.', lite(1.7));
add('lamp_arc', 'Heron Lamp', 'light', [1, 1], 390, 8, 7, 'Leans over your shoulder like a curious heron.', lite(1.9));
add('lamp_side', 'Side Table Lamp', 'light', [1, 1], 120, 3, 5, 'A gourd lamp on a little round table, with a book half read.', lite(1.15));
add('lamp_paper', 'Paper Lantern Stand', 'light', [1, 1], 145, 4, 5, 'Ribbed paper, soft as a moon.', lite(1.3));
add('lamp_mushroom', 'Toadstool Lamp', 'light', [1, 1], 260, 6, 7, 'Spotted glass caps, three of them, all friends.', lite(0.95));
add('candelabra', 'Drip Candelabra', 'light', [1, 1], 340, 7, 7, 'Seven candles and years of wax.', lite(1.5, { styles: iron }));
add('pendant_cloth', 'Cloth Pendant', 'light', [1, 1], 95, 2, 4, 'A tartan shade on a braided cord.', lite(3, { hang: true }));
add('pendant_copper', 'Copper Pendant', 'light', [1, 1], 180, 5, 5, 'A beaten copper bell with a warm belly.', lite(3, { hang: true, styles: [S('copper', 'Copper', '#c9713f', '#f0c987'), S('teal', 'Enamel teal', '#3f9a92', '#f3e3c2'), S('cream', 'Enamel cream', '#f0dfbd', '#d98b86'), S('brick', 'Enamel red', '#c04b39', '#f3e3c2')] }));
add('pendant_basket', 'Basket Pendant', 'light', [1, 1], 160, 5, 5, 'Woven willow that throws a net of light.', lite(3, { hang: true, styles: [S('willow', 'Willow', '#d3a25c'), S('dark', 'Dark willow', '#8f5f3a'), S('white', 'Bleached', '#eee0c2')] }));
add('chandelier', 'Tavern Chandelier', 'light', [1, 1], 1300, 10, 16, 'Four pleated shades on curling brass arms.', lite(3, { hang: true }));
add('lantern_cluster', 'Lantern Cluster', 'light', [1, 1], 720, 9, 11, 'Five glass lanterns at five heights.', lite(3, { hang: true }));
add('sconce', 'Tulip Sconce', 'light', [1, 0.3], 70, 2, 3, 'A brass stem with a glass tulip.', lite(2.1, { wall: true }));
add('sconce_candle', 'Mirror Candle Sconce', 'light', [1, 0.3], 110, 4, 4, 'Two candles, doubled by a little mirror.', lite(2.1, { wall: true, styles: iron }));
add('fairy_lights', 'Fairy Lights', 'light', [2, 0.3], 130, 3, 5, 'A slack string of coloured glass.', lite(2.8, { wall: true, styles: [S('mixed', 'Mixed', '#f6c254', '#e2674f', '#59b0a2'), S('warm', 'Warm white', '#ffe2a0', '#ffd27a', '#fff0c8'), S('berry', 'Berry', '#e2674f', '#d66f8e', '#ffb27a')] }));

// ---- plants ----
const pot = (h, extra = {}) => ({ styles: pots, h, ...extra });
add('plant_fern', 'Tousled Fern', 'plant', [1, 1], 30, 1, 3, 'Never brushes its hair.', pot(0.95));
add('plant_banana', 'Banana Palm Urn', 'plant', [1, 1], 180, 4, 7, 'Broad leaves in a painted urn taller than most toddlers.', pot(1.75));
add('plant_monstera', 'Swiss Cheese Plant', 'plant', [1, 1], 140, 3, 6, 'The holes are on purpose.', pot(1.4));
add('plant_snake', 'Snake Plant', 'plant', [1, 1], 55, 1, 3, 'Thrives on neglect. Resents praise.', pot(1.05));
add('plant_ficus', 'Braided Ficus', 'plant', [1, 1], 210, 5, 7, 'A plaited trunk under a round green cloud.', pot(1.7));
add('plant_olive', 'Little Olive Tree', 'plant', [1, 1], 280, 7, 8, 'Silver leaves and a crooked spine.', pot(1.6));
add('plant_lemon', 'Lemon Tree', 'plant', [1, 1], 340, 8, 9, 'Smells of sunshine. Lemons are decorative, honest.', pot(1.55));
add('plant_cactus', 'Cactus Trio', 'plant', [1, 1], 65, 2, 3, 'Look, do not hug.', pot(0.85));
add('plant_hydrangea', 'Hydrangea Tub', 'plant', [1, 1], 95, 3, 5, 'Blue or pink, depending on its mood.', pot(0.95));
add('plant_lavender', 'Lavender Crate', 'plant', [1, 1], 80, 2, 5, 'A humming, purple little hedge.', pot(0.8));
add('plant_ivy', 'Trailing Ivy Stand', 'plant', [1, 1], 120, 3, 5, 'Spilling off its stool toward the door.', pot(1.25));
add('plant_bonsai', 'Old Bonsai', 'plant', [1, 1], 620, 10, 11, 'Older than the building, and it knows it.', pot(1.15));
add('plant_sunflower', 'Sunflower Pot', 'plant', [1, 1], 90, 3, 5, 'Three cheerful faces following the light.', pot(1.45));
add('plant_rose', 'Climbing Rose Obelisk', 'plant', [1, 1], 300, 7, 9, 'Roses on a willow spire.', pot(1.7));
add('plant_succulents', 'Succulent Steps', 'plant', [1, 1], 150, 4, 6, 'Nine tiny pots on a tiny staircase.', pot(0.9));
add('plant_hanging', 'Hanging Blossom Basket', 'plant', [1, 1], 110, 3, 6, 'White stars tumbling out of a moss basket.', pot(3, { hang: true }));

// ---- rugs ----
const rug = (h = 0.03) => ({ styles: rugs, walkable: true, h });
add('rug_round', 'Medallion Round Rug', 'rug', [2, 2], 90, 1, 3, 'A sunburst in wool.', rug());
add('rug_carpet', 'Caravan Carpet', 'rug', [3, 2], 420, 5, 8, 'Borders within borders, and a small deliberate mistake.', rug());
add('rug_runner', 'Hallway Runner', 'rug', [3, 1], 130, 2, 4, 'Leads the eye, and the muddy boots.', rug());
add('rug_braid', 'Braided Rag Rug', 'rug', [2, 2], 75, 1, 3, 'Forty old shirts in a spiral.', rug());
add('rug_check', 'Checkerboard Mat', 'rug', [2, 2], 110, 3, 3, 'Bring your own chessmen.', rug());
add('rug_floral', 'Wildflower Rug', 'rug', [3, 2], 540, 8, 9, 'A meadow you may walk on.', rug());
add('rug_fleece', 'Sheepskin', 'rug', [1, 1], 160, 4, 5, 'Given freely by a very smug sheep.', { ...rug(0.06), styles: [S('cream', 'Cream', '#f6ead2', '#e4cfa8'), S('grey', 'Dove', '#c9c3c4', '#a59da6'), S('rose', 'Blush', '#f0c4b5', '#d99d90')] });
add('rug_moon', 'Moon and Stars Rug', 'rug', [2, 2], 480, 9, 9, 'For evenings that go on a bit.', rug());
add('rug_mat', 'Welcome Mat', 'rug', [1, 1], 25, 1, 1, 'Says hello so you do not have to.', { ...rug(), styles: [S('straw', 'Straw', '#d1a462', '#7a4b30', '#3f8a80'), S('brick', 'Madder', '#b14d3e', '#f3dcae', '#f3dcae'), S('sage', 'Meadow', '#88a267', '#fbf0d5', '#c8705c')] });

// ---- storage ----
const store = (h) => ({ styles: oldBoth, h });
add('barrels', 'Barrel Pair', 'storage', [1, 1], 65, 1, 2, 'One for cider, one for sitting beside.', { styles: woods, h: 0.95 });
add('crates', 'Fruit Crates', 'storage', [1, 1], 50, 1, 2, 'Apples, pears and one suspicious turnip.', store(0.85));
add('sacks', 'Flour Sacks', 'storage', [1, 1], 35, 1, 1, 'Slumped like old friends.', { h: 0.75, styles: [S('linen', 'Linen', '#e6d2a8', '#b9513d'), S('jute', 'Jute', '#c39a62', '#3f7f7a')] });
add('bread_basket', 'Bread Basket', 'storage', [1, 1], 70, 2, 4, 'Baguettes standing to attention.', { h: 0.95, styles: [S('willow', 'Willow', '#cd9a55'), S('dark', 'Dark willow', '#8f5f3a')] });
add('firewood', 'Log Stack', 'storage', [1, 1], 45, 2, 3, 'Split, dried and artfully arranged.', { h: 0.85, styles: woods });
add('dresser', 'Willow Dresser', 'storage', [2, 1], 640, 6, 11, 'Your best plates, on their best behaviour.', store(2.1));
add('bookcase', 'Leaning Bookcase', 'storage', [1, 1], 190, 3, 6, 'Alphabetical by vibe.', store(1.9));
add('bookcase_grand', 'Library Wall', 'storage', [2, 1], 1100, 9, 15, 'A rolling ladder and more stories than you have evenings.', store(2.3));
add('spice_drawers', 'Apothecary Drawers', 'storage', [1, 1], 520, 7, 8, 'Twenty drawers. Nineteen labels.', store(1.3));
add('hutch_jars', 'Jam Hutch', 'storage', [1, 1], 230, 4, 6, 'Last summer, in jars.', store(1.6));

// ---- decor ----
const deco = (h, styles = oldBoth) => ({ styles, h });
add('stove_wood', 'Potbelly Stove', 'decor', [1, 1], 450, 4, 11, 'Ticks as it warms. Attracts cats.', { ...deco(2.6, iron), light: true });
add('hearth', 'River Stone Hearth', 'decor', [2, 1], 2400, 11, 26, 'A real fire, a crooked mantel and stockings if you like.', { styles: [S('stone', 'River stone', '#a79c8c', WOOD.walnut), S('brick', 'Old brick', '#b3593f', WOOD.honey), S('slate', 'Slate', '#7f8894', WOOD.ebony)], h: 2.2, light: true });
add('gramophone', 'Morning Gramophone', 'decor', [1, 1], 750, 7, 12, 'A brass flower that sings.', deco(1.5));
add('piano', 'Honky Upright Piano', 'decor', [2, 1], 3200, 10, 24, 'Two keys stick. They were not the good ones.', { ...deco(1.35, [...oldWoods, painted[0], painted[2]]) });
add('cello', 'Cello on a Stand', 'decor', [1, 1], 980, 9, 12, 'Leaning there, waiting for a rainy day.', deco(1.4, oldWoods));
add('fish_tank', 'Bubbling Aquarium', 'decor', [1, 1], 860, 8, 13, 'Four fish, one castle, endless drama.', { ...deco(1.45), light: true });
add('globe', 'Wanderer\'s Globe', 'decor', [1, 1], 380, 6, 7, 'Spin it. Point. Plan nothing.', deco(1.15, oldWoods));
add('clock_tall', 'Grandfather Clock', 'decor', [1, 1], 1250, 10, 15, 'Five minutes slow since anyone can remember.', deco(2.2, oldWoods));
add('easel_menu', 'Pavement Menu Board', 'decor', [1, 1], 45, 1, 2, 'Today\'s specials in your best chalk hand.', { ...deco(1.15), outdoor: true });
add('coat_stand', 'Coat Stand', 'decor', [1, 1], 60, 2, 3, 'One scarf has lived here since autumn.', deco(1.8, oldWoods));
add('umbrella_stand', 'Umbrella Stand', 'decor', [1, 1], 40, 2, 2, 'Takes in strays.', { styles: pots, h: 0.95 });
add('folding_screen', 'Painted Screen', 'decor', [2, 1], 560, 8, 9, 'Herons crossing a gold evening.', deco(1.75, oldWoods));
add('sweet_stand', 'Sweet Jar Trolley', 'decor', [1, 1], 290, 5, 7, 'Pick and mix, mostly pick.', { styles: lead('rose', painted), h: 1.3 });
add('tea_trolley', 'Tea Trolley', 'decor', [1, 1], 310, 6, 7, 'One wheel squeaks on principle.', { styles: iron, h: 0.95 });
add('telescope', 'Rooftop Telescope', 'decor', [1, 1], 1700, 12, 14, 'Pointed firmly at the moon.', deco(1.5, oldWoods));
add('news_rack', 'Newspaper Rack', 'decor', [1, 1], 85, 2, 3, 'All of yesterday, neatly folded.', deco(0.95));
add('orrery', 'Clockwork Orrery', 'decor', [1, 1], 7800, 18, 32, 'The whole sky, on a table, ticking.', deco(1.55, oldWoods));
add('dragon_teapot', 'The Great Teapot', 'decor', [1, 1], 12000, 20, 45, 'A teapot big enough to nap in, glazed by a lost workshop.', { h: 1.5, styles: [S('teal', 'Verdigris', '#2f9c8f', '#f6dfa6', '#c9593f'), S('navy', 'Inkwell', '#3d5c86', '#f6ead0', '#e0ab3f'), S('brick', 'Cinnabar', '#c04b39', '#f6dfa6', '#2f8f86')] });

// ---- wall ----
const wall = (h, styles = oldWoods) => ({ wall: true, h, styles });
const gilt = [S('gilt', 'Gilt frame', '#e0a43a', '#8a5535'), S('walnut', 'Walnut frame', '#8a5535', '#e0a43a'), S('cream', 'Cream frame', '#f1e0bd', '#d98b86'), S('teal', 'Teal frame', '#3f9a92', '#e0a43a')];
add('painting_hills', 'Harvest Hills', 'wall', [1, 0.2], 80, 1, 3, 'Oils on board. Slightly crooked.', wall(2.5, gilt));
add('painting_sea', 'Harbour at Dawn', 'wall', [2, 0.2], 260, 4, 6, 'You can nearly hear the gulls.', wall(2.5, gilt));
add('painting_pears', 'Two Pears, Arguing', 'wall', [1, 0.2], 110, 3, 4, 'A still life with tension.', wall(2.5, gilt));
add('painting_cat', 'Portrait of a Proud Cat', 'wall', [1, 0.2], 320, 6, 7, 'The eyes follow the fish.', wall(2.5, gilt));
add('gallery_wall', 'Gallery of Small Things', 'wall', [2, 0.2], 540, 9, 10, 'Pressed leaves, moths, a button.', wall(2.6, gilt));
add('shelf_jars', 'Jar Shelf', 'wall', [1, 0.4], 60, 1, 3, 'Pickles, preserves and good intentions.', wall(2.1, oldBoth));
add('shelf_plates', 'Plate Rail', 'wall', [2, 0.4], 140, 3, 5, 'Hand-painted plates too nice to eat off.', wall(2.2, oldBoth));
add('shelf_books', 'Book Shelf', 'wall', [1, 0.4], 75, 2, 4, 'Cookbooks with floury fingerprints.', wall(2.1, oldBoth));
add('clock_round', 'Station Clock', 'wall', [1, 0.2], 90, 2, 3, 'Tells the time, more or less.', wall(2.4, oldBoth));
add('clock_cuckoo', 'Cuckoo Clock', 'wall', [1, 0.4], 480, 8, 9, 'A tiny house with a tiny, punctual resident.', wall(2.5, oldWoods));
add('mirror_oval', 'Oval Mirror', 'wall', [1, 0.2], 150, 3, 5, 'Makes the room, and you, look bigger.', wall(2.4, gilt));
add('mirror_sun', 'Sunburst Mirror', 'wall', [1, 0.2], 620, 10, 10, 'Radiant. Knows it.', wall(2.5, gilt));
add('herb_rack', 'Drying Herb Rack', 'wall', [1, 0.4], 70, 2, 4, 'Thyme, sage, lavender, garlic.', wall(2.3, oldWoods));
add('menu_board', 'Chalk Menu Board', 'wall', [2, 0.2], 120, 2, 4, 'Swirly lettering, small drawings of cake.', wall(2.5, oldWoods));
add('pan_rack', 'Copper Pan Rail', 'wall', [1, 0.4], 210, 5, 6, 'Five pans, biggest to smallest.', wall(2.1, oldWoods));
add('mandolin', 'Hung Mandolin', 'wall', [1, 0.2], 170, 4, 5, 'Taken down on Thursdays.', wall(2.3, oldWoods));
add('fiddle', 'Fiddle and Bow', 'wall', [1, 0.2], 240, 6, 6, 'Plays best after closing.', wall(2.3, oldWoods));
add('tapestry', 'Woven Tapestry', 'wall', [1, 0.2], 360, 7, 8, 'A stag, a moon, a lot of patience.', wall(2.7, rugs));
add('cup_hooks', 'Cup Hook Rail', 'wall', [1, 0.3], 85, 3, 4, 'A mug for every regular.', wall(2.0, oldBoth));
add('bunting', 'Patchwork Bunting', 'wall', [2, 0.2], 55, 1, 3, 'Triangles of leftover joy.', wall(2.9, rugs));

// ---- pets ----
add('cat_tree', 'Cat Tree', 'pet', [1, 1], 260, 4, 6, 'Three perches and a dangling mouse.', { styles: lead('mustard', sofa), h: 1.6 });
add('cat_bed', 'Cat Basket', 'pet', [1, 1], 80, 2, 4, 'Sized for one. Will contain two.', { styles: lead('rose', sofa), h: 0.35 });
add('dog_bed', 'Dog Cushion', 'pet', [1, 1], 90, 3, 4, 'Bone included.', { styles: lead('brick', sofa), h: 0.3 });
add('bird_cage', 'Songbird Perch', 'pet', [1, 1], 420, 7, 8, 'The door is always open. She stays for the seeds.', { styles: iron, h: 1.7 });
add('pet_bowls', 'Snack Bowls', 'pet', [1, 1], 35, 1, 2, 'One says Fish. One says Also Fish.', { styles: pots, h: 0.15 });

// ---- seasonal (festival stock) ----
const fest = (season, h, extra = {}) => ({ season, h, ...extra });
const FS = { spring: [S('blossom', 'Blossom', '#f3a9b5', '#c9663f', '#fff0df'), S('snowdrop', 'White', '#fff2e2', '#3f9a92', '#f3b9b0')] };
add('blossom_tree', 'Potted Blossom Tree', 'seasonal', [1, 1], 480, 3, 11, 'Pink snow, in spring.', fest(0, 1.9, { styles: FS.spring }));
add('flower_arch', 'Flower Arch', 'seasonal', [2, 1], 780, 5, 14, 'Walk through and make a wish.', fest(0, 2.4, { styles: FS.spring, outdoor: true, walkable: true }));
add('egg_basket', 'Painted Egg Nest', 'seasonal', [1, 1], 140, 2, 5, 'Each egg took an afternoon.', fest(0, 0.6, { styles: FS.spring }));
add('ribbon_pole', 'Ribbon Pole', 'seasonal', [1, 1], 520, 6, 10, 'Ribbons that remember dancing.', fest(0, 2.4, { styles: FS.spring, outdoor: true }));
const summer = [S('sunset', 'Sunset', '#e8674a', '#f6c254', '#3f9a92'), S('lagoon', 'Lagoon', '#3f9a92', '#f6c254', '#e8674a')];
add('lantern_string', 'Festival Lanterns', 'seasonal', [2, 0.3], 260, 3, 9, 'Paper lanterns for the longest evening.', fest(1, 2.8, { styles: summer, wall: true, light: true }));
add('melon_tub', 'Melon Ice Tub', 'seasonal', [1, 1], 180, 2, 6, 'Slices on ice, seeds at your own risk.', fest(1, 0.8, { styles: summer, outdoor: true }));
add('pinwheels', 'Pinwheel Planter', 'seasonal', [1, 1], 150, 3, 6, 'They spin even when nobody is watching.', fest(1, 1.2, { styles: summer, outdoor: true }));
add('sun_shade', 'Beachcomber Parasol', 'seasonal', [1, 1], 560, 6, 11, 'Stripes, shells and a bucket.', fest(1, 2.3, { styles: summer, outdoor: true }));
const autumn = [S('harvest', 'Harvest', '#e0792f', '#b9513d', '#e0ab3f'), S('moonlit', 'Moonlit', '#f1e2c0', '#7f9d62', '#c9663f')];
add('pumpkin_pile', 'Pumpkin Heap', 'seasonal', [1, 1], 160, 2, 7, 'Assorted shapes, uniform joy.', fest(2, 0.8, { styles: autumn, outdoor: true }));
add('scarecrow', 'Mister Turnipseed', 'seasonal', [1, 1], 420, 4, 9, 'Has never scared anyone.', fest(2, 1.8, { styles: autumn, outdoor: true }));
add('hay_bales', 'Hay Bale Seat', 'seasonal', [2, 1], 240, 3, 7, 'Prickly, but festive.', fest(2, 0.5, { styles: autumn, outdoor: true, ...sit(2, 0.48, 0) }));
add('leaf_wreath', 'Leaf Wreath', 'seasonal', [1, 0.3], 130, 2, 5, 'Russet leaves, rosehips and twine.', fest(2, 2.4, { styles: autumn, wall: true }));
const winter = [S('classic', 'Berry', '#c4473c', '#f6e7c6', '#e0ab3f'), S('frost', 'Frost', '#6fa9c4', '#f7f3ea', '#d9b45c')];
add('winter_tree', 'Midwinter Fir', 'seasonal', [1, 1], 890, 4, 18, 'Baubles, candles, a slightly squashed star.', fest(3, 2.3, { styles: winter, light: true }));
add('snowman', 'Indoor Snowman', 'seasonal', [1, 1], 210, 2, 7, 'Do not ask how it does not melt.', fest(3, 1.3, { styles: winter, outdoor: true }));
add('stockings', 'Stocking Garland', 'seasonal', [2, 0.3], 280, 3, 9, 'One for everybody, including the cat.', fest(3, 2.0, { styles: winter, wall: true }));
add('sleigh', 'Gift Sleigh', 'seasonal', [2, 1], 1350, 8, 20, 'Parked, for now.', fest(3, 1.1, { styles: winter, outdoor: true }));

// ---- outdoor ----
const out = (h, styles = iron, extra = {}) => ({ outdoor: true, h, styles, ...extra });
const awn = [S('brick', 'Paprika stripe', '#c4473c', '#fbecd0', WOOD.walnut), S('teal', 'Verdigris stripe', '#2f8f86', '#fbecd0', WOOD.honey), S('mustard', 'Sunny stripe', '#e8a93a', '#fff3d9', WOOD.walnut), S('rose', 'Rose stripe', '#d98b86', '#fff3e2', WOOD.honey)];
add('parasol_table', 'Parasol Table', 'table', [1, 1], 320, 5, 7, 'Scalloped shade and a hole in the middle.', out(2.4, awn, table(4, 0.28)));
add('picnic_table', 'Picnic Table', 'table', [2, 2], 260, 4, 6, 'Benches attached, ants optional.', { ...out(0.75, both), places: 4, surface: 4, seats: 4, anchors: { surface: [{ x: -0.42, y: 0.74, z: 0.22 }, { x: 0.42, y: 0.74, z: 0.22 }, { x: -0.42, y: 0.74, z: -0.22 }, { x: 0.42, y: 0.74, z: -0.22 }], seat: [{ x: -0.42, y: 0.45, z: 0.7, rot: PI }, { x: 0.42, y: 0.45, z: 0.7, rot: PI }, { x: -0.42, y: 0.45, z: -0.7, rot: 0 }, { x: 0.42, y: 0.45, z: -0.7, rot: 0 }] } });
add('garden_bench', 'Park Bench', 'seat', [2, 1], 190, 4, 5, 'Iron armrests, sun-warmed slats.', out(0.95, both, sit(2)));
add('planter_box', 'Flower Planter', 'plant', [2, 1], 150, 3, 7, 'Geraniums, daisies and a determined weed.', out(0.8, both));
add('lantern_post', 'Lantern Post', 'light', [1, 1], 380, 5, 8, 'Lights up just before you need it.', out(2.5, iron, { light: true }));
add('fountain', 'Lily Fountain', 'decor', [2, 2], 3600, 12, 28, 'Wishes welcome. Exact change appreciated.', out(1.7, [S('stone', 'Honey stone', '#d9c19a', '#3f9a92'), S('grey', 'River stone', '#b3aca3', '#3b8f9a')]));
add('bird_bath', 'Bird Bath', 'decor', [1, 1], 170, 4, 5, 'Splashing hours are dawn to dusk.', out(1.0, [S('stone', 'Honey stone', '#d9c19a', '#3f9a92'), S('grey', 'River stone', '#b3aca3', '#3b8f9a')]));
add('beehive', 'Straw Beehive', 'decor', [1, 1], 460, 7, 8, 'Residents pay rent in honey.', out(1.15, woods));
add('wheelbarrow', 'Blooming Wheelbarrow', 'plant', [1, 1], 240, 5, 8, 'Retired. Took up flowers.', out(0.9, lead('sage', painted)));
add('stone_frog', 'Stone Frog', 'decor', [1, 1], 200, 6, 6, 'Holds a lily pad and several opinions.', out(0.75, [S('moss', 'Mossy', '#94a07c', '#6f9a4a'), S('stone', 'Honey stone', '#cdb48a', '#7f9d52')]));
add('trellis', 'Vine Trellis', 'plant', [2, 1], 340, 6, 9, 'Purple clusters over a leaning lattice.', out(2.1, both));

export const CATEGORIES = [['station', 'Kitchen'], ['counter', 'Counters'], ['table', 'Tables'], ['seat', 'Seating'], ['light', 'Lights'], ['plant', 'Plants'], ['decor', 'Curios'], ['storage', 'Storage'], ['wall', 'Walls'], ['rug', 'Rugs'], ['pet', 'Pets'], ['seasonal', 'Festival']].map(([id, name]) => ({ id, name }));
for (const [type, it] of Object.entries(ITEMS)) { it.type = type; it.styles ||= []; }
export const styleOf = (type, id) => { const s = ITEMS[type]?.styles || []; return s.find((q) => q.id === id) || s[0] || { id: 'default', name: '', colors: ['#d99a55', '#8a5535', '#3f9a92'] }; };
/** Footprint after rotation (rot = quarter turns). */
export const footprint = (type, rot = 0) => { const [w, d] = ITEMS[type].size; return rot % 2 ? [d, w] : [w, d]; };

const WS = new Set(Object.values(WOOD));
/** true for the bare-timber colours of the palette */
export const isWood = (c) => WS.has(c);
