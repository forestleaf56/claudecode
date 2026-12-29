// Contact / blob shadows: one instanced draw call for every registered object. Owner: render agent.
//   const h = addContact(object3D, { radius: 0.3, depth: 0.22, strength: 0.6 });  h.stop();
// Follows the object's world position, hides with it. Under lamps the blob stretches away from the nearest light,
// so figures stay grounded at night when the moon casts almost nothing.
import * as THREE from 'three';
import { shared } from './toon.js';
const list = new Set(), MAX = 160;
/** object origin must sit on the floor; `y` lifts the blob (e.g. a cup on a table: attach to the cup, y: 0). */
export function addContact(object, { radius = 0.3, depth = radius * 0.75, strength = 0.6, y = 0 } = {}) {
  const h = { object, radius, depth, strength, y, stop() { list.delete(h); } }; list.add(h); return h;
}
const p = new THREE.Vector3();
export class ContactShadows {
  constructor(scene) {
    const q = new THREE.PlaneGeometry(2, 2), g = this.geo = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = 0;
    const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.a = at('iA'); this.b = at('iB');
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */`attribute vec4 iA, iB; varying vec2 vP; varying vec4 vS; varying vec2 vD; // iA: xyz   iB: radii, strength, lamp angle packed with stretch
        void main(){ vec2 r = iB.xy; float R = max(r.x, r.y) * 1.5, L = floor(iB.w) * .01; float an = fract(iB.w) * 6.28319; vD = vec2(cos(an), sin(an)); vec2 q = position.xy * (R + L); vP = q; vS = vec4(r, iB.z, L); 
          gl_Position = projectionMatrix * viewMatrix * vec4(iA.x + q.x, iA.y + .014, iA.z + q.y, 1.);}`,
      fragmentShader: /* glsl */`varying vec2 vP; varying vec4 vS; varying vec2 vD; 
        void main(){ vec2 r = max(vS.xy, vec2(.02)); float d = length(vP / r); float a = min(exp(-d * d * 1.25) * vS.z * 1.45, .93) * (1. - smoothstep(1.2, 1.5, d));
          if (vS.w > .03) { float t = dot(vP, vD), u = abs(dot(vP, vec2(-vD.y, vD.x))); float k = clamp(t / vS.w, 0., 1.), w = r.x * (.85 + .5 * k); float b = (1. - smoothstep(w * (.55 - .3 * k), w, u)) * smoothstep(-.12, .1, t) * (1. - smoothstep(.35, 1., k)) * .95; a = 1. - (1. - a) * (1. - b * min(vS.z, .95)); }
          if (a < .01) discard; gl_FragColor = vec4(vec3(.055, .03, .075) * .35 * a, a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.name = 'contacts'; this.mesh.raycast = () => {}; scene.add(this.mesh); this.scene = scene;
  }
  update(lamp) {
    let n = 0; const A = this.a.array, B = this.b.array, LP = shared.uLampP.value, LN = shared.uLampN.value, night = Math.min(1, Math.max(0, (lamp - 0.35) / 0.5));
    for (const h of list) {
      if (n >= MAX) break; let o = h.object, root = null; while (o) { if (!o.visible) break; root = o; o = o.parent; } if (o || root !== this.scene) continue;
      p.setFromMatrixPosition(h.object.matrixWorld); const m = h.object.matrixWorld.elements, i = n * 4, sc = Math.hypot(m[0], m[1], m[2]); let best = 9, L = 0, an = 0, st = h.strength * (1 + 0.55 * night), wd = 1 + 0.14 * night;
      if (night > 0) for (let k = 0; k < LN; k++) { const dx = p.x - LP[k].x, dz = p.z - LP[k].z, d = Math.hypot(dx, dz); if (d < best && d < 4.2) { best = d; an = Math.atan2(dz, dx); L = Math.min(1.15, 0.12 + d * 0.42) * night * Math.min(1, h.radius / 0.22) * (1 - Math.max(0, d - 3) / 1.2); } }
      A[i] = p.x; A[i + 1] = p.y + h.y; A[i + 2] = p.z; A[i + 3] = 0; B[i] = h.radius * sc * wd; B[i + 1] = h.depth * sc * wd; B[i + 2] = st; B[i + 3] = Math.floor(Math.max(0, L) * 100) + Math.min(0.999, (an / 6.28319 + 1) % 1); n++;
    }
    this.geo.instanceCount = n; if (n) for (const a of [this.a, this.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
