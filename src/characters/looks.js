// Character look data. Data only: no imports from three, safe for content, sim, UI and tests.
// look = { body, skin, hair:{style,color}, outfit:{style,colors:[c1,c2,c3]}, accessories:[...],
//          face:{eyes,eyeColor,brows,nose,mouth,beard,blush,glasses}, seed }
// Colours are '#rrggbb'. Every field is optional; normalizeLook() fills the gaps.

const SKIN = ['#fcdcc4', '#f8cdae', '#efbd98', '#dfa883', '#c58e69', '#a87556', '#8d5f48', '#764d3c', '#604034'];
const HAIR = ['#2c2430', '#4a2f2a', '#6e4028', '#8a5232', '#a5692f', '#c8944a', '#e8bf68', '#efdcb2', '#a4452f', '#bd673c', '#8d8894', '#d9d4d6', '#f4f0ea', '#3e5c74', '#4f8a84', '#d9829a', '#8a5fa0'];
const EYES = ['#5a3a28', '#7b5130', '#3f7a5a', '#3a7aa6', '#46546e', '#8a5a9a', '#b8782c', '#2f8f8a'];

export const LOOK_OPTIONS = {
  body: ['child', 'teen', 'adult', 'stout', 'elder'],
  skin: SKIN,
  hair: {
    style: ['tousled', 'crop', 'sidePart', 'swept', 'spiky', 'pixie', 'bob', 'wavy', 'long', 'hime', 'ponytail', 'highPony', 'braids', 'sideBraid', 'pigtails', 'bun', 'topKnot', 'doubleBuns', 'curly', 'afro', 'locs', 'balding', 'bald'],
    color: HAIR,
  },
  outfit: {
    style: ['barista', 'baker', 'tunic', 'overalls', 'dress', 'pinafore', 'longcoat', 'cardigan', 'robe', 'sailor', 'postman', 'gardener', 'scholar', 'poncho', 'fisherman', 'waiter', 'hoodie', 'traveller'],
    // curated triples: [main, second, accent]
    palettes: [
      ['#2f8f86', '#fbf1dc', '#c9472f'], ['#c9503f', '#f7e6c4', '#3b4a66'], ['#e0a03a', '#fff4de', '#7a4630'], ['#5d7f4a', '#f3e3bd', '#a5512f'],
      ['#3f5f8a', '#f6ead2', '#e0a03a'], ['#8a5a86', '#f4dfd2', '#e2b04c'], ['#d9829a', '#fff3ea', '#6b8f7a'], ['#a5512f', '#efd9ae', '#2f6f78'],
      ['#4b5a78', '#e9dcc4', '#c9503f'], ['#7aa7a0', '#fff6e4', '#b5643c'], ['#b9455a', '#fbe8dc', '#41506e'], ['#6a4a3c', '#ecd6aa', '#4f8a84'],
      ['#e2b863', '#fdf5e2', '#4f7a5a'], ['#394a5e', '#d9e4e4', '#d98a3a'], ['#93a85a', '#fbf2d8', '#8a4a5e'], ['#c97a52', '#fbeed9', '#43607a'],
    ],
    colors: ['#c9503f', '#b9455a', '#d9829a', '#e07a4a', '#e0a03a', '#e2b863', '#93a85a', '#5d7f4a', '#4f8a84', '#2f8f86', '#7aa7a0', '#3f5f8a', '#4b5a78', '#394a5e', '#8a5a86', '#6a4a3c', '#a5512f', '#c9b08a', '#f3e3bd', '#fbf1dc', '#fffaf0'],
  },
  accessories: ['strawHat', 'beret', 'bakerHat', 'beanie', 'postCap', 'sailorCap', 'topHat', 'headscarf', 'flowerCrown', 'headband', 'hairBow', 'hairFlower', 'scarf', 'bowtie', 'necktie', 'necklace', 'earrings', 'satchel', 'backpack', 'basket', 'pencil'],
  // at most one from each group is worn at once
  accessoryGroups: {
    head: ['strawHat', 'beret', 'bakerHat', 'beanie', 'postCap', 'sailorCap', 'topHat', 'headscarf', 'flowerCrown', 'headband', 'hairBow', 'hairFlower'],
    neck: ['scarf', 'bowtie', 'necktie', 'necklace'], bag: ['satchel', 'backpack', 'basket'], ear: ['earrings', 'pencil'],
  },
  face: {
    eyes: ['round', 'almond', 'wide', 'droopy', 'sharp', 'calm', 'sparkle', 'narrow'],
    eyeColor: EYES,
    brows: ['soft', 'thick', 'thin', 'arched', 'straight', 'bushy'],
    nose: ['button', 'small', 'pointed', 'round', 'long'],
    mouth: ['smile', 'small', 'wide', 'cat', 'smirk'],
    beard: ['none', 'stubble', 'moustache', 'handlebar', 'goatee', 'short', 'full', 'long'],
    blush: ['none', 'soft', 'rosy', 'freckles'],
    glasses: ['none', 'round', 'square', 'halfmoon', 'tiny'],
  },
};
/** which build of n a seed stands for */
export const buildIndex = (seed, n) => Math.floor(((Math.abs(seed) * 0.6180339887 + 0.13) % 1) * n);
/** builds whose outline is close to the plain one [how many there are, the plain ones] */
const PLAIN = { child: [4, [0]], teen: [4, [0, 3]], adult: [6, [1, 4]], stout: [5, [2]], elder: [5, [2]] };
/** two crowd seeds in three that land on a plain build move on to the next striking one */
const crowdSeed = (body, seed) => { const [n, plain] = PLAIN[body]; if (seed % 3) while (plain.includes(buildIndex(seed, n))) seed++; return seed; };
export const EXPRESSIONS = ['neutral', 'happy', 'joy', 'sad', 'angry', 'surprised', 'sleepy', 'love', 'shy', 'smug'];
export const ANIMS = ['idle', 'walk', 'run', 'sit', 'sitEat', 'sitDrink', 'sitTalk', 'sitRead', 'wave', 'cheer', 'brew', 'knead', 'chop', 'sweep', 'wipe', 'carry', 'carryWalk', 'talk', 'think', 'sad', 'angry', 'sleep', 'water', 'pickup', 'dance', 'point'];
export const PET_ANIMS = ['idle', 'walk', 'sit', 'sleep', 'stretch', 'play', 'eat'];
export const PET_OPTIONS = {
  kind: ['cat', 'dog', 'rabbit', 'bird', 'frog', 'hedgehog', 'duck', 'fox'],
  // coat -> [base, markings, belly/face, eye]
  coats: {
    cat: { ginger: ['#e08a3c', '#b85f28', '#fff0dc', '#5d8a3a'], greyTabby: ['#8f95a3', '#5d6274', '#eceaf0', '#c9a02e'], tuxedo: ['#34303c', '#34303c', '#fbf6ee', '#8fb03a'], black: ['#35313d', '#35313d', '#35313d', '#e0b02e'], calico: ['#fdf4e6', '#d9833a', '#fdf4e6', '#4f8a84'], siamese: ['#efdcc0', '#6a4a3c', '#efdcc0', '#4a8fc0'], cream: ['#f6dcb4', '#e0b782', '#fff6e8', '#5a9a8a'], blue: ['#7487a0', '#5a6a84', '#93a4b8', '#d98f2e'] },
    dog: { beagle: ['#fbf0de', '#a5622f', '#fffaf0', '#4a2f22'], shiba: ['#dd9147', '#c27430', '#fff3e0', '#3a2620'], spotted: ['#e9e4dc', '#6a5a50', '#fbf7f0', '#4a3426'], brown: ['#8f5a38', '#6e4028', '#c99a6a', '#3a2620'] },
    rabbit: { white: ['#fbf4ea', '#fbf4ea', '#ffffff', '#b8485a'], brown: ['#b98a5e', '#94683f', '#f3e2c6', '#4a2f22'], grey: ['#a3a0ac', '#7d7a8a', '#eceaf0', '#4a3a48'] },
    bird: { robin: ['#8a6a4e', '#6a4e3a', '#e0703a', '#2c2430'], bluebird: ['#4a8fc0', '#30669a', '#f4c99a', '#2c2430'], canary: ['#f3cc4a', '#d9a02e', '#fdeba8', '#2c2430'] },
    frog: { green: ['#6fae48', '#4a8538', '#e6eeae', '#e0a02e'], teal: ['#3f9a86', '#2a7268', '#d9efc8', '#e6b43a'] },
    hedgehog: { classic: ['#7a5642', '#503629', '#f3dcb8', '#2c2430'], pale: ['#c9a27a', '#94704f', '#fdf0d9', '#2c2430'] },
    duck: { white: ['#fdf8ec', '#e6dcc6', '#fdf8ec', '#2c2430'], mallard: ['#a08a70', '#2f7a58', '#d9ccb4', '#2c2430'], duckling: ['#f7d65a', '#e0b23a', '#fbe99a', '#2c2430'] },
    fox: { red: ['#d9672e', '#4a2f2a', '#fff0dc', '#8a5a1e'], silver: ['#5a6070', '#34343f', '#e4e4ea', '#c9962e'] },
  },
};

