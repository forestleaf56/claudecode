// Cel / painted surface shader. Lighting is authored directly (sun + coloured fill + bounce + lamp pool), so an albedo
// in full sun reads close to its sRGB value and shadows are a colour, never a darker grey. Owner: render agent.
import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { paintMap } from './paintmap.js';
const V = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), C = (r, g, b) => ({ value: new THREE.Color(r, g, b) }), F = (value) => ({ value });

export const MAX_LAMPS = 4;
/** Uniforms shared by every toon material (and by fx/outline). Lighting writes them once a frame. */
export const shared = {
  uTime: F(0), uWind: V(1, 0, 0.35), // xz direction * strength
  uPush: { value: new THREE.Vector4(0, -99, 0, 0.7) }, // grass bends away from this point (xyz, radius): set to the hero position
  uSunDir: V(-0.6, 0.7, 0.4), uSun: C(0.8, 0.74, 0.6), uFillUp: C(0.26, 0.3, 0.44), uFillDn: C(0.3, 0.26, 0.24), uFillIn: C(0.36, 0.3, 0.34), uBounce: C(0.12, 0.08, 0.06),
  uLift: C(0.01, 0.008, 0.02), uRim: C(1, 0.86, 0.62), uShadeTint: C(1, 1, 1), uSkyCol: C(0.5, 0.7, 0.9), uFxLight: C(1, 1, 1), uRoomLamp: C(0, 0, 0), // uRoomLamp: lamplight bounced around the hall
  tLamps: F(null), uLampMap: { value: new THREE.Vector4(-10, -4, 1 / 36, 1 / 24) }, uLampFar: C(0, 0, 0), // plan of the lamps that have no real light slot (see pools.js): origin xz, 1 / size
  uRoom: { value: new THREE.Vector4(0, 0, 12, 9) }, // hall x0,z0,x1,z1: inside it the sun is filtered by a virtual roof
  uRoof: { value: new THREE.Vector3(3.4, 0.95, 1) }, // roof height, how much key still falls through it, enabled
  uMist: F(0), uDapple: F(0.6), uCloud: F(0.3), uWet: F(0), uSnowfall: F(0), uGlass: F(0), uFolA: C(1, 1, 1), uFolB: C(1, 1, 1), uFolK: F(0),
  uLampP: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(0, -50, 0, 1)) }, uLampC: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Color(0, 0, 0)) }, uLampN: F(0),
  uSunMat: { value: new THREE.Matrix4() }, uShadowNB: F(0.02), tPaint: F(null),
};

