// Light of the lamps beyond the few real ones. A plan of the house, one texel per half metre, holds what they give at floor level; toon.js adds it to the
// real lamps before the ceiling, with the same falloff, so a lamp looks the same with and without a slot. The bulbs get a soft halo in one instanced draw. Owner: render agent.
import * as THREE from 'three';
import { shared } from './toon.js';

const MAX = 24, W = 72, H = 48, CELL = 0.5; // lamp plan: 36 x 24 m from (-10, -4), half-metre cells, matches shared.uLampMap
export class LampPools {
  constructor(scene) {
    const p = new THREE.PlaneGeometry(1, 1), g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = p.index; g.setAttribute('position', p.attributes.position); g.instanceCount = 0;
    const f = () => new THREE.InstancedBufferAttribute(new Float32Array(MAX * 8), 4).setUsage(THREE.DynamicDrawUsage); this.a = f(); this.b = f(); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b);
    this.map = new THREE.DataTexture(new Uint16Array(W * H * 2), W, H, THREE.RGFormat, THREE.HalfFloatType); this.map.minFilter = this.map.magFilter = THREE.LinearFilter; this.sum = new Float32Array(W * H * 2); this.map.needsUpdate = true; shared.tLamps.value = this.map; this.key = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, 
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */`attribute vec4 iA, iB; varying vec2 vQ; varying vec2 vK;
        void main(){ vQ = position.xy * 2.; vK = iB.xy; vec4 mv = viewMatrix * vec4(iA.xyz, 1.); mv.xyz *= 1. - .35 / max(-mv.z, 1.); mv.xy += position.xy * iA.w * 2.; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`varying vec2 vQ; varying vec2 vK;
        void main(){ float k = max(1. - length(vQ), 0.), mist = step(1.5, vK.y); k = (k * k * mix(.32, .5, mist) + pow(k, 6.) * .7 * mist) * vK.x;
          if (k < .004) discard; gl_FragColor = vec4(mix(vec3(2., 1.6, 1.), vec3(2.5, 1.5, .72), mist) * k, 0.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.name = 'lampPools'; this.mesh.raycast = () => {}; scene.add(this.mesh);
  }
  /** Redraws the plan, only when a lamp moved or a slot changed hands. Red: lamps whose floor pool the scenery paints itself; green: all others, shaped like the lamp loop in toon.js. */
  plan(lamps, slots, radius) {
    const real = (p) => { for (const s of slots) if (s.p === p) return s.k; return 0; }; let key = lamps.length; for (const p of lamps) key = (key * 31 + Math.round(p.x * 8) * 7 + Math.round(p.z * 8) * 13 + Math.round((1 - real(p)) * 200)) % 1e9;
    if (key === this.key) return; this.key = key; const d = this.sum, r = shared.uRoom.value, roof = shared.uRoof.value.z > 0.5, inside = (x, z) => roof && x > r.x - 0.1 && x < r.z + 0.1 && z > r.y - 0.1 && z < r.w + 0.1; d.fill(0);
    for (const p of lamps) {
      const own = p.power !== undefined, k = (1 - real(p)) * (p.power ?? 1), R = p.radius || (own ? 2.7 : radius); if (k < 0.004) continue; const cx = (p.x + 10) / CELL, cz = (p.z + 4) / CELL, q = R / CELL, home = inside(p.x, p.z), y = own ? 0 : p.y;
      for (let j = Math.max(0, Math.floor(cz - q)); j < Math.min(H, cz + q); j++) for (let i = Math.max(0, Math.floor(cx - q)); i < Math.min(W, cx + q); i++) {
        const l = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cz) ** 2) * CELL * CELL, a = 1 - (l + y * y * 0.25) / (R * R); if (a <= 0 || inside((i + 0.5) * CELL - 10, (j + 0.5) * CELL - 4) !== home) continue; const o = (j * W + i) * 2;
        if (own) d[o] = Math.min(1, d[o] + a * a * k); else { const n = Math.min(1, Math.max(0, y / Math.sqrt(l + y * y + 1e-4) + 0.45)); d[o + 1] += a * a * a * (0.8 + 0.85 * a * a) * (0.3 + 0.7 * n * n * (3 - 2 * n)) * k; }
      }
    }
    const t = this.map.image.data; for (let i = 0; i < d.length; i++) t[i] = THREE.DataUtils.toHalfFloat(d[i]); this.map.needsUpdate = true;
  }
  /** lamps: every light position; slots: the ones lit for real; lamps that carry `power` are painted by their owner and are skipped. */
  update(lamps, slots, lamp, center, radius, mist = 0, dim = 1) {
    if (lamp > 0.01) this.plan(lamps, slots, radius); let n = 0; const r = shared.uRoom.value, roof = shared.uRoof.value.z > 0.5, A = this.a.array, B = this.b.array, put = (x, y, z, s, k, m) => { const i = n++ * 4; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = s; B[i] = k; B[i + 1] = m; };
    if (lamp > 0.05) for (const p of lamps) {
      if (n + 3 > MAX * 2) break; if (Math.abs(p.x - center.x) + Math.abs(p.z - center.z) > 26) continue; if (mist > 0.05 && p.y > 1 && !(roof && p.x > r.x - 0.3 && p.x < r.z + 0.3 && p.z > r.y - 0.3 && p.z < r.w + 4)) put(p.x, p.y, p.z, 2.6, lamp * mist * 1.3 * dim, 2); /* fog glows around street lamps; a disc on the terrace would hang over the lit boards behind it and burn them out */ if (p.power !== undefined) continue;
      let real = 0; for (const s of slots) if (s.p === p) real = s.k; const k = lamp * (1 - real) * dim; if (k < 0.02) continue;
      put(p.x, p.y, p.z, 0.8, k, 1);
    }
    this.geo.instanceCount = n; if (n) for (const a of [this.a, this.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