const DEFAULT_FACE = { eyes: 'round', eyeColor: '#5a3a28', brows: 'soft', nose: 'button', mouth: 'smile', beard: 'none', blush: 'soft', glasses: 'none' };
const ok = (v, list, d) => (list.includes(v) ? v : d);
/** Returns a complete, valid look (never throws, never mutates the input). */
export function normalizeLook(look = {}) {
  const L = LOOK_OPTIONS, f = { ...DEFAULT_FACE, ...(look.face || {}) }, c = look.outfit?.colors || [], p = L.outfit.palettes[0];
  for (const k of ['eyes', 'brows', 'nose', 'mouth', 'beard', 'blush', 'glasses']) f[k] = ok(f[k], L.face[k], DEFAULT_FACE[k]);
  if (look.body === 'child' || look.body === 'teen') f.beard = 'none';
  if (!['none', 'stubble', 'goatee'].includes(f.beard) && ['tiny', 'halfmoon'].includes(f.glasses)) f.glasses = 'none'; // small frames and a moustache smear into one blot
  return {
    body: ok(look.body, L.body, 'adult'), skin: look.skin || SKIN[1],
    hair: { style: ok(look.hair?.style, L.hair.style, 'tousled'), color: look.hair?.color || HAIR[2] },
    outfit: { style: ok(look.outfit?.style, L.outfit.style, 'tunic'), colors: [c[0] || p[0], c[1] || p[1], c[2] || p[2]] },
    accessories: cleanAccessories(look.accessories || []), face: f, seed: look.seed ?? 1,
  };
}
export function cleanAccessories(list) {
  const used = {}, out = [];
  for (const a of list) { if (!LOOK_OPTIONS.accessories.includes(a)) continue; const g = Object.keys(LOOK_OPTIONS.accessoryGroups).find((k) => LOOK_OPTIONS.accessoryGroups[k].includes(a)); if (used[g]) continue; used[g] = 1; out.push(a); }
  return out;
}