/** World-space light filters shared by surfaces, volumetric shafts and dust motes. Needs uRoom,uRoof,uSunDir,tPaint,uTime,uDapple,uCloud. */
export const LIGHT_GLSL = /* glsl */`
uniform vec4 uRoom; uniform vec3 uRoof, uSunDir; uniform sampler2D tPaint; uniform float uDapple, uCloud, uTime; uniform vec3 uWind;
float insideHall(vec3 p) {
  vec2 a = smoothstep(vec2(-.16), vec2(-.06), p.xz - uRoom.xy) * (1. - smoothstep(vec2(.04), vec2(.12), p.xz - uRoom.zw));
  return a.x * a.y * step(p.y, uRoof.x + .25) * uRoof.z;
}
// x: light that slips over the cut-away roof (soft), y: 1 where the ray leaves through the west wall, i.e. through a window hole
vec2 roofFilter(vec3 p) {
  float tw = max(p.x - uRoom.x, 0.) / max(-uSunDir.x, .05), ts = max(uRoom.w - p.z, 0.) / max(uSunDir.z, .05);
  float yw = p.y + uSunDir.y * tw, w = smoothstep(-.5, .9, tw - ts);
  float over = mix(smoothstep(uRoof.x * .9, uRoof.x * 1.9, yw), 1., w) * uRoof.y;
  vec2 mid = (p.xz - mix(uRoom.xy, uRoom.zw, vec2(.55, .62))) / (uRoom.zw - uRoom.xy); // daylight gathers mid-floor and leaves corners and high walls dim
  over *= mix(.42, 1.2, smoothstep(.7, .1, length(mid))) * mix(1., .72, smoothstep(1.4, 3.3, p.y));
  return vec2(over, (1. - smoothstep(uRoof.x - .5, uRoof.x - .32, yw)) * smoothstep(.02, .14, ts - tw));
}
float canopy(vec3 p) {
  vec2 q = p.xz + uSunDir.xz / max(uSunDir.y, .2) * (7. - p.y);
  float mask = smoothstep(.36, .52, texture2D(tPaint, q * .021 + .37).g);
  vec2 sway = vec2(sin(uTime * .9 + q.x * .4), cos(uTime * .7 + q.y * .5)) * .012 * (.5 + length(uWind.xz));
  float leaf = smoothstep(.3, .62, texture2D(tPaint, q * .125 + sway).r);
  return 1. - uDapple * mask * (1. - leaf);
}
float hazeAt(vec3 p) { vec2 q = max(max(uRoom.xy - vec2(.3, .9) - p.xz, p.xz - uRoom.zw - .35), 0.); return 1. - .84 * uRoof.z * (1. - smoothstep(0., 2.2, length(q))); }
float cloudShade(vec3 p) { return 1. - uCloud * smoothstep(.48, .68, texture2D(tPaint, p.xz * .013 + uTime * vec2(.0035, .0012)).g); }
`;

const cache = new Map();
const keyOf = (o) => Object.keys(o).sort().map((k) => { const v = o[k]; return `${k}:${v?.isTexture ? v.uuid : v?.isColor ? v.getHexString() : v?.isVector2 ? `${v.x},${v.y}` : v}`; }).join('|');
/** Tier-dependent shader features; call after a quality change. */
export function refreshToon() { const one = (m) => { if (m.defines && m.userData.uniforms) setTierDefines(m); m.needsUpdate = true; m.userData.depth && (m.userData.depth.needsUpdate = true); }; cache.forEach(one); for (const w of copies) { const m = w.deref(); if (m) one(m); else copies.delete(w); } }
const copies = new Set();
/** A clone() of a toon material is not in the cache: name it here so it follows a change of quality. */
export function follow(m) { copies.add(new WeakRef(m)); return m; }
function setTierDefines(m) { if (quality.smooth) m.defines.SMOOTH = 1; else delete m.defines.SMOOTH; if (quality.name === 'low') delete m.defines.FINE; else m.defines.FINE = 1; if (quality.name === 'high') m.defines.HQ = 1; else delete m.defines.HQ;
  if (m.userData.cut) { // leaves: a hard cut-out gets nothing from multisampling and breaks into loose pixels, so alpha becomes sample coverage. The alpha channel holds the ink mask, hence the blend that stores 0 there
    const on = quality.msaa > 0; m.alphaToCoverage = on; m.blending = THREE.CustomBlending; m.blendSrc = on ? THREE.OneFactor : THREE.SrcAlphaFactor; m.blendDst = on ? THREE.ZeroFactor : THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = on ? THREE.ZeroFactor : THREE.OneMinusSrcAlphaFactor;
    m.transparent = !on; m.alphaTest = on ? m.userData.cut : m.userData.cut * 0.55; if (on) delete m.defines.SOFTCUT; else m.defines.SOFTCUT = (m.userData.cut * 1.45).toFixed(3); // without multisampling leaves come after everything solid and their edge pixels are blended
  }
}

