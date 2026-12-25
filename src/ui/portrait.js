// Inked SVG bust drawn from a character look (see characters/looks.js). Used in dialogue, journal, staff and orders.
import { cel, ln, flat, circ, rr, hl, INK, shade, light } from './icons.js';
const cache = new Map();
const HAIR = {
  // [back, front] path builders; head is an ellipse centred (60,56) rx 27 ry 29
  tousled: ['M30 60C24 30 38 16 60 16s37 14 30 44c-6 8-54 8-60 0z', 'M31 56C28 36 36 22 52 23c-3-5 3-9 8-8c10-1 14 4 13 8c13 2 19 16 15 33c-3-6-5-10-6-15c-3 4-7 5-11 4c2-3 2-5 1-8c-5 7-12 10-19 10c2-3 3-5 3-8c-7 3-13 7-16 11c-3 2-6 3-9 6z'],
  crop: ['M32 54C28 28 42 20 60 20s32 8 28 34z', 'M32 52C28 28 42 19 60 19s32 9 28 33c-3-5-4-10-6-14c-14 4-30 4-44 0c-2 5-3 9-6 14z'],
  sidePart: ['M31 58C26 28 42 18 60 18s34 10 29 40z', 'M31 57C26 30 40 18 58 18c20 0 34 12 30 38c-4-6-5-12-6-17c-14 1-26-3-34-11c-3 12-12 14-17 29z'],
  swept: ['M31 58C26 28 42 18 60 18s34 10 29 40z', 'M32 56C28 36 36 14 62 15c18 0 32 12 27 41c-3-6-5-12-9-16c-10-9-26-5-34-1c-7 4-10 9-14 17z'],
  spiky: ['M30 56C28 30 40 20 60 20s32 10 30 36z', 'M31 57l-7-14l9 1l-5-14l12 5l1-14l11 9l7-14l7 13l11-9l2 14l12-4l-5 13l9 0l-7 15c-3-6-5-10-7-14l-9 6l-1-8l-11 8l-3-8l-10 9l-2-7c-6 3-10 7-14 13z'],
  pixie: ['M30 66C22 28 42 16 60 16s38 12 31 50c-8 6-53 6-61 0z', 'M30 66C24 34 38 16 60 16s38 14 31 50c-5-5-7-14-9-22c-16 0-28-6-33-14c-2 14-12 18-19 36z'],
  bob: ['M26 78C20 34 36 14 60 14s40 20 34 64c-10 7-58 7-68 0z', 'M30 60C27 34 40 17 60 17s34 16 30 43c-3-6-5-12-6-18c-16 4-34 3-46-1c-2 7-4 13-8 19z'],
  wavy: ['M24 92c-7-10 4-16-1-28C18 34 36 14 60 14s42 20 37 50c-5 12 6 18-1 28c-12 8-60 8-72 0z', 'M30 62C27 34 40 17 60 17s34 16 30 45c-7-6-8-14-12-22c-10 0-18-4-22-10c-6 12-20 16-26 32z'],
  long: ['M24 104C20 74 18 14 60 14s40 60 36 90c-14 7-58 7-72 0z', 'M30 62C27 34 40 17 60 17s34 16 30 45c-6-6-8-14-11-21c-8-1-15-6-19-14c-4 8-11 13-19 14c-3 7-5 15-11 21z'],
  hime: ['M24 104C20 70 18 14 60 14s40 56 36 90c-14 6-58 6-72 0z', 'M28 70C25 34 38 17 60 17s35 17 32 53h-8V46H36v24z'],
  ponytail: ['M84 30c22-4 26 30 14 56c-3-10-14-12-14-30z', 'M31 58C27 30 42 17 60 17s33 13 29 41c-3-7-6-12-8-18c-8 0-20-4-26-12c-5 10-18 14-24 30z'],
  highPony: ['M58 20C66-2 98 4 98 40c0 10-3 18-7 24c0-20-13-30-33-34z', 'M31 58C27 30 42 17 60 17s33 13 29 41c-3-7-6-12-8-18c-14 2-28 2-42 0c-2 6-5 12-8 18z'],
  braids: ['M34 60c-10 6-14 12-10 18c-6 5-5 11 0 14c-3 5-1 10 4 14c6-3 8-9 5-14c5-4 5-9 1-13c4-6 4-12 0-19zM86 60c10 6 14 12 10 18c6 5 5 11 0 14c3 5 1 10-4 14c-6-3-8-9-5-14c-5-4-5-9-1-13c-4-6-4-12 0-19z', 'M31 60C27 30 42 17 60 17s33 13 29 43c-4-6-7-13-8-19c-10-2-17-7-21-14c-4 7-11 12-21 14c-1 6-4 13-8 19z'],
  sideBraid: ['M84 58c12 6 14 14 9 20c5 6 4 12-1 15c2 6-1 11-7 14c-6-4-7-10-3-15c-5-4-5-10 0-15c-5-7-4-13 2-19z', 'M31 60C27 30 42 17 60 17s33 13 29 43c-3-6-5-10-6-15c-16-1-28-7-34-16c-2 13-14 16-18 31z'],
  pigtails: ['M34 44C16 30 6 48 14 72c4 2 6-4 9-1c6-8 12-16 11-27zM86 44c18-14 28 4 20 28c-4 2-6-4-9-1c-6-8-12-16-11-27z', 'M31 58C27 30 42 17 60 17s33 13 29 41c-4-5-7-11-8-17c-10-1-17-5-21-13c-4 8-11 12-21 13c-1 6-4 12-8 17z'],
  bun: [circ(60, 13, 13, 12), 'M31 58C27 30 42 18 60 18s33 12 29 40c-3-7-5-12-8-18c-8-1-16-4-21-10c-5 6-13 9-21 10c-3 6-5 11-8 18z'], topKnot: [circ(60, 13, 9), 'M32 54C29 30 42 20 60 20s31 10 28 34c-3-5-4-10-6-14c-14-6-30-6-44 0c-2 4-3 9-6 14z'],
  doubleBuns: [circ(35, 22, 12) + circ(85, 22, 12), 'M31 58C27 30 42 18 60 18s33 12 29 40c-4-5-7-11-8-17c-10-1-17-5-21-13c-4 8-11 12-21 13c-1 6-4 12-8 17z'],
  curly: ['M28 72c-10-4-9-14-4-18c-6-8-1-18 7-19c0-10 10-16 18-13c6-8 18-8 23 0c9-3 18 4 17 13c9 2 12 12 7 19c6 5 5 15-4 18c-10 6-54 6-64 0z', 'M31 58c-6-4-6-10-2-14c-3-7 2-13 8-13c1-8 9-12 16-9c6-6 15-5 19 1c8-1 14 5 13 12c6 3 7 9 4 13c3 4 1 9-1 11c-4-4-6-9-8-13c-5 3-10 1-12-3c-5 4-11 3-14-1c-4 4-10 4-13 1c-3 5-6 10-10 15z'],
  afro: ['M60 4c30 0 44 22 40 44c4 20-16 32-40 32S16 68 20 48C16 26 30 4 60 4z', 'M33 54c-3-14 6-22 13-20c5-6 12-6 15-2c6-4 13-2 15 3c8 0 13 9 11 19c-3-3-5-7-6-10c-14 3-29 3-42 0c-2 4-3 7-6 10z'],
  locs: ['M28 90c-8-14-4-50 2-62c10-14 50-14 60 0c6 12 10 48 2 62h-8V56H36v34z', 'M31 60C27 30 42 17 60 17s33 13 29 43c-4-3-6-9-7-16l-6 4l-5-7l-6 6l-5-7l-6 7l-6-6l-5 7l-5-4c-1 7-3 13-7 16z'],
  balding: ['', 'M32 62c-4-10-3-20 2-26c3 4 3 8 2 13c-1 5-2 9-4 13zM88 62c4-10 3-20-2-26c-3 4-3 8-2 13c1 5 2 9 4 13z'], bald: ['', ''],
};
const EYE = { round: [3.4, 4.6], almond: [4, 3.8], wide: [4, 5.4], droopy: [3.6, 4.2], sharp: [4, 3.6], calm: [3.6, 3.6], sparkle: [4, 5.4], narrow: [4, 2.6] };
const LONGCOLLAR = new Set(['longcoat', 'robe', 'scholar', 'waiter', 'postman', 'cardigan', 'traveller']);

