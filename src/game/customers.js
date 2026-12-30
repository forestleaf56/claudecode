// Agents (movement, soft separation, sitting) and the full customer lifecycle.
import { DOOR, STREET_W, STREET_E } from '../core/layout.js';
import { ITEMS } from '../props/catalog.js';
import { RECIPES, TAGS } from '../data/recipes.js';
import { REGULARS } from '../data/regulars.js';
import { STAFF } from '../data/staff.js';
import { WEATHER } from '../data/events.js';
import { MOOD_LINES, REVIEWS } from '../data/dialogue.js';
import { ECO, MIN_PER_SEC, QUALITY, clamp } from './core.js';

const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const KNOWN = new Set([...Object.values(REGULARS), ...Object.values(STAFF)].flatMap((p) => p.name.split(' '))); // nobody who drops in shares a name with someone the player gets to know
export const NAMES = 'Ada Alder Anselm Bea Birch Bram Clem Cosmo Dora Edda Elm Emil Etta Fern Finn Flora Gil Greta Hal Hazel Ida Ines Ivo Jory June Kit Lark Leo Linnea Lotte Lune Mabel Marlow Milo Mira Nell Niko Oda Orla Otis Pearl Percy Petra Pia Quill Rafe Remy Rosa Rufus Sage Sol Tansy Theo Tilda Tove Una Vera Wilf Willa Yara Zeke'.split(' ').filter((n) => !KNOWN.has(n));
export const WALK = 1.35;

