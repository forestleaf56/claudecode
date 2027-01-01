// Shared shader code. Importing this module patches three's shader chunks, so every built-in material (and any ShaderMaterial that
// includes the fog chunks) gets cascaded sun shadows, terrain and cloud shadows, rain wetness and the atmosphere.
// All parameters live in one uniform buffer at binding 0: a change reaches every program without touching a material.
import * as THREE from 'three';
export const HORIZON = 8;
const FIELDS = [['sun', 1], ['sunCol', 1], ['amb', 1], ['beta', 1], ['height', 1], ['mist', 1], ['misc', 1], ['frame', 1], ['horiz', HORIZON]];
export const U = {}; const data = new Float32Array(FIELDS.reduce((n, f) => n + f[1] * 4, 0));
{ let p = 0; for (const [k, n] of FIELDS) { U[k] = data.subarray(p, p + n * 4); p += n * 4; } }
// sun: direction, shaft range | sunCol: irradiance rgb, mist phase gain | amb: fog ambient rgb, wetness | beta: aerial extinction rgb, scale height
// height: density, base y, 1/height, unused | mist: density, base y, 1/height, falling rain | misc: far shadow on, half world size, horizon table axis x, z
// frame: time, frame index, wind x, wind z | horiz: sky radiance just above the horizon, from towards the sun to away from it
export const UBO = /* glsl */`
#ifndef TW_UBO
#define TW_UBO
layout(std140) uniform TwAtmos { highp vec4 twSun; highp vec4 twSunCol; highp vec4 twAmb; highp vec4 twBeta; highp vec4 twHeight; highp vec4 twMist; highp vec4 twMisc; highp vec4 twFrame; highp vec4 twHoriz[ ${HORIZON} ]; };
float twHG( float c, float g ) { float g2 = g * g; return ( 1.0 - g2 ) * 0.0795775 / pow( max( 1e-4, 1.0 + g2 - 2.0 * g * c ), 1.5 ); }
// Forward scatter with a bounded peak, so haze glows towards the sun without erasing the horizon
float twPhase( float c ) { return twHG( c, 0.5 ) * 0.42 + 0.045; }
float twIgn( vec2 p ) { return fract( 52.9829189 * fract( dot( p + 5.588238 * mod( twFrame.y, 64.0 ), vec2( 0.06711056, 0.00583715 ) ) ) ); }
#endif
`;
export const FOG = /* glsl */`
#ifndef TW_FOG
#define TW_FOG
vec3 twHorizon( vec3 v ) { vec2 a = v.xz / max( 1e-4, length( v.xz ) ), b = twMisc.zw; float t = sqrt( clamp( 0.5 - 0.5 * dot( a, b ), 0.0, 1.0 ) ) * ${HORIZON - 1}.0; int i = int( min( t, ${HORIZON - 2}.0 ) ); return mix( twHoriz[ i ].rgb, twHoriz[ i + 1 ].rgb, t - float( i ) ); }
float twLayer( vec4 l, float y, float dy ) { float a = max( 0.0, y - l.y ) * l.z, b = max( 0.0, y + dy - l.y ) * l.z, d = b - a; return l.x * ( abs( d ) < 1e-3 ? exp( -a ) : ( exp( -a ) - exp( -b ) ) / d ); }
float twN2( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); vec4 h = fract( sin( vec4( 0.0, 1.0, 57.0, 58.0 ) + i.x + i.y * 57.0 ) * 43758.5453 ); return mix( mix( h.x, h.y, f.x ), mix( h.z, h.w, f.x ), f.y ); }
// Fog of a segment: rgb is the light it adds, the return value of twFogT the transmittance. rel is the world offset from the camera.
void twFogSegment( vec3 cam, vec3 rel, float aerial, out vec3 add, out vec3 trans ) {
	float d = max( length( rel ), 1e-3 ); vec3 v = rel / d;
	vec3 od1 = twBeta.rgb * ( d * aerial * exp( - max( 0.0, cam.y + rel.y * 0.5 ) / twBeta.w ) );
	vec3 T1 = exp( - od1 );
	float lo = twLayer( twHeight, cam.y, rel.y ), mi = twMist.x > 0.0 ? twLayer( twMist, cam.y, rel.y ) : 0.0;
	if ( mi > 1e-6 ) { vec3 p = cam + rel; vec2 w = twFrame.zw * twFrame.x * 0.35; float n = twN2( ( p.xz - w ) * 0.021 ) * 0.65 + twN2( ( p.xz - w * 1.6 ) * 0.061 ) * 0.35; mi *= mix( smoothstep( 0.18, 0.85, n ) * 1.7, 0.8, smoothstep( 250.0, 1200.0, d ) ); }
	float od2 = ( lo + mi ) * d, T2 = exp( - od2 );
	// The sun part of the first metres is marched with shadows in post; here only what lies beyond it
	float Ts = exp( - ( lo + mi ) * min( d, twSun.w ) );
	float c = dot( v, twSun.xyz ), ph = twPhase( c );
	vec3 L = twHorizon( v );
	add = L * ( 1.0 - T1 ) * T2 + twAmb.rgb * ( 1.0 - T2 ) + twSunCol.rgb * ph * max( 0.0, Ts - T2 );
	trans = T1 * T2;
}
#endif
`;
const C = THREE.ShaderChunk;
const swap = (k, a, b) => { if (!C[k].includes(a)) throw new Error(`chunk ${k} changed: ${a.slice(0, 40)}`); C[k] = C[k].replace(a, () => b); };
// Lamps and fires. The eye adapts to warm light, a camera left on daylight balance does not: without this, brown soil under a lamp is one
// flat orange. Hue moves part of the way to white at equal luminance, and the pool's bright centre rolls off so ground texture survives.
swap('lights_pars_begin', 'void getPointLightInfo(', `vec3 twLamp( vec3 c ) { float l = dot( c, vec3( 0.3, 0.55, 0.15 ) ); c = mix( c, l * vec3( 1.22, 0.96, 0.70 ), 0.36 ); return c / ( 1.0 + 0.10 * l ); }
	void getPointLightInfo(`);
