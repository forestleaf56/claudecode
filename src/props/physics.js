// Small, allocation-free physics helpers: springs, pendulums, verlet rope / cloth, tumbling crumbs.
import * as THREE from 'three';
/** Damped spring on a scalar. step(dt) returns x. kick(v) adds velocity. */
export class Spring {
  constructor(k = 120, d = 9, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; this.to = x; }
  kick(v) { this.v += v; return this; }
  step(dt) { if (!(dt > 0)) return this.x; dt = Math.min(dt, 0.1); let n = Math.ceil(dt / 0.012); const h = dt / n; while (n--) { this.v += ((this.to - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; }
}
/** Two-axis damped pendulum for lamps, signs, herb bundles. Applies rotation to obj; kick(ax, az) nudges it; idles with a tiny breeze. */
export class Sway {
  constructor(obj, { len = 0.6, damp = 0.55, breeze = 0.012, seed = Math.random() * 9 } = {}) { this.o = obj; this.w2 = 9.8 / len; this.c = damp; this.b = breeze; this.s = seed; this.x = this.z = this.vx = this.vz = 0; this.rx = obj.rotation.x; this.rz = obj.rotation.z; }
  kick(ax = 1, az = 0) { this.vx += ax; this.vz += az; }
  step(dt, t) { const f = this.b * this.w2; if (!(dt > 0)) return; dt = Math.min(dt, 0.1); let n = Math.ceil(dt / 0.016); const h = dt / n; while (n--) { this.vx += (-this.w2 * Math.sin(this.x) - this.vx * this.c + Math.sin(t * 0.9 + this.s) * f) * h; this.vz += (-this.w2 * Math.sin(this.z) - this.vz * this.c + Math.sin(t * 1.23 + this.s * 2) * f * 0.8) * h; this.x += this.vx * h; this.z += this.vz * h; } this.o.rotation.x = this.rx + this.x; this.o.rotation.z = this.rz + this.z; }
}
/** Squash & stretch with preserved volume. poke(1) = a good bounce. */
export class Squash {
  constructor(obj) { this.o = obj; this.s = new Spring(260, 13); }
  poke(a = 1) { this.s.v = -2.6 * a; } pop(a = 1) { this.s.x = -0.5 * a; this.s.v = 5 * a; }
  step(dt) { const s = this.s; if (!s.v && !s.x) return; const x = s.step(dt); if (Math.abs(x) + Math.abs(s.v) < 1e-3) { s.x = s.v = 0; this.o.scale.setScalar(1); return; } const y = Math.max(0.2, 1 + x), q = 1 / Math.sqrt(y); this.o.scale.set(q, y, q); }
}
/** Plate / tray wobble: a coin-spin settle. tap(a) starts it. */
export class Wobble {
  constructor(obj) { this.o = obj; this.a = 0; this.ph = 0; }
  tap(a = 0.14) { this.a = Math.max(this.a, a); }
  step(dt) { if (!this.a || !(dt > 0)) return; this.a *= Math.exp(-3.4 * dt); this.ph += dt * (13 + 5 / (this.a * 9 + 0.12)); if (this.a < 0.002) this.a = 0; this.o.rotation.x = Math.cos(this.ph) * this.a; this.o.rotation.z = Math.sin(this.ph) * this.a; }
}
const ENV = { gx: 0, gz: 0 };
/** Global breeze in m/s^2 that cloth and rope react to (door opening, storm). */
export const setBreeze = (x, z) => { ENV.gx = x; ENV.gz = z; };
/** Verlet grid nx*ny (ny = 1 -> rope). pin(i,j) -> bool. */
export class Cloth {
  constructor(nx, ny, posFn, pin, { damp = 0.985, iter = 5, gravity = 7, wind = 0.5, seed = 0, stretch = 1 } = {}) {
    this.nx = nx; this.ny = ny; const n = nx * ny; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.im = new Float32Array(n); Object.assign(this, { damp, iter, gravity, wind, seed }); const v = new THREE.Vector3(); this.c = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; posFn(i, j, v); v.toArray(this.p, k * 3); v.toArray(this.q, k * 3); this.im[k] = pin(i, j) ? 0 : 1; }
    const link = (a, b) => { const d = Math.hypot(this.p[a * 3] - this.p[b * 3], this.p[a * 3 + 1] - this.p[b * 3 + 1], this.p[a * 3 + 2] - this.p[b * 3 + 2]) * stretch; this.c.push([a, b, d]); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (i + 1 < nx) link(k, k + 1); if (j + 1 < ny) link(k, k + nx); if (i + 1 < nx && j + 1 < ny) { link(k, k + nx + 1); link(k + 1, k + nx); } }
  }
  kick(x, y, z) { for (let k = 0; k < this.im.length; k++) if (this.im[k]) { this.q[k * 3] -= x; this.q[k * 3 + 1] -= y; this.q[k * 3 + 2] -= z; } }
  step(dt, t) {
    if (!(dt > 0)) return; dt = Math.min(dt, 0.034); const { p, q, im } = this, g = this.gravity * dt * dt, w = this.wind * dt * dt;
    for (let k = 0; k < im.length; k++) { if (!im[k]) continue; const o = k * 3, gust = Math.sin(t * 1.7 + this.seed + p[o] * 3 + p[o + 1] * 2) + 0.5 * Math.sin(t * 4.1 + p[o] * 7); const x = p[o], y = p[o + 1], z = p[o + 2]; p[o] += (x - q[o]) * this.damp + (ENV.gx + gust * 0.3 * this.wind) * dt * dt; p[o + 1] += (y - q[o + 1]) * this.damp - g; p[o + 2] += (z - q[o + 2]) * this.damp + gust * w + ENV.gz * dt * dt; q[o] = x; q[o + 1] = y; q[o + 2] = z; }
    for (let n = 0; n < this.iter; n++) for (const [a, b, d] of this.c) { const i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, m = im[a] + im[b]; if (!m) continue; const f = (l - d) / l / m; p[i] += dx * f * im[a]; p[i + 1] += dy * f * im[a]; p[i + 2] += dz * f * im[a]; p[j] -= dx * f * im[b]; p[j + 1] -= dy * f * im[b]; p[j + 2] -= dz * f * im[b]; }
    if (this.floorZ !== undefined) for (let k = 0; k < im.length; k++) if (p[k * 3 + 2] < this.floorZ) p[k * 3 + 2] = this.floorZ;
  }
}
/** Renders a Cloth as a two-sided indexed mesh geometry (own per instance). thickness fakes a second face for ink outlines. */
export function clothGeometry(cl, { u = 1, v = 1, color = null } = {}) {
  const { nx, ny } = cl, g = new THREE.BufferGeometry(), uv = [], id = [], cc = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { uv.push(i / (nx - 1) * u, (1 - j / (ny - 1)) * v); const c = color ? color(i, j) : null; cc.push(c ? c.r : 1, c ? c.g : 1, c ? c.b : 1); }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; id.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(cl.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nx * ny * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(id); g.computeVertexNormals();
  g.userData.sync = () => { g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }; return g;
}
/** Tossable crumbs: one InstancedMesh, bouncing and tumbling, resting briefly, then shrinking. toss(pos, {n, color, power}). */
export class Crumbs {
  constructor(scene, material, max = 80) { const g = new THREE.IcosahedronGeometry(0.022, 0); g.scale(1, 0.7, 1.2); this.m = new THREE.InstancedMesh(g, material, max); this.m.frustumCulled = false; this.m.castShadow = true; this.m.count = 0; this.a = []; this.max = max; this.o = new THREE.Object3D(); scene.add(this.m); this.c = new THREE.Color(); }
  toss(pos, { n = 8, colors = ['#e0a552', '#b9743a', '#f3d79a'], power = 1, floor = 0 } = {}) { for (let i = 0; i < n; i++) { if (this.a.length >= this.max) this.a.shift(); const an = Math.random() * 6.28, s = (0.4 + Math.random()) * power; this.a.push({ x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(an) * s * 0.8, vy: 1.6 * power + Math.random() * 1.2, vz: Math.sin(an) * s * 0.8, r: Math.random() * 6, w: (Math.random() - 0.5) * 22, s: 0.7 + Math.random() * 0.9, life: 2.2 + Math.random(), floor, c: colors[i % colors.length] }); } }
  update(dt) { const o = this.o; this.a = this.a.filter((q) => (q.life -= dt) > 0); this.a.forEach((q, i) => { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.w * dt; const f = q.floor + 0.012; if (q.y < f) { q.y = f; q.vy *= -0.38; q.vx *= 0.6; q.vz *= 0.6; q.w *= 0.5; if (Math.abs(q.vy) < 0.3) q.vy = 0; } o.position.set(q.x, q.y, q.z); o.rotation.set(q.r, q.r * 0.7, q.r * 0.4); o.scale.setScalar(q.s * Math.min(1, q.life * 2.5)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.m.setColorAt(i, this.c.set(q.c)); }); this.m.count = this.a.length; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
