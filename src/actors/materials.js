// Shared shading for every character. Outfits sample one texture array, so a whole costume is a single draw call.
import * as THREE from 'three';
import { tierOf } from '../render/tiers.js';
import { U as veg } from '../world/veg/shader.js'; // shares its frame counter, so hair and leaves dither in step
const BASE = ['linen', 'wool', 'boucle', 'leather', 'hide', 'quilt', 'iron', 'brass', 'wood', 'bark', 'moss', 'fleece', 'waxed', 'bone', 'pores', 'twill', 'shield'], STONE = 'slate'; // slate is layer 17: only the slate-ram wears it, and she is never met on Smooth
const DIR = './assets/actors/tex/';
let shared = null;
async function bitmap(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
async function layerArray(prefix, size, lite, canvas) {
  const LAYERS = lite ? BASE : [...BASE, STONE];
  const t = new THREE.DataArrayTexture(null, size, size, LAYERS.length);
  const fill = async () => {
    const data = new Uint8Array(size * size * 4 * LAYERS.length), cv = document.createElement('canvas'); cv.width = cv.height = size;
    const g = cv.getContext('2d', { willReadFrequently: true });
    for (const [i, n] of LAYERS.entries()) { const b = await bitmap(`${DIR}${prefix}_${n}${lite && prefix === 's' && n === 'shield' ? '_lite' : ''}.webp`); g.drawImage(b, 0, 0, size, size); b.close(); data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); }
    t.image.data = data; t.source.dataReady = true; t.needsUpdate = true;
  };
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  // Let go once the graphics chip holds them, and read again should it lose them: a phone does that to games in the background.
  t.onUpdate = () => { if (t.source.dataReady) { t.image.data = null; t.source.dataReady = false; } }; canvas.addEventListener('webglcontextlost', () => { fill().catch(e => console.warn('[actors]', e.message)); }); await fill(); return t;
}
export async function actorAssets(ctx) {
  return shared ??= (async () => {
    const low = ctx.quality === 'low', size = low ? 512 : 1024, [nor, srf] = await Promise.all([layerArray('n', size, ctx.lite, ctx.renderer.domElement), layerArray('s', size, ctx.lite, ctx.renderer.domElement)]);
    nor.anisotropy = srf.anisotropy = low ? 2 : 8;
    const cache = new Map(), limit = low ? 1024 : 2048;
    const tex = (name, srgb, opt = {}) => {
      if (!cache.has(name)) cache.set(name, (async () => {
        let b = await bitmap(DIR + name + '.webp'); if (b.width > limit) b = await createImageBitmap(b, { resizeWidth: limit, resizeHeight: limit, premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = low ? 2 : 8; if (opt.clamp !== true) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
      })());
      return cache.get(name);
    };
    return { soft: tierOf(ctx).taa, lite: ctx.lite, nor: { value: nor }, srf: { value: srf }, tex, low, hair: await tex('hair', false, { clamp: true }), uniforms: { uTime: { value: 0 } } };
  })();
}
const HEAD_V = /* glsl */`attribute vec4 _tint; attribute vec4 _mat; varying vec3 vTint; varying vec4 vMat; varying vec2 vU; varying vec3 vRest;\n`;
const BODY_V = /* glsl */`#include <begin_vertex>\n vTint = pow(_tint.rgb, vec3(2.2)); vMat = vec4(_mat.x, _mat.yzw / 255.0); vU = uv; vRest = position;\n`;
const HEAD_F = /* glsl */`
precision highp sampler2DArray; uniform sampler2DArray uNor, uSrf; varying vec3 vTint; varying vec4 vMat; varying vec2 vU; varying vec3 vRest;
mat3 actorFrame(vec3 P, vec3 N, vec2 uv) { vec3 a = dFdx(P), b = dFdy(P); vec2 s = dFdx(uv), t = dFdy(uv); vec3 p = cross(b, N), q = cross(N, a); vec3 T = p * s.x + q * t.x, B = p * s.y + q * t.y; float d = max(dot(T, T), dot(B, B)); float k = d == 0.0 ? 0.0 : inversesqrt(d); return mat3(T * k, B * k, N); }
`;
const AO = /* glsl */`
 { float dv = saturate(dot(geometryNormal, geometryViewDir)); reflectedLight.indirectDiffuse *= actorAO; reflectedLight.directDiffuse *= mix(1.0, actorAO, 0.45); reflectedLight.directSpecular *= mix(1.0, actorAO, 0.6);
   reflectedLight.indirectSpecular *= saturate(pow(dv + actorAO, exp2(-16.0 * material.roughness - 1.0)) - 1.0 + actorAO); }
`;
function patch(m, assets, uniforms, fn, key) {
  m.defines = { ...m.defines, TW_ACTOR: 1 };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uNor: assets.nor, uSrf: assets.srf }, uniforms); s.vertexShader = HEAD_V + s.vertexShader.replace('#include <begin_vertex>', BODY_V); s.fragmentShader = HEAD_F + s.fragmentShader; fn(s); };
  m.customProgramCacheKey = () => key; return m;
}
const swap = (s, chunk, code) => { s.fragmentShader = s.fragmentShader.replace(`#include <${chunk}>`, code); };

