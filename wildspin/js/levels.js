import { rng } from './util.js';

export const WORLDS = [
  { name: 'Jungle Shores', theme: 'jungle', color: '#4ad04a' },
  { name: 'Sunstone Ruins', theme: 'desert', color: '#f2b24a' },
  { name: 'Frostpeak Glacier', theme: 'ice', color: '#7ac8ff' },
  { name: 'Magma Foundry', theme: 'lava', color: '#ff6a2a' },
];

export const LEVELS = [
  { id: '1-1', w: 0, name: 'Coconut Cove', segs: 26, d: 0.0, give: 'djump', giveAt: 0.22 },
  { id: '1-2', w: 0, name: 'Canopy Climb', segs: 32, d: 0.15, give: 'boomerang', giveAt: 0.08 },
  { id: '1-3', w: 0, name: 'Tiki Tumble', segs: 36, d: 0.25 },
  { id: '1-B', w: 0, name: "King Pincher's Beach", boss: 'crab' },
  { id: '2-1', w: 1, name: 'Dune Dash', segs: 34, d: 0.3, give: 'slam', giveAt: 0.06 },
  { id: '2-2', w: 1, name: 'Sunstone Temple', segs: 38, d: 0.4 },
  { id: '2-3', w: 1, name: 'Scorching Sands', segs: 40, d: 0.48 },
  { id: '2-B', w: 1, name: "Scarabus' Tomb", boss: 'scarab' },
  { id: '3-1', w: 2, name: 'Frosty Footpath', segs: 38, d: 0.5, give: 'glide', giveAt: 0.06 },
  { id: '3-2', w: 2, name: 'Icicle Ridge', segs: 42, d: 0.6 },
  { id: '3-3', w: 2, name: 'Avalanche Alley', segs: 44, d: 0.68 },
  { id: '3-B', w: 2, name: "Brrrutus' Den", boss: 'walrus' },
  { id: '4-1', w: 3, name: 'Cinder Steps', segs: 42, d: 0.72 },
  { id: '4-2', w: 3, name: 'Foundry Floor', segs: 46, d: 0.82 },
  { id: '4-3', w: 3, name: 'Molten Core', segs: 50, d: 0.92 },
  { id: '4-B', w: 3, name: "Dr. Vexley's Fortress", boss: 'mech' },
];
LEVELS.forEach((l, i) => { l.index = i; l.theme = WORLDS[l.w].theme; });

export const ABILITY_ORDER = ['djump', 'boomerang', 'slam', 'glide'];
export const ABILITY_INFO = {
  djump: { name: 'Double Jump', desc: 'Press Jump again in mid-air!' },
  boomerang: { name: 'Boomerang', desc: 'Throw it to hit enemies, crates and grab apples from afar.' },
  slam: { name: 'Ground Slam', desc: 'Press Slam in mid-air to smash steel crates and enemies.' },
  glide: { name: 'Spin Glide', desc: 'Hold Spin in mid-air to glide over wide gaps.' },
};

/** Abilities guaranteed to be owned when playing a given point of a level. */
function abilitiesFor(levelIdx) {
  const set = new Set();
  for (const l of LEVELS) if (l.give && l.index < levelIdx) set.add(l.give);
  return set;
}
/** Everything handed out up to and including a world (remixes unlock after the world boss). */
export function abilitiesUpToWorld(w) {
  const set = new Set();
  for (const l of LEVELS) if (l.give && l.w <= w) set.add(l.give);
  return set;
}

const ENEMY_SETS = {
  jungle: ['crab', 'hedgehog', 'parrot'], desert: ['scorpion', 'cactus', 'vulture'],
  ice: ['penguin', 'urchin', 'owl'], lava: ['robot', 'magma', 'drone'],
};

/**
 * Streaming level generator. Each call appends segments to the current chunk; take() returns
 * the chunk and starts a new one. Used for classic levels, Night Remixes and the endless Wild Run.
 */
