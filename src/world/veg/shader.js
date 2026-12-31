// Shared GLSL for all vegetation: instance transform, wind, LOD cross-fade, alpha coverage, translucency.
import * as THREE from 'three';
export const U = { uTime: { value: 0 }, uWind: { value: new THREE.Vector4(.8, .6, .5, 0) }, uPlayer: { value: new THREE.Vector4(0, -999, 0, 0) }, uEye: { value: new THREE.Vector3() }, uFrame: { value: 0 }, tWind: { value: null }, uSunDir: { value: new THREE.Vector3(0, 1, 0) } };
// Set once at start: whether temporal anti-aliasing will resolve dithered edges.
export const opts = { taa: true };
export function windTexture() {
  const n = 128, d = new Uint8Array(n * n * 4), per = (x, y, f, s) => { x *= f / n; y *= f / n; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, h = (a, b) => { const q = Math.sin(((a % f) * 127.1 + (b % f) * 311.7 + s * 74.7)) * 43758.5453; return q - Math.floor(q); }, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); return (h(i, j) * (1 - U) + h(i + 1, j) * U) * (1 - V) + (h(i, j + 1) * (1 - U) + h(i + 1, j + 1) * U) * V; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) d[(j * n + i) * 4 + c] = 255 * (per(i, j, 6, c) * .5 + per(i, j, 13, c + 5) * .3 + per(i, j, 29, c + 11) * .2);
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// Tileable mask of small overlapping leaves. r: distance into the nearest leaf (even histogram), g: that leaf's tone.
function leafMask(crisp) {
  const n = 256, d = new Uint8Array(n * n * 4), v = new Float32Array(n * n).fill(-1), g = new Float32Array(n * n); let q = 77; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; };
  // Sprigs a hand or two wide: leaves fan out to both sides of a short twig, the outer and upper ones catch the light, and dark shows between sprigs.
  for (let k = 0; k < 150; k++) { const x0 = r() * n, y0 = r() * n, a0 = r() * 6.283, tone = r(), h = .35 + .65 * r(), m = 7 + Math.floor(5 * r());
    for (let e = 0; e < m; e++) { const a = a0 + (e === m - 1 ? 0 : (e % 2 ? 1 : -1) * (.45 + .45 * r())), t = e * 3.6, L = (9 + 6 * r()) * (1 - .3 * e / m), W = L * (.27 + .12 * r()), ca = Math.cos(a), sa = Math.sin(a), cx = x0 + Math.cos(a0) * t + ca * L * .85, cy = y0 + Math.sin(a0) * t + sa * L * .85, lit = .10 + .34 * tone + .22 * r() + .26 * e / m + .10 * sa;
      for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) { const u = (i * ca + j * sa) / L, w = (j * ca - i * sa) / W, z = 1 - Math.sqrt(u * u + w * w); if (z <= 0) continue; const p = ((Math.round(cy) + j + 2 * n) % n) * n + (Math.round(cx) + i + 2 * n) % n, y = h * Math.min(1, .45 + z * 2); if (y > v[p]) { v[p] = y; g[p] = Math.min(1, lit + (w > 0 ? .10 : -.04)); } } } }
  const s = Float32Array.from(v).sort(), rank = x => { let a = 0, b = s.length; while (a < b) { const m = (a + b) >> 1; if (s[m] < x) a = m + 1; else b = m; } return a / s.length; };
  for (let p = 0; p < n * n; p++) { d[p * 4] = 255 * rank(v[p]); d[p * 4 + 1] = 255 * (v[p] < 0 ? .04 : g[p]); d[p * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = !crisp;
  // Averaged mipmaps turn the mask grey, and trees twenty strides away into smooth paper shapes. These keep their gaps until a sprig is smaller than a pixel.
  if (crisp) { t.mipmaps = [{ data: d, width: n, height: n }]; let a = Float32Array.from(d), dev = 0; const spread = (f, c) => { let m = 0, q = 0; const N = f.length / 4; for (let i = c; i < f.length; i += 4) { m += f[i]; q += f[i] * f[i]; } m /= N; return [m, Math.sqrt(Math.max(1e-6, q / N - m * m))]; }; dev = spread(a, 1)[1];
    for (let w = n >> 1, l = 0; w >= 1; w >>= 1, l++) { const f = new Float32Array(w * w * 4), k = [1, 1, .9, .7, .45, .2][l] ?? 0, W = w * 2; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) for (let c = 0; c < 4; c++) f[(j * w + i) * 4 + c] = (a[(j * 2 * W + i * 2) * 4 + c] + a[(j * 2 * W + i * 2 + 1) * 4 + c] + a[((j * 2 + 1) * W + i * 2) * 4 + c] + a[((j * 2 + 1) * W + i * 2 + 1) * 4 + c]) / 4;
      const o = new Uint8Array(f), ix = Uint32Array.from({ length: w * w }, (_, i) => i).sort((x, y) => f[x * 4] - f[y * 4]), [m, s] = spread(f, 1), up = 1 + (dev / s - 1) * k; ix.forEach((p, r) => { o[p * 4] = f[p * 4] * (1 - k) + 255 * (r + .5) / ix.length * k; }); for (let p = 0; p < w * w; p++) o[p * 4 + 1] = Math.max(0, Math.min(255, m + (f[p * 4 + 1] - m) * up)); t.mipmaps.push({ data: o, width: w, height: w }); a = f; } } t.needsUpdate = true; return t;
}
export const WIND = /* glsl */`
uniform float uTime; uniform vec4 uWind, uPlayer; uniform sampler2D tWind; uniform vec3 uEye;
// xy: gust 0..1 along the wind and a cross ripple; waves roll downwind.
vec2 vegGust( vec2 p ) { vec2 d = uWind.xy, q = p - d * uTime * ( 3.2 + 5.0 * uWind.z ); vec4 a = textureLod( tWind, q * 0.0042, 0.0 ), b = textureLod( tWind, q * 0.019 + 0.37, 0.0 ); return vec2( smoothstep( 0.28, 0.78, a.r * 0.62 + b.g * 0.38 ), b.b * 2.0 - 1.0 ); }
// No two trees stand quite upright: most lean a little, a few a good deal.
vec2 vegLean( float seed ) { float k = fract( seed * 5.71 ), a = seed * 109.0; return vec2( cos( a ), sin( a ) ) * ( 0.015 + 0.13 * k * k * k ); }
`;
export const FADE_F = /* glsl */`
uniform float uFrame; varying vec2 vFade;
float vegIgn( vec2 p ) { return fract( 52.9829189 * fract( dot( p + 5.588238 * uFrame, vec2( 0.06711056, 0.00583715 ) ) ) ); }
void vegFade() { if ( vFade.x < 1.0 || vFade.y < 1.0 ) { float n = vegIgn( gl_FragCoord.xy ); if ( n >= vFade.x || n < 1.0 - vFade.y ) discard; } }
`;
// iA: position, scale. iB: cos and sin of yaw, tint, seed. iC (rocks): up vector xz
const VPARS = kind => /* glsl */`
${WIND}
attribute vec4 iA, iB, aC; ${kind === 'rock' ? 'attribute vec2 iC;' : ''} uniform vec4 uFade; uniform vec3 uAmp; varying vec4 vC; varying vec4 vI; varying vec2 vFade; varying vec3 vObj;
vec3 vegRot( vec3 p ) { return vec3( p.x * iB.x + p.z * iB.y, p.y, p.z * iB.x - p.x * iB.y ); }
${kind === 'rock' ? 'vec3 vegTilt( vec3 p ) { vec3 u = normalize( vec3( iC.x, 1.0, iC.y ) ), r = normalize( cross( u, vec3( 0.0, 0.0, 1.0 ) ) ); return mat3( r, u, cross( r, u ) ) * p; }' : ''}
`;
const VMAIN = kind => /* glsl */`
	${kind === 'wood' || kind === 'leaf' ? 'float gw = mix( 0.74, 1.30, fract( iB.w * 7.31 ) ); vec3 transformed = vegRot( position * vec3( gw, 1.0, gw ) ) * iA.w;' : 'vec3 transformed = vegRot( position ) * iA.w;'} ${kind === 'wood' || kind === 'leaf' ? 'transformed.xz += vegLean( iB.w ) * max( 0.0, transformed.y );' : ''} vC = aC; vObj = position * iA.w; float vegD = distance( uEye.xz, iA.xz );
	vFade = vec2( 1.0 - smoothstep( uFade.z, uFade.w, vegD ), smoothstep( uFade.x, uFade.y, vegD ) ); if ( uFade.w <= 0.0 ) vFade = vec2( 1.0 );
	${kind === 'rock' ? 'transformed = vegTilt( transformed );' : /* glsl */`
	{ vec2 g = vegGust( iA.xz + transformed.xz * 0.35 ); float w = uWind.z, ph = ( aC.b + iB.w ) * 6.2832, y = max( 0.0, transformed.y ), sw = ( 0.25 + g.x ) * w;
	float bend = uAmp.x * sw * y * y; transformed.xz += uWind.xy * bend + uWind.yx * vec2( -1.0, 1.0 ) * bend * 0.35 * sin( uTime * 1.1 + iB.w * 40.0 ); transformed.y -= bend * bend / max( 1.0, y ) * 0.5;
	float fl = aC.g * uAmp.y * ( 0.35 + sw * 1.6 ); transformed += vec3( uWind.x * 0.6 * sin( uTime * 1.7 + ph ), sin( uTime * 2.3 + ph * 1.7 ) * 0.55, uWind.y * 0.6 * sin( uTime * 1.9 + ph ) ) * fl + vec3( uWind.x, -0.25, uWind.y ) * fl * g.x * 1.3;
	transformed += sin( uTime * vec3( 7.1, 8.3, 6.3 ) + dot( position, vec3( 9.0, 7.0, 11.0 ) ) + ph ) * uAmp.z * ( 0.3 + g.x ) * w * ${kind === 'wood' ? '0.0' : '1.0'}; }`}
	${kind === 'plant' ? `{ vec3 d = iA.xyz - uPlayer.xyz; float l = length( d.xz ), k = ( 1.0 - smoothstep( 0.15, 1.05, l ) ) * step( abs( d.y ), 1.5 ) * aC.g; transformed.xz += d.xz / max( l, 0.05 ) * k * 0.55; transformed.y *= 1.0 - 0.6 * k; } ${''}\n\t#ifdef VEG_SHRINK\n\t{ float L = uFade.w * ( 0.6 + 0.4 * iB.w ); transformed *= mix( 0.02, 1.0, 1.0 - smoothstep( L * 0.82, L, vegD ) ); vFade.x = 1.0; }\n\t#endif\n` : ''}
	vI = vec4( iB.z, iB.w, transformed.y, vegD ); transformed += iA.xyz;
