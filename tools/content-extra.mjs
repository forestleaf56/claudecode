// The living world: bells, hunts, road events. Every id and branch is checked, every conversation is played to its end.
export default async function ({ load, bad, D, placeOk, count, world, makeEngine, isPerson: known }) {
  const [{ bells, FAULT }, { named, slip, haunts }, { events }, { traits }] = await Promise.all(['wayside.js', 'hunts.js', 'events.js', 'foes.js'].map(load)), MODELS = ['fisher', 'nell', 'peatman', 'wren', 'wick'];
  const isPerson = id => id[0] === '@' || known(id);
  const unique = (what, list) => { const s = new Set(); for (const x of list) { if (s.has(x.id)) bad(`${what}: ${x.id} twice`); s.add(x.id); } };
  unique('bells', bells); unique('hunts', named); unique('events', events); if (bells.length !== 12) bad(`${bells.length} bells`); if (named.length < 10) bad('fewer than ten named hunts'); if (events.length < 20) bad(`${events.length} events`);
  for (const b of bells) {
    const w = 'bell ' + b.id; placeOk(b.at, w); if (!FAULT[b.fault]) bad(`${w}: no fault ${b.fault}`); for (const k of Object.keys(b.needs)) if (!D.items[k]) bad(`${w}: no item ${k}`); for (const n of b.tune) if (!D.tones[n]) bad(`${w}: no tone ${n}`); if (!D.REP[b.people]) bad(`${w}: no people ${b.people}`);
    if (!D.shops[b.trade[0]] || !D.items[b.trade[1]]) bad(`${w}: trade ${b.trade}`); else if (D.shops[b.trade[0]].sells.includes(b.trade[1])) bad(`${w}: ${b.trade[0]} already sells ${b.trade[1]}`); if (!MODELS.includes(b.folk.model) || b.folk.say.length !== 2) bad(`${w}: folk`); if (!D.foes[b.guard[0]]) bad(`${w}: guard`); [b.look, b.done, ...b.folk.say].forEach(count);
  }
  const hunt = (h, w) => { placeOk(h.lair, w); for (const t of h.traits) if (!traits[t]) bad(`${w}: no trait ${t}`); if (!D.foes[h.kind] && !D.foes[h.stand]) bad(`${w}: no creature`); for (const c of h.clues) placeOk(c.at, w); if (!(h.pay > 0) || !(h.hp > 0)) bad(`${w}: numbers`); if (!D.REP[h.people]) bad(`${w}: people`); };
  for (const h of named) { hunt(h, 'hunt ' + h.id); if (D.items[h.reward]?.perk == null && D.items[h.reward]?.kind !== 'coat') bad(`hunt ${h.id}: reward changes nothing`); [h.slip, h.end, ...h.clues.map(c => c.text)].forEach(count); }
  let near = 0; for (const sd of [1, 77, 90210, 5e8 | 0]) for (let i = 0; i < 400; i++) { const w = slip(sd, i, 5 + i % 30), v = Array.from({ length: Math.min(3, i) }, (_, k) => slip(sd, i - 1 - k, 5 + i % 30)); const [first] = w.slip.split('. Last seen'); if (v.some(o => o.place === w.place || o.by === w.by || o.slip.split('. Last seen')[0].replace(o.name, '') === first.replace(w.name, ''))) near++; if (w.goods && !D.items[w.goods[0]]) bad(`slip goods ${w.goods}`); } if (near > 16) bad(`${near} of 1600 slips repeat a place, a habit or an author within three`);
  const seen = new Set(); for (let i = 0; i < 3000; i++) { const lv = 1 + i % 40, a = slip(12345, i, lv), b = slip(12345, i, lv); if (JSON.stringify(a) !== JSON.stringify(b)) { bad(`slip ${i} is not repeatable`); break; } hunt(a, `slip ${i}`); seen.add(`${a.name}|${a.place}|${a.traits}|${a.hours}|${a.weather}`); } if (seen.size < 2900) bad(`only ${seen.size} different slips in 3000`); for (const h of haunts) placeOk([h[1], h[2]], 'haunt ' + h[0]);
  { const c = world(), S = c.game; c.creatures = []; for (const kind of Object.keys(D.foes)) for (const level of [1, 5, 40]) for (const t of [[], ...Object.keys(traits).map(k => [k])]) { const f = S.foes.arm({ kind, health: 30, maxHealth: 60, position: { x: 0, z: 0 }, slow: 1 }, { level, traits: t }); S.foes.tick(f, 0.1); const n = S.foes.struck(f, 10, { source: 'axe' }), m = S.foes.blow(f, 10); if (!(f.maxHealth > 0) || Math.abs(f.health / f.maxHealth - 0.5) > 0.02 || !(n > 0) || !(m > 0)) bad(`${kind} at level ${level} with ${t}: health ${f.health}, blow ${n}, harm ${m}`); } }
  // ---- conversations, played by trying every choice, from every opening they can have
  const ctx = world(); let called = null; const E = await makeEngine(ctx, { ambush: (k, n, p) => { called = p; if (!D.foes[k]) bad(`ambush of ${k}`); }, after: p => { called = p; } }), { g, T } = E, S = ctx.game;
  const FLAGS = [{}, { pedlar: true }, { pedlarRobbed: true }, { duel: true }, { fiddler: true }, { gravecart: true }], REPS = [0, -50, 60], ENDS = ['ring', 'break'];
  for (const e of events) {
    const reached = new Set(), w = 'event ' + e.id; for (const f of e.folk ?? []) if (!MODELS.includes(f.model)) bad(`${w}: no model ${f.model}`); if (!e.folk && !e.beast && !e.prop && e.id !== 'fogcall') bad(`${w}: nothing to see`);
    for (const n of Object.values(e.nodes)) { const say = typeof n.say === 'function' ? n.say(Object.assign(Object.create(g), { S: { data: { ...S.data, bells: { a: 1, b: 1, c: 1, d: 1 } } } })) : n.say; for (const [who, t] of say) { if (who && who !== 'isaura' && !isPerson(who)) bad(`${w}: no speaker ${who}`); if (t.length > 330) bad(`${w}: long line`); count(t); } for (const p of n.pick ?? []) { count(p.t); if (p.t.length > 90) bad(`${w}: long choice "${p.t}"`); } if (n.pick && !n.pick.some(p => !p.if)) bad(`${w}: every choice conditional`); }
    const walk = (phase, path, depth) => { // replays the choices so far, then branches
      if (depth > 12) return bad(`${w}: no end`); const run = path => { called = null; if (!E.tell('event', e, phase)) { bad(`${w}: nothing said`); return null; } let i = 0, guard = 0; while (T.open && guard++ < 60) { if (T.picks) { if (i >= path.length) return T.picks.length; T.choose(path[i++]); } else T.next(); } if (guard >= 60) bad(`${w}: talk does not end`); return 0; };
      const before = JSON.stringify(S.data), n = run(path); if (n) { E.close(); for (let i = 0; i < n; i++) { S.data = JSON.parse(before); walk(phase, [...path, i], depth + 1); S.data = JSON.parse(before); } } else if (called) { const p = called; if (!e.nodes[p]) bad(`${w}: no phase ${p}`); else walk(p, [], depth + 1); }
    };
    for (const n of Object.keys(e.nodes)) { const s = e.nodes[n], go = e.nodes[n].do; e.nodes[n] = { ...s, do: gg => { reached.add(n); go?.(gg); } }; }
    for (const f of FLAGS) for (const r of REPS) for (const end of ENDS) { S.reset(); Object.assign(S.data.flags, f); S.data.rep = { harrowmere: r, saltmarket: r, unlisted: r }; S.data.ending = end; S.give('redthread', 2); S.pay(100); S.data.bells = { a: 1, b: 1, c: 1, d: 1 }; try { walk(undefined, [], 0); } catch (x) { bad(`${w}: ${x.message}`); } E.close(); }
    for (const n of Object.keys(e.nodes)) if (!reached.has(n)) bad(`${w}: node ${n} is never said`);
  }
  console.log(`${bells.length} bells, ${named.length} named hunts, ${seen.size} of 3000 slips distinct, ${events.length} road events`);
  await taps(bad);
  console.log(`${await frames(bad)} fight timings tried at 8 to 60 frames a second`);
}
// The same fight at 60, 30, 20 and 8 frames a second: a slow phone must not change what a well-timed press does.
export async function frames(bad) {
  const THREE = await import('three'), { createEvents } = await import('../src/core/events.js'), { createCombat } = await import('../src/game/combat.js'); let n = 0;
  for (const lite of [false, true]) for (const fps of [60, 30, 20, 8]) {
    const dt = 1 / fps, at = `${fps} frames a second${lite ? ', smooth' : ''}`, store = {}; globalThis.localStorage ??= { getItem: k => store[k] ?? null, setItem(k, v) { store[k] = v; }, removeItem(k) { delete store[k]; } };
    const down = new Set(), hit = new Set(), input = { held: a => down.has(a) || hit.has(a), pressed: a => hit.has(a), move: { x: 0, y: 0 }, rumble() {} };
    const ctx = { THREE, events: createEvents(), scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), quality: 'low', lite, headless: true, view: null, time: { hour: 12, dayLength: 1440 }, wind: { dir: new THREE.Vector2(1, 0), strength: 0.5 }, ground: { heightAt: () => 1, waterAt: () => 0, slopeAt: () => 0, layout: { spawn: { x: 0, z: 0, yaw: 0 } } }, systems: {}, creatures: [], input, timeScale: 1, inputLocked: false,
      player: { position: new THREE.Vector3(0, 1, 0), yaw: 0, health: 100, stamina: 100, maxHealth: 100, maxStamina: 100, blocking: false, lockTarget: null, dead: false, play() {} } };
    ctx.combat = null; const C = await createCombat(ctx), S = ctx.game, p = ctx.player, G = ctx.combat; const run = s => { for (let t = 0; t < s - 1e-6; t += dt) { C.update(dt); hit.clear(); } }, tap = a => hit.add(a), check = (ok, what) => { n++; if (!ok) bad(`${what} at ${at}`); }, fresh = () => { G.reset(); down.clear(); hit.clear(); p.health = p.stamina = 100; ctx.creatures.length = 0; run(0.5); };
    const foe = { x: 0, z: 1 }; const husk = () => { const c = { kind: 'husk', health: 60, maxHealth: 60, position: new THREE.Vector3(0, 1, 1.6), radius: 0.45, state: 'chase', slow: 1 }; ctx.creatures.push(c); return c; };
    { let lights = 0; ctx.scene.traverse(o => { if (o.isPointLight) lights++; }); check(lights === (lite ? 0 : 1), `${lights} fighting lights`); }
    for (const [a, reach] of [['attack', 0.5], ['heavy', 1]]) { fresh(); const c = husk(); tap(a); run(reach + 0.1); check(c.health < 60, `${a} lands`); const h = c.health; run(0.6); check(c.health === h, `${a} lands once`); }
    fresh(); down.add('block'); run(0.1); check(G.damagePlayer(10, foe) === 'parried', 'a guard raised just before the blow parries');
    fresh(); down.add('block'); run(0.6); check(G.damagePlayer(10, foe) === 'blocked', 'a guard held for long only blocks');
    fresh(); tap('dodge'); run(0.17); check(G.damagePlayer(10, foe) === 'dodged', 'a dodge just before the blow avoids it'); fresh(); tap('dodge'); run(0.62); check(G.damagePlayer(10, foe) === 'hit', 'an old dodge does not');
    fresh(); S.data.items.redthread = 2; p.health = 40; tap('heal'); run(1); check(p.health === 40 && G.drinking > 0, 'a drink takes time'); run(0.6); check(p.health === 95 && S.count('redthread') === 1, `a drink heals once (${p.health}, ${S.count('redthread')})`);
    fresh(); S.data.items.redthread = 2; p.health = 60; tap('heal'); run(0.5); G.damagePlayer(5, foe); run(1.5); check(p.health < 60 && S.count('redthread') === 1, 'a blow spills the dose'); fresh(); S.data.items.redthread = 2; p.health = 60; tap('heal'); run(0.4); tap('dodge'); run(1.6); check(p.health === 60 && S.count('redthread') === 2, 'a dodge saves the dose');
    fresh(); { const c = husk(); tap('tone1'); run(0.3); check(c.health < 60, 'the Toll strikes'); }
    fresh(); { S.data.level = 5; S.refresh(); const c = husk(); c.kind = 'stag'; c.maxHealth = c.health = 9999; c.K = { wind: 1, reach: 4, speed: 6.6 }; S.foes.arm(c, { level: 5 }); let warn = 0, go = 0, wait = 0, t = 0; ctx.events.on('charge:warn', () => { warn = t; }); ctx.events.on('charge', () => { go = t; }); for (; t < 14 && !go; t += dt) { if (warn && c.K.speed > 0 && !wait) { wait = t; c.state = 'attack'; } S.foes.tick(c, dt); } check(go - warn > 0.9, `the bellow comes ${(go - warn).toFixed(2)} s before the charge`); check(Math.abs(c.K.wind - 2) < 1e-6, 'and the wind-up is twice as long'); p.health = S.stats.maxHealth; G.damagePlayer(26, foe, c); const lost = (S.stats.maxHealth - p.health) / S.stats.maxHealth; check(lost > 0.45 && lost < 0.55, `the charge takes ${(lost * 100).toFixed(0)}%`); c.state = 'chase'; S.foes.tick(c, dt); check(c.K.wind === 1 && c.K.reach === 4 && c.K.speed === 6.6, 'and the stag is itself again'); }
  }
  return n;
}