// Drape by place on the body, not by the unwrap: long hanging folds below the belt, short slack creases above it and round the sleeves. foldH is the relief in metres.
const FOLK = /* glsl */`float foldH = 0.0; { float soft = isSoft * uDye2.w * step(layer, 15.5), under = clamp(1.0 - abs(vMat.w * 2.0 - 1.0), 0.0, 1.0), y = vRest.y, a = atan(vRest.x, vRest.z + 0.02), hang = smoothstep(1.04, 0.74, y) * (1.0 - under), arm = smoothstep(0.17, 0.25, abs(vRest.x)) * smoothstep(0.9, 1.0, y);
        float f1 = 1.0 - abs(2.0 * clothN(vec2(a * 3.6 + 9.0, y * 0.75 + 2.0)) - 1.0), f2 = clothN(vec2(a * 9.0 + 31.0, y * 1.9)), c1 = 1.0 - abs(2.0 * clothN(vec2((vRest.x + y * 0.7) * 8.0 + 5.0, (y - abs(vRest.x) * 0.8) * 15.0)) - 1.0), c2 = clothN(vec2(vRest.z * 13.0 + y * 6.0, y * 24.0 + abs(vRest.x) * 14.0));
        float f = mix(c1 * 0.6 + c2 * 0.4, f1 * 0.7 + f2 * 0.3, hang); foldH = soft * f * mix(mix(0.011, 0.015, arm), 0.034, hang); base *= mix(1.0, mix(0.50, 1.20, smoothstep(0.22, 0.86, f)), soft * mix(0.62, 0.85, hang));
        // A cloth of many wools, let down and mended: slubs along the weave, fades, and the odd patch of something else.
        vec3 slub = texture(uSrf, vec3(vU * vec2(0.23, 0.31), layer)).xyz; base *= mix(1.0, mix(0.70, 1.30, smoothstep(0.55, 0.85, slub.g)), soft * 0.7); float fade = clothN(vRest.xy * vec2(5.0, 3.4) + vRest.z * 3.0 + 17.0); base = mix(base, vec3(dot(base, vec3(0.33, 0.5, 0.17))) * vec3(1.18, 1.10, 0.96), soft * 0.38 * smoothstep(0.52, 0.86, fade));
        vec2 pc = vec2(a * 1.7, y * 4.6) + 0.13, pi_ = floor(pc), pf = abs(fract(pc) - 0.5); float ph = fract(sin(dot(pi_, vec2(41.3, 289.1))) * 4375.85), pm = step(ph, 0.16) * soft * (1.0 - arm), pe = max(pf.x * 1.25 + 0.04 * sin(pc.y * 21.0), pf.y + 0.03 * sin(pc.x * 17.0)), patchIn = pm * step(pe, 0.36); base = mix(base, mix(uDye2.rgb * vec3(0.10, 0.085, 0.065), vec3(0.15, 0.125, 0.09), step(0.08, ph)) * lum, patchIn * 0.72); base *= 1.0 - pm * 0.6 * smoothstep(0.035, 0.0, abs(pe - 0.36)); foldH += patchIn * 0.002;
        float damp = smoothstep(0.62, 0.12, y + (fade - 0.5) * 0.45) * soft; base *= mix(vec3(1.0), vec3(0.50, 0.44, 0.38), damp * 0.75); }`;
// Coarse coats laid on along the body: guard hairs in locks, a dark back and a few dark patches, sharp at arm's length.
const PELT = /* glsl */`{ float hair = 1.0 - step(12.5, layer) * step(layer, 13.5); vec2 q = vec2(vRest.z + 0.35 * abs(vRest.x), vRest.y + abs(vRest.x) * 0.5); float w = fwidth(q.x) + fwidth(q.y);
        float lock = clothN(vec2(q.x * 26.0 + q.y * 9.0, q.y * 9.0)), strand = clothN(vec2(q.x * 150.0 + q.y * 60.0 + lock * 5.0, q.y * 24.0)); strand = mix(strand, 0.5, clamp(w * 170.0 - 0.3, 0.0, 1.0)); lock = mix(lock, 0.5, clamp(w * 26.0 - 0.3, 0.0, 1.0));
        float pied = smoothstep(0.50, 0.60, clothN(q * vec2(3.1, 4.3) + 7.0) + (lock - 0.5) * 0.16), back = smoothstep(0.16, 0.02, abs(vRest.x)) * smoothstep(0.62, 0.80, vRest.y); base = mix(base, vTint * lum, 0.5 * hair);
        base *= mix(vec3(1.0), mix(vec3(0.42, 0.38, 0.34), vec3(1.38, 1.34, 1.26), smoothstep(0.12, 0.88, lock * 0.5 + strand * 0.5)), hair); base *= mix(vec3(1.0), vec3(0.30, 0.25, 0.21), hair * max(pied * 0.85, back * 0.6)); }`;
