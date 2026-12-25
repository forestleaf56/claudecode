// Navigation: 0.5 m walk grid with edge walls, cached A*, line-of-sight smoothing, and circle collision for the hero.
import { ZONES } from '../core/layout.js';

export const CELL = 0.5, X0 = -11, Z0 = 0, NX = 80, NZ = 37; // x -11..29, z 0..18.5
const idx = (cx, cz) => cz * NX + cx;
const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]];

export class Nav {
  constructor() {
    this.block = new Uint8Array(NX * NZ); this.cost = new Float32Array(NX * NZ); this.version = 0; this.solids = []; this.cache = new Map();
    this.wallE = new Uint8Array(NX * NZ); this.wallS = new Uint8Array(NX * NZ); // wall on the east / south edge of a cell
    this.g = new Float32Array(NX * NZ); this.from = new Int32Array(NX * NZ); this.mark = new Uint32Array(NX * NZ); this.stamp = 1;
    this.heapF = new Float32Array(NX * NZ * 4); this.heapN = new Int32Array(NX * NZ * 4);
  }
  cx(x) { return Math.floor((x - X0) / CELL); }
  cz(z) { return Math.floor((z - Z0) / CELL); }
  px(i) { return X0 + ((i % NX) + 0.5) * CELL; }
  pz(i) { return Z0 + (Math.floor(i / NX) + 0.5) * CELL; }
  cellAt(x, z) { const a = this.cx(x), b = this.cz(z); return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : idx(a, b); }
  walkable(x, z) { const i = this.cellAt(x, z); return i >= 0 && !this.block[i]; }

  /** zones: {hall:true,...}; boxes: [{x0,x1,z0,z1}] blocked floor rectangles (furniture). */
  build(zones, boxes) {
    const { block, cost, wallE, wallS } = this; wallE.fill(0); wallS.fill(0); const solids = [];
    for (let cz = 0; cz < NZ; cz++) for (let cx = 0; cx < NX; cx++) {
      const x = X0 + (cx + 0.5) * CELL, z = Z0 + (cz + 0.5) * CELL, i = idx(cx, cz); let open = false;
      if (z > 14) { open = z < 18.2 && x > -10.5 && x < 28.5; cost[i] = z < 15 || z > 17.4 ? 1.4 : 1; } // people prefer the middle of the street
      else if (x > 0 && x < 18) {
        cost[i] = 1;
        if (z < 9) open = x < 12 || !!zones.conservatory; else open = x < 12 ? !!zones.terrace || (x > 5 && x < 7) : !!zones.garden;
      }
      block[i] = open ? 0 : 1;
    }
    const vWall = (x, za, zb, gaps) => { // wall along z at x
      const c = this.cx(x - 0.01); for (let z = za + 0.25; z < zb; z += CELL) if (!gaps.some((g) => z > g[0] && z < g[1])) wallE[idx(c, this.cz(z))] = 1;
      this.seg(solids, gaps, za, zb, (a, b) => ({ x0: x - 0.12, x1: x + 0.12, z0: a, z1: b }));
    };
    const hWall = (z, xa, xb, gaps) => {
      const c = this.cz(z - 0.01); for (let x = xa + 0.25; x < xb; x += CELL) if (!gaps.some((g) => x > g[0] && x < g[1])) wallS[idx(this.cx(x), c)] = 1;
      this.seg(solids, gaps, xa, xb, (a, b) => ({ x0: a, x1: b, z0: z - 0.12, z1: z + 0.12 }));
    };
    hWall(9, 0, 12, [[5, 7]]); hWall(9, 12, 18, zones.conservatory && zones.garden ? [[14, 16]] : []);
    vWall(12, 0, 9, zones.conservatory ? [[3, 6]] : []); vWall(12, 9, 14, zones.terrace && zones.garden ? [[11, 12]] : []);
    hWall(14, 0, 12, [[5, 7]]); hWall(14, 12, 18, zones.garden ? [[14.5, 15.5]] : []);
    if (!zones.terrace) { vWall(5, 9, 14, []); vWall(7, 9, 14, []); }
    // outer shell and street kerbs
    solids.push({ x0: -20, x1: 0.02, z0: -2, z1: 14 }, { x0: -20, x1: 30, z0: -2, z1: 0.02 }, { x0: 17.98, x1: 40, z0: -2, z1: 14 }, { x0: -20, x1: 40, z0: 18.2, z1: 20 }, { x0: -20, x1: -9.6, z0: 13, z1: 20 }, { x0: 27.6, x1: 40, z0: 13, z1: 20 });
    for (const b of boxes) {
      solids.push({ x0: b.x0 + 0.1, x1: b.x1 - 0.1, z0: b.z0 + 0.1, z1: b.z1 - 0.1 });
      for (let cz = this.cz(b.z0 + 0.05); cz <= this.cz(b.z1 - 0.05); cz++) for (let cx = this.cx(b.x0 + 0.05); cx <= this.cx(b.x1 - 0.05); cx++) if (cx >= 0 && cz >= 0 && cx < NX && cz < NZ) block[idx(cx, cz)] = 1;
    }
    // hugging furniture costs a little: paths keep a natural distance when there is room
    for (let i = 0; i < NX * NZ; i++) { if (block[i]) continue; const x = i % NX; if ((x > 0 && block[i - 1]) || (x < NX - 1 && block[i + 1]) || (i >= NX && block[i - NX]) || (i < NX * (NZ - 1) && block[i + NX])) cost[i] += 0.5; }
    this.solids = solids; this.cache.clear(); this.version++;
  }
  seg(out, gaps, a, b, make) { let s = a; for (const g of gaps) { if (g[0] > s) out.push(make(s, g[0])); s = g[1]; } if (s < b) out.push(make(s, b)); }

