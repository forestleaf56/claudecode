// What makes one beast unlike another: level, difficulty and traits. Every trait has an answer the player can find by looking or by trying.
import { foes } from './data.js';
export const DIFFICULTY = [
  { name: 'Gentle', text: 'For the story and the walking.', hp: 0.75, hurt: 0.55, drink: 0.8, charge: 0.28, dregs: 0.6 }, { name: 'Even', text: 'As it was meant.', hp: 1, hurt: 1, drink: 1.5, charge: 0.5, dregs: 1 },
  { name: 'Hard', text: 'Mistakes are paid for.', hp: 1.25, hurt: 1.4, drink: 1.6, charge: 0.6, dregs: 1.2 }, { name: 'Unforgiving', text: 'Two mistakes are paid for.', hp: 1.5, hurt: 1.9, drink: 1.7, charge: 0.72, dregs: 1.4 }];
// tell: shown the first time it matters. clue: what tracks say. weak: written in the bestiary once known.
// struck(c, o) gives a damage factor; o = { source, heavy, stagger, field, day }. tick(c, dt, api) runs while it lives.
export const traits = {
  plated: { name: 'Plated', tell: 'The axe skids off. Break its stance first.', clue: 'Bark is scraped off to the height of a gate, and there are flakes of slate in the scrape.', weak: 'Turns the axe until a parry or a heavy swing breaks its stance.',
    struck(c, o) { if (o.stagger || o.source === 'parry') { c.foe.open = 3.5; return 1; } if (o.through) return 1; return o.source === 'axe' && !(c.foe.open > 0) ? 0.35 : 1; }, tick(c, dt) { if (c.foe.open > 0) c.foe.open -= dt; } },
  mender: { name: 'Mender', tell: 'The wound closes as you watch. Fire would keep it open.', clue: 'Blood in the grass, and then clean grass, and the same stride going on.', weak: 'Heals steadily unless it is burning.',
    tick(c, dt, api) { if (!api.burning(c) && !(c.foe.tarred > 0) && c.health < c.maxHealth) c.health = Math.min(c.maxHealth, c.health + c.maxHealth * 0.018 * dt); } },
  shrouded: { name: 'Shrouded', tell: 'You strike mist. Stillness might make it settle.', clue: 'The dew is undisturbed. Whatever stood here did not altogether arrive.', weak: 'Half here. Only Stillness holds it fast enough to strike.',
    struck: (c, o) => o.field ? 1.35 : o.source === 'axe' ? 0.3 : 0.7 },
  hollow: { name: 'Hollow', tell: 'It rings when it is hit. Toll would shake it to pieces.', clue: 'Something has been knocking its head on the stones, and listening.', weak: 'Empty as a bell. Toll does it treble harm.', struck: (c, o) => o.source === 'toll' ? 3 : 0.8 },
  furious: { name: 'Furious', tell: 'It is hurt, and worse for it.', clue: 'A fence broken, and then the pieces broken.', weak: 'Below half its strength it strikes half as hard again. Finish quickly, or keep off.',
    blow: c => c.health < c.maxHealth * 0.5 ? 1.5 : 1, tick(c) { if (c.health < c.maxHealth * 0.5) c.foe.speed = c.foe.base * 1.18; } },
  quick: { name: 'Quick', tell: 'Too fast to chase. Let it come.', clue: 'The prints are twice as far apart as they ought to be.', weak: 'Quick on its feet and thin in the bone. A parry does it double harm.', speed: 1.28, struck: (c, o) => o.source === 'parry' || c.state === 'stagger' ? 1.9 : 1 },
  caller: { name: 'Caller', tell: 'It is calling. Something answers.', clue: 'Many small prints, arriving late and from several sides.', weak: 'Calls for help twice. A staggered throat cannot call.',
    tick(c, dt, api) { const f = c.health / c.maxHealth, due = c.foe.called ? 0.3 : 0.65; if ((c.foe.called ?? 0) < 2 && f < due && c.state !== 'stagger') { c.foe.called = (c.foe.called ?? 0) + 1; api.call(c, 2); } } },
  barbed: { name: 'Barbed', tell: 'Its hide bites back at short swings.', clue: 'Tufts of wool on the thorns, and no thorn-bush.', weak: 'Light swings cost you blood. Heavy swings and tones do not.', struck(c, o) { if (o.source === 'axe' && !o.heavy && !o.stagger) c.foe.bite = 3; return 1; } },
  nightfed: { name: 'Night-fed', tell: 'The dark is feeding it.', clue: 'A bed in the shade, moved with the sun, and moved again.', weak: 'Weak by daylight. At night it is a third stronger.', struck: (c, o) => o.day ? 1.4 : 0.85, blow: (c, day) => day ? 0.75 : 1.3 },
  bonded: { name: 'Bonded', tell: 'They hold each other up. Stillness would part them.', clue: 'Two trails, which never once cross and never once part.', weak: 'While another of them stands near, blows are shared. Inside Stillness they stand alone.',
    struck: (c, o, api) => o.field || !api.kin(c) ? 1.2 : 0.55 },
};
export const traitIds = Object.keys(traits);
// Weight of each kind against a player of its own level, set from `playtest --part fair`: [health, harm].
const HEFT = { husk: [1.1, 1.45], hound: [1.35, 1.7], stag: [1.05, 0.85] };
export function makeFoes(ctx, S) {
  const day = () => ctx.time.hour > 6.5 && ctx.time.hour < 18.5;
  const api = { burning: () => false, call() {}, kin: c => ctx.creatures.some(o => o !== c && o.health > 0 && o.foe?.pack && o.foe.pack === c.foe.pack && Math.hypot(o.position.x - c.position.x, o.position.z - c.position.z) < 14) };
  const know = (c, id) => { const b = S.data.bestiary, k = `trait:${id}`; if (b[k]) return; b[k] = 1; ctx.events.emit('notice', { text: traits[id].tell, kind: 'note' }); };
  // The mire-stag's charge: it stops dead, rears its head and bellows for a second, then winds up for twice its usual time and comes from further off.
  // charging: 0 no, 4 bellowing, 1 ready, 2 on its way, 3 landed.
  function charge(c, dt) {
    const f = c.foe; f.calm ??= 9; f.charging ??= 0;
    if (!f.charging) { if (c.state !== 'idle' && c.state !== 'patrol' && c.state !== 'attack' && (f.calm -= dt) <= 0) { f.charging = 4; f.roar = 1.1; f.keep = [c.K.wind, c.K.reach, c.K.speed]; c.K.speed = 0; c.K.reach = 0.1; c.an?.start?.('howl', 1.1); ctx.events.emit('charge:warn', { creature: c }); } return; }
    if (f.charging === 4) { if ((f.roar -= dt) <= 0) { f.charging = 1; c.K.wind = f.keep[0] * 2; c.K.reach = f.keep[1] * 1.35; c.K.speed = f.keep[2]; } return; }
    if (f.charging === 1) { if (c.state === 'attack') { f.charging = 2; ctx.events.emit('charge', { creature: c, seconds: c.K.wind }); } return; }
    if (c.state !== 'attack') { [c.K.wind, c.K.reach, c.K.speed] = f.keep; f.charging = 0; f.calm = 13 + Math.random() * 5; }
  }
  const F = {
    api, day,
    /** Sets level, name and traits once. Anything that turns up unannounced is dressed for the player's own level. */
    arm(c, o = {}) {
      const D = DIFFICULTY[S.data.difficulty] ?? DIFFICULTY[1], level = Math.max(1, Math.round(o.level ?? S.data.level + (o.over ?? 0))), ring = S.data.cycle ?? 0, list = [...(o.traits ?? [])];
      if (ring && !list.length && Math.random() < 0.25 + ring * 0.1) list.push(traitIds[Math.floor(Math.random() * traitIds.length)]);
      const [bulk, bite] = HEFT[c.kind] ?? [1, 1], hp = (1 + (level - 1) * 0.085) * D.hp * bulk * (level < 2 ? 1.15 : 1) * (o.hp ?? 1) * (1 + ring * 0.25), base = list.reduce((n, t) => n * (traits[t].speed ?? 1), 1) * (o.speed ?? 1);
      c.foe = { level, name: o.name ?? null, traits: list, hurt: (1 + (level - 1) * 0.042) * D.hurt * bite * (level < 2 ? 0.98 : 1) * (o.hurt ?? 1) * (1 + ring * 0.12), xp: (1 + (level - 1) * 0.1) * (o.xp ?? 1), base, speed: base, pack: o.pack ?? null, hunt: o.hunt ?? null, drop: o.drop ?? null };
      const left = c.health / (c.maxHealth ?? c.health); c.maxHealth = Math.round((c.maxHealth ?? c.health) * hp); c.health = c.maxHealth * left; // a blow may land before this does
      if (o.scale) { c.group?.scale?.multiplyScalar(o.scale); if (c.K?.reach) c.K.reach *= 0.4 + 0.6 * o.scale; if (c.height) c.height *= o.scale; c.radius = (c.radius ?? 0.45) * o.scale; } return c;
    },
    struck(c, n, o) { if (!c.foe) return n; if (c.foe.floor) { const room = c.health - c.foe.floor; if (room <= 1) return 1; n = Math.min(n, room); } o.day = day(); for (const t of c.foe.traits) { const m = traits[t].struck?.(c, o, api) ?? 1; if (m < 0.6 || c.foe.bite) know(c, t); n *= m; } return n; }, // floor: health that blows cannot get below, until whoever set it takes it away
    /** Seconds a drink takes, and so how much room it needs. */
    get drink() { return (DIFFICULTY[S.data.difficulty] ?? DIFFICULTY[1]).drink; },
    /** How much a dose leaves behind. */
    get dregs() { return (DIFFICULTY[S.data.difficulty] ?? DIFFICULTY[1]).dregs; },
    blow(c, n) { if (!c?.foe) return n; if (c.foe.charging === 2) { c.foe.charging = 3; return (DIFFICULTY[S.data.difficulty] ?? DIFFICULTY[1]).charge * S.stats.maxHealth / Math.max(0.2, 1 - S.stats.armour); } for (const t of c.foe.traits) { const m = traits[t].blow?.(c, day()) ?? 1; if (m > 1.2) know(c, t); n *= m; } return n * c.foe.hurt; },
    tick(c, dt) { if (!c.foe) return; if (c.foe.tarred > 0) c.foe.tarred -= dt; if (c.foe.mired > 0) c.foe.mired -= dt; if (c.kind === 'stag' && c.K && dt) charge(c, dt); for (const t of c.foe.traits) { const h = c.health; traits[t].tick?.(c, dt, api); if (c.health > h && c.state !== 'idle') { c.foe.healed = (c.foe.healed ?? 0) + c.health - h; if (c.foe.healed > c.maxHealth * 0.06) know(c, t); } } },
    know: id => { S.data.bestiary[`trait:${id}`] = 1; }, known: id => !!S.data.bestiary[`trait:${id}`], xp: c => (foes[c.kind] ?? foes.husk).xp * (c.foe?.xp ?? 1),
  };
  return F;
}