function outfitSvg(style, c, body) {
  const wide = body === 'stout' ? 8 : body === 'child' ? -7 : 0, sh = `M${20 - wide} 122C${20 - wide} 100 34 93 50 90h20c16 3 ${30 + wide} 10 ${30 + wide} 32z`;
  let s = cel(sh, c[0], { o: [-4, -3] });
  if (['barista', 'baker', 'overalls', 'pinafore', 'gardener'].includes(style)) s += cel('M42 122V104h36v18z', c[1], { w: 2.2 }) + ln('M44 104L42 91M76 104l2-13', 5.4) + ln('M44 104L42 91M76 104l2-13', 2.4, c[1]) + flat(circ(45, 108, 1.8), c[2], 1.2) + flat(circ(75, 108, 1.8), c[2], 1.2);
  if (LONGCOLLAR.has(style)) s += cel('M48 89l12 20l-9 8L40 94z', shade(c[0], 0.12), { w: 2.2 }) + cel('M72 89L60 109l9 8l11-23z', shade(c[0], 0.12), { w: 2.2 }) + flat('M50 90l10 18l10-18z', c[1], 2);
  else if (style === 'sailor') s += cel('M44 90l16 18l16-18l10 6l-16 20H50L34 96z', c[1], { w: 2.2 }) + cel('M60 108l8 10H52z', c[2], { w: 2 });
  else if (style === 'hoodie') s += cel('M38 96c6-10 38-10 44 0c-6 12-38 12-44 0z', shade(c[0], 0.15), { w: 2.2 }) + ln('M53 104v10M67 104v10', 2, c[1]);
  else if (style === 'poncho') s += cel('M16 122c4-22 24-31 44-31s40 9 44 31z', c[0]) + ln('M22 113c20-12 56-12 76 0', 3, c[1]) + ln('M27 105c18-10 48-10 66 0', 2.4, c[2]);
  else if (['tunic', 'dress', 'fisherman'].includes(style)) s += cel('M46 90c4 10 24 10 28 0l5 3c-4 14-34 14-38 0z', c[1], { w: 2.2 }) + ln('M60 103v17', 2, shade(c[0], 0.5));
  return s;
}
function accessory(a, c) {
  const red = c[2], top = {
    strawHat: cel(circ(60, 32, 48, 11), '#eac877') + cel('M36 30C36 6 84 6 84 30c-8 6-40 6-48 0z', '#f0d389') + ln('M36.5 27c10 6 37 6 47 0', 5, red), beret: cel('M28 30C22 12 46 4 64 6s34 12 28 24c-14 8-54 8-64 0z', red) + ln('M62 7l3-6', 3.4), beanie: cel('M31 36C28 12 44 6 60 6s32 6 29 30z', red) + cel(rr(28, 30, 64, 11, 5), light(red, 0.3)) + cel(circ(60, 5, 6), light(red, 0.5), { w: 2 }),
    bakerHat: cel('M36 32c-18-4-16-24 0-24C40-4 80-4 84 8c16 0 18 20 0 24z', '#fff6df') + cel(rr(34, 26, 52, 10, 3), '#fff6df'), postCap: cel('M32 26C32 8 88 8 88 26z', red) + cel('M30 26h60v8H30z', shade(red, 0.3)) + cel('M42 34h36c6 4 5 8 0 8H42c-5 0-6-4 0-8z', '#3a2a33') + flat(circ(60, 20, 4), '#eeb63f', 1.8), sailorCap: cel('M30 24c0-14 60-14 60 0l-4 10H34z', '#fff6df') + cel(rr(32, 28, 56, 8, 3), '#3f5f8a'),
    topHat: cel('M40 26L38 -4h44l-2 30z', '#4a3a4a') + ln('M40 20h40', 5, red) + cel(circ(60, 28, 33, 7), '#4a3a4a'), headscarf: cel('M30 42C28 14 44 12 60 12s32 2 30 30c-14-13-46-13-60 0z', red) + flat(circ(45, 24, 2), '#fff6df') + flat(circ(60, 19, 2), '#fff6df') + flat(circ(75, 24, 2), '#fff6df'), headband: ln('M32 38c8-20 48-20 56 0', 8) + ln('M32 38c8-20 48-20 56 0', 4, red),
    flowerCrown: [[34, 34], [43, 25], [54, 20], [66, 20], [77, 25], [86, 34]].map(([x, y], i) => cel(circ(x, y, 6.5), i % 2 ? '#f2a6b0' : '#fff3da', { w: 2 }) + flat(circ(x, y, 2), '#eeb63f')).join(''), hairBow: cel('M80 24c-14-12-18 6-4 5c-8 12 12 12 8 1c14 6 12-14-4-6z', red, { w: 2.2 }), hairFlower: [0, 1, 2, 3, 4].map((i) => cel(circ(84 + Math.cos(i * 1.257) * 6, 32 + Math.sin(i * 1.257) * 6, 4.4), '#f2a6b0', { w: 1.8 })).join('') + flat(circ(84, 32, 3), '#eeb63f', 1.5),
    scarf: cel('M40 86c10 8 30 8 40 0c6 4 5 11 0 13c-12 6-28 6-40 0c-5-3-5-9 0-13z', red) + cel('M68 98l12 2l-1 20H66z', red, { w: 2.2 }), bowtie: cel('M60 98l-13-7v14zM60 98l13-7v14z', red, { w: 2.2 }) + flat(circ(60, 98, 3), red, 2), necktie: cel('M56 94h8l4 22l-8 6l-8-6z', red, { w: 2.2 }), necklace: ln('M46 90c4 14 24 14 28 0', 2.4, '#eeb63f') + cel(circ(60, 102, 3.5), red, { w: 1.8 }), earrings: flat(circ(32, 68, 2.6), '#eeb63f', 1.6) + flat(circ(88, 68, 2.6), '#eeb63f', 1.6), pencil: ln('M88 44l12-10', 5) + ln('M88 44l12-10', 2.4, '#eeb63f'), satchel: ln('M34 96l44 26', 6) + ln('M34 96l44 26', 3, '#a5672f'), backpack: ln('M42 92l-4 30M78 92l4 30', 8) + ln('M42 92l-4 30M78 92l4 30', 4.4, '#a5672f'), basket: '',
  };
  return top[a] || '';
}
const HATS = new Set(['strawHat', 'beret', 'bakerHat', 'beanie', 'postCap', 'sailorCap', 'topHat', 'headscarf']);
function faceSvg(f, expr, skin) {
  const [rx, ry] = EYE[f.eyes] || EYE.round, ec = f.eyeColor || '#5a3a28', Lx = 49, Rx = 71, y = 60, dark = shade(skin, 0.45); let s = '';
  const open = (x) => `<ellipse cx="${x}" cy="${y}" rx="${rx + 1.6}" ry="${ry + 1.4}" fill="#fffaf0"/>` + ln(`M${x - rx - 2} ${y - ry * 0.5}Q${x} ${y - ry - 3.6} ${x + rx + 2} ${y - ry * 0.5}`, 2.8) + `<ellipse cx="${x}" cy="${y + 0.4}" rx="${rx * 0.86}" ry="${ry}" fill="${ec}"/><ellipse cx="${x}" cy="${y - 0.4}" rx="${rx * 0.5}" ry="${ry * 0.66}" fill="${INK}"/><circle cx="${x - 1.4}" cy="${y - ry * 0.45}" r="1.3" fill="#fff"/>`;
  const shut = (x, up) => ln(`M${x - 5} ${y + (up ? 1.5 : -1)}q5 ${up ? -7 : 5} 10 0`, 2.8);
  const heart = (x) => `<path d="M0 5C-7 0-6-5-3-5q2 0 3 2q1-2 3-2c3 0 4 5-3 10z" transform="translate(${x} ${y}) scale(1.250)" fill="#dc5648" stroke="${INK}" stroke-width="1.6"/>`;
  const E = { joy: (x) => shut(x, 1), happy: open, sleepy: (x) => shut(x, 0), love: heart, shy: (x) => shut(x, 0), neutral: open }[expr] || open;
  if (f.blush !== 'none' || ['love', 'shy', 'joy'].includes(expr)) s += `<ellipse cx="42" cy="69" rx="5" ry="3" fill="#ee7d6a" opacity=".5"/><ellipse cx="78" cy="69" rx="5" ry="3" fill="#ee7d6a" opacity=".5"/>`;
  if (f.blush === 'freckles') s += [[43, 67], [46, 70], [40, 70], [77, 67], [74, 70], [80, 70]].map(([x, q]) => `<circle cx="${x}" cy="${q}" r=".9" fill="${dark}"/>`).join('');
  s += E(Lx) + E(Rx);
  const bw = { thick: 4, bushy: 5, thin: 1.8 }[f.brows] || 2.8, up = f.brows === 'arched' ? 3 : 1.5, by = expr === 'surprised' ? 46 : 49.5, tilt = { angry: 4, sad: -4, smug: 2, shy: -2.5 }[expr] || 0, bc = f._hair || INK;
  s += ln(`M${Lx - 6} ${by - tilt * 0.6}Q${Lx} ${by - up - 1} ${Lx + 6} ${by + tilt * 0.7}`, bw, shade(bc, 0.35)) + ln(`M${Rx + 6} ${by - (expr === 'smug' ? -2 : tilt * 0.6)}Q${Rx} ${by - up - 1} ${Rx - 6} ${by + (expr === 'smug' ? -1 : tilt * 0.7)}`, bw, shade(bc, 0.35));
  s += ({ pointed: ln('M60 62l3.5 5.500l-4 .5', 1.9, dark), round: ln('M57 67c0 4 7 4 7 0', 2.2, dark), long: ln('M59 60c1 4 4 7 2 9.500c-1 1-3 1-4 0', 2, dark) })[f.nose] || ln('M59 67q1.5 1.5 3 0', 2, dark);
  const M = { neutral: ln('M54 75q6 3 12 0', 2.2), happy: ln('M52 74q8 7 16 0', 2.4), joy: cel('M50 73h20c0 12-20 12-20 0z', '#8e3436', { w: 2.2 }) + flat('M54 80c3-3 9-3 12 0c-3 3-9 3-12 0z', '#e98f8a'), sad: ln('M54 78q6-5 12 0', 2.2), angry: ln('M53 78q7-6 14 0', 2.6), surprised: cel(circ(60, 77, 3.5, 4.5), '#8e3436', { w: 2.2 }), sleepy: ln('M56 76q4 2 8 0', 2.2), love: ln('M52 74q8 8 16 0', 2.4), shy: ln('M56 76q2-2 4 0q2 2 4 0', 2.2), smug: ln('M53 76q8 3 14-3', 2.4) };
  const m = expr === 'neutral' ? { cat: ln('M53 74q3.5 4 7 0q3.5 4 7 0', 2.2), wide: ln('M51 74q9 5 18 0', 2.4), smirk: ln('M54 76q7 2 12-3', 2.2), small: ln('M57 75.500q3 2 6 0', 2.2), smile: ln('M53 74q7 5 14 0', 2.3) }[f.mouth] : null;
  const hc = f._hair || '#8d8894', B = { stubble: `<path d="M35 66c2 16 12 21 25 21s23-5 25-21c-4 6-8 4-12 3c-8-2-18-2-26 0c-4 1-8 3-12-3z" fill="${hc}" opacity=".28"/>`, moustache: '', handlebar: '', goatee: cel('M52 80c4-2 12-2 16 0c0 8-4 12-8 13c-4-1-8-5-8-13z', hc, { w: 2.2 }), short: cel('M34 62c1 20 10 28 26 28s25-8 26-28c-4 8-9 7-13 6c-8-3-18-3-26 0c-4 1-9 2-13-6z', hc, { w: 2.2 }), full: cel('M33 60c-1 24 8 38 27 38s28-14 27-38c-4 9-9 8-13 7c-8-3-20-3-28 0c-4 1-9 2-13-7z', hc, { w: 2.2 }), long: cel('M33 60c-3 28 10 38 14 46c4 8 9 12 13 14c4-2 9-6 13-14c4-8 17-18 14-46c-4 9-9 8-13 7c-8-3-20-3-28 0c-4 1-9 2-13-7z', hc, { w: 2.2 }) };
  s += (B[f.beard] || '') + (['short', 'full', 'long'].includes(f.beard) && !['joy', 'surprised'].includes(expr) ? flat(circ(60, 76, 9, 5), shade(skin, 0.05)) : '') + (m || M[expr] || M.neutral);
  if (['moustache', 'handlebar', 'full', 'long', 'short'].includes(f.beard)) s += cel(f.beard === 'handlebar' ? 'M60 70c-5-3-12 0-18-3c0 8 12 9 18 6c6 3 18 2 18-6c-6 3-13 0-18 3z' : 'M60 70c-4-2-10-1-14 5c5 2 10 1 14-1c4 2 9 3 14 1c-4-6-10-7-14-5z', hc, { w: 2 });
  const gl = { round: [10, 10], square: [10, 8], halfmoon: [9, 6], tiny: [7, 6] }[f.glasses];
  if (gl) s += [Lx, Rx].map((x) => { const d = f.glasses === 'square' ? rr(x - gl[0], y - gl[1], gl[0] * 2, gl[1] * 2, 3) : circ(x, y + (f.glasses === 'halfmoon' ? 3 : 0), gl[0], gl[1]); return `<path d="${d}" fill="#e4f3f1" opacity=".25"/>` + ln(d, 3) + ln(d, 1.2, '#c9a25a'); }).join('') + ln('M58 60h4M39 59l-6-2M81 59l6-2', 2.4);
  return s;
}
/** portraitSvg(look, face) -> svg markup, 120 x 122 */
export function portraitSvg(look = {}, expr = 'neutral') {
  const key = JSON.stringify(look) + expr; if (cache.has(key)) return cache.get(key);
  const skin = look.skin || '#fbd3b4', hc = look.hair?.color || '#6e4028', [back, front] = HAIR[look.hair?.style] || HAIR.tousled, c = look.outfit?.colors || ['#2f8f86', '#fbf1dc', '#c9472f'], acc = look.accessories || [];
  const f = { eyes: 'round', brows: 'soft', nose: 'button', mouth: 'smile', beard: 'none', blush: 'soft', glasses: 'none', ...(look.face || {}), _hair: hc }, hat = acc.find((x) => HATS.has(x));
  const low = ['scarf', 'bowtie', 'necktie', 'necklace', 'satchel', 'backpack'], hd = 'M60 26C80 26 88 40 87 58C86 78 74 88 60 88S34 78 33 58C32 40 40 26 60 26z';
  let s = back ? cel(back, hc, { sh: shade(hc, 0.42), o: [-2, -3] }) : ''; s += cel('M52 80h16v12c0 8-16 8-16 0z', shade(skin, 0.18), { w: 2.2 }) + outfitSvg(look.outfit?.style, c, look.body);
  s += acc.filter((x) => low.includes(x)).map((x) => accessory(x, c)).join('') + cel(circ(32, 61, 5, 7), skin, { w: 2.2 }) + cel(circ(88, 61, 5, 7), skin, { w: 2.2 }) + cel(hd, skin, { o: [-4, -2], t: 0.2 }) + faceSvg(f, expr, skin);
  if (look.body === 'elder') s += ln('M41 71q-1 4 1 7M79 71q1 4-1 7M52 40q8-3 16 0', 1.5, shade(skin, 0.4));
  if (front) s += hat ? `<clipPath id="ph${cache.size}"><path d="M0 28h120v100H0z"/></clipPath><g clip-path="url(#ph${cache.size})">${cel(front, hc, { w: 2.4 })}</g>` : cel(front, hc, { w: 2.4 }) + hl('M46 25q6-4 13-4', 2.4, 0.4);
  s += acc.filter((x) => !low.includes(x)).map((x) => accessory(x, c)).join('');
  const out = `<svg class="pt" viewBox="0 -8 120 130" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round">${s}</g></svg>`;
  if (cache.size > 300) cache.clear(); cache.set(key, out); return out;
}
