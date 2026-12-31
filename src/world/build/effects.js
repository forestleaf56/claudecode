// Living details: roof grass, chimney smoke, lamp glow with a small pool of real lights, and worn ground around doors.
import * as THREE from 'three';
import { uniforms } from './materials.js';
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function createRoofGrass(ctx, kit, items) {
  const low = ctx.quality === 'low', per = low ? 5 : ctx.quality === 'medium' ? 20 : 31, blades = low ? 5 : 10, pos = [], nor = [], uv = [], idx = [], group = new THREE.Group();
  for (let b = 0; b < blades; b++) {
    const a = hash(b) * 6.28, r = hash(b + 40) * .13, h = .1 + hash(b + 9) * .2, w = .0045 + hash(b + 3) * .0045, l = .05 + hash(b + 70) * .16, f = a + 1.2 + hash(b + 20), cx = Math.cos(a) * r, cz = Math.sin(a) * r, dx = Math.cos(f), dz = Math.sin(f), n = pos.length / 3;
    for (const [t, k] of [[0, 1], [.55, .8], [1, 0]]) for (const s of k ? [-1, 1] : [0]) { pos.push(cx + dx * l * t * t - dz * w * s * k, h * t - .02, cz + dz * l * t * t + dx * w * s * k); nor.push(dx * .25 - dz * s * .35, .9, dz * .25 + dx * s * .35); uv.push(b / blades, t); }
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }); m.name = 'roof-grass';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'uniform float uTime; uniform vec3 uWind; varying vec3 vG; varying float vT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o = (modelMatrix * instanceMatrix[3]).xyz; float r = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453), r2 = fract(r * 57.31 + uv.x); float p = .5 + .5 * sin(o.x * .7 + o.y * 1.1) * cos(o.z * .8); vT = uv.y;
      vG = mix(mix(vec3(.045, .06, .018), vec3(.1, .118, .036), r), vec3(.2, .165, .08), step(.68 - p * .3, r2) * .85) * (.35 + .85 * uv.y);
      float w = uv.y * uv.y * uWind.y * (.10 + .07 * sin(uTime * 2.4 + o.x * .9 + o.z * .7) + .04 * sin(uTime * 6.1 + o.x * 3. + uv.x * 9.)); transformed += vec3(uWind.x, -.2, uWind.z) * mat3(instanceMatrix) * w / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz); }`);
    s.fragmentShader = 'varying vec3 vG; varying float vT;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb = vG;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;');
  };
  const A = new THREE.Vector3(), B = A.clone(), C = A.clone(), N = A.clone(), P = A.clone(), up = new THREE.Vector3(0, 1, 0), S = A.clone(), q = new THREE.Quaternion(), q2 = q.clone(), M = new THREE.Matrix4(), list = [];
  for (const it of items) {
    const geo = kit[it.kind]?.[1]?.turf; if (!geo) continue; const v = geo.attributes.position, ix = geo.index.array, cum = []; let tot = 0;
    for (let i = 0; i < ix.length; i += 3) { A.fromBufferAttribute(v, ix[i]); B.fromBufferAttribute(v, ix[i + 1]); C.fromBufferAttribute(v, ix[i + 2]); const a = B.sub(A).cross(C.sub(A)).length() / 2; if (a > .012) tot += a; cum.push(tot); }
    const n = Math.min(9000, Math.floor(tot * per)), im = new THREE.InstancedMesh(g, m, n); let seed = it.pos.x * 13 + it.pos.z * 7;
    for (let i = 0; i < n; i++) {
      const r = hash(seed++) * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (cum[k] < r) lo = k + 1; else hi = k; }
      let u = hash(seed++), w = hash(seed++); if (u + w > 1) { u = 1 - u; w = 1 - w; } const t = lo * 3; A.fromBufferAttribute(v, ix[t]); B.fromBufferAttribute(v, ix[t + 1]).sub(A); C.fromBufferAttribute(v, ix[t + 2]).sub(A); N.crossVectors(B, C).normalize(); if (N.y < 0) N.negate();
      P.copy(A).addScaledVector(B, u).addScaledVector(C, w); N.lerp(up, .55).normalize(); q.setFromUnitVectors(up, N).multiply(q2.setFromAxisAngle(up, hash(seed++) * 6.28)); S.setScalar(.7 + hash(seed++) * .8); M.compose(P, q, S).premultiply(it.matrix); im.setMatrixAt(i, M);
    }
    im.computeBoundingSphere(); im.receiveShadow = true; im.castShadow = false; im.userData.n = n; group.add(im); list.push(im);
  }
  ctx.scene.add(group); const c = A, far = low ? 22 : 95, near = low ? 3 : 5;
  return { update(cam) { for (const im of list) { const d = c.copy(im.boundingSphere.center).distanceTo(cam) - im.boundingSphere.radius; im.count = Math.floor(im.userData.n * (d >= far ? 0 : d < near ? 1 : Math.min(1, (near / d) ** (low ? 1.9 : 2.1)) * Math.min(1, (far - d) / (far * .3)))); im.visible = im.count > 0; } }, dispose() { g.dispose(); m.dispose(); list.forEach(i => i.dispose()); group.removeFromParent(); } };
}
export function createSmoke(ctx, sources) {
  const n = ctx.lite ? 5 : ctx.quality === 'low' ? 9 : 22, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), src = [], sd = []; g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  for (const s of sources) for (let i = 0; i < n; i++) { src.push(...s); sd.push(i / n, hash(i + s[0]), hash(i * 3 + s[2]), hash(s[0] * 3)); }
  g.setAttribute('aSrc', new THREE.InstancedBufferAttribute(new Float32Array(src), 3)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(sd), 4)); g.instanceCount = sd.length / 4;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms, uSun: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(.5, .55, .6) } },
    vertexShader: `attribute vec3 aSrc; attribute vec4 aSeed; uniform float uTime; uniform vec3 uWind; varying vec2 vU; varying float vA; varying vec4 vS; varying float vMv;
      #include <fog_pars_vertex>
      void main(){ float life = 13. + aSeed.w * 5., a = fract(aSeed.x + uTime / life), w = .35 + uWind.y; vec3 c = aSrc; float r = a * life; c.y += r * (.95 - .035 * r) * (.75 + .4 * aSeed.y); c.xz += uWind.xz * w * (r * .34 + r * r * .035); c.xz += vec2(sin(r * .8 + aSeed.y * 6.), cos(r * .7 + aSeed.z * 6.)) * .16 * r * .5;
      float s = .4 + r * .27, rot = aSeed.y * 6.28 + r * .12 * (aSeed.z - .5); vec2 p = mat2(cos(rot), sin(rot), -sin(rot), cos(rot)) * position.xy * s * 1.5; vec4 mvPosition = viewMatrix * vec4(c, 1.); mvPosition.xy += p; vMv = mvPosition.z; vU = uv; vS = aSeed; vA = smoothstep(0., .05, a) * pow(1. - a, 1.7); gl_Position = projectionMatrix * mvPosition; vec4 worldPosition = vec4(c, 1.);
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uSun; uniform vec3 uAmb; varying vec2 vU; varying float vA; varying vec4 vS; varying float vMv;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
      void main(){ vec2 p = vU - .5; float d = length(p) * 2.; vec2 q = vU * 2.6 + vS.yz * 19.; float f = n(q) * .5 + n(q * 2.1) * .3 + n(q * 4.3) * .2; float a = smoothstep(520., 260., -vMv) * smoothstep(1., .15, d + (f - .5) * 1.1) * vA * .3; if (a < .004) discard;
      gl_FragColor = vec4(uAmb * .9 + uSun * (.14 + .3 * f), a);
      #include <fog_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; ctx.scene.add(mesh); const col = new THREE.Color();
  return { mesh, update() { const h = ctx.time.hour, day = THREE.MathUtils.smoothstep(h, 5.6, 7.5) * (1 - THREE.MathUtils.smoothstep(h, 17.6, 19.6)); if (ctx.sun?.color) col.copy(ctx.sun.color).multiplyScalar(Math.min(1.2, (ctx.sun.intensity ?? 3) * .3)); m.uniforms.uSun.value.copy(col); m.uniforms.uAmb.value.setRGB(.33, .37, .43).multiplyScalar(.06 + .94 * day); }, dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); } };
}
// lamps: [{x,y,z,kind}], a handful of real lights follow whichever lamps matter most to the camera.
export function createLamps(ctx, lamps) {
  const n = ctx.lite ? 1 : ctx.quality === 'low' ? 2 : ctx.quality === 'medium' ? 3 : 5, lights = [], sp = new Float32Array(lamps.length * 3), sz = new Float32Array(lamps.length);
  for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffc08a, 0, 9.5, 2); l.castShadow = false; ctx.scene.add(l); lights.push({ l, lamp: null }); }
  lamps.forEach((p, i) => { sp.set([p.x, p.y, p.z], i * 3); sz[i] = (p.size ?? 1) * (p.fire ? .28 : 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uniforms, uH: { value: 720 } }, vertexShader: 'attribute float aS; uniform float uH; uniform float uTime; varying float vF; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); p.z += .35; gl_Position = projectionMatrix * p; gl_PointSize = aS * uH * 1.5 / max(1., -p.z); vF = (.9 + .1 * sin(uTime * 7. + position.x * 9.)) * smoothstep(120., 60., -p.z); }', fragmentShader: 'uniform float uGlow; varying float vF; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 3.) * uGlow * vF; gl_FragColor = vec4(vec3(1., .5, .17) * a * .5, a); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; ctx.scene.add(pts); const order = lamps.map((_, i) => i), dist = new Float32Array(lamps.length), last = new THREE.Vector3(1e9, 0, 0), cmp = (a, b) => dist[a] - dist[b], fwd = new THREE.Vector3();
  const refresh = () => { lamps.forEach((p, i) => { sz[i] = p.off ? 0 : (p.size ?? 1) * (p.fire ? .28 : 1); }); g.attributes.aS.needsUpdate = true; last.set(1e9, 0, 0); }; refresh();
  return { lights, refresh, update(cam, t) {
    const glow = uniforms.uGlow.value; pts.visible = glow > .01; m.uniforms.uH.value = ctx.renderer.domElement.height;
    if (last.distanceToSquared(cam) > 2) { last.copy(cam); ctx.camera.getWorldDirection(fwd); for (let i = 0; i < lamps.length; i++) { const p = lamps[i], dx = p.x - cam.x, dz = p.z - cam.z; dist[i] = Math.hypot(dx, dz) - (dx * fwd.x + dz * fwd.z) * .35 - (p.size ?? 1) * 3 + (p.off ? 1e6 : 0); } order.sort(cmp); for (let i = 0; i < n; i++) { const p = lamps[order[i]]; lights[i].lamp = p; if (p) lights[i].l.position.set(p.x + (p.out?.[0] ?? 0), p.y + (p.fire ? .55 : 0), p.z + (p.out?.[1] ?? 0)), lights[i].l.distance = p.fire ? 15 : 9.5, lights[i].l.color.setHex(p.fire ? 0xff8a42 : 0xffc08a); } }
    for (let i = 0; i < n; i++) { const o = lights[i]; o.l.intensity = o.lamp && !o.lamp.off ? glow * 7.5 * (o.lamp.size ?? 1) * (o.lamp.fire ? 2.6 : 1) * (.93 + .07 * Math.sin(t * 9 + i * 2.1) * Math.sin(t * 5.3 + i)) : 0; }
  }, dispose() { g.dispose(); m.dispose(); pts.removeFromParent(); lights.forEach(o => { o.l.removeFromParent(); o.l.dispose(); }); } };
}
// Soft-edged worn earth draped on the terrain: patches {x,z,rx,rz,yaw,k}; k above 1 is the dark damp ground at the foot of a house
export function createDirt(ctx, mats, patches) {
  const low = ctx.quality === 'low', pos = [], uv = [], fade = [], idx = [], nor = [], N = new THREE.Vector3(), { ground } = ctx;
  // A patch on even ground needs only a few squares; one square may leave the ground by 2 cm at most on phones, 16 mm elsewhere.
  const sparse = (p, c, s) => { const h = (u, v) => ground.heightAt(p.x + u * p.rx * c + v * p.rz * s, p.z - u * p.rx * s + v * p.rz * c); for (const n of low ? [2, 4] : [2, 4, 8]) { let ok = true; for (let i = 0; i < n && ok; i++) for (let j = 0; j < n && ok; j++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, d = 2 / n, a = h(u, v), b = h(u + d, v), e = h(u, v + d), f = h(u + d, v + d); for (const [x, y] of [[.5, .5], [.25, .25], [.75, .75], [.5, 0], [0, .5], [1, .5], [.5, 1]]) if (Math.abs(h(u + d * x, v + d * y) - (x + y < 1 ? a + (b - a) * x + (e - a) * y : f + (e - f) * (1 - x) + (b - f) * (1 - y))) > (low ? .02 : .016)) { ok = false; break; } } if (ok) return n; } return low ? 8 : 16; };
  for (const p of patches) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), b = pos.length / 3, seg = sparse(p, c, s); for (let i = 0; i <= seg; i++) for (let j = 0; j <= seg; j++) { const u = i / seg * 2 - 1, v = j / seg * 2 - 1, lx = u * p.rx, lz = v * p.rz, x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c; pos.push(x, ground.heightAt(x, z) + .025, z); ground.normalAt(x, z, N); nor.push(N.x, N.y, N.z); uv.push(x / 2.2, z / 2.2); fade.push(u, v, p.k ?? 1); if (i < seg && j < seg && Math.hypot(Math.max(0, Math.abs(u + 1 / seg) - 1 / seg), Math.max(0, Math.abs(v + 1 / seg) - 1 / seg)) < .97) { const a = b + i * (seg + 1) + j; idx.push(a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(fade, 3)); g.setIndex(idx);
  const t = mats.cache.ground, lite = ctx.lite, soft = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, m = lite ? new THREE.MeshLambertMaterial({ map: t.c, ...soft }) : new THREE.MeshStandardMaterial({ map: t.c, normalMap: t.n, roughnessMap: t.r, ...soft }); m.name = 'worn-earth';
  // Seen from near: rounded pebbles pressed into the earth in drifts, dark trodden hollows, and water standing in the lowest of them on level ground.
  const PEBBLES = low ? '' : `
      { float near = smoothstep(34., 12., length(vViewPosition)), drift = smoothstep(.40, .66, gn(vXZ * .55 + 31.) * .6 + gn(vXZ * 1.9) * .4 + .12 * smoothstep(.25, .8, length(vF.xy))); wPud = 0.; wPeb = vec3(0.);
        if (vF.z <= 1.) { float hollow = gn(vXZ * .62 + 3.) * .62 + gn(vXZ * 2.3 + 7.) * .26 + gn(vXZ * 7.) * .12; diffuseColor.rgb *= mix(.60, 1.22, smoothstep(.30, .68, hollow)); float flat_ = smoothstep(.985, .998, vUpY);
          wPud = smoothstep(.315, .275, hollow) * flat_ * smoothstep(.75, .4, length(vF.xy)) * vF.z; float damp = smoothstep(.42, .28, hollow) * flat_; diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .53, .50), damp); wDamp = damp;
          if (near > 0.) for (int o = 0; o < 2; o++) { float sc = o == 0 ? 7.5 : 17.; vec2 q = vXZ * sc, c = floor(q); float best = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = c + vec2(i, j); float r = gh(k + 5.3); if (r > drift * (o == 0 ? .42 : .7)) continue; float an = r * 40., rad = .24 + .24 * gh(k + 1.7); vec2 e = q - k - .5 - (vec2(gh(k), gh(k + 9.1)) - .5) * .5; e = vec2(e.x * cos(an) - e.y * sin(an), (e.x * sin(an) + e.y * cos(an)) * 1.35); float z = 1. - dot(e, e) / (rad * rad); if (z > best) { best = z; vec2 w = vec2(e.x * cos(an) + e.y * sin(an), e.y * cos(an) - e.x * sin(an)) / rad; wPeb = vec3(w, 1.); pTone = gh(k + 3.3); } else if (z > -.8 && best <= 0.) diffuseColor.rgb *= mix(1., .8, near); }
            if (best > 0.) { float k = smoothstep(0., .25, best) * near * (1. - wPud); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.050, .047, .044), vec3(.175, .160, .140), pTone) * mix(1., .62, wDamp) * mix(.7, 1.1, best), k * .9); wPeb.z = k; break; } }
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.014, .012, .009), wPud * .9); } }`;
  m.onBeforeCompile = s => { s.uniforms.uMud = { value: mats.cache.soil.c }; s.vertexShader = 'attribute vec3 aF; varying vec3 vF; varying vec2 vXZ;' + (low ? '' : ' varying float vUpY;') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF; vXZ = position.xz;' + (low ? '' : ' vUpY = normal.y;'));
    s.fragmentShader = 'varying vec3 vF; varying vec2 vXZ; ' + (low ? '' : 'varying float vUpY; float wPud = 0., wDamp = 0., pTone = 0.; vec3 wPeb = vec3(0.); ') + 'uniform sampler2D uMud; float gh(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+1.), f.x), f.y); }\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 mud = texture2D(uMud, vXZ * .55).rgb; ${lite ? 'float w = dot(texture2D(uMud, vXZ * .13).rgb, vec3(3.)), n = clamp(.15 + w, 0., 1.)' : 'float n = gn(vXZ * 1.1) * .5 + gn(vXZ * 3.3) * .3 + gn(vXZ * 9.) * .2'}, l = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb = mix(diffuseColor.rgb, mud * .9, ${lite ? 'clamp(w * 1.6 - .2, 0., .75)' : 'smoothstep(.4, .65, gn(vXZ * .7 + 9.)) * .75'}) * .78; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .5, .2))), diffuseColor.rgb, .8) * ${lite ? 'vec3(.98, 1., 1.02)' : 'vec3(.70, .66, .57)'}; float d = length(vF.xy); diffuseColor.a = smoothstep(.0, .3, (1. - d) * 1.25 + (n - .55) * 1.1 + (l - .15) * .8) * min(1., vF.z) * smoothstep(1., .82, d); if (vF.z > 1.) { diffuseColor.rgb *= .42; diffuseColor.a = (vF.z - 1.) * smoothstep(1., .6, d); } ${lite ? 'if (diffuseColor.a < .012) discard;' : ''} }${PEBBLES}`).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + (low ? 'material.specularColorBlended *= .25; material.specularF90 *= .25;' : 'material.specularColorBlended *= mix(.25, 1., wPud); material.specularF90 *= mix(.25, 1., wPud);'));
    if (!low) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .55, wDamp * .5), .05, wPud);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; normal = normalize(mix(normal, up, wPud * .96)); normal = normalize(normal + (viewMatrix * vec4(wPeb.x, 0., wPeb.y, 0.)).xyz * wPeb.z * .9); }`); };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; ctx.scene.add(mesh); return { mesh, dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); } };
}
// Open hearths: a bed of cracked embers, charred logs, tongues of flame and rising sparks. fires: [x, y, z, scale]
const NOISE = 'float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }\n';
export function createFires(ctx, fires) {
  const low = ctx.quality === 'low', group = new THREE.Group(), quad = (n, seed) => {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), a = [], b = []; g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv;
    for (const f of fires) for (let i = 0; i < n; i++) { a.push(...f); b.push((i + .5) / n, hash(i * 7.1 + f[0] + seed), hash(i * 3.3 + f[2] + seed), hash(i * 11.7 + f[0] * 3 + seed)); }
    g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = b.length / 4; return g;
  };
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms };
  const flame = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, vertexShader: `attribute vec4 aF, aSeed; uniform float uTime; uniform vec3 uWind; varying vec2 vU; varying vec4 vS;
    void main(){ vU = uv; vS = aSeed; float a = aSeed.x * 6.28 + aSeed.y, r = aF.w * .24 * sqrt(aSeed.z), H = aF.w * mix(.95, .42, aSeed.z) * (.8 + .3 * sin(uTime * (3. + aSeed.w * 3.) + aSeed.y * 9.)); vec3 c = aF.xyz + vec3(cos(a) * r, .1 * aF.w, sin(a) * r), e = cameraPosition - c, s = normalize(vec3(e.z, 0., -e.x)); float t = position.y + .5;
      vec3 p = c + s * position.x * aF.w * .42 + vec3(0., t * H, 0.) + vec3(uWind.x, 0., uWind.z) * uWind.y * t * t * .3; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: NOISE + `uniform float uTime; varying vec2 vU; varying vec4 vS; void main(){ float t = vU.y, w = (n(vec2(vU.x * 2.2 + vS.y * 9., t * 1.7 - uTime * 2.1 + vS.z * 20.)) - .5) * .75 * t ${ctx.lite ? '' : '+ (n(vec2(vU.x * 5. + vS.w * 9., t * 4. - uTime * 3.6)) - .5) * .3 * t'}, x = abs(vU.x - .5 + w) * 2., edge = pow(1. - t, .75) * smoothstep(0., .12, t) * .85 + .02;
      float s = n(vec2(vU.x * 7. + vS.w * 30., t * 2.6 - uTime * 3.2)), b = smoothstep(edge, edge * .3, x) * smoothstep(1., .5, t + (s - .5) * .9) * smoothstep(.2, .66, s + (1. - t) * .4); vec3 c = mix(vec3(.75, .1, .012), vec3(1., .42, .07), smoothstep(.15, .6, b)); c = mix(c, vec3(1., .78, .35), smoothstep(.65, 1., b) * (1. - t)); gl_FragColor = vec4(c * b * .8, 1.); }` });
  const spark = new THREE.ShaderMaterial({ ...add, vertexShader: `attribute vec4 aF, aSeed; uniform float uTime; uniform vec3 uWind; varying vec2 vU; varying float vA;
    void main(){ vU = uv; float l = 1.6 + aSeed.y * 1.6, a = fract(uTime / l + aSeed.x), r = a * l; vec3 c = aF.xyz + vec3((aSeed.z - .5) * .5, .25, (aSeed.w - .5) * .5) * aF.w; c.y += r * (.9 + aSeed.w * .6); c.xz += uWind.xz * uWind.y * r * .7 + vec2(sin(r * 5. + aSeed.y * 20.), cos(r * 4.3 + aSeed.z * 20.)) * .09 * r; vA = (1. - a) * smoothstep(0., .08, a);
      vec4 m = viewMatrix * vec4(c, 1.); m.xy += position.xy * .022; gl_Position = projectionMatrix * m; }`, fragmentShader: 'varying vec2 vU; varying float vA; void main(){ gl_FragColor = vec4(vec3(1., .45, .1) * smoothstep(1., .2, length(vU - .5) * 2.) * vA * 1.6, 1.); }' });
  const bed = new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vP = uv - .5; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: NOISE + `uniform float uTime; varying vec2 vP; varying vec3 vW; void main(){ vec2 p = vW.xz * 9.; float a = n(p) * .6 + n(p * 2.3) * .4, c = 1. - smoothstep(0., .13, abs(a - .5)), r = length(vP) * 2., pulse = .6 + .4 * n(vW.xz * 3. + uTime * .5);
      vec3 col = vec3(.018, .016, .015) * (.6 + n(p * 4.)); col += vec3(.75, .13, .015) * c * pulse * smoothstep(1., .35, r); col += vec3(.055, .052, .05) * smoothstep(.6, .8, n(p * 1.4 + 7.)); gl_FragColor = vec4(col, 1.); }` });
  const disc = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), log = new THREE.CylinderGeometry(.055, .07, .95, 7, 1).rotateZ(Math.PI / 2), char = new THREE.MeshStandardMaterial({ color: 0x120e0b, roughness: 1 }), q = disc.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, .12 * (1 - q.getX(i) ** 2 - q.getZ(i) ** 2));
  const beds = new THREE.InstancedMesh(disc, bed, fires.length), logs = new THREE.InstancedMesh(log, char, fires.length * 4), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  fires.forEach((f, i) => { beds.setMatrixAt(i, M.compose(P.set(f[0], f[1] + .05, f[2]), Q.identity(), S.setScalar(f[3] * .42))); for (let k = 0; k < 4; k++) { const a = k * 1.62 + hash(f[0] + k), c = Math.cos(a), s = Math.sin(a); logs.setMatrixAt(i * 4 + k, M.compose(P.set(f[0] + c * .16 * f[3], f[1] + .23 * f[3], f[2] - s * .16 * f[3]), Q.setFromEuler(E.set(0, a, -.5, 'YXZ')), S.setScalar(f[3] * .75))); } });
  const fl = new THREE.Mesh(quad(low ? 5 : 9, 1), flame), sp = new THREE.Mesh(quad(low ? 5 : 14, 5), spark), all = [beds, logs, fl, sp]; for (const o of all) o.frustumCulled = false; fl.renderOrder = 4; sp.renderOrder = 6; group.add(...all); ctx.scene.add(group);
  return { update(cam) { group.visible = fires.some(f => Math.hypot(f[0] - cam.x, f[2] - cam.z) < 90); }, dispose() { group.removeFromParent(); for (const o of all) { o.geometry.dispose(); o.material.dispose(); o.dispose?.(); } } };
}
