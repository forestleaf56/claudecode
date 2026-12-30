// Finds the door arch inside the merged hall: whole beams, posts and iron, never a slice of something longer.
/** pos: triangle soup (9 numbers each). Returns the first vertex of every triangle that belongs to a connected piece which rises above b.y and is centred inside the box b, and is no wider than it (a hilly strip of ground is not a door). */
export function archPieces(pos, b) {
  const near = [], id = new Map(), up = [], find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < pos.length; t += 9) { const z = (pos[t + 2] + pos[t + 5] + pos[t + 8]) / 3; if (z < b.z0 || z > b.z1) continue; let first = -1; for (let k = 0; k < 9; k += 3) { const key = Math.round(pos[t + k] * 2000) + ',' + Math.round(pos[t + k + 1] * 2000) + ',' + Math.round(pos[t + k + 2] * 2000); let n = id.get(key); if (n === undefined) { n = up.length; up.push(n); id.set(key, n); } n = find(n); if (first < 0) first = n; else if (n !== first) up[n] = first; } near.push([t, first]); }
  const box = new Map(); for (const q of near) { const r = (q[1] = find(q[1])); let c = box.get(r); if (!c) box.set(r, (c = [9e9, -9e9, -9e9])); for (let k = 0; k < 9; k += 3) { const x = pos[q[0] + k]; if (x < c[0]) c[0] = x; if (x > c[1]) c[1] = x; c[2] = Math.max(c[2], pos[q[0] + k + 1]); } }
  const out = []; for (const [t, r] of near) { const [a, e, top] = box.get(r), m = (a + e) / 2; if (top > b.y && m > b.x0 && m < b.x1 && e - a < b.x1 - b.x0) out.push(t / 3); } return out;
}