export function makeGen({ seed, d: d0, ab, theme, startX = -14, startY = 0 }) {
  const r = rng(seed);
  let x = startX, gy = startY, d = d0, last = '';
  let lv;
  const reset = () => { lv = { solids: [], movers: [], fallers: [], crates: [], apples: [], enemies: [], spikes: [], hazards: [], springs: [], pickups: [], decor: [], x0: x }; };
  reset();
  const th = theme;
  const [W, SP, FL] = ENEMY_SETS[th];
  const S = (x0, y0, w, h, kind = 'ground', extra = {}) => lv.solids.push({ x: x0, y: y0, w, h, kind, ...extra });
  const ground = (x0, w, y = gy) => { S(x0, y - 14, w, 14, 'ground'); lv.decor.push({ x0, x1: x0 + w, y }); };
  const apple = (ax, ay) => lv.apples.push({ x: ax, y: ay });
  const appleLine = (x0, x1, y, n) => { for (let i = 0; i < n; i++) apple(x0 + ((x1 - x0) * (i + 0.5)) / n, y); };
  const appleArc = (x0, x1, y, h, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; apple(x0 + (x1 - x0) * t, y + Math.sin(t * Math.PI) * h); } };
  const crate = (cx, cy, t = 'basic') => lv.crates.push({ x: cx, y: cy, t });
  const enemy = (t, ex, ey, x0, x1, extra = {}) => lv.enemies.push({ t, x: ex, y: ey, x0, x1, ...extra });
  const caps = () => {
    const dj = ab.has('djump');
    return { gap: dj ? 3.2 + d * 2.6 : 2.4 + d * 1.2, step: dj ? 2.2 + d * 1.2 : 1.6, dj };
  };
  const pool = () => {
    const p = ['gap', 'gap', 'steps', 'crates', 'enemy', 'spiky', 'mover', 'spikes', 'bridge', 'pillars', 'flyer', 'crates', 'enemy', 'fallers', 'lift', 'spring', 'bonusUp'];
    if (d >= 0.15) p.push('spitter', 'boomcrates');
    if (d >= 0.25) p.push('frog', 'mover', 'timed');
    if (d >= 0.4) p.push('volt', 'timed', 'fallers');
    if (th === 'ice') p.push('slide', 'slide');
    if (th === 'lava') p.push('timed', 'timed');
    if (ab.has('slam')) p.push('steel');
    if (ab.has('glide')) p.push('glideGap');
    return p;
  };

  function segment(force) {
    const pl = pool();
    let seg = force;
    if (!seg) { do { seg = r.pick(pl); } while (seg === last && r() < 0.8); }
    last = seg;
    const c = caps();
    switch (seg) {
      case 'gap': {
        const w = 6 + r.int(0, 6); ground(x, w); if (r() < 0.4) appleLine(x + 1, x + w - 1, gy + 0.9, Math.floor(w / 2));
        if (r() < 0.25) decorCrates(x + 2 + r() * (w - 4));
        x += w;
        const gw = Math.max(1.6, c.gap * (0.65 + r() * 0.35));
        const dy = r() < 0.5 ? 0 : Math.round((r() - 0.4) * c.step * 1.2 * 2) / 2;
        appleArc(x - 0.5, x + gw + 0.5, Math.max(gy, gy + dy) + 1.2, 1.6, 5);
        x += gw; gy = Math.max(-1, Math.min(6, gy + dy));
        break;
      }
      case 'steps': {
        const n = r.int(2, 4); const up = r() < 0.6 || gy < 0.5;
        for (let i = 0; i < n; i++) {
          const w = 3 + r.int(0, 3); ground(x, w); apple(x + w / 2, gy + 1);
          x += w; gy = Math.max(-1, Math.min(7, gy + (up ? 1 : -1) * (0.8 + r() * Math.min(1.2, c.step - 0.8))));
          gy = Math.round(gy * 2) / 2;
        }
        ground(x, 3); x += 3;
        break;
      }
      case 'crates': {
        const w = 12; ground(x, w);
        const cx = x + 3 + r() * 3; const n = r.int(2, 5);
        for (let i = 0; i < n; i++) {
          const col = i % 3, row = Math.floor(i / 3);
          const t = r() < 0.12 ? 'power' : r() < 0.08 + d * 0.05 ? 'life' : r() < 0.25 ? 'q' : r() < 0.12 && d > 0.1 ? 'bounce' : 'basic';
          crate(cx + col, gy + row, t);
        }
        if (r() < 0.4) crate(cx + 1, gy + 1, 'basic');
        appleLine(x + w - 4, x + w - 1, gy + 0.9, 3);
        x += w; break;
      }
      case 'boomcrates': {
        const w = 12; ground(x, w);
        crate(x + 4, gy, 'boom'); crate(x + 5, gy, 'basic'); crate(x + 5, gy + 1, 'basic'); crate(x + 6, gy, 'q');
        if (r() < 0.5) crate(x + 9, gy, 'boom');
        x += w; break;
      }
      case 'volt': {
        const w = 14; ground(x, w);
        const n = r.int(1, 3);
        for (let i = 0; i < n; i++) crate(x + 4 + i * 3.5, gy, 'volt');
        appleArc(x + 3, x + 4 + n * 3.5, gy + 1.5, 1.5, 6);
        x += w; break;
      }
      case 'steel': {
        const w = 10; ground(x, w);
        crate(x + 4, gy, 'steel'); if (r() < 0.6) crate(x + 6, gy, 'steel');
        apple(x + 4, gy + 3); apple(x + 6, gy + 3);
        x += w; break;
      }
      case 'enemy': {
        const w = 12 + r.int(0, 6); ground(x, w);
        enemy(W, x + w * 0.6, gy, x + 2, x + w - 2, { speed: 1.4 + d * 1.6 });
        if (d > 0.3 && r() < 0.5) enemy(W, x + w * 0.3, gy, x + 1.5, x + w * 0.5, { speed: 1.4 + d * 1.6 });
        appleLine(x + 2, x + w - 2, gy + 0.9, 4);
        x += w; break;
      }
      case 'spiky': {
        const w = 12; ground(x, w);
        enemy(SP, x + 6, gy, x + 3, x + 9, { speed: 0.9 + d });
        appleArc(x + 3, x + 9, gy + 1.2, 2.2, 5);
        x += w; break;
      }
      case 'frog': {
        const w = 14; ground(x, w);
        enemy('frog', x + 7, gy, x + 3, x + 11, { speed: 2 });
        appleLine(x + 2, x + 12, gy + 0.9, 4);
        x += w; break;
      }
      case 'flyer': {
        const w = 6 + r.int(0, 4); ground(x, w); x += w;
        const gw = c.gap * 0.8; x += gw;
        ground(x, 6);
        enemy(FL, x - gw / 2, gy + 2.6 + r(), x - gw / 2 - 2, x - gw / 2 + 2, { speed: 1.5, fly: true });
        appleArc(x - gw - 0.5, x + 0.5, gy + 1, 1.2, 4);
        x += 6; break;
      }
      case 'spitter': {
        const w = 14; ground(x, w);
        const hx = x + 9; S(hx - 1.5, gy, 3, 1.5, 'stone');
        enemy('spitter', hx, gy + 1.5, hx, hx, { rate: 2.6 - d });
        appleLine(x + 1, x + 6, gy + 0.9, 3);
        x += w; break;
      }
      case 'mover': {
        ground(x, 4); x += 4;
        const pw = 8 + r.int(0, 6) + d * 4; const a = x, b = x + pw;
        lv.movers.push({ x: (a + b) / 2, y: gy, w: 3, h: 0.5, ax: (pw - 3) / 2, ay: 0, period: 3 + pw * 0.15 - d, phase: r() * 6, kind: 'wood' });
        appleLine(a + 1, b - 1, gy + 1, Math.floor(pw / 1.5));
        if (r() < 0.3 + d * 0.4) enemy(FL, (a + b) / 2, gy + 3, a + 1, b - 1, { speed: 2, fly: true });
        x = b; ground(x, 6); x += 6; break;
      }
      case 'lift': {
        ground(x, 6); x += 6;
        const top = gy + Math.min(5.5, c.step + 2.6);
        lv.movers.push({ x: x + 1.5, y: (gy + top) / 2 - 0.2, w: 2.8, h: 0.5, ax: 0, ay: (top - gy) / 2 + 0.25, period: 4.5, phase: 0, kind: 'metal' });
        x += 3;
        ground(x, 8, top); gy = top; appleLine(x + 1, x + 7, gy + 0.9, 4);
        if (r() < 0.5) crate(x + 5, gy, 'q');
        x += 8; break;
      }
      case 'spring': {
        ground(x, 7); lv.springs.push({ x: x + 4, y: gy });
        const wallTop = gy + (c.dj ? 4.5 : 4.0);
        x += 7;
        S(x, wallTop - 14, 9, 14, 'ground'); lv.decor.push({ x0: x, x1: x + 9, y: wallTop });
        appleLine(x - 3, x, gy + 3.5, 3);
        appleLine(x + 1, x + 8, wallTop + 0.9, 4);
        gy = wallTop; x += 9;
        break;
      }
      case 'spikes': {
        const w = 12; ground(x, w);
        const sw = 1 + r.int(1, 2) + (d > 0.5 ? 1 : 0);
        lv.spikes.push({ x: x + 5, y: gy, w: sw });
        appleArc(x + 4, x + 6 + sw, gy + 1, 2, 5);
        x += w; break;
      }
      case 'timed': {
        const w = 16; ground(x, w);
        const kind = th === 'lava' ? 'jet' : th === 'ice' ? 'icicle' : 'stake';
        for (let i = 0; i < 2 + (d > 0.6 ? 1 : 0); i++) lv.hazards.push({ t: kind, x: x + 4 + i * 4, y: gy, w: 1.6, period: 2.6, phase: i * 0.9, top: gy + 7 });
        appleLine(x + 3, x + 14, gy + 0.9, 6);
        x += w; break;
      }
      case 'bridge': {
        ground(x, 4); x += 4;
        const bw = 10 + r.int(0, 8);
        for (let bx = 0; bx < bw; bx += 1.25) {
          if (d > 0.4 && r() < 0.15 && bx > 2 && bx < bw - 3) { bx += 1.0; continue; }
          S(x + bx, gy - 0.35, 1.05, 0.35, 'plank', { oneway: true });
        }
        lv.decor.push({ bridge: true, x0: x, x1: x + bw, y: gy });
        if (r() < 0.6) enemy(W, x + bw / 2, gy, x + 1, x + bw - 1, { speed: 1.2 + d });
        appleLine(x + 1, x + bw - 1, gy + 0.9, 5);
        x += bw; ground(x, 5); x += 5; break;
      }
      case 'pillars': {
        ground(x, 4); x += 4;
        const n = r.int(3, 5);
        for (let i = 0; i < n; i++) {
          x += 1.6 + r() * (c.gap * 0.55);
          const h = gy + (r() - 0.5) * 1.5;
          S(x, h - 14, 1.6, 14, 'stone'); apple(x + 0.8, h + 1);
          x += 1.6;
        }
        x += 1.6 + r() * 1.2; ground(x, 5); x += 5; break;
      }
      case 'fallers': {
        ground(x, 4); x += 4;
        const n = r.int(3, 5);
        for (let i = 0; i < n; i++) { x += 1.3 + r() * 1.2; lv.fallers.push({ x, y: gy, w: 2.2 }); apple(x + 1.1, gy + 1); x += 2.2; }
        x += 1.5; ground(x, 5); x += 5; break;
      }
      case 'slide': {
        const w = 18; ground(x, w); S(x, gy - 0.02, w, 0.02, 'iceSheet');
        enemy(W, x + 12, gy, x + 3, x + w - 2, { speed: 2.5 });
        appleLine(x + 1, x + w - 1, gy + 0.9, 7);
        x += w; break;
      }
      case 'glideGap': {
        ground(x, 6); x += 6;
        const gw = 7 + r() * 2;
        appleLine(x, x + gw, gy + 2.5, 7);
        x += gw; ground(x, 6); x += 6; break;
      }
      case 'bonusUp': segBonus(false); break;
    }
  }

  function segBonus(withGem) {
    // a lower main path plus an elevated bonus route with crates and maybe the hidden gem
    const w = 22; ground(x, w);
    const by = gy + (caps().dj ? 4.2 : 3.6);
    lv.springs.push({ x: x + 3, y: gy });
    S(x + 5, by - 0.5, 10, 0.5, 'plank', { oneway: true });
    lv.decor.push({ bridge: true, x0: x + 5, x1: x + 15, y: by, floating: true });
    for (let i = 0; i < 3; i++) crate(x + 8 + i, by, r() < 0.3 ? 'q' : 'basic');
    appleLine(x + 5.5, x + 7.5, by + 0.9, 3);
    if (withGem) lv.pickups.push({ t: 'gem', x: x + 13.5, y: by + 1.2 });
    else crate(x + 13, by, r() < 0.5 ? 'life' : 'power');
    enemy(W, x + 12, gy, x + 6, x + 18, { speed: 1.4 + d });
    appleLine(x + 16, x + 21, gy + 0.9, 3);
    x += w;
  }

  function decorCrates(cx) { crate(cx, gy, r() < 0.3 ? 'q' : 'basic'); }

  return {
    r, ab,
    get x() { return x; }, get gy() { return gy; },
    setD(v) { d = v; },
    segment,
    bonus: segBonus,
    runway(w = 30) { ground(x, w); appleLine(x + 18, x + 26, gy + 0.9, 5); x += w; },
    checkpoint() { ground(x, 10); crate(x + 5, gy, 'check'); appleLine(x + 1, x + 4, gy + 0.9, 3); x += 10; },
    ability(t) { ground(x, 14); lv.pickups.push({ t, x: x + 7, y: gy + 1.2 }); appleArc(x + 3, x + 11, gy + 1, 1.5, 6); x += 14; ab.add(t); },
    finale() {
      ground(x, 24); appleLine(x + 2, x + 8, gy + 0.9, 5);
      const goal = { x: x + 14, y: gy }, end = x + 24;
      S(x + 24, gy - 14, 3, 30, 'stone');
      x += 24;
      return { goal, end };
    },
    take() { const out = lv; out.x1 = x; reset(); return out; },
  };
}

