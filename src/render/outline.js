// Inverted-hull ink lines with near-constant screen width and a hand-inked weight. Mesh, SkinnedMesh and InstancedMesh. Owner: render agent.
import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { shared } from './toon.js';
const mats = new Map();
export const outlineUniforms = { uScale: { value: 1 } };

function material(width, ink, flags) {
  const k = `${width}|${ink.getHexString()}|${flags.color ? 1 : 0}`;
  if (mats.has(k)) return mats.get(k);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexColors: !!flags.color, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uWidth: { value: width }, uColor: { value: ink }, uScale: outlineUniforms.uScale, uSunDir: shared.uSunDir, uFxLight: shared.uFxLight, uLampFar: shared.uLampFar, uRoom: shared.uRoom, uRoof: shared.uRoof },
    vertexShader: /* glsl */`
      #include <common>
      #include <fog_pars_vertex>
      #include <skinning_pars_vertex>
      #include <morphtarget_pars_vertex>
      attribute vec3 aSmooth; uniform float uWidth, uScale; uniform vec3 uSunDir, uRoof; uniform vec4 uRoom; varying float vHaze; varying float vLit; varying vec3 vSurf;
      void main(){
        vec3 objectNormal = aSmooth; 
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        vec4 p = vec4(transformed, 1.); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 mvPosition = modelViewMatrix * p; vec3 wn = normalize(mat3(modelMatrix) * n); n = normalize(normalMatrix * n);
        float d = max(-mvPosition.z, 3.);
        // pressure: lighter where the sun hits, heavier underneath and in shade, plus a slow hand wobble
        vLit = smoothstep(-.35, .55, dot(wn, uSunDir)); float weight = mix(1.32, .74, vLit) + .22 * max(-wn.y, 0.);
        weight *= .9 + .2 * sin(position.x * 9. + position.y * 13. + position.z * 11.);
        weight *= 1. - smoothstep(26., 60., d / uScale);
        n.z = n.z * .35 - .25; // keep the shell behind the surface: no ink bleeding over thin parts
        mvPosition.xyz += normalize(n) * uWidth * uScale * weight * d * .00115;
        gl_Position = projectionMatrix * mvPosition;
        #ifdef USE_COLOR
          vSurf = color.rgb;
        #else
          vSurf = vec3(0.);
        #endif
        #include <fog_vertex>
        vec2 wq = (modelMatrix * p).xz; vec2 qh = max(max(uRoom.xy - vec2(.3, .9) - wq, wq - uRoom.zw - .35), 0.); vHaze = 1. - .84 * uRoof.z * (1. - smoothstep(0., 2.2, length(qh)));
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <fog_pars_fragment>
      uniform vec3 uColor, uFxLight, uLampFar; varying float vHaze; varying float vLit; varying vec3 vSurf;
      void main(){
        vec3 c = uColor + vSurf * .11; c *= mix(.8, 1.5, vLit) * (.35 + .65 * min(uFxLight, vec3(1.)));
        #ifdef USE_COLOR
          c += vec3(.036, .022, .026) * uLampFar.r * (1. - smoothstep(.03, .16, dot(vSurf, vec3(.3, .55, .15)))); // dark cloth and hair on a dark floor: the line turns lighter than both
        #endif
        gl_FragColor = vec4(c, 0.); // alpha 0: the depth-ink pass must not draw a second line here
        #ifdef USE_FOG
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * vHaze);
        #endif
      }`,
  });
  mats.set(k, m); return m;
}

/** Averages normals over coincident vertices -> attribute aSmooth, so hard-edged meshes get unbroken lines. */
export function smoothNormals(geo) {
  if (geo.attributes.aSmooth) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, acc = new Map(), keys = new Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = keys[i] = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
    let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0, []]);
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i); // each face direction counts once: triangulation must not skew the corner
    if (a[3].some((q) => q[0] * x + q[1] * y + q[2] * z > 0.98)) continue; a[3].push([x, y, z]); a[0] += x; a[1] += y; a[2] += z;
  }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const a = acc.get(keys[i]), l = Math.hypot(a[0], a[1], a[2]); if (l < 0.05) { out[i * 3] = n.getX(i); out[i * 3 + 1] = n.getY(i); out[i * 3 + 2] = n.getZ(i); } else { out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; } }
  geo.setAttribute('aSmooth', new THREE.BufferAttribute(out, 3));
  return geo;
}

const avg = new Map();
/** Mean colour of a canvas texture (linear), cached; null when it cannot be read. */
function meanColor(t) {
  if (!t?.image || !(t.image instanceof HTMLCanvasElement)) return null; if (avg.has(t.uuid)) return avg.get(t.uuid);
  let c = null; try { const k = document.createElement('canvas'); k.width = k.height = 4; const g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(t.image, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data; let r = 0, gr = 0, b = 0, a = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; a += d[i + 3]; } if (a > 0) c = new THREE.Color().setRGB(r / 4080, gr / 4080, b / 4080, THREE.SRGBColorSpace); } catch { /* tainted or lost canvas */ }
  avg.set(t.uuid, c); return c;
}
const base = new THREE.Color(), surf = new THREE.Color();
/** Ink = the requested dark brown pulled towards a deep version of the surface colour. */
function inkFor(mat, color) {
  base.set(color); if (!mat || Array.isArray(mat)) return base.clone();
  surf.copy(mat.color || base); const m = meanColor(mat.map); if (m) surf.multiply(m);
  if (mat.vertexColors) return base.clone().multiplyScalar(0.6);
  const l = Math.max(surf.r, surf.g, surf.b, 0.02); surf.multiplyScalar(0.075 / l * Math.min(1.4, 0.5 + l)); return base.clone().lerp(surf, 0.62);
}

/** Adds an outline shell as a child of mesh. width ~1 = thin prop line, ~1.8 = character line. */
export function addOutline(mesh, { width = 1.2, color = 0x2a1a24 } = {}) {
  if (!quality.outlines) return null;
  smoothNormals(mesh.geometry);
  const vc = !!(mesh.material?.vertexColors && mesh.geometry.attributes.color), mat = material(width, inkFor(mesh.material, color), { color: vc }); let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, mat); o.bind(mesh.skeleton, mesh.bindMatrix); }
  else if (mesh.isInstancedMesh) { o = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count); o.instanceMatrix = mesh.instanceMatrix; o.onBeforeRender = () => { o.count = mesh.count; o.instanceMatrix = mesh.instanceMatrix; }; }
  else o = new THREE.Mesh(mesh.geometry, mat);
  o.morphTargetInfluences = mesh.morphTargetInfluences; o.morphTargetDictionary = mesh.morphTargetDictionary;
  o.castShadow = o.receiveShadow = false; o.frustumCulled = mesh.frustumCulled; o.userData.isOutline = true; o.raycast = () => {};
  mesh.add(o); return o;
}
/** Outlines every opaque mesh under root. */
export function outlineAll(root, opts) {
  const list = []; root.traverse((o) => { if (o.isMesh && !o.userData.isOutline && !o.userData.noOutline && !o.material.transparent) list.push(o); });
  list.forEach((m) => addOutline(m, opts)); return root;
}
