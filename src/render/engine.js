// Renderer, camera rig, quality and adaptive resolution. Owner: render agent. Public API documented in ARCHITECTURE.md.
import * as THREE from 'three';
import { quality, setTier } from '../core/quality.js';
import { damp, clamp } from '../core/rng.js';
import { shared, refreshToon } from './toon.js';
import { outlineUniforms } from './outline.js';
import { Post } from './post.js';
import { Lighting } from './lighting.js';
import { ContactShadows } from './contact.js';
import { ShadowCache } from './shadows.js';

export class Engine {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer; r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x8fc4e8);
    this.camera = new THREE.PerspectiveCamera(26, 1, 2, 160);
    this.post = new Post(r); this.lighting = new Lighting(this.scene); this.post.shadow.light = this.lighting.sun; this.post.grade = this.lighting.now; this.time = 0;
    this.contacts = new ContactShadows(this.scene); this.shadows = new ShadowCache(r, this.lighting); this.adapt = new AdaptiveScale(); this.rig = new CameraRig(this.camera); this.resize();
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
  }
  /** Lowers the internal resolution when frames take > 22 ms and raises it again when there is headroom. */
  set adaptive(on) { this.adapt.on = !!on; if (!on) { this.adapt.reset(); this.post.setSize(this.outW, this.outH, 1); } }
  get adaptive() { return this.adapt.on; }
  resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), d = Math.min(devicePixelRatio || 1, quality.dpr);
    this.renderer.setPixelRatio(d); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.rig.aspect = w / h; this.camera.updateProjectionMatrix();
    this.outW = Math.round(w * d); this.outH = Math.round(h * d); this.post.setSize(this.outW, this.outH, this.adapt.scale);
  }
  /**
   * Draws the first frame in small steps, one material or screen effect at a time, so a slow driver keeps the page alive and a stuck one can be named.
   * step(name, 0..1) runs before each step and may be async. Throws Error('gpu:<name>') when a step does not finish within `limit` ms.
   */
  async warmUp(step, limit = 12000) {
    const r = this.renderer, gl = r.getContext(), post = this.post, quads = Object.entries(post).filter(([, q]) => q?.material?.isShaderMaterial), seen = new Map(), all = [];
    if (!import.meta.env?.DEV) r.debug.checkShaderErrors = false; // reading logs forces a stall
    const finish = async (name) => { // waits for the GPU without blocking the page
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); gl.flush();
      while (!gl.isContextLost() && f && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED) { if (performance.now() - t0 > limit) throw new Error('gpu:' + name); await new Promise((k) => setTimeout(k, 4)); }
      if (f) gl.deleteSync(f); if (gl.isContextLost()) throw new Error('gpu:' + name);
    };
    this.scene.updateMatrixWorld(); this.contacts.update(this.lighting.lamp);
    this.scene.traverseVisible((o) => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.layers.test(this.camera.layers)) return; all.push([o, o.layers.mask, o.frustumCulled]); const m = [].concat(o.material)[0], k = m.uuid + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : ''); if (!seen.has(k)) seen.set(k, [o, m.name || o.name || o.parent?.name || m.type]); });
    this.shadows.on = false; const total = seen.size + quads.length + 1; let n = 0; const small = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false });
    try {
      for (const [o] of all) o.layers.mask = 0;
      for (const [o, name] of seen.values()) { // shadow and colour shader of one object
        await step(name, n++ / total); o.layers.mask = this.camera.layers.mask; o.frustumCulled = false;
        r.setRenderTarget(post.main); r.clear(); r.render(this.scene, this.camera); o.layers.mask = 0; await finish(name);
      }
    } finally { for (const [o, mask, cull] of all) { o.layers.mask = mask; o.frustumCulled = cull; } this.shadows.reset(); this.shadows.on = true; } // most casters were hidden: nothing drawn here may be kept
    if (!quality.plain) for (const [name, q] of quads.filter(([k]) => (k === 'swift') === quality.smooth)) { await step('screen ' + name, n++ / total); post.pass(q, small); await finish('screen ' + name); }
    small.dispose(); await step('whole picture', 1); this.render(); await finish('whole picture');
  }
  /** 'smooth' | 'low' | 'medium' | 'high' | 'auto'. Rebuilds shadow map, targets and shader variants (not already-built geometry density). */
  setQuality(name) { setTier(name); this.adapt.reset(); this.shadows.reset(); this.lighting.applyQuality(); refreshToon(); this.resize(); this.onQuality?.(quality); return quality; }
  update(dt) {
    this.time += dt; shared.uTime.value = this.time; this.rig.update(dt); this.lighting.update(dt, this.rig.pos, this);
    this.post.focus.dist = this.rig.focusDist; this.focus(); outlineUniforms.uScale.value = (quality.msaa ? 1 : 1.25) / Math.sqrt(this.rig.fit); // without multisampling a line thinner than a pixel breaks into dashes
  }
  /** Depth of field: at play distance the whole hall stays sharp and only the town behind and the near foreground melt; close-ups isolate the subject. */
  focus() {
    const f = this.post.focus, rig = this.rig, cam = this.camera, e = cam.matrixWorld.elements, r = shared.uRoom.value, d0 = rig.focusDist, w = shared.uRoof.value.z > 0.5 ? clamp((rig.dist - 10.5) / 3) : 0;
    const depth = (x, y, z) => -((x - cam.position.x) * e[8] + (y - cam.position.y) * e[9] + (z - cam.position.z) * e[10]), base = rig.dofRange * clamp(rig.dist / 19, 0.5, 1.15);
    const inHall = clamp(1 - Math.max(0, r.x - rig.pos.x, rig.pos.x - r.z, rig.pos.z - r.w - 2) / 5), k = w * inHall; // follows the camera target out into the garden and street
    f.far = Math.max(base, base + (Math.max(base, depth(r.x, 0, r.y) - d0 + 0.6) - base) * k); f.near = Math.max(base, base + (Math.max(base, d0 - depth(r.z, 0.5, r.w) + 0.2) - base) * k); f.farRamp = base * 2.2; f.nearRamp = base * 1.1;
    const tall = clamp((1.2 - rig.aspect) / 0.35); if (tall > 0) { const half = (cam.fov * Math.PI) / 360, low = cam.position.y / Math.sin(Math.min(1.5, rig.pitch + half)) * Math.cos(half); f.near = Math.max(f.near, (d0 - low + 0.3) * tall); f.nearRamp *= 1 + tall; } // a tall phone sees its own feet: ground stays sharp down to the bottom edge
  }
  render() { if (this.adapt.tick(performance.now(), quality.smooth ? 3 : 4)) { if (this.adapt.stuck) { this.adapt.stuck = false; this.onStruggle?.(); } this.post.setSize(this.outW, this.outH, this.adapt.scale); } this.scene.matrixWorldAutoUpdate = false; this.scene.updateMatrixWorld(); /* once, here, so blobs sit under this frame's pose */ this.contacts.update(this.lighting.lamp);
    const sm = this.renderer.shadowMap; sm.autoUpdate = false; sm.needsUpdate = this.shadows.due(this.scene); this.post.render(this.scene, this.camera, this.time); sm.autoUpdate = true; }
}

