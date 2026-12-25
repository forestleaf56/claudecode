// Inverted-hull ink outlines with near-constant screen width. Works with Mesh, SkinnedMesh and InstancedMesh.
import * as THREE from 'three';
import { quality } from '../core/quality.js';
const mats = new Map();
export const outlineUniforms = { uScale: { value: 1 } };

function material(width, color) {
  const k = `${width}|${new THREE.Color(color).getHexString()}`;
  if (mats.has(k)) return mats.get(k);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uWidth: { value: width }, uColor: { value: new THREE.Color(color) }, uScale: outlineUniforms.uScale },
    vertexShader: /* glsl */`
      #include <common>
      #include <skinning_pars_vertex>
      #include <morphtarget_pars_vertex>
      attribute vec3 aSmooth; uniform float uWidth, uScale;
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
        vec4 mv = modelViewMatrix * p; n = normalize(normalMatrix * n);
        float d = clamp(-mv.z, 4., 30.);
        mv.xyz += n * uWidth * uScale * d * .00115;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: 'uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.); }',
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
    let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]);
    a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i);
  }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const a = acc.get(keys[i]), l = Math.hypot(...a) || 1; out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; }
  geo.setAttribute('aSmooth', new THREE.BufferAttribute(out, 3));
  return geo;
}

/** Adds an outline shell as a child of mesh. width ~1 = thin prop line, ~1.8 = character line. */
export function addOutline(mesh, { width = 1.2, color = 0x2a1a24 } = {}) {
  if (!quality.outlines) return null;
  smoothNormals(mesh.geometry);
  const mat = material(width, color); let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, mat); o.bind(mesh.skeleton, mesh.bindMatrix); }
  else if (mesh.isInstancedMesh) { o = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count); o.instanceMatrix = mesh.instanceMatrix; }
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