// Every tap counts, however long the frame: once each, in order, and never for a button that is only held.
export async function taps(bad) {
  const on = {}, node = () => ({ addEventListener() {}, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1, height: 1 }) }), old = {}; const put = (k, v) => { old[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); };
  put('addEventListener', (k, f) => { (on[k] ??= []).push(f); }); put('document', { ...node(), hidden: false, pointerLockElement: null, hasFocus: () => true, body: node(), documentElement: node() }); put('innerHeight', 360); put('innerWidth', 740); put('navigator', { getGamepads: () => [] });
  try {
    const { createInput } = await import('../src/core/input.js'), { createEvents } = await import('../src/core/events.js'), ctx = { events: createEvents(), renderer: { domElement: node() }, platform: { touch: true }, inputLocked: false, headless: true }, sys = await createInput(ctx), i = ctx.input;
    const frame = () => { sys.update(0.125, 0); return i.pressed('attack') ? 1 : 0; }, tap = () => { i.setVirtual('attack', true); i.setVirtual('attack', false); }, want = (got, n, what) => { if (got !== n) bad(`input: ${what}: ${got} presses, not ${n}`); };
    frame(); tap(); want(frame() + frame() + frame(), 1, 'one tap'); let n = 0; for (let k = 0; k < 4; k++) { tap(); n += frame(); } want(n + frame(), 4, 'a tap in each of four frames'); tap(); tap(); want(frame() + frame() + frame(), 2, 'two taps in one frame');
    i.setVirtual('attack', true); n = 0; for (let k = 0; k < 6; k++) { i.setVirtual('attack', true); n += frame(); } i.setVirtual('attack', false); want(n + frame(), 1, 'a held button');
    const key = (t, repeat = false) => { for (const f of on[t] ?? []) f({ code: 'KeyF', key: 'f', repeat, preventDefault() {} }); }; n = 0; for (let k = 0; k < 3; k++) { key('keydown'); key('keydown', true); key('keyup'); sys.update(0.125, 0); n += i.pressed('heavy') ? 1 : 0; } want(n, 3, 'a key struck in each of three frames');
    tap(); ctx.inputLocked = true; frame(); ctx.inputLocked = false; want(frame() + frame(), 0, 'a tap that a menu swallowed');
  } finally { for (const k in old) old[k] ? Object.defineProperty(globalThis, k, old[k]) : delete globalThis[k]; }
}
