// Painted light for lamps beyond the few real ones: a warm pool on the floor and a soft halo at the bulb, all in one instanced draw.
// It multiplies what is already on screen, so boards and rugs keep their paint. Owner: render agent.
import * as THREE from 'three';
import { shared, MAX_LAMPS } from './toon.js';

const MAX = 24, W = 72, H = 48, CELL = 0.5; // lamp plan: 36 x 24 m from (-10, -4), half-metre cells, matches shared.uLampMap
export class LampPools {
  constructor(scene) {
    const p = new THREE.PlaneGeometry(1, 1), g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = p.index; g.setAttribute('position', p.attributes.position); g.instanceCount = 0;
    const f = () => new THREE.InstancedBufferAttribute(new Float32Array(MAX * 8), 4).setUsage(THREE.DynamicDrawUsage); this.a = f(); this.b = f(); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b);
    this.map = new THREE.DataTexture(new Uint8Array(W * H), W, H, THREE.RedFormat); this.map.minFilter = this.map.magFilter = THREE.LinearFilter; this.map.unpackAlignment = 1; this.map.needsUpdate = true; shared.tLamps.value = this.map; this.key = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uRoom: shared.uRoom, uRoof: shared.uRoof, tPaint: shared.tPaint, uLampP: shared.uLampP, uLampC: shared.uLampC, uLampN: shared.uLampN, uPool: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uPoolN: { value: 0 } },
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */`attribute vec4 iA, iB; varying vec3 vW; varying vec2 vQ; varying vec3 vK; flat varying float vI; uniform vec4 uRoom;
        float inRoom(vec2 p){ vec2 a = step(uRoom.xy, p) * step(p, uRoom.zw); return a.x * a.y; }
        void main(){ vQ = position.xy * 2.; vK = vec3(iB.x, iB.y, inRoom(iA.xz)); vI = iB.z; vec3 p = iA.xyz; vec4 mv;
          if (iB.y < .5) { p += vec3(position.x, 0., -position.y) * iA.w * 2.; mv = viewMatrix * vec4(p, 1.); } else { mv = viewMatrix * vec4(p, 1.); mv.xyz *= 1. - .35 / max(-mv.z, 1.); mv.xy += position.xy * iA.w * 2.; }
          vW = p; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`varying vec3 vW; varying vec2 vQ; varying vec3 vK; flat varying float vI; uniform vec4 uRoom, uPool[${MAX}], uLampP[${MAX_LAMPS}]; uniform vec3 uRoof, uLampC[${MAX_LAMPS}]; uniform int uLampN, uPoolN; uniform sampler2D tPaint;
        float pool(float r, float n){ float k = 1. - smoothstep(.12, 1., r + n * .16 * r); k *= k; return mix(k, floor(k * 5. + .5 + n * .5) * .2, .22); }
        void main(){ float r = length(vQ), k;
          if (vK.y < .5) { float n = texture2D(tPaint, vW.xz * .31).b - .5; vec2 a = step(uRoom.xy, vW.xz) * step(vW.xz, uRoom.zw); float here = a.x * a.y, own = 0.; int me = int(vI + .5), best = -1; k = 0.;
            // discs multiply the picture, so overlapping ones would burn it out: the strongest lamp paints each spot, once, with the light of all of them
            for (int i = 0; i < ${MAX}; i++) { if (i >= uPoolN) break; vec4 q = uPool[i]; vec2 d = vW.xz - q.xy; float R = abs(q.z); if (dot(d, d) >= R * R) continue;
              float t = pool(length(d) / R, n) * q.w * mix(1., 1. - abs(here - step(0., q.z)), uRoof.z); k += t; if (t > own) { own = t; best = i; } } // light stays on its own side of the wall
            if (best != me) discard;
            if (k > .55) k = .55 + .15 * (1. - exp(-(k - .55) / .15));
            float L = 0.; for (int i = 0; i < ${MAX_LAMPS}; i++) { if (i >= uLampN) break; vec3 d = (uLampP[i].xyz - vW) * vec3(1., .5, 1.); float q = clamp(1. - dot(d, d) / (uLampP[i].w * uLampP[i].w), 0., 1.); L += uLampC[i].r * q * q * q; }
            k /= 1. + 2.2 * L; } // boards a real lamp already lights need less
          else { k = max(1. - r, 0.); k = (k * k * mix(.32, .5, step(1.5, vK.y)) + pow(k, 6.) * mix(0., .7, step(1.5, vK.y))) * vK.x; }
          if (k < .004) discard; gl_FragColor = vec4((vK.y > .5 && vK.y < 1.5 ? vec3(2., 1.6, 1.) : vec3(2.5, 1.5, .72)) * k, 0.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.name = 'lampPools'; this.mesh.raycast = () => {}; scene.add(this.mesh);
  }
  /** Redraws the plan of unlit lamps, only when a lamp moved or a slot changed hands. */
  plan(lamps, slots) {
    const real = (p) => { for (const s of slots) if (s.p === p) return s.k; return 0; }; let key = lamps.length; for (const p of lamps) key = (key * 31 + Math.round(p.x * 8) * 7 + Math.round(p.z * 8) * 13 + Math.round((1 - real(p)) * 16)) % 1e9;
    if (key === this.key) return; this.key = key; const d = this.map.image.data, r = shared.uRoom.value, roof = shared.uRoof.value.z > 0.5, inside = (x, z) => roof && x > r.x - 0.1 && x < r.z + 0.1 && z > r.y - 0.1 && z < r.w + 0.1; d.fill(0);
    for (const p of lamps) {
      const k = (1 - real(p)) * (p.power ?? 1) * 255, R = p.radius || 2.7; if (k < 4) continue; const cx = (p.x + 10) / CELL, cz = (p.z + 4) / CELL, q = R / CELL, home = inside(p.x, p.z);
      for (let j = Math.max(0, Math.floor(cz - q)); j < Math.min(H, cz + q); j++) for (let i = Math.max(0, Math.floor(cx - q)); i < Math.min(W, cx + q); i++) { const a = 1 - ((i + 0.5 - cx) ** 2 + (j + 0.5 - cz) ** 2) / (q * q); if (a > 0 && inside((i + 0.5) * CELL - 10, (j + 0.5) * CELL - 4) === home) d[j * W + i] = Math.min(255, d[j * W + i] + a * a * k); }
    }
    this.map.needsUpdate = true;
  }
  /** lamps: every light position; slots: the ones lit for real; lamps that carry `power` are painted by their owner and are skipped. */
  update(lamps, slots, lamp, center, radius, mist = 0, dim = 1) {
    if (lamp > 0.01) this.plan(lamps, slots); let n = 0, c = 0; const Q = this.mesh.material.uniforms, r = shared.uRoom.value, roof = shared.uRoof.value.z > 0.5, A = this.a.array, B = this.b.array, put = (x, y, z, s, k, m, id = 0) => { const i = n++ * 4; B[i + 2] = id; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = s; B[i] = k; B[i + 1] = m; };
    if (lamp > 0.05) for (const p of lamps) {
      if (n + 3 > MAX * 2) break; if (Math.abs(p.x - center.x) + Math.abs(p.z - center.z) > 26) continue; if (mist > 0.05 && p.y > 1 && !(roof && p.x > r.x - 0.3 && p.x < r.z + 0.3 && p.z > r.y - 0.3 && p.z < r.w + 4)) put(p.x, p.y, p.z, 2.6, lamp * mist * 1.3 * dim, 2); /* fog glows around street lamps; a disc on the terrace would hang over the lit boards behind it and burn them out */ if (p.power !== undefined) continue;
      let real = 0; for (const s of slots) if (s.p === p) real = s.k; const k = lamp * (1 - real) * dim; if (k < 0.02) continue;
      if (c < MAX) { const R = p.radius || radius * 0.8, home = p.x >= r.x && p.x <= r.z && p.z >= r.y && p.z <= r.w; Q.uPool.value[c].set(p.x, p.z, home ? R : -R, k); put(p.x, 0.035, p.z, R, k, 0, c++); } put(p.x, p.y, p.z, 0.8, k, 1);
    }
    Q.uPoolN.value = c; this.geo.instanceCount = n; if (n) for (const a of [this.a, this.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
