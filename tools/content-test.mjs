// Checks all content without rendering, then plays every quest to every outcome by trying every choice in every conversation.
// Usage: node tools/content-test.mjs [--quest id] [--verbose]
import { createServer } from 'vite'; import fs from 'node:fs';
const arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] ?? true; }, t0 = performance.now(), problems = [], bad = m => { problems.push(m); console.log('  FAIL', m); };
const srv = await createServer({ logLevel: 'error', cacheDir: '.cache/vite-content', appType: 'custom', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: null, ws: false } }), load = f => srv.ssrLoadModule('/src/game/' + f);
const bag = new Map(); globalThis.localStorage = { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, String(v)), removeItem: k => bag.delete(k) };
const [{ makeState, migrate, VERSION }, { makeEngine, isPerson, nameOf, storyFirst }, D, { places, waypoints }, { siteIds }] = await Promise.all([load('state.js'), load('engine.js'), load('data.js'), load('story.js'), load('sites.js')]);
const { trees } = await load('people.js');
function world() { const on = {}, ctx = { time: { hour: 12 }, input: null, player: null, events: { on: (e, f) => (on[e] ??= []).push(f), emit: (e, d) => on[e]?.forEach(f => f(d)) }, ground: { heightAt: () => 5, layout: { spawn: { x: 0, z: 0, yaw: 0 } } } }; ctx.game = makeState(ctx); return ctx; }
// ---- 0. every file of the game can at least be read; most of them only ever run in a browser
for (const d of ['game', 'game/quests', 'ui', 'audio', 'core']) for (const f of fs.readdirSync(new URL('../src/' + d, import.meta.url)).filter(f => f.endsWith('.js'))) try { await srv.environments.ssr.transformRequest(`/src/${d}/${f}`); } catch (e) { bad(`src/${d}/${f}: ${e.message.split('\n').slice(0, 3).join(' ')}`); }
// ---- 1. every id, place, item and branch
const ctx = world(), E = await makeEngine(ctx, { end: k => { ctx.game.data.ending = k; } }), { quests, g } = E, S = ctx.game, whole = new Set([...siteIds, ...Object.keys(places), 'next']);
const placeOk = (a, where) => { if (typeof a === 'function' || (Array.isArray(a) && a.length === 2 && a.every(Number.isFinite) && a.every(v => Math.abs(v) < 1010))) return; if (!whole.has(a) && !isPerson(a)) bad(`${where}: no place ${a}`); };
let words = 0, lines = 0, nodesN = 0;
function checkTree(where, person, tree, extraStarts = []) {
  const reach = new Set(), ids = Object.keys(tree.nodes); nodesN += ids.length;
  const src = String(tree.start), starts = ids.filter(id => new RegExp(`['"\`]${id}['"\`]`).test(src) || src.includes(`${id}:`)); const go = id => { if (reach.has(id) || (id === 'hub' && !tree.nodes.hub)) return; if (!tree.nodes[id]) { bad(`${where}: no node ${id}`); return; } reach.add(id); const n = tree.nodes[id]; if (n.to) go(n.to); for (const p of n.pick ?? []) if (p.to) go(p.to); };
  [...starts, ...extraStarts].forEach(go); if (/ending|finale/.test(src)) ids.filter(i => ['ring', 'break'].includes(i)).forEach(go); for (const id of ids) if (!reach.has(id)) bad(`${where}: node ${id} cannot be reached`);
  for (const id of ids) {
    const n = tree.nodes[id]; let say; try { say = typeof n.say === 'function' ? n.say(g) : n.say; } catch (e) { bad(`${where}.${id}: ${e.message}`); continue; } if (!say?.length) { bad(`${where}.${id}: nothing said`); continue; }
    for (const [who, text] of say) { lines++; words += text.split(/\s+/).length; if (who && who !== 'isaura' && who[0] !== '@' && !isPerson(who)) bad(`${where}.${id}: no speaker ${who}`); if (!text || text.length > 330) bad(`${where}.${id}: line of ${text?.length} characters`); if (/[\u{1F000}-\u{1FAFF}]|\s\s|—/u.test(text)) bad(`${where}.${id}: stray characters in "${text.slice(0, 40)}"`); }
    for (const p of n.pick ?? []) { words += p.t.split(/\s+/).length; if (p.t.length > 90) bad(`${where}.${id}: choice too long to read on a phone, "${p.t}"`); } if (n.pick && !n.pick.some(p => !p.if)) bad(`${where}.${id}: every choice is conditional`); if (n.pick && n.to) bad(`${where}.${id}: has both pick and to`);
  }
}
for (const [id, tree] of Object.entries(trees)) { if (!isPerson(id)) bad(`tree for unknown person ${id}`); checkTree(`people.${id}`, id, tree, Object.keys(tree.nodes).filter(n => n === 'before' || n.startsWith('brew-'))); }
for (const q of Object.values(quests)) {
  const w = q.id; if (!q.stages[q.first]) bad(`${w}: no first stage`); if (!q.title || !q.outcomes) bad(`${w}: needs a title and outcomes`); if (q.giver && !isPerson(q.giver)) bad(`${w}: no giver ${q.giver}`);
  for (const [k, s] of Object.entries(q.stages)) {
    const where = `${w}.${k}`; if (!s.log) bad(`${where}: no journal text`); else words += s.log.split(/\s+/).length; if (s.line && s.at == null) bad(`${where}: a task without a place`); if (s.at != null) placeOk(s.at, where); if (s.line?.length > 70) bad(`${where}: caption too long`);
    if (s.foes) { placeOk(s.foes.at, where); for (const k of [s.foes.kind, s.foes.stand?.[0] ?? 'husk']) if (!D.foes[k]) bad(`${where}: no creature ${k}`); if (!['husk', 'hound', 'stag'].includes(s.foes.kind) && !s.foes.stand) bad(`${where}: ${s.foes.kind} needs a stand-in`); if (!q.stages[s.clear]) bad(`${where}: clear leads nowhere`); }
    for (const t of [s.touch, ...(s.touches ?? [])].filter(Boolean)) { if (!q.talk?.[t.talk]) bad(`${where}: no conversation ${t.talk}`); if (t.at) placeOk(t.at, where); if (!t.label) bad(`${where}: nothing to press`); }
    if ((s.reach || s.tones || s.then) && !q.stages[s.then]) bad(`${where}: then leads nowhere`); for (const n of s.tones ?? []) if (!D.tones[n]) bad(`${where}: no tone ${n}`);
  }
  for (const x of q.extras ?? []) { checkTree(`${w}.${x.id}`, x.id, { start: () => 'a', nodes: { a: { say: x.say } } }); if (!D.items[x.give[0]]) bad(`${w}.${x.id}: no item ${x.give[0]}`); if (!x.label) bad(`${w}.${x.id}: nothing to press`); }
  for (const [id, tree] of Object.entries(q.talk ?? {})) checkTree(`${w}.talk.${id}`, id, tree, (tree.topics ?? []).map(t => t.to).filter(Boolean));
}
for (const r of D.recipes) for (const k of [r.id, ...Object.keys(r.needs)]) if (!D.items[k]) bad(`recipe ${r.id}: no item ${k}`);
for (const [k, s] of Object.entries(D.shops)) for (const i of s.sells) if (!D.items[i]) bad(`shop ${k}: no item ${i}`); for (const [k, f] of Object.entries(D.foes)) for (const [i] of f.loot) if (!D.items[i]) bad(`${k}: no item ${i}`);
// A step tied to a person must be offered before that person's small talk, from every distance; and the game must be asking this very rule.
{ let n = 0; for (const q of Object.values(quests)) for (const [k, s] of Object.entries(q.stages)) for (const t of [s.touch, ...(s.touches ?? [])]) { const who = t && (t.at ?? s.at); if (!t || !isPerson(who)) continue; n++; S.reset(); S.data.quests[q.id] = { stage: k }; const w = E.wants().find(o => o.quest === q.id && o.talk === t.talk && o.id === (t.id ?? null)); if (!w) { bad(`${q.id}.${k}: ${t.label} is never offered`); continue; }
  for (const [wd, nd] of [[1, 1], [2.5, 0.4], [0.4, 2.5], [2.7, 2.7]]) if (!storyFirst(w, wd, { npc: who }, nd)) bad(`${q.id}.${k}: talking to ${who} hides "${t.label}"`); if (storyFirst(w, 2, { npc: 'somebody' }, 1)) bad(`${q.id}.${k}: hides a nearer person`); } S.reset();
  if (!/storyFirst\(w\.w, w\.d, near, nd\)/.test(fs.readFileSync(new URL('../src/game/quests.js', import.meta.url), 'utf8'))) bad('quests.js no longer asks storyFirst which prompt to show'); console.log(`${n} steps tied to a person come before small talk`); }
{ let n = 0; S.data.cycle = 1; for (const id of Object.keys(trees)) for (const met of [false, true]) { S.data.flags = met ? Object.fromEntries(['Maud', 'Joss', 'Wick', 'Averil', 'Quill', 'Dorrit', 'Stile', 'Kes', 'Ansel', 'Ines', 'Gudra', 'Tobit', 'Linnet', 'Pym', 'Drey'].map(k => ['met' + k, true])) : {}; if (!E.begin(id)) continue; for (let i = 0; i < 9 && E.T.open && !E.T.picks; i++) E.T.next(); const at = E.T.picks?.findIndex(p => p.to === 'before') ?? -1; if (at >= 0) { E.T.choose(at); if (!E.T.open || E.T.who !== id) bad(`${id}: asking about before says nothing`); n++; } if (E.T.open) E.close(); } S.data.cycle = 0; S.data.flags = {}; if (n < 19) bad(`only ${n} of 38 meetings remember`); console.log(`${n} meetings remember the first ringing`); }
const bases = ['content-extra.mjs'].filter(f => fs.existsSync(new URL(f, import.meta.url))); for (const f of bases) await (await import(new URL(f, import.meta.url))).default({ load, bad, D, placeOk, count: t => { words += t.split(/\s+/).length; lines++; }, world, makeEngine, isPerson });
console.log(`${Object.keys(quests).length} quests, ${nodesN} conversation nodes, ${lines} lines, ${words} words`);
// ---- 2. every branch. A state is the save plus where the conversation stands; each is visited once.
const save = () => JSON.stringify([S.data, E.freeze()]), back = t => { const [d, f] = JSON.parse(t); S.data = d; E.thaw(f); }, act = f => { try { f(); return true; } catch (e) { bad(e.message + ' ' + (e.stack?.split('\n')[1] ?? '').trim()); return false; } };
const strip = t => { const [d, f] = JSON.parse(t); for (const k of ['xp', 'level', 'points', 'coin', 'tracked', 'kills', 'played', 'brews']) delete d[k]; if (d.items) d.items = Object.keys(d.items).sort(); for (const k in d.quests) delete d.quests[k].past; return JSON.stringify([d, f]); };
/** Does what a player would do next for one quest. Returns the list of states that can follow. */
function moves(id) {
  if (E.T.open) { if (!E.T.picks) return [() => E.T.next()]; return E.T.picks.map((_, i) => () => E.T.choose(i)); }
  const s = g.spec(id); if (!g.started(id)) { const q = quests[id]; if (q.after) return [() => { S.data.quests[q.after] ??= { stage: Object.keys(quests[q.after].stages).at(-1) }; S.data.quests[q.after].done = true; g.start(id); }]; return (q.start0 ?? [() => E.begin(q.giver) || bad(`${id}: ${q.giver} has nothing to say`)]); }
  if (g.done(id)) return null; const out = []; if (s.foes) out.push(() => g.to(id, s.clear)); if ((s.reach || s.tones) && s.then) out.push(() => g.to(id, s.then));
  for (const w of E.wants()) if (w.quest === id) { out.push(() => E.begin(w.talk, { owner: id, touch: w.id })); break; } if (!out.length && isPerson(s.at)) for (const who of [s.at, ...(s.also ?? [])]) out.push(() => { if (!E.begin(who)) bad(`${id}.${g.stage(id)}: ${who} has nothing to say`); }); if (s.end) out.push(() => s.end(g)); return out;
}
const { default: setup } = fs.existsSync(new URL('../src/game/quests/setup.js', import.meta.url)) ? await load('quests/setup.js') : { default: {} };
const want = arg('quest'); let states = 0;
for (const q of Object.values(quests)) {
  if (want && q.id !== want) continue; const reached = new Map(), seenStages = new Set(); let odd = 0;
  for (const [name, prep] of Object.entries(setup[q.id] ?? { fresh: () => {} })) {
    S.reset(); E.close(); if (q.id !== 'main') { S.data.quests.main = { stage: 'after', done: true }; S.data.ending = 'ring'; } if (!act(() => prep(g))) continue; if (q.id === 'main') g.start('main');
    const todo = [[save(), 0]], seen = new Set();
    while (todo.length) {
      const [t, depth] = todo.pop(); back(t); const n = moves(q.id); if (n === null) { for (const [k, f] of Object.entries(q.outcomes)) if (f(g)) reached.set(k, Math.min(reached.get(k) ?? 1e9, depth)); if (!Object.values(q.outcomes).some(f => f(g))) bad(`${q.id}: finished with no declared outcome`); continue; }
      if (!n.length) { bad(`${q.id}.${g.stage(q.id)}: nothing to do (${name})`); continue; } if (depth > 400) { if (!odd++) bad(`${q.id}: goes round without an end`); continue; }
      for (const m of n) { back(t); if (!act(m)) continue; states++; if (q.id === 'main' && S.data.ending && !g.done('main')) { g.to('main', 'after'); g.finish('main', S.data.ending); } if (g.started(q.id)) seenStages.add(g.stage(q.id)); const k = save(), key = strip(k); if (!seen.has(key)) { seen.add(key); todo.push([k, depth + 1]); } }
      if (seen.size > 60000) { bad(`${q.id}: too many states`); break; }
    }
  }
  const missing = Object.keys(q.outcomes).filter(k => !reached.has(k)); if (missing.length) bad(`${q.id}: never ends in ${missing.join(', ')}`); for (const k of Object.keys(q.stages)) if (!seenStages.has(k)) bad(`${q.id}: stage ${k} is never reached`);
  if (arg('verbose') || want) console.log(`  ${q.id}: ${[...reached.keys()].join(', ')}`);
}
// ---- 3. an old save comes forward whole
{ const old = { v: 1, level: 3, coin: 40, items: { redthread: 2 }, equip: {}, skills: ['e1'], tones: ['toll'], quests: { main: { stage: 'after' }, lamps: { stage: 'see' }, salt: { stage: 'tell', done: true } }, flags: { lamp1: true, perrin: 'told' }, taken: {}, found: ['harrowmere'], kills: {}, ending: 'ring', time: 1 }; bag.set('thornwake.save', JSON.stringify(old)); if (!S.load('thornwake.save')) bad('a version 1 save does not load'); const d = S.data; if (d.v !== VERSION || d.quests.lamps.marks?.[0] !== 1 || d.quests.salt.how !== 'told' || !d.quests.main.done || d.rep.unlisted !== 0 || d.coin !== 40) bad('a version 1 save loses something'); void migrate; }
console.log(`${states} steps tried, ${problems.length} problems, ${((performance.now() - t0) / 1000).toFixed(1)}s`); void waypoints; void nameOf; await srv.close(); process.exit(problems.length ? 1 : 0);