`;
// Bent canopy normals may face away from the eye. There Fresnel saturates and the leaf turns into a mirror of the sun, so gloss fades out first.
export const FACING = 'float vegNv = smoothstep( 0.15, 0.65, dot( normal, normalize( vViewPosition ) ) );\n';
export const TRANS = /* glsl */`
#include <lights_physical_pars_fragment>
vec3 vegTrans = vec3( 0.0 );
void RE_Direct_Veg( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	float nl = dot( geometryNormal, directLight.direction ), fwd = saturate( dot( geometryViewDir, - directLight.direction ) );
	reflectedLight.directDiffuse += directLight.color * vegTrans * RECIPROCAL_PI * min( 1.15, saturate( 0.38 - nl * 0.62 ) + 0.8 * pow( fwd, 5.0 ) );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Veg
`;
const once = (s, a, b) => { if (!s.includes(a)) throw new Error('vegetation shader: missing ' + a); return s.replace(a, () => b); };
const LEAF_UV = /* glsl */`
	vec4 tx = texture2D( map, vMapUv, LEAF_BIAS );
	#if defined( VEG_COVER ) || defined( VEG_DITHER )
		vec2 tsz = vec2( textureSize( map, 0 ) ), tdx = dFdx( vMapUv * tsz ), tdy = dFdy( vMapUv * tsz ); float tl = 0.5 * log2( max( max( dot( tdx, tdx ), dot( tdy, tdy ) ), 1.0 ) );
	#endif
	#ifdef VEG_COVER
		tx.a *= 1.0 + tl * VEG_COVER;
	#endif
	#ifdef VEG_DITHER
		tx.a += ( vegIgn( gl_FragCoord.xy + 17.0 ) - 0.5 ) * 0.06 * smoothstep( 1.5, 4.0, tl );
	#endif
`;
// Every tree its own tone: most mid green, some deep and bluish, a few turning.
const TONE = 'vec3 vegTone( vec3 c, vec2 v, float k ) { c *= mix( vec3( 1.0 ), mix( vec3( 0.56, 0.76, 0.74 ), vec3( 1.0 ), smoothstep( 0.0, 0.6, v.x ) ), k ); c *= mix( vec3( 1.0 ), vec3( 1.08, 0.96, 0.70 ), k * smoothstep( 0.84, 1.0, v.x ) ); return c * mix( 0.72, 1.04, v.y ); }';
/* kind: 'leaf' (tree foliage), 'plant', 'wood', 'rock' */
export function vegMaterial(kind, { map, nrm, bark, barkN, amp = [0, 0, 0], fade, cover = .22, tint = [1, 1, 1], trans = [0, 0, 0], shadowOnly, moss, low, limb = 0, normalScale = 1, sat = 1, grain, shrink, autumn = .9 }) {
  const leaf = kind === 'leaf' || kind === 'plant', m = new THREE.MeshStandardMaterial({ map, normalMap: nrm, roughness: .82, side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaTest: leaf ? .42 : 0 });
  m.shadowSide = leaf ? THREE.DoubleSide : THREE.FrontSide; const own = { uFade: { value: fade ?? new THREE.Vector4(-2, -1, 1e6, 1e6) }, uAmp: { value: new THREE.Vector3(...amp) }, tBark: { value: bark ?? null }, tBarkN: { value: barkN ?? null }, ...(grain ? { tGrain: { value: grain } } : {}) }; m.userData.u = own; if (shrink) m.defines.VEG_SHRINK = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own); s.vertexShader = once(once(once(s.vertexShader, '#include <common>', '#include <common>\n' + VPARS(kind)), '#include <beginnormal_vertex>', `vec3 objectNormal = vegRot( normal );${kind === 'rock' ? ' objectNormal = vegTilt( objectNormal );' : ''}`), '#include <begin_vertex>', VMAIN(kind));
    let f = once(s.fragmentShader, '#include <common>', `#include <common>\n${cover ? `#define VEG_COVER ${cover.toFixed(3)}` : ''}\n${kind === 'leaf' ? (opts.taa ? '#define LEAF_BIAS -1.3\n#define VEG_DITHER' : '#define LEAF_BIAS -0.8') : '#define LEAF_BIAS -0.5'}\n${FADE_F} varying vec4 vC, vI; varying vec3 vObj; uniform sampler2D tBark, tBarkN;${grain ? ' uniform sampler2D tGrain;' : ''} vec3 vegAlb; vec4 vegN; ${TONE}`);
    f = once(f, '#include <map_fragment>', leaf ? `vegFade(); ${LEAF_UV} vegN = texture2D( normalMap, vMapUv ); vegAlb = tx.rgb * vec3( ${tint.map(x => x.toFixed(3)).join()} );
      ${kind === 'leaf' ? `${sat < 1 ? `vegAlb = mix( vec3( dot( vegAlb, vec3( 0.30, 0.60, 0.10 ) ) ), vegAlb, ${sat.toFixed(2)} ); ` : ''}vegAlb *= mix( 0.84, 1.14, vC.a ); vegAlb = vegTone( vegAlb, vI.xy, ${autumn.toFixed(2)} );` : 'vegAlb *= mix( vec3( 0.82, 0.9, 0.8 ), vec3( 1.16, 1.08, 0.9 ), vI.x );'}
      diffuseColor = vec4( vegAlb * mix( 0.74, 1.0, vC.r ), tx.a );` : kind === 'wood' ? `vegFade(); ${bark ? 'vec2 wu = vMapUv * vec2( 2.0, 1.7 );' : 'vec2 wu = vMapUv;'} vec4 tx = texture2D( map, wu ); vegN = texture2D( normalMap, wu );
      ${bark ? 'vec3 an = abs( normalize( cross( dFdx( vObj ), dFdy( vObj ) ) ) ); vec2 bu = an.x > an.z ? vec2( vObj.z * 0.9, vObj.y * 0.5 ) : vec2( vObj.x * 0.9, vObj.y * 0.5 ); float bk = smoothstep( 0.3, 0.7, vC.a ); vec2 bx = dFdx( vObj.xy + vObj.z ) * 0.7, by = dFdy( vObj.xy + vObj.z ) * 0.7; tx.rgb *= clamp( pow( dot( tx.rgb, vec3( 0.33 ) ) / 0.062, 0.45 ), 0.40, 1.7 ) * mix( 0.72, 1.25, texture2D( map, vMapUv * 0.37 ).g * 9.0 ); tx = mix( tx, textureGrad( tBark, bu, bx, by ) * 1.25, bk ); vegN = mix( vegN, textureGrad( tBarkN, bu, bx, by ), bk );' : ''}
      vegAlb = tx.rgb * vec3( ${tint.map(x => x.toFixed(3)).join()} ) * mix( 0.85, 1.12, vI.y )${limb ? ' * mix( vec3( 1.0 ), vec3( 0.32, 0.25, 0.20 ), smoothstep( 0.3, 0.7, vC.a ) )' : ''}; vegAlb = mix( vegAlb, vec3( 0.055, 0.075, 0.022 ) * ( 0.6 + 1.6 * tx.g ), smoothstep( 1.3, 0.0, vObj.y + tx.r * 1.2 - vI.x * 0.7 ) * 0.75 );
      diffuseColor = vec4( vegAlb * mix( 0.6, 1.0, vC.r ), 1.0 );` : /* rock */`vegFade(); vec4 tx = texture2D( map, vMapUv ); vegN = texture2D( normalMap, vMapUv ); float lu = dot( tx.rgb, vec3( 0.3, 0.6, 0.1 ) );
      vegAlb = mix( vec3( lu ), tx.rgb, ${sat.toFixed(2)} ) * vec3( ${tint.map(x => x.toFixed(3)).join()} ) * mix( 0.8, 1.15, vI.y );
      diffuseColor = vec4( vegAlb * mix( 0.45, 1.0, smoothstep( 0.35, 1.0, vC.r ) ), 1.0 );`);
    // Leaves are lit by the canopy normal from either side; only solid things flip.
    f = once(f, '#include <normal_fragment_begin>', leaf ? THREE.ShaderChunk.normal_fragment_begin.replaceAll('*= faceDirection', '*= 1.0') : '#include <normal_fragment_begin>');
    f = once(f, '#include <normal_fragment_maps>', `vec3 mapN = vec3( ( vegN.xy * 2.0 - 1.0 ) * ${normalScale.toFixed(2)}, 1.0 ); ${leaf ? 'mapN.xy *= faceDirection;' : ''} normal = normalize( tbn * mapN ); ${leaf ? '' : `roughnessFactor = clamp( vegN.b * 1.05, 0.35, 1.0 );`}
      ${kind === 'rock' && moss ? `{ vec3 wn = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz ); ${grain ? /* what the scan is too coarse for within arm's reach: pits, hairline cracks, crusts of lichen, and moss in cushions */`
        vec3 gp = cameraPosition + vTwRel, gw = pow( abs( wn ), vec3( 4.0 ) ); gw /= gw.x + gw.y + gw.z; float gn = smoothstep( 11.0, 4.0, vFogDepth );
        vec4 ga = texture2D( tGrain, gp.zy * 0.8 ) * gw.x + texture2D( tGrain, gp.xz * 0.8 ) * gw.y + texture2D( tGrain, gp.xy * 0.8 ) * gw.z, gb = texture2D( tGrain, gp.zy * 3.1 ) * gw.x + texture2D( tGrain, gp.xz * 3.1 ) * gw.y + texture2D( tGrain, gp.xy * 3.1 ) * gw.z;
        float crack = smoothstep( 0.0, 0.022, abs( ga.b - 0.5 ) ), crust = smoothstep( 0.60, 0.66, ga.a * 0.75 + gb.b * 0.25 );
        diffuseColor.rgb *= mix( 1.0, ( 0.62 + 0.76 * gb.r ) * mix( 0.45, 1.0, crack ), gn ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.25, 0.26, 0.20 ) * ( 0.6 + 0.8 * gb.g ), crust * 0.6 * gn );` : ''} float mo = smoothstep( 0.35, 0.9, wn.y + ( lu - 0.3 ) * -0.9 + ( vI.x - 0.5 ) * 0.5${grain ? ' + ( ga.g * 0.7 + gb.a * 0.3 - 0.5 ) * 1.3 * gn' : ''} ) * vC.a * ${moss.toFixed(2)}; vec3 mc = mix( vec3( 0.045, 0.062, 0.012 ), vec3( 0.13, 0.155, 0.035 ), saturate( lu * 1.6 ) );${grain ? ' mc *= mix( 1.0, 0.45 + 1.1 * gb.a, gn );' : ''} diffuseColor.rgb = mix( diffuseColor.rgb, mc, mo );${grain ? ` { float gh = ( gb.r * 0.010 + crack * 0.006 + mo * ( 0.007 + gb.a * 0.006 ) ) * gn; vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float gd = dot( sx, r1 ); normal = normalize( abs( gd ) * normal - sign( gd ) * ( dFdx( gh ) * r1 + dFdy( gh ) * r2 ) ); }` : ''} roughnessFactor = mix( roughnessFactor, 0.95, mo ); }` : ''}`);
    if (leaf) f = once(once(f, '#include <lights_physical_pars_fragment>', TRANS), '#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n vegTrans = vegAlb * vec3( ${trans.map(x => x.toFixed(3)).join()} ) * ${kind === 'leaf' ? 'vegN.b *' : ''} mix( 0.35, 1.0, vC.r );`);
    f = once(f, '#include <aomap_fragment>', `${leaf ? FACING : 'float vegNv = 1.0;'} reflectedLight.indirectDiffuse *= ${!leaf ? 'vC.r' : opts.taa ? 'mix( 0.50, 1.30, vC.r )' : 'mix( 0.24, 1.08, vC.r )'}; reflectedLight.indirectSpecular *= vC.r * vegNv * ${leaf ? '0.5' : '1.0'}; reflectedLight.directSpecular *= vegNv * ${leaf ? '0.5' : '1.0'};`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => ['veg', kind, !!bark, cover, tint, trans, moss, normalScale, sat, !!grain, autumn, limb].join('|');
  const d = m.userData.depth = new THREE.MeshDepthMaterial({ map: leaf ? map : null, alphaTest: leaf ? .42 : 0, side: m.shadowSide });
  d.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own); s.vertexShader = once(once(s.vertexShader, '#include <common>', '#include <common>\n' + VPARS(kind)), '#include <begin_vertex>', VMAIN(kind).replace('if ( uFade.w <= 0.0 )', ''));
    if (leaf) s.fragmentShader = once(once(s.fragmentShader, '#include <common>', `#include <common>\n#define LEAF_BIAS 0.0\n${cover ? `#define VEG_COVER ${cover.toFixed(3)}` : ''}`), '#include <map_fragment>', LEAF_UV + 'diffuseColor.a = tx.a;');
  };
  d.customProgramCacheKey = () => ['vegd', kind, cover].join('|');
  return m;
}
/* Impostors: one atlas for all species, 6 azimuths by 2 elevations in frames that fit each species, facing the eye (or the sun in the shadow pass). */
const IMPV = /* glsl */`
${WIND}
attribute vec4 iA, iB, iD; uniform vec4 uFade; uniform vec3 uSunDir; varying vec4 vUv2; varying vec4 vI; varying vec2 vFade; varying float vW; varying vec2 vLeaf; // iD: atlas block, half height, centre height, half width
#ifdef IMP_ONE
// Phones: 3 azimuths, one elevation, frames twice as wide and high.
vec2 impUv( float a, vec2 q ) { float k = iD.x, lo = step( 63.5, k ), H = 512.0 - 256.0 * lo; k -= 64.0 * lo; float by = floor( k * 0.25 + 0.01 ), bx = k - by * 4.0; vec2 f = clamp( vec2( q.x + 1.0, 1.0 - q.y ) * 0.5, vec2( 0.004, 0.002 ), vec2( 0.996, 0.998 ) ); return vec2( bx * 678.0 + ( a + f.x ) * 226.0, by * 128.0 + f.y * H ) / 2048.0; }
#else
vec2 impUv( float a, float e, vec2 q ) { float k = iD.x, lo = step( 63.5, k ), H = 256.0 - 128.0 * lo; k -= 64.0 * lo; float by = floor( k * 0.25 + 0.01 ), bx = k - by * 4.0; vec2 f = clamp( vec2( q.x + 1.0, 1.0 - q.y ) * 0.5, vec2( 0.008, 0.004 ), vec2( 0.992, 0.996 ) ); return vec2( bx * 678.0 + ( a + f.x ) * 113.0, by * 128.0 + ( e + f.y ) * H ) / 2048.0; }
#endif
vec3 impQuad( vec3 dir ) {
	float az = atan( dir.x * iB.x - dir.z * iB.y, dir.z * iB.x + dir.x * iB.y ) * 0.9549297; vec2 q = position.xy;
	#ifdef IMP_ONE
		float ea = 0.10472; vUv2 = impUv( mod( floor( az * 0.5 + 3.5 ), 3.0 ), q ).xyxy; vW = 0.0;
	#else
		az = mod( az + 6.0, 6.0 ); float e = step( 0.36, dir.y ), ea = mix( 0.10472, 0.66323, e );
		float a0 = floor( az ); vW = smoothstep( 0.35, 0.65, az - a0 ); vUv2 = vec4( impUv( a0, e, q ), impUv( mod( a0 + 1.0, 6.0 ), e, q ) );
	#endif
	vec2 h = normalize( dir.xz ); vec3 r = vec3( h.y, 0.0, - h.x ), u = vec3( - h.x * sin( ea ), cos( ea ), - h.y * sin( ea ) ); float s = iA.w;
	vec3 p = ( r * q.x * iD.w * mix( 0.74, 1.30, fract( iB.w * 7.31 ) ) + u * q.y * iD.y ) * s; float y = max( 0.0, p.y + iD.z * s ); vec2 g = vegGust( iA.xz ); p.xz += uWind.xy * ( 0.25 + g.x ) * uWind.z * 0.0011 * y * y + vegLean( iB.w ) * y;
	vLeaf = q * vec2( iD.w, iD.y ) * s + iB.zw * 13.0 + iA.xz * 0.37; if ( iD.x < 2.5 || abs( iD.x - 5.0 ) < 0.5 || abs( iD.x - 64.5 ) < 0.9 ) vLeaf *= vec2( 0.9, 2.3 ); /* needles lie in thin level sprays */ vI = vec4( iB.z, iB.w, y / ( iD.z * s * 2.0 ), 0.0 ); return p + vec3( iA.x, iA.y + iD.z * s, iA.z );
}
`;
export function impostorMaterial({ map, nrm, fade, low }) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .9, alphaTest: .4, side: THREE.DoubleSide }); if (low) m.defines.IMP_ONE = ''; const own = { uFade: { value: fade }, tN: { value: nrm }, tLeaf: { value: leafMask(low) } }; m.userData.u = own;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = once(once(once(s.vertexShader, '#include <common>', '#include <common>\nvarying vec2 vRotY;' + IMPV), '#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );'), '#include <begin_vertex>', `vec3 transformed; { vRotY = iB.xy; float d = distance( uEye.xz, iA.xz ); vFade = vec2( 1.0, smoothstep( uFade.x, uFade.y, d ) ); if ( d < uFade.x ) transformed = vec3( 0.0, -1e5, 0.0 ); else transformed = impQuad( normalize( uEye - iA.xyz - vec3( 0.0, iD.z * iA.w, 0.0 ) ) ); }`);
    let f = once(s.fragmentShader, '#include <common>', `#include <common>\n${FADE_F} varying vec4 vUv2, vI; varying float vW; varying vec2 vRotY; uniform sampler2D tN, tLeaf; varying vec2 vLeaf; vec3 vegAlb; vec4 vegN; ${TONE}`);
    f = once(f, '#include <map_fragment>', `vegFade(); vec4 tx = ${low ? 'texture2D( map, vUv2.xy )' : 'mix( texture2D( map, vUv2.xy ), texture2D( map, vUv2.zw ), vW )'}; 
      float lfN = smoothstep( 330.0, 110.0, length( vViewPosition ) ); vec4 lf = texture2D( tLeaf, vLeaf * ${low ? '0.85' : '0.55'}, -0.6 ), lf2 = texture2D( tLeaf, vLeaf.yx * ${low ? '1.31' : '0.93'} + 0.3, -0.6 ); float leafy = lf.r * 0.68 + lf2.r * 0.32;
      float solid = smoothstep( 0.004, -0.004, tx.g - tx.r ); tx.a = tx.a * ${low ? 'mix( 0.86, 1.0, solid )' : '1.0'} + smoothstep( 0.03, 0.30, tx.a ) * ( leafy - 0.5 ) * ${low ? '1.60' : '1.45'} * ( 1.0 - solid * 0.8 ) * mix( 0.45, 1.0, lfN ); tx.rgb *= mix( ( 0.36 + 1.75 * lf.g ) * smoothstep( -0.05, 0.42, leafy ), 1.0, solid );
      vegN = texture2D( tN, ${low ? 'vUv2.xy' : 'vW > 0.5 ? vUv2.zw : vUv2.xy'} ); vegN.a = saturate( ( vegN.a - 0.4 ) / 0.6 ); vegAlb = tx.rgb; float fol = 1.0 - solid; vegAlb = vegTone( vegAlb, vI.xy, fol * mix( 0.3, 0.9, smoothstep( 0.07, 0.12, tx.g ) ) ) * mix( vec3( 1.0 ), vec3( 0.77, 0.81, 0.81 ), fol * smoothstep( 0.06, 0.11, tx.g ) ); diffuseColor = vec4( vegAlb * mix( 0.62, 1.0, vegN.a ), tx.a );`);
    f = once(f, '#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 on = normalize( vegN.xyz * 2.0 - 1.0 ) + vec3( 0.0, 0.30, 0.0 ); on = vec3( on.x * vRotY.x + on.z * vRotY.y, on.y, on.z * vRotY.x - on.x * vRotY.y ); vec3 normal = normalize( ( viewMatrix * vec4( on, 0.0 ) ).xyz ), nonPerturbedNormal = normal;'); f = once(f, '#include <normal_fragment_maps>', '');
    f = once(once(f, '#include <lights_physical_pars_fragment>', TRANS), '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n vegTrans = vegAlb * vec3( 0.44, 0.50, 0.26 ) * fol * mix( 0.2, 1.0, vegN.a ) * 0.34;');
    // Beyond the shadow cascades the canopy still shades its own lower half.
    f = once(f, '#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n { float sh = mix( 0.45, 1.0, vegN.a ); reflectedLight.directDiffuse *= sh; }');
    s.fragmentShader = once(f, '#include <aomap_fragment>', FACING + 'reflectedLight.indirectDiffuse *= mix( 0.42, 1.25, vegN.a ); reflectedLight.indirectSpecular *= vegN.a * vegNv * 0.4; reflectedLight.directSpecular *= vegNv * 0.25;');
  }; m.customProgramCacheKey = () => 'vegimp' + !!low;
  const d = m.userData.depth = new THREE.MeshDepthMaterial({ map, alphaTest: .4, side: THREE.DoubleSide }); if (low) d.defines = { ...d.defines, IMP_ONE: '' };
  d.onBeforeCompile = s => { Object.assign(s.uniforms, U, own); s.vertexShader = once(once(s.vertexShader, '#include <common>', '#include <common>\n' + IMPV), '#include <begin_vertex>', 'vec3 transformed = impQuad( normalize( uSunDir ) );'); s.fragmentShader = once(once(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vUv2;'), '#include <map_fragment>', 'vec4 tx = texture2D( map, vUv2.xy ); diffuseColor.a = tx.a * 1.15;'); };
  d.customProgramCacheKey = () => 'vegimpd' + !!low; return m;
}