/** Cloth, leather, metal, wood. glow drives emissive parts (lantern core). */
export function outfitMaterial(assets, { side = THREE.FrontSide, mud = 0.5, glow = 0xff9a3c, power = 3.2, slick = 0, dye = null, dye2 = dye, folk = false, pelt = false, mark = [0, 0] } = {}) { // folk: villagers' clothes, with drape, patches and wear painted in by place on the body
  const u = { uMud: { value: mud }, uGlow: { value: new THREE.Color(glow) }, uGlowPower: { value: power }, uDye: { value: new THREE.Vector4(...(dye ?? [1, 1, 1]), dye ? .84 : 0) }, uDye2: { value: new THREE.Vector4(...(dye2 ?? [1, 1, 1]), folk ? 1 : 0) }, uSlick: { value: slick }, uWet: { value: -10 }, uFlash: { value: 0 }, uMark: { value: new THREE.Vector3(0, ...mark) } }, m = new THREE.MeshStandardMaterial({ side, metalness: 0, roughness: 1 });
  m.userData.u = u;
  return patch(m, assets, u, s => {
    // Trousers under a coat (extra = 0.5) are drawn a hand's width further back, so a raised knee never cuts through the skirt.
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n { float under = _mat.x > 11.5 && _mat.x < 14.5 ? 0.0 : clamp(1.0 - abs(_mat.w / 255.0 * 2.0 - 1.0), 0.0, 1.0); if (under > 0.0) { vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1.0 + 0.18 * under / max(0.3, -mvPosition.z)), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; } }`);
    // Dyed wool: the cloth keeps its own light and dark and takes the dye's hue; linen takes a little, leather, wood and metal none.
    // Each garment has its own: the coat the first dye, hood, waistcoat and shawl the second, trousers next to none. Shoulders bleach in the sun, and a skirt hangs in light and dark folds.
    s.vertexShader = 'uniform vec4 uDye, uDye2;\n' + s.vertexShader.replace('vRest = position;', `vRest = position; { float l = _mat.x, under = clamp(1.0 - abs(_mat.w / 255.0 * 2.0 - 1.0), 0.0, 1.0), cloth = l < 2.5 || (l > 4.5 && l < 5.5) || (l > 10.5 && l < 12.5) || (l > 14.5 && l < 15.5) ? 1.0 : 0.0, k = uDye.w * cloth * (l < 0.5 ? 0.42 : 1.0) * (1.0 - 0.75 * under);
      vec3 dy = (l > 1.5 && l < 12.5) ? uDye2.rgb : uDye.rgb; vTint = mix(vTint, dy * (dot(vTint, vec3(0.3, 0.59, 0.11)) + 0.012), k);
      float wear = uDye2.w * cloth, sun = smoothstep(1.02, 1.48, position.y); vTint = mix(vTint, mix(vec3(dot(vTint, vec3(0.34, 0.52, 0.14))), vTint, 0.84) * 1.18, sun * wear * 0.7);
      ${assets.lite ? 'float a = atan(position.x, position.z), hang = smoothstep(1.0, 0.55, position.y); vTint *= 1.0 + wear * (hang * 0.30 * sin(a * 7.0 + position.y * 2.0 + sin(a * 3.0) * 1.5) + 0.10 * sin(position.y * 31.0 + position.x * 17.0) - 0.10 - 0.18 * smoothstep(0.75, 0.2, position.y));' : ''} }`);
    if (!assets.lite) s.vertexShader = 'varying vec3 vRestN;\n' + s.vertexShader.replace('vRest = position;', 'vRest = position; vRestN = normal;');
    s.fragmentShader = `${assets.lite ? '' : 'varying vec3 vRestN; '}uniform float uMud, uGlowPower, uWet, uFlash, uSlick; uniform vec3 uMark; uniform vec3 uGlow;\n${(folk || pelt) && !assets.lite ? `uniform vec4 uDye2; float clothN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 4375.85); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }\n` : ''}` + s.fragmentShader;
    swap(s, 'map_fragment', /* glsl */`
      float layer = floor(vMat.x + 0.5); vec3 nTex = texture(uNor, vec3(vU, layer)).xyz, sTex = texture(uSrf, vec3(vU, layer)).xyz, big = texture(uSrf, vec3(vU * 0.13 + 0.37, 12.0)).xyz;
      ${assets.lite ? '' : `// Slick hide is laid on by place in the body, not by the seamed unwrap: no patches, no streaks.
      float slimy = uSlick * step(2.5, layer) * step(layer, 4.5); vec3 slimeD = vec3(0.0), slime = vec3(0.73);
      if (slimy > 0.0) { vec3 k = pow(abs(normalize(vRestN)), vec3(3.0)); k /= k.x + k.y + k.z; vec3 q = vRest * 1.5, r = vRest * 0.55 + 0.21;
        sTex = texture(uSrf, vec3(q.zy, 3.0)).xyz * k.x + texture(uSrf, vec3(q.xz, 3.0)).xyz * k.y + texture(uSrf, vec3(q.xy, 3.0)).xyz * k.z;
        slime = texture(uSrf, vec3(r.zy, 12.0)).xyz * k.x + texture(uSrf, vec3(r.xz, 12.0)).xyz * k.y + texture(uSrf, vec3(r.xy, 12.0)).xyz * k.z; 
        #define SLIME_N(u, a) { vec2 X = texture(uNor, vec3((u).zy, 3.0)).xy * 2.0 - 1.0, Y = texture(uNor, vec3((u).xz, 3.0)).xy * 2.0 - 1.0, Z = texture(uNor, vec3((u).xy, 3.0)).xy * 2.0 - 1.0; slimeD += a * (vec3(0.0, X.y, X.x) * k.x + vec3(Y.x, 0.0, Y.y) * k.y + vec3(Z.xy, 0.0) * k.z); }
        SLIME_N(r, 1.15) ${assets.low ? '' : 'SLIME_N(q, 0.32)'} slimeD /= 1.0 + 90.0 * length(fwidth(vRest));
        nTex = vec3(0.5, 0.5, smoothstep(0.62, 0.72, sTex.g) * 0.5 + 0.5); }`.replace(/\/\/.*\n/, '\n')}
      float glowPart = step(12.5, layer) * step(layer, 13.5) * step(0.9, vMat.w);
      float isMetal = step(5.5, layer) * step(layer, 7.5), isSoft = 1.0 - step(2.5, layer) * step(layer, 4.5) - step(5.5, layer) * step(layer, 9.5)${assets.lite ? '' : ' - step(16.5, layer)'};
      float lum = pow(sTex.g, 2.2) * 2.0, grime = pow(big.g, 2.2) * 2.0;
      vec3 rust = vec3(0.17, 0.066, 0.028) * lum;
      vec3 base = vTint * mix(diffuseColor.rgb, vec3(1.0), isMetal) * mix(1.0, lum, 0.85) * mix(1.0, grime, 0.22 * (1.0 - isMetal));
      float metalMask = isMetal * sTex.b; float rusty = isMetal * step(layer, 6.5) * (1.0 - sTex.b) * vMat.z * 1.4; rusty = saturate(rusty);
      base = mix(base, rust, rusty); metalMask = isMetal * (1.0 - rusty);
      // Old mud climbs from the hem and gathers in the weave.
      float mudLine = smoothstep(0.78, 0.06, vRest.y + (grime - 1.0) * ${assets.lite ? '0.38' : '1.05'}) * uMud; mudLine = saturate(mudLine * (0.55 + 0.9 * (1.0 - sTex.g)) + vMat.z * (1.0 - isMetal) * 0.45 * smoothstep(0.7, 1.4, grime));
      base = mix(base, vec3(0.088, 0.066, 0.045) * mix(0.7, 1.2, sTex.g)${assets.lite ? '' : ' * mix(0.42, 1.0, smoothstep(0.02, 0.42, vRest.y + (texture(uSrf, vec3(vU * 0.6 + 0.4, 12.0)).g - 0.73) * 2.2))'}, mudLine * ${assets.lite ? '0.8' : '0.9'});
      float wet = smoothstep(0.10, -0.03, vRest.y - uWet - (grime - 1.0) * 0.1); base *= mix(1.0, 0.45, wet * (1.0 - isMetal));
      ${folk && !assets.lite ? FOLK : pelt && !assets.lite ? PELT : ''}
      float isWax = step(11.5, layer) * step(layer, 12.5); vec3 worn = texture(uSrf, vec3(vU * 0.41 + 0.13, 12.0)).xyz; float crease = smoothstep(0.55, 0.85, worn.g) * isWax, stain = smoothstep(0.52, 0.25, big.g) * isWax;
      base = mix(base, base * 1.3 + vec3(0.008, 0.007, 0.005), crease * 0.25); base *= 1.0 - stain * 0.28;
      if (layer > 15.5${assets.lite ? '' : ' && layer < 16.5'}) { base = pow(sTex, vec3(2.2)); metalMask = 0.9 * (1.0 - smoothstep(-0.03, 0.02, base.g - base.r)); base *= 1.0 + 0.7 * metalMask; mudLine = 0.0; }
      // The wardens' mark, three cast rings, printed in lime on the back of the cloak and mostly worn away.
      if (uMark.z > 0.0 && isWax > 0.5 && vRest.z < -0.05) { float md = length(vec2(vRest.x, vRest.y - uMark.y)) / uMark.z, bandM = 0.0; for (int i = 0; i < 3; i++) bandM = max(bandM, 1.0 - smoothstep(0.050, 0.062, abs(md - 0.30 - 0.32 * float(i)))); bandM *= step(0.10, abs(vRest.x / uMark.z) + step(vRest.y, uMark.y)); base = mix(base, vec3(0.42, 0.38, 0.30) * mix(0.7, 1.15, sTex.g), bandM * mix(1.0, 0.35, crease) * mix(0.55, 1.0, smoothstep(0.75, 0.35, big.g)) * 0.75 * (1.0 - mudLine)); }
      ${assets.lite ? '' : 'base *= mix(1.0, 0.55 + 0.65 * smoothstep(0.67, 0.79, slime.g), slimy);'}
      diffuseColor.rgb = base; float actorAO = vMat.y * mix(1.0, nTex.b, 0.9);`);
    swap(s, 'roughnessmap_fragment', /* glsl */`float roughnessFactor = mix(layer > 15.5${assets.lite ? '' : ' && layer < 16.5'} ? mix(0.80, ${assets.lite ? '0.33' : 'mix(0.44, 0.19, smoothstep(0.06, 0.34, base.r))'}, metalMask) + (nTex.b < 0.6 ? 0.1 : 0.0) : clamp(sTex.r, 0.18, 1.0), 0.88, max(mudLine * 0.8, rusty)); roughnessFactor = mix(roughnessFactor, mix(0.42, 0.9, saturate(crease + mudLine + worn.r * 0.35)), isWax * 0.85); roughnessFactor = mix(roughnessFactor, 0.28, wet * 0.8);${assets.lite ? '' : ' if (uSlick > 0.0) roughnessFactor = mix(roughnessFactor, mix(0.27, 0.66, smoothstep(0.69, 0.79, 0.82 * slime.g + 0.18 * sTex.g)), slimy * (1.0 - 0.6 * mudLine));'}`);
    swap(s, 'metalnessmap_fragment', 'float metalnessFactor = metalMask;');
    swap(s, 'normal_fragment_maps', /* glsl */`{ vec2 xy = nTex.xy * 2.0 - 1.0;  float z = sqrt(max(0.0, 1.0 - dot(xy, xy))); normal = normalize(actorFrame(-vViewPosition, normal, vU) * vec3(xy, z)); }
      ${folk && !assets.lite ? '{ vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition), a = cross(Y, normal), b = cross(normal, X); float d = dot(X, a), hx = dFdx(foldH), hy = dFdy(foldH); vec3 g = (hx * a + hy * b) * sign(d) / max(abs(d), 1e-9); normal = normalize(normal - g * min(1.0, 0.95 / max(length(g), 1e-4))); }' : ''}
      ${assets.lite ? '' : 'if (slimy > 0.0) { vec3 a = dFdx(vRest), b = dFdy(vRest); float aa = dot(a, a), bb = dot(b, b), ab = dot(a, b), da = dot(slimeD, a), db = dot(slimeD, b), dt = max(aa * bb - ab * ab, 1e-18); vec3 v = (dFdx(-vViewPosition) * (da * bb - db * ab) + dFdy(-vViewPosition) * (db * aa - da * ab)) / dt; normal = normalize(normal + v * min(1.0, 0.9 / max(length(v), 1e-4))); }'}
      { float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); diffuseColor.rgb *= 1.0 + rim * 1.1 * isSoft * (1.0 - wet); }`);
    swap(s, 'emissivemap_fragment', `totalEmissiveRadiance += uGlow * uGlowPower * glowPart * (0.75 + 0.5 * sTex.g) + vec3(1.0, 0.55, 0.3) * uFlash * 0.35; diffuseColor.rgb *= 1.0 - glowPart * 0.8;`);
    swap(s, 'aomap_fragment', AO);
  }, assets.lite ? 'actor-outfit' : folk ? 'actor-outfit-folk' : pelt ? 'actor-outfit-pelt' : 'actor-outfit');
}
/** Skin: wrapped, red-shifted diffusion, two specular lobes and tiling pores over the scanned-tone map. */
/** The Smooth level keeps this simpler skin. */
function skinPlain(assets, map, normalMap, { tint = 0xffffff, scatter = 1, oil = 1 } = {}) {
  const u = { uScatter: { value: scatter }, uOil: { value: oil }, uSkinN: { value: normalMap }, uFlash: { value: 0 }, uWet: { value: -10 } }, m = new THREE.MeshStandardMaterial({ map, color: tint, metalness: 0, roughness: 0.5 }); m.userData.u = u;
  return patch(m, assets, u, s => {
    s.fragmentShader = `uniform float uScatter, uOil, uFlash, uWet; uniform sampler2D uSkinN;\n` + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      float scalp = vMat.w; diffuseColor.rgb = mix(diffuseColor.rgb, vTint, scalp * 0.92) ; vec3 pore = texture(uNor, vec3(vU * 34.0, 14.0)).xyz; float poreS = texture(uSrf, vec3(vU * 34.0, 14.0)).g; diffuseColor.rgb *= mix(1.0, pow(poreS, 2.2) * 2.0, 0.5 * (1.0 - scalp)); float actorAO = vMat.y;`);
    swap(s, 'roughnessmap_fragment', `float blotch = texture(uSrf, vec3(vU * 3.0, 12.0)).g; float roughnessFactor = mix(0.60, 0.44, uOil * 0.5) + (blotch - 0.6) * 0.42 + scalp * 0.25 + (1.0 - pore.b) * 0.3; float wet = smoothstep(0.04, -0.03, vRest.y - uWet); roughnessFactor = mix(roughnessFactor, 0.2, wet); diffuseColor.rgb *= 1.0 - wet * 0.25;`);
    swap(s, 'normal_fragment_maps', /* glsl */`vec3 smoothN = normal; { mat3 F = actorFrame(-vViewPosition, normal, vU); vec2 a = (texture2D(uSkinN, vU).xy * 2.0 - 1.0) * 1.0 + (pore.xy * 2.0 - 1.0) * 0.8; normal = normalize(F * vec3(a, 1.0)); }`);
    swap(s, 'lights_physical_pars_fragment', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', /* glsl */`
      float w = dot(geometryNormal, directLight.direction); vec3 wrap = vec3(0.34, 0.20, 0.14) * uScatter; vec3 sss = saturate((w + wrap) / ((1.0 + wrap) * (1.0 + wrap)));
      float back = pow(saturate(dot(geometryViewDir, -normalize(directLight.direction + geometryNormal * 0.35))), 4.0) * 0.18 * uScatter;
      vec3 lobe = BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material) * 0.0;
      reflectedLight.directDiffuse += directLight.color * diffuseBRDF * (sss * (1.0 - F) + back * vec3(1.0, 0.28, 0.12));`));
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.0, 0.5, 0.3) * uFlash * 0.3;');
    swap(s, 'aomap_fragment', AO.replace('reflectedLight.indirectDiffuse *= actorAO', 'reflectedLight.indirectDiffuse *= mix(vec3(actorAO), vec3(1.0), vec3(0.16, 0.08, 0.06)) * vec3(0.90, 1.0, 1.05)'));
  }, 'actor-skin-plain');
}
export function skinMaterial(assets, ...rest) { return (assets.lite ? skinPlain : skinRich)(assets, ...rest); }
function skinRich(assets, map, normalMap, { tint = 0xffffff, scatter = 1, oil = 1, level = -10, sat = 1 } = {}) {
  const u = { uScatter: { value: scatter }, uOil: { value: oil }, uSkinN: { value: normalMap }, uFlash: { value: 0 }, uWet: { value: -10 }, uSat: { value: sat } }, m = new THREE.MeshStandardMaterial({ map, color: tint, metalness: 0, roughness: 0.5 }); m.userData.u = u;
  return patch(m, assets, u, s => {
    s.fragmentShader = `uniform float uScatter, uOil, uFlash, uWet, uSat; uniform sampler2D uSkinN; vec3 skinSmooth;\n` + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      float scalp = vMat.w; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, uSat); diffuseColor.rgb = mix(diffuseColor.rgb, vTint, scalp * 0.92) ; vec3 pore = texture(uNor, vec3(vU * 52.0, 14.0)).xyz; float poreS = texture(uSrf, vec3(vU * 52.0, 14.0)).g; diffuseColor.rgb *= mix(1.0, pow(poreS, 2.2) * 2.0, 0.26 * (1.0 - scalp)); float actorAO = vMat.y;`);
    swap(s, 'roughnessmap_fragment', `float blotch = texture(uSrf, vec3(vU * 3.0, 12.0)).g; float roughnessFactor = mix(0.62, 0.42, uOil * 0.5) + (blotch - 0.6) * 0.42 + scalp * 0.25 + (1.0 - pore.b) * 0.3; ${level > 0 ? `{ vec3 f = vRest - vec3(0.0, ${level.toFixed(4)}, 0.0); float ax = abs(f.x), face = step(0.02, vRest.z); /* oil sits on the nose, brow and lips; cheeks stay matt */ float shine = 0.17 * smoothstep(0.022, 0.008, ax) * smoothstep(-0.058, -0.044, f.y) * smoothstep(0.012, -0.010, f.y) + 0.20 * smoothstep(0.030, 0.020, ax) * smoothstep(-0.088, -0.080, f.y) * smoothstep(-0.060, -0.067, f.y) + 0.11 * smoothstep(0.050, 0.020, ax) * smoothstep(0.014, 0.028, f.y) * smoothstep(0.075, 0.055, f.y) + 0.07 * smoothstep(0.020, 0.040, ax) * smoothstep(-0.040, -0.026, f.y) * smoothstep(-0.008, -0.018, f.y); roughnessFactor -= shine * face * (0.7 + 0.6 * blotch); }` : ''} roughnessFactor = max(roughnessFactor, 0.24); float wet = smoothstep(0.04, -0.03, vRest.y - uWet); roughnessFactor = mix(roughnessFactor, 0.2, wet); diffuseColor.rgb *= 1.0 - wet * 0.25;`);
    swap(s, 'normal_fragment_maps', /* glsl */`vec3 smoothN = normal; { mat3 F = actorFrame(-vViewPosition, normal, vU); vec2 a = (texture2D(uSkinN, vU).xy * 2.0 - 1.0) * 1.0 + (pore.xy * 2.0 - 1.0) * 0.45; skinSmooth = smoothN; normal = normalize(F * vec3(a, 1.0)); }`);
    swap(s, 'lights_physical_pars_fragment', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', /* glsl */`
      vec3 w = mix(vec3(dot(skinSmooth, directLight.direction)), vec3(dot(geometryNormal, directLight.direction)), vec3(0.42, 0.58, 0.68)); vec3 wrap = vec3(0.40, 0.25, 0.19) * uScatter; /* red light travels furthest under the skin, so it sees the softer shape */ vec3 sss = saturate((w + wrap) / ((1.0 + wrap) * (1.0 + wrap)));
      float back = pow(saturate(dot(geometryViewDir, -normalize(directLight.direction + geometryNormal * 0.35))), 4.0) * 0.09 * uScatter;
      vec3 lobe = BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material) * 0.0;
      reflectedLight.directDiffuse += directLight.color * diffuseBRDF * (sss * (1.0 - F) + back * vec3(1.0, 0.28, 0.12));`));
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.0, 0.5, 0.3) * uFlash * 0.3;');
    swap(s, 'aomap_fragment', AO.replace('reflectedLight.indirectDiffuse *= actorAO', 'reflectedLight.indirectDiffuse *= mix(vec3(actorAO), vec3(1.0), vec3(0.28, 0.08, 0.04))'));
  }, 'actor-skin' + level.toFixed(4));
}
/** Eyes: the iris sits behind a wet cornea, lids darken the upper white. */
/** Eyes: the scan gives the sclera and its veins; iris, pupil, limbal ring, lid shadow and one window-shaped catchlight are drawn on top so they stay crisp. */
export function eyeMaterial(assets, map, { level = -10, iris = null } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.45, metalness: 0, specularIntensity: 0.12, clearcoat: assets.lite ? 0.3 : 0.35, clearcoatRoughness: 0.05, envMapIntensity: assets.lite ? 0.06 : 0.05 }); m.userData.u = {}; const c = new THREE.Color(iris ?? 0xffffff), g = x => x.toFixed(4);
  return patch(m, assets, {}, s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      float actorAO = vMat.y * vMat.y; vec2 e0 = (vU - vec2(0.2940, 0.7030)) / 0.1130, e1 = (vU - vec2(0.7060, 0.2970)) / 0.1130; vec2 ed = dot(e0, e0) < dot(e1, e1) ? e0 : e1; float er = length(ed), ew = max(fwidth(er), 0.01);
      vec3 sclera = diffuseColor.rgb * vec3(0.30, 0.25, 0.225) * mix(1.0, 0.62, smoothstep(1.2, 2.3, er));
      ${iris === null ? 'vec3 ic = diffuseColor.rgb * vec3(0.62, 0.52, 0.44);' : `float ea = atan(ed.y, ed.x), fib = 0.5 + 0.25 * sin(ea * 37.0 + sin(ea * 5.0) * 2.0) + 0.25 * sin(ea * 61.0 + er * 7.0); vec3 ic = vec3(${g(c.r)}, ${g(c.g)}, ${g(c.b)}) * mix(0.55, 1.65, fib * smoothstep(0.25, 0.55, er)) * mix(1.5, 0.75, smoothstep(0.40, 0.85, er));`}
      ic *= mix(1.0, 0.18, smoothstep(0.74, 1.0, er)); ic = mix(vec3(0.0015), ic, smoothstep(0.36 - ew, 0.40 + ew, er));
      diffuseColor.rgb = mix(ic, sclera, smoothstep(0.96 - ew, 1.06 + ew, er)); diffuseColor.rgb *= mix(0.35, 1.0, actorAO);
      ${level > 0 ? `diffuseColor.rgb *= mix(1.0, 0.28, smoothstep(-0.0010, 0.0058, vRest.y - ${g(level)}));` : ''}
      vec2 cl = (ed - vec2(-0.40, -0.34)) / ${assets.lite ? 'vec2(0.13, 0.17)' : 'vec2(0.14, 0.18)'}; float glint = 1.0 - smoothstep(1.0 - ew * 4.0, 1.0 + ew * 4.0, length(cl)); diffuseColor.rgb = mix(diffuseColor.rgb, ${assets.lite ? 'vec3(0.9), glint * 0.85' : 'vec3(1.3), glint * 0.92'});`);
    swap(s, 'aomap_fragment', AO);
  }, 'actor-eye' + level.toFixed(4) + iris);
}
/** Hair cards: two shifted anisotropic lobes along the strand, coverage sharpened so cut edges stay thin at any distance. */
export function hairMaterial(assets, { gloss = 1, tint = 0xffffff, blend = false } = {}) { // blend: soft card edges for close views on phones, which have no temporal smoothing
  const u = { uGloss: { value: gloss }, uHair: { value: assets.hair }, uFlash: { value: 0 }, uFrame: veg.uFrame }, m = new THREE.MeshStandardMaterial({ transparent: blend, color: tint, side: THREE.DoubleSide, roughness: 0.6, metalness: 0 }); m.userData.u = u;
  return patch(m, assets, u, s => {
    s.fragmentShader = `uniform float uGloss, uFlash, uFrame; uniform sampler2D uHair; vec3 hairT; float hairShift, hairRoot; vec3 hairTint;\n` + s.fragmentShader;
    swap(s, 'map_fragment', /* glsl */`vec4 hs = texture2D(uHair, vU); float solid = step(0.9, vMat.w); float cover = max(hs.a, solid);
      if (solid < 0.5) { ${assets.soft ? 'cover = cover * mix(1.0, 0.72, step(0.4, vMat.w) * step(vU.x, 0.74)) * smoothstep(0.0, 0.30, vU.y + step(0.4, vMat.w)) * smoothstep(1.02, 0.86, vU.y - step(0.4, vMat.w)); if (cover < 0.05 + 0.80 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrame, vec2(0.06711056, 0.00583715))))) discard;' : blend ? 'cover *= mix(1.0, 0.78, step(0.4, vMat.w) * step(vU.x, 0.74)); if (cover < 0.14) discard; diffuseColor.a = smoothstep(0.14, 0.62, cover) * smoothstep(0.0, 0.14, vU.y + step(0.4, vMat.w));' : 'cover = (cover - 0.42) / max(fwidth(cover), 0.02) + 0.5; if (cover < 0.5) discard;'} }
      float strand = mix(hs.r, 0.62, step(0.4, vMat.w) * (1.0 - solid)); diffuseColor.rgb = vTint * diffuse * mix(0.32, 1.5, strand * strand) * (0.82 + 0.36 * hs.g); hairShift = (hs.g - 0.5) * 0.22; hairTint = vTint * diffuse; hairRoot = solid > 0.5 ? 1.0 : smoothstep(0.0, 0.26, vU.y); ${assets.soft || blend ? '' : 'if (solid < 0.5 && vU.y < hs.g * hs.g * 0.17) discard;'} diffuseColor.rgb *= mix(0.45, 1.0, hairRoot); float actorAO = vMat.y * mix(0.62, 1.0, hs.b);`);
    swap(s, 'roughnessmap_fragment', 'float roughnessFactor = 0.62;');
    swap(s, 'normal_fragment_maps', /* glsl */`{ mat3 F = actorFrame(-vViewPosition, normal, vU); hairT = normalize(F[1]); normal = normalize(normal + F[0] * (hs.g - 0.5) * 0.5); }`);
    swap(s, 'lights_physical_pars_fragment', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;', /* glsl */`
      { vec3 H = normalize(directLight.direction + geometryViewDir); float g = saturate(dotNL * 1.4 + 0.15); vec3 T1 = normalize(hairT + geometryNormal * (hairShift - 0.10)), T2 = normalize(hairT + geometryNormal * (hairShift + 0.14));
        float a = dot(T1, H), b = dot(T2, H); float s1 = pow(sqrt(max(0.0, 1.0 - a * a)), 120.0), s2 = pow(sqrt(max(0.0, 1.0 - b * b)), 26.0);
        float through = pow(saturate(dot(geometryViewDir, -directLight.direction)), 6.0);
        reflectedLight.directSpecular += directLight.color * g * uGloss * mix(0.25, 0.8, hairRoot) * (hairTint * 0.30 * s1 + vec3(0.004) * s1 + hairTint * 0.30 * s2); reflectedLight.directDiffuse += directLight.color * hairTint * through * 0.35 * hairRoot; }`)
      .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.3 ) / 1.69 );'));
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.0, 0.5, 0.3) * uFlash * 0.2;');
    swap(s, 'aomap_fragment', AO + ' reflectedLight.indirectSpecular *= hairTint * 2.2;');
  }, 'actor-hair' + blend);
}
/** Shadow of clothes: what a skirt hides is cast from further back, so a bent thigh throws no dark patch through the cloth over it. */
export function outfitDepth() {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 _mat;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z -= projectionMatrix[2][2] * 0.22 * (_mat.x > 11.5 && _mat.x < 14.5 ? 0.0 : clamp(1.0 - abs(_mat.w / 255.0 * 2.0 - 1.0), 0.0, 1.0));'); };
  m.customProgramCacheKey = () => 'actor-outfit-depth'; return m;
}
export function hairDepth(assets) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uHair = { value: assets.hair }; s.vertexShader = `attribute vec4 _mat; varying vec2 vU; varying float vS;\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vU = uv; vS = _mat.w;'); s.fragmentShader = `uniform sampler2D uHair; varying vec2 vU; varying float vS;\n` + s.fragmentShader.replace('#include <map_fragment>', 'if (texture2D(uHair, vU).a < 0.4 && vS < 230.0) discard;'); };
  m.customProgramCacheKey = () => 'actor-hair-depth'; return m;
}
