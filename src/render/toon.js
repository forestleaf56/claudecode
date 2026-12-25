// Cel shading material: MeshToonMaterial with a custom ramp, coloured shadow terminator, rim, spec, wind.
import * as THREE from 'three';

export const shared = {
  uTime: { value: 0 },
  uWind: { value: new THREE.Vector3(1, 0, 0.35) }, // xz direction * strength
  uRim: { value: new THREE.Color(1.0, 0.86, 0.62) },
  uShadeTint: { value: new THREE.Color(0.52, 0.5, 0.78) },
  uWet: { value: 0 },
};
const cache = new Map();

/**
 * toon(opts) -> cached material. opts:
 *  color, map, normalMap, normalScale, emissive, emissiveMap, emissiveIntensity, vertexColors, side, transparent, opacity,
 *  alphaTest, depthWrite
 *  mode : 'cel' (crisp 2-tone: characters, food, small props) | 'paint' (soft painterly ramp: walls, floors, foliage, wood)
 *  rim  : 0..1 warm rim-light strength      spec : 0..1 stepped highlight       gloss : 8..128
 *  wind : metres of sway at weight 1; weight = geometry attribute `aWind` (float) or height/uv.y when absent
 *  shade: colour multiplied into the shadow side (default cool violet); per-material art direction
 *  key  : pass a unique string to force a private (uncached) material
 */
export function toon(opts = {}) {
  const k = JSON.stringify(opts, (key, v) => (v?.isTexture ? v.uuid : v?.isColor ? v.getHexString() : v));
  if (cache.has(k)) return cache.get(k);
  const { mode = 'cel', rim = mode === 'cel' ? 0.35 : 0.08, spec = 0, gloss = 32, wind = 0, shade = null, key, windAttr = false, ...std } = opts;
  if (std.color === undefined) std.color = 0xffffff;
  const m = new THREE.MeshToonMaterial(std);
  const u = {
    ...shared,
    uRimK: { value: rim }, uSpec: { value: spec }, uGloss: { value: gloss }, uSway: { value: wind },
    uShade: { value: shade ? new THREE.Color(shade) : null },
  };
  if (!shade) u.uShade = shared.uShadeTint;
  m.userData.uniforms = u;
  m.defines = { ...(m.defines || {}), [mode === 'cel' ? 'CEL' : 'PAINT']: 1 };
  if (wind) m.defines.WIND = 1;
  if (windAttr) m.defines.WIND_ATTR = 1;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${WIND_PARS}`)
      .replace('#include <project_vertex>', `${WIND_APPLY}\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uRim, uShade; uniform float uRimK, uSpec, uGloss, uTime, uWet; vec3 gSpec = vec3(0.); float gLit = 0.;`)
      .replace('#include <lights_toon_pars_fragment>', RAMP)
      .replace('vec3 outgoingLight =', `
        float fres = 1. - saturate(dot(normal, normalize(vViewPosition)));
        float rimMask = smoothstep(.62, .74, fres) * (.25 + .75 * gLit);
        totalEmissiveRadiance += uRim * rimMask * uRimK * (.25 + .75 * diffuseColor.rgb) + gSpec;
        vec3 outgoingLight =`);
  };
  m.customProgramCacheKey = () => `toon-${mode}-${wind ? 1 : 0}-${windAttr ? 1 : 0}`;
  cache.set(k, m);
  return m;
}
const WIND_PARS = /* glsl */`
#ifdef WIND
  uniform float uTime, uSway; uniform vec3 uWind;
  #ifdef WIND_ATTR
    attribute float aWind;
  #endif
#endif`;
const WIND_APPLY = /* glsl */`
#ifdef WIND
{
  vec4 wp0 = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    wp0 = instanceMatrix * wp0;
  #endif
  wp0 = modelMatrix * wp0;
  #ifdef WIND_ATTR
    float w = aWind;
  #else
    float w = max(transformed.y, 0.);
  #endif
  float g = sin(wp0.x * .7 + wp0.z * .5 - uTime * 1.6) * .6 + sin(wp0.x * 2.3 - wp0.z * 1.7 + uTime * 3.1) * .28 + sin(uTime * 6.3 + wp0.x * 7. + wp0.y * 5.) * .12;
  transformed.xz += uWind.xz * uSway * w * (g + .35);
  transformed.y -= abs(g) * uSway * w * .15;
}
#endif`;
const RAMP = /* glsl */`
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };
void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  float nl = dot(geometryNormal, directLight.direction);
  #ifdef CEL
    float r = smoothstep(.02, .09, nl) * .92 + smoothstep(.72, .8, nl) * .08;
  #else
    float r = smoothstep(-.12, .55, nl); r = mix(r, floor(r * 3. + .5) / 3., .28);
  #endif
  vec3 c = directLight.color * r;
  gLit = max(gLit, saturate(dot(c, vec3(.33))));
  reflectedLight.directDiffuse += c * BRDF_Lambert(material.diffuseColor);
  // tinted fill where the key does not reach, so shadows are colourful rather than grey
  reflectedLight.indirectDiffuse += directLight.color * (1. - r) * uShade * .10 * BRDF_Lambert(material.diffuseColor);
  if (uSpec > 0.) {
    vec3 h = normalize(directLight.direction + geometryViewDir);
    float s = pow(saturate(dot(geometryNormal, h)), uGloss);
    gSpec += smoothstep(.45, .55, s) * uSpec * directLight.color * .3;
  }
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`;