  /** can one step between orthogonally / diagonally adjacent cells */
  passable(i, dx, dz) {
    const x = i % NX, z = (i / NX) | 0, nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ) return false;
    const j = idx(nx, nz); if (this.block[j]) return false;
    if (dx && dz) { // no corner cutting
      const a = idx(nx, z), b = idx(x, nz); if (this.block[a] || this.block[b]) return false;
      return this.edge(x, z, dx, 0) && this.edge(x, z, 0, dz) && this.edge(nx, z, 0, dz) && this.edge(x, nz, dx, 0);
    }
    return this.edge(x, z, dx, dz);
  }
  edge(x, z, dx, dz) {
    if (dx > 0) return !this.wallE[idx(x, z)]; if (dx < 0) return !this.wallE[idx(x - 1, z)];
    if (dz > 0) return !this.wallS[idx(x, z)]; return !this.wallS[idx(x, z - 1)];
  }
  nearestFree(x, z, maxR = 6) {
    const c = this.cellAt(Math.min(28.4, Math.max(-10.4, x)), Math.min(18.1, Math.max(0.1, z))); if (c >= 0 && !this.block[c]) return c;
    let best = -1, bd = 1e9; const cx = this.cx(x), cz = this.cz(z);
    for (let r = 1; r <= maxR && best < 0; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const a = cx + dx, b = cz + dz; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
      const i = idx(a, b); if (this.block[i]) continue; const d = Math.hypot(this.px(i) - x, this.pz(i) - z); if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  /** -> array of {x,z} waypoints (excluding start) or null. The last point is the exact goal when it is on free floor. */
  path(x, z, gx, gz) {
    const s = this.nearestFree(x, z), t = this.nearestFree(gx, gz); if (s < 0 || t < 0) return null;
    const key = s * 4096 + t; let cells = this.cache.get(key);
    if (cells === undefined) { cells = this.astar(s, t); if (this.cache.size > 1500) this.cache.clear(); this.cache.set(key, cells); }
    if (!cells) return null;
    const out = cells.map((i) => ({ x: this.px(i), z: this.pz(i) }));
    if (this.walkable(gx, gz)) { if (out.length) out[out.length - 1] = { x: gx, z: gz }; else out.push({ x: gx, z: gz }); } else if (!out.length) out.push({ x: this.px(t), z: this.pz(t) });
    return out;
  }
  reachable(x, z, gx, gz) { const a = this.nearestFree(x, z), b = this.nearestFree(gx, gz, 1); return a >= 0 && b >= 0 && (a === b || !!this.astar(a, b)); }
  /** Flood fill of all cells reachable from a point -> Uint8Array */
  flood(x, z) {
    const seen = new Uint8Array(NX * NZ), s = this.nearestFree(x, z); if (s < 0) return seen; const q = [s]; seen[s] = 1;
    for (let k = 0; k < q.length; k++) for (let d = 0; d < 4; d++) if (this.passable(q[k], D8[d][0], D8[d][1])) { const j = q[k] + D8[d][0] + D8[d][1] * NX; if (!seen[j]) { seen[j] = 1; q.push(j); } }
    return seen;
  }
  astar(s, t) {
    if (s === t) return []; const { g, from, mark, heapF, heapN, cost } = this, st = ++this.stamp, tx = t % NX, tz = (t / NX) | 0; let n = 0;
    const push = (f, v) => { let i = n++; while (i) { const p = (i - 1) >> 1; if (heapF[p] <= f) break; heapF[i] = heapF[p]; heapN[i] = heapN[p]; i = p; } heapF[i] = f; heapN[i] = v; };
    const pop = () => { const v = heapN[0], f = heapF[--n], w = heapN[n]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= f) break; heapF[i] = heapF[c]; heapN[i] = heapN[c]; i = c; } heapF[i] = f; heapN[i] = w; return v; };
    const h = (i) => { const dx = Math.abs((i % NX) - tx), dz = Math.abs(((i / NX) | 0) - tz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    g[s] = 0; from[s] = -1; mark[s] = st; push(h(s), s); let guard = 0;
    while (n && guard++ < 12000) {
      const i = pop(); if (i === t) { const cells = []; for (let k = t; k !== s; k = from[k]) cells.push(k); cells.reverse(); return this.smooth(s, cells); }
      for (const [dx, dz, w] of D8) { if (!this.passable(i, dx, dz)) continue; const j = i + dx + dz * NX, ng = g[i] + w * cost[j]; if (mark[j] === st && g[j] <= ng) continue; mark[j] = st; g[j] = ng; from[j] = i; if (n < heapF.length) push(ng + h(j), j); }
    }
    return null;
  }
  smooth(s, cells) {
    const out = []; let a = s, k = 0;
    while (k < cells.length) { let far = k; for (let j = Math.min(cells.length - 1, k + 14); j > k; j--) if (this.los(a, cells[j])) { far = j; break; } out.push(cells[far]); a = cells[far]; k = far + 1; }
    return out;
  }
  /** Line of sight for a body ~0.3 m wide: samples the straight line against blocks and walls. */
  los(a, b) {
    const ax = this.px(a), az = this.pz(a), bx = this.px(b), bz = this.pz(b), L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.12), ox = (-(bz - az) / L) * 0.2, oz = ((bx - ax) / L) * 0.2;
    for (const side of [-1, 1]) {
      let p = this.cellAt(ax + ox * side, az + oz * side); if (p < 0 || this.block[p]) return false;
      for (let i = 1; i <= n; i++) { const q = this.cellAt(ax + ((bx - ax) * i) / n + ox * side, az + ((bz - az) * i) / n + oz * side); if (q === p) continue; if (q < 0) return false; const dx = (q % NX) - (p % NX), dz = ((q / NX) | 0) - ((p / NX) | 0); if (!this.passable(p, dx, dz)) return false; p = q; }
    }
    return true;
  }
  /** Moves a circle with wall sliding. Mutates e.x/e.z. */
  collide(e, r = 0.24) {
    for (let k = 0; k < 3; k++) { let hit = false;
      for (const b of this.solids) {
        const qx = Math.min(b.x1, Math.max(b.x0, e.x)), qz = Math.min(b.z1, Math.max(b.z0, e.z)); let dx = e.x - qx, dz = e.z - qz; const d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; hit = true;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; e.x += dx * p; e.z += dz * p; }
        else { const l = e.x - b.x0, R = b.x1 - e.x, u = e.z - b.z0, w = b.z1 - e.z, m = Math.min(l, R, u, w); if (m === l) e.x = b.x0 - r; else if (m === R) e.x = b.x1 + r; else if (m === u) e.z = b.z0 - r; else e.z = b.z1 + r; }
      }
      if (!hit) break;
    }
  }
}
export const inZone = (x, z, k) => { const q = ZONES[k]; return x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1; };
