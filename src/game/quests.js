// Puts the story into the world: people, encounters, things to touch, conversation camera, loot, travel, autosave and the endings.
// What happens next is decided by engine.js and the files in quests/; nothing here knows a quest by name except the staging of act one.
import { places, waypoints } from './story.js';
import { cast } from './cast.js';
import { people } from './people.js';
import { siteIds, site } from './sites.js';
import { foes, items } from './data.js';
import { AUTO_KEY } from './state.js';
import { makeProps } from './props.js';
import { makeEngine, isPerson, storyFirst } from './engine.js';
import { makeLiving } from './living.js';
import { tideAt, HIGH, LOW } from './tinctures.js';
import { createHold } from './hold.js';
import { createDelve } from './delve.js';
const AMBIENT = [['husk', 2, -60, 300, 9], ['husk', 3, -420, 300, 12], ['husk', 2, 40, 620, 10], ['hound', 2, 212, -150, 12], ['hound', 3, 372, -400, 12], ['hound', 2, 470, 120, 12], ['husk', 2, 170, 560, 10], ['husk', 2, 60, 850, 10], ['hound', 2, -190, -330, 14], ['husk', 2, -180, 560, 10], ['hound', 2, 640, 130, 12],
  ['husk', 3, -500, 480, 14], ['husk', 3, -380, 600, 14], ['hound', 3, -560, -150, 14], ['hound', 3, -640, -230, 14], ['hound', 3, 560, -170, 14], ['hound', 2, 380, -120, 12], ['husk', 3, 330, 660, 14], ['hound', 3, 210, -640, 14], ['husk', 3, -690, 420, 14], ['hound', 2, -300, -200, 14], ['husk', 2, 420, 480, 12], ['hound', 3, 820, -40, 14]];