const SHORT = ['tousled', 'crop', 'sidePart', 'swept', 'spiky', 'curly', 'afro', 'locs', 'topKnot'];
const LONG = ['pixie', 'bob', 'wavy', 'long', 'hime', 'ponytail', 'highPony', 'braids', 'sideBraid', 'pigtails', 'bun', 'doubleBuns', 'curly', 'afro'];
/**
 * randomLook(rng, tags?) – rng() -> 0..1 (core/rng works). tags bias the result:
 * 'child' 'teen' 'adult' 'stout' 'elder' | 'student' 'worker' 'fancy' 'traveller' 'staff' | 'winter' 'summer' 'rain'
 */
export function randomLook(rng = Math.random, tags = []) {
  const T = new Set([].concat(tags || [])), r = () => rng(), pick = (a) => a[Math.min(a.length - 1, Math.floor(r() * a.length))], chance = (p) => r() < p;
  const wpick = (o) => { const e = Object.entries(o); let s = r() * e.reduce((a, b) => a + b[1], 0); for (const [k, w] of e) if ((s -= w) <= 0) return k; return e[0][0]; };
  const body = LOOK_OPTIONS.body.find((b) => T.has(b)) || wpick({ adult: 43, teen: 15, stout: 18, elder: 15, child: 9 });
  const old = body === 'elder', kid = body === 'child', fem = chance(0.5);
  let color = pick(HAIR.slice(0, 10)); if (old) color = pick(HAIR.slice(10, 13)); else if (chance(0.12)) color = pick(HAIR.slice(13));
  const skin = SKIN[Math.min(8, Math.floor(r() ** 1.35 * 9))]; if (SKIN.indexOf(skin) > 5 && !old && chance(0.8)) color = pick(HAIR.slice(0, 3));
  let style = pick(fem ? LONG : SHORT);
  if (old) style = fem ? pick(['bun', 'bob', 'curly', 'bun', 'sideBraid', 'long']) : pick(['balding', 'crop', 'bald', 'swept', 'balding', 'sidePart']);
  else if (!fem && !kid && body !== 'teen' && chance(0.12)) style = pick(['bald', 'balding']);
  if (kid) style = fem ? pick(['pigtails', 'bob', 'braids', 'doubleBuns', 'pixie']) : pick(['tousled', 'crop', 'spiky', 'curly']);
  let pool = { tunic: 10, overalls: 8, longcoat: 7, cardigan: 11, robe: 5, sailor: 5, postman: 3, gardener: 5, scholar: 7, poncho: 7, fisherman: 5, hoodie: 7, traveller: 8, waiter: 3 };
  if (fem) Object.assign(pool, { dress: 16, pinafore: 9 });
  if (kid) pool = { tunic: 8, overalls: 12, sailor: 8, hoodie: 10, poncho: 6, ...(fem ? { dress: 12, pinafore: 10 } : {}) };
  if (T.has('student')) pool = { scholar: 6, sailor: 6, hoodie: 8, cardigan: 8 };
  if (T.has('worker')) pool = { overalls: 6, postman: 4, gardener: 5, fisherman: 5, baker: 2 };
  if (T.has('fancy')) pool = fem ? { dress: 8, longcoat: 5, robe: 4 } : { longcoat: 7, scholar: 6, waiter: 3, robe: 3 };
  if (T.has('traveller')) pool = { traveller: 9, poncho: 6, longcoat: 4 };
  if (T.has('staff')) pool = { barista: 6, waiter: 4, baker: 4, pinafore: fem ? 4 : 0 };
  if (T.has('winter')) { delete pool.dress; delete pool.pinafore; pool.longcoat = 14; pool.poncho = 12; pool.cardigan = 10; }
  const outfit = wpick(pool), acc = [];
  const hatty = style !== 'afro' && style !== 'topKnot' && style !== 'doubleBuns' && style !== 'highPony';
  if (outfit === 'postman' && hatty) acc.push('postCap'); else if (outfit === 'sailor' && hatty && chance(0.6)) acc.push('sailorCap');
  else if (outfit === 'gardener' && hatty && chance(0.7)) acc.push('strawHat'); else if (outfit === 'fisherman' && hatty && chance(0.7)) acc.push('beanie');
  else if (outfit === 'baker' && hatty) acc.push(chance(0.6) ? 'bakerHat' : 'headscarf');
  else if (hatty && chance(T.has('winter') ? 0.6 : 0.24)) acc.push(T.has('winter') ? pick(['beanie', 'beret', 'headscarf']) : T.has('fancy') && !fem ? pick(['topHat', 'beret']) : pick(['beret', 'strawHat', 'beanie']));
  else if (fem && chance(0.4)) acc.push(pick(['hairBow', 'hairFlower', 'headband', 'flowerCrown']));
  if (['longcoat', 'traveller', 'cardigan', 'hoodie', 'tunic'].includes(outfit) && chance(T.has('winter') ? 0.85 : 0.3)) acc.push('scarf');
  else if (['scholar', 'waiter'].includes(outfit)) acc.push(chance(0.5) ? 'bowtie' : 'necktie'); else if (fem && chance(0.25)) acc.push('necklace');
  if (outfit === 'postman' || chance(0.22)) acc.push(outfit === 'traveller' || kid ? 'backpack' : outfit === 'gardener' ? 'basket' : 'satchel');
  if (fem && chance(0.3)) acc.push('earrings');
  const beard = fem || kid || body === 'teen' ? 'none' : chance(old ? 0.75 : 0.5) ? pick(old ? ['full', 'long', 'moustache', 'handlebar', 'short'] : ['stubble', 'short', 'full', 'goatee', 'moustache']) : 'none';
  return normalizeLook({
    body, skin, hair: { style, color }, outfit: { style: outfit, colors: [...pick(LOOK_OPTIONS.outfit.palettes)] }, accessories: acc,
    face: {
      eyes: old ? pick(['narrow', 'droopy', 'calm', 'round']) : kid ? pick(['wide', 'round', 'sparkle']) : pick(fem ? ['round', 'almond', 'wide', 'droopy', 'sparkle', 'calm'] : ['round', 'almond', 'sharp', 'calm', 'narrow']),
      eyeColor: pick(EYES), brows: old && !fem ? 'bushy' : pick(fem ? ['soft', 'thin', 'arched'] : ['soft', 'thick', 'straight', 'bushy']), nose: kid ? 'button' : pick(LOOK_OPTIONS.face.nose),
      mouth: pick(LOOK_OPTIONS.face.mouth), beard, blush: pick(kid || fem ? ['soft', 'rosy', 'freckles', 'soft'] : ['none', 'soft', 'none', 'freckles']), glasses: chance(old || outfit === 'scholar' ? 0.5 : 0.14) ? pick(['round', 'square', 'halfmoon', 'tiny']) : 'none',
    }, seed: crowdSeed(body, Math.floor(r() * 1e6)),
  });
}

