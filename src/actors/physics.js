// Footing and collision shared by every actor: terrain, decks, colliders and the camera's line of sight.
import { WATER_LEVEL } from '../world/heightfield.js';
const CELL = 8, key = (i, j) => (i + 4096) * 8192 + (j + 4096);
export function makePhysics(ctx) {
  return ctx.actorPhysics ??= (() => {
    const { ground } = ctx, grid = new Map(), people = []; let count = -1, stampN = 0; const tmp = { x: 0, z: 0 };
    function index() {
      const all = ctx.colliders ?? []; if (all.length === count) return; count = all.length; grid.clear(); people.length = 0;
      for (const c of all) { c.top = 0; if (c.kind === 'person') { people.push(c); continue; } const r = (c.r ?? Math.hypot(c.hx, c.hz)) + 1; for (let i = Math.floor((c.x - r) / CELL); i <= Math.floor((c.x + r) / CELL); i++) for (let j = Math.floor((c.z - r) / CELL); j <= Math.floor((c.z + r) / CELL); j++) { const k = key(i, j); (grid.get(k) ?? grid.set(k, []).get(k)).push(c); } c.top = (c.y ?? ground.heightAt(c.x, c.z)) + (c.h ?? (c.r ? 2.2 : 4.5)); c.cos = Math.cos(c.yaw ?? 0); c.sin = Math.sin(c.yaw ?? 0); c.stamp = 0; }
    }
    // Decks run from y0 to y1 along local +X, turned like an Object3D's rotation.y. One more than STEP above the feet is overhead, not underfoot.
    const STEP = .6; function deckAt(x, z, feet = 1e9) { let best = -1e9; const all = ctx.decks; if (!all) return best; for (const d of all) { const dx = x - d.x, dz = z - d.z, R = d.hx + d.hz + .1; if (dx > R || dx < -R || dz > R || dz < -R) continue; const c = Math.cos(d.yaw), s = Math.sin(d.yaw), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) > d.hx + .05 || Math.abs(v) > d.hz + .05) continue; const y = d.y0 + (d.y1 - d.y0) * (u / d.hx * .5 + .5); if (y > best && y <= feet + STEP) best = y; } return best; }
    const P = {
      ground, deckAt, dirty() { count = -1; },
      /** Standing height at a point for someone whose feet are at `feet`: the higher of the ground and any deck in reach. */
      height(x, z, feet) { const g = ground.heightAt(x, z), d = deckAt(x, z, feet); return d > g ? d : g; },
      onDeck: (x, z, feet) => deckAt(x, z, feet) > ground.heightAt(x, z),
      /** Water depth over the walker's footing; nobody standing on a deck is in the water. */
      depth(x, z, feet) { const g = ground.heightAt(x, z); if (deckAt(x, z, feet) > g) return 0; const w = P.water(x, z); return w === null ? 0 : Math.max(0, w - g); },
      normal(x, z, out, feet) { return deckAt(x, z, feet) > ground.heightAt(x, z) ? out.set(0, 1, 0) : ground.normalAt(x, z, out); },
      water: (x, z) => ctx.waterHeightAt ? ctx.waterHeightAt(x, z) : (ground.heightAt(x, z) < WATER_LEVEL ? WATER_LEVEL : null),
      surface(x, z, feet) {
        if (ctx.under) return ctx.under.surface(x, z); const g = ground.heightAt(x, z), d = deckAt(x, z, feet); if (d > g) return 'wood'; const w = P.water(x, z); if (w !== null && w - g > .06) return 'water';
        if (ground.slopeAt(x, z) > .75) return 'stone'; if (ground.roadAt(x, z) > .45 || ground.villageAt(x, z) > .6) return 'dirt'; return ground.wetAt(x, z) > .55 ? 'mud' : 'grass';
      },
      near(x, z) { index(); return grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); },
      /** Slide a circle out of every solid it overlaps. Returns true when something was touched. */
      collide(p, r, feet = p.y, skip = null) {
        const list = P.near(p.x, p.z); let hit = ctx.under ? ctx.under.push(p, r, feet) : false;
        for (const c of people) { if (c === skip) continue; const dx = p.x - c.x, dz = p.z - c.z, R = c.r + r, d2 = dx * dx + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) || 1e-4; p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; hit = true; } }
        if (!list) return hit;
        for (let pass = 0; pass < 2; pass++) for (const c of list) {
          if (feet > c.top - .25 || c === skip) continue; const dx = p.x - c.x, dz = p.z - c.z;
          if (c.r !== undefined) { const R = c.r + r, d2 = dx * dx + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) || 1e-4; p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; hit = true; } continue; }
          const u = dx * c.cos - dz * c.sin, v = dx * c.sin + dz * c.cos, cu = Math.max(-c.hx, Math.min(c.hx, u)), cv = Math.max(-c.hz, Math.min(c.hz, v)); let du = u - cu, dv = v - cv; const d2 = du * du + dv * dv; if (d2 >= r * r) continue; hit = true;
          if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; du = u + du * k; dv = v + dv * k; } else { const pu = c.hx + r - Math.abs(u), pv = c.hz + r - Math.abs(v); du = pu < pv ? Math.sign(u || 1) * (c.hx + r) : u; dv = pu < pv ? v : Math.sign(v || 1) * (c.hz + r); }
          p.x = c.x + du * c.cos + dv * c.sin; p.z = c.z - du * c.sin + dv * c.cos;
        }
        return hit;
      },
      /** Free distance along a ray, for the camera arm. */
      clear(o, d, len, pad = .22) {
        index(); const n = Math.ceil(len / .22);
        for (let i = 2; i <= n; i++) {
          const t = len * i / n, x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < P.height(x, z, y) + pad || ctx.under?.inside(x, y, z, pad)) return len * (i - 1) / n;
          const list = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!list) continue;
          for (const c of list) { if (y > c.top || c.kind === 'tree' && c.r < .3) continue; const dx = x - c.x, dz = z - c.z; if (c.r !== undefined) { if (dx * dx + dz * dz < (c.r + pad) ** 2) return len * (i - 1) / n; } else if (Math.abs(dx * c.cos - dz * c.sin) < c.hx + pad && Math.abs(dx * c.sin + dz * c.cos) < c.hz + pad) return len * (i - 1) / n; }
        }
        return len;
      },
    };
    return P;
  })();
}
