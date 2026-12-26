// The player character: movement, tap-to-walk, nearest interaction and everything the action button does.
import { RECIPES } from '../data/recipes.js';
import { INGREDIENTS } from '../data/ingredients.js';
import { CROPS } from '../data/garden.js';
import { ZONE_UNLOCKS } from '../data/economy.js';
import { ITEMS } from '../props/catalog.js';
import { angDiff } from './customers.js';
import { clamp } from './core.js';

export const HERO_SPEED = 3.05;
export function installHero(G) {
  const act = G.act, mv = { x: 0, z: 0 }; let cands = [], scan = 0;
  G.carryCap = () => 2 + G.eff('carry');
  G.makeHero = () => { const s = G.s; return G.agent({ id: 'hero', kind: 'hero', name: s.hero.name, look: s.hero.look, x: s.hero.x, z: s.hero.z, heading: 0.5, speed: HERO_SPEED, held: [], v: 0 }); };
  G.heroPose = (a, sec = 1) => { const h = G.entities.hero; h.animHold = 0; if (a) G.setAnim(h, a, sec); };

  // ---- what can the action button do here
  const C = (kind, id, label, x, z, pr, verb, extra) => cands.push({ kind, id, label, x, z, pr, verb, ...extra });
  const collect = () => {
    cands = []; const s = G.s, h = G.entities.hero, w = G.world, ph = s.time.phase, room = G.carryCap() - h.held.length;
    for (const e of G.entities.customers) {
      if (e.gone || e.state === 'leaving') continue; const want = h.held.length && h.held.find((q) => G.wantsOf(e, q.recipe));
      if (want) C('serve', e.id, `Serve ${e.name}`, e.x, e.z, 6, 'Serve'); else if (e.state === 'ordering') C('order', e.id, `Take ${e.name}'s order`, e.x, e.z, 4.4, 'Order');
      else if (e.regular && e.state !== 'waiting' && (G.chapterReady(e.regular) || !s.today.talked[e.regular]) && e.sit && e.state !== 'toSeat') C('regular', e.regular, `Chat with ${e.name}`, e.x, e.z, G.chapterReady(e.regular) ? 0.9 : 0.1, 'Chat', { entity: e.id });
      else if (e.sit) C('customer', e.id, `Say hello to ${e.name}`, e.x, e.z, -0.9, 'Hello');
    }
    for (const l of w.queueLines) { const p = (G.queues.get(l.reg.uid) || [])[0]; if (p && p.slot === 0 && !p.m[0].path) C('register', l.reg.uid, `Take ${p.m[0].name}'s order`, l.reg.x, l.reg.z, 4.4, 'Order'); }
    if (!w.queueLines.some((l) => (G.queues.get(l.reg.uid) || []).length)) for (const r of w.registers) C('register', r.uid, ph === 'prep' ? 'Open the café' : ph === 'evening' ? 'Look at the ledger' : 'The till', r.x, r.z, -0.5, ph === 'prep' ? 'Open up' : 'Ledger');
    for (const st of w.stations) {
      const js = s.jobs.filter((j) => j.uid === st.uid), ready = js.find((j) => j.state === 'ready'); const nm = ITEMS[st.type].name;
      if (ready && room > 0) C('collect', st.uid, `Pick up ${RECIPES[ready.recipe].name}`, st.x, st.z, 3, 'Pick up'); else if (G.freeSlot(st) >= 0) C('station', st.uid, nm, st.x, st.z, 0.4, 'Cook'); else if (js.length && !ready) C('station', st.uid, `${RECIPES[js[0].recipe].name} is cooking`, st.x, st.z, -0.2, 'Wait', { busy: true });
    }
    for (const d of w.displays) { const n = G.displayCount(), wantOut = room > 0 && s.display.some((q) => G.openWants(q.recipe) > h.held.filter((k) => k.recipe === q.recipe).length); if (wantOut) C('display', d.uid, 'Take from the display', d.x, d.z, 2.8, 'Take'); else if (h.held.length && !h.held.some((k) => G.openWants(k.recipe)) && n < G.displayCap()) C('display', d.uid, 'Put on display', d.x, d.z, 0.9, 'Stock'); else C('display', d.uid, `Display (${n}/${G.displayCap()})`, d.x, d.z, -0.6, 'Look'); }
    for (const q of w.seats) if (q.dish?.dirty && !q.who) C('dish', q.key, 'Clear the table', q.x, q.z, 1.7, 'Clear');
    for (const d of G.dirt) C('dirt', d.id, 'Sweep up', d.x, d.z, 0, 'Sweep');
    for (const p of w.pantries) C('pantry', p.uid, 'Pantry', p.x, p.z, -0.1, 'Stock up');
    if (s.zones.garden && h.z > 8 && h.x > 11) for (let i = 0; i < G.plotCount(); i++) { const p = s.garden[i], o = G.plotPos(i); C('plot', i, !p ? 'Plant something' : G.plotReady(i) ? `Harvest ${CROPS[p.crop]?.name}` : p.watered ? `${CROPS[p.crop]?.name} is growing` : `Water ${CROPS[p.crop]?.name}`, o.x, o.z, !p ? 0.2 : G.plotReady(i) ? 1 : p.watered ? -0.8 : 0.8, !p ? 'Plant' : G.plotReady(i) ? 'Harvest' : p.watered ? 'Look' : 'Water'); }
    for (const p of G.entities.pets) C('pet', p.id, `Pet ${p.name}`, p.x, p.z, -0.4, 'Pet');
    for (const e of G.entities.staff) if (!e.task) C('staff', e.id, `Talk to ${e.name}`, e.x, e.z, -0.8, 'Talk');
    for (const [id, x, z] of [['conservatory', 11.6, 4.5], ['terrace', 4.7, 10.6], ['terrace', 7.3, 10.6], ['garden', 15, 14.3]]) if (!s.zones[id] && s.level >= (ZONE_UNLOCKS[id]?.level || 1) - 2) C('zone', id, ZONE_UNLOCKS[id].name, x, z, -0.2, 'Look');
  };
  const REACH = 1.45;
  const nearest = () => {
    const h = G.entities.hero, fx = Math.sin(h.heading), fz = Math.cos(h.heading); let b = null, bs = -1e9;
    for (const c of cands) { const dx = c.x - h.x, dz = c.z - h.z, d = Math.hypot(dx, dz); const reach = ['serve', 'order'].includes(c.kind) ? 1.7 : c.kind === 'zone' ? 1.5 : REACH; if (d > reach) continue; if ((c.z < 9) !== (h.z < 9) && !(c.x > 5 && c.x < 7) && c.kind !== 'zone') continue; const facing = d > 0.01 ? (dx * fx + dz * fz) / d : 1, sc = c.pr - d * 1.1 + facing * 0.7 + (G.nearest && G.nearest.kind === c.kind && G.nearest.id === c.id ? 0.25 : 0); if (sc > bs) { bs = sc; b = c; } } // current target is sticky: no flicker
    return b;
  };
  const find = (t) => { const same = cands.filter((c) => c.id === t.id); if (same.length) return same.find((c) => c.kind === t.kind) || same.sort((a, b) => b.pr - a.pr)[0]; if (t.kind === 'item' || t.uid) { const id = t.uid || t.id; return cands.filter((c) => c.id === id || String(c.id).startsWith(id + ':') || G.seatMap.get(c.id)?.table === id).sort((a, b) => b.pr - a.pr)[0]; } if (t.kind === 'customer' || t.kind === 'regular') return cands.find((c) => c.entity === t.id); return null; };

  const approach = (c) => { // where to stand to use it
    const st = [...G.world.stations, ...G.world.registers, ...G.world.displays, ...G.world.pantries].find((q) => q.uid === c.id); if (st?.work) return st.work; if (c.kind === 'dish') return G.seatMap.get(c.id)?.ap; if (c.kind === 'plot') return { x: c.x, z: c.z + 0.75 }; const e = G.findEntity(c.entity || c.id); if (e?.seat) return G.standBy(e); if (c.kind === 'zone') return { conservatory: { x: 11.2, z: 4.5 }, terrace: { x: 6, z: 10.6 }, garden: { x: 15, z: 14.6 } }[c.id]; return { x: c.x + 0.5, z: c.z + 0.4 };
  };

  // ---- do it
  const DO = {
    serve: (c) => { const h = G.entities.hero, e = G.findEntity(c.id); if (!e) return G.no('They have gone'); let n = 0; for (const g of e.party ? e.party.m : [e]) { if (g !== e && Math.hypot(g.x - e.x, g.z - e.z) > 2.6) continue; for (let i = h.held.length - 1; i >= 0; i--) if (G.serveTo(g, h.held[i], 'hero')) { h.held.splice(i, 1); n++; } } if (!n) return G.no('That is not what they ordered'); G.heroPose('pickup', 0.45); return G.ok({ action: 'serve', n }); },
    order: (c) => { const e = G.findEntity(c.id); if (!e || e.party.state !== 'ordering') return G.no('They are not ready'); G.heroPose('talk', 0.8); return G.takeOrder(e.party, 'hero') ? G.ok({ action: 'order' }) : G.no('Nothing left to sell'); },
    register: (c) => { const p = (G.queues.get(c.id) || [])[0]; if (p && p.slot === 0 && !p.m[0].path) { G.heroPose('talk', 0.8); return G.takeOrder(p, 'hero') ? G.ok({ action: 'order' }) : G.no('Nothing left to sell'); } G.emit('panel', { panel: G.s.time.phase === 'prep' ? 'open' : 'ledger', uid: c.id }); return G.ok({ action: 'panel', panel: 'ledger' }); },
    collect: (c) => { const h = G.entities.hero; let n = 0; for (const j of G.s.jobs.filter((q) => q.uid === c.id && q.state === 'ready')) { const room = G.carryCap() - h.held.length; if (room <= 0) break; const wanted = Math.max(1, Math.min(room, G.openWants(j.recipe) - h.held.filter((k) => k.recipe === j.recipe).length)); const got = G.takeFromJob(j, wanted); h.held.push(...got); n += got.length; while (j.count > 0 && G.stockDisplay({ ...RECIPES[j.recipe].serve, recipe: j.recipe, quality: j.quality })) G.takeFromJob(j, 1); } if (!n) return G.no('Your tray is full'); G.heroPose('pickup', 0.4); return G.ok({ action: 'collect', n }); },
    station: (c) => { const st = G.world.stations.find((q) => q.uid === c.id); if (!st) return G.no('Nothing here'); if (c.busy) return G.no('Give it a moment'); G.emit('panel', { panel: 'cook', stationUid: st.uid, station: st.id }); return G.ok({ action: 'panel', panel: 'cook', stationUid: st.uid, station: st.id }); },
    display: (c) => { const h = G.entities.hero; let n = 0; if (c.verb === 'Take') { for (const d of [...G.s.display]) while (h.held.length < G.carryCap() && G.openWants(d.recipe) > h.held.filter((k) => k.recipe === d.recipe).length) { const s = G.takeDisplay(d.recipe); if (!s) break; h.held.push(s); n++; } } else if (c.verb === 'Stock') return act.putAway(); if (n) { G.heroPose('pickup', 0.4); return G.ok({ action: 'take', n }); } G.emit('panel', { panel: 'display', uid: c.id }); return G.ok({ action: 'panel', panel: 'display' }); },
    dish: (c) => { const s = G.seatMap.get(c.id); if (!s?.dish) return G.no('Already clean'); for (const q of G.world.seats) if (q.dish?.dirty && !q.who && (q === s || (s.table && q.table === s.table))) G.clearDish(q); G.heroPose('wipe', 0.6); G.addXp(1); return G.ok({ action: 'dish' }); },
    dirt: (c) => { const i = G.dirt.findIndex((d) => d.id === c.id); if (i < 0) return G.no('Already clean'); const d = G.dirt[i]; G.dirt.splice(i, 1); G.heroPose('sweep', 0.8); G.emit('dirt:clear', d); return G.ok({ action: 'sweep' }); },
    pantry: (c) => { G.emit('panel', { panel: 'pantry', uid: c.id }); return G.ok({ action: 'panel', panel: 'pantry' }); },
    plot: (c) => { const p = G.s.garden[c.id]; if (!p) { G.emit('panel', { panel: 'plot', plot: c.id }); return G.ok({ action: 'panel', panel: 'plot', plot: c.id }); } return G.plotReady(c.id) ? act.harvest(c.id) : p.watered ? G.no('It has had plenty to drink today') : act.water(c.id); },
    regular: (c) => act.talk(c.id),
    customer: (c) => { const e = G.findEntity(c.id); if (!e) return G.no('They have gone'); G.heroPose('wave', 0.8); if (!e.greeted) { e.greeted = true; if (e.waitMax) e.waitMax *= 1.08; e.bubble = { kind: 'heart' }; e.bubbleT = 1.2; G.addXp(1); } return G.ok({ action: 'hello' }); },
    pet: (c) => act.pat(c.id),
    staff: (c) => { G.emit('panel', { panel: 'staff', id: c.id }); return G.ok({ action: 'panel', panel: 'staff', id: c.id }); },
    zone: (c) => { G.emit('panel', { panel: 'zone', id: c.id }); return G.ok({ action: 'panel', panel: 'zone', id: c.id }); },
  };
  const perform = (c) => { const h = G.entities.hero, dx = c.x - h.x, dz = c.z - h.z; if (Math.hypot(dx, dz) > 0.05) h.faceTo = Math.atan2(dx, dz); G.stop(h); const r = DO[c.kind](c); scan = 0; return r; };

  act.moveInput = (x, z) => { mv.x = Number.isFinite(+x) ? clamp(+x, -1, 1) : 0; mv.z = Number.isFinite(+z) ? clamp(+z, -1, 1) : 0; return G.ok(); };
  act.moveTo = (x, z) => { if (!Number.isFinite(x) || !Number.isFinite(z)) return G.no('Pick a spot'); const h = G.entities.hero; h.pending = h.await = null; return G.walk(h, clamp(x, -9, 27), clamp(z, 0.2, 18)) ? G.ok() : G.no('Cannot get there'); };
  // Tapping someone who is not ready yet: go and stand in the right place, then act the moment they are.
  const goTill = (uid) => {
    const h = G.entities.hero, reg = G.world.registers.find((q) => q.uid === uid); if (!reg) return null; const c = cands.find((q) => q.kind === 'register' && q.id === uid && q.verb === 'Order'), spot = reg.work || reg; if (c && Math.hypot(h.x - spot.x, h.z - spot.z) < 0.6) return perform(c);
    if (!G.walk(h, spot.x, spot.z, () => { h.faceTo = Math.atan2(reg.x - h.x, reg.z - h.z); })) return G.no('Cannot get there'); h.await = { till: uid, t: 0 }; return G.ok({ walking: true });
  };
  const goGuest = (e) => { const h = G.entities.hero, to = e.goal || e, c = e.seat ? G.standBy(e) : (() => { const i = G.nav.nearestFree(to.x + 0.75, to.z - 0.6); return { x: G.nav.px(i), z: G.nav.pz(i) }; })(); if (!G.walk(h, c.x, c.z)) return G.no('Cannot get there'); h.await = { guest: e.id, t: 0, seat: e.seat }; return G.ok({ walking: true }); };
  const tickAwait = (dt) => {
    const h = G.entities.hero, w = h.await; if ((w.t += dt) > 25) { h.await = null; return; } if (h.path || h.slide) return;
    if (w.till) { const c = cands.find((q) => q.kind === 'register' && q.id === w.till && q.verb === 'Order'); if (c) { h.await = null; perform(c); } else if (!(G.queues.get(w.till) || []).length) h.await = null; return; }
    const e = G.findEntity(w.guest); if (!e || e.gone || e.state === 'leaving') { h.await = null; return; } const c = cands.find((q) => q.id === e.id && (q.kind === 'serve' || q.kind === 'order')); if (c) act.interact(c); else if (e.party?.queue) goTill(e.party.queue); else if (e.seat && w.seat !== e.seat) { const t = w.t; goGuest(e); if (h.await) h.await.t = t; }
  };
  act.interact = (t) => {
    if (G.scene) return G.no('Someone is talking'); if (G.minigame) return G.no('Finish what you are doing first'); collect();
    G.entities.hero.await = null; if (!t) { const c = nearest(); return c ? perform(c) : G.no('Nothing to do here'); }
    const who = t.kind === 'customer' ? G.findEntity(t.id) : null, uid = t.uid || t.id; if (who?.party?.queue && who.state !== 'leaving') return goTill(who.party.queue); if ((G.queues.get(uid) || []).length) return goTill(uid);
    const c = find(t); if (!c && who && !who.gone && who.state !== 'leaving') return goGuest(who); if (!c) return Number.isFinite(t.x) ? act.moveTo(t.x, t.z) : G.no('Nothing to do here'); const h = G.entities.hero;
    if (Math.hypot(c.x - h.x, c.z - h.z) < (['serve', 'order'].includes(c.kind) ? 1.7 : REACH)) return perform(c);
    const a = approach(c) || c; if (!G.walk(h, a.x, a.z, () => { h.pending = null; collect(); const n = find(c); if (n && Math.hypot(n.x - h.x, n.z - h.z) < 2.1) perform(n); })) return G.no('Cannot get there'); h.pending = { kind: c.kind, id: c.id, x: c.x, z: c.z }; return G.ok({ walking: true });
  };
  act.discard = () => { const h = G.entities.hero; if (!h.held.length) return G.no('Your hands are empty'); h.held.pop(); G.emit('dish:drop', { x: h.x, z: h.z }); return G.ok(); };
  act.putAway = () => { const h = G.entities.hero; if (!h.held.length) return G.no('Your hands are empty'); const b = h.held.length; h.held = h.held.filter((s) => G.openWants(s.recipe) > 0 || !G.stockDisplay(s)); if (h.held.length === b) { h.held = h.held.filter((s) => !G.stockDisplay(s)); } if (h.held.length === b) return G.no('The display is full'); G.heroPose('pickup', 0.4); return G.ok({ n: b - h.held.length }); };

  G.tickHero = (dt) => {
    const h = G.entities.hero, s = G.s, il = Math.hypot(mv.x, mv.z), lock = G.scene || G.minigame, sp = HERO_SPEED * G.mult('moveSpeed'); h.speed = sp; h.name = s.hero.name;
    if (il > 0.12 && !lock) {
      h.await = null;
      if (h.path || h.goal) { G.stop(h); h.pending = null; } const k = Math.min(1, il), tx = (mv.x / il) * sp * k, tz = (mv.z / il) * sp * k; h.hvx = (h.hvx || 0) + (tx - (h.hvx || 0)) * Math.min(1, dt * 14); h.hvz = (h.hvz || 0) + (tz - (h.hvz || 0)) * Math.min(1, dt * 14);
      const ox = h.x, oz = h.z, n = Math.ceil(Math.hypot(h.hvx, h.hvz) * dt / 0.12) || 1; for (let i = 0; i < n; i++) { h.x += (h.hvx * dt) / n; h.z += (h.hvz * dt) / n; G.nav.collide(h); } if (!G.nav.walkable(h.x, h.z) && G.nav.walkable(ox, oz) && Math.hypot(h.x - ox, h.z - oz) > 0.5) { h.x = ox; h.z = oz; }
      h.vx = h.hvx; h.vz = h.hvz; h.heading += angDiff(h.heading, Math.atan2(h.hvx, h.hvz)) * (1 - Math.exp(-14 * dt)); h.moving = true; h.v = Math.hypot(h.x - ox, h.z - oz) / Math.max(dt, 1e-4); h.faceTo = null; h.animT += dt; if (h.animHold > 0 && h.animHold < 5) h.animHold = 0;
    } else { h.hvx = h.hvz = 0; if (!lock || h.path) G.moveAgent(h, dt); else { h.animT += dt; h.moving = false; } h.v = h.moving ? sp : 0; if (!h.moving && h.faceTo != null) { h.heading += angDiff(h.heading, h.faceTo) * (1 - Math.exp(-12 * dt)); if (Math.abs(angDiff(h.heading, h.faceTo)) < 0.02) h.faceTo = null; } }
    if (h.moving && il <= 0.12) h.faceTo = null; const run = h.moving && h.v > 2.4; if (h.moving) G.setAnim(h, h.held.length ? 'carryWalk' : run ? 'run' : 'walk'); else if (!(h.animHold > 0)) G.setAnim(h, h.held.length ? 'carry' : 'idle');
    if (h.moving) { h.walkD = (h.walkD || 0) + h.v * dt; if (h.walkD >= 1) { h.walkD -= 1; G.count('move'); } h.stepD = (h.stepD || 0) + h.v * dt; if (h.stepD > 0.82) { h.stepD = 0; G.emit('step', { surface: h.z > 14 ? 'stone' : h.z > 9 ? (h.x > 12 ? 'soil' : 'deck') : 'wood', x: h.x, z: h.z }); } }
    s.hero.x = +h.x.toFixed(2); s.hero.z = +h.z.toFixed(2);
    if ((scan -= dt) <= 0) { scan = 0.12; collect(); if (h.await && !lock) tickAwait(0.12); const by = G.world.stations.find((st) => Math.hypot(st.x - h.x, st.z - h.z) < 1.5); if (by && !lock && G.visited !== by.uid) G.count('visit', { station: by.id }); if (!lock) G.visited = by?.uid; const n = lock ? null : nearest(); G.nearest = n ? { kind: n.kind, id: n.id, label: n.label, x: n.x, z: n.z, verb: n.verb, entity: n.entity } : null; }
  };
  act.setHero = (o) => { if (!o || typeof o !== 'object') return G.no('Nothing to change'); const s = G.s; if (typeof o.name === 'string' && o.name.trim()) s.hero.name = o.name.trim().slice(0, 20); if (o.look && typeof o.look === 'object') { s.hero.look = { ...s.hero.look, ...structuredClone(o.look) }; G.entities.hero.look = s.hero.look; G.emit('hero:look', {}); } return G.ok(); };
  void INGREDIENTS;
}
