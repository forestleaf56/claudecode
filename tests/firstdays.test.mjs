import test from 'node:test'; import assert from 'node:assert/strict'; import { simulate } from './simulate.mjs';
const runs = [1, 2, 3].map((s) => simulate({ days: 5, staff: false, skill: 0.7, rate: 1.5, seed: s * 13 + 5 }));
test('the first festival is no cliff: a steady player without staff loses next to nobody on days 1 to 5', () => {
  for (const r of runs) for (const q of r.rows) assert.ok(q.lost <= 3, `day ${q.day}: ${q.lost} lost of ${q.served + q.lost}`);
});
test('every lost guest has a reason for the evening board', () => {
  for (const r of runs) { const q = r.game.lastReport; assert.equal(q.lostSeat + q.lostDirty + q.lostSlow + q.lostSold, q.lost); }
});
test('nobody starts talking while a served guest says thanks', () => {
  const G = runs[0].game._G; G.scene = null; G.minigame = null; G.sceneQueue.length = 0; G.pushScene({ any: true, lines: [{ who: 'maud', text: 'Hm.' }] }); G.thanksT = 1.3;
  G.tickScenes(0.5); assert.equal(G.scene, null); G.tickScenes(0.5); assert.equal(G.scene, null); G.tickScenes(0.5); assert.ok(G.scene);
});
test('a queue longer than its standing places does not stop the game', () => {
  const { game } = simulate({ days: 1, staff: false, seed: 5 }), G = game._G; G.scene = null; G.sceneQueue.length = 0; G.s.time.phase = 'open'; G.s.time.minutes = 600; const line = G.world.queueLines[0]; assert.ok(line);
  const q = []; for (let i = 0; i < line.slots.length + 4; i++) { const p = G.spawnParty(1, null, true); p.mode = 'togo'; p.state = 'queue'; p.queue = line.reg.uid; p.qt = 0; p.wait = 500; p.m[0].state = 'queue'; q.push(p); } G.queues.set(line.reg.uid, q);
  for (let i = 0; i < 900; i++) { G.scene = null; game.update(0.1); } assert.ok(G.clock > 0);
});
test('a day goes on when nobody clears the tables, and the goal asks for it', () => {
  const { game } = simulate({ days: 1, staff: false, seed: 8 }), G = game._G; G.scene = null; G.sceneQueue.length = 0; if (G.s.time.phase !== 'open') { G.s.time.day = 2; G.s.time.phase = 'open'; } G.s.time.minutes = 660;
  G.spawn ||= { acc: 0, regs: [], begun: true }; for (const s of G.world.seats) { s.who = null; s.dish = { serves: [], dirty: true, t: 0 }; } G.parties.length = 0; G.entities.customers.length = 0; const n = G.s.today.arrivals;
  assert.equal(game.query.objective()?.kind, 'clear', 'dirty tables that keep guests away are the next thing to do'); for (let i = 0; i < 400; i++) { G.scene = null; game.update(0.1); } assert.ok(G.s.today.arrivals > n, 'somebody still comes in');
});
test('one tap on the goal clears the table, wherever the hero stands', () => {
  const { game } = simulate({ days: 1, staff: false, seed: 8 }), G = game._G; G.scene = null; G.sceneQueue.length = 0; G.s.time.phase = 'open'; G.s.time.minutes = 660; G.spawn ||= { acc: 0, regs: [], begun: true };
  for (const only of G.world.seats.filter((q) => q.ok)) {
    G.parties.length = 0; G.entities.customers.length = 0; for (const s of G.world.seats) { s.who = null; s.dish = s === only ? { serves: [], dirty: true, t: 0 } : null; if (s !== only) s.who = {}; }
    G.scene = null; G.minigame = null; G.sceneQueue.length = 0; const o = game.query.objective(); assert.equal(o?.kind, 'clear'); assert.equal(o.seat, only.key); if (only.table) assert.ok(Math.hypot(o.target.x - only.tx, o.target.z - only.tz) < 0.01, 'the ring is on the table');
    const r = game.act.interact({ kind: 'dish', id: o.seat, x: o.target.x, z: o.target.z }); assert.ok(r.ok, r.reason); for (let i = 0; i < 90 && only.dish; i++) { G.scene = null; G.sceneQueue.length = 0; G.tickHero(0.1); } assert.equal(!!only.dish?.dirty, false, `seat ${only.key} was cleared`);
  }
});