/**
 * toon(opts) -> cached material. opts:
 *  color, map, normalMap, normalScale, emissive, emissiveMap, emissiveIntensity, vertexColors, side, transparent, opacity, alphaTest, depthWrite
 *  mode : 'cel' (crisp 2-tone: characters, food, small props) | 'paint' (painterly ramp with brushed edges: walls, floors, foliage, wood)
 *  rim  : 0..1 warm rim-light strength      spec : 0..1 stepped highlight       gloss : 8..128
 *  wind : metres of sway at weight 1; weight = height above the local origin, or float attribute `aWind` with windAttr:true
 *  foliage : 0..1 leaf shading (wrap + translucency) and how strongly the season recolours it
 *  shade: colour tint multiplied into the shadow side; per-material art direction (normalised, white = neutral)
 *  snow : false to keep a 'paint' surface free of settled snow     ink : 0..1 post ink-line strength on this surface
 *  key  : pass a unique string to force a private (uncached) material
 */
export function toon(opts = {}) {
  const k = keyOf(opts); if (cache.has(k)) return cache.get(k);
  const { mode = 'cel', foliage = 0, rim = mode === 'cel' ? 0.3 : 0.06, spec = 0, gloss = 32, wind = 0, shade = null, key, windAttr = false, snow = true, ink = foliage || wind || opts.alphaTest ? 0 : 1, ...std } = opts;
  if (std.color === undefined) std.color = 0xffffff;
  shared.tPaint.value ||= paintMap();
  const m = new THREE.MeshToonMaterial(std), sh = shade ? new THREE.Color(shade) : null;
  if (sh) sh.multiplyScalar(1 / Math.max(0.05, 0.35 * sh.r + 0.45 * sh.g + 0.2 * sh.b)).lerp(new THREE.Color(1, 1, 1), 0.35);
  const u = { ...shared, uRimK: F(rim), uSpec: F(spec), uGloss: F(gloss), uSway: F(wind), uFol: F(foliage), uInkMask: F(ink), uShade: sh ? F(sh) : shared.uShadeTint };
  m.userData.uniforms = u;
  m.defines = { ...(m.defines || {}), [mode === 'cel' ? 'CEL' : 'PAINT']: 1 };
  if (wind) m.defines.WIND = 1; if (windAttr) m.defines.WIND_ATTR = 1; if (foliage) m.defines.FOLIAGE = 1; if (/^character/.test(opts.key || '')) m.defines.PERSON = 1; if (snow && mode !== 'cel') m.defines.SNOW = 1; if (spec > 0) m.defines.SPEC = 1;
  m.userData.cut = foliage > 0 && ink === 0 && !std.transparent ? std.alphaTest || 0 : 0; setTierDefines(m);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\n${WIND_PARS}`)
      .replace('#include <project_vertex>', `${WIND_APPLY}\n#include <project_vertex>\n${WORLD_POS}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <lights_toon_pars_fragment>', 'varying vec3 vViewPosition;')
      .replace('#include <lights_toon_fragment>', '').replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', SHADE)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${SUN_SHADOW}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#ifdef OPAQUE\n gl_FragColor.a = uInkMask * inkK;\n#endif\n#ifdef SOFTCUT\n gl_FragColor.a = smoothstep(alphaTest, SOFTCUT, diffuseColor.a);\n#endif')
      .replace('#include <fog_fragment>', FOG);
  };
  m.customProgramCacheKey = () => 'toon2';
  if (wind) { m.userData.depth = windDepth(m); m.onBeforeRender = (r, sc, cam, geo, obj) => { if (!obj.customDepthMaterial) obj.customDepthMaterial = m.userData.depth; }; }
  cache.set(k, m); return m;
}
/** Depth material that sways exactly like `mat`, so shadows move with the leaves. Assigned automatically to meshes that use a windy toon(). */
export function windDepth(mat) {
  const d = new THREE.MeshDepthMaterial({ map: mat.map, alphaTest: mat.alphaTest, side: mat.side }); d.defines = { WIND: 1 }; if (mat.defines.WIND_ATTR) d.defines.WIND_ATTR = 1;
  const u = mat.userData.uniforms;
  d.onBeforeCompile = (s) => { s.uniforms.uTime = u.uTime; s.uniforms.uWind = u.uWind; s.uniforms.uSway = u.uSway; s.uniforms.uPush = u.uPush; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND_PARS}`).replace('#include <project_vertex>', `${WIND_APPLY}\n#include <project_vertex>`); };
  d.customProgramCacheKey = () => 'toonDepth2'; return d;
}

