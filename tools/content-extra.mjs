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
  const seen = new Set(); for (let i = 0; i < 3000; i++) { const lv = 1 + i % 40, a = slip(12345, i, lv), b = slip(12345, i, lv); if (JSON.stringify(a) !== JSON.stringify(b)) { bad(`slip ${i} is not repeatable`); break; } hunt(a, `slip ${i}`); seen.add(`${a.name}|${a.place}|${a.traits}|${a.hours}|${a.weather}`); } if (seen.size < 2900) bad(`only ${seen.size} different slips in 3000`); for (const h of haunts) placeOk([h[1], h[2]], 'haunt ' + h[0]);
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
}