/** Resolution controller. Steps down fast, climbs slowly, and remembers a step that failed so it cannot oscillate. */
export class AdaptiveScale {
  constructor() { this.on = false; this.steps = [1, 0.86, 0.74, 0.64, 0.55]; this.reset(); }
  reset() { this.i = 0; this.ema = 16; this.last = 0; this.slow = 0; this.good = 0; this.late = 0; this.stuck = false; this.wait = 4000; this.raisedAt = -1e9; this.skip = 0; }
  get scale() { return this.steps[this.i]; }
  /** last: the smallest step allowed. Sets `stuck` once when even that one stays too slow for some seconds. */
  tick(now, last = this.steps.length - 1) {
    const ms = now - this.last; this.last = now; if (!this.on || ms > 250 || ms <= 0) return false; // tab switch, load hitch
    if (this.skip > 0) { this.skip--; return false; } // frames right after a resize are not representative
    this.ema += (Math.min(ms, 80) - this.ema) * 0.08;
    if (this.i >= last && this.ema > 25) { this.late += ms; if (this.late > 5000) { this.late = -60000; return (this.stuck = true); } } else this.late = Math.max(Math.min(this.late, 0), this.late - ms);
    if (this.ema > 22) { this.good = 0; this.slow += ms; if (this.slow > 700 && this.i < last) { if (now - this.raisedAt < 12000) this.wait = Math.min(this.wait * 3, 240000); return this.go(this.i + 1); } } // a raise that failed: triple the patience
    else { this.slow = Math.max(0, this.slow - ms); this.good = this.ema < 18.2 ? this.good + ms : 0; if (this.good > this.wait && this.i > 0) { this.raisedAt = now; return this.go(this.i - 1); } }
    return false;
  }
  go(i) { this.i = i; this.slow = this.good = 0; this.skip = 6; this.ema = 17.5; return true; }
}

/** Fixed-yaw 2.5D diorama camera. target follows smoothly; dist = metres from the target. */
export class CameraRig {
  constructor(camera) {
    this.camera = camera; this.yaw = 0.5; this.pitch = 0.62; this.dist = 21; this.pos = new THREE.Vector3(6, 0.8, 5);
    this.to = { pos: this.pos.clone(), dist: 21, yaw: 0.5, pitch: 0.62 }; this.bounds = { x: [-10, 26], z: [-6, 16] }; this.shake = 0; this.dofRange = 4; this.aspect = 1.6; this.stiff = 4; this.t = 0;
  }
  look(x, z, { y = 0.8, dist, yaw, pitch, snap = false } = {}) {
    this.to.pos.set(clamp(x, ...this.bounds.x), y, clamp(z, ...this.bounds.z)); if (dist) this.to.dist = dist; if (yaw !== undefined) this.to.yaw = yaw; if (pitch !== undefined) this.to.pitch = pitch;
    if (snap) { this.pos.copy(this.to.pos); this.dist = this.to.dist; this.yaw = this.to.yaw; this.pitch = this.to.pitch; } this.update(0);
  }
  get focusDist() { return this.dist * this.fit; }
  get fit() { return this.aspect < 1.3 ? Math.min(1.75, 1.3 / this.aspect) : 1; } // portrait pulls back
  update(dt) {
    const k = this.stiff, p = this.pos, q = this.to.pos; this.t += dt; p.x = damp(p.x, q.x, k, dt); p.y = damp(p.y, q.y, k, dt); p.z = damp(p.z, q.z, k, dt);
    this.dist = damp(this.dist, this.to.dist, 3, dt); this.yaw = damp(this.yaw, this.to.yaw, 3, dt); this.pitch = damp(this.pitch, this.to.pitch, 3, dt); this.shake = damp(this.shake, 0, 6, dt);
    const d = this.focusDist, c = Math.cos(this.pitch), sx = Math.sin(this.t * 61) * this.shake * 0.1;
    this.camera.position.set(p.x + Math.sin(this.yaw) * c * d + sx, p.y + Math.sin(this.pitch) * d, p.z + Math.cos(this.yaw) * c * d);
    this.camera.lookAt(p); this.camera.updateMatrixWorld();
  }
}
