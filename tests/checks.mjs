// Shared invariants for the sim tests.
import assert from 'node:assert/strict';
/** every number reachable in the save is finite */
export function finite(o, path = 'state', seen = new Set()) {
  if (typeof o === 'number') { assert.ok(Number.isFinite(o), `${path} is ${o}`); return; } if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const k of Object.keys(o)) finite(o[k], `${path}.${k}`, seen);
}
/** a watcher for simulate({onStep}): positions finite, nobody frozen mid-walk or present forever, lists bounded */
export function watcher() {
  const still = new Map(), born = new Map(); let next = 0, peak = 0; const check = (game, time) => {
    if (time < next) return; next = time + 1; const E = game.entities, all = [E.hero, ...E.customers, ...E.staff, ...E.pets, ...E.passers], ids = new Set(); peak = Math.max(peak, all.length); assert.ok(all.length < 140, `${all.length} entities`); assert.ok(game.jobs.length < 80, `${game.jobs.length} jobs`); assert.ok(game.state.money >= 0, 'money below zero');
    for (const e of all) {
      assert.ok(Number.isFinite(e.x) && Number.isFinite(e.z) && Number.isFinite(e.heading), `${e.kind} ${e.id} position`); assert.ok(!ids.has(e.id), `duplicate entity ${e.id}`); ids.add(e.id); if (e.kind !== 'customer' && e.kind !== 'regular') continue;
      const p = still.get(e.id), moved = !p || Math.hypot(e.x - p.x, e.z - p.z) > 0.05 || !e.path; still.set(e.id, { x: e.x, z: e.z, n: moved ? 0 : p.n + 1 }); assert.ok(still.get(e.id).n < 25, `customer ${e.id} (${e.state}) stuck at ${e.x.toFixed(1)},${e.z.toFixed(1)} for 25 s`);
      if (!born.has(e.id)) born.set(e.id, time); if (e.state !== 'guest' && game.state.time.phase !== 'evening') assert.ok(time - born.get(e.id) < 480, `customer ${e.id} (${e.state}) has stayed ${time - born.get(e.id)} s`);
    }
    for (const m of [still, born]) for (const id of m.keys()) if (!ids.has(id)) m.delete(id);
    const taken = new Set(); for (const s of game.seats) if (s.who) { assert.ok(!taken.has(s.who), 'one guest holds two seats'); taken.add(s.who); }
  }; check.peak = () => peak; return check;
}
