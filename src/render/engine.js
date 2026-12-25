// Renderer, camera rig, light rig. Owner: render agent. Public API documented in ARCHITECTURE.md.
import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { damp, clamp } from '../core/rng.js';
import { shared } from './toon.js';
import { Post } from './post.js';
import { Lighting } from './lighting.js';

export class Engine {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer; r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x8fc4e8);
    this.camera = new THREE.PerspectiveCamera(26, 1, 2, 160);
    this.post = new Post(r); this.lighting = new Lighting(this.scene); this.time = 0;
    this.rig = new CameraRig(this.camera); this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, quality.dpr);
    this.renderer.setPixelRatio(d); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.rig.aspect = w / h; this.camera.updateProjectionMatrix();
    this.post.setSize(Math.round(w * d), Math.round(h * d));
  }
  update(dt) {
    this.time += dt; shared.uTime.value = this.time; this.rig.update(dt); this.lighting.update(dt, this.rig.pos, this);
    this.post.focus.dist = this.rig.focusDist; this.post.focus.range = this.rig.dofRange;
  }
  render() { this.post.render(this.scene, this.camera, this.time); }
}

/** Fixed-yaw 2.5D diorama camera. target follows smoothly; dist = metres from the target. */
export class CameraRig {
  constructor(camera) {
    this.camera = camera; this.yaw = 0.5; this.pitch = 0.62; this.dist = 21; this.pos = new THREE.Vector3(6, 0.8, 5);
    this.to = { pos: this.pos.clone(), dist: 21, yaw: 0.5, pitch: 0.62 }; this.bounds = { x: [-2, 20], z: [-1, 16] }; this.shake = 0; this.dofRange = 6; this.aspect = 1.6; this.stiff = 4; this.t = 0;
  }
  look(x, z, { y = 0.8, dist, yaw, pitch, snap = false } = {}) {
    this.to.pos.set(clamp(x, ...this.bounds.x), y, clamp(z, ...this.bounds.z)); if (dist) this.to.dist = dist; if (yaw !== undefined) this.to.yaw = yaw; if (pitch !== undefined) this.to.pitch = pitch;
    if (snap) { this.pos.copy(this.to.pos); this.dist = this.to.dist; this.yaw = this.to.yaw; this.pitch = this.to.pitch; } this.update(0);
  }
  get focusDist() { return this.dist * this.fit; }
  get fit() { return this.aspect < 1.3 ? Math.min(1.75, 1.3 / this.aspect) : 1; } // portrait pulls back
  update(dt) {
    const k = this.stiff; this.t += dt; ['x', 'y', 'z'].forEach((a) => { this.pos[a] = damp(this.pos[a], this.to.pos[a], k, dt); });
    this.dist = damp(this.dist, this.to.dist, 3, dt); this.yaw = damp(this.yaw, this.to.yaw, 3, dt); this.pitch = damp(this.pitch, this.to.pitch, 3, dt); this.shake = damp(this.shake, 0, 6, dt);
    const d = this.focusDist, c = Math.cos(this.pitch), sx = Math.sin(this.t * 61) * this.shake * 0.1;
    this.camera.position.set(this.pos.x + Math.sin(this.yaw) * c * d + sx, this.pos.y + Math.sin(this.pitch) * d, this.pos.z + Math.cos(this.yaw) * c * d);
    this.camera.lookAt(this.pos); this.camera.updateMatrixWorld();
  }
}