swap('lights_pars_begin', 'light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );', 'light.color = twLamp( light.color * getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay ) );');
// Lamps that are off or out of reach have no colour left here: skip their full material evaluation. Worth most on phones, by day.
{
  const s = C.lights_fragment_begin, i = s.indexOf('getPointLightInfo( pointLight'), j = s.indexOf('RE_Direct(', i), k = s.indexOf(';', j);
  if (i < 0 || j < 0 || k < 0) throw new Error('chunk lights_fragment_begin changed'); C.lights_fragment_begin = s.slice(0, j) + `
#ifdef TW_ACTOR // Lamps hang at people's hips and beside their heads: soften them there. The light leans towards the eye, rolls off close by, and leaves edge-on cloth alone.
	directLight.color *= smoothstep( 0.0, 0.5, dot( nonPerturbedNormal, geometryViewDir ) ) / ( 1.0 + 0.45 * dot( directLight.color, vec3( 0.3, 0.55, 0.15 ) ) ); directLight.direction = normalize( directLight.direction + 0.85 * geometryViewDir );
#endif
` + 'if ( directLight.color.r + directLight.color.g > 1e-4 ) ' + s.slice(j, k) + s.slice(k);
}
C.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vTwRel;\n#endif\n';
C.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvTwRel = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n#endif\n';
// Half precision for the varying would band the haze on phones, hence highp.
C.fog_pars_vertex = C.fog_pars_vertex.replace('varying vec3', 'varying highp vec3');
C.fog_pars_fragment = UBO + FOG + '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying highp vec3 vTwRel;\n\t#ifdef FOG_EXP2\n\t\tuniform float fogDensity;\n\t#else\n\t\tuniform float fogNear;\n\t\tuniform float fogFar;\n\t#endif\n#endif\n';
C.fog_fragment = /* glsl */`
#ifdef USE_FOG
	{ vec3 twAdd, twT; twFogSegment( cameraPosition, vTwRel, 1.0, twAdd, twT );
	gl_FragColor.rgb = gl_FragColor.rgb * twT + twAdd;
	#ifdef OPAQUE
		gl_FragColor.a *= twT.g;
	#endif
	}
#endif
#ifdef TW_ENCODE
	gl_FragColor.rgb = sqrt( gl_FragColor.rgb * 0.1 );
#endif
`;
C.lights_pars_begin = UBO + /* glsl */`
#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) || defined( TOON )
	uniform sampler2D twFarShadow;
	// r: height below which the ground lies in the shadow of distant terrain, g: sunlight passing the clouds
	float twFarVis( vec3 p ) { if ( twMisc.x < 0.5 ) return 1.0; vec4 s = texture2D( twFarShadow, p.xz / ( 2.0 * twMisc.y ) + 0.5 ); vec2 e = smoothstep( twMisc.y, twMisc.y * 0.94, abs( p.xz ) ); return mix( 1.0, smoothstep( 0.0, 1.0, ( p.y - s.r ) / s.b + 0.75 ) * s.g, e.x * e.y ); }
#endif
` + C.lights_pars_begin;
swap('lights_fragment_begin', 'getSunLightInfo( sunLight, directLight );', `getSunLightInfo( sunLight, directLight );
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) || defined( TOON )
		directLight.color *= twFarVis( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz );
		#endif`);
