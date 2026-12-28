// Bell-runes: rubbings cut into the axe and the three hand-bells. Each changes how a tone or a blow behaves, and most of them take something for it.
// A rune belongs to whoever has done the thing that earns it, so nothing but the choice of which are worn is ever saved: old saves have theirs at once.
// from: the wayside bell it is rubbed from, or how many paid hunting slips the board wants for it.
export const SLOTS = { toll: ['toll'], ember: ['ember'], stillness: ['stillness'], axe: ['axe', 'axe2'] }; // the second axe rune needs the forge at Tarnhold
export const runes = {
  bearing: { kind: 'toll', name: 'Bearing', from: 'gosling', text: 'The Toll carries a third further, and strikes a fifth softer.' },
  undertow: { kind: 'toll', name: 'Undertow', from: 'ferryman', text: 'The Toll draws them in, instead of throwing them back.' },
  second: { kind: 'toll', name: 'Second Stroke', from: 'threepenny', text: 'A heartbeat after the Toll, it sounds again, half as hard, wherever you are.' },
  knell: { kind: 'toll', name: 'Knell', from: 4, text: 'The Toll strikes twice as hard at anything with less than a third of its life left.' },
  response: { kind: 'toll', name: 'Response', from: 1, text: 'Each one that the Toll strikes gives you back 12 stamina.' },
  bellmetal: { kind: 'toll', name: 'Bellmetal', from: 18, text: 'For four seconds after the Toll, blows do you a third less harm. It hardly pushes.' },
  kindling: { kind: 'ember', name: 'Kindling', from: 'smoulder', text: 'What dies burning sets light to the nearest one beside it.' },
  longcoal: { kind: 'ember', name: 'Long Coal', from: 2, text: 'What Ember lights burns half as long again. The first touch is half as hot.' },
  flashover: { kind: 'ember', name: 'Flashover', from: 14, text: 'Ember on something already burning spends the whole fire at once, and staggers it.' },
  hearth: { kind: 'ember', name: 'Hearth', from: 'evenfall', text: 'Each one newly set alight gives you back 3% of your health.' },
  allround: { kind: 'ember', name: 'All Round', from: 'wether', text: 'Ember goes out on every side of you, but not so far.' },
  blueflame: { kind: 'ember', name: 'Blue Flame', from: 22, text: 'Whatever is burning does you a fifth less harm.' },
  deepwater: { kind: 'stillness', name: 'Deep Water', from: 'lull', text: 'The Stillness lies a third wider.' },
  heldbreath: { kind: 'stillness', name: 'Held Breath', from: 'merrow', text: 'Inside the Stillness your stamina returns twice as fast.' },
  thinice: { kind: 'stillness', name: 'Thin Ice', from: 6, text: 'The axe bites a fifth deeper into anything held in the Stillness.' },
  carried: { kind: 'stillness', name: 'Carried Quiet', from: 'nobody', text: 'The Stillness walks with you. It lasts five seconds, instead of seven.' },
  frost: { kind: 'stillness', name: 'Frost on the Rope', from: 27, text: 'Inside the Stillness a dodge costs nothing.' },
  lastword: { kind: 'stillness', name: 'Last Word', from: 11, text: 'When the Stillness ends, it breaks, and strikes everything that it held.' },
  tongue: { kind: 'axe', name: 'Heavy Tongue', from: 'gable', text: 'Heavy swings land a quarter harder. Light ones land a tenth softer.' },
  quickhand: { kind: 'axe', name: 'Quick Hand', from: 'patience', text: 'Light swings cost a third less stamina.' },
  rededge: { kind: 'axe', name: 'Red Edge', from: 32, text: 'A little of what the axe takes comes back to you as health, never more than 5 at a blow.' },
  ringing: { kind: 'axe', name: 'Ringing Steel', from: 'lodestar', text: 'Each blow that lands brings all three tones nearer by half a second.' },
  coldstart: { kind: 'axe', name: 'Cold Start', from: 8, text: 'The first blow on something unhurt lands half as hard again.' },
  thorn: { kind: 'axe', name: 'Thorn', from: 40, text: 'A parry hurts whoever struck.' },
};
export const owned = (id, data) => { const f = runes[id]?.from; return typeof f === 'number' ? (data.board?.done ?? 0) >= f : data.bells?.[f] === 'mended'; };
export const slotOpen = (slot, data) => slot !== 'axe2' || !!data.flags?.['hold-forge'];
/** Puts a rune in, or takes it out if it is in. The oldest gives way when its slots are full. */
export function toggle(id, data) {
  const r = runes[id]; if (!r || !owned(id, data)) return false; const w = data.runes ??= {}, s = SLOTS[r.kind].filter(k => slotOpen(k, data)), at = s.find(k => w[k] === id);
  if (at) { delete w[at]; return true; } const free = s.find(k => !w[k]); if (free) w[free] = id; else { if (s.length > 1) w[s[0]] = w[s[1]]; w[s.at(-1)] = id; } return true;
}
/** The runes in force. Anything unknown, unearned or in the wrong place in a save counts for nothing. */
export const worn = data => new Set(Object.entries(data.runes ?? {}).filter(([slot, id]) => runes[id] && SLOTS[runes[id].kind].includes(slot) && slotOpen(slot, data) && owned(id, data)).map(([, id]) => id));
