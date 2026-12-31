// The Reach going on by itself: weather, wayside bells, hunts from the board, and things that happen on the road.
import { bells, FAULT } from './wayside.js';
import { named, slip, rng } from './hunts.js';
import { events as happenings } from './events.js';
import { finds, pages, setDone } from './finds.js';
import { traits } from './foes.js';
import { written, brewing } from './tinctures.js';
import { items, tones, REP } from './data.js';
import { near as from } from './sites.js';
const WEATHER = [['clear', 0.46], ['overcast', 0.26], ['mist', 0.14], ['storm', 0.14]];
export function makeLiving(ctx, o) {
  const { THREE, events, ground } = ctx, S = ctx.game, { E, props, stand, spawnGroup, dismiss, live, sfx, lights } = o, { g } = E, P = () => ctx.player, say = text => events.emit('notice', { text, kind: 'note' });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), fit = x => stand(...x, 1).map(Math.round), weather = () => ctx.sky?.weather ?? null, V = (x, z) => new THREE.Vector3(x, ground.heightAt(x, z), z);
  const face = (x, z, t) => Math.atan2(t.x - x, t.z - z);
  const parked = new Map(), park = (n, spare) => { n.talking = false; n.lookAt?.(null); n.moveTo(-990 + spare.length * 2, -990, 0); spare.push(n); };
  // ---- somebody standing about: the actor module's people when it offers them, otherwise a plain figure
  function person({ model = 'fisher', job = 'greet', name = '' }, x, z, yaw, seed = 1) {
    if (ctx.addNpc) { // figures are costly, so one that leaves is parked out of sight and comes back as somebody else
      const key = model + job, spare = parked.get(key) ?? parked.set(key, []).get(key), h = { position: V(x, z), height: model === 'wick' ? 1.25 : 1.7, npc: null, gone: false, remove() { h.gone = true; if (h.npc) park(h.npc, spare); h.npc = null; } }, use = n => { if (h.gone) return park(n, spare); h.npc = n; n.name = name; h.position = n.position; };
      const old = spare.pop(); if (old) { old.moveTo(x, z, yaw); use(old); } else Promise.resolve(ctx.addNpc({ name, model, job, x, z, yaw, tint: [0xffffff, 0xd9c4a8, 0xa9b8c2, 0xc9d0b0][Math.abs(seed) % 4] })).then(use).catch(e => console.error('[living]', e)); return h;
    }
    const r = rng(seed * 977 + 13), pick = a => a[Math.floor(r() * a.length)], kid = model === 'wick', m = props.person({ coat: pick([0x5b4632, 0x3f4a44, 0x55504a, 0x6a4a30]), cloak: pick([0x3a3a34, 0x4d5a3a, 0x33302c]), hair: pick([0x2a2320, 0x8a6a40, 0x9a968c, 0x5a3a22]), skin: pick([0xb98f72, 0x7d553c, 0xc79a7c, 0x9a6c4e]), height: kid ? 1.2 : 1.6 + r() * 0.2 });
    m.position.copy(V(x, z)); m.rotation.y = yaw; m.traverse(q => { q.castShadow = true; }); ctx.scene.add(m); return { position: m.position, height: kid ? 1.2 : 1.68, mesh: m, remove() { m.removeFromParent(); m.traverse(q => q.geometry?.dispose()); } };
  }
  // ---- weather: a slow chance machine, unless a hunt needs a particular sky and the player has come for it
  let skyT = 160; const wanted = () => { const h = hunt(); return h && h.weather && rec().s === 'lair' && dist(P().position, h.pos) < 190 ? h.weather : null; };
  function sky(dt) {
    if (!ctx.sky?.setWeather) return; const w = wanted(); if (w && weather() !== w) { ctx.sky.setWeather(w, 14); skyT = 240; return; }
    if ((skyT -= dt) > 0) return; skyT = 220 + Math.random() * 260; const h = ctx.time.hour; let r = Math.random(), n = 'clear'; for (const [k, p] of WEATHER) { const q = k === 'mist' && (h < 9 || h > 20) ? p * 2 : p; if ((r -= q) <= 0) { n = k; break; } } ctx.sky.setWeather(n, 40);
  }
  // ---- wayside bells
  const list = bells.map((b, i) => {
    const [x, z] = fit(b.at), f = props.frame(1.5, 1.9, 0.27), yaw = i * 1.7 % 6.28; props.place(f, x, z, yaw); const w = { ...b, x, z, pos: f.position, f, y: f.position.y, yaw, folkAt: null, group: null, lamp: null }; return w;
  });
  const stateOf = w => S.data.bells[w.id] ?? null, partsOf = w => Object.entries(w.needs).map(([k, n]) => `${items[k].name} ${Math.min(S.count(k), n)} of ${n}`).join(', ');
  function dress(w) { // what is wrong with it is visible from the road
    const up = !!stateOf(w), pv = w.f.userData.pivot; pv.userData.at ??= pv.position.clone(); w.f.rotation.set(0, w.yaw, 0); w.f.position.y = w.y; pv.position.copy(pv.userData.at); pv.rotation.set(0, 0, 0);
    if (!up) { if (w.fault === 'post') { w.f.rotation.set(0.5, w.yaw, 0.34, 'YXZ'); w.f.position.y = w.y - 0.25; } if (w.fault === 'silt') w.f.position.y = w.y - 1.05; if (['rope', 'crack', 'taken', 'post'].includes(w.fault)) { pv.position.set(w.fault === 'taken' ? 2.6 : 0.5, 0.42, 0.75); pv.rotation.set(1.75, 0, 0.5); } }
    if (stateOf(w) === 'mended') { if (!w.lamp) { const [x, z] = stand(w.x + 2.6, w.z + 1.2, 0.3); w.lamp = props.place(props.lamp(), x, z, w.yaw); lights.push(w.lamp); } } else if (w.lamp) { lights.splice(lights.indexOf(w.lamp), 1); w.lamp.removeFromParent(); w.lamp = null; }
    if (stateOf(w) !== 'mended' && w.who) { w.who.remove(); w.who = null; }
  }
  let song = { w: null, i: 0 };
  function phrase(w) { w.tune.forEach((n, i) => o.beats.push({ t: 0.3 + i * 1.1, f() { sfx(n, w.pos, 0.8); w.swing = 1; } })); say(w.tune.map(n => tones[n].name).join(', ') + '.'); }
  const lacks = w => w.tune.find(n => !S.data.tones.includes(n));
  function lookBell(w) {
    if (stateOf(w) === 'hung') { const l = lacks(w); if (l) return tellBell(w, [['', 'It hums, very low, a phrase with a note in it that you do not carry yet.']]); song = { w, i: 0 }; phrase(w); return; }
    const can = Object.entries(w.needs).every(([k, n]) => S.count(k) >= n);
    tellBell(w, [['', w.look], ['', `${FAULT[w.fault]} (${partsOf(w)}.)`]], [...(can ? [{ t: 'Mend it.', do() { for (const [k, n] of Object.entries(w.needs)) S.take(k, n); S.data.bells[w.id] = 'hung'; dress(w); sfx('craft', w.pos); song = { w, i: 0 }; const l = lacks(w); if (l) say('It hums a note you do not carry yet.'); else { say('It hums a phrase. Sound it back.'); phrase(w); } } }] : []), { t: can ? 'Not now.' : 'Come back with the parts.' }]);
  }
  const tellBell = (w, lines, pick) => { o.focus(w.pos); E.tell('wayside', { start: () => 'a', nodes: { a: { say: lines, pick } } }); };
  events.on('tone', ({ name }) => {
    const w = song.w; if (!w || stateOf(w) !== 'hung' || dist(P().position, w.pos) > 11) return;
    if (w.tune[song.i] !== name) { song.i = 0; say('Not that. Listen again.'); o.beats.push({ t: 1.6, f: () => phrase(w) }); events.emit('tones:reset'); return; }
    w.swing = 1; if (++song.i < w.tune.length) { o.beats.push({ t: 0.5, f: () => events.emit('tones:reset') }); return; } o.beats.push({ t: 1.3, f: () => mend(w) });
  });
  function mend(w) {
    if (stateOf(w) === 'mended') return; S.data.bells[w.id] = 'mended'; song.w = null; dress(w); g.respect(w.people, 10); S.xp(90 + S.data.level * 8); S.save === undefined || events.emit('bellmended', w); sfx('discover', w.pos); ctx.fx?.toll(w.pos, 16); events.emit('tones:reset');
    events.emit('discover', { name: w.name, sub: 'The bell is mended', at: [w.x, w.z] }); if (w.group) { dismiss(w.group); w.group = null; } tellBell(w, [['', w.done]]);
  }
  // What people wrote down. A whole place read through is worth something; everything read is worth more.
  function read(f) {
    S.data.finds.push(f.id); S.xp(12); o.focus(f.pos); const whole = setDone(f.place, S.data.finds), all = S.data.finds.length >= pages.length, say = [['', f.text]], brew = written(f.id), fresh = brew && !S.data.brews[brew]; if (brew) say.push(['', brewing[brew].say]);
    if (whole) say.push(['', `That is the last of it here. You put it in your book under "${finds[f.place][0]}".`]); if (all) say.push(['', 'And that is the last page of the book. You had thought that it would be heavier.']);
    E.tell('page', { start: () => 'a', nodes: { a: { say, do() { if (fresh) { S.data.brews[brew] = 1; events.emit('notice', { text: `You know how to make ${items[brew].name}.`, kind: 'item' }); } if (whole) { S.xp(60); S.give('belldrops', 2); } if (all) S.give('daybook'); } } } });
  }
  const quiet = (x, z) => list.some(w => stateOf(w) === 'mended' && Math.hypot(w.x - x, w.z - z) < w.calm);
  // ---- hunts
  const kinds = () => [...(ctx.creatureKinds ?? ['husk', 'hound', 'stag'])], play = h => kinds().includes(h.kind) ? h.kind : h.stand ?? h.kind, cache = new Map();
  function huntOf(id) {
    if (!id) return null; let h = cache.get(id); if (h) return h; const r = S.data.hunts[id]; const n = named.find(k => k.id === id); h = n ? { ...n } : slip(S.data.board.seed, +id.slice(1), r?.level ?? S.data.level, r?.kinds ?? kinds());
    const [x, z] = fit(h.lair); h.pos = V(x, z); h.clues = h.clues.map((c, i) => { const [a, b] = fit(c.at); return { i, pos: V(a, b), text: c.text ?? traits[c.trait].clue, trait: c.trait ?? h.traits[i % h.traits.length] }; }); cache.set(id, h); return h;
  }
  const hunt = () => huntOf(S.data.hunt), rec = () => S.data.hunts[S.data.hunt];
  const Board = {
    /** Up to three named beasts within reach, and three slips. */
    offers() { const lv = S.data.level, open = named.filter(n => S.data.hunts[n.id]?.s !== 'paid' && n.level <= lv + 3).slice(0, 3), a = []; for (let i = S.data.board.at; a.length < 3; i++) { const id = 's' + i; if (S.data.hunts[id]?.s === 'paid') continue; const h = S.data.hunts[id] ? huntOf(id) : slip(S.data.board.seed, i, lv, kinds()); a.push({ ...h, id }); } return [...open, ...a]; },
    get current() { return S.data.hunt; }, state: id => S.data.hunts[id]?.s ?? null,
    take(id) { if (S.data.hunt && rec()?.s === 'proof') return false; S.data.hunts[id] ??= { s: 'clues', marks: [], ...(named.some(n => n.id === id) ? {} : { level: S.data.level, kinds: kinds() }) }; S.data.hunt = id; S.data.tracked = 'hunt'; cache.delete(id); sfx('quest'); events.emit('quest', { id: 'hunt', kind: 'new' }); return true; },
    pay() { const h = hunt(), r = rec(); if (r?.s !== 'proof') return false; r.s = 'paid'; const k = REP[h.people] ? h.people : 'harrowmere'; S.pay(Math.round(h.pay * (1 + Math.max(0, S.data.rep[k]) / 250))); if (h.reward) S.give(h.reward); if (h.goods) S.give(...h.goods); g.respect(k, h.reward ? 9 : 4); S.data.board.done++; while (S.data.hunts['s' + S.data.board.at]?.s === 'paid') { delete S.data.hunts['s' + S.data.board.at]; S.data.board.at++; } events.emit('hunt:paid', h); S.data.hunt = null; if (S.data.tracked === 'hunt') S.data.tracked = 'main'; sfx('done'); return true; },
  };
  let prey = null; const ready = h => E.open(h.hours) && (!h.weather || !weather() || weather() === h.weather);
  function chase() {
    const h = hunt(), r = rec(), p = P().position; if (!h || !r) { if (prey) { dismiss(prey); prey = null; } return; }
    if (prey && prey.hunt !== S.data.hunt) { dismiss(prey); prey = null; }
    if (r.s !== 'lair') return; const d = dist(p, h.pos);
    if (!prey && d < 75 && ready(h)) { prey = spawnGroup('hunt', { kind: play(h), n: h.pair ?? 1, at: [h.pos.x, h.pos.z], r: h.pair > 1 ? 5 : 1 }); prey.hunt = S.data.hunt; prey.list.forEach((c, i) => S.foes.arm(c, { level: h.level, traits: h.traits, hp: h.hp, scale: h.scale, name: h.name, pack: h.pair > 1 ? h.id : null, hunt: h.id, xp: h.reward ? 5 : 2.6 / (h.pair ?? 1), hurt: h.pair > 2 ? 0.8 : 1.1 })); if (h.pack) { const m = spawnGroup('hunt', { kind: kinds().includes(h.pack[0]) ? h.pack[0] : 'husk', n: h.pack[1], at: [h.pos.x, h.pos.z], r: 7 }).list; m.forEach(c => S.foes.arm(c, { level: Math.max(1, h.level - 2), hp: 0.7, xp: 0.5, hurt: 0.8 })); prey.list.push(...m); } return; }
    if (prey && prey.list.length && prey.list.every(c => !live(c))) { prey = null; r.s = 'proof'; o.beats.push({ t: 2.4, f() { if (h.end) { o.focus(h.pos); E.tell('clue', { start: () => 'a', nodes: { a: { say: [['', h.end]] } } }); } else say('Proof taken. The board will pay.'); } }); events.emit('quest', { id: 'hunt', kind: 'step' }); }
    else if (prey && d > 190) { dismiss(prey); prey = null; }
  }
  const boards = [{ at: [128, 232], who: 'harrowmere' }, { at: from('saltmarket', 4, -11), who: 'saltmarket' }, { at: from('rookery', 2, 8), who: 'unlisted' }].map(b => { const [x, z] = fit(b.at), m = props.board?.(); if (m) props.place(m, x, z, face(x, z, { x: x - 1, z: z + 6 })); return { ...b, pos: V(x, z) }; });
  // ---- things on the road
  let ev = null, evT = 80;
  const lands = { road: (x, z) => ground.roadAt(x, z) > 0.4, wood: (x, z) => ground.roadAt(x, z) < 0.1 && ground.heightAt(x, z) > 8 && ground.heightAt(x, z) < 120, fen: (x, z) => ground.heightAt(x, z) < 8 && ground.roadAt(x, z) < 0.3, crag: (x, z) => ground.heightAt(x, z) > 60, any: () => true };
  const may = e => { const last = S.data.events[e.id]; return (last == null || (!e.once && S.data.played - last > e.wait * 60)) && E.open(e.hours) && (!e.weather || e.weather === weather()) && (!e.if || e.if(g)); };
  function happen(force) {
    const p = P().position, pool = happenings.filter(e => force ? e.id === force : may(e)); if (!pool.length) return false; const e = pool[Math.floor(Math.random() * pool.length)], yaw = P().yaw ?? 0;
    for (let k = 0; k < 40; k++) {
      const a = yaw + (Math.random() - 0.5) * (k < 20 ? 1.6 : 6), r = 48 + Math.random() * 30, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (Math.abs(x) > 960 || Math.abs(z) > 960 || ground.villageAt(x, z) > 0.05 || !(lands[e.land] ?? lands.any)(x, z)) continue; const [u, v] = stand(x, z, 1.2); if (Math.hypot(u - x, v - z) > 8) continue;
      ev = { e, pos: V(u, v), folk: [], props: [], group: null, phase: null, done: false, t: 0 }; const s = (S.data.played | 0) + 7;
      (e.folk ?? []).forEach((f, i) => { const [fx, fz] = stand(u + (i ? Math.cos(i * 2.4) * 1.7 : 0), v + (i ? Math.sin(i * 2.4) * 1.7 : 0), 0.3); ev.folk.push(person(f, fx, fz, face(fx, fz, p), s + i)); });
      if (e.prop && props[e.prop] && e.prop !== 'herbs') { const [px, pz] = stand(u + 2.8, v + 1.4, 1), m = props.place(props[e.prop](), px, pz, a + 0.7); if (e.prop === 'lamp') lights.push(m); ev.props.push(m); }
      if (e.beast) { const [kind, n, passive] = e.beast; ev.group = spawnGroup('ev', { kind, n, at: [u, v], r: passive ? 0.5 : 5 }); if (passive) ev.group.list.forEach(c => { c.passive = true; }); ev.calm = passive; }
      return true;
    }
    return false;
  }
  function endEvent() { if (!ev) return; ev.folk.forEach(f => f.remove()); ev.props.forEach(m => { const i = lights.indexOf(m); if (i >= 0) lights.splice(i, 1); m.removeFromParent(); }); if (ev.group) dismiss(ev.group); ev = null; evT = 110 + Math.random() * 130; }
  const beaten = () => !ev.group || ev.calm || ev.group.list.every(c => !live(c));
  function talkEvent() { const q = ev, f = q.folk[0]; S.data.events[q.e.id] = Math.round(S.data.played); o.focus(f?.position ?? q.pos, f?.height); f?.npc?.lookAt?.(P().position); const ph = q.phase; q.phase = null; q.done = true; E.tell('event', q.e, ph); }
  const api = {
    list, boards, board: Board, quiet, person, huntOf, get hunt() { return hunt(); }, get event() { return ev; }, happen, endEvent, mend, stateOf: id => S.data.bells[id] ?? null,
    ambush(kind, n, phase) { if (!ev) return; if (ev.group) dismiss(ev.group); ev.group = spawnGroup('ev', { kind, n, at: [ev.pos.x, ev.pos.z], r: 13 }); ev.calm = false; ev.phase = phase; ev.done = false; }, after(phase) { if (ev) { ev.phase = phase; ev.done = false; } },
    /** Bell-posts of their own: a mended bell can be travelled to. */
    posts: () => list.filter(w => stateOf(w) === 'mended').map(w => ({ id: 'bell-' + w.id, name: w.name, at: [w.x, w.z] })),
    tracked() { const h = hunt(), r = rec(); if (!h || !r) return null; const c = h.clues.filter(k => !r.marks.includes(k.i)).sort((a, b) => dist(a.pos, P().position) - dist(b.pos, P().position))[0], b = boards.map(k => k.pos).sort((x, y) => dist(x, P().position) - dist(y, P().position))[0];
      return { id: 'hunt', title: h.name, line: r.s === 'clues' ? `Look for signs, ${h.clues.length - r.marks.length} left.` : r.s === 'proof' ? 'Take the proof to a hunting board.' : !E.open(h.hours) ? (h.hours[0] > 12 ? 'It comes after dark. Rest at a bell-post, or wait.' : 'It is only about in the morning. Rest at a bell-post, or wait.') : 'Go to its ground, and kill it.', target: r.s === 'clues' ? c.pos : r.s === 'proof' ? b : h.pos }; },
    nearest(p) { // the best thing of ours within reach
      let best = null; const offer = (pos, r, label, act) => { const d = Math.hypot(pos.x - p.x, pos.z - p.z); if (d < r && label && (!best || d < best.d)) best = { d, pos, label, act }; };
      for (const w of list) if (Math.abs(w.x - p.x) < 5 && Math.abs(w.z - p.z) < 5) { const s = stateOf(w); if (s !== 'mended') offer(w.pos, 3, s ? 'Listen to the bell' : `Look at the ${w.fault === 'taken' ? 'empty frame' : 'fallen bell'}`, () => lookBell(w)); }
      for (const w of list) if (w.who) offer(w.who.position, 2.6, `Talk to ${w.folk.name}`, () => { const k = 'met-' + w.id, first = !S.data.flags[k]; o.focus(w.who.position, w.who.height); w.who.npc?.lookAt?.(p); E.tell('folk', { start: () => 'a', nodes: { a: { say: [['@' + w.folk.name, w.folk.say[first ? 0 : 1]]], do() { if (first) S.xp(15); S.data.flags[k] = true; } } } }); });
      for (const b of boards) offer(b.pos, 2.8, rec()?.s === 'proof' ? 'Hand in the proof' : 'Read the board', () => events.emit('board'));
      const h = hunt(), r = rec(); if (h && r?.s === 'clues') for (const c of h.clues) if (!r.marks.includes(c.i)) offer(c.pos, 3.4, 'Look closer', () => { r.marks.push(c.i); if (c.trait) S.foes.know(c.trait); S.xp(15); o.focus(c.pos); const last = r.marks.length === h.clues.length; if (last) { r.s = 'lair'; h.traits.forEach(S.foes.know); } E.tell('clue', { start: () => 'a', nodes: { a: { say: [['', c.text], ...(c.trait ? [['', `${traits[c.trait].name}. ${traits[c.trait].weak}`]] : [])] } } }); if (last) events.emit('quest', { id: 'hunt', kind: 'step' }); });
      if (ev && (!ev.done || ev.phase) && beaten() && !(ev.phase == null && ev.done)) offer(ev.pos, 3.6, ev.phase ? (ev.folk[0] ? 'Speak again' : ev.e.label) : ev.e.label, talkEvent);
      for (const f of pages) if (Math.abs(f.x - p.x) < 4 && Math.abs(f.z - p.z) < 4 && !S.data.finds.includes(f.id)) offer(f.pos ??= new THREE.Vector3(f.x, ctx.ground.heightAt(f.x, f.z), f.z), 3.8, `Read what is on the ${f.on}`, () => read(f));
      return best;
    },
    tick(dt) { // five times a second while playing
      const p = P().position; chase(); if (!ctx.combat?.engaged) for (const f of pages) if (Math.abs(f.x - p.x) < 13 && Math.abs(f.z - p.z) < 13 && !f.told && !S.data.finds.includes(f.id)) { f.told = true; events.emit('notice', { text: `There is something written on the ${f.on} here.`, kind: 'note' }); break; }
      for (const w of list) { const d = Math.hypot(w.x - p.x, w.z - p.z), s = stateOf(w); w.f.visible = d < 170; if (w.lamp) w.lamp.visible = d < 170;
        if (!s && !w.group && d < 60 && !S.data.quests[w.spare] && S.data.taken['g-' + w.id] == null) w.group = spawnGroup('bell', { kind: w.guard[0], n: w.guard[1], at: [w.x, w.z], r: 8 }); else if (w.group) { if (w.group.list.every(c => !live(c))) { w.group = null; S.data.taken['g-' + w.id] = Math.round(S.data.played); } else if (d > 170) { dismiss(w.group); w.group = null; } }
        if (s === 'mended' && !w.who && d < 110) { const [x, z] = stand(w.x - 2.4, w.z + 2, 0.4); w.who = person(w.folk, x, z, face(x, z, { x: w.x, z: w.z }), w.x | 0); } else if (w.who && d > 160) { w.who.remove(); w.who = null; } }
      if (ev) { ev.t += dt; const d = dist(ev.pos, p); if (d > 150 || (ev.done && !ev.phase && d > 70)) endEvent(); } else if (!ctx.combat?.engaged && !hunt()?.pos?.near && (evT -= dt) <= 0) { if (ground.villageAt(p.x, p.z) > 0.05 || !happen()) evT = 15; }
    },
    frame(dt, t) { sky(dt); for (const w of list) { if (!w.f.visible) continue; if (w.swing > 0) w.swing = Math.max(0, w.swing - dt * 0.4); if (stateOf(w)) w.f.userData.pivot.rotation.x = Math.sin(t * (w.swing > 0 ? 5 : 1.2)) * (0.03 + (w.swing ?? 0) * 0.35); } },
    reload() { for (const f of pages) f.told = false; cache.clear(); prey = null; song.w = null; endEvent(); evT = 80; for (const w of list) { w.group = null; if (w.who) { w.who.remove(); w.who = null; } dress(w); } },
  };
  list.forEach(dress); return api;
}