/** Four starting looks for the player. */
export const HERO_LOOKS = [
  { name: 'Fern', body: 'teen', skin: '#f8cdae', hair: { style: 'tousled', color: '#a34d2a' }, outfit: { style: 'barista', colors: ['#2f8f86', '#fbf1dc', '#e0a03a'] }, accessories: ['scarf'], face: { eyes: 'round', eyeColor: '#3f7a5a', brows: 'soft', nose: 'button', mouth: 'smile', beard: 'none', blush: 'freckles', glasses: 'none' }, seed: 11 },
  { name: 'Maren', body: 'teen', skin: '#efbd98', hair: { style: 'sideBraid', color: '#4a2f2a' }, outfit: { style: 'pinafore', colors: ['#c9503f', '#fbf1dc', '#3f5f8a'] }, accessories: ['headscarf'], face: { eyes: 'sparkle', eyeColor: '#7b5130', brows: 'arched', nose: 'small', mouth: 'smile', beard: 'none', blush: 'soft', glasses: 'none' }, seed: 22 },
  { name: 'Tobin', body: 'teen', skin: '#8d5f48', hair: { style: 'curly', color: '#2c2430' }, outfit: { style: 'overalls', colors: ['#3f5f8a', '#e2b863', '#c9503f'] }, accessories: ['pencil'], face: { eyes: 'almond', eyeColor: '#5a3a28', brows: 'thick', nose: 'round', mouth: 'wide', beard: 'none', blush: 'none', glasses: 'round' }, seed: 33 },
  { name: 'Isolde', body: 'teen', skin: '#fcdcc4', hair: { style: 'bob', color: '#e8bf68' }, outfit: { style: 'tunic', colors: ['#8a5a86', '#f4dfd2', '#e2b04c'] }, accessories: ['beret'], face: { eyes: 'wide', eyeColor: '#3a7aa6', brows: 'thin', nose: 'pointed', mouth: 'cat', beard: 'none', blush: 'rosy', glasses: 'none' }, seed: 44 },
];
