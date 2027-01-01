// Going below ground. While `ctx.under` is set, the Reach above sleeps and is not drawn; footing, water, walls, light and prompts come from
// the delve. Nothing outside is changed for good: everything taken over here is put back on the way out. The delve itself is only loaded at its door.
const STEP = 0.7, ASLEEP = new Set(['terrain', 'water', 'vegetation', 'village', 'npcs']);
const BOWL = ['bowl1', 'bowl2', 'bowl3'], DOOR = [-425.9, 585.6, -1.56], mouth = { x: -425.6, z: 585.6 };
// What the caption says at each step. One line, about what is wanted and never how.
const LINES = ['A small bell hangs by the grating.', 'Roots have closed the north way.', 'Three great lamps have gone out.', 'The water has gone down a step.', 'Two bells hang over the beds.', 'The stair in the pool goes on down.', 'Look behind the door.', 'Give the great bell its voice.', 'Go up into the light.'];
export function createDelve(ctx, { E, S, fade, sfx, spot, clear, beats }) {
  const { THREE, events } = ctx, { g } = E, P = () => ctx.player, say = text => events.emit('notice', { text, kind: 'note' }), v = new THREE.Vector3(), w = new THREE.Vector3(), fwd = new THREE.Vector3(), sky = new THREE.Color(), amb = new THREE.Color(), grey = new THREE.Color(), rip = new THREE.Vector4();
  const knows = () => ['toll', 'ember', 'stillness'].every(t => S.data.tones.includes(t)), D = () => S.data.delve;
  // The story is never behind the rooms. Both move in one call, so no save can hold one without the other; older saves that do are put right here.
  const TALE = ['mouth', 'lamps', 'beds', 'door', 'leck', 'bell', 'ansel'], keepUp = () => { const s = D().step, due = s > 7 ? 'ansel' : s > 5 ? 'leck' : s > 2 ? 'beds' : ''; if (due && g.active('undercroft') && TALE.indexOf(g.stage('undercroft')) < TALE.indexOf(due)) g.to('undercroft', due); };
  let plan = null, view = null, busy = false, stale = 0;
  // The door. Until the quest is at its first stage, which has a prompt of its own, this is the way in.
  if (ctx.village) spot(() => mouth, 3.4, () => g.stage('undercroft') === 'mouth' && knows() ? '' : 'Look into the undercroft', () => {
    if (!knows()) E.tell('mouth', { start: () => 'a', nodes: { a: { say: [['', 'A bell too heavy to raise, lying on its side in the bank. Steps go down inside it. Somewhere below there is a grating, and a small bell beside it, and past that the dark is too thick for the lantern.'], ['isaura', 'Three notes, and I have not got them all. Not yet.']] } } });
    else if (!g.started('undercroft')) { g.start('undercroft'); E.begin('mouth', { owner: 'undercroft' }); } else enter('undercroft', { known: D().step > 0 && D().step < 8 });
  });
  async function open() { // fetched and built the first time; kept for a while in case she comes back
    if (view) return; const [p, m] = await Promise.all([import('../world/delve/plan.js'), import('../world/delve/view.js')]); plan = p; view = await m.createView(ctx);
  }
  async function enter(id = 'undercroft', { rest = null, known = false } = {}) {
    if (busy || ctx.under) return; busy = true; S.lock('delve', true);
    try { await fade(async () => {
      try { await open(); if (ctx.creatureKinds && !ctx.creatureKinds.includes('unrung')) ctx.loadCreature?.('unrung').catch(() => {}); } catch (e) { console.error('[delve]', e); D().in = null; say('The stair is blocked for now. Try again in a little while.'); return; }
      clear(); ctx.combat?.reset(); D().in = D().id = id; ctx.under = makeUnder(); ctx.under.begin(rest); if (known) say('You go down the way you know, as far as you had come.');
    }); } finally { busy = false; S.lock('delve', false); }
  }
  function leave(place = true) { const u = ctx.under; if (!u) return; u.end(); ctx.under = null; D().in = null; stale = 90; if (place) S.teleport(DOOR[0], DOOR[1], DOOR[2]); }
  function makeUnder() {
    const [ox, oy, oz] = plan.ORIGIN, X = x => x - ox, Z = z => z - oz, d = D(), ground = ctx.ground, phys = ctx.actorPhysics, solid = view.solid, kept = [], hidden = new Map(), had = {}, colliders = [], foes = [], G = view.G, B = view.B, L = view.level, F = plan.LEVEL;
    let chunk = 'throat', flood = 0, fight = null, wantLv = { ...L }, tick = 0, slam = [0, 0.8], told = new Set(), churn = 0, halfway = false, braced = false, rung = new Set(), bossC = null, spent = {}, fill = 0.02, stood = 0, lifted = 0;
    const cell = (a, x, z) => { const i = Math.round((x - solid.x0) / solid.C), j = Math.round((z - solid.z0) / solid.C); return i < 0 || j < 0 || i >= solid.NX || j >= solid.NZ ? 9 : a[j * solid.NX + i]; };
    const grad = (f, x, z) => { const e = 0.06, a = f(x + e, z) - f(x - e, z), b = f(x, z + e) - f(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
    const once = (k, text) => { if (told.has(k)) return; told.add(k); say(text); }, world = (x, y, z) => new THREE.Vector3(ox + x, oy + y, oz + z), local = () => [X(P().position.x), Z(P().position.z)], dist = (x, z) => { const [a, b] = local(); return Math.hypot(a - x, b - z); };
    // ---- what the rest of the game asks the ground
    const patched = { heightAt: (x, z) => oy + plan.floorAt(X(x), Z(z)), normalAt: (x, z, o) => { const a = X(x), b = Z(z), q = 0.12, r = plan.regionAt(a, b).y; const nx = r(a - q, b) - r(a + q, b), nz = r(a, b - q) - r(a, b + q); return Math.abs(nx) > 0.2 || Math.abs(nz) > 0.2 ? o.set(0, 1, 0) : o.set(nx, 2 * q, nz).normalize(); }, slopeAt: () => 0, roadAt: () => 0, waterAt: (x, z) => { const y = water(x, z); return y !== null && y > patched.heightAt(x, z) ? 1 : 0; }, villageAt: () => 0, wetAt: () => 0.8 };
    const water = (x, z) => { const r = plan.regionAt(X(x), Z(z)), y = L[r.body]; return y > plan.floorAt(X(x), Z(z)) ? oy + y : null; };
    // ---- gates block until they are well out of the way
    const shutters = Object.values(G).map(o => ({ g: o, c: { x: ox + o.x, z: oz + o.z, hx: 0.24, hz: o.w / 2 + 0.1, yaw: o.yaw, y: oy + o.y, h: o.h + 0.6, kind: 'gate' }, on: false }));
    const gateway = () => { let n = false; for (const s of shutters) { const on = s.g.open < 0.62; if (on !== s.on) { s.on = on; n = true; } } if (n) { colliders.length = 0; for (const s of shutters) if (s.on) colliders.push(s.c); phys.dirty(); } };
    const gate = (id, open, now = false) => { const o = G[id]; o.want = open ? 1 : 0; if (now) o.open = o.want; else if (o.want !== o.open) { sfx('craft', world(o.x, o.y + 1, o.z), 0.8); ctx.fx?.dust(world(o.x, o.y, o.z), 10, 1.2); } };
    /** The rooms as they stand at a step. Used on the way in, after a death, and never while she watches. */
    function set(now = true) {
      const s = d.step, on = view.on, lit = k => { on[k] = 1; if (now) view.power[k] = 1; }, out = k => { on[k] = 0; if (now) view.power[k] = 0; };
      for (const k of Object.keys(on)) out(k); for (const k of ['mouth', 'eye', 'landing', 'step', 'hubA', 'race', 'shaftA', 'shaftB', 'bedsC', 'ringA', 'ringB']) lit(k); for (const k of d.lit) lit(k); if (s > 2) { for (const k of BOWL) lit(k); lit('watch'); lit('hubB'); } if (s > 4) { lit('bedsA'); lit('bedsB'); lit('hubC'); } if (s > 6) lit('nine');
      for (const o of Object.values(G)) gate(o.id, false, true); if (s > 0) gate('grate', true, true); if (s > 1) gate('roots', true, true); if (s > 2) gate('cell', true, true); if (s < 4) gate('shut', true, true); if (s > 3) { gate('fall1', true, true); gate('fall2', true, true); } if (s > 4 || d.west) gate('south', true, true); if (s > 4) gate('float', true, true); gate('hold', true, true); if (s > 6) { gate('door', true, true); gate('panel', true, true); }
      L.main = s < 3 ? F.high : s < 5 ? F.mid : F.low; L.shaft = s < 4 ? F.shaftDry : F.shaftFull; L.breath = F.breathDry; wantLv = { ...L }; halfway = braced = false; rung.clear(); stood = lifted = 0; view.wheel.want = 0; fight = null; bossC = null; spent = {}; churn = 0; gateway();
    }
    const to = n => { if (d.step >= n) return; d.step = n; keepUp(); events.emit('quest', { id: 'undercroft', stage: g.stage('undercroft'), kind: 'track' }); events.emit('autosave', { reason: 'delve' }); };
    // ---- bells that hang here
    const ring = (b, k = 1) => { b.swing = Math.max(b.swing, k); b.t = 0; b.yaw = Math.atan2(P().position.x - b.m.position.x, P().position.z - b.m.position.z); v.set(b.m.position.x, b.m.position.y - b.s, b.m.position.z); sfx(b.s > 1 ? 'marrow' : 'toll', v, b.s > 1 ? 1 : 0.7); ctx.fx?.ring({ x: v.x, y: v.y, z: v.z }, 4 + b.s * 3, 0.9, 0xffdca0); };
    const again = () => beats({ t: 0.7, f: () => events.emit('tones:reset') });
    function onTone(name) {
      if (P().dead) return; const p = P().position, [x, z] = local(), s = d.step, near = (b, r) => dist(b.x, b.z) < r;
      v.set(p.x, p.y + 1.1, p.z); name === 'toll' ? view.flash(v, 0xffdca8, 30, 0.9) : name === 'ember' ? view.flash(v, 0xff7a2a, 46, 1.4) : view.flash(v, 0x7cc4dc, 20, 2.6); rip.set(p.x, p.z, 1, 0);
      if (name === 'ember') { // whatever holds oil or has dried out stands ready to burn
        if (s === 1 && dist(36, -14) < 4.6) { burn(world(36, -1.8, -14.8), 26); gate('roots', true); G.roots.speed = 0.55; sfx('ember', world(36, -2, -15), 0.7); again(); to(2); }
        if (s === 2 && !fight) for (const k of BOWL) { const l = plan.lamps.find(o => o.key === k); if (d.lit.includes(k) || dist(l.x, l.z) > 4.2) continue; d.lit.push(k); view.on[k] = 1; burn(world(l.x, l.y, l.z), 12); sfx('pick', world(l.x, l.y, l.z)); again(); break; }
        if (fight?.id === 'boss' && !view.on.ringA) { view.on.ringA = view.on.ringB = 1; again(); }
      }
      if (name !== 'toll') return;
      if (near(B.latch, 5.2) && x < 19.8) { ring(B.latch); if (s === 0) { gate('grate', true); again(); to(1); } }
      if (near(B.sluice, 4.2)) { ring(B.sluice); if (s === 2 && G.cell.open > 0.6) { wantLv.main = F.mid; flood = 0.42; sfx('ember', world(36, -3, 0), 0.4); view.on.hubB = 1; again(); to(3); } }
      if (near(B.race, 5) && x > 58) { ring(B.race); if (s === 3) { again(); if (!d.sealed) { d.sealed = true; gate('shut', false); G.shut.speed = 2.4; wantLv.shaft = F.shaftHalf; flood = 0.5; view.wheel.want = 1; churn = 1; stood = lifted = 0; once('race', 'The slab comes down behind you. The wheel begins to turn, and the floor to fill.'); } } }
      for (const id of ['first', 'second']) { const b = B[id]; if (!near(b, 3)) continue; ring(b); again(); if (s === 4 && !fight) { b.hum = 2.6; const fl = ctx.combat?.field; if (fl && Math.hypot(b.m.position.x - fl.x, b.m.position.z - fl.z) < fl.r + 1) { fl.t = fl.full = Math.max(fl.full, 8); ctx.fx?.still?.({ x: fl.x, y: P().position.y, z: fl.z }, fl.r); once('held', 'Inside the Stillness the note does not fade.'); } const o = B[id === 'first' ? 'second' : 'first']; if (o.hum > 0) both(); else once('hum', 'It hums, and stops. The other bell is a long way off.'); } }
      for (const id of ['north', 'east', 'west']) { const b = B[id]; if (!near(b, 4) || spent[id] > 0 && !(braced && !rung.has(id))) continue; ring(b); spent[id] = 9; again(); const at = b.m.position; for (const c of [...ctx.creatures]) { if (c.health <= 0) continue; const dx = c.position.x - at.x, dz = c.position.z - at.z, l = Math.hypot(dx, dz) || 1; if (l > 7.5) continue; ctx.combat.strike(c, 34 * S.stats.toneDamage, { x: dx / l, z: dz / l }, { stagger: true, source: 'toll' }); if (c.foe) c.foe.open = 6; if (c === bossC) { c.stun = 3.2; once('stun', 'He stops, with his head on one side. He is listening.'); } } if (fight) view.on.ringA = view.on.ringB = 1; if (braced && !rung.has(id)) { rung.add(id); b.hum = 999; view.on[id] = 1; if (rung.size === 3) relieve(); else say(rung.size === 1 ? 'One. He turns his head.' : 'Two. He has stopped pushing.'); } }
      if (near(B.great, 11.8)) { if (s === 7) { ring(B.great, 1); to(8); for (const k of view.lampKeys) view.on[k] = 1; for (let i = 1; i < 3; i++) beats({ t: i * 2.6, f() { if (ctx.under) ring(B.great, 1); } }); ctx.combat?.shake(0.4); } else if (s < 7) once('great', 'The great bell does not so much as shiver. It has no tongue.'); }
    }
    const burn = (at, n) => { for (let i = 0; i < n; i++) beats({ t: i * 0.05, f: () => ctx.fx?.burn({ x: at.x + (Math.random() - 0.5) * 1.6, y: at.y - 1, z: at.z + (Math.random() - 0.5) * 0.5 }) }); };
    function both() { d.heard = true; view.on.bedsA = 1; B.first.hum = B.second.hum = 6; ring(B.first, 1); beats({ t: 0.5, f() { if (ctx.under) ring(B.second, 1); } }); once('both', 'Two notes, one breath. Something turns over in the beds.'); beats({ t: 1.6, f() { if (ctx.under && d.step === 4 && !fight) start('beds'); } }); }
    // ---- fights
    const FIGHTS = {
      lamps: { of: [['husk', 34, -21.6], ['husk', 38.4, -25.4], ['husk', 33.2, -25.6]], arm: { traits: ['shrouded'], hp: 0.85 }, text: 'They stand up out of the water, and the light goes through them.', won() { gate('cell', true); view.on.watch = 1; } },
      beds: { of: [['husk', 57.5, 15], ['husk', 62.5, 12], ['husk', 62, 17.6], ['husk', 67, 15]], arm: { traits: ['hollow'], hp: 1.05 }, text: 'The coats get out of bed. There is nobody in them.', won() { gate('south', true); gate('float', true); view.on.bedsB = view.on.hubC = 1; wantLv.main = F.low; flood = 0.3; to(5); say('Far below, a slab that floated shut for years sinks out of the way.'); } },
      boss: { of: [['unrung', 71, -28.5]], arm: { name: 'Hamo Leck, door-ward', traits: ['plated'], hp: 3.1, hurt: 0.9, xp: 3 }, scale: 1.24, tint: 0xb7c0b4, text: null, won() { for (const id of ['north', 'east', 'west']) { B[id].hum = 0; view.on[id] = 0; } view.on.coals = 0; gate('hold', true); wantLv.breath = F.breathDry; flood = 0.3; view.on.ringA = view.on.ringB = 1; to(6); } },
    };
    /** The third bell: his watch is over, and he lets his guard down for good. */
    function relieve() { if (!bossC) return; bossC.foe.floor = 0; bossC.foe.open = 30; bossC.stun = 6; ctx.combat?.shake(0.3); say('Three. He lowers his hands, and waits to be told.'); }
    const rise = (kind, x, z, o = {}) => { const c = ctx.spawnCreature?.(kind, ox + x, oz + z, { yaw: Math.atan2(P().position.x - ox - x, P().position.z - oz - z), scale: o.scale, tint: o.tint }); if (!c) return null; ctx.fx?.dust(c.position, 16, 1.3); ctx.fx?.ring(c.position, 2.6, 0.8, 0x9db4b8); foes.push(c); return c; };
    function start(id) { const f = FIGHTS[id]; fight = { id, list: [] }; if (f.text) say(f.text); for (const [k, x, z] of f.of) { const kind = (ctx.creatureKinds ?? []).includes(k) ? k : 'husk', c = rise(kind, x, z, f); if (!c) continue; S.foes.arm(c, { ...f.arm, hp: f.arm.hp * (kind === k ? 1 : 1.9) }); fight.list.push(c); if (id === 'boss') { bossC = c; c.foe.floor = c.maxHealth * 0.3; } } if (id === 'boss') { if (g.active('undercroft') && ['lamps', 'beds'].includes(g.stage('undercroft'))) g.to('undercroft', 'door'); gate('hold', false); G.hold.speed = 3; } sfx('dull', P().position); }
    function battle() {
      const [x, z] = local(), s = d.step; if (!fight && !P().dead) { if (s === 2 && G.cell.want === 0 && BOWL.every(k => d.lit.includes(k)) && z < -17.5) start('lamps'); else if (s === 4 && d.heard && x > 51 && z > 10.5 && !told.has('both')) start('beds'); else if (s === 5 && Math.hypot(x - 68, z + 28.5) < 9.8 && P().position.y < oy - 8) start('boss'); }
      if (!fight) return; const alive = fight.list.filter(c => c.health > 0 && c.state !== 'dead');
      if (fight.id === 'boss' && bossC && !halfway && bossC.health < bossC.maxHealth * 0.55 && bossC.health > 0) { halfway = true; wantLv.breath = F.breathFull; flood = 0.16; churn = 1; view.on.ringA = view.on.ringB = 0; view.on.coals = 1; view.on.north = view.on.east = view.on.west = 0.4; say('He lets the river in as far as his knees, and the lamps go out. The oil in them is still hot.'); for (const [q, r] of [[63, -34], [73, -22]]) { const c = rise('husk', q, r); if (c) { S.foes.arm(c, { traits: ['shrouded'], hp: 0.6 }); fight.list.push(c); } } }
      if (fight.id === 'boss' && bossC && halfway && !braced && bossC.health > 0 && bossC.health <= bossC.foe.floor + bossC.maxHealth * 0.02) { braced = true; rung.clear(); for (const id of ['north', 'east', 'west']) { spent[id] = 0; view.on[id] = 0.4; } sfx('dull', bossC.position); ctx.fx?.ring(bossC.position, 4, 1.2, 0x9db4b8); say('He no longer feels the axe. No blow ever ended a watch. Three bells do.'); }
      if (!alive.length && fight.list.length) { const f = FIGHTS[fight.id]; fight = null; bossC = null; f.won(); }
    }
    const purge = () => { for (const c of foes) if (ctx.creatures.includes(c)) c.remove?.(); foes.length = 0; fight = null; bossC = null; };
    const rest = () => { const r = plan.rests[Math.min(d.step, plan.rests.length - 1)]; if (d.step === 3 && d.sealed) d.sealed = false; return r; };
    // ---- the light of the sky, put out
    const RU = ctx.sky?.uniforms, zero = a => { if (a) { const n = a.length; for (let i = 0; i < n; i++) a[i] = 0; } };
    function dark() {
      if (ctx.sun) ctx.sun.intensity = 0; const U = RU; if (U) { zero(U.sunCol); U.amb[0] = 0.010; U.amb[1] = 0.012; U.amb[2] = 0.014; U.amb[3] = 0.6; U.beta[0] = U.beta[1] = U.beta[2] = 0; U.height[0] = 0; U.mist[0] = 0; U.mist[3] = 0; zero(U.horiz); } { const p = P().position, k = fill += (0.036 + 0.017 * Math.min(1.7, view.around(p.x, p.y + 1.4, p.z)) + 0.05 * (view.power.coals ?? 0) - fill) * 0.08, s = ctx.sky?.skyColor; ctx.scene.environmentIntensity = s ? Math.min(6, k / Math.max(0.004, s.r * 0.3 + s.g * 0.5 + s.b * 0.2)) : 0.2; if (hemi) { hemi.color.setRGB(1, 0.8, 0.56); hemi.groundColor.setRGB(0.5, 0.36, 0.22); hemi.intensity = k * 24; } } // light thrown back by the stone, so that nobody is a black shape against it
      for (const o of ctx.scene.children) { if (o.isLight || o.userData.below || o === ctx.sun) continue; if (o.visible) { hidden.set(o, true); o.visible = false; } }
    }
    const hemi = ctx.scene.children.find(o => o.isHemisphereLight) ?? null, pool = (ctx.village?.lights ?? []).map(l => l.l ? l : { l }), poolWas = pool.map(o => [o.l.position.clone(), o.l.color.getHex(), o.l.intensity, o.l.distance]);
    const api = {
      asleep: ASLEEP, plan, door: DOOR, view, get step() { return d.step; }, get fighting() { return fight?.id ?? null; }, get level() { return L; }, get stir() { return churn; }, boss: () => bossC, local, set, purge,
      begin(r) {
        for (const k in patched) { had[k] = Object.hasOwn(ground, k) ? ground[k] : undefined; kept.push(k); ground[k] = patched[k]; } had.water = ctx.waterHeightAt; ctx.waterHeightAt = water; had.colliders = ctx.colliders; had.decks = ctx.decks; ctx.colliders = colliders; ctx.decks = []; had.shaft = ctx.sky?.shaftRange; had.bias = ctx.post?.bias; if (ctx.post) ctx.post.bias = (had.bias ?? 1) * 0.62; if (ctx.sky) ctx.sky.shaftRange = 0; phys.dirty();
        view.group.visible = true; d.sealed = false; if (d.step === 4) d.heard = false; keepUp(); set(true); const [x, z, yaw] = r ?? (d.step ? rest() : [2.4, 0, Math.PI / 2]); api.put(x, z, yaw); dark();
      },
      put(x, z, yaw) { S.teleport(ox + x, oz + z, yaw); P().position.y = oy + plan.floorAt(x, z); },
      end() {
        purge(); for (const k of kept) if (had[k] === undefined) delete ground[k]; else ground[k] = had[k]; ctx.waterHeightAt = had.water; ctx.colliders = had.colliders; ctx.decks = had.decks; if (ctx.sky) ctx.sky.shaftRange = had.shaft; if (ctx.post) ctx.post.bias = had.bias; phys.dirty(); for (const o of hidden.keys()) o.visible = true; hidden.clear(); view.group.visible = false; off.forEach(f => f());
        pool.forEach((o, i) => { const [p, c, k, r] = poolWas[i]; o.l.position.copy(p); o.l.color.setHex(c); o.l.intensity = k; o.l.distance = r; }); ctx.combat?.reset();
      },
      respawn() { purge(); if (d.step === 4) d.heard = false; set(true); if (!S.count('redthread')) { S.give('redthread', 1, true); say('Somebody has left you a dose of Redthread.'); } if (d.step === 4 && !d.west) say('The west door is only barred from this side. You could come back stronger.'); ctx.combat?.reset(); P().health = S.stats.maxHealth; P().stamina = S.stats.maxStamina; told.delete('both'); api.put(...rest()); P().play?.('revive', { duration: 1 }); S.lock('dead', false); },
      /** Keeps a walker inside the rooms and off ledges too high to step on. */
      push(p, r, feet) {
        let x = X(p.x), z = Z(p.z), hit = false;
        for (let k = 0; k < 3; k++) { const s = plan.solidAt(x, z); if (s <= -r) break; const [a, b] = grad(plan.solidAt, x, z); x -= a * (s + r + 0.002); z -= b * (s + r + 0.002); hit = true; }
        const y = feet - oy, lv = L[plan.regionAt(x, z).body], reach = Math.max(STEP, lv - y + 0.55); // out of water she climbs half a metre above it, and is not put back half way up
        for (const [f, top] of plan.raised) { const s = f(x, z); if (s > r * 0.8 || s < -1.2) continue; const [a, b] = grad(f, x, z), h = typeof top === 'function' ? top(x - a * Math.max(0, s + 0.05), z - b * Math.max(0, s + 0.05)) : top; if (h <= y + reach) continue; const m = r * 0.8 - s; x += a * m; z += b * m; hit = true; }
        if (hit) { p.x = ox + x; p.z = oz + z; } return hit;
      },
      inside(x, y, z, pad) { const a = X(x), b = Z(z), s = cell(solid.data, a, b); return s > -pad - 0.16 || y - oy > plan.roofAt(a, b) - 0.26; },
      surface(x, z) { const y = water(x, z); return y !== null && y - oy - plan.floorAt(X(x), Z(z)) > 0.06 ? 'water' : 'stone'; },
      place([x, z]) { return { x, y: oy + plan.floorAt(X(x), Z(z)) + 0.4, z }; },
      /** Talk cameras stay on this side of the wall. */
      frame(a, b, p) { w.set(p.x, p.y + 1.5, p.z); fwd.copy(a).sub(w); const l = fwd.length(); if (l < 0.01) return; fwd.divideScalar(l); const free = Math.max(0.5, phys.clear(w, fwd, l, 0.2)); a.copy(w).addScaledVector(fwd, free); },
      nearest(p, busy) { const x = X(p.x), z = Z(p.z); if (x < 3.2 && !ctx.creatures.some(c => c.health > 0 && Math.hypot(c.position.x - p.x, c.position.z - p.z) < 10)) { v.set(ox + 1, p.y + 1, oz); return { d: Math.max(0.1, x), label: 'Go up', pos: v, act: () => fade(() => leave()) }; }
        if (d.step === 4 && !d.west && G.south.want === 0 && Math.hypot(x - 36, z - 14.4) < 2.2) { v.set(ox + 36, p.y + 1, oz + 13.3); return { d: 1, label: 'Lift the bar', pos: v, act() { d.west = true; gate('south', true); say('The west door opens on the great pool.'); events.emit('autosave', { reason: 'delve' }); } }; } if (busy) return null; // the way out is there in a fight too
        for (const f of E.quests.undercroft.extras) { if (d.step < f.from || d.found?.includes(f.id)) continue; const q = dist(f.x, f.z); if (q > 2.1) continue; v.set(ox + f.x, p.y + 0.5, oz + f.z); return { d: q, label: f.label, pos: v, act() { E.tell('undercroft', { start: () => 'a', nodes: { a: { say: f.say, do() { (d.found ??= []).push(f.id); S.give(...f.give); S.xp(35); if (d.found.length === E.quests.undercroft.extras.length) { S.give('belldrops', 2); say('Nothing that he left down here has gone unread.'); } events.emit('autosave', { reason: 'delve' }); } } } }); } }; } return null; },
      target() {
        const s = d.step, at = (x, z) => ({ x: ox + x, z: oz + z }), [x, z] = local();
        if (s === 0) return at(18.6, -2.4); if (s === 1) return at(36, -14); if (s === 2) { if (G.cell.want) return at(36, -31.5); const l = BOWL.filter(k => !d.lit.includes(k)).map(k => plan.lamps.find(o => o.key === k)).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0]; return l ? at(l.x, l.z) : at(36, -23); }
        if (s === 3) return x < 45 ? at(46, 0) : d.sealed ? wantLv.shaft === F.shaftFull ? at(64, 5) : at(plan.WHEEL.x, plan.WHEEL.z) : at(64, -4.6); if (s === 4 && x < 49.5) return z < 12 ? at(36, 13.4) : at(51, 15); if (s === 4) return z < 10 ? at(64, 9) : B.first.hum > 0 ? at(67.8, 18.2) : B.second.hum > 0 || x < 60 ? at(52.2, 18.2) : at(67.8, 18.2); if (s === 5) return P().position.y > oy - 4.5 && x > 38 && z > 9 ? at(36, 12) : P().position.y > oy - 5 ? at(31, 0) : z > -10 ? at(45, -9) : braced && rung.size < 3 ? (b => ({ x: b.m.position.x, z: b.m.position.z }))(['north', 'east', 'west'].filter(k => !rung.has(k)).map(k => B[k]).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0]) : at(68, -28.5); if (s === 6) return at(56.6, -25); if (s === 7) return at(36, -10.5); return at(1.5, 0);
      },
      tracked() { const s = d.step; return { id: 'undercroft', quest: 'undercroft', title: E.quests.undercroft.title, line: s === 2 && G.cell.want ? 'There is a bell behind the lamps.' : s === 3 && d.sealed ? wantLv.shaft === F.shaftFull ? 'The water is coming up. So is the way out.' : 'The wheel lifts the water out as fast as it comes in.' : braced && rung.size < 3 ? 'A watch ends at three bells.' : LINES[s], at: null, target: api.target() }; },
      tone: onTone,
      /** The rooms she has been in, drawn as somebody might who had a pencil and a wet sheet of paper. */
      sketch(goal) {
        const K = 11, [x0, x1, z0, z1] = [-3, 83, -44, 23], c = document.createElement('canvas'), q = c.getContext('2d'), known = new Set(['throat', chunk, ...(d.step > 0 ? ['hub'] : []), ...(d.step > 1 ? ['lamp'] : []), ...(d.step > 2 ? ['shaft'] : []), ...(d.step > 3 ? ['beds'] : []), ...(d.step > 5 ? ['breath'] : [])]); c.width = (x1 - x0) * K; c.height = (z1 - z0) * K;
        q.fillStyle = '#cdb98f'; q.fillRect(0, 0, c.width, c.height); const px = (x, z) => [(x - x0) * K, (z - z0) * K], im = q.getImageData(0, 0, c.width, c.height); for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const x = x0 + i / K, z = z0 + j / K, s = plan.solidAt(x, z), o = (j * c.width + i) * 4; if (s > 0.5) continue; const r = plan.regionAt(x, z); if (!known.has(r.chunk)) continue; const wob = 0.12 * Math.sin(x * 1.9 + z * 1.3), edge = Math.abs(s + wob * 0.6) < 0.16, wet = L[r.body] > plan.floorAt(x, z) + 0.05; let [a, b, e, al] = edge ? [58, 40, 26, 235] : s < 0 ? wet ? [62, 92, 98, 120 + 40 * Math.sin(z * 5 + Math.sin(x))] : [120, 92, 58, 60] : [0, 0, 0, 0]; al /= 255; im.data[o] += (a - im.data[o]) * al; im.data[o + 1] += (b - im.data[o + 1]) * al; im.data[o + 2] += (e - im.data[o + 2]) * al; } q.putImageData(im, 0, 0);
        q.lineWidth = 2.5; q.strokeStyle = '#3a281a'; q.fillStyle = '#3a281a'; for (const b of plan.bells) { if (!known.has(plan.regionAt(b.x, b.z).chunk)) continue; const [u, w0] = px(b.x, b.z), k = 7 + b.s * 5; q.beginPath(); q.moveTo(u - k, w0 + k * 0.6); q.quadraticCurveTo(u - k * 0.6, w0, u - k * 0.55, w0 - k * 0.5); q.quadraticCurveTo(u, w0 - k * 1.5, u + k * 0.55, w0 - k * 0.5); q.quadraticCurveTo(u + k * 0.6, w0, u + k, w0 + k * 0.6); q.closePath(); q.stroke(); }
        if (goal) { const [u, w0] = px(X(goal.x), Z(goal.z)); q.fillStyle = '#c8741e'; q.beginPath(); q.moveTo(u, w0 - 16); q.bezierCurveTo(u + 14, w0, u + 9, w0 + 11, u, w0 + 11); q.bezierCurveTo(u - 9, w0 + 11, u - 14, w0, u, w0 - 16); q.fill(); }
        const [a, b] = px(...local()); q.save(); q.translate(a, b); q.rotate(Math.PI - (P().yaw ?? 0)); q.fillStyle = '#8c2a12'; q.strokeStyle = '#f3e6c6'; q.lineWidth = 2; q.beginPath(); q.moveTo(0, -17); q.lineTo(11, 13); q.lineTo(0, 6); q.lineTo(-11, 13); q.closePath(); q.fill(); q.stroke(); q.restore(); return c;
      },
      update(sdt, dt, tt) {
        const p = P().position, [x, z] = local(), region = plan.regionAt(x, z); chunk = region.chunk; if (region.id === 'hallS' && z < 8) chunk = 'shaft';
        for (const k in L) { const e = wantLv[k] - L[k]; if (e) L[k] += Math.sign(e) * Math.min(Math.abs(e), sdt * (flood || 0.4)); } churn += ((Math.abs(wantLv.shaft - L.shaft) + Math.abs(wantLv.breath - L.breath) > 0.02 ? 1 : 0) - churn) * Math.min(1, dt * 1.5); rip.z *= Math.exp(-dt * 0.9); if (rip.z < 0.12 && P().speed > 0.5 && water(p.x, p.z) !== null) rip.set(p.x, p.z, 0.22, 0);
        // the two slabs in the east way fall faster than anybody walks, unless something slows them
        const field = ctx.combat?.field; if (d.step === 3) ['fall1', 'fall2'].forEach((id, i) => { const o = G[id], slow = field && Math.hypot(ox + o.x - field.x, oz + o.z - field.z) < field.r + 0.6 ? 0.13 : 1; slam[i] = (slam[i] + sdt * slow) % 2.1; const up = slam[i] < 0.62; if (up !== (o.want === 1)) { o.want = up ? 1 : 0; if (!up && slow === 1 && dist(o.x, o.z) < 16) { sfx('block', world(o.x, o.y, o.z), 0.7); if (dist(o.x, o.z) < 6) ctx.fx?.dust(world(o.x, o.y, o.z), 5, 1); } } o.speed = (up ? 4.2 : 5.5) * slow; if (slow < 1 && up) o.speed = 1.6; });
        // the wheel keeps the shaft from filling. Held still for a few breaths, it is under water, and then it stays there
        if (d.step === 3 && d.sealed) { const W = plan.WHEEL, slow = field && Math.hypot(ox + W.x - field.x, oz + W.z - field.z) < field.r + 1.4, deep = L.shaft > W.drowned; view.wheel.want = deep ? 0 : slow ? 0.05 : 1; const to = deep || slow ? F.shaftFull : F.shaftHalf; if (to !== wantLv.shaft) { wantLv.shaft = to; churn = 1; } flood = to === F.shaftFull ? 0.55 : 0.4; if (!deep && !slow && L.shaft > F.shaftHalf - 0.03) { stood += sdt; if (stood > 2.5) once('lift', 'The wheel lifts the water out as fast as it comes in.'); if (stood > 16) once('lift2', 'A wheel that hardly turned would hardly lift.'); } if (deep) once('deep', 'The wheel is under. Nothing holds the water now.'); }
        for (const id of ['first', 'second']) { const b = B[id]; if (b.hum > 0) { const slow = field && Math.hypot(b.m.position.x - field.x, b.m.position.z - field.z) < field.r + 1; if (!slow) b.hum -= sdt; b.swing = Math.max(b.swing, 0.25); } } for (const k in spent) spent[k] -= sdt;
        gateway(); if ((tick -= sdt) <= 0) { tick = 0.15; battle(); if (d.step === 3 && d.sealed && z > 3.5 && p.y > oy - 1.6) { to(4); d.sealed = false; once('beds', 'Straw, and cold ash, and nine beds.'); } if (d.step === 6 && g.stage('undercroft') === 'bell') { gate('door', true); view.on.nine = 1; sfx('craft', world(55.6, -8, -25)); to(7); } if (d.step === 7 && x < 50 && z < -22 && G.panel.want === 0) gate('panel', true); if (d.step >= 6 && !g.active('undercroft') && !g.done('undercroft') && d.step < 8) g.start('undercroft');
          if (d.step === 1 && dist(36, -13) < 4) once('roots', 'Dry as rope, all the way through.'); if (d.step === 3 && dist(49.5, 0) < 2.5) once('slabs', 'They drop faster than anyone could walk. If they were only slower.'); }
        dark(); const sk = ctx.sky; sky.copy(sk?.skyColor ?? sky.set(0x8899aa)).multiplyScalar(1.1); { const l = sky.r * 0.3 + sky.g * 0.5 + sky.b * 0.2; sky.lerp(grey.setRGB(l * 0.96, l, l * 1.02), 0.62); if (l < 0.075) sky.multiplyScalar(0.075 / Math.max(l, 0.004)); } amb.setRGB(0.010, 0.0125, 0.0145).multiplyScalar(1 + 1.6 * (view.power.coals ?? 0));
        ctx.camera.getWorldDirection(fwd); P().lantern?.(v); const list = [{ x: p.x, y: p.y, z: p.z, r: 0.42, floor: ground.heightAt(p.x, p.z) }]; for (const c of ctx.creatures) if (c.state !== 'dead') list.push({ x: c.position.x, y: c.position.y, z: c.position.z, r: c.radius ?? 0.45, floor: ground.heightAt(c.position.x, c.position.z) });
        view.update(dt, tt, { sky, amb, chunk, fwd, rip, churn, lantern: { position: v, k: api.lanternK() }, actors: list, inNeck: region.id === 'neck' });
        const near = view.nearest(Math.max(1, pool.length), w.set(p.x, p.y + 1, p.z), fwd); pool.forEach((o, i) => { const l = near[i]; o.l.intensity = l ? l.i * view.power[l.key] * 0.75 : 0; if (l) { o.l.position.set(ox + l.x, oy + l.y, oz + l.z); o.l.color.setHex(l.c); o.l.distance = 13; } });
      },
          };
    { let lamp = null; P().group.traverse(o => { if (o.isPointLight) lamp = o; }); api.lanternK = () => (lamp?.intensity ?? 3) * 0.55; }
    const off = []; return api;
  }
  events.on('tone', ({ name }) => ctx.under?.tone(name));
  return {
    enter, leave, door: () => ({ ...mouth }), get plan() { return plan; }, get view() { return view; }, get busy() { return busy; },
    /** After a save is read: back below if that is where it was made. */
    loaded() { keepUp(); if (ctx.under) { const id = D().in; leave(false); D().in = id; } const id = D().in; if (id) { D().in = null; enter(id, { rest: null }); } },
    update(sdt, dt, t) { if (ctx.under) ctx.under.update(sdt, dt, t); else if (stale > 0 && view && (stale -= dt) <= 0) { view.dispose(); view = null; } },
  };
}
