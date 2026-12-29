// Keeps hands and forearms outside a person's own clothes: the trunk of every look is measured once as a table of radii (height x angle), then used in the pose solver.
import { clamp } from '../core/rng.js';
const NA = 32, NY = 30, TAU = Math.PI * 2, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** the outermost cloth around the trunk; `to`: vertices below it belong to the outfit (no hair, hats or bags) */
export function hull(geo, to, d) {
  const ix = geo.index.array, n = geo.userData.lod?.all ?? ix.length, I = geo.attributes.skinIndex.array, W = geo.attributes.skinWeight.array, y0 = d.kneeY - 0.02, dy = (d.neckY - y0) / (NY - 1), skip = new Uint8Array(to);
  for (let v = 0; v < to; v++) { let a = 0; for (let k = 0; k < 4; k++) { const b = I[v * 4 + k]; if ((b >= 5 && b <= 18) || b >= 39) a += W[v * 4 + k]; } skip[v] = a > 0.3 ? 1 : 0; }
  const measure = (P, low) => {
    const R = new Float32Array(NY * NA), T = [0, 0, 0], C = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n; i += 3) {
      const a = ix[i], b = ix[i + 1], c = ix[i + 2]; if (a >= to || b >= to || c >= to || skip[a] || skip[b] || skip[c]) continue; T[0] = a * 3; T[1] = b * 3; T[2] = c * 3; const ya = P[a * 3 + 1], yb = P[b * 3 + 1], yc = P[c * 3 + 1], lo = Math.max(0, Math.ceil((Math.min(ya, yb, yc) - y0) / dy)), hi = Math.min(NY - 1, Math.floor((Math.max(ya, yb, yc) - y0) / dy));
      for (let r = lo; r <= hi; r++) {
        const y = y0 + r * dy; let h = 0; for (let k = 0; k < 3; k++) { const p = T[k], q = T[(k + 1) % 3], u = P[p + 1] - y, w = P[q + 1] - y; if (u * w < 0 || (u === 0 && w !== 0)) { const t = u / (u - w); C[h++] = P[p] + (P[q] - P[p]) * t; C[h++] = P[p + 2] + (P[q + 2] - P[p + 2]) * t; } } if (h < 4) continue;
        const ex = C[2] - C[0], ez = C[3] - C[1], m = Math.ceil(Math.sqrt(ex * ex + ez * ez) / 0.012) + 1; for (let k = 0; k <= m; k++) { const x = C[0] + ex * k / m, z = C[1] + ez * k / m, l = Math.sqrt(x * x + z * z); let e = Math.atan2(z, x) / TAU * NA; if (e < 0) e += NA; const at = r * NA + Math.round(e) % NA; if (l > R[at]) R[at] = l; }
      }
    }
    for (let r = 0; r < NY; r++) for (let j = 0; j < NA; j++) if (!R[r * NA + j]) R[r * NA + j] = Math.min(R[r * NA + (j + 1) % NA], R[r * NA + (j + NA - 1) % NA]);
    if (low) { const at = Math.ceil((low - y0) / dy); for (let r = 0; r < at; r++) R.copyWithin(r * NA, at * NA, (at + 1) * NA); } // on a chair the lap is not a wall: only what rises above it counts
    return R;
  };
  const A = measure(geo.attributes.position.array), Z = measure((geo.userData.sit || geo).attributes.position.array, d.hipY + 0.03), far = new Float32Array(NY); for (let i = 0; i < A.length; i++) far[(i / NA) | 0] = Math.max(far[(i / NA) | 0], A[i], Z[i]);
  return { y0, dy, A, Z, far }; // far: the widest point of every row, to pass over most questions at once
}
const mix = (R, o, j, j1, u, v) => (R[o + j] * (1 - u) + R[o + j1] * u) * (1 - v) + (R[o + NA + j] * (1 - u) + R[o + NA + j1] * u) * v;
const w = [0, 0, 0, 0, 0], was = [0, 0, 0, 0, 0], ON = [0, 1, 2, 19, 23]; // hips, spine, chest, thighs
/** once per pose, before the arms: the way from the posed trunk back to the measured one (three rows of a matrix per bone) */
export function ready(rig) {
  const M = rig.back ||= new Float64Array(60); for (let k = 0; k < 5; k++) { const B = ON[k], { x, y, z, w } = rig.q[B], p = rig.pos[B], b = rig.bind[B], o = k * 12; M[o] = 1 - 2 * (y * y + z * z); M[o + 1] = 2 * (x * y + z * w); M[o + 2] = 2 * (x * z - y * w); M[o + 4] = 2 * (x * y - z * w); M[o + 5] = 1 - 2 * (x * x + z * z); M[o + 6] = 2 * (y * z + x * w); M[o + 8] = 2 * (x * z + y * w); M[o + 9] = 2 * (y * z - x * w); M[o + 10] = 1 - 2 * (x * x + y * y); M[o + 3] = b.x - M[o] * p.x - M[o + 1] * p.y - M[o + 2] * p.z; M[o + 7] = b.y - M[o + 4] * p.x - M[o + 5] * p.y - M[o + 6] * p.z; M[o + 11] = b.z - M[o + 8] * p.x - M[o + 9] * p.y - M[o + 10] * p.z; }
}
/** how far (m) a point lies inside the clothes grown by `m`; `out` receives the shortest level way out */
export function depth(rig, px, py, pz, m, out) {
  const H = rig.hull, d = rig.d, M = rig.back, up = 1 - rig.sitK, front = up > 0 ? up * (1 - Math.min(0.75, d.belly * 4) * sm(0.09, 0.12 + d.belly * 0.7, pz - rig.pos[0].z)) : 0; let y = py - rig.pos[0].y + rig.bind[0].y, x = px, z = 0;
  for (let i = 0; i < 2; i++) {
    const a = sm(d.spineY - 0.07, d.spineY + 0.05, y), c = a > 0 ? sm(d.chestY - 0.08, d.chestY + 0.06, y) : 0, leg = a < 1 && front > 0 ? sm(d.hipY + d.T * 0.1, d.hipY - (d.hipY - d.kneeY) * 0.45, y) * front : 0, f = leg > 0 ? sm(-0.075, 0.075, x) : 0;
    w[0] = (1 - a) * (1 - leg); w[1] = a * (1 - c); w[2] = a * c; w[3] = (1 - a) * leg * f; w[4] = (1 - a) * leg * (1 - f); if (i && w[0] === was[0] && w[1] === was[1] && w[2] === was[2] && w[3] === was[3]) break;
    x = y = z = 0; for (let k = 0; k < 5; k++) { const q = was[k] = w[k]; if (q > 0) { const o = k * 12; x += q * (M[o] * px + M[o + 1] * py + M[o + 2] * pz + M[o + 3]); y += q * (M[o + 4] * px + M[o + 5] * py + M[o + 6] * pz + M[o + 7]); z += q * (M[o + 8] * px + M[o + 9] * py + M[o + 10] * pz + M[o + 11]); } }
  }
  const r = Math.sqrt(x * x + z * z), fy = clamp((y - H.y0) / H.dy, 0, NY - 1.001), row = Math.floor(fy); if (r < 1e-4 || r >= Math.max(H.far[row], H.far[row + 1]) + m) return 0;
  let an = Math.atan2(z, x) / TAU * NA; if (an < 0) an += NA; const fl = Math.floor(an), j = fl % NA, j1 = (j + 1) % NA, K = rig.sitK, R = (K < 1 ? mix(H.A, row * NA, j, j1, an - fl, fy - row) * (1 - K) : 0) + (K > 0 ? mix(H.Z, row * NA, j, j1, an - fl, fy - row) * K : 0);
  const e = (R + m - r) * (1 - sm(d.shY - 0.02, d.neckY + 0.02, y)); if (e <= 0) return 0;
  const fr = sm(-0.05, 0.08, z), z1 = z + 0.08 * fr, x1 = x * (1 - fr * (1 - sm(0.02, 0.14, Math.abs(x)))); let ox = 0, oz = 0; for (let k = 0; k < 5; k++) if (w[k] > 0) { const o = k * 12; ox += w[k] * (M[o] * x1 + M[o + 8] * z1); oz += w[k] * (M[o + 2] * x1 + M[o + 10] * z1); } const l = e / (Math.sqrt(ox * ox + oz * oz) || 1); out.x = ox * l; out.z = oz * l; return e; // in front of the chest always forwards, never across
}