export function installCustomers(G) {
  let nid = 1; G.parties = []; G.queues = new Map(); G.dirt = []; G.spawn = null;
  const R = () => G.rand();

  // ------------------------------------------------------------------ movement
  G.agent = (o) => ({ id: 'e' + nid++, x: 0, z: 0, heading: 0, want: 0, anim: 'idle', face: 'neutral', held: [], bubble: null, sit: null, speed: WALK, path: null, wp: 0, cb: null, slide: null, vx: 0, vz: 0, stuck: 0, moving: false, animT: 0, ...o });
  G.walk = (e, x, z, cb = null) => {
    if (e.seat && !e.slide) G.standUp(e);
    const from = e.slide ? { x: e.slide.x1, z: e.slide.z1 } : e, p = G.nav.path(from.x, from.z, x, z); e.goal = { x, z }; e.cb = cb; e.stuck = 0; e.navV = G.nav.version;
    if (!p) { e.path = null; e.lost = (e.lost || 0) + 1; e.goalRetry = 0.8; return false; }
    e.path = p; e.wp = 0; e.lost = 0; e.nearT = 0; return true;
  };
  G.stop = (e) => { e.path = null; e.goal = null; e.cb = null; };
  G.arrived = (e, x, z, r = 0.3) => Math.hypot(e.x - x, e.z - z) < r;
  G.sitDown = (e, seat, cb) => { seat.who = e; e.seat = seat.key; e.slide = { x0: e.x, z0: e.z, x1: seat.x, z1: seat.z, h: seat.h, t: 0, d: 0.45, y1: seat.y, cb }; e.path = null; };
  G.standUp = (e, keepClaim) => {
    const seat = G.seatMap.get(e.seat); e.seat = null; e.sit = null; if (seat && seat.who === e && !keepClaim) seat.who = null; const to = seat?.ap || (() => { const c = G.nav.nearestFree(e.x, e.z); return { x: G.nav.px(c), z: G.nav.pz(c) }; })();
    e.slide = { x0: e.x, z0: e.z, x1: to.x, z1: to.z, h: null, t: 0, d: 0.4, y1: null };
  };
  G.seatLost = (e) => { if (e.slide?.h != null) e.slide = null; e.seat = null; e.sit = null; const c = G.nav.nearestFree(e.x, e.z); e.x = G.nav.px(c); e.z = G.nav.pz(c); if (e.onSeatLost) e.onSeatLost(); };
  G.setAnim = (e, a, hold = 0) => { if (e.animHold > 0 && !hold) return; if (e.anim !== a) { e.anim = a; e.animT = 0; } e.animHold = hold; };

  const turn = (e, h, k, dt) => { e.heading += angDiff(e.heading, h) * (1 - Math.exp(-k * dt)); };
  G.moveAgent = (e, dt) => {
    e.animT += dt; if (e.animHold > 0) e.animHold -= dt;
    if (e.slide) {
      const s = e.slide; s.t = Math.min(1, s.t + dt / s.d); const k = s.t * s.t * (3 - 2 * s.t); e.x = s.x0 + (s.x1 - s.x0) * k; e.z = s.z0 + (s.z1 - s.z0) * k; if (s.h !== null) turn(e, s.h, 9, dt); e.moving = s.h === null;
      if (s.t >= 1) { e.slide = null; if (s.h !== null) { e.heading = s.h; e.sit = { y: s.y1 }; e.moving = false; } s.cb?.(); } return;
    }
    if (e.goal && !e.path) { // could not find a way: try again, then give up gracefully
      if ((e.goalRetry -= dt) <= 0) { const g = e.goal, cb = e.cb; if (!G.walk(e, g.x, g.z, cb) && e.lost > 5) { const c = G.nav.nearestFree(DOOR.x, DOOR.z + 6); e.x = G.nav.px(c); e.z = G.nav.pz(c); e.warp = true; G.walk(e, g.x, g.z, cb); if (!e.path) { e.goal = null; e.lost = 0; cb?.(); } } } e.moving = false; return;
    }
    if (!e.path) { e.moving = false; return; }
    if (e.navV !== G.nav.version) { const g = e.goal, cb = e.cb; if (!G.nav.walkable(e.x, e.z)) { const c = G.nav.nearestFree(e.x, e.z); e.x = G.nav.px(c); e.z = G.nav.pz(c); } if (!G.walk(e, g.x, g.z, cb)) return; }
    let p = e.path[e.wp]; if (!p) return finish(e); let dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz); const last = e.wp === e.path.length - 1, sp = e.speed * (last && d < 0.5 ? 0.55 + d * 0.9 : 1), step = sp * dt;
    e.nearT = d < 0.5 ? (e.nearT || 0) + dt : 0; // someone may be standing on the very spot: separation then holds us a few centimetres off for ever, so a second close by counts as there
    if (last && e.nearT > 1.2) return finish(e);
    if (d <= Math.max(step, last ? 0.03 : 0.12) || e.nearT > 1.2) { e.nearT = 0; if (last) { e.x = p.x; e.z = p.z; return finish(e); } e.wp++; p = e.path[e.wp]; dx = p.x - e.x; dz = p.z - e.z; d = Math.hypot(dx, dz) || 1; }
    const ux = dx / d, uz = dz / d; e.vx += (ux - e.vx) * Math.min(1, dt * 10); e.vz += (uz - e.vz) * Math.min(1, dt * 10); const ox = e.x, oz = e.z;
    e.x += ux * step; e.z += uz * step; turn(e, Math.atan2(e.vx, e.vz), 10, dt); e.moving = true;
    e.stuck = Math.hypot(e.x - ox, e.z - oz) < step * 0.2 ? e.stuck + dt : 0;
  };
  const finish = (e) => { const cb = e.cb; e.path = null; e.goal = null; e.cb = null; e.moving = false; cb?.(); };
  /** Soft separation: walkers lean around each other, people standing make a little room. Nobody is ever blocked, so nobody can jam a corridor. */
  G.separate = (list, dt) => {
    const n = list.length; for (let i = 0; i < n; i++) { const a = list[i]; if (a.sit || a.slide) continue; let px = 0, pz = 0; const still = !a.path; if (still && a.kind === 'hero') continue; // the player stands where the player chose to
      for (let j = 0; j < n; j++) { const b = list[j]; if (i === j || b.sit || b.slide) continue; const dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz; if (d2 > (still ? 0.25 : 0.49)) continue; const d = Math.sqrt(d2) || 0.01, w = still ? (0.5 - d) / 0.5 : (0.7 - d) / 0.7; if (still) { const k = d > 0.02 ? 1 / d : 0; px += (k ? dx * k : i < j ? 1 : -1) * w; pz += (k ? dz * k : 0.3) * w; continue; } const s = (dx * a.vz - dz * a.vx) >= 0 ? 1 : -1; px += (dx / d) * w * 0.5 + a.vz * s * w * 0.9; pz += (dz / d) * w * 0.5 - a.vx * s * w * 0.9; }
      if (!px && !pz) continue; const l = Math.hypot(px, pz), m = Math.min(l, 1) * (still ? 0.9 : 1.4) * dt, nx = a.x + (px / l) * m, nz = a.z + (pz / l) * m, c0 = G.nav.cellAt(a.x, a.z), c1 = G.nav.cellAt(nx, nz);
      if (c0 === c1 || (c1 >= 0 && !G.nav.block[c1] && c0 >= 0 && ortho(c0, c1))) { a.x = nx; a.z = nz; }
    }
  };
  const ortho = (a, b) => { const dx = (b % 80) - (a % 80), dz = ((b / 80) | 0) - ((a / 80) | 0); return Math.abs(dx) <= 1 && Math.abs(dz) <= 1 && G.nav.passable(a, dx, dz); };

  // ------------------------------------------------------------------ demand
  const curve = (m) => 0.55 + 0.9 * Math.exp(-(((m - 540) / 55) ** 2)) + 1.0 * Math.exp(-(((m - 750) / 60) ** 2)) + 0.8 * Math.exp(-(((m - 940) / 60) ** 2)); // breakfast, lunch, tea time
  let area = 0; for (let m = 480; m < 1080; m += 10) area += curve(m) * 10;
  G.demand = (day = G.s.time.day, weather = G.s.time.weather) => {
    const s = G.s, wd = (day - 1) % 7, f = G.festivalOn(day), wm = WEATHER[weather]?.customers ?? { sunny: 1.05, cloudy: 1, rain: 0.88, storm: 0.7, snow: 0.85, fog: 0.92 }[weather] ?? 1;
    let d = ECO.customersPerDay(s.level, s.stars) * (typeof wm === 'number' ? wm : 1) * (wd === 5 ? 1.12 : wd === 6 ? 1.2 : 1) * (f ? (f.major ? 1.35 : 1.2) : 1) * (0.92 + 0.22 * (G.cozyNorm || 0)) * G.mult('customers');
    const onMenu = Object.values(s.recipes).filter((r) => r.onMenu).length; d *= clamp(0.55 + onMenu * 0.09, 0.55, 1.05);
    return Math.max(4, Math.min(d + (day === s.time.day ? s.today.extra || 0 : 0), 6 + (G.world?.seats.filter((q) => q.ok).length || 0) * 4.5)); // seats turn over about four times a day; takeaway covers the rest
  };
  G.beginService = () => {
    const s = G.s, reg = []; G.spawn = { acc: 0.9, regs: reg, passT: 3 }; const wd = (s.time.day - 1) % 7, rr = G.dayRand(s.time.day, 5);
    for (const id of G.metOrKnown()) { const r = REGULARS[id], h = r.schedule?.hours || [9, 16]; if (!G.visitsOn(id, s.time.day, wd)) continue; const from = Math.max(485, h[0] * 60), to = Math.min(1035, h[1] * 60); reg.push({ id, at: from + rr() * Math.max(10, to - from) * 0.8 }); }
    reg.sort((a, b) => a.at - b.at); const cap = 4 + Math.floor(s.level / 3); if (reg.length > cap) { const need = (q) => (G.chapterReady(q.id) ? -2 : 0) + rr(); reg.sort((a, b) => need(a) - need(b)); reg.length = cap; reg.sort((a, b) => a.at - b.at); }
  };
  G.visitsOn = (id, day, wd = (day - 1) % 7) => { const r = REGULARS[id], sc = r?.schedule; if (!r) return false; if (sc?.days?.length && !sc.days.includes(wd)) return false; if (sc?.seasons?.length && !sc.seasons.map((q) => (typeof q === 'string' ? ECO.SEASON_IDS.indexOf(q) : q)).includes(G.seasonOf(day))) return false; return sc?.days?.length ? true : G.dayRand(day, id.length + id.charCodeAt(0))() < 0.7; };

  const makeCustomer = (o) => G.agent({ kind: 'customer', name: NAMES[Math.floor(R() * NAMES.length)], look: null, lookSeed: Math.floor(R() * 1e9), tags: [TAGS[Math.floor(R() * TAGS.length)], TAGS[Math.floor(R() * TAGS.length)]], purse: 0.7 + R() * 0.6, patienceMul: 0.85 + R() * 0.4, wants: [], state: 'walk', speed: WALK * (0.9 + R() * 0.25), ...o });
  G.spawnParty = (n = 1, regular = null, near = false) => {
    const west = R() < 0.5, S = west ? STREET_W : STREET_E, dine = regular ? R() < 0.94 : n > 1 ? R() < 0.95 : R() < 0.76, p = { id: 'p' + nid++, m: [], mode: dine ? 'dine' : 'togo', state: 'arriving', t: 0, west, born: G.clock, spot: R() };
    const child = n >= 2 && R() < 0.35;
    for (let i = 0; i < n; i++) {
      const r = regular && i === 0 ? REGULARS[regular] : null; const e = r ? makeCustomer({ kind: 'regular', regular, name: r.name, look: r.look, tags: r.loves || [], dislikes: r.dislikes || [], purse: 1.2, patienceMul: 1.25 }) : makeCustomer({ body: child && i === n - 1 ? 'child' : null });
      e.x = S.x + (west ? -1 : 1) * i * 0.55; e.z = clamp(S.z + (R() - 0.5) * 1.6 + (i % 2 ? 0.5 : -0.2), 14.6, 17.6); e.heading = west ? Math.PI / 2 : -Math.PI / 2; e.party = p; p.m.push(e); G.entities.customers.push(e); e.want = 0;
      G.walk(e, DOOR.x + (i % 2 ? 0.35 : -0.3) * (n > 1 ? 1 : 0.4), DOOR.z - 0.65 - Math.floor(i / 2) * 0.3, () => { e.state = 'inside'; if (p.m.every((q) => q.state === 'inside' || q.gone)) decide(p); });
    }
    if (near) p.m.forEach((e, i) => { e.x = DOOR.x + (west ? -1 : 1) * (7 + i * 0.55); e.speed = WALK * 1.45; G.walk(e, e.goal.x, e.goal.z, e.cb); });
    G.parties.push(p); G.s.today.arrivals += n; return p;
  };

  // ------------------------------------------------------------------ choosing what to do
  const useQueue = () => G.world.queueLines.length > 0;
  const findSeats = (n) => {
    const free = G.world.seats.filter((q) => q.ok && !q.who && !(q.dish?.dirty)); if (free.length < n) return null; let best = null, bs = -1e9; const tries = Math.min(free.length, 14);
    for (let k = 0; k < tries; k++) { const a = free[Math.floor(R() * free.length)], near = free.filter((q) => q !== a).map((q) => ({ q, d: Math.hypot(q.x - a.x, q.z - a.z) + (q.table && q.table === a.table ? -2 : 0) })).sort((u, v) => u.d - v.d).slice(0, n - 1); if (near.length < n - 1 || near.some((o) => o.d > 3.2)) continue;
      let sc = (a.table ? 3 : 0) + a.comfy * 0.12 + R() * 1.5 - near.reduce((t, o) => t + o.d, 0); if (n === 1 && G.world.seats.some((q) => q.table && q.table === a.table && q.who)) sc -= 2; if (sc > bs) { bs = sc; best = [a, ...near.map((o) => o.q)]; } }
    return best;
  };
  const decide = (p) => {
    if (G.s.time.phase === 'closing' && G.s.time.minutes > G.closeAt() + 6) return leave(p, 'closed'); const lead = p.m[0];
    if (!p.greeted) { p.greeted = true; p.m.forEach((e) => G.emit('customer:enter', { entity: e })); if (lead.regular) { G.meet(lead.regular); lead.bubble = { kind: 'heart' }; G.setAnim(lead, 'wave', 1.2); lead.face = 'happy'; } else if (R() < 0.3) say(lead, 'greet'); }
    if (!G.menuAvailable().length) { p.m.forEach((e) => { e.face = 'sad'; }); return leave(p, 'soldout'); }
    if (p.mode === 'dine') {
      const seats = findSeats(p.m.length);
      if (!seats) { if (p.m.length === 1 && R() < 0.4 && useQueue()) { p.mode = 'togo'; return joinQueue(p); } const waiting = G.parties.filter((q) => q.state === 'waitSeat').length; if (waiting >= 2 + G.eff('queue') / 2) return leave(p, 'full'); if (p.state !== 'waitSeat') { p.state = 'waitSeat'; p.t = 0; p.m.forEach((e, i) => { G.walk(e, 4.3 - (waiting * 0.9) - i * 0.3, 8.4 - (i % 2) * 0.45, () => { e.want = 0; }); }); } return; }
      p.state = 'seating'; p.t = 0; p.toRegister = !p.first && useQueue() && p.m.length <= 2 && R() < 0.45; seats.forEach((q, i) => { q.who = p.m[i]; });
      p.m.forEach((e, i) => goSeat(e, seats[i], p.toRegister && i === 0)); if (p.toRegister) joinQueue(p, true); return;
    }
    if (useQueue()) joinQueue(p); else { p.mode = 'dine'; decide(p); }
  };
  const goSeat = (e, seat, later) => {
    e.claim = seat.key; if (later) return; e.state = 'toSeat';
    G.walk(e, seat.ap.x, seat.ap.z, () => { const st = G.seatMap.get(e.claim); if (!st || !st.ok) return e.onSeatLost(); G.sitDown(e, st, () => seated(e)); });
    e.onSeatLost = () => { const s2 = findSeats(1); if (s2) { s2[0].who = e; goSeat(e, s2[0]); } else { leaveOne(e, 'full'); } };
  };
  const seated = (e) => { e.state = e.wants.length ? 'waiting' : 'seated'; e.t = 0; G.setAnim(e, 'sit'); const p = e.party; if (!p.toRegister && p.state === 'seating' && p.m.every((q) => q.sit || q.gone)) { p.state = 'ordering'; p.t = 0; p.wait = patienceFor(p, 80); p.m.forEach((q) => { q.bubble = { kind: 'order', patience: 1 }; q.state = 'ordering'; }); } };
  const GENTLE = { 1: { wait: 2.8, parties: 2 }, 2: { wait: 2, parties: 3 }, 3: { wait: 1.5, parties: 4 }, 4: { wait: 1.35, parties: 5 }, 5: { wait: 1.2, parties: 6 } }; // the first days forgive a slow novice: long patience, and guests only come as fast as they are served. It ends in steps, so the first festival is not a cliff
  const patienceFor = (p, base) => base * (p.m[0].patienceMul || 1) * G.mult('patience') * (0.9 + 0.35 * G.cozyNorm) * (G.s.settings.assist ? 1.7 : 1) * (GENTLE[G.s.time.day]?.wait || 1);

  // ------------------------------------------------------------------ register queue
  const joinQueue = (p) => {
    const lines = G.world.queueLines; let best = lines[0], bl = 99; for (const l of lines) { const n = (G.queues.get(l.reg.uid) || []).length; if (n < bl) { bl = n; best = l; } }
    if (p.mode === 'togo' && bl >= 5 + G.eff('queue')) return leave(p, 'full'); const uid = best.reg.uid, q = G.queues.get(uid) || []; G.queues.set(uid, q); q.push(p); p.queue = uid; p.qState = 'line'; if (p.mode === 'togo') p.state = 'queue'; p.qt = 0; p.wait = patienceFor(p, 85); p.m[0].state = 'queue'; p.slot = -1;
  };
  const tickQueues = (dt) => {
    for (const [uid, q] of G.queues) { const line = G.world.queueLines.find((l) => l.reg.uid === uid); if (!line) { for (const p of q) { p.queue = null; if (p.mode === 'togo') { p.mode = 'dine'; decide(p); } else { p.toRegister = false; sitLead(p); } } G.queues.delete(uid); continue; }
      q.forEach((p, i) => {
        const lead = p.m[0], last = line.slots.length - 1, s = line.slots[Math.min(i, last)] || line.reg; /* a queue can outgrow its standing places: the rest share the last one */ if (p.slot !== i || p.navV !== G.nav.version) { p.slot = i; p.navV = G.nav.version; p.m.forEach((e, k) => { if (k === 0) G.walk(e, s.x, s.z, () => { p.atSlot = i; e.want = 1; }); else if (p.mode === 'togo') { const t = line.slots[Math.min(i + 1, last)] || s; G.walk(e, t.x + 0.35, t.z + 0.2); } }); }
        if (!lead.path && !lead.slide) { const f = i === 0 || i > last ? line.reg : line.slots[i - 1]; const h = Math.atan2(f.x - lead.x, f.z - lead.z); lead.heading += angDiff(lead.heading, h) * Math.min(1, dt * 6); }
        p.qt += dt * (i === 0 ? 1 : 0.55); const left = clamp(1 - p.qt / p.wait); if (i === 0 && !lead.path) lead.bubble = { kind: 'order', patience: left }; else if (lead.bubble?.kind === 'order') lead.bubble = null;
      });
      for (const p of [...q]) if (p.qt > p.wait) { if (p.mode === 'togo') leave(p, 'slow'); else { q.splice(q.indexOf(p), 1); p.queue = null; p.toRegister = false; sitLead(p); } } // dine-in guests simply sit down and order at the table
    }
  };
  const sitLead = (p) => {
    const e = p.m[0]; e.bubble = null; if (e.state === 'leaving' || e.gone) return; let seat = G.seatMap.get(e.claim); if (!seat?.ok || (seat.who && seat.who !== e)) seat = findSeats(1)?.[0];
    if (seat) { seat.who = e; goSeat(e, seat); } else leaveOne(e, 'full');
  };

  // ------------------------------------------------------------------ ordering
  G.menuAvailable = () => { const out = []; for (const [id, r] of Object.entries(G.s.recipes)) if (r.known && r.onMenu && G.canServe(id)) out.push(id); return out; };
  const pick = (e, menu, taken) => {
    const s = G.s, likes = WEATHER[s.time.weather]?.likes || [], cold = s.time.season === 3 || s.time.weather === 'snow', hot = s.time.season === 1, fav = e.regular && REGULARS[e.regular]?.favorite; let tot = 0;
    const w = menu.map((id) => { const r = RECIPES[id], m = s.recipes[id], tags = r.tags || []; let k = 1; for (const t of tags) { if (e.tags.includes(t)) k += 1.6; if (e.dislikes?.includes(t)) k *= 0.25; if (likes.includes(t)) k += 0.6; } if (r.cat === 'cold' || tags.includes('cold')) k *= hot ? 1.6 : cold ? 0.45 : 1; if (r.season === s.time.season) k += 1; if (id === fav) k += 6; k *= 1 + (m.stars || 0) * 0.08; k *= 0.8 + (r.tier || 1) * 0.09; if (taken[id]) k *= 0.45; k *= clamp(1.35 - (r.price / (14 + s.level * 1.4)) / e.purse, 0.25, 1.2); tot += k; return k; });
    let x = R() * tot; for (let i = 0; i < menu.length; i++) if ((x -= w[i]) <= 0) return menu[i]; return menu[menu.length - 1];
  };
  const DRINK = { coffee: 1, tea: 1, cold: 1 };
  G.takeOrder = (p, by) => {
    const menu = G.menuAvailable(); if (!menu.length) { leave(p, 'soldout'); return false; } const taken = {};
    const slow = (e, r) => { e.wants.push({ recipe: r, got: null }); taken[r] = (taken[r] || 0) + 1; };
    for (const e of p.m) {
      if (e.gone || e.state === 'leaving') continue; e.wants = []; const a = pick(e, menu, taken); slow(e, a);
      if (R() < 0.16 + Math.min(0.32, G.s.level * 0.03) && G.s.level > 1) { const other = menu.filter((id) => !!DRINK[RECIPES[id].cat] !== !!DRINK[RECIPES[a].cat]); if (other.length) slow(e, pick(e, other, taken)); }
      e.waitT = 0; e.waitMax = patienceFor(p, 95) + e.wants.reduce((t, q) => t + (RECIPES[q.recipe].time || 6), 0) * 1.4 + p.m.length * 9; e.state = e.sit ? 'waiting' : 'waiting'; e.face = 'happy'; G.setAnim(e, e.sit ? 'sitTalk' : 'point', 0.9);
      e.bubble = { kind: 'wait', recipe: a, patience: 1 }; G.emit('customer:order', { entity: e, recipe: a });
    }
    p.state = 'waiting'; p.t = 0; if (p.queue) { const q = G.queues.get(p.queue); q?.splice(q.indexOf(p), 1); p.queue = null; if (p.mode === 'dine') sitLead(p); else p.m.forEach((e, i) => { const s = pickupSpot(p, i); G.walk(e, s.x, s.z); }); }
    G.emit('order:taken', { entity: p.m[0], by }); return true;
  };
  const pickupSpot = (p, i) => {
    const l = G.world.queueLines[0], f = l ? l.reg.front : { x: 5, z: 6 }, used = G.entities.customers; let best = f, bs = -1e9;
    for (let dx = -3; dx <= 3; dx += 0.5) for (let dz = 0; dz <= 3; dz += 0.5) { const x = Math.floor((f.x + dx) * 2) / 2 + 0.25, z = Math.floor((f.z + dz) * 2) / 2 + 0.25, c = G.nav.cellAt(x, z); if (c < 0 || !G.flood[c] || z > 8.4) continue; const dq = l ? Math.min(...l.slots.map((s) => Math.hypot(s.x - x, s.z - z))) : 1; if (dq < 0.55) continue; let sc = -Math.hypot(dx, dz) * 0.6 - G.nav.cost[c]; for (const o of used) if (!o.sit) { const g = o.goal || o, d = Math.hypot(g.x - x, g.z - z); if (d < 0.7) sc -= 5; } if (G.world.seats.some((q) => q.ap && Math.hypot(q.ap.x - x, q.ap.z - z) < 0.3)) sc -= 2; if (sc > bs) { bs = sc; best = { x, z }; } }
    return best;
  };

  // ------------------------------------------------------------------ being served
  G.wantsOf = (e, recipe) => (e.state === 'waiting' && !e.gone ? e.wants.find((w) => !w.got && w.recipe === recipe) : null);
  G.serveTo = (e, serve, by) => {
    const w = G.wantsOf(e, serve.recipe); if (!w) return false; w.got = serve; w.left = 1; e.idleT = 0; const r = RECIPES[serve.recipe], s = G.s, left = clamp(1 - e.waitT / e.waitMax); e.speedScore = Math.max(e.speedScore ?? 0, 0) * 0.5 + left * (e.speedScore === undefined ? 1 : 0.5);
    const seat = G.seatMap.get(e.seat); if (seat) { seat.dish = { serves: [...(seat.dish?.dirty ? [] : seat.dish?.serves || []), w], dirty: false }; } else if (e.held.length < 2) e.held.push(serve);
    e.face = QUALITY[serve.quality] > 0.7 ? 'joy' : 'happy'; e.bubble = { kind: QUALITY[serve.quality] > 0.7 ? 'heart' : 'happy' }; e.bubbleT = 1.2; if (R() < 0.35) say(e, serve.quality === 'perfect' ? 'perfect' : 'delicious');
    s.today.served++; s.today.recipes[serve.recipe] = (s.today.recipes[serve.recipe] || 0) + 1; G.stat('served'); if (serve.quality === 'perfect') { s.today.perfect++; G.stat('perfect'); }
    if (by === 'hero') G.stat('heroServed'); G.addMastery(serve.recipe, serve.quality === 'perfect' ? 2 : 1); const q = { perfect: 1.4, great: 1.15, good: 1, ok: 0.7 }[serve.quality]; G.addXp(ECO.xpForServe(r.tier || 1) * q, e.x, e.z);
    G.count('serve', { recipe: serve.recipe, tags: r.tags, cat: r.cat, regular: e.regular }); if (serve.quality === 'perfect') G.count('perfect', { recipe: serve.recipe, tags: r.tags, cat: r.cat });
    if (by === 'hero') G.thanksT = 1.3; G.emit('customer:served', { entity: e, serve, by }); if (e.wants.every((x) => x.got)) { e.state = 'eating'; e.t = 0; if (!e.seat) { e.t = 0; } } return true;
  };
  const EAT = 12;
  const rate = (e) => {
    const s = G.s; let q = 0, match = 0, n = 0; for (const w of e.wants) if (w.got) { n++; q += QUALITY[w.got.quality]; const tags = RECIPES[w.recipe].tags || []; if (tags.some((t) => e.tags.includes(t))) match++; }
    q /= n || 1; match /= n || 1; const sp = e.speedScore ?? 0.5, dirt = Math.min(0.4, G.dirt.length * 0.05), miss = e.wants.length - n;
    return clamp(1.75 + q * 1.55 + sp * 0.95 + G.cozyNorm * 0.95 + match * 0.35 - dirt - miss * 0.8 + (R() - 0.5) * 0.3, 1, 5);
  };
  const finishMeal = (e) => {
    const s = G.s, got = e.wants.filter((w) => w.got); e.paid = true; const stars = rate(e); let price = 0; for (const w of got) price += G.price(w.recipe) * (w.got.fresh === false ? 0.85 : 1);
    if (got.length) {
      const tipRate = clamp((stars - 2.9) * 0.12, 0, 0.26) * (0.8 + G.cozyNorm * 0.5) * G.mult('tips') * (e.purse > 1.1 ? 1.25 : 1), tip = Math.round(price * tipRate + (R() < 0.3 && stars > 4 ? 1 : 0)); G.pay(price, 'sale', e.x, e.z); if (tip > 0) G.pay(tip, 'tip', e.x, e.z);
      e.bubble = { kind: 'pay', amount: Math.round(price) + tip }; e.bubbleT = 1.6; G.review(e, stars, got[0].recipe); if (stars >= 4.6 && R() < 0.02 * G.mult('gemChance')) { G.gems(1); G.toast(`${e.name} left a tuft of thistledown`, 'gem', 'good'); }
      if (e.regular) G.regularServed(e, got, stars); G.count('customer', {}); G.stat('customers');
    }
    e.face = stars > 4 ? 'joy' : stars > 3 ? 'happy' : 'neutral';
  };
  G.review = (e, stars, recipe) => {
    const s = G.s; s.today.ratings.push(+stars.toFixed(2)); s.stars = clamp(s.stars + (stars - s.stars) * (s.today.ratings.length < 400 ? 0.022 : 0.01), 0, 5); G.statMax('stars', s.stars);
    if (R() < 0.22 || stars < 2.5) { const n = Math.round(stars), pool = REVIEWS.filter((q) => q.stars === n && (q.about !== 'cat' || s.pets.some((p) => p.kind === 'cat')) && (q.about !== 'garden' || s.zones.garden)); if (pool.length) { const t = pool[Math.floor(R() * pool.length)].text.replaceAll('{cafe}', s.cafe.name).replaceAll('{recipe}', RECIPES[recipe]?.name || 'coffee').replaceAll('{hero}', s.hero.name); const rv = { day: s.time.day, name: e.name, stars: n, text: t }; s.reviews.unshift(rv); s.reviews.length = Math.min(s.reviews.length, 24); G.emit('review', { review: rv }); } }
  };

  // ------------------------------------------------------------------ leaving
  const release = (e) => { for (const k of [e.claim, e.seat]) { const st = G.seatMap.get(k); if (st && st.who === e) st.who = null; } e.claim = null; };
  const s0 = () => G.s.time;
  const leaveOne = (e, why) => {
    if (e.state === 'leaving') return; const p = e.party, seat = G.seatMap.get(e.seat); e.state = 'leaving'; e.why = why; e.onSeatLost = null;
    if (seat?.dish) { seat.dish.dirty = true; seat.dish.t = 0; if (e.wants.some((w) => w.got) && R() < 0.28 / G.mult('cleanliness') && G.dirt.length < 12) G.dirt.push({ id: 'd' + nid++, x: seat.ap.x + (R() - 0.5) * 0.4, z: seat.ap.z + (R() - 0.5) * 0.4, t: 0 }); }
    const T = G.s.today, why1 = { slow: 'lostSlow', full: p.mode === 'dine' && G.world.seats.filter((q) => q.ok && !q.who && q.dish?.dirty).length >= p.m.length ? 'lostDirty' : 'lostSeat', soldout: 'lostSold' }[why]; if (why1) T[why1] = (T[why1] || 0) + 1; if (why === 'slow') { G.s.today.lost++; G.stat('lost'); e.face = 'sad'; e.bubble = { kind: 'angry' }; e.bubbleT = 2.5; G.review(e, (GENTLE[s0().day] ? 2.9 : 1.9) + R() * 0.6, e.wants[0]?.recipe); if (e.regular) G.addPoints(e.regular, ECO.HEART_GAINS.waitedTooLong || 0); G.emit('customer:angry', { entity: e }); } else if (why === 'soldout' || why === 'full') { G.s.today.lost++; e.bubble = { kind: why === 'full' ? 'full' : 'soldout' }; e.bubbleT = 2.2; } else if (why === 'done' && R() < 0.25) { say(e, 'goodbye'); G.setAnim(e, 'wave', 0.9); }
    release(e); const west = R() < 0.5; const go = () => G.walk(e, west ? STREET_W.x : STREET_E.x, 15.2 + R() * 1.8, () => { e.gone = true; });
    if (e.sit || e.seat) { G.standUp(e); } go(); G.emit('customer:leave', { entity: e, why, happy: why === 'done' });
  };
  const leave = (p, why) => { if (p.queue) { const q = G.queues.get(p.queue); q?.splice(q.indexOf(p), 1); p.queue = null; } p.state = 'leaving'; p.m.forEach((e) => leaveOne(e, why)); };
  G.leaveParty = leave;
  const say = (e, mood) => { const l = MOOD_LINES[mood]; if (l?.length) { e.say = l[Math.floor(R() * l.length)].replaceAll('{recipe}', RECIPES[e.wants[0]?.recipe]?.name || '').replaceAll('{cafe}', G.s.cafe.name).replaceAll('{hero}', G.s.hero.name); e.bubble = { kind: 'chat', text: e.say }; e.bubbleT = 2.6; } };

  // ------------------------------------------------------------------ per frame
  G.tickCustomers = (dt) => {
    const s = G.s, list = G.entities.customers, open = s.time.phase === 'open';
    if (open && G.spawn) {
      const sp = G.spawn, m = s.time.minutes, wait = G.parties.filter((p) => p.state === 'waitSeat').length; sp.acc += (G.demand() * curve(m) / area) * MIN_PER_SEC * dt * (wait > 2 ? 0.4 : 1);
      const gentle = GENTLE[s.time.day], busy = G.parties.filter((p) => p.state !== 'leaving' && p.m.some((e) => e.state !== 'eating' && e.state !== 'leaving')).length, room = !gentle || G.world.seats.filter((q) => q.ok && !q.who && !q.dish?.dirty).length - G.parties.reduce((n, p) => n + (p.state === 'arriving' || p.state === 'waitSeat' ? p.m.length : 0), 0) >= Math.max(2, sp.next || 1), full = gentle && (busy >= gentle.parties || !room && !(sp.still > 26)); /* nobody clears up? Then one party comes in all the same and waits by the door, so the day never just stops */ if (full) sp.acc = Math.min(sp.acc, 1);
      if (!sp.begun) { sp.begun = true; if (s.time.day === 1) { const i = sp.regs.findIndex((q) => q.id === 'maud'); if (i >= 0) sp.regs.splice(i, 1); const p = G.spawnParty(1, REGULARS.maud ? 'maud' : undefined, true); p.mode = 'dine'; p.first = true; sp.acc = 0; } }
      sp.quiet = busy ? 0 : (sp.quiet || 0) + dt; sp.still = G.parties.some((p) => p.state === 'arriving' || p.state === 'waitSeat') ? 0 : (sp.still || 0) + dt; if (sp.quiet > (gentle ? 3 : 7)) { sp.quiet = 0; sp.acc = Math.max(sp.acc, 1); sp.next = 1; } // no dead air
      while (!full && sp.regs.length && sp.regs[0].at <= m) { const q = sp.regs.shift(); G.spawnParty(1, q.id, !!gentle); sp.acc -= 0.6; }
      if (sp.acc >= 1 && !full) { const cap = Math.max(1, ...groupCap()), r = R(), n = Math.min(cap, Math.ceil(sp.acc), r < 0.56 ? 1 : r < 0.85 ? 2 : r < 0.95 ? 3 : 4); sp.next ??= n; if (sp.acc >= sp.next) { sp.acc -= sp.next; G.spawnParty(sp.next, undefined, !!gentle); sp.next = Math.min(cap, r < 0.56 ? 1 : r < 0.85 ? 2 : r < 0.95 ? 3 : 4); } }
    }
    tickQueues(dt);
    for (const p of G.parties) {
      p.t += dt;
      if (p.state === 'waitSeat') { if ((p.retry = (p.retry || 0) + dt) > 0.7) { p.retry = 0; if (p.t > 26 * (GENTLE[s.time.day]?.wait || 1) || (!open && p.t > 8)) leave(p, 'full'); else decide(p); } }
      else if (p.state === 'ordering') { const left = clamp(1 - p.t / p.wait); for (const e of p.m) if (e.bubble?.kind === 'order') e.bubble.patience = left; if (left <= 0) leave(p, 'slow'); }
      else if ((p.state === 'seating' || p.state === 'arriving') && p.t > 90) leave(p, 'full');
    }
    for (const e of list) {
      if (e.bubbleT > 0 && (e.bubbleT -= dt) <= 0) { e.bubble = e.state === 'waiting' ? { kind: 'wait' } : e.state === 'ordering' ? { kind: 'order', patience: 1 } : e.state === 'eating' ? { kind: 'eat' } : null; }
      if (e.state === 'waiting') {
        e.waitT += dt; const nx = e.wants.find((w) => !w.got), left = clamp(1 - e.waitT / e.waitMax); if (!(e.bubbleT > 0)) { if (!e.bubble || e.bubble.kind !== 'wait') e.bubble = { kind: 'wait' }; e.bubble.recipe = nx?.recipe; e.bubble.patience = left; } if (left < 0.3) e.face = left < 0.12 ? 'angry' : 'sad';
        for (const w of e.wants) if (w.got && w.left > 0.35 && e.seat) w.left -= dt / 26;
        if (left <= 0) { if (e.wants.some((w) => w.got)) { e.wants = e.wants.filter((w) => w.got); e.speedScore = 0.05; e.state = 'eating'; e.t = 0; } else { leaveOne(e, 'slow'); } }
      } else if (e.state === 'eating') {
        e.t += dt; const seat = G.seatMap.get(e.seat), dur = e.dur || (e.dur = (EAT + R() * 7) * (0.7 + e.wants.length * 0.4)); if (!(e.bubbleT > 0)) e.bubble = e.t < dur - 2 ? { kind: 'eat', patience: 1 - e.t / dur } : null;
        if (!seat && !e.seat) { if (e.t > 0.8 && !e.paid) { finishMeal(e); leaveOne(e, 'done'); } } // takeaway
        else { const all = 1 - e.t / dur; for (const w of e.wants) if (w.got) w.left = Math.min(w.left, clamp(all * 1.15)); if (e.t > dur && !e.paid) { finishMeal(e); e.t = dur; e.after = 1.5 + R() * 3; G.setAnim(e, 'sitTalk', 1); } else if (e.paid && (e.after -= dt) <= 0) { const p = e.party; if (p.m.every((q) => q.gone || q.state === 'leaving' || q.paid) || e.after < -14) leaveOne(e, 'done'); } }
      }
      animate(e, dt); G.moveAgent(e, dt);
      if (e.state !== 'leaving' && (e.age = (e.age || 0) + dt) > 420) leaveOne(e, 'late'); if (e.state === 'leaving' && (e.outT = (e.outT || 0) + dt) > 70) e.gone = true; // absolute safety net
    }
    for (let i = list.length - 1; i >= 0; i--) if (list[i].gone) { release(list[i]); G.emit('customer:gone', { entity: list[i] }); list.splice(i, 1); }
    for (let i = G.parties.length - 1; i >= 0; i--) if (G.parties[i].m.every((e) => e.gone || e.state === 'leaving')) G.parties.splice(i, 1);
  };
  const groupCap = () => { const c = {}; for (const q of G.world.seats) if (q.ok) c[q.table || q.uid] = (c[q.table || q.uid] || 0) + 1; const v = Object.values(c), tot = v.reduce((a, b) => a + b, 0); return [Math.min(4, Math.max(1, ...v, tot >= 6 ? 2 : 1))]; };
  const animate = (e) => {
    if (e.moving) { G.setAnim(e, e.held.length ? 'carryWalk' : 'walk'); return; } if (!e.sit) { G.setAnim(e, e.held.length ? 'carry' : e.state === 'waiting' && ((e.animT | 0) % 9 > 6) ? 'think' : 'idle'); return; }
    if (e.state === 'eating' && !e.paid) { const w = e.wants[Math.floor(e.t / 5) % e.wants.length], drink = w && DRINK[RECIPES[w.recipe].cat]; G.setAnim(e, (e.t % 7) > 5 && e.party.m.length > 1 ? 'sitTalk' : drink ? 'sitDrink' : 'sitEat'); return; }
    if (e.animT > (e.poseT || 4)) { const o = e.party.m.length > 1 ? ['sitTalk', 'sit', 'sitTalk'] : ['sit', 'sitRead', 'sit']; G.setAnim(e, o[Math.floor(R() * o.length)]); e.animT = 0; e.poseT = 3 + R() * 4; }
  };
  G.closingRush = (hard) => { for (const p of [...G.parties]) { if (['arriving', 'waitSeat'].includes(p.state)) leave(p, 'closed'); else if (hard && ['queue', 'seating', 'ordering', 'waiting'].includes(p.state)) p.m.forEach((e) => { if (e.state === 'eating' || e.state === 'leaving') return; if (e.wants.some((w) => w.got)) { e.wants = e.wants.filter((w) => w.got); e.state = 'eating'; e.t = 0; } else { if (p.queue) { const q = G.queues.get(p.queue); q?.splice(q.indexOf(p), 1); p.queue = null; } leaveOne(e, 'late'); } }); } };
  G.clearCustomers = () => { for (const e of G.entities.customers) { release(e); G.emit('customer:gone', { entity: e }); } G.entities.customers.length = 0; G.parties.length = 0; G.queues.clear(); G.dirt.length = 0; };

  // ------------------------------------------------------------------ passers-by: the street is alive all day
  G.tickPassers = (dt) => {
    const list = G.entities.passers; G.passT = (G.passT ?? 2) - dt; const night = G.s.time.phase === 'evening';
    if (G.passT <= 0 && list.length < (night ? 2 : 4)) { G.passT = (night ? 16 : 7) + R() * 9; const w = R() < 0.5, a = w ? STREET_W : STREET_E, b = w ? STREET_E : STREET_W, e = G.agent({ kind: 'passer', name: NAMES[Math.floor(R() * NAMES.length)], lookSeed: Math.floor(R() * 1e9), speed: 1 + R() * 0.4, held: [] }); e.x = a.x; e.z = 15 + R() * 2.4; e.heading = w ? 1.57 : -1.57; list.push(e); G.walk(e, b.x, 15 + R() * 2.4, () => { e.gone = true; }); }
    for (let i = list.length - 1; i >= 0; i--) { const e = list[i]; G.setAnim(e, e.moving ? 'walk' : 'idle'); G.moveAgent(e, dt); if (e.gone || (e.age = (e.age || 0) + dt) > 120) { G.emit('customer:gone', { entity: e }); list.splice(i, 1); } }
  };
  G.dirtyCount = () => G.world.seats.reduce((n, q) => n + (q.dish?.dirty ? 1 : 0), 0);
  void ITEMS;
}
