// Shadow map in two parts. Furniture and buildings are drawn into a map of their own and only again when the sun, the view or a piece has moved; every
// frame that depth is copied into the live map and just people, loose things and swaying leaves are drawn on top. Frames cost about the same and a
// running hero is never behind his shadow. Works by wrapping renderer.shadowMap.render, so materials, hooks and culling stay three's own. Owner: render agent.
import * as THREE from 'three';
import { quality } from '../core/quality.js';

export const SHADE_ONLY = 5; // layer of ink shells that still cast a shadow but are not drawn: on low the screen-space line does their work
const REST = 20, DRIFT = 0.3, TURN = Math.cos(0.0022), LEAP = 1.5; // frames a piece must lie still; metres and radians the light may move before a rebuild
const tmp = new THREE.Vector3(), pose = () => ({ pos: new THREE.Vector3(), at: new THREE.Vector3(), dir: new THREE.Vector3(), eye: new THREE.Vector3(), q: new THREE.Quaternion(), ext: 0, size: 0 });

export class ShadowCache {
  constructor(renderer, lighting) {
    this.r = renderer; this.L = lighting; this.n = 0; this.rec = new WeakMap(); this.frame = 0; this.front = null; this.back = null; this.set = new Set(); this.building = null; this.pose = pose(); this.eye = new THREE.PerspectiveCamera(); this.stats = { full: 0, slices: 0 };
    lighting.sun.shadow.camera.layers.enable(SHADE_ONLY); const sm = renderer.shadowMap; this.base = sm.render; this.busy = false;
    sm.render = (lights, scene, cam) => { if (this.busy || !lights.length || (!sm.autoUpdate && !sm.needsUpdate)) return; if (!this.on || lights.length !== 1 || lights[0] !== lighting.sun) { this.base.call(sm, lights, scene, cam); return; } this.busy = true; try { this.draw(lights, scene, cam); } catch (e) { console.warn('shadow cache off:', e.message); this.on = false; this.reset(); sm.needsUpdate = true; this.base.call(sm, lights, scene, cam); } finally { this.busy = false; sm.needsUpdate = false; } };
    renderer.domElement.addEventListener('webglcontextrestored', () => this.reset()); this.on = true;
  }
  reset() { for (const m of [this.front, this.back]) if (m) { m.depthTexture.dispose(); m.dispose(); } this.front = this.back = this.building = null; this.set.clear(); }
  /** Light too weak to see its shadows: the live map is only touched now and then. */
  due(scene) { if (quality.smooth) return this.calm(scene); const L = this.L; this.list = this.collect(scene); return ++this.n >= (L.keyLevel < 0.075 && L.flash <= 0 ? 6 : 1) || !L.sun.shadow.map ? ((this.n = 0), true) : false; }
  /** smooth: one map with everything that stands, drawn again only when the sun, the view or a piece has moved. People have their soft blob and cast nothing here. */
  calm(scene) {
    const s = this.L.sun, map = s.shadow.map, p = this.pose, d = tmp.subVectors(s.position, s.target.position).normalize(), moved = !map || p.ext !== this.L.extent || p.at.distanceTo(s.target.position) > 1.2 || p.dir.dot(d) < 0.99998; if (!moved && ++this.n < 40) return false;
    this.n = 0; const l = (this.list = this.collect(scene)), cast = l.still.concat(l.loose.filter((o) => !o.isSkinnedMesh && (o.customDepthMaterial || o.material.userData?.depth))); l.cast = cast; if (moved || cast.length !== this.set.size || cast.some((o) => !this.set.has(o))) return true; this.list = null; return false;
  }
  collect(scene) {
    const still = [], loose = [], low = quality.name === 'low'; this.frame++;
    scene.traverseVisible((o) => {
      if (!o.isMesh) return; const shell = o.userData.isOutline && (o.castShadow || !o.isSkinnedMesh); /* a prop's line; a figure's shell never casts */ if (shell) { const want = low ? 1 << SHADE_ONLY : 1; if (o.layers.mask !== want && (o.layers.mask === 1 || o.layers.mask === 1 << SHADE_ONLY)) o.layers.mask = want; }
      if (!o.castShadow) return; if ((o.isSkinnedMesh && !shell) || o.morphTargetInfluences?.length || o.customDepthMaterial || o.material.userData?.depth) { loose.push(o); return; }
      const e = o.matrixWorld.elements, g = o.geometry, ver = g.id * 64 + (g.attributes.position.version % 64) + (o.isInstancedMesh ? o.instanceMatrix.version * 0.001 + o.count * 1e6 : 0); let c = this.rec.get(o), bend = 0; if (o.isSkinnedMesh) { const B = o.skeleton.bones; for (let i = 0; i < B.length; i++) { const b = B[i].matrixWorld.elements; bend += (i + 1) * (b[0] + 1.7 * b[1] + 2.3 * b[2] + 3.1 * b[4] + 0.7 * b[5] + 1.3 * b[6] + 1.9 * b[9] + 0.9 * b[10] + 2.9 * b[12] + 1.1 * b[13] + 3.7 * b[14]); } } // ovens and tills bend on bones: watch those too
      if (!c) { this.rec.set(o, (c = { m: Float32Array.from(e), ver, bend, still: REST })); if (this.set.size) c.still = 0; }
      let same = c.ver === ver && Math.abs(c.bend - bend) < 1e-3; for (let i = 0; same && i < 16; i++) if (Math.abs(c.m[i] - e[i]) > 1e-4) same = false; if (!same) { c.m.set(e); c.ver = ver; c.bend = bend; c.still = 0; } else c.still++;
      if (c.still >= (quality.smooth ? 1 : REST)) still.push(o); else loose.push(o);
    });
    return { still, loose };
  }
  target(like) { const w = like.width, t = new THREE.WebGLRenderTarget(w, like.height), a = like.depthTexture, d = (t.depthTexture = new THREE.DepthTexture(w, like.height, a.type)); d.format = a.format; d.compareFunction = a.compareFunction; d.minFilter = d.magFilter = THREE.NearestFilter; d.name = 'stillShadow'; return t; }
  /** Draws exactly `list` into map. from: a finished map whose depth is laid down first instead of clearing; keep: add to what is there. */
  pass(lights, scene, cam, map, list, all, from, keep) {
    const r = this.r, sm = r.shadowMap, s = this.L.sun.shadow, live = s.map, clear = r.clear, gl = r.getContext(), prop = r.properties; for (const o of all) o.castShadow = false; for (const o of list) o.castShadow = true;
    if (from || keep) r.clear = () => { if (keep) return; const f = prop.get(from).__webglFramebuffer, t = prop.get(map).__webglFramebuffer; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.blitFramebuffer(0, 0, map.width, map.height, 0, 0, map.width, map.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t); };
    s.map = map; sm.needsUpdate = true; try { this.base.call(sm, lights, scene, cam); } finally { if (from || keep) delete r.clear; if (r.clear !== clear) r.clear = clear; if (live) s.map = live; for (const o of all) o.castShadow = true; }
  }
  stand(p) { const sun = this.L.sun; sun.position.copy(p.pos); sun.target.position.copy(p.at); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); }
  draw(lights, scene, cam) {
    if (quality.smooth) {
      const { cast, still, loose } = this.list?.cast ? this.list : { ...this.collect(scene), cast: null }, L = this.L.sun, eye = this.eye, p = this.pose; this.list = null; eye.copy(cam, false); eye.fov = cam.fov * 1.25; eye.updateProjectionMatrix(); eye.matrixWorld.copy(cam.matrixWorld); eye.matrixWorldInverse.copy(cam.matrixWorldInverse); eye.layers.mask = cam.layers.mask;
      const l = cast || still; this.pass(lights, scene, eye, L.shadow.map, l, still.concat(loose)); this.set = new Set(l); p.at.copy(L.target.position); p.dir.subVectors(L.position, L.target.position).normalize(); p.ext = this.L.extent; this.stats.full++; return;
    }
    const L = this.L, sun = L.sun, s = sun.shadow, { still, loose } = this.list || this.collect(scene), all = still.concat(loose), now = { ...pose() }; now.pos.copy(sun.position); now.at.copy(sun.target.position); now.dir.subVectors(now.pos, now.at).normalize(); cam.matrixWorld.decompose(now.eye, now.q, tmp); now.ext = L.extent; now.size = s.mapSize.x;
    const lost = () => this.front && !this.r.properties.get(this.front).__webglFramebuffer; if (!s.map || lost()) { this.reset(); if (!s.map) { this.pass(lights, scene, cam, null, all, all); } }
    if (this.front && (this.front.width !== s.map.width || s.map.width !== s.mapSize.x)) { this.reset(); if (s.map.width !== s.mapSize.x) this.pass(lights, scene, cam, s.map, all, all); }
    // a wider eye than the camera's: the scenery culls casters by what the picture can show, and this map has to last while the view drifts
    const eye = this.eye; eye.copy(cam, false); eye.fov = cam.fov * 1.12; eye.updateProjectionMatrix(); eye.matrixWorld.copy(cam.matrixWorld); eye.matrixWorldInverse.copy(cam.matrixWorldInverse); eye.layers.mask = cam.layers.mask;
    const f = this.pose, gone = (a, b) => a.ext !== b.ext || a.size !== b.size || a.at.distanceTo(b.at) > LEAP || a.eye.distanceTo(b.eye) > LEAP * 2 || Math.abs(a.q.dot(b.q)) < 0.9994 || a.dir.dot(b.dir) < 0.9995;
    const stale = () => { if (f.at.distanceTo(now.at) > DRIFT || f.eye.distanceTo(now.eye) > DRIFT * 2 || Math.abs(f.q.dot(now.q)) < 0.99997 || f.dir.dot(now.dir) < TURN) return true; if (still.length !== this.set.size) return true; for (const o of still) if (!this.set.has(o)) return true; return false; };
    this.list = null; const here = new Set(still), left = (set) => { for (const o of set) if (!here.has(o)) return true; return false; }; if (this.building && left(this.building.set)) this.building = null;
    const jump = !this.front || gone(f, now) || left(this.set); if (jump) { // all at once, also when a piece was moved or put away: its old shadow must not linger
      this.building = null; this.front ||= this.target(s.map); this.pass(lights, scene, eye, this.front, still, all); this.set = new Set(still); Object.assign(this.pose, now); this.stats.full++;
    } else if (this.building || stale()) { // or in three shares, so no single frame pays for it
      if (quality.name === 'high') { this.pass(lights, scene, eye, this.front, still, all); this.set = new Set(still); Object.assign(this.pose, now); this.stats.full++; } else {
        let b = this.building; if (!b) { const share = [[0, []], [0, []], [0, []]], size = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count); for (const o of [...still].sort((p, q) => size(q) - size(p))) { share.sort((p, q) => p[0] - q[0]); share[0][0] += size(o); share[0][1].push(o); } b = this.building = { pose: now, share: share.map((q) => q[1]), i: 0, set: new Set() }; this.back ||= this.target(s.map); }
        this.stand(b.pose); const list = b.share[b.i].filter((o) => still.includes(o)); this.pass(lights, scene, eye, this.back, list, all, null, b.i > 0); list.forEach((o) => b.set.add(o)); this.stats.slices++;
        if (++b.i === b.share.length) { [this.front, this.back] = [this.back, this.front]; this.set = b.set; Object.assign(this.pose, b.pose); this.building = null; }
      }
    }
    this.stand(this.pose); const out = this.set, top = still.filter((o) => !out.has(o)).concat(loose); this.pass(lights, scene, eye, s.map, top, all, this.front); this.stand(now);
  }
}
