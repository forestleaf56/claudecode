// Meadow grass. Tiles of blades follow the camera; every blade reads ground height, slope, roads and cover in the vertex shader.
import * as THREE from 'three';
import { GRID, HALF, CELL } from '../heightfield.js';
import { U, WIND, TRANS, FACING } from './shader.js';
import { ss } from './biome.js';
import { grassCards } from './cards.js';
const sphere = new THREE.Sphere();
export function groundTextures(ground, B, trees) {
  // Shade from the trees that really stand there: glades and cut sight lines inside the woods stay lush.
  const N = 513, canopy = new Float32Array(N * N); for (const t of trees) { const R = t.t.startsWith('sal') || t.t === 'birchS' || t.t === 'sapB' ? 3 : 7.5, u = (t.x + HALF) / 4, v = (t.z + HALF) / 4, r = R / 4; for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(N - 1, v + r); j++) for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(N - 1, u + r); i++) canopy[j * N + i] += .62 * (1 - Math.hypot(i - u, j - v) / r); }
  // Woodland, glades included: grass is not worn thin there, just as the ground shader paints no worn soil in woods.
  const wide = new Float32Array(N * N), WR = 6; for (const t of trees) { if (t.t.startsWith('sal') || t.t.startsWith('sap') || t.t === 'birchS') continue; const u = (t.x + HALF) / 4, v = (t.z + HALF) / 4; for (let j = Math.max(0, Math.ceil(v - WR)); j <= Math.min(N - 1, v + WR); j++) for (let i = Math.max(0, Math.ceil(u - WR)); i <= Math.min(N - 1, u + WR); i++) wide[j * N + i] += Math.max(0, 1 - Math.hypot(i - u, j - v) / WR); }
  const wd = new Uint8Array(N * N); for (let p = 0; p < wd.length; p++) wd[p] = 255 * ss(.35, 1.3, wide[p]);
  const w = new THREE.DataTexture(wd, N, N, THREE.RedFormat); w.magFilter = w.minFilter = THREE.LinearFilter; w.unpackAlignment = 1; w.needsUpdate = true;
  const h = new THREE.DataTexture(ground.height, GRID, GRID, THREE.RedFormat, THREE.FloatType); h.needsUpdate = true;
  const m = new THREE.DataTexture(ground.mask, GRID, GRID); m.magFilter = m.minFilter = THREE.LinearFilter; m.needsUpdate = true;
  // r: grass cover, g: forest shade, b: length, a: dryness. 4 m cells.
  const n = 513, d = new Uint8Array(n * n * 4); for (let j = 0, p = 0; j < n; j++) for (let i = 0; i < n; i++, p += 4) { const x = i * 4 - HALF, z = j * 4 - HALF, y = ground.heightAt(x, z), f = Math.min(1, canopy[p >> 2]), hi = ss(100, 190, y), v = B.villageAt(x, z), wet = B.wetAt(x, z); let rd = B.roadAt(x, z); for (let k = 0; k < 6; k++) rd = Math.max(rd, B.roadAt(x + 3.6 * Math.cos(k * 1.047), z + 3.6 * Math.sin(k * 1.047)) * .8); const a = B.noise(x / 23, z / 23), b = B.noise(x / 57 + 9, z / 57);
    d[p] = 255 * (1 - .50 * f) * (1 - .55 * hi * (.6 + .4 * a)) * (1 - ss(185, 245, y)) * (1 - .12 * ss(.4, .9, v)); d[p + 1] = 255 * f; d[p + 2] = 255 * Math.min(1, Math.max(.12, (.50 + .13 * b + .10 * a + .50 * B.tallAt(x, z) * (1 - .3 * f)) * (1 - .5 * hi) * (1 - .30 * f) * (1 - .38 * ss(.1, .8, rd)) * (1 - .30 * ss(.2, .8, v)) * (1 + .25 * wet))); d[p + 3] = 255 * Math.min(1, Math.max(0, .26 + .18 * B.tallAt(x, z) + .42 * b + .2 * a + .45 * hi - .35 * wet - .2 * f)); }
  const c = new THREE.DataTexture(d, n, n); c.magFilter = c.minFilter = THREE.LinearFilter; c.needsUpdate = true; return { h, m, c, w };
}
const rnd = s => () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
function tileGeometry(blades, segs, seed, card) {
  let q = seed; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }, vp = segs * 2 + (card ? 2 : 1), pos = new Float32Array(blades * vp * 3), bl = new Float32Array(blades * vp * 4), idx = [];
  const g0 = Math.ceil(Math.sqrt(blades)); const order = Array.from({ length: blades }, (_, i) => i); for (let i = blades - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (let b = 0; b < blades; b++) { const ox = ((b % g0) + r()) / g0, oz = (Math.floor(b / g0) + r()) / Math.ceil(blades / g0), r1 = (order[b] + r()) / blades, r2 = r(), base = order[b] * vp, k0 = base;
    for (let i = 0, k = k0; i < vp; i++, k++) { const tip = !card && i === vp - 1, t = tip ? 1 : (i >> 1) / segs; pos.set([tip ? 0 : i % 2 ? 1 : -1, t, 0], k * 3); bl.set([ox, oz, r1, r2], k * 4); }
  }
  for (let b = 0; b < blades; b++) for (let s = 0; s < segs; s++) { const a = b * vp + s * 2; if (!card && s === segs - 1) idx.push(a, a + 1, a + 2); else idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aB', new THREE.BufferAttribute(bl, 4)); g.setIndex(blades * vp < 65536 ? new THREE.BufferAttribute(new Uint16Array(idx), 1) : new THREE.BufferAttribute(new Uint32Array(idx), 1)); return g;
}
const VP = /* glsl */`
${WIND}
attribute vec4 aB; attribute vec3 iT; uniform vec4 uRing, uBlade; uniform highp sampler2D tH; uniform sampler2D tM, tC, tGN, tClear, tWood, tTurf; varying vec4 vB; varying vec3 vS; varying vec2 vU; varying vec4 vG; varying vec4 vH; varying vec3 vUp;
float h1( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
vec2 h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
float gH( ivec2 p ) { return texelFetch( tH, clamp( p, ivec2( 0 ), ivec2( ${GRID - 1} ) ), 0 ).r; }
vec3 gGround( vec2 w ) { vec2 f = ( w + ${HALF}.0 ) / ${CELL.toFixed(1)}; ivec2 i = ivec2( floor( f ) ); f -= vec2( i ); float a = gH( i ), b = gH( i + ivec2( 1, 0 ) ), c = gH( i + ivec2( 0, 1 ) ), d = gH( i + ivec2( 1, 1 ) );
	return f.x + f.y <= 1.0 ? vec3( a + ( b - a ) * f.x + ( c - a ) * f.y, b - a, c - a ) : vec3( d + ( c - d ) * ( 1.0 - f.x ) + ( b - d ) * ( 1.0 - f.y ), d - c, d - b ); }
`;
const VM = /* glsl */`
	vec3 transformed = vec3( 0.0, -1e5, 0.0 ), objectNormal = vec3( 0.0, 1.0, 0.0 ); vG = vec4( 0.0 ); vH = vec4( 0.0 ); vUp = vec3( 0.0, 1.0, 0.0 ); vB = vec4( 0.0 ); vS = vec3( 0.0 ); vU = vec2( 0.0 );
	{ vec2 th = h2( iT.xy * 7.13 + 3.0 ), o = fract( aB.xy + th ); if ( th.x > 0.5 ) o = o.yx; vec2 w = ( iT.xy + o ) * uRing.x;
	// Blades gather into clumps that share lean, height and colour.
	float cs = 0.42; vec2 ci = floor( w / cs ), ch = h2( ci + 0.5 ), cc = ( ci + 0.2 + 0.6 * ch ) * cs; float ck = h1( ci + 17.0 ); w = mix( w, cc, ( 0.05 + 0.22 * ck ) * uBlade.w );
	float dist = distance( w, uEye.xz ), r1 = aB.z, r2 = aB.w; vec2 mu = ( w + ${HALF}.0 ) / ${CELL.toFixed(1)}; vec4 mk = textureLod( tM, ( mu + 0.5 ) / ${GRID}.0, 0.0 ), cv = textureLod( tC, ( ( w + ${HALF}.0 ) / 4.0 + 0.5 ) / 513.0, 0.0 ); vec3 g = gGround( w );
	float slope = length( g.yz ) * 0.5, n1 = textureLod( tWind, w * 0.013, 0.0 ).r, n2 = textureLod( tWind, w * 0.047 + 0.5, 0.0 ).g;
	float road = smoothstep( 0.72, 0.22, mk.r + ( r2 - 0.5 ) * 0.25 + ( n2 - 0.5 ) * 0.3 ), dens = cv.r * ROADK * smoothstep( 0.62, 1.05, g.x + r2 * 0.25 ) * ( 1.0 - smoothstep( 0.18, 0.42, mk.g ) ) * ( 1.0 - smoothstep( 0.62, 1.05, slope + ( n2 - 0.5 ) * 0.5 ) );
	float clr = textureLod( tClear, ( w + ${HALF}.0 ) / ${HALF * 2}.0, 0.0 ).r; dens *= 1.0 - smoothstep( 0.45, 0.95, clr + ( r2 - 0.5 ) * 0.3 );
	// Worn soil, by the rule the ground shader paints it with.
	vec4 ga = textureLod( tGN, w / 41.0, 0.0 ), gb = textureLod( tGN, w / 233.0 + 0.31, 0.0 ); float gf = mix( textureLod( tGN, w / 7.3, 0.0 ).a, 0.5, smoothstep( 50.0, 160.0, dist ) ), bare = smoothstep( 0.56, 0.76, ga.b * 0.6 + gf * 0.4 + ( gb.r - 0.5 ) * 0.3 ) * ( 1.0 - 0.9 * textureLod( tWood, ( ( w + ${HALF}.0 ) / 4.0 + 0.5 ) / 513.0, 0.0 ).r ); vec4 td = vec4( 0.0 );
	#ifndef GREENER
		td = textureLod( tTurf, ( w + 1024.0 ) / 2048.0, 0.0 ); td.ba *= 1.0 - td.r;
	#endif
	 dens *= ( 1.0 - WORN * bare * ( 1.0 - td.b ) ) * ( 1.0 - 0.94 * smoothstep( 0.25, 0.65, td.g + ( r2 - 0.5 ) * 0.4 ) );
	dens *= mix( 1.0, smoothstep( 0.2, 0.5, n2 * 0.6 + ck * 0.5 ), 0.22 ); float edge = smoothstep( uRing.y, uRing.y + uRing.w, dist ) * ( 1.0 - smoothstep( uRing.z - uRing.w, uRing.z, dist ) );
	if ( r1 < dens * edge ) {
		// Species drift in and out in patches: x is fine blue-green fescue, y is tall bent with straw heads; the rest is broad meadow grass.
		vec4 sp = textureLod( tGN, w / 31.0 + 0.17, 0.0 ); 
		#ifndef GREENER
			td.a = smoothstep( 0.30, 0.62, td.a + ( ga.g - 0.5 ) * 0.5 );
		#endif
		vS = vec3( smoothstep( 0.50, 0.64, sp.r + ( ck - 0.5 ) * 0.4 ), smoothstep( 0.54, 0.68, sp.b + ( ck - 0.5 ) * 0.4 ), smoothstep( 0.35, 0.75, mk.a + ( sp.g - 0.5 ) * 0.5 ) ); vS.y = max( vS.y, 0.85 * td.a ); vS.z = max( vS.z, smoothstep( 0.35, 0.7, td.b ) ); vS.x *= 1.0 - 0.8 * td.a; vS.y *= 1.0 - vS.x; vS.xy *= 1.0 - vS.z;
		float mat0 = 0.0, cz = 1.0; float low = step( 0.52, fract( r2 * 5.3 ) ); float L = cv.b * mix( 0.62, 1.22, ck ) * mix( mix( 0.72, 1.15, r2 ), mix( 0.30, 0.55, r2 ), low ) * mix( 0.72, 1.22, n1 ) * mix( 0.22, 1.0, road ) * ( 1.0 - 0.78 * clr ) * uBlade.y; float tall = step( 0.955, fract( r2 * 17.0 ) ) * ( 1.0 - smoothstep( 5.0, 10.0, dist ) ); L *= ( 1.0 + tall * 0.55 ) * mix( 1.0, 0.62, vS.x ) * mix( 1.0, 1.38, vS.y * step( 0.35, r2 ) ) * mix( 0.80, 1.18, smoothstep( 0.3, 0.7, sp.g ) );
		#ifdef GRASS_CARD
			// A card is a whole clump; short filler creeps out over path edges where single blades give up.
			L = cv.b * uBlade.y * mix( 0.78, 1.25, r2 ) * mix( 0.8, 1.2, n1 ) * mix( 0.30, 1.0, road ) * ( 1.0 - 0.7 * clr ) * mix( 1.0, 0.74, vS.x ) * mix( 1.0, mix( 0.7, 1.45, fract( r2 * 47.0 ) ), vS.y ) * mix( 1.0, 1.25, vS.z ); mat0 = step( fract( r2 * 61.0 ), MATS + SPARE * smoothstep( 0.55, 0.25, dens ) ) * step( mk.r, 0.12 ) * ( 1.0 - step( 26.0, dist ) ); cz = mix( CLUMP0, CLUMP, smoothstep( 0.42, 0.60, n2 * 0.6 + n1 * 0.4 ) * ( 0.4 + 0.6 * ck ) ); L *= mix( 0.84, 1.30, smoothstep( 0.7, 1.6, cz ) ); float cell = vS.z > 0.5 ? 3.0 : vS.x > 0.5 ? 0.0 : vS.y > 0.5 && fract( r2 * 23.0 ) < 0.38 ? 2.0 : fract( r2 * 9.7 ) < 0.72 ? 1.0 : fract( r2 * 31.0 ) < 0.8 ? 0.0 : 2.0;
			float pick = fract( r2 * 9.7 ); if ( mat0 > 0.5 ) cell = pick < mix( 0.50, 0.08, max( cv.g, smoothstep( 0.66, 0.50, dens ) ) ) ? 0.0 : pick < 0.60 ? 1.0 : pick < 0.86 ? 2.0 : 3.0;
			vU = vec2( ( cell + 0.5 + 0.49 * position.x * ( r1 * 71.0 - floor( r1 * 71.0 ) > 0.5 ? 1.0 : -1.0 ) ) * 0.25, ( position.y * 0.97 + mat0 + 0.008 ) * 0.5 );
		#endif
		L *= ( 1.0 - 0.4 * bare ) * ( 1.0 - 0.6 * td.g ) * MEADOWL * mix( 1.0, STAND, smoothstep( 0.55, 0.88, cv.b ) * ( 1.0 - 0.4 * cv.g ) ); float t = position.y, side = position.x; float lean = 0.30 + 0.55 * fract( r1 * 91.7 / max( dens, 0.05 ) ) + 0.25 * ck; vec2 out2 = w - cc; float ang = r2 * 6.2832; vec2 face = normalize( vec2( cos( ang ), sin( ang ) ) * 0.75 + normalize( out2 + 1e-4 ) * 0.8 + ( ch - 0.5 ) * 0.9 );
		// No stalk stands across the view right before the eye, and none grows past the hip.
		L = min( L, 1.05 + 0.25 * r2 ) * mix( 0.45, 1.0, smoothstep( 0.6, 2.6, dist ) );
		vec2 gu = vegGust( w ); float wd = uWind.z, push = ( 0.12 + 0.95 * gu.x ) * wd + 0.10 * wd * sin( uTime * ( 2.6 + r2 ) + r1 * 60.0 + dot( w, uWind.xy ) * 1.4 );
		vec2 bend = face * lean + uWind.xy * push * 1.15 + uWind.yx * vec2( -1.0, 1.0 ) * gu.y * 0.16 * wd;
		vec2 pd = w - uPlayer.xz; float pl = length( pd ), pk = ( 1.0 - smoothstep( 0.2, 0.95, pl ) ) * step( abs( g.x - uPlayer.y ), 1.2 ); bend = mix( bend, pd / max( pl, 0.05 ) * 2.4, pk ); L *= 1.0 - 0.35 * pk;
		// Quadratic arc of constant length.
		
		#ifdef GRASS_CARD
			bend *= 0.55;
		#endif
		float bl = min( length( bend ), 2.2 ), th2 = bl * 0.85; vec2 bd = bend / max( bl, 1e-3 ); float a = th2 * t * 1.25, up = cos( a * 0.62 ), ou = sin( a * 0.62 ); vec3 p = vec3( bd.x * ou, up, bd.y * ou ) * L * t;
		vec3 tan3 = normalize( vec3( bd.x * sin( a ), cos( a ), bd.y * sin( a ) ) ); vec2 sd = normalize( vec2( -face.y, face.x ) + 0.35 * vec2( -bd.y, bd.x ) ); vec3 view = uEye - vec3( w.x, g.x, w.y );
		// Keep thin blades from vanishing edge-on, and widen with distance to hold cover.
		vec2 vr = normalize( vec2( -view.z, view.x ) ); float eo = abs( dot( sd, vr ) ); sd = normalize( mix( vr * sign( dot( sd, vr ) + 1e-4 ), sd, smoothstep( 0.0, 0.55, eo ) ) );
		float wi = uBlade.x * mix( 0.7, 1.3, fract( r1 * 57.0 ) ) * ( 1.0 + dist * uBlade.z ) * mix( 1.0, 0.45, tall ) * mix( 0.40, 1.0, smoothstep( 0.06, 0.42, L ) ) * mix( 1.0, 0.62, vS.x ) * mix( 1.0, 0.74, vS.y ); float pr = t < 0.99 ? mix( 0.72, 1.0, smoothstep( 0.0, 0.3, t ) ) * ( 1.0 - 0.45 * t * t ) : 0.0;
		#ifdef GRASS_CARD
			wi = uBlade.x * mix( 0.8, 1.25, fract( r1 * 57.0 ) ) * ( 1.0 + dist * uBlade.z ) * mix( 0.48, 1.0, smoothstep( 0.05, 0.40, L ) ); wi *= cz; pr = 1.0; if ( mat0 > 0.5 ) { wi = ( 0.26 + 0.30 * fract( r1 * 57.0 ) ) * mix( 0.8, 1.2, ck ); sd = vec2( cos( ang ), sin( ang ) ); p = vec3( -sd.y, 0.0, sd.x ) * ( t * 2.0 - 1.0 ) * wi + vec3( 0.0, 0.030 + 0.02 * r2, 0.0 ); }
		#endif
		p.xz += sd * side * wi * pr;
		#ifdef GRASS_CARD
			p.y += dot( g.yz, mat0 > 0.5 ? p.xz : sd * side * wi ) / CELLM; if ( mat0 > 0.5 ) t = 0.10 + 0.30 * fract( r1 * 131.0 );
		#endif
		 vec3 nn = normalize( cross( vec3( sd.x, 0.0, sd.y ), tan3 ) ); if ( dot( nn, view ) < 0.0 ) nn = - nn; vUp = normalize( vec3( - g.y, 2.0, - g.z ) );
		objectNormal = normalize( mix( nn + vec3( sd.x, 0.0, sd.y ) * side * 0.45, vUp, 0.45 + 0.4 * smoothstep( 8.0, 45.0, dist ) ) ); if ( mat0 > 0.5 ) objectNormal = vUp; transformed = vec3( w.x, g.x - 0.02, w.y ) + p;
		vG = vec4( t, side, ck, r2 );
			#if defined( GRASS_CARD ) && defined( BLOOM )
				vG.y = 0.0; if ( mat0 < 0.5 && dist > 6.0 ) { vec4 fl = textureLod( tGN, w / 67.0 + 0.82, 0.0 ); float q = fract( r2 * 83.0 ); vG.y = q < 0.75 * smoothstep( 0.50, 0.66, fl.r + td.b * 0.12 ) ? 1.0 : q < 0.7 * smoothstep( 0.52, 0.66, fl.g ) ? 2.0 : q < 0.8 * smoothstep( 0.53, 0.65, fl.b + td.a * 0.08 ) ? 3.0 : 0.0; }
			#endif // The same macro colour the terrain paints, so meadow and ground agree at every distance.
		vec4 gc = textureLod( tGN, w / 1370.0 + 0.7, 0.0 ); float gs = smoothstep( 0.35, 0.72, gc.r * 0.5 + gb.b * 0.5 ), gn = gb.g * 0.7 + ga.g * 0.3; vB = vec4( vec3( 0.0445, 0.0660, 0.0170 ) * mix( vec3( 0.82, 0.92, 0.74 ), vec3( 1.42, 1.13, 1.05 ), gs ) * ( 0.72 + 0.56 * gn ), max( smoothstep( 12.0, 75.0, dist ), 0.6 * ( 1.0 - smoothstep( 0.10, 0.38, L ) ) ) ); if ( mat0 > 0.5 ) vB = vec4( mix( vec3( dot( vB.rgb, vec3( 0.34, 0.58, 0.08 ) ) ), vB.rgb, 0.66 ), 0.5 );
		vB.rgb *= mix( 0.86, 1.16, smoothstep( 0.25, 0.8, cv.b ) ) * mix( vec3( 1.0 ), vec3( 1.92, 1.36, 0.86 ), td.a ) * mix( vec3( 1.0 ), vec3( 0.58, 0.80, 0.62 ), td.b ); 
			#ifdef GREENER
				vB.rgb *= vec3( 1.02, 1.26, 0.90 );
			#endif
			vH = vec4( td.a * 0.45 - td.b * 0.2 + cv.a * 0.45 + gs * 0.30 - 0.12 + ( n1 - 0.5 ) * 0.6, cv.g, gu.x * wd, tall );
	} }
`;
export function createGrass(ctx, tex, Q, clears) {
  const group = new THREE.Group(), rings = [], cards = grassCards();
  for (const [i, c0] of Q.grass.entries()) {
    const c = Q.low && !i ? { ...c0, density: c0.density * .92 } : c0; // wider clumps on the small tiers: fewer of them fill the same ground
    const mat = new THREE.MeshStandardMaterial({ roughness: .68, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), own = { uRing: { value: new THREE.Vector4(c.tile, c.r0 - (c.r0 ? c.fade : 9), c.r1, c.fade) }, uBlade: { value: new THREE.Vector4(c.w, c.len, c.grow, 1) }, tH: { value: tex.h }, tM: { value: tex.m }, tC: { value: tex.c }, tWood: { value: tex.w }, tTurf: { value: ctx.terrain?.turf ?? U.tWind.value }, tClear: { value: clears.tex }, tCard: { value: cards }, tGN: { value: ctx.terrain?.noise ?? U.tWind.value } }; if (!c.r0) own.uRing.value.y = -99;
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <beginnormal_vertex>', VM).replace('#include <begin_vertex>', '');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG, vH, vB; varying vec3 vS; varying vec2 vU; uniform sampler2D tCard; varying vec3 vUp; vec3 vegAlb; float vegAo;').replace('#include <map_fragment>', /* glsl */`
	float cs1 = 0.5, cs2 = 0.0;
	#ifdef GRASS_CARD
		vec4 cd = texture2D( tCard, vU ); if ( cd.a < 0.42 ) discard; cs1 = cd.r; cs2 = cd.b;
	#endif
	{ float t = vG.x, dry = saturate( vH.x + ( vG.w - 0.5 ) * 0.35 + ( vG.z - 0.5 ) * 0.4 ), straw = step( 0.90, fract( vG.w * 7.7 ) ) * 0.85 + vH.w * 0.7;
	vec3 lush = mix( vec3( 0.040, 0.082, 0.013 ), vec3( 0.112, 0.190, 0.034 ), t ), mid = mix( vec3( 0.075, 0.092, 0.019 ), vec3( 0.185, 0.222, 0.052 ), t ), hay = mix( vec3( 0.13, 0.105, 0.04 ), vec3( 0.42, 0.335, 0.155 ), t );
	vegAlb = mix( lush, mid, smoothstep( 0.2, 0.8, dry ) ); vegAlb = mix( vegAlb, hay, saturate( straw + smoothstep( 0.72, 1.15, dry ) * 0.7 ) ); vegAlb = mix( vegAlb, vegAlb * vec3( 0.92, 1.0, 0.84 ), vH.y );
	vegAlb = mix( vegAlb, mix( vec3( 0.034, 0.066, 0.026 ), vec3( 0.105, 0.165, 0.075 ), t ), vS.x * 0.75 ); vegAlb = mix( vegAlb, mix( vec3( 0.062, 0.076, 0.022 ), vec3( 0.30, 0.215, 0.115 ), smoothstep( 0.35, 1.0, t ) ), vS.y * 0.7 );
	vegAlb = mix( vegAlb, hay * 0.9, smoothstep( 0.78, 1.0, t ) * ( 0.10 + 0.5 * step( 0.72, fract( vG.w * 13.0 ) ) ) ); vegAlb = mix( vegAlb, mix( vec3( 0.030, 0.062, 0.016 ), vec3( 0.082, 0.150, 0.036 ), t ), vS.z * 0.6 ); vegAlb = mix( vegAlb, hay * mix( vec3( 0.52, 0.44, 0.42 ), vec3( 1.0, 0.98, 0.9 ), fract( vG.w * 47.0 ) ), smoothstep( 0.35, 0.95, cs2 ) * 0.7 ) * mix( 0.68, 1.36, cs1 ) * TONEK;
	#ifdef GRASS_CARD
		float rib = 0.5 - ( cd.g - 0.5 );
	#else
		float rib = abs( vG.y );
	#endif
	 vegAlb *= mix( 1.16, 0.94, smoothstep( 0.0, 0.35, rib ) ) * mix( 0.86, 1.12, vG.z );
	vegAlb = mix( vegAlb, vB.rgb * mix( 1.0, 2.1, t ) * mix( 0.85, 1.15, vG.z ), vB.w * mix( 0.70, 0.45, max( vS.x, max( vS.y, vS.z ) ) ) ); vegAlb = mix( vB.rgb, vegAlb, smoothstep( 0.0, ROOT, t ) * 0.75 + 0.25 );
	#if defined( GRASS_CARD ) && defined( BLOOM )
		if ( vG.y > 0.5 && t > 0.5 ) { vec2 fc = vU * vec2( 60.0, 34.0 ), fi = floor( fc ); fc = fract( fc ) - 0.5; float fk = fract( sin( dot( fi, vec2( 12.7, 78.2 ) ) + vG.w * 91.0 ) * 43758.5 ); if ( fk > mix( 0.66, 0.22, vB.w ) && dot( fc, fc ) < 0.17 ) vegAlb = ( vG.y < 1.5 ? vec3( 0.80, 0.58, 0.035 ) : vG.y < 2.5 ? vec3( 0.80, 0.80, 0.72 ) : vec3( 0.66, 0.20, 0.46 ) ) * ( 0.7 + 0.4 * fk ); }
	#endif
 vegAo = mix( mix( 0.66, 1.08, smoothstep( 0.0, 0.7, t ) ), 1.0, vB.w * 0.6 ); diffuseColor.rgb = vegAlb * mix( mix( 0.62, 1.0, smoothstep( 0.0, 0.5, t ) ), 1.0, vB.w * 0.6 ); }`)
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replaceAll('*= faceDirection', '*= 1.0')).replace('#include <lights_physical_pars_fragment>', TRANS).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n vegTrans = vegAlb * vec3( 0.95, 1.0, 0.45 ) * mix( 0.05, 1.0, vG.x ) * mix( 1.0, 0.35, vB.w );')
        .replace('#include <aomap_fragment>', FACING + 'reflectedLight.indirectDiffuse *= vegAo; reflectedLight.indirectSpecular *= vegAo * vegNv * GLOSS * 0.35; reflectedLight.directSpecular *= vegAo * vegNv * GLOSS * 0.5;');
    }; mat.defines.WORN = c.card ? '0.75' : '0.60'; mat.defines.STAND = Q.low ? '1.25' : '1.55'; mat.defines.GLOSS = Q.low ? '0.35' : '1.0'; mat.defines.TONEK = Q.low ? '0.80' : '1.0'; mat.defines.CLUMP0 = Q.low ? '1.05' : '0.92'; mat.defines.CLUMP = Q.low ? '1.70' : '1.90'; mat.defines.MATS = '0.03'; mat.defines.SPARE = '0.16'; mat.defines.CELLM = CELL.toFixed(1); mat.defines.ROOT = Q.low ? '0.75' : '0.45'; mat.defines.ROADK = c.card ? 'smoothstep( 0.92, 0.42, mk.r + ( r2 - 0.5 ) * 0.4 )' : 'road'; if (c.card) mat.defines.GRASS_CARD = ''; mat.defines.MEADOWL = Q.low ? '1.0' : 'mix( mix( 0.82, 1.55, td.a ), 1.55, td.b )'; if (!Q.low) mat.defines.BLOOM = ''; else mat.defines.GREENER = ''; mat.customProgramCacheKey = () => 'veggrass' + !!c.card;
    const blades = Math.round(c.tile * c.tile * c.density), base = tileGeometry(blades, c.segs, 77 + i, c.card), per = (c.segs * 2 - (c.card ? 0 : 1)) * 3, cap = Math.ceil((2 * c.r1 / c.tile + 3) ** 2 * .8);
    const parts = Q.low || c.card ? [.5, 1] : [.25, .5, .68, .84, 1]; for (const [pi, part] of parts.entries()) { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setDrawRange(0, Math.ceil(blades * part) * per); const it = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iT', it); g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; if (Q.low) m.renderOrder = i - 3; /* grass goes before the ground, nearest first, and spares it its shading underneath */ group.add(m); rings.push({ c, part, prev: parts[pi - 1] ?? .015, g, it, cap, m }); }
  }
  const { ground } = ctx, cd = tex.c.image.data, memo = new Map();
  // Highest blade density anywhere in a tile, as the shader will compute it (road and slope left out).
  const cover = (x, z, T) => { const k = Math.round(x * 2) * 8192 + Math.round(z * 2); let v = memo.get(k); if (v !== undefined) return v; v = 0; const h = T / 2 + 2; for (let a = -h; a <= h; a += 2) for (let b = -h; b <= h; b += 2) { const i = Math.round((x + a + HALF) / 4), j = Math.round((z + b + HALF) / 4), d = cd[(Math.min(512, Math.max(0, j)) * 513 + Math.min(512, Math.max(0, i))) * 4] / 255; if (d > v && clears.at(x + a, z + b) < .95 && ground.heightAt(x + a, z + b) > .35 && ground.waterAt(x + a, z + b) < .45) v = d; } if (memo.size > 6000) memo.clear(); memo.set(k, v); return v; };
  return { group, recleared() { memo.clear(); }, refresh(eye, fr) {
    for (const { c, part, prev, g, it, cap, m } of rings) { const T = c.tile, n = Math.ceil((c.r1 + T) / T), ei = Math.floor(eye.x / T), ej = Math.floor(eye.z / T); let k = 0;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = (ei + i + .5) * T, z = (ej + j + .5) * T, D = Math.hypot(x - eye.x, z - eye.z), hd = T * .71; if (D - hd > c.r1 || D + hd < c.r0 - c.fade || Math.abs(x) > HALF - T || Math.abs(z) > HALF - T) continue; const y = ground.heightAt(x, z); if (y < -1.5 || y > 250 || ground.waterAt(x, z) > .98) continue;
        sphere.center.set(x, y + .3, z); sphere.radius = hd + .9 + T * ground.slopeAt(x, z) * .5; if (D > hd + 1 && !fr.intersectsSphere(sphere)) continue; const cv = cover(x, z, T); if (cv <= prev || (cv > part && part < 1)) continue; if (k < cap) { it.array[k * 3] = ei + i; it.array[k * 3 + 1] = ej + j; it.array[k * 3 + 2] = 0; k++; } }
      it.clearUpdateRanges(); if (k) { it.addUpdateRange(0, k * 3); it.needsUpdate = true; } g.instanceCount = k; m.visible = k > 0; }
  } };
}
