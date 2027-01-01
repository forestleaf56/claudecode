// Fighting: swings with hit windows, guard, parry, dodge, stamina, lock-on, bell tones, hit-stop and shake.
import { makeState } from './state.js';
import { tones, foes } from './data.js';
import { makeFx } from './fx.js';
import { brews, OILS } from './tinctures.js';
import { standInPlayer, standInCreatures } from './standins.js';
// hit: fraction of the swing where the blade lands (the character's own clip timing wins when it reports one).
const SWINGS = {
  light1: { dur: 0.5, hit: 0.38, mul: 1, cost: 9, reach: 2.5, arc: 0.95, next: 'light2', stop: 0.055, shake: 0.16 },
  light2: { dur: 0.48, hit: 0.38, mul: 1.05, cost: 9, reach: 2.5, arc: 0.95, next: 'light3', stop: 0.055, shake: 0.18 },
  light3: { dur: 0.68, hit: 0.45, mul: 1.5, cost: 12, reach: 2.7, arc: 1.05, next: 'light1', stop: 0.085, shake: 0.28, stagger: true },
  heavy: { dur: 0.98, hit: 0.55, mul: 2.4, cost: 24, reach: 2.9, arc: 0.8, next: 'light1', stop: 0.13, shake: 0.5, stagger: true },
};
const PARRY = 0.2, DODGE = { dur: 0.52, a: 0.03, b: 0.36, cost: 20 }, TONES = ['toll', 'ember', 'stillness'], CALM = new Set(['idle', 'sleep', 'wander', 'graze', 'return', 'patrol']);
export async function createCombat(ctx) {
  const { THREE, events } = ctx, S = ctx.game = makeState(ctx), fx = ctx.fx = makeFx(ctx);
  if (!ctx.player) standInPlayer(ctx);
  if (!ctx.creatures) standInCreatures(ctx);
  const cd = { toll: 0, ember: 0, stillness: 0 }, dir = new THREE.Vector3(), v = new THREE.Vector3(), fwd = new THREE.Vector3();
  let free = 0, act = null, buffer = null, bufferT = 0, blockAt = -9, now = 0, regenWait = 0, stop = 0, trauma = 0, tone = 0, field = null, comboT = 0, combo = 0, answer = 0, stubborn = 0, guard = 0, echo = 0, dead = false, wasBlocking = false, engaged = 0, slack = 0; // slack: what a slow frame steals from a well-timed press
  const burning = new Map(), seen = new WeakSet(), pushes = [], P = () => ctx.player;
  const alive = c => c.health > 0 && c.state !== 'dead';
  const sfx = (name, position, gain = 1) => events.emit('sfx', { name, position, gain });
  const shake = n => { trauma = Math.min(1, trauma + n); };
  const forward = out => out.set(Math.sin(P().yaw ?? 0), 0, Math.cos(P().yaw ?? 0)); // yaw 0 faces +Z
  const stickYaw = back => { const m = ctx.input?.move, p = P(); if (!m || Math.hypot(m.x, m.y) < 0.3) return (p.yaw ?? 0) + (back ? Math.PI : 0); ctx.camera.getWorldDirection(v); return Math.atan2(v.x, v.z) - Math.atan2(m.x, m.y); };
  const nearest = (range, test) => { const o = P().position; let best = null, bd = range; for (const c of ctx.creatures) { if (!alive(c) || c.passive || (test && !test(c))) continue; const d = Math.hypot(c.position.x - o.x, c.position.z - o.z); if (d < bd) { bd = d; best = c; } } return best; };
  const spend = n => { const p = P(); if (p.stamina < Math.min(n, 6)) { events.emit('winded'); return false; } p.stamina = Math.max(0, p.stamina - n); regenWait = 0.7; return true; };
  function aim(max = 5.5) { // the lock target, or whoever stands roughly where the player is pushing or facing
    const p = P(), want = stickYaw(false), t = p.lockTarget ?? nearest(max, c => Math.cos(Math.atan2(c.position.x - p.position.x, c.position.z - p.position.z) - want) > 0.35);
    if (t) dir.set(t.position.x - p.position.x, 0, t.position.z - p.position.z).normalize(); else dir.set(Math.sin(want), 0, Math.cos(want));
    return dir.lengthSq() < 0.5 ? forward(dir) : dir;
  }
  function start(name) {
    const p = P(), s = SWINGS[name];
    if (name === 'dodge') {
      if (!(S.rune('frost') && inField(p)) && !spend(DODGE.cost * (S.has('g2b') ? 0.6 : 1))) return; const y = stickYaw(true);
      act = { name, t: 0, dur: DODGE.dur, dir: { x: Math.sin(y), z: Math.cos(y) } }; p.play?.('dodge', { duration: act.dur, dir: act.dir }); sfx('dodge', p.position); fx.dust(p.position, 7, 0.6); return;
    }
    if (free > 0) free--; else if (!spend(s.cost * (name !== 'heavy' && S.rune('quickhand') ? 0.67 : 1))) return; aim(); if (!p.play) p.yaw = Math.atan2(dir.x, dir.z); const h = (p.hitFraction?.[name] ?? s.hit) * s.dur;
    act = { name, t: 0, dur: s.dur, a: h - 0.045, b: h + 0.085, dir: { x: dir.x, z: dir.z }, struck: new Set(), swung: false }; p.play?.(name, { duration: s.dur, dir: act.dir }); events.emit('attack', { name });
  }
  // Every blow the player lands goes through here.
  function strike(c, amount, d, opt = {}) {
    if (!alive(c)) return; if (!c.foe) S.foes.arm(c); if (S.buffs.slipwater && opt.source !== 'burn') delete S.buffs.slipwater; let n = amount; const source = opt.source ?? 'axe', first = c.health >= (c.maxHealth ?? c.health);
    if (source === 'axe') {
      if (S.buffs.edge) n *= 1.3; if (opt.heavy && S.has('e2b')) n *= 1.35;
      combo = comboT > 0 ? combo + 1 : 0; comboT = 3; if (S.has('e4a')) n *= 1 + Math.min(5, combo) * 0.06; if (S.has('e4b') && first) n *= 2;
      if (answer > 0) { n *= 2; answer = 0; } if (S.perk('burnbite') && burning.has(c)) n *= 1.3; if (S.perk('punish') && c.state === 'stagger') n *= 1.3;
      for (const k in OILS) if (S.buffs[k] && (OILS[k].includes(c.kind) || (k === 'quench' && burning.has(c)) || (k === 'bellrub' && c.foe.traits.includes('hollow')))) n *= 1.5; if (S.buffs.pitch) c.foe.tarred = 10; if (S.buffs.still) c.foe.mired = 4;
      if (S.rune('tongue')) n *= opt.heavy ? 1.25 : 0.9; if (S.rune('coldstart') && first) n *= 1.5; if (S.rune('thinice') && inField(c)) n *= 1.2; if (S.rune('ringing')) for (const k in cd) if (cd[k] > 0.05) cd[k] = Math.max(0.05, cd[k] - 0.5);
    }
    n = S.foes.struck(c, n, { ...opt, source, field: (c.slow < 0.7 && !!field) || (source === 'axe' && !!S.buffs.silk), through: !!S.buffs.slate }); if (c.foe?.bite) { const b = c.foe.bite; c.foe.bite = 0; P().health = Math.max(1, P().health - b); events.emit('hurt', b); }
    n = Math.max(1, Math.round(n * (0.94 + Math.random() * 0.12))); c.hit ? c.hit(n, d, { stagger: !!opt.stagger, source }) : (c.health -= n);
    if (source === 'axe' && S.rune('rededge') && !dead) P().health = Math.min(S.stats.maxHealth, P().health + Math.min(5, n * 0.05));
    events.emit('damage', { creature: c, amount: n, position: c.position, heavy: !!opt.heavy, source }); check(c);
  }
  function check(c) {
    if (alive(c) || seen.has(c)) return; seen.add(c); if (burning.delete(c) && S.rune('kindling')) { let b = null, bd = 5; for (const o of ctx.creatures) if (o !== c && alive(o) && !o.passive && !burning.has(o)) { const d = Math.hypot(o.position.x - c.position.x, o.position.z - c.position.z); if (d < bd) { bd = d; b = o; } } if (b) { light(b, 4); fx.sparks(b.position, 14); } }
    const kind = c.kind ?? 'husk'; S.data.kills[kind] = (S.data.kills[kind] ?? 0) + 1; S.xp(Math.round(S.foes.xp(c)));
    if (S.perk('freeswing')) free = 3; if (S.has('e3')) P().stamina = Math.min(S.stats.maxStamina, P().stamina + 20);
    if (P().lockTarget === c) setLock(nearest(14)); events.emit('kill', { creature: c, kind, position: c.position });
  }
  function setLock(c) { P().lockTarget = c ?? null; events.emit('lock', c ?? null); }
  const inField = c => !!field && Math.hypot(c.position.x - field.x, c.position.z - field.z) < field.r;
  function light(c, seconds) { if (S.rune('hearth') && !burning.has(c)) S.heal(0.03); burning.set(c, { t: seconds * (S.rune('longcoal') ? 1.5 : 1), tick: 0.5, pow: S.stats.toneDamage }); }
  function toll(k) { // k: 1 for the stroke itself, 0.5 for its echo
    const p = P(), r = 7 * (S.has('t2a') ? 1.4 : 1) * (S.rune('bearing') ? 1.35 : 1) * (k < 1 ? 0.8 : 1), power = 24 * k * S.stats.toneDamage * (S.has('t2b') ? 1.6 : 1) * (S.rune('bearing') ? 0.8 : 1) * (S.buffs.tollwater ? 1.5 : 1); fx.toll(p.position, r); shake(0.55 * k); if (S.rune('bellmetal') && k === 1) guard = 4;
    for (const c of [...ctx.creatures]) {
      const dx = c.position.x - p.position.x, dz = c.position.z - p.position.z, d = Math.hypot(dx, dz) || 1; if (d > r || !alive(c) || c.passive) continue;
      if (S.perk('tollheal') && k === 1) p.health = Math.min(S.stats.maxHealth, p.health + 5); if (S.rune('response')) p.stamina = Math.min(S.stats.maxStamina, p.stamina + 12 * k);
      strike(c, power * (S.rune('knell') && c.health < (c.maxHealth ?? c.health) / 3 ? 2 : 1), { x: dx / d, z: dz / d }, { stagger: true, source: 'toll' });
      const heft = c.kind === 'stag' ? 0.27 : 1; if (S.rune('undertow')) { const m = Math.min(4 * heft, d - 1.7); if (m > 0) push(c, -dx / d, -dz / d, m); } else push(c, dx / d, dz / d, 3 * heft * (S.rune('bellmetal') ? 0.25 : 1) * Math.max(0.1, 1.2 - d / r));
    }
  }
  const push = (c, x, z, metres) => pushes.push({ c, x, z, left: metres });
  function cast(name) {
    const p = P(); if (dead || ctx.inputLocked) return false; if (!S.data.tones.includes(name)) { events.emit('notice', { text: 'You have not been given that note.', kind: 'note' }); return false; }
    if (cd[name] > 0) { sfx('dull', p.position, 0.6); return false; }
    cd[name] = tones[name].cooldown * S.stats.recharge; aim(12); const pow = S.stats.toneDamage, ex = dir.x, ez = dir.z;
    if (S.has('t4b')) { p.stamina = Math.min(S.stats.maxStamina, p.stamina + 25); for (const k in cd) if (k !== name) cd[k] = Math.max(0, cd[k] - 2); }
    act = { name: 'cast', t: 0, dur: 0.6, dir: { x: ex, z: ez } }; p.play?.('cast', { duration: 0.6, dir: act.dir, tone: name }); sfx(name, p.position); events.emit('tone', { name });
    if (name === 'stillness') { const r = 6.5 * (S.rune('deepwater') ? 1.35 : 1) * (S.buffs.hushwater ? 1.3 : 1), t = (S.rune('carried') ? 5 : 7) + (S.perk('longstill') ? 4 : 0) + (S.buffs.hushwater ? 5 : 0); field = { x: p.position.x, z: p.position.z, r, t, full: t }; fx.still(p.position, r); return true; }
    if (name === 'toll') { toll(1); echo = S.rune('second') ? 1 : 0; return true; }
    const all = S.rune('allround'), r = all ? 5.5 : 8.5; if (all) { fx.ring(p.position, r, 0.5, 0xff9a4a); for (let i = 0; i < 4; i++) { v.set(Math.sin(i * 1.571), 0, Math.cos(i * 1.571)); fx.ember(p.position, v, r - 1); } } else fx.ember(p.position, dir, 7); shake(0.25);
    for (const c of [...ctx.creatures]) {
      const dx = c.position.x - p.position.x, dz = c.position.z - p.position.z, d = Math.hypot(dx, dz) || 1; if (d > r || !alive(c) || c.passive) continue;
      if (!all && (dx * ex + dz * ez) / d <= 0.72) continue; const b = S.rune('flashover') && burning.get(c), burst = b ? b.t * 9 * b.pow : 0; if (b) { burning.delete(c); fx.sparks(c.position, 30); }
      strike(c, 16 * pow * (S.rune('longcoal') ? 0.5 : 1) + burst, all ? { x: dx / d, z: dz / d } : { x: ex, z: ez }, { source: 'ember', stagger: !!b }); if (alive(c) && !b) light(c, (4 + (S.has('t3') ? 3 : 0)) * (S.buffs.coalmilk ? 1.5 : 1));
    }
    return true;
  }
  // Drinking takes time and room. A blow that lands during it knocks the dose away; dodging, guarding or swinging puts it back.
  let sip = null, warned = false;
  events.on('charge', ({ creature: c }) => { fx.dust(c.position, 26, 1.6); shake(0.2); sfx('hooves', c.position); });
  events.on('charge:warn', ({ creature: c }) => { fx.ring(c.position, 5, 1.1, 0xe0a050); fx.dust(c.position, 18, 1.4); shake(0.35); sfx('bellow', c.position); events.emit('creature:voice', { kind: c.kind, type: 'alert', position: c.position }); if (!warned) { warned = true; events.emit('notice', { text: 'It bellows before it charges. Step aside late, not early.', kind: 'note' }); } });
  const drink = (id = 'redthread') => { if (sip || dead) return false; const no = S.refuse(id); if (no) { events.emit('notice', { text: no, kind: 'note' }); return false; } if (act) return false; sip = { t: 0, dur: S.foes.drink, id }; P().play?.('drink', { duration: sip.dur }); sfx('uncork', P().position); return true; };
  const spill = () => { const { id } = sip; sip = null; S.take(id); sfx('spill', P().position); fx.dust(P().position, 5, 0.4); events.emit('spilled'); events.emit('notice', { text: brews[id].kind === 'oil' ? 'The oil is spilled.' : 'The dose is spilled.', kind: 'note' }); };
  function hurt(amount, flinch) {
    const firm = !!S.buffs.rootwine; if (sip && flinch && !firm) spill();
    const p = P(), n = amount * (1 - S.stats.armour) * (guard > 0 ? 0.67 : 1) * (S.buffs.slateblood ? 0.75 : 1); p.health -= n; events.emit('hurt', n);
    if (flinch) { shake(0.45); stop = Math.max(stop, 0.06); sfx('hurt', p.position); if (!firm) p.play?.('hurt', { duration: 0.35 }); ctx.input?.rumble?.(0.7, 0.4, 160); }
    if (p.health > 0) return;
    if (S.buffs.secondwick) { delete S.buffs.secondwick; p.health = S.stats.maxHealth / 3; fx.toll(p.position, 4); sfx('light', p.position); events.emit('notice', { text: 'You go out. Then you do not.', kind: 'note' }); return; }
    if (S.has('g4b') && stubborn <= 0) { stubborn = 90; p.health = 25; fx.toll(p.position, 4); sfx('toll', p.position); events.emit('notice', { text: 'The flame holds.', kind: 'note' }); return; }
    sip = null; p.health = 0; dead = p.dead = true; act = null; p.blocking = false; p.play?.('die', { duration: 1.6 }); sfx('death', p.position); setLock(null); events.emit('death');
  }
  ctx.combat = {
    fx, cooldowns: cd, cast, drink, get drinking() { return sip ? sip.t / (sip.dur * 0.82) : -1; }, get dose() { return sip?.id ?? null; }, shake, spendStamina: spend, strike, hitStop: t => { stop = Math.max(stop, t); },
    get act() { return act?.name ?? null; }, get tone() { return TONES[tone]; }, get field() { return field; }, get dead() { return dead; }, get engaged() { return engaged > 0; },
    toneState: n => S.data.tones.includes(n) ? 1 - cd[n] / (tones[n].cooldown * S.stats.recharge) : -1, // -1 unlearned, 0..1 recharge
    damagePlayer(amount, from, attacker) {
      const p = P(); if (dead || ctx.inputLocked) return 'dodged'; amount = S.foes.blow(attacker, amount) * (S.rune('blueflame') && burning.has(attacker) ? 0.8 : 1);
      if (act?.name === 'dodge' && act.t > DODGE.a - slack && act.t < DODGE.b + slack) { if (S.perk('dodgeback')) p.stamina = Math.min(S.stats.maxStamina, p.stamina + 18); events.emit('dodged'); return 'dodged'; }
      const dx = (from?.x ?? p.position.x) - p.position.x, dz = (from?.z ?? p.position.z) - p.position.z, d = Math.hypot(dx, dz) || 1; forward(fwd);
      if (p.blocking && (fwd.x * dx + fwd.z * dz) / d > 0.1) {
        v.set(p.position.x + dx / d * 0.7, p.position.y + 1.25, p.position.z + dz / d * 0.7);
        if (now - blockAt < PARRY * (S.has('g2a') ? 1.5 : 1) + slack) {
          fx.sparks(v, 40); sfx('parry', v); shake(0.35); stop = 0.14; answer = S.has('g4a') ? 4 : 0; p.play?.('parry', { duration: 0.35 }); p.stamina = Math.min(S.stats.maxStamina, p.stamina + 15); ctx.input?.rumble?.(0.8, 0.6, 120);
          if (attacker && alive(attacker)) { strike(attacker, 4 + (S.rune('thorn') ? 0.8 * S.stats.damage : 0), { x: dx / d, z: dz / d }, { stagger: true, source: 'parry' }); push(attacker, dx / d, dz / d, 0.8); } if (S.perk('parrytoll')) { fx.toll(p.position, 4.5); sfx('toll', p.position, 0.5); for (const c of [...ctx.creatures]) if (alive(c) && !c.passive && Math.hypot(c.position.x - p.position.x, c.position.z - p.position.z) < 4.5) strike(c, 12 * S.stats.toneDamage, { x: dx / d, z: dz / d }, { stagger: true, source: 'toll' }); }
          events.emit('parry'); return 'parried';
        }
        const cost = amount * (S.perk('stoneguard') ? 0.73 : 1.1); fx.sparks(v, 12); sfx('block', v); shake(0.2); regenWait = 0.9;
        if (p.stamina >= cost * 0.6) { p.stamina = Math.max(0, p.stamina - cost); hurt(amount * 0.12, false); return 'blocked'; }
        p.stamina = 0; events.emit('guardbreak');
      }
      if (act && act.name !== 'cast' && act.name !== 'heavy' && !S.buffs.rootwine) act = null; hurt(amount, true); push(p, -dx / d, -dz / d, 0.35); return 'hit';
    },
    reset() { guard = echo = 0; act = buffer = field = sip = null; fx.stillFade(0); burning.clear(); pushes.length = 0; dead = P().dead = false; stop = trauma = engaged = 0; setLock(null); for (const c of ctx.creatures) c.slow = 1; },
  };
  S.foes.api.burning = c => burning.has(c); S.foes.api.call = (c, n) => { events.emit('creature:voice', { kind: c.kind, type: 'alert', position: c.position }); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, m = ctx.spawnCreature?.(c.kind === 'stag' ? 'hound' : c.kind, c.position.x + Math.cos(a) * 9, c.position.z + Math.sin(a) * 9); if (m) { S.foes.arm(m, { level: Math.max(1, c.foe.level - 3), hp: 0.55, xp: 0.3 }); m.caller = c; events.emit('called', m); } } };
  events.on('tones:reset', () => { for (const k in cd) cd[k] = 0; });
  S.refresh(); P().health ??= S.stats.maxHealth; P().stamina ??= S.stats.maxStamina;
  function input(dt) {
    const i = ctx.input, p = P(); if (!i || dead) return;
    if (ctx.inputLocked) { p.blocking = wasBlocking = false; buffer = null; return; }
    if (i.pressed('attack')) { buffer = 'light'; bufferT = 0.35; } if (i.pressed('heavy')) { buffer = 'heavy'; bufferT = 0.35; } if (i.pressed('dodge')) { buffer = 'dodge'; bufferT = 0.3; }
    const step = (i.pressed('toneNext') ? 1 : 0) - (i.pressed('tonePrev') ? 1 : 0); if (step) { tone = (tone + step + 3) % 3; sfx('tick'); }
    if (i.pressed('cast') && !act) cast(TONES[tone]);
    if (i.pressed('tone1')) { tone = 0; if (!act) cast('toll'); } if (i.pressed('tone2')) { tone = 1; if (!act) cast('ember'); } if (i.pressed('tone3')) { tone = 2; if (!act) cast('stillness'); }
    if (i.pressed('heal')) { drink(); } const pick = (i.pressed('quickNext') ? 1 : 0) - (i.pressed('quickPrev') ? 1 : 0); if (pick && S.reach(pick)) sfx('tick'); if (i.pressed('quick')) { const id = S.hand; id ? drink(id) : events.emit('notice', { text: 'Nothing to hand. What you brew comes here.', kind: 'note' }); }
    if (sip && (buffer || i.held('block'))) sip = null;
    if (i.pressed('lockon')) setLock(p.lockTarget ? null : nearest(24, c => { v.copy(c.position).project(ctx.camera); return v.z < 1 && Math.abs(v.x) < 1; }) ?? nearest(10));
    const b = i.held('block') && !act; if (b && (!wasBlocking || i.pressed('block'))) { blockAt = now; sfx('raise', p.position, 0.5); } p.blocking = wasBlocking = b;
    if (buffer && (bufferT -= dt) <= 0) buffer = null;
    if (!buffer) return; const s = act && SWINGS[act.name];
    if (!act || (buffer === 'dodge' && act.name !== 'dodge' && act.t > 0.08 && !(s && act.t > act.a && act.t < act.b)) || (s && buffer !== 'dodge' && act.t > act.b + 0.06)) {
      const n = buffer !== 'light' ? buffer : s?.next ?? 'light1'; buffer = null; start(n);
    }
  }
  function swing(dt) {
    if (!act) return; const p = P(), s = SWINGS[act.name]; act.t += dt;
    if (act.name === 'dodge' && !p.play) { const k = 8.5 * dt * (1 - act.t / act.dur * 0.6); p.position.x += act.dir.x * k; p.position.z += act.dir.z * k; }
    if (s && act.t >= act.a && !act.swung) { act.swung = true; fx.swing(p.position, Math.atan2(act.dir.x, act.dir.z), act.name, s.reach / 2.5, act.name === 'heavy' ? 0.26 : 0.2); sfx(act.name === 'heavy' ? 'heavy' : 'swing', p.position); if (act.name === 'heavy') shake(0.12); }
    if (s && act.t >= act.a && act.t - dt <= act.b) for (let i = ctx.creatures.length - 1; i >= 0; i--) {
      const c = ctx.creatures[i]; if (!c || !alive(c) || c.passive || act.struck.has(c)) continue; const dx = c.position.x - p.position.x, dz = c.position.z - p.position.z, d = Math.hypot(dx, dz), heavy = act.name === 'heavy', wide = S.has('e2a') && !heavy;
      if (d > s.reach + (c.radius ?? 0.45) || Math.abs(c.position.y - p.position.y) > 3 || (dx * act.dir.x + dz * act.dir.z) / (d || 1) < Math.cos(s.arc * (wide ? 1.6 : 1))) continue;
      if (act.struck.size && !wide && !heavy) continue;
      act.struck.add(c); fx.blood(c.position, act.dir, c.kind); sfx(heavy ? 'chop' : 'hit', c.position); strike(c, S.stats.damage * s.mul, act.dir, { heavy, stagger: s.stagger }); if (act?.struck.size === 1) S.wear();
      if (heavy && S.perk('heavytoll') && act.struck.size === 1) { fx.toll(p.position, 4.5); sfx('toll', p.position, 0.5); for (const o of [...ctx.creatures]) { const ox = o.position.x - p.position.x, oz = o.position.z - p.position.z, l = Math.hypot(ox, oz) || 1; if (alive(o) && !o.passive && l < 4.5) strike(o, 12 * S.stats.toneDamage, { x: ox / l, z: oz / l }, { stagger: true, source: 'toll' }); } }
      if (heavy && S.perk('heavyburn') && alive(c)) light(c, 4); stop = Math.max(stop, s.stop); shake(s.shake); ctx.input?.rumble?.(s.shake, 0.4, 90);
    }
    if (act && act.t >= act.dur) act = null;
  }
  return {
    update(dt) {
      const p = P(); now += dt; slack = Math.max(0, dt - 1 / 30); const frozen = !!ctx.paused;
      if (stop > 0) stop -= dt; ctx.timeScale = frozen ? 0 : stop > 0 ? 0.05 : dead ? 0.35 : 1; const sdt = dt * ctx.timeScale;
      input(sdt); swing(sdt); if (sip && (sip.t += sdt) >= sip.dur * 0.82) { const { id } = sip; sip = null; S.use(id, true); } if (!frozen) { S.update(sdt); if (stubborn > 0) stubborn -= sdt; if (guard > 0) guard -= sdt; if (echo > 0 && (echo -= sdt) <= 0 && !dead) { sfx('toll', p.position, 0.5); toll(0.5); } if (answer > 0) answer -= sdt; }
      if (comboT > 0) comboT -= sdt; for (const k in cd) if (cd[k] > 0 && (cd[k] = Math.max(0, cd[k] - sdt)) === 0 && S.data.tones.includes(k)) events.emit('toneready', k);
      if (regenWait > 0) regenWait -= sdt; else if (!dead) p.stamina = Math.min(S.stats.maxStamina, p.stamina + 30 * sdt * S.stats.regen * (S.buffs.wind ? 2 : 1) * (S.buffs.slateblood ? 0.67 : 1) * (S.heavy ? 0.7 : 1) * (p.blocking ? 0.4 : 1) * (field && S.rune('heldbreath') && inField(p) ? 2 : 1));
      for (let i = pushes.length - 1; i >= 0; i--) { const q = pushes[i], k = Math.min(q.left, (q.left * 9 + 0.4) * sdt); q.c.position.x += q.x * k; q.c.position.z += q.z * k; if ((q.left -= k) < 0.02) pushes.splice(i, 1); }
      for (const [c, b] of burning) { b.t -= sdt; b.tick -= sdt; if (sdt) fx.burn(c.position); if (b.tick <= 0) { b.tick = 0.5; strike(c, 4.5 * b.pow, { x: 0, z: 0 }, { source: 'burn' }); } if (b.t <= 0 || !alive(c)) burning.delete(c); }
      if (field) { field.t -= sdt; if (S.rune('carried')) { field.x = p.position.x; field.z = p.position.z; fx.stillMove(p.position); } fx.stillFade(Math.min(1, Math.max(0, field.t)) * Math.min(1, Math.max(0, field.full - field.t) * 4)); if (field.t <= 0) { const held = S.rune('lastword') ? ctx.creatures.filter(c => alive(c) && !c.passive && inField(c)) : null, x = field.x, z = field.z; field = null; fx.stillFade(0); if (held?.length) { sfx('crack', p.position, 0.6); for (const c of held) { const dx = c.position.x - x, dz = c.position.z - z, d = Math.hypot(dx, dz) || 1; strike(c, 26 * S.stats.toneDamage, { x: dx / d, z: dz / d }, { stagger: true, source: 'stillness' }); } } } }
      engaged = Math.max(0, engaged - sdt); let near = 999;
      for (let i = ctx.creatures.length - 1; i >= 0; i--) {
        const c = ctx.creatures[i]; if (!c) continue; if (!c.foe) S.foes.arm(c); check(c); if (!alive(c)) continue; if (sdt > 0 && c.state !== 'idle') S.foes.tick(c, sdt); const d = Math.hypot(c.position.x - p.position.x, c.position.z - p.position.z);
        if (!c.passive) { near = Math.min(near, d); if (d < 26 && !CALM.has(c.state)) engaged = 4; }
        c.slow = field && Math.hypot(c.position.x - field.x, c.position.z - field.z) < field.r ? (S.has('t4a') ? 0.06 : 0.3) * (c.foe?.speed ?? 1) : c.foe?.speed ?? 1; if (c.foe?.mired > 0) c.slow *= 0.67;
      }
      if (!frozen) S.mood = engaged > 0 ? 'combat' : near < 55 ? 'tension' : 'explore'; S.nearest = near;
      const l = p.lockTarget; if (l && (!alive(l) || Math.hypot(l.position.x - p.position.x, l.position.z - p.position.z) > 30)) setLock(null);
      fx.update(frozen ? 0 : stop > 0 ? dt * 0.3 : dt); trauma = Math.max(0, trauma - dt * 1.7);
      const amp = trauma * trauma * (S.shakeScale ?? 1);
      if (amp > 0.0001 && !ctx.headless && !ctx.inputLocked) { // after the player camera has settled for this frame
        const w = now * 31; ctx.camera.rotateX((Math.sin(w) + Math.sin(w * 1.7)) * 0.011 * amp); ctx.camera.rotateY((Math.sin(w * 1.2 + 2) + Math.sin(w * 2.1)) * 0.011 * amp); ctx.camera.rotateZ(Math.sin(w * 0.9 + 4) * 0.02 * amp);
      }
    },
  };
}