const WIND_PARS = /* glsl */`
#ifdef WIND
  uniform float uTime, uSway; uniform vec3 uWind; uniform vec4 uPush;
  #ifdef WIND_ATTR
    attribute float aWind;
  #endif
#endif`;
const WIND_APPLY = /* glsl */`
#ifdef WIND
{
  vec4 wp0 = vec4(transformed, 1.); mat3 wB = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    wp0 = instanceMatrix * wp0; wB = wB * mat3(instanceMatrix);
  #endif
  wp0 = modelMatrix * wp0;
  #ifdef WIND_ATTR
    float w = aWind;
  #else
    float w = max(transformed.y, 0.);
  #endif
  float gust = .55 + .45 * sin(dot(wp0.xz, vec2(.23, .11)) - uTime * .8);
  float g = (sin(wp0.x * .7 + wp0.z * .5 - uTime * 1.6) * .6 + sin(wp0.x * 2.3 - wp0.z * 1.7 + uTime * 3.1) * .28) * gust + sin(uTime * 6.3 + wp0.x * 7. + wp0.y * 5.) * .1;
  vec3 off = vec3(uWind.x, 0., uWind.z) * (uSway * w * (g + .35)); off.y = -abs(g) * uSway * w * .15;
  vec2 pv = wp0.xz - uPush.xz; float pd = length(pv), pk = (1. - smoothstep(uPush.w * .25, uPush.w, pd)) * step(abs(wp0.y - uPush.y), 1.2);
  off.xz += pv / max(pd, .05) * pk * min(uSway * w * 5., .35); off.y -= pk * min(uSway * w * 2.5, .2);
  transformed += (off * wB) / max(dot(wB[1], wB[1]), 1e-4); // world offset back to local space
}
#endif`;
const WORLD_POS = /* glsl */`
{
  vec4 wq = vec4(transformed, 1.);
  #ifdef USE_BATCHING
    wq = batchingMatrix * wq;
  #endif
  #ifdef USE_INSTANCING
    wq = instanceMatrix * wq;
  #endif
  vWPos = (modelMatrix * wq).xyz;
}`;
const PARS = /* glsl */`
varying vec3 vWPos; uniform mat4 uSunMat; uniform float uShadowNB;
uniform vec3 uSun, uFillUp, uFillDn, uFillIn, uBounce, uLift, uRim, uShade, uSkyCol, uRoomLamp, uLampFar, uFolA, uFolB; uniform sampler2D tLamps; uniform vec4 uLampMap;
uniform float uMist;
uniform float uRimK, uSpec, uGloss, uWet, uSnowfall, uFolK, uFol, uInkMask;
uniform float uGlass;
uniform vec4 uLampP[${MAX_LAMPS}]; uniform vec3 uLampC[${MAX_LAMPS}]; uniform int uLampN; float inkK;
${LIGHT_GLSL}`;
const FOG = /* glsl */`
#ifdef USE_FOG
  if (uMist > .01) { 
  #ifdef SMOOTH
    float mn = .5;
  #else
    float mn = texture2D(tPaint, wP.xz * .045 + vec2(uTime * .006, uTime * .002)).g;
  #endif
   float ms = smoothstep(1.7, .0, wP.y + (mn - .5) * 1.8) * (.35 + .9 * smoothstep(.3, .7, mn)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * 1.12, min(ms * uMist, .8) * hazeAt(wP)); } // drifting ground mist, near the camera too
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * hazeAt(wP)); // the haze thins out over the last steps to the house
#endif`;
const SUN_SHADOW = /* glsl */`
float sunShadow(vec2 warp, vec3 wn) { // offset along the lit-facing normal here, not per vertex: two-sided lathes may carry inverted normals
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if (!receiveShadow) return 1.;
    vec3 c = (uSunMat * vec4(vWPos + wn * uShadowNB, 1.)).xyz; c.z += directionalLightShadows[0].shadowBias; c.xy += warp;
    vec2 e = abs(c.xy - .5); float fade = smoothstep(.46, .5, max(e.x, e.y)); if (fade >= 1. || c.z > 1.) return 1.;
    #ifdef SMOOTH
      return mix(texture(directionalShadowMap[0], c), 1., fade);
    #endif
    float r = directionalLightShadows[0].shadowRadius / directionalLightShadows[0].shadowMapSize.x, s = 0.;
    s += texture(directionalShadowMap[0], c + vec3(.92, .38, 0.) * r); s += texture(directionalShadowMap[0], c + vec3(-.38, .92, 0.) * r);
    s += texture(directionalShadowMap[0], c + vec3(-.92, -.38, 0.) * r); s += texture(directionalShadowMap[0], c + vec3(.38, -.92, 0.) * r);
    #ifdef HQ
      s += texture(directionalShadowMap[0], c + vec3(.35, -.35, 0.) * r); s += texture(directionalShadowMap[0], c + vec3(-.35, .35, 0.) * r); s *= 4. / 6.;
    #endif
    return mix(s * .25, 1., fade);
  #else
    return 1.;
  #endif
}`;
const SHADE = /* glsl */`
vec3 alb = diffuseColor.rgb, wP = vWPos, wN = normalize((vec4(normal, 0.) * viewMatrix).xyz), vDir = normalize(vViewPosition);
float inHall = insideHall(wP - wN * .02), outdoor = 1. - inHall, open = outdoor * (wP.x > 12. && wP.x < 18.05 && wP.z > 0. && wP.z < 9. && wP.y < 3. ? 1. - uGlass : 1.); // open: the sky above; no snow under the conservatory glass once it is mended
#ifdef FINE
  vec4 br = texture2D(tPaint, vec2(wP.x + wP.z * .31 + wP.y * .23, wP.z * .87 + wP.y * 1.07 - wP.x * .17) * .29) - .5;
#else
  vec4 br = vec4(0.);
#endif
#ifdef FOLIAGE
  {
    #ifdef SMOOTH
      float n = .5 + .12 * sin(wP.x * .8 + wP.y) * sin(wP.z * .7);
    #else
      float n = texture2D(tPaint, wP.xz * .037 + wP.y * .05).g;
    #endif
    float l = dot(alb, vec3(.25, .6, .15)); alb = mix(alb, l * mix(uFolA, uFolB, smoothstep(.35, .65, n + br.b * .3)), uFolK * uFol); }
#endif
float frost = 0.; inkK = 1.;
#ifdef PAINT
  alb *= 1. + br.b * .1; // broad brushed value drift keeps big planes alive
  { float up = smoothstep(.45, .9, wN.y) * outdoor; inkK = (1. - up * max(.25, .92 * uSnowfall)) * (1. - uSnowfall * outdoor * (1. - smoothstep(.12, .3, wP.y))); } // level ground and drifts carry paint, not line
#endif
#if defined(SNOW) && !defined(SNOWK) // SNOWK: the material brings its own snow and puddles (world kit)
  #ifdef FOLIAGE
    float upS = mix(wN.y, .6, .8); // a frosted bush is one soft mass, not a speckle of white and dark leaves
    alb = mix(alb, vec3(.6, .68, .84), .82 * uSnowfall * open);
  #else
    float upS = wN.y + .7 * (1. - smoothstep(.05, .17, wP.y)); // drifts bury the sides of slabs and kerbs
  #endif
  { float sn = uSnowfall * outdoor * open * smoothstep(.38, .62, upS + br.b * .5);
    if (sn > .01) { // drifts: a cheap slope from the cloud noise gives blue hollows and warm crests, plus frost glints
      #ifdef SMOOTH
        vec3 sc = vec3(.84, .88, .95);
      #else
      vec2 q = wP.xz * .085; float h0 = texture2D(tPaint, q).g, sl = clamp((h0 - texture2D(tPaint, q + uSunDir.xz * .02).g) * 7. + br.b * .35, -1., 1.);
      vec3 sc = mix(vec3(.62, .73, .95), vec3(.97, .96, .95), smoothstep(-.55, .35, sl));
      #endif
      alb = mix(alb, sc, sn * .95);
      #ifndef SMOOTH
      float gl = texture2D(tPaint, wP.xz * 1.9).a * texture2D(tPaint, wP.zx * 2.7 + vViewPosition.xy * .012).a; frost = smoothstep(.56, .64, gl) * sn;
      #endif
    }
  }
#endif
float wetUp = uWet * outdoor * smoothstep(.2, .8, wN.y), puddle = 0.;
#ifdef SNOWK
  alb *= 1. - .14 * uWet * outdoor;
#else
  alb *= 1. - .3 * uWet * outdoor;
#endif

// key light: form shadow, shad shadow and gobos meet in one painted edge
float nl = dot(wN, uSunDir), form;
#ifdef CEL
  form = smoothstep(-.03, .045, nl) * .93 + smoothstep(.7, .76, nl) * .1;
  float shad = smoothstep(.2, .8, sunShadow(vec2(0.), wN));
#else
  float x = nl + br.b * .2;
  #ifdef FOLIAGE
    x = x * .62 + .3;
  #endif
  form = mix(smoothstep(-.06, .5, x), smoothstep(-.02, .14, x) * .58 + smoothstep(.3, .46, x) * .42, .5);
  float shad = sunShadow((br.ba) * .0012, wN);
  shad = smoothstep(.12, .88, shad + br.b * .14 * (1. - abs(shad * 2. - 1.)));
#endif
float lit = form * shad, edge = lit * (1. - min(lit, 1.)) * 4.;
float gobo = 1., veil = 0.;
if (inHall > .01) {
  vec2 rf = roofFilter(wP); float hall = max(rf.x, rf.y * 3.3);
  #ifdef CEL
    hall = clamp(hall, .5 + uRoof.y * .55, 1.75); rf.y *= .35; // figures and food keep their key light when the room is dim
  #endif
  gobo = hall; veil = rf.y * inHall;
}
#ifdef SMOOTH
  gobo = mix(gobo, 1. - .12 * uDapple - .2 * uCloud, outdoor);
#else
  if (outdoor > .01) { float od = canopy(wP) * cloudShade(wP); gobo = mix(gobo, od, outdoor); }
#endif
float key = lit * gobo;

vec3 fill = mix(uFillDn, uFillUp, wN.y * .5 + .5);
if (inHall > .01) { vec2 cd = smoothstep(vec2(0.), vec2(2.8), wP.xz - uRoom.xy), ce = smoothstep(vec2(0.), vec2(2.2), uRoom.zw - wP.xz); vec3 fi = uFillIn * (.9 + .16 * wN.y) * mix(1.12, .62, smoothstep(.6, 3.2, wP.y)) * (1. - .46 * (1. - cd.x * cd.y)) * (.66 + .34 * ce.x * ce.y); fi += uSun * .3 * max(dot(wN, vec3(.62, .3, .72)), 0.); fill = mix(fill, fi, inHall); } // plus a soft wash from the open front, so the back walls are never black
fill += uBounce * max(dot(wN, vec3(.78, -.2, .58)), 0.);
#ifdef CEL
  fill *= mix(1.12, 1.45, inHall);
#endif
#ifdef FOLIAGE
  fill += uSun * vec3(.35, .5, .08) * shad * gobo * smoothstep(.25, -.5, nl) * .55; // light glowing through leaves
#endif
fill *= uShade;

vec3 lampL = vec3(0.); float glint = 0.;
for (int i = 0; i < ${MAX_LAMPS}; i++) {
  if (i >= uLampN) break;
  vec3 d = uLampP[i].xyz - wP, dq = d * vec3(1., .5, 1.); float q = saturate(1. - dot(dq, dq) / (uLampP[i].w * uLampP[i].w)); if (q <= 0.) continue;
  d = normalize(d); float a = q * q * q * (.8 + .85 * q * q), ndl = dot(wN, d);
  #ifdef CEL
    a *= .5 + .5 * smoothstep(-.02, .08, ndl);
  #else
    a = mix(a, floor((a + br.b * .1) * 5. + .5) * .2, .22); a *= mix(.3, 1., smoothstep(-.45, .55, ndl + br.b * .25)); // lamplight fills the room, so faces turned away stay warm
    float wall = min(wP.x - uRoom.x, wP.z - uRoom.y); a *= mix(mix(.38, 1., saturate(wN.y)), 1., smoothstep(.15, .7, wall)); // pools belong on the boards, not on the wallpaper
  #endif
  a *= smoothstep(-.3, -.05, min(wP.x - uRoom.x, wP.z - uRoom.y));
  lampL += uLampC[i] * max(a, 0.);
  glint += pow(saturate(dot(wN, normalize(d + (vec4(vDir, 0.) * viewMatrix).xyz))), 60.) * a;
}
float far = 0.; // share of the light that comes from lamps without a slot
if (uLampFar.r > .01) {
  float a = texture2D(tLamps, (wP.xz - uLampMap.xy) * uLampMap.zw).g * mix(.6, 1., smoothstep(-.2, .8, wN.y)) * smoothstep(3.4, 1.8, wP.y);
  #ifndef CEL
    a = mix(a, floor((a + br.b * .1) * 5. + .5) * .2, .22);
  #endif
  if (a > .001) { vec3 l = uLampFar * 1.613 * a; far = l.r / (lampL.r + l.r); lampL += l; }
}
vec3 albS = mix(alb, vec3(dot(alb, vec3(.35, .45, .2))), .1); // scattered light lifts and slightly greys very saturated paint, so deep reds stay red
vec3 lampC = alb * lampL; { float m = max(lampC.r, max(lampC.g, lampC.b)); if (m > .34) lampC *= (.34 + .3 * (1. - exp(-(m - .34) / .3))) / m; lampC = max(lampC - totalEmissiveRadiance * far, 0.); } // cream and icing keep their colour right under a lamp
vec3 sunC = alb * uSun * key;
#ifdef CEL
  { float m = max(sunC.r, max(sunC.g, sunC.b)); if (m > .6) sunC *= (.6 + .4 * (1. - exp(-(m - .6) / .4))) / m; veil *= 1. - .8 * smoothstep(.2, .6, dot(alb, vec3(.3, .55, .15))); } // cream cloth in a window beam stays cloth
#endif
vec3 col = sunC + albS * fill * (1. - .12 * lit) + lampC;
col += alb * uSun * vec3(.2, .05, -.01) * edge * gobo;                 // warm bleed where light turns into shade
col += uSun * veil * lit * .4; // window light bleaches whatever it lands on
col += uLift * (1. - .5 * inHall) * (1. - .8 * saturate(key)) * (.35 + dot(albS, vec3(.6)));

if (uLampFar.r > .01) { // furniture and guests share the lamplit room and take light from every lamp; scenery that already glows adds nothing
  vec2 ed = smoothstep(vec2(-.2), vec2(2.4), wP.xz - uRoom.xy); vec3 amb = uRoomLamp * inHall * (.8 + .3 * wN.y) * mix(1.1, .5, smoothstep(.8, 3.2, wP.y)) * (.62 + .38 * ed.x * ed.y);
  amb += uLampFar * texture2D(tLamps, (wP.xz - uLampMap.xy) * uLampMap.zw).r * (.62 + .38 * wN.y) * smoothstep(.04, .3, wP.y) * smoothstep(3.4, 1.8, wP.y); // the floor itself gets the painted pool
  vec3 near = alb * amb; { float m = max(near.r, max(near.g, near.b)); if (m > .34) near *= (.34 + .2 * (1. - exp(-(m - .34) / .2))) / m; } // pale table tops beside a lamp keep their grain
  col += max(near - totalEmissiveRadiance, 0.);
}

#ifdef SPEC
  { vec3 h = normalize(uSunDir + (vec4(vDir, 0.) * viewMatrix).xyz); float s = pow(saturate(dot(wN, h)), uGloss); col += smoothstep(.42, .52, s) * uSpec * .55 * uSun * max(key, .25) + glint * uSpec * .5 * lampL; }
#endif
#ifdef SMOOTH
  col = mix(col, uSkyCol * .5, wetUp * .2);
#elif !defined(FOLIAGE)
if (wetUp > .01) { // damp sheen everywhere, shallow puddles that mirror a brushed sky
  float pn = texture2D(tPaint, wP.xz * .083).g + br.b * .05 + br.a * .03; 
  #ifndef SNOWK
    puddle = smoothstep(.57, .68, pn) * smoothstep(.9, .97, wN.y);
  #endif
  float rimP = puddle * (1. - puddle) * 2.;
  vec3 wv = (vec4(vDir, 0.) * viewMatrix).xyz; float fr = pow(1. - saturate(dot(wN, wv)), 2.), streak = texture2D(tPaint, vec2(wP.x * .5 - wP.z * .27, (wP.z + wP.x * .5) * .06) + uTime * .004).g; streak = mix(streak, texture2D(tPaint, wP.xz * .47 + br.rg * .06 - uTime * .011).g, .55); // ripples break the reflection up
  vec3 refl = alb * .1 + uSkyCol * (.12 + .5 * smoothstep(.4, .75, streak)); col = mix(col, uSkyCol * .6, wetUp * (.08 + .22 * fr)); refl += lampL * .3 * smoothstep(.42, .62, streak); col = mix(col, refl, wetUp * puddle * (.62 + .25 * fr)); col += uSkyCol * rimP * wetUp * .1 + glint * lampL * wetUp * (.5 + puddle);
}
#endif
{ float fres = 1. - saturate(dot(normal, vDir)); col += uRim * uRimK * smoothstep(.6, .72, fres) * (.12 + .88 * saturate(key)) * (.2 + .8 * alb); }
#ifdef CEL
  { float dk = 1. - smoothstep(.04, .2, dot(alb, vec3(.3, .55, .15)));
  #ifdef PERSON
    #ifdef FINE
     dk = max(dk, .6) * 2.;
    #else
     dk *= .6; // a bright edge breaks into dots without smoothing
    #endif
    // people carry it on every colour, so nobody sinks into dark panelling
  #endif
  col += vec3(.2, .15, .17) * uLampFar.r * dk * smoothstep(.58, .82, 1. - saturate(dot(normal, vDir))) * (.55 + .45 * wN.y); } // after dark a thin lamplit edge lifts black hair and navy cloth off the boards
#endif
col += (uSun * key + uFillUp) * frost * 1.2;
#ifdef PERSON
  if (outdoor > .01) { float nt = outdoor * smoothstep(.34, .56, uLampFar.r), e = smoothstep(.5, .85, 1. - saturate(dot(normal, vDir))); // moonlight on people in the street, or they sink into the dark ground
    col += nt * (alb * vec3(.07, .085, .13) + vec3(.012, .016, .03));
    #ifdef FINE
      col += nt * e * vec3(.045, .065, .12) * (.4 + .6 * saturate(wN.y + .4));
    #endif
  }
#endif
#if defined(FOLIAGE) && defined(SNOW)
  col = mix(col, dot(col, vec3(.3, .5, .2)) * vec3(.93, .98, 1.16), .7 * uSnowfall * open * smoothstep(.22, .4, uSun.r)); // by day frosted leaves share the blue of the drifts instead of turning grey; after dark the light itself is violet
#endif
reflectedLight.directDiffuse = max(col, 0.);
`;