// Rain: open upward surfaces darken and turn glossy
C.lights_physical_fragment += /* glsl */`
#ifdef STANDARD
if ( twAmb.w > 0.001 ) { float twUp = ( vec4( normal, 0.0 ) * viewMatrix ).y; float twW = twAmb.w * smoothstep( -0.1, 0.7, twUp ) * ( 1.0 - metalnessFactor );
	material.diffuseColor *= 1.0 - 0.38 * twW; material.diffuseContribution *= 1.0 - 0.38 * twW; material.roughness = mix( material.roughness, material.roughness * 0.45 + 0.05, twW ); }
#endif
`;
// Opaque pixels carry the share of ambient light in alpha, so screen-space AO never darkens direct sun
C.opaque_fragment += /* glsl */`
#if defined( OPAQUE ) && ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) )
	{ const vec3 W = vec3( 0.2126, 0.7152, 0.0722 ); gl_FragColor.a = clamp( dot( reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, W ) / ( dot( outgoingLight, W ) + 1e-5 ), 0.0, 1.0 ); }
#endif
`;
// Extras the entry phones go without: rain rings, darker wet soil, and fill light on people. Call before any material compiles.
export function installRich(rings) {
C.lights_pars_begin = C.lights_pars_begin.replace('uniform sampler2D twFarShadow;', () => `uniform sampler2D twFarShadow;
	vec2 twRing( vec2 p, float t ) { vec2 c = floor( p ), h = fract( sin( vec2( dot( c, vec2( 127.1, 311.7 ) ), dot( c, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); float a = fract( t + h.x + h.y * 3.7 ); vec2 q = p - c - 0.3 - 0.4 * h; float d = length( q ), w = d - a * 0.42; return q / max( d, 1e-3 ) * sin( w * 46.0 ) * exp( - w * w * 420.0 ) * ( 1.0 - a ); }
`);
// Rain rings on standing water: anything flat and mirror-smooth near the camera, while it is falling
swap('lights_fragment_begin', 'vec3 geometryNormal = normal;', `vec3 geometryNormal = normal;
#if defined( STANDARD ) && defined( TW_UBO )
	if ( twMist.w > 0.05 && material.roughness < 0.24 && vViewPosition.z < 28.0 ) { vec3 up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; if ( dot( normal, up ) > 0.9 ) {
		vec2 rp = ( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ).xz; vec2 rr = twRing( rp * 3.1, twFrame.x * 1.5 ) + twRing( rp * 4.7 + 9.3, twFrame.x * 1.9 );
		geometryNormal = normalize( normal + ( viewMatrix * vec4( rr.x, 0.0, rr.y, 0.0 ) ).xyz * ${rings} * twMist.w * smoothstep( 28.0, 12.0, vViewPosition.z ) ); } }
#endif`);
// Rain-soaked soil, thatch and wood are dark, not mirrors: only what is truly smooth keeps the full reflection of a bright grey sky
C.lights_fragment_maps += `
#if defined( RE_IndirectSpecular ) && defined( STANDARD ) && defined( TW_UBO )
	radiance *= 1.0 - 0.75 * twAmb.a * smoothstep( 0.14, 0.34, material.roughness );
#endif
`;
// People and beasts turned away from the sun: the light a bright meadow throws back at them, strongest where they face the viewer
C.lights_fragment_end += `
#if defined( TW_FILL ) && defined( RE_IndirectDiffuse ) && defined( TW_UBO )
	{ float away = 1.0 - smoothstep( -0.15, 0.55, dot( geometryNormal, ( viewMatrix * vec4( twSun.xyz, 0.0 ) ).xyz ) ); vec3 fill = ( twAmb.rgb * 2.1 + twSunCol.rgb * vec3( 1.0, 0.94, 0.82 ) * 0.110 * smoothstep( 0.0, 0.35, twSun.y ) ) * ( 0.35 + 0.65 * saturate( dot( geometryNormal, geometryViewDir ) ) ) * away;
	RE_IndirectDiffuse( fill, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#endif
`;
}
export function installShadows({ cascades, taps, wide, steady }) {
  swap('shadowmap_pars_fragment', '#define SUN_LIGHT_CASCADES 2', `#define SUN_LIGHT_CASCADES ${cascades}`);
  const s = C.shadowmap_pars_fragment, a = s.indexOf('float getSunShadow('), b = s.indexOf('#if NUM_POINT_LIGHT_SHADOWS > 0', a);
  if (a < 0 || b < 0) throw new Error('getSunShadow chunk changed');
  C.shadowmap_pars_fragment = s.slice(0, a) + /* glsl */`
		#if defined( SHADOWMAP_TYPE_PCF )
			#define TW_SHADOW_MAP sampler2DShadow
			#define TW_CMP( m, p ) texture( m, p )
		#else
			#define TW_SHADOW_MAP sampler2D
			#define TW_CMP( m, p ) step( ( p ).z, texture2D( m, ( p ).xy ).r )
		#endif
		float twCascade( TW_SHADOW_MAP map, vec2 size, vec3 wp, vec3 n, int i, float phi ) {
			float texel = sunShadowCascade[ i ].w;
			vec4 c = sunShadowMatrix[ i ] * vec4( wp + n * ( texel * ${steady ? '1.7 + 0.008' : '1.6 + 0.004'} ), 1.0 );
			if ( c.z >= 1.0 || c.z <= 0.0 ) return 1.0;
			vec2 px = 1.0 / size; float r = max( 1.3, 0.018 / texel );
			${wide ? `// Contact hardening from a compare sampler: test for occluders well above the receiver and widen the kernel if there are any
			float zPer = length( vec3( sunShadowMatrix[ i ][ 0 ].z, sunShadowMatrix[ i ][ 1 ].z, sunShadowMatrix[ i ][ 2 ].z ) );
			float rw = min( 0.11 / texel, 7.0 ), hi = 0.0;
			for ( int k = 0; k < 4; k ++ ) hi += 1.0 - TW_CMP( map, vec3( c.xy + vogelDiskSample( k, 4, phi ) * rw * px, c.z - 3.5 * zPer ) );
			r = mix( r, max( r, rw ), hi * 0.25 );` : ''}
			${steady ? `// No temporal filter on this tier: a fixed tent instead of a rotated disk, so nothing is left as grain
			vec2 e = px * 0.75; return ( TW_CMP( map, vec3( c.xy + vec2( -e.x, -e.y ), c.z ) ) + TW_CMP( map, vec3( c.xy + vec2( e.x, -e.y ), c.z ) ) + TW_CMP( map, vec3( c.xy + vec2( -e.x, e.y ), c.z ) ) + TW_CMP( map, vec3( c.xy + e, c.z ) ) ) * 0.25;` : ''}
			float s = 0.0;
			for ( int k = 0; k < ${taps}; k ++ ) s += TW_CMP( map, vec3( c.xy + vogelDiskSample( k, ${taps}, phi ) * r * px, c.z ) );
			return s / ${taps}.0;
		}
		float getSunShadow( TW_SHADOW_MAP shadowMap, SunLightShadow l, int shadowIndex ) {
			float vd = vSunShadowWorldPosition.w; vec3 wp = vSunShadowWorldPosition.xyz, n = normalize( vSunShadowWorldNormal );
			float phi = twIgn( gl_FragCoord.xy ) * PI2; int last = SUN_LIGHT_CASCADES - 1;
			if ( vd >= sunShadowCascade[ last ].y ) return 1.0;
			int i = 0; for ( int k = 0; k < last; k ++ ) if ( vd >= sunShadowCascade[ k ].y ) i = k + 1;
			float s = twCascade( shadowMap, l.shadowMapSize, wp, n, i, phi ), f = smoothstep( sunShadowCascade[ i ].z, sunShadowCascade[ i ].y, vd );
			if ( f > 0.0 ) s = mix( s, i == last ? 1.0 : twCascade( shadowMap, l.shadowMapSize, wp, n, i + 1, phi ), f );
			return mix( 1.0, s, l.shadowIntensity );
		}

	#endif

	` + s.slice(b);
}
export function installFarShadow(texture) {
  // Materials clone their uniforms; returning the same object keeps one shared texture and avoids a copy.
  texture.isRenderTargetTexture = false; texture.clone = () => texture;
  for (const k of ['lambert', 'phong', 'standard', 'toon', 'physical']) THREE.ShaderLib[k].uniforms.twFarShadow = { value: texture };
}
export const installEncode = () => { C.fog_pars_fragment = '#define TW_ENCODE\n' + C.fog_pars_fragment; };
export function createUniformBuffer(renderer) {
  const gl = renderer.getContext(); let buf = null;
  const make = () => { buf = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferData(gl.UNIFORM_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); };
  make();
  return { rebuild: make, upload() { gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buf); } };
}
// Fullscreen pass helper shared by clouds and post
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mesh = new THREE.Mesh(tri); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; const quadScene = new THREE.Scene(); quadScene.add(mesh); quadScene.matrixWorldAutoUpdate = false;
export const pass = (fragmentShader, uniforms, extra = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms, ...extra,
  vertexShader: 'precision highp float; in vec3 position; out vec2 uv; void main() { uv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow;\n#define saturate( a ) clamp( a, 0.0, 1.0 )\nin vec2 uv; layout(location = 0) out vec4 o;\n${fragmentShader}` });
export function drawPass(renderer, material, target) {
  const ac = renderer.autoClear, au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
  mesh.material = material; renderer.setRenderTarget(target); renderer.render(quadScene, cam);
  renderer.autoClear = ac; renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu;
}
export { quadScene, cam as quadCam, mesh as quadMesh };
