// Keeps hands and forearms outside a person's own clothes: the trunk of every look is measured once as a table of radii (height x angle), then used in the pose solver.
import * as THREE from 'three';
import { clamp } from '../core/rng.js';
const NA = 32, NY = 30, TAU = Math.PI * 2, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** the outermost cloth around the trunk; `to`: vertices below it belong to the outfit (no hair, hats or bags) */
export function hull(geo, to, d) {
  const ix = geo.index.array, n = geo.userData.lod?.all ?? ix.length, I = geo.attributes.skinIndex.array, W = geo.attributes.skinWeight.array, y0 = d.kneeY - 0.02, dy = (d.neckY - y0) / (NY - 1), skip = new Uint8Array(to);
  for (let v = 0; v < to; v++) { let a = 0; for (let k = 0; k < 4; k++) { const b = I[v * 4 + k]; if ((b >= 5 && b <= 18) || b >= 39) a += W[v * 4 + k]; } skip[v] = a > 0.3 ? 1 : 0; }
  const measure = (P, low) => {
    const R = new Float32Array(NY * NA), put = (r, x, z) => { let a = Math.atan2(z, x) / TAU * NA; if (a < 0) a += NA; const i = r * NA + Math.round(a) % NA, l = Math.hypot(x, z); if (l > R[i]) R[i] = l; };
    for (let i = 0; i < n; i += 3) {
      const a = ix[i], b = ix[i + 1], c = ix[i + 2]; if (a >= to || b >= to || c >= to || skip[a] || skip[b] || skip[c]) continue; const T = [a * 3, b * 3, c * 3], ys = T.map((v) => P[v + 1]), lo = Math.max(0, Math.ceil((Math.min(...ys) - y0) / dy)), hi = Math.min(NY - 1, Math.floor((Math.max(...ys) - y0) / dy));
      for (let r = lo; r <= hi; r++) { const y = y0 + r * dy, C = []; for (let k = 0; k < 3; k++) { const p = T[k], q = T[(k + 1) % 3], u = P[p + 1] - y, w = P[q + 1] - y; if (u * w < 0 || (u === 0 && w !== 0)) { const t = u / (u - w); C.push(P[p] + (P[q] - P[p]) * t, P[p + 2] + (P[q + 2] - P[p + 2]) * t); } } if (C.length < 4) continue; const m = Math.ceil(Math.hypot(C[2] - C[0], C[3] - C[1]) / 0.012) + 1; for (let k = 0; k <= m; k++) put(r, C[0] + (C[2] - C[0]) * k / m, C[1] + (C[3] - C[1]) * k / m); }
    }
    for (let r = 0; r < NY; r++) for (let j = 0; j < NA; j++) if (!R[r * NA + j]) R[r * NA + j] = Math.min(R[r * NA + (j + 1) % NA], R[r * NA + (j + NA - 1) % NA]);
    if (low) { const at = Math.ceil((low - y0) / dy); for (let r = 0; r < at; r++) R.copyWithin(r * NA, at * NA, (at + 1) * NA); } // on a chair the lap is not a wall: only what rises above it counts
    return R;
  };
  const A = measure(geo.attributes.position.array); return { y0, dy, A, Z: measure((geo.userData.sit || geo).attributes.position.array, d.hipY + 0.03) };
}
const look = (H, k, x, y, z) => {
  const f = clamp((y - H.y0) / H.dy, 0, NY - 1.001), r = Math.floor(f), v = f - r; let a = Math.atan2(z, x) / TAU * NA; if (a < 0) a += NA; const j = Math.floor(a) % NA, u = a - Math.floor(a), j1 = (j + 1) % NA, o = r * NA, g = (R) => (R[o + j] * (1 - u) + R[o + j1] * u) * (1 - v) + (R[o + NA + j] * (1 - u) + R[o + NA + j1] * u) * v;
  return (k < 1 ? g(H.A) * (1 - k) : 0) + (k > 0 ? g(H.Z) * k : 0);
};
const t = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), w = [0, 0, 0, 0, 0], ON = [0, 1, 2, 19, 23]; // hips, spine, chest, thighs
/** how far (m) p lies inside the clothes grown by `m`; `out` receives the shortest level way out */
export function depth(rig, p, m, out) {
  const H = rig.hull, d = rig.d; let y = p.y - rig.pos[0].y + rig.bind[0].y; out.set(0, 0, 0);
  for (let i = 0; i < 2; i++) { const a = sm(d.spineY - 0.07, d.spineY + 0.05, y), c = sm(d.chestY - 0.08, d.chestY + 0.06, y); const f = sm(-0.075, 0.075, i ? b.x : p.x), leg = sm(d.hipY + d.T * 0.1, d.hipY - (d.hipY - d.kneeY) * 0.45, y) * (1 - rig.sitK) * (1 - Math.min(0.75, d.belly * 4) * sm(0.09, 0.12 + d.belly * 0.7, p.z - rig.pos[0].z)); w[0] = (1 - a) * (1 - leg); w[1] = a * (1 - c); w[2] = a * c; w[3] = (1 - a) * leg * f; w[4] = (1 - a) * leg * (1 - f); b.set(0, 0, 0); for (let k = 0; k < 5; k++) if (w[k] > 0) { const B = ON[k]; t.copy(p).sub(rig.pos[B]).applyQuaternion(q.copy(rig.q[B]).invert()).add(rig.bind[B]); b.addScaledVector(t, w[k]); } y = b.y; }
  const r = Math.hypot(b.x, b.z); if (r < 1e-4) return 0; const e = (look(H, rig.sitK, b.x, b.y, b.z) + m - r) * (1 - sm(d.shY - 0.02, d.neckY + 0.02, b.y)); if (e <= 0) return e;
  const fr = sm(-0.05, 0.08, b.z), z = b.z + 0.08 * fr, x = b.x * (1 - fr * (1 - sm(0.02, 0.14, Math.abs(b.x)))), l = Math.hypot(x, z) || 1; t.set(x / l, 0, z / l); for (let k = 0; k < 5; k++) if (w[k] > 0) out.addScaledVector(b.copy(t).applyQuaternion(rig.q[ON[k]]), w[k]); out.y = 0; out.multiplyScalar(e / (out.length() || 1)); return e; // in front of the chest always forwards, never across
}
