// Staff AI: every role pulls work from the same boards, helps elsewhere when idle, tires, rests and grows.
import { STAFF } from '../data/staff.js';
import { RECIPES } from '../data/recipes.js';
import { ITEMS } from '../props/catalog.js';
import { WALK, angDiff } from './customers.js';
import { clamp } from './core.js';

const DRINK_ST = new Set(['espresso', 'kettle', 'coldbar', 'icecream']);
export const STAFF_XP = [0, 0, 60, 160, 320, 560, 900, 1360, 1960, 2720, 3660];
export function installStaff(G) {
  const R = () => G.rand();
  G.staffSlots = () => Math.min(8, 1 + Math.floor(G.s.level / 5) + G.eff('staffSlots'));
  G.wageOf = (id) => Math.max(1, Math.round((STAFF[id]?.wage || 20) * (1 + ((G.s.staff[id]?.level || 1) - 1) * 0.08) * G.mult('wages')));
  G.syncStaff = () => {
    const list = G.entities.staff, hired = Object.keys(G.s.staff).filter((id) => G.s.staff[id].hired);
    for (let i = list.length - 1; i >= 0; i--) if (!hired.includes(list[i].id)) { drop(list[i]); G.emit('customer:gone', { entity: list[i] }); list.splice(i, 1); }
    hired.forEach((id, i) => { if (list.some((e) => e.id === id)) return; const d = STAFF[id], home = homeSpot(i); const e = G.agent({ id, kind: 'staff', name: d.name, look: d.look, role: G.s.staff[id].role || d.role, task: null, rest: 0, idleT: 0 }); e.x = home.x; e.z = home.z; e.heading = 0.4; list.push(e); });
  };
  const homeSpot = (i) => { const pts = [[5.6, 2], [4.4, 1.8], [2.6, 2.2], [6.6, 2.4], [1.6, 1.8], [7.2, 5.6], [5.6, 5.4], [3.4, 2]], [x, z] = pts[i % pts.length], c = G.nav.nearestFree(x, z); return { x: G.nav.px(c), z: G.nav.pz(c) }; };
  const claimed = (key, me) => G.entities.staff.some((e) => e !== me && e.task?.key === key);
  const skill = (e) => { const st = G.s.staff[e.id], d = STAFF[e.id]; return { lv: st.level || 1, speed: (d.stats?.speed ?? 3), skill: d.stats?.skill ?? 3, charm: d.stats?.charm ?? 3, mood: st.mood ?? 0.8 }; };
  G.staffScore = (e, id) => { const k = skill(e); return clamp(0.42 + k.skill * 0.05 + k.lv * 0.025 + (G.s.recipes[id]?.stars || 0) * 0.03 + (k.mood - 0.5) * 0.12 + (R() - 0.5) * 0.18, 0.3, 0.97); };

  // ---- task finders: each returns a task or null
  const F = {
    cook: (e, set) => { const list = G.needs().filter((n) => !set || set(RECIPES[n.recipe].station)); for (const n of list) { if (!G.canCook(n.recipe).ok) continue; const st = G.stationsFor(RECIPES[n.recipe].station).filter((q) => G.freeSlot(q) >= 0 && !(claimed('st:' + q.uid, e) && q.slots < 2)).sort((a, b) => b.speed - a.speed)[0]; if (st) return { type: 'cook', key: 'st:' + st.uid, st, recipe: n.recipe, x: st.work.x, z: st.work.z, h: st.work.h, d: 1.6, anim: RECIPES[n.recipe].minigame === 'chop' ? 'chop' : RECIPES[n.recipe].minigame === 'knead' ? 'knead' : 'brew' }; } return null; },
    stock: (e) => { if (!G.displayCap() || G.s.time.phase !== 'open' || G.s.time.minutes > 960 || G.displayCount() >= Math.min(G.displayCap(), 4 + G.s.level * 0.4)) return null; const opts = Object.keys(G.s.recipes).filter((id) => { const r = RECIPES[id], m = G.s.recipes[id]; return m.known && m.onMenu && (r.cat === 'bakery' || r.cat === 'dessert') && G.canServe(id) && G.readyCount(id) < 2 && !DRINK_ST.has(r.station); }); if (!opts.length) return null; const id = opts[Math.floor(R() * opts.length)], st = G.stationsFor(RECIPES[id].station).find((q) => G.freeSlot(q) >= 0 && !claimed('st:' + q.uid, e)); return st ? { type: 'cook', key: 'st:' + st.uid, st, recipe: id, x: st.work.x, z: st.work.z, h: st.work.h, d: 2, anim: 'knead' } : null; },
    serve: (e) => {
      const cap = 2 + Math.floor(skill(e).lv / 4), picks = [], used = new Map(); let src = null; const targets = G.entities.customers.filter((c) => c.state === 'waiting' && !c.moving && !c.slide && !claimed('c:' + c.id, e)).sort((a, b) => b.waitT / b.waitMax - a.waitT / a.waitMax);
      for (const c of targets) for (const w of c.wants) { if (w.got || picks.length >= cap) continue; if (!src) { src = source(w.recipe, used, null, e); if (!src) continue; } else { const s2 = source(w.recipe, used, src, e); if (!s2) continue; } picks.push({ c, recipe: w.recipe }); used.set(w.recipe, (used.get(w.recipe) || 0) + 1); }
      if (!src) return null; const t = { type: 'serve', key: 'c:' + picks[0].c.id, src, picks, x: src.x, z: src.z, h: src.h, d: 0.35, anim: 'pickup' }; src.job && (src.job.claim = e.id); return t;
    },
    shelve: (e) => { if (G.displayCount() >= G.displayCap()) return null; const j = G.s.jobs.find((q) => q.state === 'ready' && !claimed('j:' + q.id, e) && G.openWants(q.recipe) === 0 && (q.count > 0)); const st = j && G.world.stations.find((q) => q.uid === j.uid && q.ok), d = G.world.displays.find((q) => q.ok); return st && d ? { type: 'shelve', key: 'j:' + j.id, job: j, to: d, x: st.work.x, z: st.work.z, h: st.work.h, d: 0.4, anim: 'pickup' } : null; },
    register: (e) => { for (const l of G.world.queueLines) { const p = (G.queues.get(l.reg.uid) || [])[0]; if (p && !p.m[0].path && p.slot === 0 && !claimed('r:' + l.reg.uid, e)) return { type: 'order', key: 'r:' + l.reg.uid, party: p, x: l.reg.work.x, z: l.reg.work.z, h: l.reg.work.h, d: 1.1, anim: 'talk' }; } return null; },
    table: (e) => { let b = null; for (const p of G.parties) if (p.state === 'ordering' && !claimed('p:' + p.id, e) && (!b || p.t / p.wait > b.t / b.wait)) b = p; if (!b) return null; const s = standBy(b.m.find((q) => q.sit) || b.m[0]); return { type: 'order', key: 'p:' + b.id, party: b, x: s.x, z: s.z, face: b.m[0], d: 1.1, anim: 'talk' }; },
    dish: (e) => { let b = null, bd = 1e9; for (const s of G.world.seats) if (s.dish?.dirty && !s.who && s.ap && !claimed('d:' + s.key, e)) { const d = Math.hypot(s.x - e.x, s.z - e.z); if (d < bd) { bd = d; b = s; } } return b ? { type: 'dish', key: 'd:' + b.key, seat: b, x: b.ap.x, z: b.ap.z, face: b, d: 1.1, anim: 'wipe' } : null; },
    sweep: (e) => { const q = G.dirt.find((s) => !claimed('s:' + s.id, e)); return q ? { type: 'sweep', key: 's:' + q.id, dirt: q, x: q.x, z: q.z, d: 1.5, anim: 'sweep' } : null; },
    garden: (e) => { if (!G.s.zones.garden) return null; for (let i = 0; i < G.plotCount(); i++) { const p = G.s.garden[i], a = !p ? null : G.plotReady(i) ? 'harvest' : !p.watered ? 'water' : null; const replant = !p && G.s.flags['plot' + i] && G.canPlant(i, G.s.flags['plot' + i]); if ((!a && !replant) || claimed('g:' + i, e)) continue; const o = G.plotPos(i); return { type: 'garden', key: 'g:' + i, plot: i, what: a || 'plant', x: o.x, z: o.z + 0.75, face: o, d: 1.3, anim: a === 'water' ? 'water' : 'pickup' }; } return null; },
  };
  const source = (recipe, used, near, e) => { // where can a finished serving be picked up
    const taken = used.get(recipe) || 0, d = G.world.displays.find((q) => q.ok); if (d && (!near || near.display)) { let n = 0; for (const q of G.s.display) if (q.recipe === recipe) n += q.n; if (n > taken) return { display: true, x: d.work.x, z: d.work.z, h: d.work.h }; }
    const j = G.s.jobs.find((q) => q.state === 'ready' && q.recipe === recipe && (!q.claim || q.claim === e.id || !G.entities.staff.some((s) => s.id === q.claim && s.task?.type === 'serve')) && q.count > (near ? taken : 0) && (!near || !near.job || q.uid === near.job.uid || dist(q.uid, near.job.uid) < 3.5)); if (!j || near?.display) return null; const st = G.world.stations.find((q) => q.uid === j.uid && q.ok); return st ? { job: j, x: st.work.x, z: st.work.z, h: st.work.h } : null;
  };
  const dist = (a, b) => { const p = G.world.byUid.get(a), q = G.world.byUid.get(b); return p && q ? Math.hypot(p.x - q.x, p.z - q.z) : 99; };
  const standBy = (c) => { // a free spot beside a guest
    const seat = G.seatMap.get(c.seat); if (!seat) { const n = G.nav.nearestFree(c.x + (R() < 0.5 ? 0.55 : -0.55), c.z + 0.3); return { x: G.nav.px(n), z: G.nav.pz(n) }; } let best = seat.ap, bs = 1e9; for (let dx = -1; dx <= 1; dx += 0.5) for (let dz = -1; dz <= 1; dz += 0.5) { const x = Math.floor((seat.x + dx) * 2) / 2 + 0.25, z = Math.floor((seat.z + dz) * 2) / 2 + 0.25, i = G.nav.cellAt(x, z); if (i < 0 || !G.flood[i]) continue; const d = Math.hypot(x - seat.x, z - seat.z) + G.nav.cost[i] * 0.2; if (d > 0.5 && d < bs) { bs = d; best = { x, z }; } } return best;
  };
  G.standBy = standBy;
  const ORDER = { barista: [(e) => F.cook(e, (s) => DRINK_ST.has(s))], baker: [(e) => F.cook(e, (s) => !DRINK_ST.has(s)), F.stock], waiter: [F.serve, F.table, F.register, F.dish], host: [F.register, F.table, F.serve], cleaner: [F.dish, F.sweep], gardener: [F.garden] };
  const has = (role) => G.entities.staff.some((e) => e.role === role && !(e.rest > 0));
  const HELP = [F.serve, F.register, F.table, (e) => F.cook(e), F.dish, F.shelve, F.sweep];
  const findTask = (e) => {
    for (const f of ORDER[e.role] || []) { const t = f(e); if (t) return t; }
    for (const f of HELP) { if (f === HELP[3] && (e.role === 'cleaner' || e.role === 'gardener') && (has('barista') || has('baker'))) continue; if (f === HELP[4] && has('cleaner') && e.role !== 'cleaner' && G.dirtyCount() < 4) continue; const t = f(e); if (t) return { ...t, help: true }; } return null;
  };
  const drop = (e) => { if (e.task?.src?.job) e.task.src.job.claim = null; e.task = null; for (const h of e.held) G.stockDisplay(h); e.held = []; };
  const doTask = (e) => {
    const t = e.task, k = skill(e); let xp = 1;
    if (t.type === 'cook') { const st = G.world.stations.find((q) => q.uid === t.st.uid); if (st) { G.beginJob(st, t.recipe, G.staffScore(e, t.recipe), e.id); xp = 2; } }
    else if (t.type === 'order') { const p = t.party; if (p.queue || p.state === 'ordering') G.takeOrder(p, e.id); if (k.charm >= 4 && R() < 0.3) for (const c of p.m) c.waitMax *= 1.1; }
    else if (t.type === 'dish') G.clearDish(t.seat, e); else if (t.type === 'sweep') { const i = G.dirt.indexOf(t.dirt); if (i >= 0) G.dirt.splice(i, 1); }
    else if (t.type === 'garden') G.act[t.what](t.plot, G.s.flags['plot' + t.plot], e.id);
    else if (t.type === 'shelve') { if (t.stage !== 1) { if (G.s.jobs.includes(t.job)) e.held = G.takeFromJob(t.job, 3); if (!e.held.length) return end(e, 0); t.stage = 1; t.x = t.to.work.x; t.z = t.to.work.z; t.h = t.to.work.h; return go(e); } e.held = e.held.filter((h) => !G.stockDisplay(h)); e.held = []; }
    else if (t.type === 'serve') {
      if (!t.stage) { t.stage = 1; if (t.src.display) { for (const p of t.picks) { const s = G.takeDisplay(p.recipe); if (s) e.held.push(s); } } else for (const p of t.picks) { const j = t.src.job.recipe === p.recipe && G.s.jobs.includes(t.src.job) && t.src.job.count > 0 ? t.src.job : G.s.jobs.find((q) => q.state === 'ready' && q.recipe === p.recipe && dist(q.uid, t.src.job.uid) < 3.5); if (j) e.held.push(...G.takeFromJob(j, 1)); } if (t.src.job) t.src.job.claim = null; }
      else { const p = t.picks[t.at], i = e.held.findIndex((h) => h.recipe === p.recipe); if (i >= 0 && G.serveTo(p.c, e.held[i], e.id)) { e.held.splice(i, 1); xp = 2; } p.done = true; }
      const next = t.picks.findIndex((p) => !p.done && e.held.some((h) => h.recipe === p.recipe) && G.wantsOf(p.c, p.recipe));
      if (next >= 0) { t.at = next; const s = standBy(t.picks[next].c); t.key = 'c:' + t.picks[next].c.id; Object.assign(t, { x: s.x, z: s.z, h: null, face: t.picks[next].c, d: 0.35, anim: 'pickup' }); return go(e); }
      for (const h of e.held) { const o = G.entities.customers.find((c) => G.wantsOf(c, h.recipe) && c.sit); if (o) { t.picks.push({ c: o, recipe: h.recipe }); t.at = t.picks.length - 1; const s = standBy(o); Object.assign(t, { x: s.x, z: s.z, h: null, face: o, d: 0.35 }); return go(e); } }
      for (const h of e.held) G.stockDisplay(h); e.held = [];
    }
    end(e, xp);
  };
  const end = (e, xp) => { const st = G.s.staff[e.id]; if (e.task?.src?.job) e.task.src.job.claim = null; e.task = null; e.idleT = 0; if (st && xp) G.staffXp(e.id, xp * (e.help ? 0.5 : 1)); };
  const go = (e) => { const t = e.task; t.busy = 0; G.walk(e, t.x, t.z, () => { t.busy = t.d / (0.75 + skill(e).speed * 0.08 + skill(e).lv * 0.03) / G.mult('staffSpeed', { role: e.role }) * (t.help ? 1.25 : 1); t.at0 = true; }); t.at0 = false; };
  G.staffXp = (id, n) => { const st = G.s.staff[id]; if (!st) return; st.xp = (st.xp || 0) + n * G.mult('staffXp') * 0.5; st.level ||= 1; while (st.level < 10 && st.xp >= STAFF_XP[st.level + 1]) { st.level++; G.emit('staff:level', { id, level: st.level }); G.toast(`${STAFF[id].name} reached level ${st.level}`, 'staff', 'good'); G.stat('staffLevels'); G.statMax('staffLevel', st.level); } };
  G.clearDish = (seat, by) => { if (!seat.dish) return; seat.dish = null; G.stat('dishes'); G.emit('dish:clear', { x: seat.x, z: seat.z, by: by?.id || 'hero' }); };

  G.tickStaff = (dt) => {
    const ph = G.s.time.phase, working = ph === 'open' || ph === 'closing';
    G.entities.staff.forEach((e, i) => {
      const st = G.s.staff[e.id]; if (!st) return; const k = skill(e); e.role = st.role || STAFF[e.id].role; e.speed = WALK * 1.12 * (0.85 + k.speed * 0.07) * (0.85 + k.mood * 0.25) * G.mult('staffSpeed', { role: e.role });
      if (working) st.mood = clamp((st.mood ?? 0.8) - dt * 0.0012, 0.05, 1);
      const busy = G.entities.customers.length > 0 || (ph === 'prep' && e.role === 'gardener') || (working && e.role === 'gardener');
      if (e.rest > 0) { e.rest -= dt; st.mood = clamp(st.mood + dt * 0.03); if (!e.path) { e.bubble = { kind: 'zzz' }; G.setAnim(e, 'think'); } if (e.rest <= 0) e.bubble = null; }
      else if (e.task) { const t = e.task; t.age = (t.age || 0) + dt; if (t.age > 45) { drop(e); } else if (t.type === 'order' && !t.party.queue && t.party.state !== 'ordering') { end(e, 0); } else if (t.type === 'dish' && !t.seat.dish) end(e, 0); else if (t.at0) { const f = t.face || null, h = f ? Math.atan2(f.x - e.x, f.z - e.z) : t.h; if (h != null) e.heading += angDiff(e.heading, h) * Math.min(1, dt * 9); G.setAnim(e, t.anim); t.busy -= dt; if (t.busy <= 0) { t.at0 = false; doTask(e); } } else if (!e.path && !e.goal) go(e); }
      else {
        e.scan = (e.scan ?? i * 0.07) - dt; if (e.scan <= 0) { e.scan = 0.25 + R() * 0.1; if (busy || G.dirtyCount() || e.role === 'gardener') { const t = findTask(e); if (t) { e.task = t; e.bubble = null; go(e); } } }
        if (!e.task) { e.idleT += dt; if (working && st.mood < 0.3 && !G.entities.staff.some((o) => o.rest > 0)) { e.rest = 14; const c = G.nav.nearestFree(10.8, 1.6); G.walk(e, G.nav.px(c), G.nav.pz(c)); } else if (e.idleT > 2.5 && !e.path) { const h = homeSpot(i); if (Math.hypot(e.x - h.x, e.z - h.z) > 0.6) G.walk(e, h.x, h.z); else { if ((e.idleT % 14) > 11) G.setAnim(e, e.role === 'cleaner' ? 'wipe' : 'wave'); else G.setAnim(e, 'idle'); e.heading += angDiff(e.heading, 0.35 + Math.sin(e.idleT * 0.3 + i) * 0.7) * Math.min(1, dt * 2); } } else if (!e.path) G.setAnim(e, 'idle'); }
      }
      if (e.moving) G.setAnim(e, e.held.length ? 'carryWalk' : 'walk'); e.face = e.rest > 0 ? 'sleepy' : k.mood > 0.6 ? 'happy' : 'neutral'; G.moveAgent(e, dt);
    });
  };
  // ---- staff actions
  const act = G.act;
  act.hire = (id) => { const d = STAFF[id], s = G.s; if (!d) return G.no('Nobody by that name'); if (s.staff[id]?.hired) return G.no(`${d.name} already works here`); if (!G.staffAvailable(id)) return G.no(`${d.name} is not looking for work yet`); const n = Object.values(s.staff).filter((q) => q.hired).length; if (n >= G.staffSlots()) return G.no('No free place on the team yet'); const cost = d.hire ?? d.hireCost ?? 100; if (s.money < cost) return G.no('Not enough coins'); G.pay(-cost, 'hire'); s.staff[id] = { level: 1, xp: 0, mood: 0.9, ...s.staff[id], hired: true, role: s.staff[id]?.role || d.role }; G.refreshEffects(); G.syncStaff(); G.stat('hired'); G.count('hire', {}); G.emit('staff:hired', { id }); return G.ok(); };
  act.fire = (id) => { const st = G.s.staff[id]; if (!st?.hired) return G.no('Not on the team'); st.hired = false; G.refreshEffects(); G.syncStaff(); return G.ok(); };
  act.assign = (id, role) => { const st = G.s.staff[id]; if (!st?.hired) return G.no('Not on the team'); if (!ORDER[role]) return G.no('Unknown job'); st.role = role; const e = G.entities.staff.find((q) => q.id === id); if (e) { drop(e); G.stop(e); } return G.ok(); };
  G.trainCost = (id) => Math.round(60 * (G.s.staff[id]?.level || 1) ** 1.6); 
  act.trainStaff = (id) => { const st = G.s.staff[id]; if (!st?.hired) return G.no('Not on the team'); if (st.level >= 10) return G.no('There is nothing left to teach'); if (st.trained === G.s.time.day) return G.no('One lesson a day is plenty'); const c = G.trainCost(id); if (G.s.money < c) return G.no('Not enough coins'); G.pay(-c, 'train'); st.trained = G.s.time.day; st.mood = clamp((st.mood ?? 0.8) + 0.1); const need = STAFF_XP[st.level + 1] - STAFF_XP[st.level]; G.staffXp(id, (need * 0.8) / 0.5 / G.mult('staffXp')); return G.ok({ level: st.level }); };
  G.staffAvailable = (id) => { const u = STAFF[id]?.unlock; if (!u || G.s.staff[id]) return !!STAFF[id]; if (u.type === 'level') return G.s.level >= u.level; if (u.type === 'hearts') return (G.s.regulars[u.regular]?.hearts || 0) >= u.hearts; if (u.type === 'project') return G.projectDone(u.project || u.id); if (u.type === 'quest') return G.s.quests.done.includes(u.quest || u.id); return u.type === 'start'; };
  void ITEMS;
}