export function buildLevel(idx, remix = false) {
  const L = LEVELS[idx];
  if (L.boss) return buildBossArena(L, remix);
  const ab = remix ? abilitiesUpToWorld(L.w) : abilitiesFor(idx);
  const d = remix ? Math.min(1, L.d + 0.3) : L.d;
  const g = makeGen({ seed: 1000 + idx * 7919 + (remix ? 50000 : 0), d, ab, theme: L.theme });
  g.runway(30);
  const total = L.segs + (remix ? 6 : 0);
  const cps = new Set([0.2, 0.4, 0.6, 0.8].map((f) => Math.floor(total * f)));
  const gemAt = Math.floor(total * (0.45 + g.r() * 0.3));
  let gave = remix || !L.give;
  for (let si = 0; si < total; si++) {
    if (!gave && si >= Math.floor(total * L.giveAt)) { g.ability(L.give); gave = true; continue; }
    if (cps.has(si)) { g.checkpoint(); continue; }
    if (si === gemAt) { g.bonus(true); continue; }
    g.segment();
  }
  const { goal, end } = g.finale();
  const lv = g.take();
  return { ...lv, meta: L, remix, start: { x: 0, y: 0 }, goal, end, killY: -5, pitY: -2.6 };
}

/** Endless Wild Run: returns the generator plus its opening chunk. */
export function startEndless(theme, seed, ab) {
  const g = makeGen({ seed, d: 0.08, ab: new Set(ab), theme });
  g.runway(30);
  for (let i = 0; i < 4; i++) g.segment();
  g.checkpoint();
  const lv = g.take();
  return { gen: g, lv: { ...lv, meta: { id: 'RUN', name: 'Wild Run', w: WORLD_OF[theme], theme }, start: { x: 0, y: 0 }, goal: null, end: g.x, killY: -5, pitY: -2.6, endless: true } };
}
export function endlessChunk(g, dist) {
  g.setD(Math.min(1, 0.08 + dist / 3500));
  for (let i = 0; i < 7; i++) g.segment();
  g.checkpoint();
  return g.take();
}
const WORLD_OF = { jungle: 0, desert: 1, ice: 2, lava: 3 };