export async function createQuests(ctx) {
  const { THREE, events, ground } = ctx, S = ctx.game, props = makeProps(ctx), still = !!ctx.view, P = () => ctx.player;
  const sfx = (name, position, gain = 1) => events.emit('sfx', { name, position, gain }), say = text => events.emit('notice', { text, kind: 'note' });
  const fade = (fn, text) => ctx.ui?.fade ? ctx.ui.fade(fn, text) : Promise.resolve(fn());
  const V = (x, z) => new THREE.Vector3(x, ground.heightAt(x, z), z);
  // Dry, level, open ground at or nearest to a point: sites are still being built, and nobody should stand in a wall or a river.
  const solid = (c, x, z, r) => { if (c.kind === 'person') return false; const dx = x - c.x, dz = z - c.z; if (c.r) return dx * dx + dz * dz < (c.r + r) ** 2; if (!c.hx) return false; const k = Math.cos(c.yaw ?? 0), q = Math.sin(c.yaw ?? 0); return Math.abs(dx * k - dz * q) < c.hx + r && Math.abs(dx * q + dz * k) < c.hz + r; };
  const clear = (x, z, r = 0.5) => ground.heightAt(x, z) > 0.55 && ground.waterAt(x, z) < 0.3 && ground.slopeAt(x, z) < 0.75 && !(ctx.colliders ?? []).some(c => solid(c, x, z, r));
  function stand(x, z, r) { if (clear(x, z, r)) return [x, z]; for (let d = 1.5; d < 60; d += 1.5) for (let i = 0, n = Math.ceil(d * 3); i < n; i++) { const a = i / n * 6.2832, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (clear(u, v, r)) return [u, v]; } return [x, z]; }
  // ---- people. The village or the npc module may know better than the cast sheet where somebody stands.
  const folk = {}, npcOf = id => { const n = ctx.npcs; return Array.isArray(n) ? n.find(o => o.id === id) : n?.[id] ?? n?.get?.(id); };
  const spotOf = id => { const s = ctx.village?.npcSpots; return Array.isArray(s) ? s.find(o => o.id === id || o.npc === id) : s?.[id]; };
  // Each of the later cast takes the best spot their town offers: near where the story wants them, and doing their own work if it can be had.
  const taken = new Set(), offered = Object.values(ctx.village?.places ?? {}).filter(p => p.id !== 'harrowmere').flatMap(p => p.spots ?? []);
  const berth = c => { let best = null, bs = 26; for (const s of offered) { if (taken.has(s)) continue; const v = Math.hypot(s.x - c.x, s.z - c.z) - (s.activity === c.job ? 9 : 0); if (v < bs) { bs = v; best = s; } } if (best) taken.add(best); return best; };
  for (const [id, c] of Object.entries({ ...cast, ...people })) {
    const s = spotOf(id) ?? (id in people && !c.own ? berth(c) : null), at0 = id in people && !s ? stand(c.x, c.z) : null, sp = s?.position ?? s ?? (at0 && { x: at0[0], z: at0[1] }), f = folk[id] = { id, position: V(sp?.x ?? c.x, sp?.z ?? c.z), yaw: s?.yaw ?? c.yaw, name: c.name, height: c.build.height };
    if (sp?.y != null) f.position.y = sp.y;
    if (id in people && ctx.addNpc) f.due = c; else if (!npcOf(id)) { f.mesh = props.person(c.build); f.mesh.position.copy(f.position); f.mesh.rotation.y = f.yaw; f.mesh.traverse(o => { o.castShadow = true; }); ctx.scene.add(f.mesh); }
  }
  // The later cast is brought in as the player comes near, so that a phone never holds more figures than it needs.
  // The towns fill their own spots with villagers: whoever turns up where one of the cast stands gives way.
  let crowd = 0, latest = null; function yieldSpot() { const n = ctx.npcs; if (!Array.isArray(n) || (n.length === crowd && n.at(-1) === latest)) return; for (let i = n.length - 1; i >= 0; i--) { const v = n[i]; if (v.id || v.place === 'harrowmere' || !v.remove) continue; for (const id in people) { const o = folk[id].position; if (Math.abs(o.x - v.position.x) < 0.9 && Math.abs(o.z - v.position.z) < 0.9) { v.remove(); break; } } } crowd = n.length; latest = n.at(-1); }
  function arrive(p) { yieldSpot(); for (const id in folk) { const f = folk[id], c = f.due; if (!c || Math.hypot(f.position.x - p.x, f.position.z - p.z) > 150) continue; f.due = null; Promise.resolve(ctx.addNpc({ id, name: c.name, x: f.position.x, z: f.position.z, yaw: f.yaw, model: c.model, tint: c.tint, job: c.job })).catch(e => { console.error('[people]', e); f.due = c; }); break; } }
  const posOf = id => npcOf(id)?.position ?? folk[id].position;
  // ---- places
  const farBank = (() => { let [x, z] = places.landing; while (x > -200 && !(ground.waterAt(x, z) > 0.5)) x -= 2; while (x > -200 && (ground.waterAt(x, z) > 0.02 || ground.heightAt(x, z) < 0.8)) x -= 2; return x > -200 ? [x - 4, z] : places.farBank; })();
  const tower = !!ctx.village, bellAt = { x: places.bell[0], z: places.bell[1] }, facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const marrow = props.place(props.frame(2.7, 2.75, 0.82), ...(tower ? [-300, 400] : places.bell), 0.5, 0.05); marrow.visible = !tower; if (tower) marrow.position.y = 8;
  const thrush = props.place(props.frame(2.3, 2.3, 0.42), ...places.thrush, 1.2);
  const cart = props.place(props.cart(), ...places.cart, 0.5), farm = props.place(props.doorframe(), ...places.farm, 0.5), lamps = places.lamps.map(([x, z], i) => props.place(props.lamp(), x, z, i * 2.1));
  const posts = waypoints.map(w => props.place(props.waypost(), ...w.at, facing(...w.at, 0, 0))), herbs = props.herbs();
  const lampLight = ctx.lite ? null : new THREE.PointLight(0xffa552, 0, 18, 1.7); if (lampLight) ctx.scene.add(lampLight); // phones pay for every light, lit or not
  const lamps2 = [];
  // ---- quest state and conversation
  const E = await makeEngine(ctx, {
    ferry(side) { const [x, z] = side === 'west' ? farBank : [places.landing[0] + 3, places.landing[1] + 3]; return fade(() => { S.teleport(x, z, side === 'west' ? -Math.PI / 2 : Math.PI / 2); ctx.time.hour = (ctx.time.hour + 0.2) % 24; }, 'The rope creaks. Nobody talks.'); },
    end, finale, raise: r => hold.raise(r), delve: id => delve.enter(id), ambush: (...a) => L.ambush(...a), after: p => L.after(p),
    opened(id) { cine.t = 0; if (isPerson(id)) partner = id; if (partner) faceTalk(partner); if (tower && (id === 'marrow' || id === 'choice')) P().teleport?.(-290.4, 404.5, Math.atan2(-0.907, -0.421)); S.lock('talk', true); },
    closed() { focus = null; partner = null; if (talker) { talker.talking = false; talker = null; } S.lock('talk', false); },
  }), { g, T } = E; ctx.talk = T; let talker = null, partner = null; // whoever stands opposite, also when a quest has its own name for the conversation
  const settled = new Map(), settle = ([x, z]) => { const k = `${x},${z}`; let v = settled.get(k); if (!v) { const [a, b] = stand(x, z, 0.9); settled.set(k, v = { x: a, z: b }); } return v; };
  /** A stage target as { x, z }: coordinates, a person, a named place, a site, or the nearest thing still to be touched. */
  const at = (a, quest) => {
    if (ctx.under && Array.isArray(a)) return ctx.under.place(a);
    if (Array.isArray(a)) return settle(a); if (typeof a === 'function') return at(a(g), quest); if (isPerson(a)) return posOf(a);
    if (a === 'next') { let b = null, bd = 1e9; for (const w of E.wants()) if (w.quest === quest && w.id != null && w.under === !!ctx.under) { const o = at(w.at, quest), d = Math.hypot(o.x - P().position.x, o.z - P().position.z); if (d < bd) { bd = d; b = o; } } return b ?? P().position; }
    if (a === 'bell') return bellAt; if (places[a]) return { x: places[a][0], z: places[a][1] }; if (siteIds.includes(a)) { const o = site(a); return settle([o.x, o.z]); } throw new Error(`no place ${a}`);
  };
  // ---- things within reach
  const spots = [], near0 = { d: 0 }; let near = null;
  const spot = (pos, r, label, act, extra) => { const s = { pos: typeof pos === 'function' ? pos : () => pos, r, label, act, ...extra }; spots.push(s); return s; };
  for (const id in folk) spot(() => posOf(id), 2.8, () => folk[id].away ? '' : `Talk to ${folk[id].name}`, () => E.begin(id), { npc: id });
  // Whatever the current stages want touched. Rebuilt five times a second from the engine.
  let asks = []; const askPos = new THREE.Vector3();
  function lookFor(p) {
    let best = null, bd = 1e9; asks = E.wants();
    for (const w of asks) { if (!E.open(w.hours) || w.under !== !!ctx.under) continue; const o = at(w.at, w.quest), d = Math.hypot(o.x - p.x, o.z - p.z); if (d < w.r && d < bd) { bd = d; best = w; askPos.set(o.x, o.y ?? ground.heightAt(o.x, o.z), o.z); } }
    return best && { d: bd, w: best };
  }
  const ask = { r: 0, label: () => ask.w.label, pos: () => askPos, act() { near0.pos = askPos; partner = isPerson(ask.w.at) ? ask.w.at : null; E.begin(ask.w.talk, { owner: ask.w.quest, touch: ask.w.id }); } };
  posts.forEach((p, i) => spot(p.position, 2.6, () => S.data.found.includes(waypoints[i].id) && !ctx.combat?.engaged ? 'Rest at the bell-post' : '', () => fade(() => { ctx.time.hour = ctx.time.hour < 7 || ctx.time.hour >= 19 ? 7 : 19; P().health = S.stats.maxHealth; P().stamina = S.stats.maxStamina; S.save(); }, 'You sleep with your boots on.')));
  spot(V(farBank[0], farBank[1]), 4, () => g.stage('main') && g.stage('main') !== 'reeve' ? 'Ring for the ferry' : '', () => g.ferry('east'));
  const hold = createHold(ctx, { E, S, spot, fade, sfx, settle, forget: () => settled.clear(), npc: npcOf });
  props.place(props.waypost(), farBank[0] - 1.5, farBank[1] + 1.5, 0);
  { const z = farBank[1]; let e = places.landing[0]; while (e > farBank[0] && ground.heightAt(e, z) > 0.5) e -= 0.5; let w = farBank[0]; while (w < e && ground.heightAt(w, z) > 0.5) w += 0.5; ctx.scene.add(props.ferry(e, w, z)); }
  if (tower && ctx.decks) { // the break in the belfry causeway: boards to cross by, and a way back up for whoever misses them
    const ux = -0.907, uz = -0.421, along = q => [-246.6 + ux * q, 424.8 + uz * q], [x, z] = along(29.6), yaw = Math.atan2(-uz, ux), top = q => { const [a, b] = along(q); let y = -9; for (const d of ctx.decks) if (Math.hypot(d.x - a, d.z - b) < 3.9) y = Math.max(y, (d.y0 + d.y1) / 2); return y > -9 ? y : 1.46; }, y0 = top(25), y1 = top(34);
    const m = props.place(props.planks(5), x, z, yaw); m.position.y = (y0 + y1) / 2 + 0.05; m.rotation.set(0, yaw, Math.atan2(y1 - y0, 7), 'YXZ'); ctx.decks.push({ x, z, hx: 2.5, hz: 0.55, yaw, y0: m.position.y - (y1 - y0) * 0.36 + 0.02, y1: m.position.y + (y1 - y0) * 0.36 + 0.02 });
    const climb = new THREE.Vector3(); spot(() => { const p = P().position, q = Math.min(50, Math.max(3, (p.x + 246.6) * ux + (p.z - 424.8) * uz)), [a, b] = along(q); return climb.set(a, 1.5, b); }, 4, () => P().swimming ? 'Climb onto the stones' : '', () => { S.teleport(climb.x, climb.z, Math.atan2(ux, uz)); sfx('gather', climb); }, { climb: true });
  }
  const herbSpot = { r: 1.9, label: () => herbSpot.h ? `Gather ${items[herbSpot.h.kind].name}` : '', pos: () => herbSpot.h, act() { const h = herbSpot.h, n = 1 + (Math.random() < 0.4 ? 1 : 0); S.give(h.kind, n); S.data.taken[h.id] = Math.round(S.data.played); herbs.show(h, false); ctx.fx?.pickup(h); sfx('gather', h); herbSpot.h = null; } };
  const drops = [];
  events.on('kill', ({ kind, position }) => {
    const f = foes[kind] ?? foes.husk, got = f.loot.filter(([, c]) => Math.random() < c).map(([id]) => id), coin = f.coin[1] ? Math.round(f.coin[0] + Math.random() * (f.coin[1] - f.coin[0])) : 0;
    if (got.length || coin) drops.push({ pos: position.clone?.() ?? { ...position }, got, coin, t: 120 });
  });
  const dropSpot = { r: 2.2, label: () => 'Search the remains', pos: () => dropSpot.d?.pos, act() { const d = dropSpot.d; drops.splice(drops.indexOf(d), 1); d.got.forEach(id => S.give(id)); if (d.coin) S.pay(d.coin); ctx.fx?.pickup(d.pos); sfx('loot', d.pos); dropSpot.d = null; } };
  let sung = { key: '', i: 0 };
  events.on('tone', ({ name }) => { // a stage that wants a phrase sounded where it stands
    for (const id in S.data.quests) { const s = !g.done(id) && g.spec(id); if (!s?.tones || !s.then || s.under || ctx.under || !E.open(s.hours)) continue; const o = at(s.at, id); if (Math.hypot(o.x - P().position.x, o.z - P().position.z) > 24) continue;
      const key = `${id}.${g.stage(id)}`; if (sung.key !== key) sung = { key, i: 0 }; if (s.tones[sung.i] === name) { if (++sung.i >= s.tones.length) { sung.key = ''; beats.push({ t: 1.4, f() { if (g.stage(id) === key.split('.')[1]) g.to(id, s.then); } }); } } else { sung.i = s.tones[0] === name ? 1 : 0; events.emit('notice', { text: 'It breaks off. From the beginning.' }); } beats.push({ t: 0.6, f: () => events.emit('tones:reset') }); return; }
  });
  // ---- encounters: quest foes appear as the player comes near; ambient ones return after a while
  const groups = [], live = c => c.health > 0 && c.state !== 'dead';
  function spawnGroup(id, f, quest) {
    if (f.stand && !(ctx.creatureKinds ?? []).includes(f.kind)) { const share = f.n === f.stand[1] ? 1 : Math.sqrt(f.n / f.stand[1]) * 0.7; f = { ...f, kind: f.stand[0], n: f.stand[1], hp: (f.hp ?? 1) * share, extra: f.n }; }
    const o = at(f.at, quest), list = []; for (let i = 0; i < f.n; i++) { let x = o.x, z = o.z; for (let k = 0; k < 8; k++) { const a = (i / f.n + k * 0.13) * 6.283 + 0.6, r = f.r * (0.55 + 0.45 * ((i * 0.37 + k * 0.21) % 1)); x = o.x + Math.cos(a) * r; z = o.z + Math.sin(a) * r; if (ground.waterAt(x, z) < 0.05 && ground.slopeAt(x, z) < 0.7) break; } const c = ctx.spawnCreature?.(f.kind, x, z); if (c) { c.quest = id; list.push(c); } }
    if (f.hp || f.name || f.traits) list.forEach((c, i) => S.foes.arm(c, { hp: f.hp && (f.extra ? (i < f.extra ? f.hp * 1.6 : Math.max(0.8, f.hp * 0.5)) : f.hp), name: i < (f.extra ?? f.n) ? f.name : null, traits: f.traits, scale: f.scale ?? (f.extra && f.name && i < f.extra ? 1.25 : undefined) }));
    const q = { id, list, o, n: f.n }; groups.push(q); return q;
  }
  let calm = null; // the last quiet ground she stood on: where she gets up after a death
  const dismiss = q => { if (!groups.includes(q)) return; for (const c of q.list) if (live(c)) c.remove?.(); groups.splice(groups.indexOf(q), 1); };
  const ownAmbient = (ctx.creatures?.length ?? 0) > 0;
  function encounters() {
    const p = P().position;
    for (const id in S.data.quests) {
      const s = !g.done(id) && g.spec(id); if (!s || s.under) continue; const key = `${id}.${g.stage(id)}`;
      if (s.reach) { const o = at(s.at, id); if (E.open(s.hours) && Math.hypot(o.x - p.x, o.z - p.z) < s.reach) { g.to(id, s.then); continue; } }
      if (!s.foes || !E.open(s.hours)) continue; const o = at(s.foes.at, id), d = Math.hypot(o.x - p.x, o.z - p.z), q = groups.find(k => k.id === key);
      if (!q && d < 80) spawnGroup(key, s.foes, id); else if (q && q.list.length && q.list.every(c => !live(c))) { groups.splice(groups.indexOf(q), 1); g.to(id, s.clear); } else if (q && d > 190) dismiss(q);
    }
    if (!ownAmbient) AMBIENT.forEach(([kind, n, x, z, r], i) => {
      const key = 'a' + i, d = Math.hypot(x - p.x, z - p.z), q = groups.find(k => k.id === key), last = S.data.taken[key];
      if (q) { if (q.list.every(c => !live(c))) { S.data.taken[key] = Math.round(S.data.played); groups.splice(groups.indexOf(q), 1); } else if (d > 170) dismiss(q); }
      else if (d < 95 && d > 40 && !L.quiet(x, z) && !(S.data.ending && kind === 'husk') && (last == null || S.data.played - last > 600)) spawnGroup(key, { kind, n, at: [x, z], r });
    });
  }
  const delve = createDelve(ctx, { E, S, fade, sfx, spot, clear: () => clearFoes(), beats: f => beats.push(f) });
  let focus = null; const L = makeLiving(ctx, { E, props, stand, spawnGroup, dismiss, live, sfx, lights: lamps2, get beats() { return beats; }, focus(p, height) { focus = { position: p, height: height ?? 0 }; near0.pos = p; } });
  events.on('called', c => { const q = groups.find(k => k.list.includes(c.caller)); if (q) q.list.push(c); else groups.push({ id: 'called', list: [c], o: c.position, n: 1 }); });
  const clearFoes = () => { while (groups.length) dismiss(groups[0]); drops.length = 0; };
  // ---- camera for talk, title and ending. Runs after the player's own camera.
  const cine = { on: null, t: 0, from: new THREE.Vector3(), look: new THREE.Vector3() }, a = new THREE.Vector3(), b = new THREE.Vector3(), side = new THREE.Vector3(), head = new THREE.Vector3();
  function faceTalk(id) { const n = posOf(id), p = P().position, y = facing(p.x, p.z, n.x, n.z); P().yaw = y; P().faceYaw = y; const f = folk[id]; if (f?.mesh) f.mesh.rotation.y = y + Math.PI; const o = npcOf(id); if (o) { o.talking = true; o.lookAt?.(P().position); talker = o; } }
  function camera(dt) {
    const cam = ctx.camera, p = P().position; cine.t += dt;
    if (cine.on === 'title') { // the drowned tower at dusk from the reeds, drifting a hand's breadth at a time
      if (tower) { const u = Math.sin(cine.t * 0.045) * 3.2; a.set(-246 + u * 0.4, 0, 436 - u); a.y = Math.max(ground.heightAt(a.x, a.z), 0.6) + 1.75; cam.position.copy(a); cam.lookAt(-291 + u * 0.2, 8.2, 412.5); return; }
      const u = cine.t * 0.012, r = 26; a.set(152 + Math.sin(u + 0.6) * r, 0, 232 + Math.cos(u + 0.6) * r); a.y = Math.max(ground.heightAt(a.x, a.z), 1) + 3.4; cam.position.copy(a); cam.lookAt(126, ground.heightAt(130, 170) + 6.5, 160); return;
    }
    if (cine.on === 'end') { const u = cine.t * 0.035, r = (tower ? 34 : 15) + cine.t * 0.25; a.set(marrow.position.x + Math.sin(u + 1) * r, 0, marrow.position.z + Math.cos(u + 1) * r); a.y = Math.max(ground.heightAt(a.x, a.z), 0.5) + 3 + cine.t * 0.12; cam.position.copy(a); cam.lookAt(marrow.position.x, marrow.position.y + 3.4, marrow.position.z); return; }
    if (cine.on === 'finale') { const u = 0.6 + cine.t * 0.05, r = 6 + cine.t * 0.7; a.set(cine.from.x + Math.sin(u) * r, 0, cine.from.z + Math.cos(u) * r); a.y = Math.max(ground.heightAt(a.x, a.z), cine.from.y - 0.5) + 1.6 + cine.t * 0.35; cam.position.copy(a); cam.lookAt(cine.from.x, cine.from.y + 1.3 + cine.t * 0.1, cine.from.z); return; }
    if (!T.open) return;
    if (tower && (T.id === 'marrow' || T.id === 'choice')) { // from the broken causeway, looking past her to the bell
      const u = Math.min(1, cine.t / 30); a.set(-281.6 - u * 1.2, 2.5, 412.4); b.set(-296.5, 6.6 + u * 1.4, 402.6); cam.position.copy(a); cam.lookAt(b); return;
    }
    const man = folk[partner] ?? (focus?.height ? focus : null), n = partner ? posOf(partner) : near0.pos ?? p, bone = man && npcOf(partner)?.rig?.bones?.head, hN = bone ? Math.max(0.75, bone.getWorldPosition(head).y - n.y + 0.1) : man ? man.height * 0.92 : 1.3; side.set(n.z - p.z, 0, p.x - n.x).normalize();
    if (man) { // a clean single of whoever has the line, from just past the other's shoulder
      const me = T.who === 'isaura', f = me ? p : n, o = me ? n : p, h = me ? 1.5 : hN - 0.04, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, far = Math.max(1.45, Math.min(1.95, d)), s0 = me ? 0.5 : -0.5, k = T.who + T.id;
      if (cine.key !== k) { cine.key = k; const free = q => { for (const u of [0.3, 0.55, 0.8, 1]) { const x = f.x + dx / d * far * u + side.x * q * 1.5 * u, z = f.z + dz / d * far * u + side.z * q * 1.5 * u; if ((ctx.colliders ?? []).some(c => solid(c, x, z, 0.12))) return false; } return true; }; cine.flip = !free(s0) && free(-s0); cine.close = !free(s0) && !cine.flip; } const s = cine.flip ? -s0 : s0; // the other shoulder, if a post is in the way
      a.set(f.x + dx / d * (cine.close ? 0.95 : far), f.y + h + 0.05, f.z + dz / d * (cine.close ? 0.95 : far)).addScaledVector(side, s * 1.5); b.set(f.x, f.y + h - 0.1, f.z).addScaledVector(side, s * -0.55);
    }
    else { a.copy(p).addScaledVector(side, -0.62); a.x -= (n.x - p.x) * 0.3; a.z -= (n.z - p.z) * 0.3; a.y = p.y + (man ? 1.62 : 2); b.set(n.x, n.y + hN - 0.06, n.z); 
      if (!man) { const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz) || 1; a.set(p.x - dx / d * 1.9, p.y + 1.85, p.z - dz / d * 1.9).addScaledVector(side, -1.75); b.set(p.x + dx * 0.75, p.y + 1.15, p.z + dz * 0.75).addScaledVector(side, -0.35); } }
    a.y = Math.max(a.y, ground.heightAt(a.x, a.z) + 0.5); if (ctx.under) ctx.under.frame(a, b, p); cam.position.copy(a); cam.lookAt(b);
  }
  // ---- endings
  function end(kind) {
    S.data.ending = kind; g.to('main', 'after'); clearFoes(); S.lock('cine', true); cine.on = 'end'; cine.t = 0; drawEnding();
    const tolls = kind === 'ring' ? 4 : 2; for (let i = 0; i < tolls; i++) beats.push({ t: 0.4 + i * 1.5, f() { if (kind === 'ring') { ctx.fx?.toll(b.set(marrow.position.x, 0.4, marrow.position.z), 30); sfx('marrow', null, 1); } else { ctx.fx?.sparks(b.copy(marrow.position).setY(marrow.position.y + 1.8), 60); sfx('crack', null, 1); } ctx.combat?.shake(0.4); } });
    beats.push({ t: tolls * 1.5 + 1.4, f() { const e = E.quests.main.epilogue[kind], pages = e.pages(g); const done = () => fade(() => { cine.on = null; S.lock('cine', false); S.teleport(...waypoints[0].at, Math.PI); ctx.time.hour = 7.2; g.finish('main', kind); keepSafe(true); S.write(AUTO_KEY, safe); }); ctx.ui?.epilogue ? ctx.ui.epilogue({ kind, title: e.title, pages }, done) : done(); } });
  }
  function finale(kind) {
    clearFoes(); S.lock('cine', true); const p = P().position; cine.on = 'finale'; cine.t = 0; cine.from.copy(p); const order = { peal: ['marrow', 'toll', 'ember', 'toll'], quiet: ['crack'], keeper: ['toll', 'toll'], reading: ['toll'] }[kind];
    order.forEach((n, i) => beats.push({ t: 0.6 + i * 1.3, f() { ctx.fx?.[n === 'crack' ? 'sparks' : 'toll']?.(b.copy(p), n === 'crack' ? 60 : 26); sfx(n, null, 1); } }));
    beats.push({ t: order.length * 1.3 + 2, f() { const e = E.quests.thornwake.epilogue[kind], done = () => fade(() => { cine.on = null; S.lock('cine', false); S.teleport(...waypoints[0].at, Math.PI); ctx.time.hour = 6.4; g.to('thornwake', 'after'); g.finish('thornwake', kind); keepSafe(true); S.write(AUTO_KEY, safe); }); ctx.ui?.epilogue ? ctx.ui.epilogue({ kind, title: e.title, pages: e.pages(g) }, done) : done(); } });
  }
  const beats = [];
  function drawEnding() { const broken = S.data.ending === 'break', pv = marrow.userData.pivot; pv.position.set(broken ? 0.5 : 0, broken ? 1.05 : 2.67, broken ? 0.5 : 0); pv.rotation.set(broken ? 1.9 : 0, 0, broken ? 0.5 : 0); }
  // ---- autosave: a recent safe moment is always ready, so a hidden tab can be written at once
  let safe = null, safeT = 0, playing = still;
  const isSafe = () => playing && !P().dead && !T.open && !cine.on && P().health > 0;
  const keepSafe = force => { if (force || isSafe()) safe = S.snapshot(); };
  events.on('autosave', ({ reason } = {}) => { if (!playing) return; if (isSafe()) keepSafe(); else if (reason !== 'hidden') return; if (safe) events.emit('autosaved', S.write(AUTO_KEY, safe)); });
  events.on('loaded', () => { clearFoes(); L.reload(); for (const h of herbs.list) herbs.show(h, !(h.id in S.data.taken)); drawEnding(); near = null; hold.sync(); if (!S.data.quests.main) g.start('main'); g.follow(); if (T.open) E.close(); delve.loaded(); });
  const Q = ctx.quest = {
    g, where: posOf, get posts() { const h = hold.post(); return [...waypoints, ...L.posts(), ...(h ? [h] : [])]; }, foundPosts: () => Q.posts.filter(w => S.data.found.includes(w.id) || w.id === 'hold' || w.id.startsWith('bell-')), title(on) { cine.on = on ? 'title' : null; cine.t = 0; S.lock('title', on); if (on) { playing = false; safe = null; if (tower) ctx.time.hour = 18.35; } },
    get prompt() { return near && !ctx.inputLocked ? near.text : ''; }, get playing() { return playing; },
    begin() { S.reset(); start(); ctx.time.hour = 7.6; }, again() { if (!S.again()) return false; start(); ctx.time.hour = 7.6; return true; }, resume(key) { if (!S.load(key)) return false; start(); return true; },
    living: L, hold, at, folk, herbs: herbs.list, shut: herbs.shut, ambient: AMBIENT, ferries: { west: farBank, east: [places.landing[0] + 3, places.landing[1] + 3] }, tracked() { if (ctx.under) return ctx.under.tracked(); if (S.data.tracked === 'hunt') { const h = L.tracked(); if (h) return h; } const t = E.tracked(); if (t) t.target = g.spec(t.id)?.under ? delve.door(t.id) : at(g.spec(t.id)?.touch?.at ?? t.at ?? 'harrowmere', t.id); return t; },
    track(id) { if (id === 'hunt' ? S.data.hunt : g.active(id)) { S.data.tracked = id; events.emit('quest', { id, stage: g.stage(id), kind: 'track' }); } },
    list: E.list, engine: E, stand, delve,
    travel(id) { const w = Q.foundPosts().find(k => k.id === id); if (!w || ctx.under || ctx.combat?.engaged || P().dead) return false; fade(() => { clearFoes(); S.teleport(w.at[0] + 1.6, w.at[1] + 1.6, facing(...w.at, ...places.belfry)); ctx.time.hour = (ctx.time.hour + 0.6) % 24; }, w.name); return true; },
    respawn() { if (ctx.under) { ctx.under.respawn(); return; } let best = waypoints[0], bd = 1e9; for (const w of waypoints) if (S.data.found.includes(w.id)) { const d = Math.hypot(w.at[0] - P().position.x, w.at[1] - P().position.z); if (d < bd) { bd = d; best = w; } } let [bx, bz] = [best.at[0] + 1.6, best.at[1] + 1.6]; if (calm && Math.hypot(calm[0] - P().position.x, calm[1] - P().position.z) < bd) [bx, bz] = stand(calm[0], calm[1]); if (!S.count('redthread')) { S.give('redthread', 1, true); events.emit('notice', { text: 'Somebody has left you a dose of Redthread.', kind: 'note' }); } clearFoes(); ctx.combat?.reset(); P().health = S.stats.maxHealth; P().stamina = S.stats.maxStamina; S.teleport(bx, bz, Math.atan2(P().position.x - bx, P().position.z - bz)); P().play?.('revive', { duration: 1 }); S.lock('dead', false); },
  };
  function start() { playing = true; cine.on = null; S.lock('title', false); ctx.combat?.reset(); keepSafe(true); }
  let tick = 0, hum = 3, regrow = 0;
  return {
    update(dt, t) {
      if (!ctx.under) props.cull(ctx.camera.position); // below ground it would bring back the plants overhead
      const p = P(), sdt = ctx.paused ? 0 : dt; if (!marrow.userData.stopped && S.data.ending !== 'break') marrow.userData.pivot.rotation.x = Math.sin(t * 1.1) * 0.05;
      for (let i = beats.length - 1; i >= 0; i--) if ((beats[i].t -= dt) <= 0) beats.splice(i, 1)[0].f();
      const night = ctx.time.hour > 18.2 || ctx.time.hour < 6.5; let bl = null, bd = 90;
      for (let i = 0, n = lamps.length + lamps2.length; i < n; i++) { const l = lamps[i] ?? lamps2[i - lamps.length], on = i >= lamps.length || S.data.flags['lamp' + i] !== false; l.userData.glass.emissiveIntensity = on ? (night ? 7 : 2) * (0.92 + Math.sin(t * 9 + i) * 0.04 + Math.sin(t * 23) * 0.03) : 0; const d = l.position.distanceTo(ctx.camera.position); if (on && d < bd) { bd = d; bl = l; } }
      if (lampLight) if (bl) { lampLight.position.copy(bl.userData.light).applyAxisAngle(THREE.Object3D.DEFAULT_UP, bl.rotation.y).add(bl.position); lampLight.intensity = (night ? 26 : 5) * (0.94 + Math.sin(t * 9) * 0.05); } else lampLight.intensity = 0;
      if (still) return;
      if (playing && !ctx.inputLocked) {
        if ((tick -= dt) <= 0) {
          tick = 0.2; const under = ctx.under; if (!under) { if (!ctx.combat?.engaged && !P().dead && !P().swimming && S.nearest > 30) calm = [P().position.x, P().position.z]; encounters(); arrive(p.position); } if ((safeT -= 0.2) <= 0) { safeT = 4; if (!ctx.combat?.engaged) keepSafe(); }
          if (!under) for (const w of waypoints) if (!S.data.found.includes(w.id) && Math.hypot(w.at[0] - p.position.x, w.at[1] - p.position.z) < 26) { S.data.found.push(w.id); S.xp(20); events.emit('discover', w); sfx('discover'); }
          herbs.season(S.inSeason); if (!under) { const v = tideAt(S.data.day); ctx.water?.setTide?.(v, v > 0 ? v / HIGH : -v / LOW); } let hb = 1.9; herbSpot.h = null; if (!under) for (const h of herbs.list) if (!h.gone && !herbs.shut.has(h.kind)) { const dx = h.x - p.position.x, dz = h.z - p.position.z; if (Math.abs(dx) < hb && Math.abs(dz) < hb) { const d = Math.hypot(dx, dz); if (d < hb) { hb = d; herbSpot.h = h; } } }
          if ((regrow += 0.2) > 20) { regrow = 0; for (const h of herbs.list) if (h.gone && S.data.played - (S.data.taken[h.id] ?? 0) > 900 && Math.hypot(h.x - p.position.x, h.z - p.position.z) > 60) { delete S.data.taken[h.id]; herbs.show(h, true); } }
          let db = 2.2; dropSpot.d = null; for (const d of drops) { const k = Math.hypot(d.pos.x - p.position.x, d.pos.z - p.position.z); if (k < db) { db = k; dropSpot.d = d; } }
          for (let i = drops.length - 1; i >= 0; i--) if ((drops[i].t -= 0.2) <= 0) drops.splice(i, 1);
          near = null; let nd = 1e9; if (!p.dead && !under) for (const s of spots) { const q = s.pos(), d = Math.hypot(q.x - p.position.x, q.z - p.position.z); if (d < s.r && d < nd) { const text = s.label(); if (text) { near = s; near.text = text; nd = d; near0.pos = q; } } }
          if ((!near || near === ask) && !p.dead && !near) near = dropSpot.d ? dropSpot : herbSpot.h ? herbSpot : null; if (near) near.text ??= '', near.label && (near.text = near.label());
          if (near && ctx.combat?.engaged && near.npc && g.stage('main') !== 'landing') near = null;
          const w = !p.dead && !ctx.combat?.engaged && lookFor(p.position); if (w && storyFirst(w.w, w.d, near, nd)) { // what the story wants of somebody comes before small talk with them
            ask.w = w.w; near = ask; near.text = w.w.label; nd = w.d; }
          const l = !p.dead && (under ? under.nearest(p.position, !!ctx.combat?.engaged) : !ctx.combat?.engaged && L.nearest(p.position)); if (l && l.d < nd) { near = { act() { near0.pos = l.pos; l.act(); }, text: l.label }; near0.pos = l.pos; } if (!under) { L.tick(0.2); hold.tick(); }
        }
        if (near && ctx.input?.pressed('interact')) { const s = near; near = null; tick = 0.3; s.act(); }
        if (!S.data.ending && !ctx.under && (hum -= sdt) <= 0) { hum = night ? 11 : 19; const d = Math.hypot(bellAt.x - p.position.x, bellAt.z - p.position.z); if (d < 420) sfx('marrow', marrow.position, 0.55); }
      }
      if (playing && !ctx.under) L.frame(sdt, t); delve.update(sdt, dt, t); camera(dt);
    },
  };
}
