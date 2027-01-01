// Lays stone. Every wall, floor, vault, bell and root of a delve is made here when it is first entered, so none of it has to be fetched.
// Vertex data: aDat = layer (0 stone, 1 wood, 2 metal, 3 soil), openness, wet shine, random; aTint = colour; aLit = light from up to four switches.
import * as THREE from 'three';
export const STONE = 0, WOOD = 1, METAL = 2, SOIL = 3;
export const seeded = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), a = V(), b = V(), c = V(), d = V(), e = V();
export class Mason {
  constructor(seed) { this.rnd = seeded(seed); this.pos = []; this.nor = []; this.uv = []; this.dat = []; this.tint = []; this.idx = []; this.layer = STONE; this.color = [1, 1, 1]; this.wet = 0.4; this.scale = 0.42; this.one = null; }
  get count() { return this.pos.length / 3; }
  R(lo, hi) { return lo + (hi - lo) * this.rnd(); }
  mat(layer, color, wet = 0.4, scale = 0.55) { this.layer = layer; this.color = color; this.wet = wet; this.scale = scale; return this; }
  vert(p, n, u, v, ao = 1, k = 1) { const r = this.one ?? 0.5, q = 0.78 + r * 0.44, t = this.color; this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v); this.dat.push(this.layer * 85, Math.round(255 * ao), Math.round(255 * this.wet), Math.round(255 * r)); for (let i = 0; i < 3; i++) this.tint.push(Math.min(255, Math.round(255 * t[i] * q * k * (i === 2 ? 1.06 - r * 0.12 : i ? 1 : 0.95 + r * 0.1)))); return this.count - 1; }
  /** One dressed face: middle o, half-extents along u and v, facing n. Its edges fall back into the joint, which is what makes it read as a block. */
  face(o, u, v, n, hw, hh, bev = 0.05, back = 0.07, ao = 1) {
    this.one = this.rnd(); const uo = this.rnd() * 7, vo = this.rnd() * 7, s = this.scale, first = this.count; bev = Math.min(bev, hw * 0.45, hh * 0.45);
    for (const deep of [0, 1]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = i * (hw - (deep ? 0 : bev * (0.6 + this.rnd() * 0.8))), y = j * (hh - (deep ? 0 : bev * (0.6 + this.rnd() * 0.8))); a.copy(o).addScaledVector(u, x).addScaledVector(v, y).addScaledVector(n, deep ? -back : 0); b.copy(n); if (deep) b.multiplyScalar(0.8).addScaledVector(u, i * 0.55).addScaledVector(v, j * 0.55).normalize(); this.vert(a, b, uo + (x + deep * i * back) * s, vo + (y + deep * j * back) * s, deep ? ao * 0.55 : ao, deep ? 0.72 : 1); }
    const f = first; this.idx.push(f, f + 1, f + 2, f, f + 2, f + 3); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.idx.push(f + 4 + i, f + 4 + j, f + j, f + 4 + i, f + j, f + i); } this.one = null;
  }
  /** A free-standing block turned by yaw. skip: faces nobody sees, from 'x X y Y z Z'. */
  block(x, y, z, w, h, l, yaw = 0, skip = 'y', bev = 0.04) {
    const k = Math.cos(yaw), q = Math.sin(yaw), u = V(k, 0, -q), v = V(q, 0, k), o = V(x, y, z), p = V(); this.beam3(o, u, UP, v, w / 2, h / 2, l / 2, skip, bev, p);
  }
  beam3(o, u, v, w, hu, hv, hw, skip = '', bev = 0.03, p = V()) {
    const un = u.clone().negate(), wn = w.clone().negate(), vn = v.clone().negate();
    if (!skip.includes('X')) this.face(p.copy(o).addScaledVector(u, hu), wn, v, u, hw, hv, bev, bev); if (!skip.includes('x')) this.face(p.copy(o).addScaledVector(u, -hu), w, v, un, hw, hv, bev, bev);
    if (!skip.includes('Z')) this.face(p.copy(o).addScaledVector(w, hw), u, v, w, hu, hv, bev, bev); if (!skip.includes('z')) this.face(p.copy(o).addScaledVector(w, -hw), un, v, wn, hu, hv, bev, bev);
    if (!skip.includes('Y')) this.face(p.copy(o).addScaledVector(v, hv), u, wn, v, hu, hw, bev, bev); if (!skip.includes('y')) this.face(p.copy(o).addScaledVector(v, -hv), u, w, vn, hu, hw, bev, bev);
  }
  beam(p, q, w, h, skip = '') { const t = q.clone().sub(p), l = t.length(); t.normalize(); const s = Math.abs(t.y) > 0.95 ? V(1, 0, 0) : V(-t.z, 0, t.x).normalize(), v = s.clone().cross(t).normalize(); this.beam3(p.clone().add(q).multiplyScalar(0.5), t, v, t.clone().cross(v), l / 2, h / 2, w / 2, skip); }
  /** Turned work: rings of [radius, height] about an upright axis. */
  lathe(profile, x, y, z, seg = 16, inner = false, tiltM = null) {
    this.one = this.rnd(); const f = this.count, n = profile.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    for (let i = 0; i < n; i++) { const p = profile[Math.max(0, i - 1)], q = profile[Math.min(n - 1, i + 1)], dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy) || 1; for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t); a.set(cs * profile[i][0], profile[i][1], sn * profile[i][0]); b.set(cs * dy / l, -dr / l, sn * dy / l); if (inner) b.negate(); if (tiltM) { a.applyMatrix4(tiltM); b.transformDirection(tiltM); } a.x += x; a.y += y; a.z += z; this.vert(a, b, j / seg * Math.max(1, Math.round(profile[i][0] * 6 * this.scale)), L[i] * this.scale * 1.4, inner ? 0.35 : 1); } }
    // profiles run upward; flip for the inside
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const p = f + i * (seg + 1) + j, q = p + seg + 1; inner ? this.idx.push(p, p + 1, q, p + 1, q + 1, q) : this.idx.push(p, q, p + 1, p + 1, q, q + 1); } this.one = null;
  }
  /** A root, a rope or a pipe through the points, r0 thick at the start and r1 at the end. */
  tube(pts, r0, r1, seg = 5, knots = 0) {
    this.one = this.rnd(); const f = this.count, n = pts.length; let s = V(1, 0, 0.3), len = 0;
    for (let i = 0; i < n; i++) { c.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); d.copy(s).addScaledVector(c, -s.dot(c)); if (d.lengthSq() < 1e-4) d.set(-c.z, 0, c.x); d.normalize(); s.copy(d); e.crossVectors(c, d); if (i) len += pts[i].distanceTo(pts[i - 1]); const r = (r0 + (r1 - r0) * i / (n - 1)) * (1 + (knots ? this.R(-knots, knots) : 0)); for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2; b.copy(d).multiplyScalar(Math.cos(t)).addScaledVector(e, Math.sin(t)); a.copy(pts[i]).addScaledVector(b, r); this.vert(a, b, j / seg, len * 0.8, 0.9); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const p = f + i * (seg + 1) + j, q = p + seg + 1; this.idx.push(p, p + 1, q, p + 1, q + 1, q); } this.one = null;
  }
  /** A sheet of stone or earth: at(i, j) gives the point, nu x nv squares. Its normals follow its shape; flip turns it over. */
  sheet(nu, nv, at, flip = false, keep = null, ao = 1) {
    this.one = 0.5; const P = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(at(i, j)); const L = [0], K = [0]; { const c0 = nv >> 1, r0 = nu >> 1; for (let i = 1; i <= nu; i++) L.push(L[i - 1] + P[i * (nv + 1) + c0].distanceTo(P[(i - 1) * (nv + 1) + c0])); for (let j = 1; j <= nv; j++) K.push(K[j - 1] + P[r0 * (nv + 1) + j].distanceTo(P[r0 * (nv + 1) + j - 1])); } const w = nv + 1, id = (i, j) => Math.min(nu, Math.max(0, i)) * w + Math.min(nv, Math.max(0, j)), f = this.count, s = this.scale;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { c.copy(P[id(i + 1, j)]).sub(P[id(i - 1, j)]); d.copy(P[id(i, j + 1)]).sub(P[id(i, j - 1)]); b.crossVectors(c, d); if (b.lengthSq() < 1e-9) b.set(0, 1, 0); b.normalize(); if (flip) b.negate(); this.vert(P[id(i, j)], b, L[i] * s, K[j] * s, ao, 0.85 + this.rnd() * 0.3); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (keep && !keep(i, j)) continue; const p = f + i * w + j, q = p + w; flip ? this.idx.push(p, p + 1, q, p + 1, q + 1, q) : this.idx.push(p, q, p + 1, p + 1, q, q + 1); } this.one = null;
  }
  /** A patch of nu x nv squares whose corners bring their own normals: at(i, j) gives [point, normal, u, v, openness, shade]. Turned so that it faces the way its normals do. */
  patch(nu, nv, at) {
    const f = this.count; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) this.vert(...at(i, j)); const P = k => V(this.pos[k * 3], this.pos[k * 3 + 1], this.pos[k * 3 + 2]);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = f + i * (nv + 1) + j, q = p + nv + 1; for (const t of [[p, q, p + 1], [p + 1, q, q + 1]]) { const o = P(t[0]), g = P(t[1]).sub(o).cross(P(t[2]).sub(o)); if (g.lengthSq() < 1e-12) continue; const k = t[0] * 3; if (g.x * this.nor[k] + g.y * this.nor[k + 1] + g.z * this.nor[k + 2] < 0) t.reverse(); this.idx.push(...t); } }
  }
  /** Fallen stone. */
  rock(x, y, z, s) { const p = V(), yaw = this.rnd() * 6.3, t = this.R(-0.35, 0.35), u = V(Math.cos(yaw), Math.sin(t), Math.sin(yaw)).normalize(), w = u.clone().cross(UP).normalize(), v = w.clone().cross(u); this.beam3(p.set(x, y, z), u, v, u.clone().cross(v), s * this.R(0.35, 0.65), s * this.R(0.2, 0.4), s * this.R(0.3, 0.5), '', s * 0.12); }
  build(lit) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor, x => Math.round(x * 127)), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aDat', new THREE.BufferAttribute(new Uint8Array(this.dat), 4, true)); g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.tint), 3, true)); g.setAttribute('aLit', new THREE.BufferAttribute(lit ?? new Uint16Array(this.count * 4), 4, true)); g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1)); g.computeBoundingSphere(); return g;
  }
}
export { V, UP };