function buildBossArena(L, remix = false) {
  const lv = {
    meta: L, solids: [], movers: [], fallers: [], crates: [], apples: [], enemies: [], spikes: [], hazards: [], springs: [], pickups: [], decor: [],
    start: { x: 4, y: 0 }, goal: null, killY: -5, pitY: -2.6, boss: L.boss, remix, arena: { x0: 0, x1: 36 },
  };
  const S = (x, y, w, h, kind = 'ground', extra = {}) => lv.solids.push({ x, y, w, h, kind, ...extra });
  S(-14, -14, 64, 14, 'ground'); lv.decor.push({ x0: -14, x1: 50, y: 0, arena: true });
  S(-3, 0, 3, 16, 'stone'); S(36, 0, 3, 16, 'stone');
  if (L.boss === 'mech') {
    // floating side platforms to dodge lasers
    S(5, 3.6, 4, 0.5, 'metalPlat', { oneway: true }); S(27, 3.6, 4, 0.5, 'metalPlat', { oneway: true });
    lv.decor.push({ bridge: true, x0: 5, x1: 9, y: 3.6, floating: true }, { bridge: true, x0: 27, x1: 31, y: 3.6, floating: true });
  }
  if (L.boss === 'scarab') {
    S(10, 3.2, 3, 0.5, 'plank', { oneway: true }); S(23, 3.2, 3, 0.5, 'plank', { oneway: true });
    lv.decor.push({ bridge: true, x0: 10, x1: 13, y: 3.2, floating: true }, { bridge: true, x0: 23, x1: 26, y: 3.2, floating: true });
  }
  lv.crates.push({ x: 1.5, y: 0, t: 'power' });
  for (let i = 0; i < 5; i++) lv.apples.push({ x: 6 + i, y: 1 });
  lv.end = 36;
  return lv;
}

/** Time Trial medal targets in seconds (gold / silver / bronze). */
const targetCache = {};
export function trialTargets(idx) {
  if (targetCache[idx]) return targetCache[idx];
  const lv = buildLevel(idx);
  const par = lv.end / 6.4 + lv.movers.length * 1.6 + lv.hazards.length * 0.6 + lv.fallers.length * 0.2;
  const gold = Math.ceil(par);
  return (targetCache[idx] = { gold, silver: Math.ceil(gold * 1.25), bronze: Math.ceil(gold * 1.6) });
}
export function medalFor(idx, t) {
  const T = trialTargets(idx);
  return t <= T.gold ? 'gold' : t <= T.silver ? 'silver' : t <= T.bronze ? 'bronze' : null;
}
