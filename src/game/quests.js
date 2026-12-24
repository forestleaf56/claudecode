// Runs the story: stages, encounters, things to touch, conversation, loot, travel, autosave and the two endings.
import { quests, talk, places, waypoints, epilogue } from './story.js';
import { cast, HERO } from './cast.js';
import { foes, items } from './data.js';
import { AUTO_KEY } from './state.js';
import { makeProps } from './props.js';
const AMBIENT = [['husk', 2, -60, 300, 9], ['husk', 3, -420, 300, 12], ['husk', 2, 40, 620, 10], ['hound', 2, 212, -150, 12], ['hound', 3, 372, -400, 12], ['hound', 2, 470, 120, 12], ['husk', 2, 170, 560, 10], ['husk', 2, 60, 850, 10], ['hound', 2, -190, -330, 14], ['husk', 2, -180, 560, 10], ['hound', 2, 640, 130, 12]];
export async function createQuests(ctx) {
  const { THREE, events, ground } = ctx, S = ctx.game, props = makeProps(ctx), still = !!ctx.view, P = () => ctx.player;
  const sfx = (name, position, gain = 1) => events.emit('sfx', { name, position, gain }), say = text => events.emit('notice', { text, kind: 'note' });
  const fade = (fn, text) => ctx.ui?.fade ? ctx.ui.fade(fn, text) : Promise.resolve(fn());
  const V = (x, z) => new THREE.Vector3(x, ground.heightAt(x, z), z);
  // ---- people. The village or the npc module may know better than the cast sheet where somebody stands.
  const folk = {}, npcOf = id => { const n = ctx.npcs; return Array.isArray(n) ? n.find(o => o.id === id) : n?.[id] ?? n?.get?.(id); };
  const spotOf = id => { const s = ctx.village?.npcSpots; return Array.isArray(s) ? s.find(o => o.id === id || o.npc === id) : s?.[id]; };
  for (const [id, c] of Object.entries(cast)) {
    const s = spotOf(id), sp = s?.position ?? s, f = folk[id] = { id, position: V(sp?.x ?? c.x, sp?.z ?? c.z), yaw: s?.yaw ?? c.yaw, name: c.name, height: c.build.height };
    if (sp?.y != null) f.position.y = sp.y;
    if (!npcOf(id)) { f.mesh = props.person(c.build); f.mesh.position.copy(f.position); f.mesh.rotation.y = f.yaw; f.mesh.traverse(o => { o.castShadow = true; }); ctx.scene.add(f.mesh); }
  }
  const posOf = id => npcOf(id)?.position ?? folk[id].position;
  // ---- places
  const farBank = (() => { let [x, z] = places.landing; while (x > -200 && !(ground.waterAt(x, z) > 0.5)) x -= 2; while (x > -200 && (ground.waterAt(x, z) > 0.02 || ground.heightAt(x, z) < 0.8)) x -= 2; return x > -200 ? [x - 4, z] : places.farBank; })();
  const tower = !!ctx.village, bellAt = { x: places.bell[0], z: places.bell[1] }, facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const marrow = props.place(props.frame(2.7, 2.75, 0.82), ...(tower ? [-300, 400] : places.bell), 0.5, 0.05); marrow.visible = !tower; if (tower) marrow.position.y = 8;
  const thrush = props.place(props.frame(2.3, 2.3, 0.42), ...places.thrush, 1.2);
  const cart = props.place(props.cart(), ...places.cart, 0.5), farm = props.place(props.doorframe(), ...places.farm, 0.5), lamps = places.lamps.map(([x, z], i) => props.place(props.lamp(), x, z, i * 2.1));
  const posts = waypoints.map(w => props.place(props.waypost(), ...w.at, facing(...w.at, 0, 0))), herbs = props.herbs();
  const lampLight = new THREE.PointLight(0xffa552, 0, 18, 1.7); ctx.scene.add(lampLight);
  // ---- quest state
  const stage = id => S.data.quests[id]?.stage ?? null, spec = id => quests[id].stages[stage(id)], isDone = id => !!S.data.quests[id]?.done;
  const at = a => { // stage target to {x, z}
    if (Array.isArray(a)) return { x: a[0], z: a[1] }; if (cast[a]) return posOf(a);
    if (a === 'nextlamp') { let b = null, bd = 1e9; lamps.forEach((l, i) => { if (S.data.flags['lamp' + i] != null) return; const d = l.position.distanceTo(P().position); if (d < bd) { bd = d; b = l.position; } }); return b ?? posOf('hob'); }
    if (a === 'bell') return bellAt; return { x: places[a][0], z: places[a][1] };
  };
  const g = {
    S, stage, done: isDone, get flags() { return S.data.flags; }, flag(k, v) { S.data.flags[k] = v; },
    start(id) { if (S.data.quests[id]) return; S.data.quests[id] = { stage: quests[id].first }; S.data.tracked = id; events.emit('quest', { id, stage: stage(id), kind: 'new' }); if (id !== 'main') sfx('quest'); },
    to(id, s) { if (!S.data.quests[id]) g.start(id); if (stage(id) === s) return; S.data.quests[id].stage = s; S.data.tracked = id; if (id === 'main') S.xp(25); if (s === 'stag') ctx.time.hour = 19.1; events.emit('quest', { id, stage: s, kind: 'step' }); sfx('quest'); },
    finish(id) { S.data.quests[id].done = true; S.xp(id === 'main' ? 300 : 90); if (S.data.tracked === id) S.data.tracked = 'main'; events.emit('quest', { id, kind: 'done' }); sfx('done'); },
    tone(n) { if (!S.data.tones.includes(n)) { S.data.tones.push(n); events.emit('newtone', n); sfx(n); } },
    ferry(side) { const [x, z] = side === 'west' ? farBank : [places.landing[0] + 3, places.landing[1] + 3]; return fade(() => { S.teleport(x, z, side === 'west' ? -Math.PI / 2 : Math.PI / 2); ctx.time.hour = (ctx.time.hour + 0.2) % 24; }, 'The rope creaks. Nobody talks.'); },
    trade(shop) { events.emit('shop', shop); },
    lamp(on) { const i = lampAt; if (i < 0) return; g.flag('lamp' + i, on); sfx(on ? 'light' : 'snuff', lamps[i].position); if (stage('lamps') === 'see' && !isDone('lamps') && lamps.every((_, k) => S.data.flags['lamp' + k] != null)) g.to('lamps', 'hob'); },
    lampsLit: () => lamps.reduce((n, _, i) => n + (S.data.flags['lamp' + i] ? 1 : 0), 0), end,
  };
  // ---- conversation. ctx.talk is what the interface draws.
  const T = ctx.talk = { open: false, who: '', name: '', text: '', picks: null, id: null, next, choose, begin };
  let talker = null, lampAt = -1, conv = null, node = null, line = 0;
  function begin(id) { conv = talk[id]; if (!conv) return; T.id = id; T.open = true; cine.t = 0; if (tower && (id === 'marrow' || id === 'choice')) P().teleport?.(-290.4, 404.5, Math.atan2(-0.907, -0.421)); S.lock('talk', true); enter(conv.start(g)); }
  function enter(n) { node = { id: n, ...conv.nodes[n] }; node.say = typeof node.say === 'function' ? node.say(g) : node.say; line = 0; show(); }
  function show() {
    const [who, text] = node.say[line]; T.who = who; T.text = text; T.name = who === 'isaura' ? HERO : who ? cast[who].name : ''; T.picks = null;
    if (line === node.say.length - 1 && node.pick) { if (node.do && !node.did) { node.did = true; node.do(g); } T.picks = node.pick.filter(p => !p.if || p.if(g)); }
    events.emit('talk', T);
  }
  function next() { if (!T.open || T.picks) return; if (++line < node.say.length) { show(); return; } const n = node; if (n.to) { n.do?.(g); enter(n.to); } else { close(); n.do?.(g); } }
  function choose(i) { const p = T.picks?.[i]; if (!p) return; sfx('pick'); if (p.to) { p.do?.(g); enter(p.to); } else { close(); p.do?.(g); } }
  function close() { if (talker) { talker.talking = false; talker = null; } T.open = false; T.picks = null; S.lock('talk', false); events.emit('talk', T); }
  // ---- things within reach
  const spots = [], near0 = { d: 0 }; let near = null;
  const spot = (pos, r, label, act, extra) => { const s = { pos: typeof pos === 'function' ? pos : () => pos, r, label, act, ...extra }; spots.push(s); return s; };
  for (const id in cast) spot(() => posOf(id), 2.8, () => `Talk to ${cast[id].name}`, () => { faceTalk(id); begin(id); }, { npc: id });
  spot(V(...places.bell), 4.2, () => S.data.ending ? '' : stage('main') === 'marrow' ? 'Look at the bell' : stage('main') === 'choice' ? 'Hang the clapper' : '', () => begin(stage('main') === 'marrow' ? 'marrow' : 'choice'));
  spot(thrush.position, 3, () => stage('main') === 'thrush' ? 'Strike the bell' : '', () => begin('thrush'));
  spot(cart.position, 3.2, () => stage('salt') === 'look' ? 'Search the cart' : '', () => begin('cart'));
  spot(farm.position, 3, () => stage('tally') === 'farm' ? 'Approach the doorway' : '', () => begin('dannel'));
  lamps.forEach((l, i) => spot(l.position, 2.6, () => stage('lamps') === 'see' && S.data.flags['lamp' + i] == null ? 'See to the lamp' : '', () => { lampAt = i; begin('lamp'); }));
  posts.forEach((p, i) => spot(p.position, 2.6, () => S.data.found.includes(waypoints[i].id) && !ctx.combat?.engaged ? 'Rest at the bell-post' : '', () => fade(() => { ctx.time.hour = ctx.time.hour < 7 || ctx.time.hour >= 19 ? 7 : 19; P().health = S.stats.maxHealth; P().stamina = S.stats.maxStamina; S.save(); }, 'You sleep with your boots on.')));
  spot(V(farBank[0], farBank[1]), 4, () => stage('main') && stage('main') !== 'reeve' ? 'Ring for the ferry' : '', () => g.ferry('east'));
  props.place(props.waypost(), farBank[0] - 1.5, farBank[1] + 1.5, 0);
  { const z = farBank[1]; let e = places.landing[0]; while (e > farBank[0] && ground.heightAt(e, z) > 0.5) e -= 0.5; let w = farBank[0]; while (w < e && ground.heightAt(w, z) > 0.5) w += 0.5; ctx.scene.add(props.ferry(e, w, z)); }
  if (tower && ctx.decks) { // the break in the belfry causeway: boards to cross by, and a way back up for whoever misses them
    const ux = -0.907, uz = -0.421, along = q => [-246.6 + ux * q, 424.8 + uz * q], [x, z] = along(29.6), yaw = Math.atan2(-uz, ux), top = q => { const [a, b] = along(q); let y = -9; for (const d of ctx.decks) if (Math.hypot(d.x - a, d.z - b) < 3.9) y = Math.max(y, (d.y0 + d.y1) / 2); return y > -9 ? y : 1.46; }, y0 = top(25), y1 = top(34);
    const m = props.place(props.planks(5), x, z, yaw); m.position.y = (y0 + y1) / 2 + 0.05; m.rotation.set(0, yaw, Math.atan2(y1 - y0, 7), 'YXZ'); ctx.decks.push({ x, z, hx: 2.5, hz: 0.55, yaw, y0: m.position.y - (y1 - y0) * 0.36 + 0.02, y1: m.position.y + (y1 - y0) * 0.36 + 0.02 });
    const climb = new THREE.Vector3(); spot(() => { const p = P().position, q = Math.min(50, Math.max(3, (p.x + 246.6) * ux + (p.z - 424.8) * uz)), [a, b] = along(q); return climb.set(a, 1.5, b); }, 4, () => P().swimming ? 'Climb onto the stones' : '', () => { S.teleport(climb.x, climb.z, Math.atan2(ux, uz)); sfx('gather', climb); });
  }
  const herbSpot = { r: 1.9, label: () => herbSpot.h ? `Gather ${items[herbSpot.h.kind].name}` : '', pos: () => herbSpot.h, act() { const h = herbSpot.h, n = 1 + (Math.random() < 0.4 ? 1 : 0); S.give(h.kind, n); S.data.taken[h.id] = Math.round(S.data.played); herbs.show(h, false); ctx.fx?.pickup(h); sfx('gather', h); herbSpot.h = null; } };
  const drops = [];
  events.on('kill', ({ kind, position }) => {
    const f = foes[kind] ?? foes.husk, got = f.loot.filter(([, c]) => Math.random() < c).map(([id]) => id), coin = f.coin[1] ? Math.round(f.coin[0] + Math.random() * (f.coin[1] - f.coin[0])) : 0;
    if (got.length || coin) drops.push({ pos: position.clone?.() ?? { ...position }, got, coin, t: 120 });
  });
  const dropSpot = { r: 2.2, label: () => 'Search the remains', pos: () => dropSpot.d?.pos, act() { const d = dropSpot.d; drops.splice(drops.indexOf(d), 1); d.got.forEach(id => S.give(id)); if (d.coin) S.pay(d.coin); ctx.fx?.pickup(d.pos); sfx('loot', d.pos); dropSpot.d = null; } };
  // ---- encounters: quest foes appear as the player comes near; ambient ones return after a while
  const groups = [], live = c => c.health > 0 && c.state !== 'dead';
  function spawnGroup(id, f) {
    const o = at(f.at), list = []; for (let i = 0; i < f.n; i++) { let x = o.x, z = o.z; for (let k = 0; k < 8; k++) { const a = (i / f.n + k * 0.13) * 6.283 + 0.6, r = f.r * (0.55 + 0.45 * ((i * 0.37 + k * 0.21) % 1)); x = o.x + Math.cos(a) * r; z = o.z + Math.sin(a) * r; if (ground.waterAt(x, z) < 0.05 && ground.slopeAt(x, z) < 0.7) break; } const c = ctx.spawnCreature?.(f.kind, x, z); if (c) { c.quest = id; list.push(c); } }
    const q = { id, list, o, n: f.n }; groups.push(q); return q;
  }
  const dismiss = q => { for (const c of q.list) if (live(c)) c.remove?.(); groups.splice(groups.indexOf(q), 1); };
  const ownAmbient = (ctx.creatures?.length ?? 0) > 0;
  function encounters() {
    const p = P().position;
    for (const id in S.data.quests) {
      const s = !isDone(id) && spec(id); if (!s?.foes) continue; const key = `${id}.${stage(id)}`, o = at(s.foes.at), d = Math.hypot(o.x - p.x, o.z - p.z), q = groups.find(k => k.id === key);
      if (!q && d < 80) spawnGroup(key, s.foes); else if (q && q.list.length && q.list.every(c => !live(c))) { groups.splice(groups.indexOf(q), 1); g.to(id, s.clear); } else if (q && d > 190) dismiss(q);
    }
    if (!ownAmbient) AMBIENT.forEach(([kind, n, x, z, r], i) => {
      const key = 'a' + i, d = Math.hypot(x - p.x, z - p.z), q = groups.find(k => k.id === key), last = S.data.taken[key];
      if (q) { if (q.list.every(c => !live(c))) { S.data.taken[key] = Math.round(S.data.played); groups.splice(groups.indexOf(q), 1); } else if (d > 170) dismiss(q); }
      else if (d < 95 && d > 40 && !(S.data.ending && kind === 'husk') && (last == null || S.data.played - last > 600)) spawnGroup(key, { kind, n, at: [x, z], r });
    });
  }
  const clearFoes = () => { while (groups.length) dismiss(groups[0]); drops.length = 0; };
  // ---- camera for talk, title and ending. Runs after the player's own camera.
  const cine = { on: null, t: 0, from: new THREE.Vector3(), look: new THREE.Vector3() }, a = new THREE.Vector3(), b = new THREE.Vector3(), side = new THREE.Vector3();
  function faceTalk(id) { const n = posOf(id), p = P().position, y = facing(p.x, p.z, n.x, n.z); P().yaw = y; P().faceYaw = y; const f = folk[id]; if (f.mesh) f.mesh.rotation.y = y + Math.PI; const o = npcOf(id); if (o) { o.talking = true; o.lookAt?.(P().position); talker = o; } }
  function camera(dt) {
    const cam = ctx.camera, p = P().position; cine.t += dt;
    if (cine.on === 'title') { // the drowned tower at dusk from the reeds, drifting a hand's breadth at a time
      if (tower) { const u = Math.sin(cine.t * 0.045) * 3.2; a.set(-246 + u * 0.4, 0, 436 - u); a.y = Math.max(ground.heightAt(a.x, a.z), 0.6) + 1.75; cam.position.copy(a); cam.lookAt(-291 + u * 0.2, 8.2, 412.5); return; }
      const u = cine.t * 0.012, r = 26; a.set(152 + Math.sin(u + 0.6) * r, 0, 232 + Math.cos(u + 0.6) * r); a.y = Math.max(ground.heightAt(a.x, a.z), 1) + 3.4; cam.position.copy(a); cam.lookAt(126, ground.heightAt(130, 170) + 6.5, 160); return;
    }
    if (cine.on === 'end') { const u = cine.t * 0.035, r = (tower ? 34 : 15) + cine.t * 0.25; a.set(marrow.position.x + Math.sin(u + 1) * r, 0, marrow.position.z + Math.cos(u + 1) * r); a.y = Math.max(ground.heightAt(a.x, a.z), 0.5) + 3 + cine.t * 0.12; cam.position.copy(a); cam.lookAt(marrow.position.x, marrow.position.y + 3.4, marrow.position.z); return; }
    if (!T.open) return;
    if (tower && (T.id === 'marrow' || T.id === 'choice')) { // from the broken causeway, looking past her to the bell
      const u = Math.min(1, cine.t / 30); a.set(-281.6 - u * 1.2, 2.5, 412.4); b.set(-296.5, 6.6 + u * 1.4, 402.6); cam.position.copy(a); cam.lookAt(b); return;
    }
    const n = cast[T.id] ? posOf(T.id) : near0.pos ?? p, hN = cast[T.id] ? folk[T.id].height * 0.92 : 1.3; side.set(n.z - p.z, 0, p.x - n.x).normalize();
    if (cast[T.id]) { // a clean single of whoever has the line, from just past the other's shoulder
      const me = T.who === 'isaura', f = me ? p : n, o = me ? n : p, h = me ? 1.5 : hN - 0.04, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, far = Math.max(1.45, Math.min(1.95, d)), s = me ? 0.5 : -0.5;
      a.set(f.x + dx / d * far, f.y + h + 0.05, f.z + dz / d * far).addScaledVector(side, s * 1.5); b.set(f.x, f.y + h - 0.1, f.z).addScaledVector(side, s * -0.55);
    }
    else { a.copy(p).addScaledVector(side, -0.62); a.x -= (n.x - p.x) * 0.3; a.z -= (n.z - p.z) * 0.3; a.y = p.y + (cast[T.id] ? 1.62 : 2); b.set(n.x, n.y + hN - 0.06, n.z); 
      if (!cast[T.id]) { const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz) || 1; a.set(p.x - dx / d * 1.9, p.y + 1.85, p.z - dz / d * 1.9).addScaledVector(side, -1.75); b.set(p.x + dx * 0.75, p.y + 1.15, p.z + dz * 0.75).addScaledVector(side, -0.35); } }
    a.y = Math.max(a.y, ground.heightAt(a.x, a.z) + 0.5); cam.position.copy(a); cam.lookAt(b);
  }
  // ---- endings
  function end(kind) {
    S.data.ending = kind; g.to('main', 'after'); clearFoes(); S.lock('cine', true); cine.on = 'end'; cine.t = 0; drawEnding();
    const tolls = kind === 'ring' ? 4 : 2; for (let i = 0; i < tolls; i++) beats.push({ t: 0.4 + i * 1.5, f() { if (kind === 'ring') { ctx.fx?.toll(b.set(marrow.position.x, 0.4, marrow.position.z), 30); sfx('marrow', null, 1); } else { ctx.fx?.sparks(b.copy(marrow.position).setY(marrow.position.y + 1.8), 60); sfx('crack', null, 1); } ctx.combat?.shake(0.4); } });
    beats.push({ t: tolls * 1.5 + 1.4, f() { const e = epilogue[kind], pages = e.pages(g); const done = () => fade(() => { cine.on = null; S.lock('cine', false); S.teleport(...waypoints[0].at, Math.PI); ctx.time.hour = 7.2; g.finish('main'); keepSafe(true); S.write(AUTO_KEY, safe); }); ctx.ui?.epilogue ? ctx.ui.epilogue({ kind, title: e.title, pages }, done) : done(); } });
  }
  const beats = [];
  function drawEnding() { const broken = S.data.ending === 'break', pv = marrow.userData.pivot; pv.position.set(broken ? 0.5 : 0, broken ? 1.05 : 2.67, broken ? 0.5 : 0); pv.rotation.set(broken ? 1.9 : 0, 0, broken ? 0.5 : 0); }
  // ---- autosave: a recent safe moment is always ready, so a hidden tab can be written at once
  let safe = null, safeT = 0, playing = still;
  const isSafe = () => playing && !P().dead && !T.open && !cine.on && P().health > 0;
  const keepSafe = force => { if (force || isSafe()) safe = S.snapshot(); };
  events.on('autosave', ({ reason } = {}) => { if (!playing) return; if (isSafe()) keepSafe(); else if (reason !== 'hidden') return; if (safe) events.emit('autosaved', S.write(AUTO_KEY, safe)); });
  events.on('loaded', () => { clearFoes(); for (const h of herbs.list) herbs.show(h, !(h.id in S.data.taken)); drawEnding(); near = null; if (!S.data.quests.main) g.start('main'); if (T.open) close(); });
  const Q = ctx.quest = {
    g, where: posOf, posts: waypoints, title(on) { cine.on = on ? 'title' : null; cine.t = 0; S.lock('title', on); if (on) { playing = false; safe = null; if (tower) ctx.time.hour = 18.35; } },
    get prompt() { return near && !ctx.inputLocked ? near.text : ''; }, get playing() { return playing; },
    begin() { S.reset(); start(); ctx.time.hour = 7.6; }, resume(key) { if (!S.load(key)) return false; start(); return true; },
    tracked() { const id = S.data.tracked in quests && S.data.quests[S.data.tracked] && !isDone(S.data.tracked) ? S.data.tracked : 'main', s = S.data.quests[id] && spec(id); return s?.line ? { id, title: quests[id].title, line: s.line, target: at(s.at) } : null; },
    track(id) { if (S.data.quests[id] && !isDone(id)) { S.data.tracked = id; events.emit('quest', { id, stage: stage(id), kind: 'track' }); } },
    list: () => Object.keys(S.data.quests).map(id => ({ id, title: quests[id].title, kind: quests[id].kind, done: isDone(id), line: spec(id)?.line, log: spec(id)?.log, history: Object.keys(quests[id].stages).slice(0, Object.keys(quests[id].stages).indexOf(stage(id)) + 1).map(k => quests[id].stages[k].log), tracked: Q.tracked()?.id === id })),
    travel(id) { const w = waypoints.find(k => k.id === id); if (!w || !S.data.found.includes(id) || ctx.combat?.engaged || P().dead) return false; fade(() => { clearFoes(); S.teleport(w.at[0] + 1.6, w.at[1] + 1.6, facing(...w.at, ...places.belfry)); ctx.time.hour = (ctx.time.hour + 0.6) % 24; }, w.name); return true; },
    respawn() { let best = waypoints[0], bd = 1e9; for (const w of waypoints) if (S.data.found.includes(w.id)) { const d = Math.hypot(w.at[0] - P().position.x, w.at[1] - P().position.z); if (d < bd) { bd = d; best = w; } } clearFoes(); ctx.combat?.reset(); P().health = S.stats.maxHealth; P().stamina = S.stats.maxStamina; S.teleport(best.at[0] + 1.6, best.at[1] + 1.6, 0); P().play?.('revive', { duration: 1 }); S.lock('dead', false); },
  };
  function start() { playing = true; cine.on = null; S.lock('title', false); ctx.combat?.reset(); keepSafe(true); }
  let tick = 0, hum = 3, regrow = 0;
  return {
    update(dt, t) {
      const p = P(), sdt = ctx.paused ? 0 : dt; if (!marrow.userData.stopped && S.data.ending !== 'break') marrow.userData.pivot.rotation.x = Math.sin(t * 1.1) * 0.05;
      for (let i = beats.length - 1; i >= 0; i--) if ((beats[i].t -= dt) <= 0) beats.splice(i, 1)[0].f();
      const night = ctx.time.hour > 18.2 || ctx.time.hour < 6.5; let bl = null, bd = 90;
      lamps.forEach((l, i) => { const on = S.data.flags['lamp' + i] !== false; l.userData.glass.emissiveIntensity = on ? (night ? 7 : 2) * (0.92 + Math.sin(t * 9 + i) * 0.04 + Math.sin(t * 23) * 0.03) : 0; const d = l.position.distanceTo(ctx.camera.position); if (on && d < bd) { bd = d; bl = l; } });
      if (bl) { lampLight.position.copy(bl.userData.light).applyAxisAngle(THREE.Object3D.DEFAULT_UP, bl.rotation.y).add(bl.position); lampLight.intensity = (night ? 26 : 5) * (0.94 + Math.sin(t * 9) * 0.05); } else lampLight.intensity = 0;
      if (still) return;
      if (playing && !ctx.inputLocked) {
        if ((tick -= dt) <= 0) {
          tick = 0.2; encounters(); if ((safeT -= 0.2) <= 0) { safeT = 4; if (!ctx.combat?.engaged) keepSafe(); }
          for (const w of waypoints) if (!S.data.found.includes(w.id) && Math.hypot(w.at[0] - p.position.x, w.at[1] - p.position.z) < 26) { S.data.found.push(w.id); S.xp(20); events.emit('discover', w); sfx('discover'); }
          let hb = 1.9; herbSpot.h = null; for (const h of herbs.list) if (!h.gone) { const dx = h.x - p.position.x, dz = h.z - p.position.z; if (Math.abs(dx) < hb && Math.abs(dz) < hb) { const d = Math.hypot(dx, dz); if (d < hb) { hb = d; herbSpot.h = h; } } }
          if ((regrow += 0.2) > 20) { regrow = 0; for (const h of herbs.list) if (h.gone && S.data.played - (S.data.taken[h.id] ?? 0) > 900 && Math.hypot(h.x - p.position.x, h.z - p.position.z) > 60) { delete S.data.taken[h.id]; herbs.show(h, true); } }
          let db = 2.2; dropSpot.d = null; for (const d of drops) { const k = Math.hypot(d.pos.x - p.position.x, d.pos.z - p.position.z); if (k < db) { db = k; dropSpot.d = d; } }
          for (let i = drops.length - 1; i >= 0; i--) if ((drops[i].t -= 0.2) <= 0) drops.splice(i, 1);
          near = null; let nd = 1e9; if (!p.dead) for (const s of spots) { const q = s.pos(), d = Math.hypot(q.x - p.position.x, q.z - p.position.z); if (d < s.r && d < nd) { const text = s.label(); if (text) { near = s; near.text = text; nd = d; near0.pos = q; } } }
          if (!near && !p.dead) near = dropSpot.d ? dropSpot : herbSpot.h ? herbSpot : null; if (near) near.text = near.label();
          if (near && ctx.combat?.engaged && near.npc && stage('main') !== 'landing') near = null;
        }
        if (near && ctx.input?.pressed('interact')) { const s = near; near = null; tick = 0.3; s.act(); }
        if (!S.data.ending && (hum -= sdt) <= 0) { hum = night ? 11 : 19; const d = Math.hypot(bellAt.x - p.position.x, bellAt.z - p.position.z); if (d < 420) sfx('marrow', marrow.position, 0.55); }
      }
      camera(dt);
    },
  };
}
