// THORNWAKE water: the river follows its baked course downhill and meets the fen, one level sheet at WATER_LEVEL.
// ctx.waterHeightAt(x, z) gives the surface height, or null where the ground is dry. Exposes ctx.water = { group, material, flowAt }.
// Peat-stained absorption by true path length, flow-mapped ripples, foam, sky reflection with screen-space and height-field hits.
// High tiers copy the scene (colour and depth) once before the water draws and refract it; 'low' blends instead and skips the copy.
import { HALF, WATER_LEVEL } from './heightfield.js';
const VERT_HEAD = /* glsl */`
attribute vec2 aFall; varying highp vec3 vWP; varying vec2 vFall;`;
const FRAG = /* glsl */`
varying highp vec3 vWP; varying vec2 vFall; // steepness of the reach, distance across it
uniform highp sampler2D tH; uniform highp sampler2D tHF; uniform sampler2D tFlow; uniform sampler2D tWave; uniform sampler2D tNoise; uniform float uTime; uniform vec2 uWind; uniform vec3 uSkyC; uniform vec3 uSunC; uniform float uRain; uniform vec3 uPeat;
#ifdef WATER_GRAB
	uniform highp sampler2D tScene; uniform highp sampler2D tSceneZ; uniform vec4 uGrab; uniform vec2 uNearFar; uniform mat4 uProj;
	float zlin( float d ) { return uNearFar.x * uNearFar.y / ( uNearFar.y - d * ( uNearFar.y - uNearFar.x ) ); }
#endif
float ground( vec2 p ) {
	vec2 q; ivec2 i; if ( max( abs( p.x ), abs( p.y ) ) < ${HALF - 2}.0 ) { q = ( p + ${HALF}.0 ) * 0.5; i = ivec2( floor( q ) ); q -= vec2( i ); return mix( mix( texelFetch( tH, i, 0 ).r, texelFetch( tH, i + ivec2( 1, 0 ), 0 ).r, q.x ), mix( texelFetch( tH, i + ivec2( 0, 1 ), 0 ).r, texelFetch( tH, i + 1, 0 ).r, q.x ), q.y ); }
	q = clamp( ( p + 5120.0 ) * 0.125, 0.0, 1279.0 ); i = ivec2( floor( q ) ); q -= vec2( i ); return mix( mix( texelFetch( tHF, i, 0 ).r, texelFetch( tHF, i + ivec2( 1, 0 ), 0 ).r, q.x ), mix( texelFetch( tHF, i + ivec2( 0, 1 ), 0 ).r, texelFetch( tHF, i + 1, 0 ).r, q.x ), q.y );
}
vec3 wave( vec2 p ) { return texture2D( tWave, p ).xyz * 2.0 - 1.0; }
float wDepth, wFoam, wF, wEdge; vec3 wN, wR, wHit; float wHitA;
// Flow map: two phases of the same pattern carried downstream, cross-faded before either stretches.
vec3 carried( vec2 p, vec2 flow, float scale, float rate, float t0 ) { float t = uTime * rate + t0, a = fract( t ), b = fract( t + 0.5 ); return mix( wave( ( p - flow * a / rate ) * scale ), wave( ( p - flow * b / rate ) * scale + 0.37 ), abs( 2.0 * a - 1.0 ) ); }
float froth( vec2 q ) { q += ( texture2D( tNoise, q / 13.0 ).rg - 0.5 ) * 2.4; return texture2D( tNoise, q / 11.0 ).g * 0.46 + texture2D( tNoise, q.yx / 3.7 ).b * 0.30 + texture2D( tNoise, q / 0.83 ).a * 0.24; }
void waterSurface() {
	vec3 V = normalize( cameraPosition - vWP ); float dist = distance( cameraPosition, vWP ); vec2 p = vWP.xz; vec4 f = texture2D( tFlow, ( p + ${HALF}.0 ) / ${HALF * 2}.0 ); vec2 flow = ( f.xy * 2.0 - 1.0 ) * 3.2 * step( max( abs( p.x ), abs( p.y ) ), ${HALF - 8}.0 ); float speed = length( flow );
	wDepth = vWP.y - ground( p ); if ( wDepth < 0.0 && dist < 400.0 ) discard; wDepth = max( wDepth, 0.0 );
	float still = smoothstep( 0.5, 0.05, speed ), rapid = smoothstep( 0.035, 0.12, vFall.x ), gust = texture2D( tNoise, p / 170.0 - uWind * uTime * 0.012 ).r, t0 = texture2D( tNoise, p / 60.0 ).g;
	vec2 g = vec2( 0.0 ); if ( speed > 0.03 ) { g += carried( p, flow, 0.31, 0.45, t0 ).xy * ( 0.16 + rapid * 0.55 ) + carried( p, flow * 1.25, 0.087, 0.22, t0 ).xy * ( 0.16 + rapid * 0.5 ); g *= 1.0 - still; }
	// Fen: wind shivers the open water in patches and leaves the sheltered pools like glass.
	vec2 w = uWind * uTime; float air = smoothstep( 0.35, 0.75, gust ) * smoothstep( 0.05, 0.6, wDepth ); g += ( wave( p * 0.23 - w * 0.16 ).xy + wave( vec2( -p.y, p.x ) * 0.41 - vec2( -w.y, w.x ) * 0.21 ).xy * 0.7 + wave( p * 0.049 - w * 0.022 ).xy * 0.8 ) * ( 0.022 + 0.085 * air ) * ( 0.35 + 0.65 * still );
	g += ( wave( p * 1.9 + uTime * 0.31 ).xy + wave( p * 2.3 - uTime * 0.37 ).xy ) * 0.10 * uRain;
	float nv0 = max( V.y, 0.02 ), calm = 1.0 / ( 1.0 + dist * 0.012 ); g *= mix( 0.45, 1.0, smoothstep( 0.03, 0.35, nv0 ) ) * calm;
	wN = normalize( vec3( -g.x, 1.0, -g.y ) ); wR = reflect( -V, wN ); wR.y = abs( wR.y ) + 0.004; wR = normalize( wR );
	wF = 0.02 + 0.98 * pow( 1.0 - clamp( dot( V, wN ), 0.0, 1.0 ), 5.0 ) * mix( 0.82, 1.0, calm ); wEdge = smoothstep( 0.0, 0.05, wDepth );
	// Foam gathers on shoals, against banks and down the steep reaches, and is dragged out along the current.
	float fa = 0.0; if ( speed > 0.03 ) { float t = uTime * 0.3 + t0, a = fract( t ), b = fract( t + 0.5 ); vec2 q = p - flow * a / 0.3, r = p - flow * b / 0.3; fa = mix( froth( q ), froth( r + 7.3 ), abs( 2.0 * a - 1.0 ) ); }
	float lap = texture2D( tNoise, p / 1.7 + w * 0.02 ).r, shore = smoothstep( 0.10 + 0.05 * sin( uTime * 0.9 + t0 * 20.0 ), 0.015, wDepth ) * smoothstep( 0.45, 0.75, lap );
	#ifdef WATER_GRAB
		if ( shore > 0.0 && dist < 60.0 ) { float lace = texture2D( tNoise, p / 0.47 - flow * uTime * 0.02 ).g * 0.6 + texture2D( tNoise, p.yx / 0.21 + w * 0.03 ).b * 0.4; shore *= mix( 0.85, 0.62 * smoothstep( 0.42, 0.66, lace ), smoothstep( 60.0, 25.0, dist ) ); } // a film of bubbles, not a white rim
	#endif
	wFoam = clamp( shore * ( 0.20 + 0.5 * ( 1.0 - still ) ) + ( 1.0 - still ) * smoothstep( 0.68 - 0.13 * rapid - 0.10 * smoothstep( 0.5, 0.1, wDepth ), 0.96 - 0.10 * rapid, fa ) * ( 0.40 + 0.55 * rapid ) * ( 0.55 + 0.75 * lap ), 0.0, 1.0 ) * smoothstep( 0.0, 0.03, wDepth );
	// What the mirror ray meets: first the scene on screen, then the land itself.
	wHitA = 0.0; wHit = vec3( 0.0 );
	#ifdef WATER_GRAB
		if ( dist < 900.0 ) {
			vec4 c0 = viewMatrix * vec4( vWP, 1.0 ); vec3 rd = ( viewMatrix * vec4( wR, 0.0 ) ).xyz; float t = 0.25 + dist * 0.012, dt = t, prev = 0.0, jit = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); t *= 0.6 + 0.8 * jit;
			for ( int i = 0; i < WATER_SSR; i ++ ) {
				vec3 q = c0.xyz + rd * t; if ( q.z > -0.05 ) break; vec4 c = uProj * vec4( q, 1.0 ); vec2 u = c.xy / c.w * 0.5 + 0.5; if ( u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0 ) break;
				float z = zlin( textureLod( tSceneZ, u, 0.0 ).r ), d = - q.z - z;
				if ( d > 0.0 && d < dt * 1.6 + 0.3 ) { float lo = prev, hi = t; for ( int k = 0; k < 5; k ++ ) { float m = 0.5 * ( lo + hi ); vec3 s = c0.xyz + rd * m; vec4 e = uProj * vec4( s, 1.0 ); vec2 v = e.xy / e.w * 0.5 + 0.5; if ( - s.z > zlin( textureLod( tSceneZ, v, 0.0 ).r ) ) { hi = m; u = v; } else lo = m; }
					if ( zlin( textureLod( tSceneZ, u, 0.0 ).r ) < uNearFar.y * 0.9 ) { vec2 e = smoothstep( 0.0, 0.08, u ) * smoothstep( 1.0, 0.92, u ); wHitA = e.x * e.y; wHit = min( textureLod( tScene, u, 0.0 ).rgb, vec3( 30.0 ) ); } break; }
				prev = t; dt = dt * 1.22; t += dt;
			}
		}
	#endif
	if ( wHitA < 0.99 ) { float t = 6.0 + dist * 0.03, h = 0.0, th = 0.0; for ( int i = 0; i < WATER_MARCH; i ++ ) { vec3 q = vWP + wR * t; float d = ground( q.xz ) - q.y; if ( d > 0.0 ) { h = smoothstep( 0.0, 0.06 * t, d ); th = t; break; } t *= WATER_STEP; }
		if ( h > 0.0 ) { vec3 q = vWP + wR * th, c = mix( vec3( 0.040, 0.046, 0.020 ), vec3( 0.10, 0.10, 0.095 ), smoothstep( 120.0, 330.0, q.y ) ) * ( uSkyC * 0.8 + uSunC * 0.13 ); vec3 ad = vec3( 0.0 ), tr = vec3( 1.0 );
			#if defined( USE_FOG ) && defined( TW_FOG )
				twFogSegment( vWP, wR * th, 1.0, ad, tr );
			#endif
			c = c * tr + ad; wHit = wHitA > 0.0 ? mix( c, wHit, wHitA ) : c; wHitA = max( wHitA, h ); } }
}`;
const LIGHT = /* glsl */`
#include <lights_fragment_maps>
{
	vec3 sky;
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		sky = textureLod( envMap, envMapRotation * wR, roughnessToMip( 0.03 + 0.10 * smoothstep( 20.0, 600.0, vViewPosition.z ) ) ).rgb * envMapIntensity;
	#else
		sky = mix( uSkyC * 1.25, uSkyC * vec3( 0.55, 0.75, 1.1 ), sqrt( wR.y ) );
	#endif
	radiance = vec3( 0.0 ); wSpec = mix( sky, wHit, wHitA ) * wF * wEdge * ( 1.0 - wFoam * 0.85 );
}`;
const FINISH = /* glsl */`
	// Light through the water column. Peat eats blue first; the mountain reach is far clearer than the fen.
	float clear = smoothstep( 2.0, 14.0, vWP.y ) * step( -0.5, vFall.x ), sinV = max( 0.30, sqrt( 1.0 - ( 1.0 - pow( normalize( cameraPosition - vWP ).y, 2.0 ) ) * 0.565 ) );
	vec3 sigma = mix( vec3( 1.25, 1.65, 3.0 ), vec3( 0.55, 0.36, 0.42 ), clear ); float path = wDepth / sinV; vec3 spec = reflectedLight.directSpecular * wEdge * ( 1.0 - wFoam ) + wSpec, outgoingLight;
	vec3 body = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	#ifdef WATER_GRAB
		float dist = length( vViewPosition ); vec2 uv0 = gl_FragCoord.xy * uGrab.xy, off = ( viewMatrix * vec4( wN.x, 0.0, wN.z, 0.0 ) ).xy * min( wDepth, 1.2 ) * 0.55 / max( 1.0, dist * 0.35 ), uv1 = clamp( uv0 + off, uGrab.xy, 1.0 - uGrab.xy );
		float zw = vViewPosition.z, z1 = zlin( textureLod( tSceneZ, uv1, 0.0 ).r ); if ( z1 < zw + 0.01 ) { uv1 = uv0; z1 = zlin( textureLod( tSceneZ, uv0, 0.0 ).r ); }
		path = mix( clamp( ( z1 - zw ) * dist / zw, 0.0, 40.0 ), path, smoothstep( 60.0, 160.0, dist ) ); vec3 T = exp( - sigma * path ), bed = min( textureLod( tScene, uv1, 0.0 ).rgb, vec3( 30.0 ) );
		#if defined( USE_FOG ) && defined( TW_FOG )
			vec3 fa, ft; twFogSegment( cameraPosition, vWP - cameraPosition, 1.0, fa, ft ); bed = max( bed - fa, 0.0 ) / max( ft, vec3( 0.12 ) );
		#endif
		T *= 1.0 - wFoam; outgoingLight = bed * T * ( 1.0 - wF * wEdge ) + body * ( 1.0 - T ) + spec; diffuseColor.a = 1.0;
	#else
		vec3 T = exp( - sigma * path ); float al = 1.0 - dot( T, vec3( 0.4, 0.45, 0.15 ) ); al = max( al, wFoam ); al = al + ( 1.0 - al ) * wF * wEdge; outgoingLight = ( body * ( 1.0 - T * ( 1.0 - wFoam ) ) + spec ) / max( al, 0.02 ); diffuseColor.a = al;
	#endif
`;
function waveTexture(THREE, S) { // Tileable ripples from many small wave trains with random headings
  const hgt = new Float32Array(S * S); let seed = 5; const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
  const cs = Float32Array.from({ length: S }, (_, i) => Math.cos(i / S * 6.2831853));
  for (let w = 0; w < 90; w++) { const k = 2 + 24 * rnd() ** 1.7, a = rnd() * 6.2831853, kx = Math.round(k * Math.cos(a)), ky = Math.round(k * Math.sin(a)), ph = rnd() * S | 0, m = Math.hypot(kx, ky); if (!m) continue; const amp = 1 / m ** 1.35; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) hgt[y * S + x] += amp * cs[((kx * x + ky * y + ph) % S + S) % S]; }
  const gx = new Float32Array(S * S), gy = new Float32Array(S * S); let rms = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; gx[i] = hgt[y * S + (x + 1) % S] - hgt[y * S + (x + S - 1) % S]; gy[i] = hgt[((y + 1) % S) * S + x] - hgt[((y + S - 1) % S) * S + x]; rms += gx[i] ** 2 + gy[i] ** 2; }
  rms = Math.sqrt(rms / S / S / 2) * 3; const out = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { out[i * 4] = Math.max(0, Math.min(255, 127.5 + 127.5 * gx[i] / rms)); out[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + 127.5 * gy[i] / rms)); out[i * 4 + 2] = 128; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export async function createWater(ctx) {
  const { THREE, ground, renderer, scene } = ctx, low = ctx.quality === 'low', grabbing = !low, r = await fetch('./assets/terrain/water.json'); if (!r.ok) throw new Error(`water.json: ${r.status}`);
  const { course } = await r.json(), CUT = 150;
  // Level field near the course, for gameplay queries, and the current, for the ripples.
  const FS = 512, fc = 2 * HALF / FS, best = new Float32Array(FS * FS).fill(1e9), flow = new Uint8Array(FS * FS * 4).fill(128), level = new Float32Array(FS * FS).fill(WATER_LEVEL);
  for (let k = 0; k < course.length - 1; k++) {
    const [x, z, y] = course[k], [x2, z2, y2] = course[k + 1], L = Math.hypot(x2 - x, z2 - z) || 1, tx = (x2 - x) / L, tz = (z2 - z) / L, fall = (y - y2) / L, sp = Math.min(3, 0.75 + fall * 26);
    for (let j = Math.max(0, (z + HALF - 44) / fc | 0); j < Math.min(FS, (z + HALF + 44) / fc); j++) for (let i = Math.max(0, (x + HALF - 44) / fc | 0); i < Math.min(FS, (x + HALF + 44) / fc); i++) {
      const px = (i + 0.5) * fc - HALF - x, pz = (j + 0.5) * fc - HALF - z, d = Math.hypot(px, pz), q = j * FS + i; if (d >= best[q]) continue; best[q] = d;
      const v = sp * Math.min(1, Math.max(0, (24 - d) / 14)) / 3.2; flow[q * 4] = 127.5 + 127.5 * tx * v; flow[q * 4 + 1] = 127.5 + 127.5 * tz * v; level[q] = y - fall * (px * tx + pz * tz);
    }
  }
  const tFlow = new THREE.DataTexture(flow, FS, FS, THREE.RGBAFormat); tFlow.magFilter = tFlow.minFilter = THREE.LinearFilter; tFlow.needsUpdate = true;
  const tarns = (ground.layout.lakes ?? []).filter(l => l.level > WATER_LEVEL + 0.01).map(l => ({ ...l, r2: (l.radius * 1.65) ** 2 }));
  // The fen breathes over the weeks (game/tinctures.js says how far). The river takes it up over its last forty metres; the tarns never move.
  let tide = 0; const tidal = z => tide * Math.min(1, Math.max(0, (z - 110) / 40));
  const levelAt = (x, z) => { for (const l of tarns) if ((x - l.x) ** 2 + (z - l.z) ** 2 < l.r2) return l.level; if (z >= CUT || Math.max(Math.abs(x), Math.abs(z)) >= HALF) return WATER_LEVEL + tide; const fx = Math.min(FS - 1.001, Math.max(0, (x + HALF) / fc - 0.5)), fz = Math.min(FS - 1.001, Math.max(0, (z + HALF) / fc - 0.5)), i = fx | 0, j = fz | 0, q = j * FS + i; if (best[q] > 24) return -1e3; const u = fx - i, v = fz - j; return (level[q] * (1 - u) + level[q + 1] * u) * (1 - v) + (level[q + FS] * (1 - u) + level[q + FS + 1] * u) * v + tidal(z); };
  ctx.waterHeightAt = (x, z) => { const l = levelAt(x, z); return l > ground.heightAt(x, z) + 0.01 ? l : null; };
  // River ribbon down to the cut, then the fen sheet. The two share the edge at z = CUT.
  const pos = [], fallA = [], idx = [], W = [-26, -17, -12, -7, 0, 7, 12, 17, 26], reach = course.filter(p => p[1] < CUT + 12); let row = 0;
  for (let k = 0; k < reach.length; k += low ? 2 : 1) {
    const [x, z, y] = reach[k], a = reach[Math.max(0, k - 2)], b = reach[Math.min(reach.length - 1, k + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, a2 = reach[Math.max(0, k - 5)], b2 = reach[Math.min(reach.length - 1, k + 5)], fall = Math.max(0, (a2[2] - b2[2]) / Math.max(1, Math.hypot(b2[0] - a2[0], b2[1] - a2[1])));
    for (const w of W) { pos.push(x + nx * w, y, Math.min(CUT, z + nz * w)); fallA.push(fall, w); }
    if (row++) for (let i = 0; i < W.length - 1; i++) { const p = (row - 2) * W.length + i, q = p + W.length; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  }
  const sheet = (x0, x1, z0, z1, n) => { const s = pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push(x0 + (x1 - x0) * i / n, WATER_LEVEL, z0 + (z1 - z0) * j / n); fallA.push(0, 0); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = s + j * (n + 1) + i, q = p + n + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } };
  sheet(-5120, 5120, CUT, 5120, 24); const fenEnd = pos.length / 3;
  for (const l of tarns) { const s = pos.length / 3, n = 24, R = l.radius * 1.6; pos.push(l.x, l.level, l.z); fallA.push(-1, 0); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pos.push(l.x + Math.cos(a) * R, l.level, l.z + Math.sin(a) * R); fallA.push(-1, 0); if (i) idx.push(s, s + i + 1, s + i); } } // aFall.x = -1 marks still, peaty water at any height
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aFall', new THREE.Float32BufferAttribute(fallA, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); geo.setIndex(idx);
  const T = ctx.terrain, far = T?.farHeightTexture, u = {
    tH: { value: T?.heightTexture }, tHF: { value: far }, tFlow: { value: tFlow }, tWave: { value: waveTexture(THREE, low ? 256 : 512) }, tNoise: { value: T?.noise }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2() }, uSkyC: { value: new THREE.Color(0.5, 0.6, 0.75) }, uSunC: { value: new THREE.Color(3, 2.8, 2.4) }, uRain: { value: 0 }, uPeat: { value: new THREE.Color(0.030, 0.027, 0.012) },
    tScene: { value: null }, tSceneZ: { value: null }, uGrab: { value: new THREE.Vector4(1, 1, 0, 0) }, uNearFar: { value: new THREE.Vector2(0.1, 6000) }, uProj: { value: new THREE.Matrix4() },
  };
  if (!T) throw new Error('water needs terrain');
  const build = grab => {
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.09, metalness: 0, ior: 1.333, transparent: !grab, depthWrite: true, side: THREE.DoubleSide }); m.name = 'water';
    m.defines = { ...m.defines, WATER_MARCH: low ? 6 : 13, WATER_STEP: low ? '2.5' : '1.62', WATER_SSR: ctx.quality === 'medium' ? 18 : 28, ...(grab ? { WATER_GRAB: 1 } : {}), ...(ctx.lite ? { TW_FOG_PIXEL: 1 } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${VERT_HEAD}`).replace('#include <begin_vertex>', 'vec3 transformed = position; vWP = position; vFall = aFall;');
      const f = s.fragmentShader, a = f.indexOf('vec3 totalDiffuse ='), b = f.indexOf('#include <opaque_fragment>'); if (a < 0 || b < 0) throw new Error('water: standard shader changed');
      s.fragmentShader = (f.slice(0, a) + FINISH + f.slice(b)).replace('void main() {', `${FRAG}\nvoid main() {\n\tvec3 wSpec = vec3( 0.0 );`)
        // Body colour is what the suspended peat scatters back; foam replaces it.
        .replace('#include <map_fragment>', 'waterSurface(); diffuseColor.rgb = mix( mix( uPeat, vec3( 0.030, 0.050, 0.044 ), smoothstep( 2.0, 14.0, vWP.y ) * step( -0.5, vFall.x ) ), vec3( 0.62, 0.63, 0.60 ), wFoam );')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.07 + 0.13 * smoothstep( 10.0, 500.0, length( vViewPosition ) ), 0.8, wFoam );')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( ( viewMatrix * vec4( wN, 0.0 ) ).xyz ); vec3 nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_maps>', LIGHT);
    };
    m.customProgramCacheKey = () => `water-${grab}-${ctx.quality}`; return m;
  };
  let copy = null, usable = grabbing; const blend = build(false), refr = grabbing ? build(true) : null, mesh = new THREE.Mesh(geo, blend), gl = renderer.getContext(), size = new THREE.Vector2();
  mesh.name = 'water'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; mesh.renderOrder = 900; const group = new THREE.Group(); group.name = 'water'; group.add(mesh); scene.add(group);
  // Before the water draws, copy what has been drawn so far from the bound HDR target.
  mesh.onBeforeRender = (_r, _s, camera) => {
    if (!refr || mesh.material !== refr) return; const rt = renderer.getRenderTarget(); if (!rt?.depthTexture) return; const w = rt.width, h = rt.height;
    if (!copy || copy.width !== w || copy.height !== h || copy.texture.type !== rt.texture.type) {
      copy?.dispose(); const d = new THREE.DepthTexture(w, h, rt.depthTexture.type); d.format = rt.depthTexture.format; d.minFilter = d.magFilter = THREE.NearestFilter;
      copy = new THREE.WebGLRenderTarget(w, h, { type: rt.texture.type, format: rt.texture.format, depthTexture: d, stencilBuffer: rt.stencilBuffer, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); copy.texture.colorSpace = rt.texture.colorSpace;
      renderer.initRenderTarget(copy); renderer.setRenderTarget(rt); u.tScene.value = copy.texture; u.tSceneZ.value = d; u.uGrab.value.set(1 / w, 1 / h, w, h);
    }
    const src = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), dst = renderer.properties.get(copy).__webglFramebuffer; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, src); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dst);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, src);
    u.uProj.value.copy(camera.projectionMatrix); u.uNearFar.value.set(camera.near, camera.far);
  };
  /** Raises or lowers the fen by so many metres. Touches the mesh only when the change could be seen, so a frame costs nothing. */
  // k says where that is in the year, from -1, lowest, to 1: a full fen is brown with what it has lifted, a low one is thin and green.
  const setTide = (v, k = 0) => { if (Math.abs(v - tide) < 0.002) return false; tide = v; ctx.terrain?.setTide?.(v, k); k < 0 ? u.uPeat.value.setRGB(0.030 + 0.004 * k, 0.027 - 0.010 * k, 0.012 - 0.002 * k) : u.uPeat.value.setRGB(0.030 + 0.022 * k, 0.027 + 0.012 * k, 0.012 + 0.004 * k); const a = geo.attributes.position; for (let i = 0; i < fenEnd; i++) if (pos[i * 3 + 2] > 110) a.setY(i, pos[i * 3 + 1] + tidal(pos[i * 3 + 2])); a.needsUpdate = true; return true; };
  ctx.water = { group, setTide, get tide() { return tide; }, material: refr ?? blend, flowAt: (x, z, out) => { const i = Math.min(FS - 1, Math.max(0, (x + HALF) / fc | 0)), j = Math.min(FS - 1, Math.max(0, (z + HALF) / fc | 0)), q = (j * FS + i) * 4; return out.set((flow[q] / 127.5 - 1) * 3.2, 0, (flow[q + 1] / 127.5 - 1) * 3.2); } };
  return {
    mesh,
    update(dt, t) {
      u.uTime.value = t % 3600; const wd = ctx.wind; u.uWind.value.copy(wd.dir).multiplyScalar(0.6 + wd.strength);
      const s = ctx.sky; if (s) { u.uSkyC.value.copy(s.skyColor); u.uSunC.value.copy(s.sunColor); u.uRain.value = s.wetness ?? 0; } else if (scene.fog) u.uSkyC.value.copy(scene.fog.color);
      // Without the HDR chain there is no linear buffer to refract, so blend.
      if (refr) { const m = ctx.render && s?.hdr !== false ? refr : blend; if (mesh.material !== m) mesh.material = m; }
    },
    dispose() { geo.dispose(); blend.dispose(); refr?.dispose(); copy?.dispose(); },
  };
}
