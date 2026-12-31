// The story engine: quest stages, conversation and consequences. No rendering and no THREE, so tools/content-test.mjs can run every branch.
//
// Quest file (src/game/quests/*.js, default export):
//   { id, title, kind: 'main' | 'side', act?, after?: quest that starts this one when it ends, giver, first, stages, talk?, outcomes?, close? }
// Stage: { line, log, at, foes?: { kind, n, at, r, name?, hp?, scale?, traits?, stand?: [kind, n] while kind has no body yet }, clear?, touch?: { label, talk }, touches?: [{ id, at, label, talk, prop? }], then?,
//          reach?: metres, tones?: [names], hours?: [from, to], on?(g) }
//   also: [people] who will hear it as well as the one at `at`.
//   clear: next stage once foes fall. then: next stage once every touch is marked, the place is reached, or the tones are sounded.
// Tree: { start(g) -> node id or null, topics?: [{ t, to, if? }], nodes }. In a quest, start returning null leaves the person to somebody else.
// Node: { say: [[speaker, text], ...] | g => [...], pick?: [{ t, to?, if?, do? }], to?, do?, hub? }. Speaker '' is narration.
//   hub nodes also offer the topics that quests hang on that person. `to: 'hub'` goes back to the person's own first node.
import { HERO, cast } from './cast.js';
import { people, trees } from './people.js';
import { questFiles } from './quests/index.js';
import { REP, repOf } from './data.js';
import { PLAYERS } from './ninefold.js';
import { lessonOf } from './tinctures.js';
export const nameOf = id => id?.[0] === '@' ? id.slice(1) : id === 'isaura' ? HERO : (cast[id] ?? people[id])?.name ?? '';
/** Whether what a quest wants touched beats the nearest other prompt. Its person's own small talk never hides it, however they stand. */
export const storyFirst = (want, wd, near, nd) => !!want && (wd < nd || !!near?.climb || (!!near?.npc && near.npc === want.at));
export const isPerson = id => id in cast || id in people;
export async function makeEngine(ctx, hooks = {}) {
  const { events } = ctx, S = ctx.game, sfx = (name, position, gain = 1) => events.emit('sfx', { name, position, gain });
  let api; const quests = {}; for (const [id, load] of Object.entries(questFiles)) { const q = (await load()).default; if (q.id !== id) throw new Error(`quest file ${id} holds ${q.id}`); quests[id] = q; }
  const rec = id => S.data.quests[id], stage = id => rec(id)?.stage ?? null, done = id => !!rec(id)?.done, spec = id => quests[id]?.stages[stage(id)];
  const must = id => quests[id] ?? (() => { throw new Error(`no quest ${id}`); })();
  const g = {
    S, stage, done, quests, spec, get flags() { return S.data.flags; }, get ending() { return S.data.ending; }, flag(k, v = true) { S.data.flags[k] = v; },
    active: id => !!rec(id) && !done(id), started: id => !!rec(id), count: id => S.count(id), rep: k => S.data.rep[k] ?? 0, standing: k => repOf(S.data.rep[k] ?? 0).id, trust: k => S.data.trust[k] ?? 0,
    give: (id, n) => S.give(id, n), take: (id, n) => S.take(id, n), pay: n => S.pay(n), xp: n => S.xp(n),
    respect(k, n) { if (!REP[k]) throw new Error(`no standing ${k}`); const a = repOf(g.rep(k)).id; S.data.rep[k] = Math.max(-100, Math.min(100, g.rep(k) + n)); const b = repOf(g.rep(k)); events.emit('standing', { id: k, by: n, name: b.name, crossed: a !== b.id }); },
    befriend(k, n = 1) { S.data.trust[k] = Math.max(0, Math.min(5, g.trust(k) + n)); events.emit('trust', { id: k, name: nameOf(k), by: n }); },
    start(id) { if (rec(id)) return; must(id); S.data.quests[id] = { stage: quests[id].first }; S.data.tracked = id; quests[id].stages[quests[id].first].on?.(g); events.emit('quest', { id, stage: stage(id), kind: 'new' }); if (quests[id].kind !== 'main') sfx('quest'); },
    to(id, s) { if (!must(id).stages[s]) throw new Error(`no stage ${id}.${s}`); if (!rec(id)) g.start(id); if (stage(id) === s) return; const r = rec(id); r.stage = s; (r.past ??= [quests[id].first]).push(s); delete r.marks; S.data.tracked = id; S.xp(quests[id].kind === 'main' ? 25 : 10); quests[id].stages[s].on?.(g); events.emit('quest', { id, stage: s, kind: 'step' }); sfx('quest'); },
    finish(id, how) { const r = rec(id); if (!r || r.done) return; r.done = true; if (how) r.how = how; S.xp(quests[id].xp ?? (quests[id].kind === 'main' ? 300 : 90)); if (S.data.tracked === id) S.data.tracked = Object.keys(S.data.quests).find(k => quests[k]?.kind === 'main' && !done(k)) ?? 'main'; events.emit('quest', { id, kind: 'done' }); sfx('done'); g.follow(); },
    /** Starts whatever comes after a finished quest. Also run on load, so that old saves reach new acts. */
    follow() { for (const q of Object.values(quests)) if (q.after && done(q.after) && !rec(q.id)) g.start(q.id); }, closing: () => api.closing(),
    finale(kind) { S.data.finale = kind; if (hooks.finale) hooks.finale(kind); else { g.to('thornwake', 'after'); g.finish('thornwake', kind); } },
    how: id => rec(id)?.how ?? null,
    // Marks the thing being touched as dealt with; the stage moves on once all of them are.
    mark(id = T.touch) { const q = T.owner; if (!q || id == null) return; const r = rec(q), s = spec(q); if (!s?.touches || r.marks?.includes(id)) return; (r.marks ??= []).push(id); if (s.then && s.touches.every(t => r.marks.includes(t.id))) g.to(q, s.then); },
    touching: () => T.touch,
    marked: (q, id) => !!rec(q)?.marks?.includes(id), marks: q => rec(q)?.marks?.length ?? 0,
    tone(n) { if (!S.data.tones.includes(n)) { S.data.tones.push(n); events.emit('newtone', n); sfx(n); } },
    trade(shop) { events.emit('shop', shop); }, play(who, stake) { events.emit('ninefold', { who, stake }); }, board() { events.emit('board'); }, bench(what) { events.emit('bench', what); }, raise: room => hooks.raise?.(room), delve: id => hooks.delve?.(id),
    ambush: (...a) => hooks.ambush?.(...a), after: p => hooks.after?.(p), ferry: (...a) => hooks.ferry?.(...a), end: (...a) => hooks.end?.(...a), hour: h => { ctx.time.hour = h; }, sfx,
    lampsLit: () => [0, 1, 2].reduce((n, i) => n + (S.data.flags['lamp' + i] ? 1 : 0), 0),
  };
  // ---- conversation. ctx.talk is what the interface draws.
  const T = { open: false, who: '', name: '', text: '', picks: null, id: null, owner: null, touch: null, next, choose, begin };
  let tree = null, node = null, line = 0;
  const own = id => trees[id] ?? null;
  /** Everything a person might start with: quests that want a word first (main before side), then their own tree. */
  function begin(id, { owner = null, touch = null } = {}) {
    let node0 = null; tree = null; T.owner = owner; T.touch = touch;
    if (owner) { tree = quests[owner].talk?.[id]; if (!tree) throw new Error(`quest ${owner} has no conversation ${id}`); node0 = tree.start(g); }
    else {
      const all = Object.values(quests).filter(q => q.talk?.[id]).sort((a, b) => (b.kind === 'main') - (a.kind === 'main') || (S.data.tracked === b.id) - (S.data.tracked === a.id));
      for (const q of all) { const n = q.talk[id].start?.(g); if (n) { tree = q.talk[id]; node0 = n; T.owner = q.id; break; } }
      if (!tree && own(id)) { tree = own(id); node0 = tree.start(g); }
    }
    if (!tree || !node0) return false; T.id = id; T.open = true; hooks.opened?.(id, T.owner); enter(node0); return true;
  }
  /** A conversation that belongs to no quest: a road event, a clue, a bell. */
  function tell(id, t, phase) { tree = t; T.owner = null; T.touch = null; const n = phase ?? t.start(g); if (!n) { tree = null; return false; } T.id = id; T.open = true; hooks.opened?.(id, null); enter(n); return true; }
  const topicsFor = id => [...(S.data.cycle && trees[id]?.nodes.before && T.owner == null ? [{ t: 'Have we done this before?', to: 'before' }] : []), ...Object.values(quests).flatMap(q => (q.talk?.[id]?.topics ?? []).filter(t => t.if(g)).map(t => ({ t: t.t, topic: q.id, to: t.to, do: t.do }))), ...(PLAYERS[id] && id !== 'stile' && S.data.flags.sticks ? [{ t: 'Have you time for a game of sticks?', do: g => g.play(id) }] : []), ...(T.owner == null && tree === own(id) && lessonOf(id, g) ? [lessonOf(id, g)] : [])];
  function enter(n) {
    if (n === 'hub') { tree = own(T.id); T.owner = null; n = tree.start(g); }
    const src = tree.nodes[n]; if (!src) throw new Error(`no node ${T.id}.${n}`); node = { id: n, ...src }; node.say = typeof src.say === 'function' ? src.say(g) : src.say; line = 0; show();
  }
  function show() {
    const [who, text] = node.say[line]; T.who = who; T.text = text; T.name = nameOf(who); T.picks = null;
    if (line === node.say.length - 1 && node.pick) { if (node.do && !node.did) { node.did = true; node.do(g); } T.picks = [...(node.hub ? topicsFor(T.id) : []), ...node.pick.filter(p => !p.if || p.if(g))]; }
    events.emit('talk', T);
  }
  function next() { if (!T.open || T.picks) return; if (++line < node.say.length) { show(); return; } const n = node; if (n.to) { n.do?.(g); enter(n.to); } else { close(); n.do?.(g); } }
  function choose(i) { const p = T.picks?.[i]; if (!p) return; sfx('pick'); if (p.topic) { T.owner = p.topic; tree = quests[p.topic].talk[T.id]; } if (p.to) { p.do?.(g); enter(p.to); } else { close(); p.do?.(g); } }
  function close() { T.open = false; T.picks = null; hooks.closed?.(); events.emit('talk', T); }
  // For the simulator: where the conversation stands, as plain data, and back again.
  const freeze = () => ({ open: T.open, id: T.id, owner: T.owner, touch: T.touch, own: tree && tree === own(T.id), node: node?.id, line, did: node?.did });
  function thaw(f) { Object.assign(T, { open: f.open, id: f.id, owner: f.owner, touch: f.touch, picks: null }); if (!f.open) return; tree = f.own ? own(f.id) : quests[f.owner].talk[f.id]; const src = tree.nodes[f.node]; node = { id: f.node, ...src, did: true }; node.say = typeof src.say === 'function' ? src.say(g) : src.say; line = f.line; show(); }
  api = {
    g, T, quests, begin, tell, close, freeze, thaw,
    /** Places and people the current stages ask for. */
    wants() { const out = []; for (const id in S.data.quests) { if (!quests[id] || done(id)) continue; const s = spec(id); if (!s) continue; if (s.touch) out.push({ quest: id, id: null, at: s.touch.at ?? s.at, r: s.touch.r ?? 3.2, label: s.touch.label, talk: s.touch.talk, hours: s.hours, tones: s.tones, under: !!s.under }); for (const t of s.touches ?? []) if (!g.marked(id, t.id)) out.push({ quest: id, r: 2.8, hours: s.hours, under: !!s.under, ...t }); } return out; },
    open: (hours, h = ctx.time.hour) => !hours || (hours[0] < hours[1] ? h >= hours[0] && h < hours[1] : h >= hours[0] || h < hours[1]),
    tracked() { const id = quests[S.data.tracked] && rec(S.data.tracked) && !done(S.data.tracked) ? S.data.tracked : Object.keys(S.data.quests).find(k => quests[k] && !done(k)); const s = id && spec(id); return s?.line ? { id, title: quests[id].title, line: s.line + (s.hours && !api.open(s.hours) ? ' Wait for dark.' : ''), at: s.at, quest: id } : null; },
    list: () => Object.keys(S.data.quests).filter(id => quests[id]).map(id => { const q = quests[id], r = rec(id), keys = Object.keys(q.stages), past = r.past ?? keys.slice(0, keys.indexOf(r.stage) + 1); return { id, title: q.title, kind: q.kind, act: q.act, done: !!r.done, line: q.stages[r.stage]?.line, log: q.stages[r.stage]?.log, history: past.map(k => q.stages[k]?.log).filter(Boolean), tracked: api.tracked()?.id === id }; }),
    /** Closing lines from every quest that has something to say about how it ended. */
    closing: () => Object.values(quests).map(q => q.close?.(g)).filter(Boolean),
  };
  return api;
}
