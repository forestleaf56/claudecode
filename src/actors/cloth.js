// Simulated cloak, hanging lantern and the bell on her yoke. Particles live in world space, so running, turning and wind all act on them.
import * as THREE from 'three';
const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), qy = new THREE.Quaternion(), m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
export class Dangles {
  constructor(rig, motion, phys, wind, lite = false) {
    this.lite = lite; // phones that struggle: the cloak alone is simulated, with fewer passes; bell and lantern hang rigid
    this.rig = rig; this.motion = motion; this.phys = phys; this.wind = wind; const [NV, NU] = rig.meta.cloak, R = rig.rest; this.NV = NV; this.NU = NU; this.t = 0; this.fresh = true; this.acc = 0;
    this.n = NV * NU; this.p = new Float32Array(this.n * 3); this.o = new Float32Array(this.n * 3); this.rest = new Float32Array(this.n * 3); this.bones = []; this.restQ = [];
    for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const n = `cloak${i}_${j}`; this.bones.push(rig.bones[n]); R[n].toArray(this.rest, (i * NU + j) * 3); }
    this.links = []; const link = (x, y, k) => { a.fromArray(this.rest, x * 3); b.fromArray(this.rest, y * 3); this.links.push([x, y, a.distanceTo(b), k]); };
    for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const k = i * NU + j, soft = !lite && i > 1; if (i + 1 < NV) link(k, k + NU, 1); if (j + 1 < NU) link(k, k + 1, .85); if (i + 1 < NV && j + 1 < NU) { link(k, k + NU + 1, soft ? .08 : .3); link(k + 1, k + NU, soft ? .08 : .3); } if (i + 2 < NV) link(k, k + 2 * NU, soft ? .04 : .18); if (j + 2 < NU) link(k, k + 2, soft ? .03 : .22); }
    // More cloth than she is wide: towards the hem the weave is a fifth longer than its outline, so it has to fall in folds.
    if (!lite) for (const l of this.links) if (l[1] === l[0] + 1) l[2] *= 1 + .24 * Math.min(1, Math.max(0, Math.floor(l[0] / NU) - 1) / (NV - 3));
    for (let i = 0; i < this.n; i++) this.restQ.push(this.frame(this.rest, i, new THREE.Quaternion()).invert());
    this.nb = rig.meta.braid ?? 0; this.bp = []; for (let i = 0; i < this.nb; i++) this.bp.push({ bone: rig.bones['braid' + i], rest: R['braid' + i].clone(), p: new THREE.Vector3(), o: new THREE.Vector3() }); for (let i = 1; i < this.nb; i++) this.bp[i].len = this.bp[i].rest.distanceTo(this.bp[i - 1].rest);
    this.bell = rig.bones.bell && !lite ? { bone: rig.bones.bell, rest: R.bell, p: new THREE.Vector3(), o: new THREE.Vector3(), q: new THREE.Quaternion() } : null;
    this.lan = { bone: rig.bones.lantern, rest: R.lantern, p: new THREE.Vector3(), o: new THREE.Vector3(), q: new THREE.Quaternion() };
    // [from joint, to joint, radius a, radius b] body shapes the cloth rests on.
    this.caps = [['hips', 'spine2', .165, .155], ['spine2', 'chest', .155, .165], ['clavicleL', 'upperarmL', .092, .066], ['clavicleR', 'upperarmR', .092, .066], ['upperarmL', 'forearmL', .064, .058], ['upperarmR', 'forearmR', .064, .058], ['hips', 'thighL', .17, .165], ['hips', 'thighR', .17, .165], ['thighL', 'calfL', .165, .115], ['thighR', 'calfR', .165, .115], ['calfL', 'footL', .10, .07], ['calfR', 'footR', .10, .07], ['forearmL', 'handL', .066, .05], ['forearmR', 'handR', .066, .05]].map(([x, y, r, s]) => ({ x, y, r, s, a: new THREE.Vector3(), d: new THREE.Vector3(), l2: 1 }));
  }
  frame(P, i, out) {
    const { NU, NV } = this, r = Math.floor(i / NU), k = i % NU, l = k > 0 ? i - 1 : i, h = k < NU - 1 ? i + 1 : i, u = r > 0 ? i - NU : i, d = r < NV - 1 ? i + NU : i;
    a.set(P[h * 3] - P[l * 3], P[h * 3 + 1] - P[l * 3 + 1], P[h * 3 + 2] - P[l * 3 + 2]).normalize(); b.set(P[u * 3] - P[d * 3], P[u * 3 + 1] - P[d * 3 + 1], P[u * 3 + 2] - P[d * 3 + 2]).normalize(); c.crossVectors(a, b).normalize(); a.crossVectors(b, c); return out.setFromRotationMatrix(m.makeBasis(a, b, c));
  }
  toWorld(out, rest, joint) { const M = this.motion; return out.copy(rest).sub(this.rig.rest[joint]).applyQuaternion(M.world[joint]).add(M.pos[joint]).applyQuaternion(qy).add(M.root); }
  update(dt, speed) {
    const M = this.motion, { p, o, NU, n } = this; qy.setFromAxisAngle(UP, M.yaw); this.t += dt;
    for (const k of this.caps) { if (!k.x) continue; k.a.copy(M.pos[k.x]).applyQuaternion(qy).add(M.root); k.d.copy(M.pos[k.y]).applyQuaternion(qy).add(M.root).sub(k.a); k.l2 = k.d.lengthSq() || 1; }
    if (this.bell) { (this.fwd ??= new THREE.Vector3()).set(0, 0, 1).applyQuaternion(this.motion.world.chest).applyQuaternion(qy); const y0 = this.bell.rest, L = this.load ??= [[.345, 0, 0, .050]].map(([x, , z, r]) => ({ r, s: r, a: new THREE.Vector3(), d: new THREE.Vector3(), l2: 1, p: new THREE.Vector3(x, y0.y - .02, y0.z + z), e: new THREE.Vector3(x, y0.y - .21, y0.z + z) })); for (const k of L) { this.toWorld(k.a, k.p, 'chest'); this.toWorld(k.d, k.e, 'chest').sub(k.a); k.l2 = k.d.lengthSq(); } }
    if (this.rig.meta.gripAxis && !this.lite) { const k = this.haft ??= { r: .030, s: .046, a: new THREE.Vector3(), d: new THREE.Vector3(), l2: 1, g: new THREE.Vector3().fromArray(this.rig.meta.grip), t: new THREE.Vector3().fromArray(this.rig.meta.grip).addScaledVector(new THREE.Vector3().fromArray(this.rig.meta.gripAxis), -.60) }; if (this.caps.at(-1) !== k) this.caps.push(k); this.toWorld(k.a, k.g, 'handR'); this.toWorld(k.d, k.t, 'handR').sub(k.a); k.l2 = k.d.lengthSq(); }
    if (this.rig.meta.shield) this.board();
    a.fromArray(p, 0); if (this.fresh || a.distanceToSquared(M.root) > 16) { this.reset(); for (let i = 0; i < 90; i++) this.step(1 / 60, .5); this.fresh = false; }
    this.acc = Math.min(this.acc + dt, .05); const tick = this.lite ? 1 / 45 : 1 / 72; while (this.acc >= tick) { this.step(tick, 1); this.acc -= tick; } this.write();
  }
  reset() {
    for (let i = 0; i < this.n; i++) { this.toWorld(v, a.fromArray(this.rest, i * 3), 'chest'); if (!this.lite) { const r = Math.floor(i / this.NU) / this.NV, f = .035 * r * Math.sin(i % this.NU * 2.4 + r * 1.3); v.x += Math.sin(this.motion.yaw) * f; v.z += Math.cos(this.motion.yaw) * f; } v.toArray(this.p, i * 3); v.toArray(this.o, i * 3); }
    for (const k of this.bp) { this.toWorld(k.p, k.rest, 'chest'); k.o.copy(k.p); } this.toWorld(this.lan.p, v.copy(this.lan.rest).setY(this.lan.rest.y - .12), 'hips'); this.lan.o.copy(this.lan.p); if (this.bell) { this.toWorld(this.bell.p, v.copy(this.bell.rest).setY(this.bell.rest.y - .22), 'chest'); this.bell.o.copy(this.bell.p); }
  }
  /** Shield face for this frame: cloth stays on the arm side of the boards. */
  board() {
    const s = this.sh ??= { c: new THREE.Vector3(), n: new THREE.Vector3(), rest: new THREE.Vector3().fromArray(this.rig.meta.shield), out: new THREE.Vector3().fromArray(this.rig.meta.shieldOut) }; this.toWorld(s.c, s.rest, 'forearmL'); s.n.copy(s.out).applyQuaternion(this.motion.world.forearmL).applyQuaternion(qy); s.on = this.rig.meshes.gear?.visible !== false;
  }
  behind(k, f) {
    const { c: o, n } = this.sh, p = this.p, dx = p[k] - o.x, dy = p[k + 1] - o.y, dz = p[k + 2] - o.z, d = dx * n.x + dy * n.y + dz * n.z; if (d < -.05 || d > .22 || dx * dx + dy * dy + dz * dz - d * d > .43 * .43) return;
    const e = (d + .05) * .7 * f; p[k] -= n.x * e; p[k + 1] -= n.y * e; p[k + 2] -= n.z * e;
  }
  push(x, y, z, pad, out) {
    for (const k of this.caps) { const dx = x - k.a.x, dy = y - k.a.y, dz = z - k.a.z, t = Math.max(0, Math.min(1, (dx * k.d.x + dy * k.d.y + dz * k.d.z) / k.l2)), ex = dx - k.d.x * t, ey = dy - k.d.y * t, ez = dz - k.d.z * t, r = k.r + (k.s - k.r) * t + pad, d2 = ex * ex + ey * ey + ez * ez; if (d2 < r * r && d2 > 1e-9) { const f = r / Math.sqrt(d2) - 1; x += ex * f; y += ey * f; z += ez * f; } }
    // The bell and coil press the cloak in against her back, never out to the side.
    if (this.load) for (const k of this.load) { const dx = x - k.a.x, dy = y - k.a.y, dz = z - k.a.z, t = Math.max(0, Math.min(1, (dx * k.d.x + dy * k.d.y + dz * k.d.z) / k.l2)), f = this.fwd, ex = dx - k.d.x * t, ey = dy - k.d.y * t, ez = dz - k.d.z * t, s = ex * f.x + ey * f.y + ez * f.z, r = k.r + pad * .4, side = ex * ex + ey * ey + ez * ez - s * s; if (side < r * r) { const e = Math.sqrt(r * r - side) - s; if (e > 0 && s > -r * 3) { x += f.x * e; y += f.y * e; z += f.z * e; } } }
    return out.set(x, y, z);
  }
  step(h, windK) {
    const { p, o, NU, NV, n, links } = this, w = this.wind, gust = (.55 + .45 * Math.sin(this.t * 1.7 + 2 * Math.sin(this.t * .37))) * w.strength * 7 * windK, wx = w.dir.x * gust, wz = w.dir.y * gust, damp = .965, g = -9.81 * h * h;
    for (let i = NU; i < n; i++) {
      const k = i * 3, x = p[k], y = p[k + 1], z = p[k + 2]; let vx = (x - o[k]) * damp, vy = (y - o[k + 1]) * damp, vz = (z - o[k + 2]) * damp;
      // Air pushes along the local cloth normal, so the sheet fills and spills instead of drifting.
      const l = i % NU ? i - 1 : i, r = i % NU < NU - 1 ? i + 1 : i, u = i - NU; a.set(p[r * 3] - p[l * 3], p[r * 3 + 1] - p[l * 3 + 1], p[r * 3 + 2] - p[l * 3 + 2]); b.set(p[u * 3] - x, p[u * 3 + 1] - y, p[u * 3 + 2] - z); c.crossVectors(a, b).normalize(); const fl = Math.sin(this.t * 5.1 + i % NU * .9 + Math.floor(i / NU) * .8) * gust * .22, rel = ((wx + fl * c.x - vx / h) * c.x + (-vy / h) * c.y + (wz + fl * c.z - vz / h) * c.z) * 1.15 * h * h; vx += c.x * rel; vy += c.y * rel; vz += c.z * rel;
      const sp = Math.hypot(vx, vy, vz); if (sp > .11) { vx *= .11 / sp; vy *= .11 / sp; vz *= .11 / sp; } o[k] = x; o[k + 1] = y; o[k + 2] = z; p[k] = x + vx; p[k + 1] = y + vy + g; p[k + 2] = z + vz;
    }
    for (let i = 0; i < NU * 2; i++) { this.toWorld(v, a.fromArray(this.rest, i * 3), 'chest'); const f = i < NU ? 1 : .55; for (let k = 0; k < 3; k++) { const e = i * 3 + k; p[e] += (v.getComponent(k) - p[e]) * f; } }
    for (let it = 0; it < (this.lite ? 3 : 5); it++) {
      for (const [x, y, len, s] of links) { const i = x * 3, j = y * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-5, wi = x < NU ? 0 : 1, wj = y < NU ? 0 : 1; if (!(wi + wj)) continue; const e = (d - len) / d * s / (wi + wj); p[i] += dx * e * wi; p[i + 1] += dy * e * wi; p[i + 2] += dz * e * wi; p[j] -= dx * e * wj; p[j + 1] -= dy * e * wj; p[j + 2] -= dz * e * wj; }
      if (it % 2 === 0) for (let i = NU; i < n; i++) { const k = i * 3; this.push(p[k], p[k + 1], p[k + 2], .022, v); p[k] = v.x; p[k + 1] = v.y; p[k + 2] = v.z; if (this.sh?.on && i >= NU * 2) this.behind(k, i >= NU * 3 ? 1 : .5); }
    }
    // A waxed cloak is heavy: no row may rise past the line of a sheet flying at full stretch behind her.
    { const topY = p[(NU >> 1) * 3 + 1]; for (let i = NU * 2; i < n; i++) { const k = i * 3, drop = this.rest[(NU >> 1) * 3 + 1] - this.rest[k + 1], lim = topY - drop * .30; if (p[k + 1] > lim) { p[k + 1] = lim; o[k + 1] = Math.max(o[k + 1], lim); } } }
    for (let i = n - NU * 2; i < n; i++) { const k = i * 3, gy = this.motion.root.y + .04; if (p[k + 1] < gy) { p[k + 1] = gy; o[k] = p[k]; o[k + 2] = p[k + 2]; } }
    const B = this.bp; if (B.length) this.toWorld(B[0].p, B[0].rest, 'head');
    for (let i = 1; i < B.length; i++) { const k = B[i]; v.copy(k.p); a.subVectors(k.p, k.o).multiplyScalar(.955).clampLength(0, .12); k.o.copy(v); k.p.add(a); k.p.y += g * .8; k.p.x += wx * h * h * .25; k.p.z += wz * h * h * .25; this.toWorld(b, k.rest, 'chest'); k.p.lerp(b, .045); }
    for (let it = 0; it < 6; it++) for (let i = 1; i < B.length; i++) { const s = B[i - 1], k = B[i]; a.subVectors(k.p, s.p); const d = a.length() || 1e-5, e = (d - k.len) / d; if (i === 1) k.p.addScaledVector(a, -e); else { k.p.addScaledVector(a, -e * .5); s.p.addScaledVector(a, e * .5); } this.push(k.p.x, k.p.y, k.p.z, .004, k.p); }
    if (this.lite) return;
    const L = this.lan; this.toWorld(c, L.rest, 'hips'); v.copy(L.p); a.subVectors(L.p, L.o).multiplyScalar(.965).clampLength(0, .03); L.o.copy(v); L.p.add(a); L.p.y += g; for (let it = 0; it < 2; it++) { this.push(L.p.x, L.p.y, L.p.z, -.03, L.p); a.subVectors(L.p, c); a.y = Math.min(a.y, -.8 * Math.hypot(a.x, a.z) - .01); a.setLength(.12); L.p.copy(c).add(a); }
    const K = this.bell; if (K) { this.toWorld(c, K.rest, 'chest'); v.copy(K.p); a.subVectors(K.p, K.o).multiplyScalar(.972).clampLength(0, .02); K.o.copy(v); K.p.add(a); K.p.y += g; a.subVectors(K.p, c); a.y = Math.min(a.y, -1.2 * Math.hypot(a.x, a.z) - .01); a.setLength(.22); K.p.copy(c).add(a); }
  }
  write() {
    const M = this.motion, ch = M.pos.chest; q.multiplyQuaternions(qy, M.world.chest); qi.copy(q).invert(); const { n, p } = this, loc = this.loc ??= new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.fromArray(p, i * 3).sub(M.root); a.copy(ch).applyQuaternion(qy); v.sub(a).applyQuaternion(qi); v.toArray(loc, i * 3); this.bones[i].position.copy(v); }
    for (let i = 0; i < n; i++) { this.frame(loc, i, this.bones[i].quaternion); this.bones[i].quaternion.multiply(this.restQ[i]); }
    // Braid: each joint aims at the next; positions follow the chain exactly.
    const B = this.bp, parent = B.pq ??= new THREE.Quaternion(); parent.multiplyQuaternions(qy, M.world.head); for (let i = 0; i < B.length; i++) {
      const k = B[i], w = k.w ??= new THREE.Quaternion(); if (i < B.length - 1) { a.subVectors(B[i + 1].rest, k.rest).normalize(); b.subVectors(B[i + 1].p, k.p).normalize(); const base = c.copy(a).applyQuaternion(q); w.setFromUnitVectors(base, b).multiply(q); } else w.copy(B[i - 1].w);
      if (i === 0) k.bone.position.copy(k.bone.userData.offset); else { v.subVectors(k.p, B[i - 1].p).applyQuaternion(qi.copy(parent).invert()); k.bone.position.copy(v); } k.bone.quaternion.copy(qi.copy(parent).invert()).multiply(w); parent.copy(w);
    }
    if (this.lite) return;
    const L = this.lan; this.toWorld(c, L.rest, 'hips'); a.subVectors(L.p, c).normalize(); b.set(0, -1, 0); L.q.setFromUnitVectors(b, a).multiply(qy); q.multiplyQuaternions(qy, M.world.hips).invert(); L.bone.quaternion.multiplyQuaternions(q, L.q);
    const K = this.bell; if (K) { this.toWorld(c, K.rest, 'chest'); a.subVectors(K.p, c).normalize(); b.set(0, -1, 0); K.q.setFromUnitVectors(b, a).multiply(qy); q.multiplyQuaternions(qy, M.world.chest).invert(); K.bone.quaternion.multiplyQuaternions(q, K.q); }
  }
}
