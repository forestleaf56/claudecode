// THORNWAKE ground. One quadtree of instanced grid patches covers 10 km: 2 m cells near the player (exactly the triangles heightAt
// samples), 8 m and coarser towards the mountain ring. Patches morph into their coarser neighbour, so there are no cracks or pops.
// ctx.terrain = { mesh (near), group, material, wetness: uniform 0..1, heightTexture, farHeightAt(x, z), woodsAt(x, z), layers, normals, noise }.
// Beyond about 400 m rock, snow, scree and woods come ready painted from tools/bake-peaks.mjs, on every tier; far shadows follow the hour.
import { GRID, HALF, WATER_LEVEL } from './heightfield.js';
import { turfMap } from './veg/meadow.js';
import { groundShader, packScans } from './smooth/ground.js';
import { UBO } from '../render/chunks.js';
const FAR = 5120, FN = 1281, ROOT = 2048, LAYERS = ['grass', 'forest', 'mud', 'road', 'cliff', 'scree', 'snow', 'bed'];
const TIERS = { smooth: { cells: 32, k: 0.6, kf: 0.95, tex: 512, layers: 1 }, low: { cells: 32, k: 1.2, kf: 1.6, tex: 512, layers: 2 }, medium: { cells: 64, k: 1.25, kf: 1.5, tex: 1024, layers: 3 }, high: { cells: 64, k: 1.35, kf: 2.2, tex: 1024, layers: 3 }, ultra: { cells: 64, k: 2.4, kf: 3.2, tex: 1024, layers: 3 } };
const base = './assets/terrain/';
const bitmap = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(`terrain ${f}: ${r.status}`); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
async function pixels(f, size) { const b = await bitmap(f), c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: size, height: size }) : new OffscreenCanvas(size, size), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, size, size); b.close(); return g.getImageData(0, 0, size, size).data; }

// Shared by the lit pass and the shadow pass.
const VERT = /* glsl */`
attribute vec3 aGrid; attribute vec4 aNode; // aGrid: cell i, j, skirt | aNode: origin x, z, cell size, level range
uniform highp sampler2D tH; uniform vec3 uGridInfo; uniform vec2 uCam;
float hh( ivec2 p ) { return texelFetch( tH, clamp( p, ivec2( 0 ), ivec2( int( uGridInfo.x ) - 1 ) ), 0 ).r; }
vec3 patchPos() {
	vec2 w = aNode.xy + aGrid.xy * aNode.z; int s = int( aNode.z / uGridInfo.z + 0.5 ); ivec2 p = ivec2( ( w + uGridInfo.y ) / uGridInfo.z + 0.5 ), o = ivec2( mod( aGrid.xy, 2.0 ) + 0.5 ) * s;
	float h = hh( p ), m = clamp( ( distance( w, uCam ) / aNode.w - 0.8 ) / 0.17, 0.0, 1.0 );
	if ( m > 0.0 && ( o.x > 0 || o.y > 0 ) ) h = mix( h, 0.5 * ( hh( p + ivec2( o.x, - o.y ) ) + hh( p + ivec2( - o.x, o.y ) ) ), m );
	return vec3( w.x, h - aGrid.z * aNode.z * 1.5, w.y );
}`;
const FRAG = /* glsl */`
uniform highp sampler2DArray tC; uniform highp sampler2DArray tN; uniform sampler2D tSurf; uniform sampler2D tMask; uniform sampler2D tAux; uniform sampler2D tNoise; uniform sampler2D tWoods; uniform float uWet; uniform vec2 uSurf; uniform sampler2D tPeak; uniform sampler2D tSun; uniform float uDay; uniform vec4 uTide; uniform float uTideR;
varying highp vec3 vWP;
float gSub = 0.0, gShade = 1.0, gDry = 0.0, gMir = 0.62, gPud, gAO, gRough; vec3 gN, gAlb; float gTurf = 0.0;
const float TILE[8] = float[8]( 2.6, 2.4, 1.9, 1.7, 6.8, 3.0, 5.0, 2.9 );
const float LATE[8] = float[8]( 0.35, 0.6, 0.0, 0.9, 0.0, 0.8, 0.0, 0.9 ); // scans with recognisable leaves and stones keep true scale for longer
const vec3 MEAN[8] = vec3[8]( vec3( 0.0586, 0.0649, 0.0245 ), vec3( 0.0449, 0.0350, 0.0212 ), vec3( 0.0509, 0.0390, 0.0264 ), vec3( 0.1113, 0.0897, 0.0646 ), vec3( 0.1326, 0.1290, 0.1195 ), vec3( 0.1306, 0.1254, 0.1146 ), vec3( 0.5711, 0.5943, 0.6328 ), vec3( 0.0910, 0.0801, 0.0605 ) ); // linear means of the scans
const mat2 ROT = mat2( 0.7986, 0.6018, -0.6018, 0.7986 );
// One material: colour plus height, normal offset in the plane, roughness. The tile grows with distance, blending between octaves.
void planar( vec2 p, vec2 dx, vec2 dy, int l, float lod, out vec4 c, out vec2 n, out float r ) {
	lod = max( 0.0, lod - LATE[ l ] ); float k0 = min( floor( lod ), 3.0 ), kf = k0 > 2.5 ? 0.0 : smoothstep( 0.25, 0.95, fract( lod ) );
	float s = 1.0 / ( TILE[ l ] * pow( 5.0, k0 ) ); mat2 R = mod( k0, 2.0 ) < 0.5 ? mat2( 1.0 ) : ROT;
	vec3 u = vec3( R * p * s, float( l ) ); c = textureGrad( tC, u, R * dx * s, R * dy * s ); vec4 t = textureGrad( tN, u, R * dx * s, R * dy * s ); n = ( ( t.xy * 2.0 - 1.0 ) * vec2( 1.0, -1.0 ) ) * R; r = t.z;
	if ( kf > 0.01 ) { s *= 0.2; R = mod( k0, 2.0 ) < 0.5 ? ROT : mat2( 1.0 ); u = vec3( R * p * s, float( l ) ); c = mix( c, textureGrad( tC, u, R * dx * s, R * dy * s ), kf );
		#if TERRAIN_LAYERS > 2
			t = textureGrad( tN, u, R * dx * s, R * dy * s ); n = mix( n, ( ( t.xy * 2.0 - 1.0 ) * vec2( 1.0, -1.0 ) ) * R, kf ); r = mix( r, t.z, kf );
		#else
			n *= 1.0 - kf;
		#endif
	}
}
#if TERRAIN_LAYERS > 2
// The cliff scan again at four times its size: joints, blocks and overhang shade that a 7 m tile cannot hold.
void blocks( vec2 p, vec2 dx, vec2 dy, float k, inout vec4 c, inout vec2 n ) {
	mat2 R = ROT * 0.0345; vec3 u = vec3( R * p, 4.0 ); vec4 b = textureGrad( tC, u, R * dx, R * dy ); vec2 m = ( ( textureGrad( tN, u, R * dx, R * dy ).xy * 2.0 - 1.0 ) * vec2( 1.0, -1.0 ) ) * ROT;
	c.rgb *= mix( vec3( 1.0 ), vec3( 0.34 + 1.30 * b.a ) * mix( vec3( 1.0 ), b.rgb * 7.8, 0.5 ), k ); c.a = mix( c.a, c.a * 0.5 + b.a * 0.5, k ); n = n * mix( 1.0, 0.85, k ) + m * 0.9 * k;
}
#endif
vec4 ns( vec2 p ) { return texture2D( tNoise, p ); }
// Distant ground is painted once by tools/bake-peaks.mjs: beds of rock, scree, snow and woods with their form shading. Scans only add grain.
vec3 painted( vec3 p, vec3 N, float dist, out vec3 d ) {
	vec3 c = texture2D( tPeak, ( p.xz + 5120.0 ) / 10240.0 ).rgb; d = vec3( 0.0 );
	#if TERRAIN_LAYERS > 1
		float lod = max( 0.0, log2( max( dist, 1.0 ) / 16.0 ) / 2.3219 ), wall = smoothstep( 0.25, 0.7, length( N.xz ) ) * ( TERRAIN_LAYERS > 2 ? smoothstep( 4200.0, 1200.0, dist ) : smoothstep( 1900.0, 900.0, dist ) ); vec3 px = dFdx( p ), py = dFdy( p ); vec4 cc; vec2 nn; float rr;
		if ( wall > 0.0 ) {
			if ( abs( N.x ) > abs( N.z ) ) { planar( vec2( p.z, - p.y ), vec2( px.z, - px.y ), vec2( py.z, - py.y ), 4, lod, cc, nn, rr ); d = vec3( 0.0, - nn.y, nn.x ) * wall; } else { planar( vec2( p.x, - p.y ), vec2( px.x, - px.y ), vec2( py.x, - py.y ), 4, lod, cc, nn, rr ); d = vec3( nn.x, - nn.y, 0.0 ) * wall; }
			c *= mix( vec3( 1.0 ), clamp( cc.rgb / MEAN[4], 0.35, 1.9 ), wall * 0.8 );
		}
	#endif
	#if TERRAIN_LAYERS > 2
		const vec2 GRAIN = vec2( 0.48, 1.04 );
	#else
		const vec2 GRAIN = vec2( 0.88, 0.24 ); // Smooth and Low read the coarse mips, where strong grain turns to stripes
	#endif
	c *= mix( 1.0, GRAIN.x + GRAIN.y * ns( vec2( ( p.x + p.z ) / 71.0, ( p.y + p.x * 0.3 ) / 43.0 ) ).r, 0.85 * smoothstep( 0.92, 0.62, N.y ) ); // thin beds and joints on the walls
	return c;
}
#ifndef TERRAIN_FAR
// Road relief in metres: wheel tracks pressed 6 to 10 cm into the bed with worn shoulders, wandering and fading along the way.
float relief( vec2 q, out float level ) {
	vec2 m = ( q + 1025.0 ) / 2050.0, ax = texture2D( tAux, m ).rg; vec4 a = ns( q / 41.0 ), f = ns( q / 2.7 ); float x = abs( ( ax.x - 0.50196 ) * 16.0 + ( a.a - 0.5 ) * 0.7 ), on = smoothstep( 2.6, 1.6, ax.y * 16.0 ), deep = on * smoothstep( 0.24, 0.62, a.g * 0.75 + ns( q / 17.0 + 0.6 ).b * 0.25 ); // firm ground carries almost no track
	float t = ( x - 0.80 ) / 0.30, o = ( x - 1.36 ) / 0.26, i = ( x - 0.30 ) / 0.20; level = -0.140 + 0.078 * smoothstep( 0.60, 0.76, ns( q / 23.0 + 0.2 ).b * 0.45 + ns( q / 8.7 ).r * 0.55 );
	return deep * ( -0.092 * exp( - t * t ) + 0.018 * exp( - o * o ) + 0.014 * exp( - i * i ) ) + on * ( f.r * 0.6 + f.b * 0.4 - 0.5 ) * 0.040;
}
#endif
void terrainSurface() {
	vec3 p = vWP; float rel = 0.0, relLevel = -1.0, relOn = 0.0, relShade = 1.0; vec2 relN = vec2( 0.0 );
	#if ! defined( TERRAIN_FAR ) && TERRAIN_LAYERS > 1
		{ float dist = distance( cameraPosition, p ), ad = texture2D( tAux, ( p.xz + 1025.0 ) / 2050.0 ).g * 16.0; relOn = smoothstep( 2.7, 2.2, ad ) * smoothstep( 70.0, 40.0, dist );
		if ( relOn > 0.0 ) {
			#if TERRAIN_LAYERS > 2
				vec3 v = normalize( p - cameraPosition ); if ( dist < 26.0 && v.y < -0.02 ) { vec2 s = v.xz / max( 0.10, - v.y ); float top = 0.045, bot = -0.125, h0 = top, prev = 0.0; vec2 q0 = p.xz - s * top; float l;
					for ( int i = 1; i <= 10; i ++ ) { float y = mix( top, bot, float( i ) / 10.0 ); vec2 q = q0 + s * ( top - y ); float hh = max( relief( q, l ), l ), d = hh - y; if ( d > 0.0 ) { float w = d / max( 1e-4, d + prev ); p.xz = mix( p.xz, q - s * w * ( top - bot ) / 10.0, smoothstep( 26.0, 18.0, dist ) ); break; } prev = - d; } }
			#endif
			float l; rel = relief( p.xz, relLevel ); vec2 e = vec2( 0.07 + dist * 0.004, 0.0 ); relN = vec2( relief( p.xz + e, l ) - rel, relief( p.xz + e.yx, l ) - rel ) / e.x * relOn;
			#if TERRAIN_LAYERS > 2 && defined( TW_UBO )
				if ( dist < 30.0 && twSun.y > 0.02 ) for ( int i = 1; i <= 4; i ++ ) { float t = 0.11 * float( i ); relShade = min( relShade, 1.0 - smoothstep( 0.0, 0.03, relief( p.xz + twSun.xz * t, l ) - max( rel, relLevel ) - twSun.y * t ) ); }
			#endif
		} }
	#endif
	vec3 g0 = texture2D( tSurf, ( vWP.xz + uSurf.x ) * uSurf.y ).xyz; vec2 nxz = g0.xy * 2.0 - 1.0; vec3 gn = cross( dFdy( vWP ), dFdx( vWP ) ); gn = normalize( gn.y < 0.0 ? - gn : gn ); vec3 N = vec3( nxz.x, sqrt( max( 0.02, 1.0 - dot( nxz, nxz ) ) ), nxz.y ); N = normalize( N ); N = normalize( mix( N, gn, smoothstep( 0.45, 0.25, gn.y ) * 0.8 ) ); // walls steeper than the 1 m map can say
	float dist = distance( cameraPosition, p ), tn = length( N.xz ) / N.y; vec2 dx = dFdx( p.xz ), dy = dFdy( p.xz );
	#ifdef TERRAIN_FAR
		{ vec2 st = texture2D( tSun, ( p.xz + 5120.0 ) / 10240.0 ).rg; gShade = smoothstep( -0.022, 0.022, uDay - st.r ) * smoothstep( -0.022, 0.022, st.g - uDay ); }
	#endif
	float bk = smoothstep( 150.0, 420.0, dist ); vec3 pk = vec3( 0.0 ), pd = vec3( 0.0 );
	#ifdef TERRAIN_FAR
		if ( bk > 0.0 ) pk = painted( p, N, dist, pd );
		if ( bk >= 1.0 ) { gShade *= smoothstep( -0.10, 0.12, dot( N, twSun.xyz ) ); // a slope that faces away stays dark, however rough its rock
			gN = normalize( N + pd * 0.6 * smoothstep( 3400.0, 700.0, dist ) ); gAO = g0.z; gRough = 0.96; gDry = 1.0; gPud = 0.0; gAlb = pk; return; }
	#endif
	vec4 a = ns( p.xz / 41.0 ), b = ns( p.xz / 233.0 + 0.31 ), c = ns( p.xz / 1370.0 + 0.7 ), f = mix( ns( p.xz / 7.3 ), vec4( 0.5 ), smoothstep( 50.0, 160.0, dist ) ); // short tiles bow out before they repeat visibly
	#ifdef TERRAIN_FAR
		vec4 mask = vec4( 0.0, 0.0, 0.0, smoothstep( 2.6, 0.7, p.y ) ); float scr = 0.45, ds = 0.0, da = 99.0, flow = 0.0;
	#else
		vec2 mu = ( p.xz + ${HALF}.0 + 1.0 ) / ${GRID * 2}.0; vec4 mask = texture2D( tMask, mu ), ax = texture2D( tAux, mu ); float scr = ax.b, ds = ( ax.r - 0.50196 ) * 16.0, da = ax.g * 16.0, flow = ax.b;
	#endif
	float n1 = a.r * 0.65 + f.g * 0.35, n2 = b.g * 0.7 + a.g * 0.3, high = smoothstep( 150.0, 330.0, p.y + ( n2 - 0.5 ) * 190.0 ), under = WLEVEL - p.y;
	float wC = smoothstep( 0.62, 0.98, tn + ( n1 - 0.5 ) * 0.55 + high * 0.10 ), up = smoothstep( 60.0, -160.0, p.z );
	float wS = ( 1.0 - wC ) * clamp( smoothstep( 0.44, 0.78, tn + ( n2 - 0.5 ) * 0.3 ) * smoothstep( 40.0, 130.0, p.y ) * ( 0.35 + scr ) + high * 0.75 + flow * 0.6 * smoothstep( 0.18, 0.5, tn ), 0.0, 1.0 );
	float snowy = smoothstep( 0.0, 95.0, p.y - 395.0 + ( n2 - 0.5 ) * 210.0 + N.z * 60.0 ) * smoothstep( 1.25, 0.62, tn + ( n1 - 0.5 ) * 0.5 );
	float wet = mask.a, woods = 0.0;
	#ifdef TERRAIN_FAR
		woods = smoothstep( 0.46, 0.60, b.r * 0.6 + a.b * 0.25 + c.b * 0.25 ) * smoothstep( 215.0, 150.0, p.y + ( n2 - 0.5 ) * 60.0 ) * smoothstep( 2.0, 9.0, p.y ) * smoothstep( 1.35, 0.9, tn );
	#else
		vec4 turf = texture2D( tWoods, ( p.xz + 1024.0 ) / 2048.0 ); woods = turf.r; // g: trodden track, b: damp, a: rank pale grass
	#endif
	float cover = woods; woods = smoothstep( 0.25, 0.75, woods + ( n1 - 0.5 ) * 0.7 );
	float w[8]; w[4] = wC; w[5] = wS; float rest = ( 1.0 - wC ) * ( 1.0 - wS );
	float mud = clamp( smoothstep( 0.55, 1.0, wet + ( n1 - 0.5 ) * 0.7 ) + mask.b * smoothstep( 0.62, 0.86, n1 - 0.10 + 0.30 * smoothstep( 8.0, 2.5, da ) + 0.25 * wet ) * 0.85, 0.0, 1.0 ) * smoothstep( 1.3, 0.5, tn );
	mud = max( mud, smoothstep( 0.26, 0.50, tn + ( n1 - 0.5 ) * 0.25 ) * smoothstep( 3.4, 1.6, p.y - WLEVEL + ( n1 - 0.5 ) * 1.2 ) ); // raw earth where the bank has been cut
	// Worn and stony patches 5 to 30 m across in open turf. The grass thins by the same rule (see bareAt).
	float bare = smoothstep( 0.56, 0.76, a.b * 0.6 + f.a * 0.4 + ( b.r - 0.5 ) * 0.3 ) * ( 1.0 - woods ) * ( 1.0 - mud ) * smoothstep( 1.0, 0.5, tn ), grit = bare * smoothstep( 0.48, 0.66, f.b * 0.6 + a.r * 0.4 ); 
		#if TERRAIN_LAYERS == 2
			bare *= 0.55;
		#endif
		#if TERRAIN_LAYERS > 2 && ! defined( TERRAIN_FAR )
			turf.ba *= 1.0 - woods; turf.a = smoothstep( 0.30, 0.62, turf.a + ( a.g - 0.5 ) * 0.5 + ( f.r - 0.5 ) * 0.3 ); wet = max( wet, turf.b * turf.b * 0.9 ); bare *= 1.0 - 0.7 * turf.b;
			{ float lt = smoothstep( 0.03, 0.22, cover ); woods = max( woods, lt * max( bare, 0.85 * smoothstep( 0.14, 0.44, cover + ( n1 - 0.5 ) * 0.5 ) ) ); bare *= 1.0 - lt; grit *= 1.0 - lt; } // where turf wears thin near trees lie needles and dead leaves, not dry soil
			mud = max( mud, 0.92 * smoothstep( 0.30, 0.68, turf.g + ( f.g - 0.5 ) * 0.7 + ( a.b - 0.5 ) * 0.3 ) );
			mud = max( mud, 0.9 * smoothstep( 0.80, 1.0, turf.b + ( f.b - 0.5 ) * 0.5 ) );
		#endif
		#if TERRAIN_LAYERS == 1
			bare *= 0.30; grit = 0.0; // one scan per pixel cannot blend stones into turf: worn spots only turn a little browner
		#endif
		mud = max( mud, bare * 0.8 );
	w[2] = rest * mud; w[1] = rest * ( 1.0 - mud ) * woods; w[0] = rest * ( 1.0 - mud ) * ( 1.0 - woods ); w[7] = 0.0; w[3] = 0.0; w[6] = 0.0; w[5] += w[2] * grit * 0.75; w[2] *= 1.0 - grit * 0.75;
	float bed = mask.g * max( up, 0.35 * smoothstep( 0.4, 0.7, n1 ) );
	#if TERRAIN_LAYERS > 2 && ! defined( TERRAIN_FAR )
		float rise = p.y - WLEVEL + ( f.r - 0.5 ) * 0.40; bed = max( bed, 0.9 * mask.a * smoothstep( 0.55, 0.15, rise ) * smoothstep( -0.60, -0.15, rise ) * smoothstep( 0.30, 0.55, a.r * 0.5 + f.g * 0.5 ) ); // washed pebbles along the waterline
		vec4 gr = ns( p.xz / 1.9 );
	#endif
	for ( int i = 0; i < 6; i ++ ) w[ i ] *= 1.0 - bed; w[7] = bed;
	// Roads: two worn wheel tracks with a grassy crown between them, broken up along the way.
	float road = mask.r * ( 1.0 - bed ), rut = 0.0;
	#if TERRAIN_LAYERS > 2 && ! defined( TERRAIN_FAR )
		road *= smoothstep( 0.18, 0.62, road + ( gr.b * 0.6 + f.b * 0.4 - 0.5 ) * 0.75 ); // turf frays into the edge
	#endif
	 float wob = ds + ( a.a - 0.5 ) * 0.7;
	if ( road > 0.004 ) { float edge = max( smoothstep( 3.0, 1.5, da + ( n1 - 0.5 ) * 2.6 ), smoothstep( 4.0, 5.5, da ) * smoothstep( 0.05, 0.5, mask.r + ( n1 - 0.5 ) * 0.7 ) ); road = min( 1.0, road * 2.0 ) * edge; float q = ( abs( wob ) - 0.80 ) / 0.26; rut = exp( - q * q ) * road * ( 0.25 + 0.4 * smoothstep( 0.3, 0.6, a.g ) ); float crown = smoothstep( 0.5, 0.15, abs( wob ) ) * smoothstep( 0.42, 0.62, b.a * 0.4 + a.b * 0.6 ) * ( 1.0 - mask.b * 0.8 ); road *= 1.0 - 0.85 * crown; }
	for ( int i = 0; i < 8; i ++ ) w[ i ] *= 1.0 - road; float muddy = clamp( rut * 0.8 + wet * 0.5, 0.0, 0.85 );
		#if TERRAIN_LAYERS > 2 && ! defined( TERRAIN_FAR )
			muddy *= 0.35 + 0.65 * smoothstep( 0.38, 0.62, f.b * 0.55 + gr.r * 0.45 ); // gravel comes through the mud where feet have worn it
		#endif
	 w[3] = road * ( 1.0 - muddy ); w[2] += road * muddy;
	for ( int i = 0; i < 8; i ++ ) w[ i ] *= 1.0 - snowy; w[6] = snowy;
	#ifndef TERRAIN_FAR
		bk *= min( 1.0, ( w[4] + w[5] + w[6] ) * 1.15 ); if ( bk > 0.0 ) pk = painted( p, N, dist, pd );
		if ( bk >= 1.0 ) { gN = normalize( N + pd * 0.8 ); gAO = g0.z; gRough = 0.94; gDry = 0.6; gPud = 0.0; gAlb = pk; return; }
	#endif
	#if TERRAIN_LAYERS == 1
		// One scan per pixel gives the grain, the mean colours of all the ground types here give the hue, so no border shows where the scan changes.
		vec4 broad = c.brga; float straw = smoothstep( 0.35, 0.72, c.r * 0.5 + b.b * 0.5 ), g1 = 0.75 + 0.5 * n1;
			const vec3 TURF = vec3( 0.0660, 0.0930, 0.0235 ); // the mean colour of the clumps that stand on it (see grass.js of this tier)
		vec3 tb = mix( vec3( 1.0 ), mix( vec3( 1.12, 0.96, 0.76 ), vec3( 0.62, 0.74, 0.62 ), smoothstep( 0.42, 0.58, broad.r ) ), smoothstep( 0.12, 0.34, abs( broad.r - 0.5 ) ) ) * ( 0.78 + 0.44 * broad.b );
		vec3 blend = ( w[0] * TURF * mix( vec3( 0.80, 0.94, 0.76 ), vec3( 1.24, 1.07, 0.94 ), straw ) * ( 0.72 + 0.56 * n2 ) * mix( vec3( 0.74, 0.88, 0.80 ), vec3( 1.20, 1.09, 0.92 ), smoothstep( 0.36, 0.64, a.g ) ) + w[1] * vec3( 0.0470, 0.0560, 0.0180 ) * g1
			+ ( w[4] * MEAN[4] + w[5] * MEAN[5] ) * mix( vec3( 1.10, 0.99, 0.88 ), vec3( 0.86, 0.93, 1.0 ), smoothstep( 0.35, 0.65, c.g * 0.4 + b.a * 0.6 ) ) * ( 0.62 + 0.76 * n2 ) ) * tb + ( w[2] * MEAN[2] + w[3] * MEAN[3] + w[7] * MEAN[7] ) * g1 + w[6] * MEAN[6];
		float soil = 1.0 - clamp( w[0] + w[1], 0.0, 1.0 ); w[3] += w[2] * road; // wheel tracks keep the grain of the road they are pressed into
	#endif
	// Heaviest layers only, blended by scanned height so stones stand out of mud and grass creeps over gravel.
	float lod = max( 0.0, log2( max( dist, 1.0 ) / 16.0 ) / 2.3219 ), top = 0.0, sum = 0.0;
	#if TERRAIN_LAYERS > 1
		vec2 bend = ( b.rb - 0.5 ) * 7.0; // tile rows wander by a tile or so, so none lines up with the next
	#else
		const vec2 bend = vec2( 0.0 );
	#endif
	vec4 C[ TERRAIN_LAYERS ]; vec3 D[ TERRAIN_LAYERS ]; float W[ TERRAIN_LAYERS ], R[ TERRAIN_LAYERS ]; int id[ TERRAIN_LAYERS ];
	for ( int s = 0; s < TERRAIN_LAYERS; s ++ ) {
		int m = 0; float best = -1.0; for ( int i = 0; i < 8; i ++ ) if ( w[ i ] > best ) { best = w[ i ]; m = i; } w[ m ] = -2.0; id[ s ] = m; W[ s ] = 0.0; C[ s ] = vec4( 0.0 ); D[ s ] = vec3( 0.0 ); R[ s ] = 1.0;
		if ( best < 0.02 ) continue; vec4 cc; vec2 nn; float rr;
		if ( m == 4 ) {
			vec3 t = pow( abs( N ), vec3( TERRAIN_LAYERS > 2 ? 4.0 : 9.0 ) ); t /= t.x + t.y + t.z; t = max( t - 0.12, 0.0 ); t /= t.x + t.y + t.z; R[ s ] = 0.0; vec3 px = dFdx( p ), py = dFdy( p ); float big = 0.9 * smoothstep( 420.0, 160.0, dist );
			if ( t.x > 0.0 ) { planar( vec2( p.z, - p.y ), vec2( px.z, - px.y ), vec2( py.z, - py.y ), m, lod, cc, nn, rr );
				#if TERRAIN_LAYERS > 2
					if ( big > 0.0 ) blocks( vec2( p.z, - p.y ), vec2( px.z, - px.y ), vec2( py.z, - py.y ), big, cc, nn );
				#endif
				 C[ s ] += cc * t.x; D[ s ] += vec3( 0.0, - nn.y, nn.x ) * t.x; R[ s ] += rr * t.x; }
			if ( t.z > 0.0 ) { planar( vec2( p.x, - p.y ), vec2( px.x, - px.y ), vec2( py.x, - py.y ), m, lod, cc, nn, rr );
				#if TERRAIN_LAYERS > 2
					if ( big > 0.0 ) blocks( vec2( p.x, - p.y ), vec2( px.x, - px.y ), vec2( py.x, - py.y ), big, cc, nn );
				#endif
				 C[ s ] += cc * t.z; D[ s ] += vec3( nn.x, - nn.y, 0.0 ) * t.z; R[ s ] += rr * t.z; }
			if ( t.y > 0.0 ) { planar( p.xz, dx, dy, m, lod, cc, nn, rr ); C[ s ] += cc * t.y; D[ s ] += vec3( nn.x, 0.0, nn.y ) * t.y; R[ s ] += rr * t.y; }
		} else { planar( p.xz + bend, dx, dy, m, lod, cc, nn, rr ); C[ s ] = cc; D[ s ] = vec3( nn.x, 0.0, nn.y ); R[ s ] = rr; }
		W[ s ] = best * exp2( C[ s ].a * 5.0 ); top = max( top, W[ s ] );
	}
	#if TERRAIN_LAYERS == 1
		vec3 alb = blend * min( C[ 0 ].rgb / MEAN[ id[ 0 ] ], vec3( 3.0 ) ), d = D[ 0 ] * ( id[ 0 ] == 4 ? 1.25 : 1.0 ); float rough = R[ 0 ], hgt = C[ 0 ].a;
	#else
	vec4 broad = ns( p.xz / 97.0 + 0.13 ); // bracken, damp and bare patches 20 to 100 m across
	vec3 alb = vec3( 0.0 ), d = vec3( 0.0 ); float rough = 0.0, hgt = 0.0, straw = smoothstep( 0.35, 0.72, c.r * 0.5 + b.b * 0.5 );
	for ( int s = 0; s < TERRAIN_LAYERS; s ++ ) {
		float v = max( W[ s ] - 0.45 * top, 0.0 ); if ( v <= 0.0 ) continue; int m = id[ s ]; vec3 q = C[ s ].rgb;
			#if TERRAIN_LAYERS > 2
				if ( m == 3 || m == 2 ) D[ s ] *= 1.0 + 0.7 * smoothstep( 22.0, 6.0, dist );
			#endif
	
		// Macro colour: straw against green on the grass, iron staining and lichen on rock.
		if ( m == 0 ) q *= mix( vec3( 0.82, 0.92, 0.74 ), vec3( 1.42, 1.13, 1.05 ), straw ) * ( 0.72 + 0.56 * n2 ); else if ( m == 4 || m == 5 ) { q *= mix( vec3( 1.10, 0.99, 0.88 ), vec3( 0.86, 0.93, 1.0 ), smoothstep( 0.35, 0.65, c.g * 0.4 + b.a * 0.6 ) ) * ( 0.62 + 0.76 * n2 ); q = mix( q, q * vec3( 0.72, 0.86, 0.48 ), smoothstep( 0.5, 0.75, a.b ) * smoothstep( 1.6, 0.7, tn ) * ( 1.0 - high ) ); } else if ( m == 1 ) q = mix( q, q * vec3( 0.96, 1.30, 0.70 ), smoothstep( 0.42, 0.66, f.r * 0.5 + a.g * 0.5 ) ) * ( 0.75 + 0.5 * n1 ); else if ( m == 2 ) q *= vec3( 1.12, 1.08, 1.02 ) * ( 0.75 + 0.5 * n1 ); else if ( m != 6 ) q *= 0.75 + 0.5 * n1;
		#if TERRAIN_LAYERS > 2 && ! defined( TERRAIN_FAR )
			if ( m == 0 ) q *= mix( vec3( 1.0 ), mix( vec3( 1.26, 1.14, 0.96 ), vec3( 1.92, 1.36, 0.86 ), smoothstep( 14.0, 55.0, dist ) ), turf.a ) * mix( vec3( 1.0 ), vec3( 0.58, 0.80, 0.62 ), turf.b );
		#endif
		#if TERRAIN_LAYERS == 2
			if ( m == 0 ) q *= vec3( 1.02, 1.26, 0.90 );
		#endif
		if ( m == 0 ) q *= mix( vec3( 1.0 ), vec3( 0.82, 1.075, 0.86 ), smoothstep( 60.0, 130.0, dist ) ); // the colour the grass cards fade out at
		if ( m != 6 && m != 2 && m != 3 ) q *= mix( vec3( 1.0 ), mix( vec3( 1.12, 0.96, 0.76 ), vec3( 0.62, 0.74, 0.62 ), smoothstep( 0.42, 0.58, broad.r ) ), smoothstep( 0.12, 0.34, abs( broad.r - 0.5 ) ) ) * ( 0.78 + 0.44 * broad.b );
		alb += q * v; d += D[ s ] * v * ( m == 4 ? 1.25 : m == 6 ? 0.5 : 1.0 ); rough += R[ s ] * v; hgt += C[ s ].a * v; sum += v;
	}
	alb /= sum; d /= sum; rough /= sum; hgt /= sum;
	#endif
	#if TERRAIN_LAYERS > 2 && ! defined( TERRAIN_FAR )
		vec2 headW = fwidth( p.xz * 8.0 ); float headPx = max( headW.x, headW.y ); // cells of one flower head per pixel: beyond one they would beat into a grid, and their mean stands in
		// Flowers in drifts, by the rule that strews them over the grass cards (see grass.js), so that a meadow keeps its colour far off.
		{ float open = smoothstep( 9.0, 34.0, dist ) * rest * ( 1.0 - woods ) * ( 1.0 - mud ) * ( 1.0 - snowy ) * ( 1.0 - road ) * ( 1.0 - high ); if ( open > 0.01 ) { vec4 fl = ns( p.xz / 67.0 + 0.82 ); float fleck = mix( 0.25 + 1.5 * smoothstep( 0.38, 0.66, gr.g * 0.5 + f.b * 0.5 ), 0.20 + 1.1 * smoothstep( 0.35, 0.70, ns( p.xz / 23.0 + 0.4 ).a ), smoothstep( 40.0, 110.0, dist ) ); // the scan's own spots repeat, which shows far off
			vec3 bl = vec3( smoothstep( 0.52, 0.70, fl.r ), smoothstep( 0.56, 0.72, fl.g ), smoothstep( 0.55, 0.70, fl.b ) ) * vec3( 0.40, 0.24, 0.50 ) * open * fleck * mix( 1.0, 0.36, smoothstep( 60.0, 190.0, dist ) );
			// Near enough to tell them apart they are single heads with green between them, not a coat of paint.
			float apart = smoothstep( 0.9, 0.4, headPx ); bl *= mix( 1.0, mix( 0.24, 1.0, apart ), smoothstep( 130.0, 50.0, dist ) ); if ( apart > 0.0 && bl.x + bl.y + bl.z > 0.01 ) { vec2 q = p.xz * 8.0, qi = floor( q ), qr = fract( sin( vec2( dot( qi, vec2( 12.9898, 78.233 ) ), dot( qi, vec2( 39.35, 11.13 ) ) ) ) * 43758.5453 ), qf = fract( q ) - 0.5 - ( qr - 0.5 ) * 0.5; bl *= mix( 1.0, step( qr.x, 0.46 ) * smoothstep( 0.10, 0.045, dot( qf, qf ) ) * ( 1.1 + 0.9 * qr.y ), apart ); }
			 alb = mix( alb, vec3( 0.42, 0.29, 0.030 ), bl.x ); alb = mix( alb, vec3( 0.40, 0.40, 0.33 ), bl.y ); alb = mix( alb, vec3( 0.34, 0.15, 0.30 ), bl.z * 0.75 ); } }
	#endif
	#if TERRAIN_LAYERS > 2
		// Blade-and-grit detail underfoot, finer than the scans resolve.
		float nearby = smoothstep( 16.0, 3.0, dist ) * ( id[ 0 ] == 4 ? 0.0 : 1.0 ); if ( nearby > 0.0 ) { mat2 R = ROT * 1.47; vec3 u = vec3( R * p.xz, float( id[ 0 ] ) ); float dh = textureGrad( tC, u, R * dx, R * dy ).a; vec2 dn = ( textureGrad( tN, u, R * dx, R * dy ).xy * 2.0 - 1.0 ) * vec2( 1.0, -1.0 ) * ROT; alb *= mix( 1.0, 0.42 + 1.16 * dh, nearby * 0.85 ); d.xz += dn * nearby * 0.75; }
	#endif
	#ifdef TERRAIN_CANOPY
		// Woods seen from afar: crowns read as dark, lumpy pile on every slope that would carry fir.
		float cz = smoothstep( 0.30, 0.62, cover + ( n1 - 0.5 ) * 0.35 ) * smoothstep( 70.0, 300.0, dist );
		if ( cz > 0.0 ) { vec4 t1 = ns( p.xz / 97.0 ), t2 = ns( p.xz / 97.0 + vec2( 0.012, 0.0 ) ), t3 = ns( p.xz / 97.0 + vec2( 0.0, 0.012 ) ); float lump = t1.a; alb = mix( alb, mix( vec3( 0.010, 0.016, 0.008 ), vec3( 0.036, 0.047, 0.018 ), lump ) * ( 0.8 + 0.5 * n2 ), cz ); d = mix( d, vec3( t1.a - t2.a, 0.0, t1.a - t3.a ) * 3.2, cz ); rough = mix( rough, 0.95, cz ); }
	#endif
	float tide = mask.a * smoothstep( 0.45, 0.05, abs( under + uTide.w ) ); alb *= 1.0 + uTide.rgb * tide; rough = mix( rough, uTideR + 0.04, tide * 0.6 );
	float w2 = clamp( max( wet, rut * 0.45 ) + uWet * 0.7, 0.0, 1.0 ), soak = w2 * smoothstep( 1.1, 0.3, tn ); alb *= mix( 1.0, 0.52, soak ); 
	// Turf, litter and dry soil scatter light in every direction; only the mud band, puddles and rain give a sheen.
	#if TERRAIN_LAYERS == 1
		gTurf = 1.0 - soil; float gloss = max( max( tide, uWet * 0.35 * soil ), smoothstep( 0.0, 0.3, snowy ) ); // wet turf goes dark, like the clumps on it, and mirrors nothing
	#else
		float gloss = max( max( tide, uWet * 0.8 ), smoothstep( 0.0, 0.3, snowy ) );
	#endif
 gDry = ( 1.0 - gloss ) * ( 1.0 - 0.6 * clamp( wC + wS, 0.0, 1.0 ) ); rough = mix( rough, max( rough, 0.94 ), gDry ); rough = mix( rough, rough * 0.72, tide * soak );
	// Standing water where wheels and hooves have pressed the ground down.
	// It lies only where the ground is lower than the local water table, so its edge follows ruts, hoofmarks and stones.
	#if TERRAIN_LAYERS == 1
		float fine = f.r * 0.55 + f.b * 0.45;
	#else
		float fine = f.r * 0.45 + ns( p.xz / 1.9 ).g * 0.55;
	#endif
	#if TERRAIN_LAYERS > 2 && ! defined( TERRAIN_FAR )
		// Trodden earth: scuffed pale crests, dark packed hollows, a few centimetres of unevenness.
		if ( road > 0.05 ) { float near1 = smoothstep( 45.0, 20.0, dist ); alb *= mix( 1.0, 0.62 + 0.72 * ( gr.g * 0.6 + f.a * 0.4 ), road * 0.9 ); if ( near1 > 0.0 ) { vec2 e = vec2( 0.05, 0.0 ); d.xz -= vec2( ns( p.xz / 1.9 + e ).g - gr.g, ns( p.xz / 1.9 + e.yx ).g - gr.g ) * 1.1 * road * near1; } }
		if ( wC > 0.05 ) { float seep = smoothstep( 0.56, 0.78, ns( vec2( ( p.x + p.z ) / 11.0, p.y / 85.0 ) ).r ) * wC; alb *= 1.0 - 0.45 * seep; rough = mix( rough, 0.62, seep * 0.7 ); }
	#endif
	#if TERRAIN_LAYERS == 1
			w2 *= 0.3 + 0.7 * soil;
		#endif
		float spot = ( smoothstep( 0.55, 0.9, w2 ) * smoothstep( 0.62, 0.74, a.g ) * smoothstep( 0.10, 0.02, tn ) * ( 0.35 + uWet ) + mask.b * 0.6 * smoothstep( 0.68, 0.78, a.r ) * road ) - hgt * 0.42 - ( fine - 0.5 ) * 0.95 - 0.04;
	if ( relOn > 0.0 ) spot = max( spot, mix( -1.0, ( relLevel + uWet * 0.05 - rel ) * 14.0 + 0.25 - hgt * 0.22, relOn ) );
	float margin = smoothstep( -0.55, 0.15, spot ), pud = smoothstep( 0.20, 0.30, spot );
	#if TERRAIN_LAYERS > 1
		pud = smoothstep( 0.20, 0.30 + 0.35 * uWet, spot ); // rain lays a film that thins out at the rim
	#endif
	alb *= mix( 1.0, 0.48, margin ); rough = mix( rough, 0.55, margin * margin * 0.8 ); alb = mix( alb, vec3( 0.016, 0.012, 0.008 ), pud * 0.9 ); rough = mix( rough, 0.05, pud ); d *= 1.0 - 0.93 * pud; gPud = pud; gShade *= relShade;
	#if TERRAIN_LAYERS > 1
		gMir = mix( 0.36, 0.12, smoothstep( 4.0, 26.0, dist ) * smoothstep( 0.42, 0.10, ( cameraPosition.y - p.y ) / max( dist, 0.1 ) ) ); // seen flat from afar a puddle mirrors banks and trees, not open sky
	#endif
	d.xz -= relN * 0.95 * ( 1.0 - pud );
	d *= smoothstep( 3500.0, 900.0, dist ) * 0.6 + 0.4; alb = mix( alb, pk, bk ); d = mix( d, pd * 0.7, bk );
	gN = normalize( N + d * 0.95 ); gAO = g0.z * mix( 0.62, 1.0, smoothstep( 0.0, 0.55, hgt ) ); gRough = clamp( max( rough, 0.46 * ( 1.0 - pud ) ), 0.05, 1.0 ); gDry *= 1.0 - pud; gAlb = alb;
	#ifndef TERRAIN_FAR
		// Light falls off through the water column before it reaches the bed.
		float depth = max( 0.0, under ) * mask.g; gSub = smoothstep( 0.3, 1.0, mask.g ); gAlb *= exp( - depth * vec3( 0.55, 0.42, 0.62 ) );
	#endif
}`;

function noiseTexture(THREE) { // Tileable fractal noise, four independent channels stretched to the full range
  const S = 256, out = new Uint8Array(S * S * 4), f = new Float32Array(S * S); let seed = 19; const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) {
    f.fill(0);
    for (let o = 0, n = 4, a = 1; o < 6; o++, n *= 2, a *= 0.55) {
      const ang = Float32Array.from({ length: n * n }, () => rnd() * 6.2831853), g = (i, j, x, y) => { const r = ang[(j % n) * n + i % n]; return Math.cos(r) * x + Math.sin(r) * y; };
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S * n, Y = y / S * n, i = X | 0, j = Y | 0, u = X - i, v = Y - j, su = u * u * u * (u * (u * 6 - 15) + 10), sv = v * v * v * (v * (v * 6 - 15) + 10), p = g(i, j, u, v), q = g(i + 1, j, u - 1, v), r = g(i, j + 1, u, v - 1), s = g(i + 1, j + 1, u - 1, v - 1); f[y * S + x] += a * (p + (q - p) * su + (r - p + (p - q - r + s) * su) * sv); }
    }
    const s = Float32Array.from(f).sort(), lo = s[S * S * 0.01 | 0], hi = s[S * S * 0.99 | 0]; for (let k = 0; k < S * S; k++) out[k * 4 + c] = Math.max(0, Math.min(255, (f[k] - lo) / (hi - lo) * 255));
  }
  const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// A scan's height carries one broad hill per tile. Repeated, it draws rows across open ground, so everything wider than an eighth
// of the tile is taken out and the fine relief that remains is brought back to the same strength.
function level(h, S) {
  const B = 8, q = S / B, m = new Float32Array(B * B), n = S * S; let mean = 0, v0 = 0, v1 = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) m[(y / q | 0) * B + (x / q | 0)] += h[(y * S + x) * 4]; for (let k = 0; k < B * B; k++) mean += (m[k] /= q * q) / (B * B);
  const d = new Float32Array(n);
  for (let y = 0; y < S; y++) { const fy = y / q - 0.5, j = Math.floor(fy), v = fy - j, r = ((j + B) % B) * B, t = ((j + 1) % B) * B; for (let x = 0; x < S; x++) { const fx = x / q - 0.5, i = Math.floor(fx), u = fx - i, a = (i + B) % B, b = (i + 1) % B, c = h[(y * S + x) * 4], e = c - ((m[r + a] * (1 - u) + m[r + b] * u) * (1 - v) + (m[t + a] * (1 - u) + m[t + b] * u) * v); d[y * S + x] = e; v0 += (c - mean) ** 2; v1 += e * e; } }
  const gain = Math.min(1.7, Math.sqrt(v0 / Math.max(1, v1))); for (let k = 0; k < n; k++) h[k * 4] = Math.max(0, Math.min(255, mean + d[k] * gain));
}

// Loose stones on road shoulders and along waterlines, laid out by position and refilled as the camera moves between 12 m cells.
function createStones(ctx, shared, low) {
  const { THREE, ground } = ctx, C = 12, R = low ? 2 : 4, PER = low ? 14 : 60, CAP = low ? 220 : 2600, g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, rnd = (a, b, c) => { let q = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2246822519); q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.86 + 0.13 * Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7) + 0.09 * Math.sin(y * 5.3 + x * 4.1), c = v => Math.max(-0.72, Math.min(0.74, v)); P.setXYZ(i, c(x * k), c(y * k) * 0.68, c(z * k)); } g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9 }); m.name = 'stones'; if (shared.tG) m.defines.TW_FLAT = 1; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared.tG ? { tG: shared.tG, uBase: shared.uBase, uAxis: shared.uAxis } : { tC: shared.tC, tN: shared.tN }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSP; varying vec3 vSN; varying float vTone; varying float vWetS; attribute float aWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 sw = instanceMatrix * vec4( position, 1.0 ); vSP = sw.xyz; vSN = normalize( mat3( instanceMatrix ) * normal ); vTone = fract( dot( instanceMatrix[3].xz, vec2( 3.17, 5.71 ) ) ); vWetS = smoothstep( aWet + 0.14, aWet + 0.02, sw.y );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; ' + (shared.tG ? 'uniform sampler2DArray tG; uniform mediump vec4 uBase[ 8 ], uAxis[ 8 ];' : 'uniform sampler2DArray tC;') + ' varying vec3 vSP; varying vec3 vSN; varying float vTone; varying float vWetS;')
      .replace('#include <map_fragment>', shared.tG ? 'float st = texture( tG, vec3( vSP.xz * 0.9 + vSP.y, 4.0 ) ).r; diffuseColor.rgb = vec3( 0.1326, 0.1290, 0.1195 ) * ( uBase[ 4 ].rgb + uAxis[ 4 ].rgb * st ) * mix( vec3( 0.62, 0.60, 0.56 ), vec3( 1.25, 1.18, 1.05 ), vTone ) * mix( 1.0, 0.42, vWetS );' : 'vec3 sb = pow( abs( normalize( vSN ) ), vec3( 4.0 ) ); sb /= sb.x + sb.y + sb.z; vec3 st = texture( tC, vec3( vSP.xz * 0.9, 4.0 ) ).rgb * sb.y + texture( tC, vec3( vSP.zy * 0.9, 4.0 ) ).rgb * sb.x + texture( tC, vec3( vSP.xy * 0.9, 4.0 ) ).rgb * sb.z; diffuseColor.rgb = st * mix( vec3( 0.62, 0.60, 0.56 ), vec3( 1.25, 1.18, 1.05 ), vTone ) * mix( 1.0, 0.42, vWetS );').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.92, 0.38, vWetS );'); };
  const mesh = new THREE.InstancedMesh(g, m, CAP), wet = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1); g.setAttribute('aWet', wet); mesh.name = 'stones'; mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = !low; mesh.userData.shadowCascades = 2; ctx.scene.add(mesh);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(); let ci = NaN, cj = NaN, close = 0;
  // Row by row; with shadows, the tiles round the camera first, so that the nearest cascade draws only those.
  const tiles = []; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) tiles.push([i, j, (Math.max(Math.abs(i), Math.abs(j)) - 1) * C < 12]); if (!low) { tiles.sort((a, b) => b[2] - a[2]); let all = 0; mesh.onBeforeShadow = (r, o, c, sc) => { all = mesh.count; if (sc.right < 20) mesh.count = close; }; mesh.onAfterShadow = () => { mesh.count = all; }; }
  const nd = shared.tNoise.value.image.data, tap = (x, z, c) => nd[(((z * 256) & 255) * 256 + ((x * 256) & 255)) * 4 + c] / 255, bareAt = (x, z) => tap(x / 41, z / 41, 2) * 0.6 + tap(x / 7.3, z / 7.3, 3) * 0.4 + (tap(x / 233 + 0.31, z / 233 + 0.31, 0) - 0.5) * 0.3; // the shader's bare-patch rule
  return (cx, cz) => {
    const i0 = Math.floor(cx / C), j0 = Math.floor(cz / C); if (i0 === ci && j0 === cj) return; ci = i0; cj = j0; close = 0; let n = 0;
    for (const [dx, dz, inner] of tiles) for (let k = 0, i = i0 + dx, j = j0 + dz; k < PER && n < CAP; k++) {
      const x = (i + rnd(i, j, k * 5)) * C, z = (j + rnd(i, j, k * 5 + 1)) * C, r = rnd(i, j, k * 5 + 2), y = ground.heightAt(x, z), road = ground.roadAt(x, z), lvl = ctx.waterHeightAt?.(x, z) ?? null, near = lvl ?? (ground.wetAt(x, z) > 0.5 && y < WATER_LEVEL + 0.7 ? WATER_LEVEL : null); let s = 0;
      if (road > 0.08 && (lvl === null || (!low && y > lvl + 0.12))) s = r < (road < 0.8 ? 0.75 : 0.22) ? 0.022 + 0.085 * rnd(i, j, k * 5 + 3) ** 3 : 0; else if (near !== null && Math.abs(y - near) < 0.6 && r < 0.85) s = 0.06 + 0.52 * rnd(i, j, k * 5 + 3) ** 4; else if (near === null && y < 170 && r < (ctx.lite ? 0.5 : 0.7) && bareAt(x, z) > (ctx.lite ? 0.63 : 0.60)) s = (ctx.lite ? 0.025 : 0.05) + (ctx.lite ? 0.16 : 0.34) * rnd(i, j, k * 5 + 3) ** 3; /* Smooth keeps the small stones the player prefers */ if (!s) continue;
      q.setFromEuler(e.set(0.35 * (r - 0.5), r * 40, 0.3 * (rnd(i, j, k + 900) - 0.5))); mesh.setMatrixAt(n, M.compose(v.set(x, y + s * 0.12, z), q, sc.set(s * (0.8 + 0.6 * rnd(i, j, k + 700)), s, s))); wet.array[n++] = near ?? -99; if (inner) close = n; }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = wet.needsUpdate = true;
  };
}

// Woods beyond the play area: single firs on the valley floor and the foothills, too far off to be more than an outline.
function createFarWoods(ctx, heightAt, low) {
  const { THREE } = ctx, SIDES = low ? 5 : 7, TIERS_ = low ? 2 : 3, MAX = low ? 400 : 3400, P = [], C = [], I = [], rnd = (a, b) => { let q = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  for (let t = 0; t < TIERS_; t++) { const y0 = 0.06 + t * 0.80 / TIERS_, y1 = t === TIERS_ - 1 ? 1 : y0 + 1.15 / TIERS_, r = 0.21 * (1 - t / TIERS_ * 0.72), o = P.length / 3; P.push(0.02 * (t % 2 ? 1 : -1), y1, 0); C.push(1.25, 1.25, 1.2); for (let i = 0; i < SIDES; i++) { const a = (i + t * 0.4) / SIDES * 6.2832, q = r * (0.72 + 0.5 * rnd(i, t + 7)); P.push(Math.cos(a) * q, y0 - 0.05 * rnd(i, t + 40), Math.sin(a) * q); C.push(0.55, 0.55, 0.6); I.push(o, o + 1 + (i + 1) % SIDES, o + 1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), MAX), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(); mesh.material.name = mesh.name = 'far-woods'; let n = 0;
  for (let k = 0; k < 60000 && n < MAX; k++) { // stands of a few dozen, thinning out with distance, most of them in the open south
    const x = (rnd(k >> 5, 1) - 0.5) * 4600 + (rnd(k, 2) + rnd(k, 12) - 1) * 190, z = -500 + 2900 * rnd(k >> 5, 3) + (rnd(k, 4) + rnd(k, 14) - 1) * 120, o = Math.max(Math.abs(x), Math.abs(z)) - HALF; if (o < 120 || o > 1500 || rnd(k >> 5, 5) < o / 2600) continue;
    const y = heightAt(x, z); if (y < 2.0 || y > 190 || Math.hypot(heightAt(x + 8, z) - y, heightAt(x, z + 8) - y) > 7) continue; const t = (9 + 9 * rnd(k, 6)) * (1 + o / 6000);
    mesh.setMatrixAt(n, M.compose(v.set(x, y - 0.4, z), q.setFromAxisAngle(up, rnd(k, 7) * 6.28), s.set(t * (0.85 + 0.4 * rnd(k, 8)), t, t))); mesh.setColorAt(n++, c.setRGB(0.026, 0.040, 0.017).multiplyScalar(0.7 + 0.7 * rnd(k, 9)));
  }
  mesh.count = n; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; ctx.scene.add(mesh);
}

// Turf for the one-scan tier: tufts of single blades seen from above, in the tones of the clumps that stand on it. Colour, height and slope
// come from the same strokes, and the mean colour is that of the scan it replaces, because the shader divides by it.
function paintTurf(C, N, S) {
  const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d', { willReadFrequently: true }), mean = [0.0586, 0.0649, 0.0245], lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, enc = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); let q = 4177; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; };
  g.fillStyle = 'rgb(58,68,34)'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let k = 0; k < 1500; k++) { const x = r() * S, y = r() * S, a = r() * 6.283, late = k / 1500, lean = r() * 0.9; for (let i = 0; i < 9; i++) { const b = a + (r() - 0.5) * (1.5 + 3 * lean), l = 9 + 22 * r(), t = 52 + 62 * late + 34 * r(), dry = r() < 0.10 ? 1 : 0, bx = Math.cos(b) * l, by = Math.sin(b) * l, cx = bx * 0.5 - by * 0.16, cy = by * 0.5 + bx * 0.16; g.lineWidth = 1.2 + 1.7 * r();
    g.strokeStyle = dry ? `rgb(${t * 1.25 | 0},${t * 1.13 | 0},${t * 0.62 | 0})` : `rgb(${t * (0.74 + 0.16 * r()) | 0},${t * 1.04 | 0},${t * 0.44 | 0})`; for (const ox of x < 34 ? [0, S] : x > S - 34 ? [0, -S] : [0]) for (const oy of y < 34 ? [0, S] : y > S - 34 ? [0, -S] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + cx, y + oy + cy, x + ox + bx, y + oy + by); g.stroke(); } } }
  const d = g.getImageData(0, 0, S, S).data, L = Float32Array.from({ length: 256 }, (_, v) => lin(v)), m = [0, 0, 0], n = S * S; for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) m[i] += L[d[k * 4 + i]] / n;
  const T = [0, 1, 2].map(i => Uint8ClampedArray.from({ length: 256 }, (_, v) => enc(Math.min(1, L[v] * mean[i] / m[i]))));
  for (let y = 0, k = 0; y < S; y++) for (let x = 0; x < S; x++, k += 4) { const h = d[k + 1], hx = d[(y * S + (x + 1) % S) * 4 + 1], hy = d[(((y + 1) % S) * S + x) * 4 + 1]; for (let i = 0; i < 3; i++) C[k + i] = T[i][d[k + i]]; C[k + 3] = Math.min(255, h * 1.55); N[k] = Math.max(40, Math.min(215, 128 + (h - hx) * 0.8)); N[k + 1] = Math.max(40, Math.min(215, 128 - (h - hy) * 0.8)); N[k + 2] = 240; N[k + 3] = 255; }
}

export async function createTerrain(ctx) {
  const { THREE, ground, renderer } = ctx, low = ctx.quality === 'low', tier = TIERS[ctx.tier ?? ctx.quality] ?? TIERS.high, sfx = low ? '-low' : '', S = tier.tex, L = LAYERS.length;
  const buf = f => fetch(base + f).then(r => { if (!r.ok) throw new Error(`terrain ${f}: ${r.status}`); return r.arrayBuffer(); });
  const arrC = new Uint8Array(S * S * 4 * L), arrN = new Uint8Array(S * S * 4 * L);
  const layer = async (name, l) => { const [c, n, h] = await Promise.all(['c', 'n', 'h'].map(k => pixels(`${name}_${k}${sfx}.webp`, S))), o = l * S * S * 4; if (!ctx.lite && name !== 'cliff') level(h, S); for (let k = 0; k < S * S * 4; k += 4) c[k + 3] = h[k]; arrC.set(c, o); arrN.set(n, o); };
  const [aux, far16, surfB, farB, peakB, sunB] = await Promise.all([bitmap('aux.webp'), buf('far.u16'), bitmap(`surf${sfx}.webp`), bitmap('far.webp'), bitmap(`peaks${sfx}.webp`), bitmap('suntime.webp'), ...LAYERS.map((name, l) => ctx.lite && !l ? 0 : layer(name, l))]); if (ctx.lite) paintTurf(arrC, arrN, S); const scans = ctx.lite ? packScans(arrC, arrN, S, L) : null; // see smooth/ground.js
  const aniso = Math.min(low ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
  const array = (data, srgb) => { const t = new THREE.DataArrayTexture(data, S, S, L); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  const image = b => { const t = new THREE.Texture(b); t.flipY = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  const bytes = d => { const t = new THREE.DataTexture(d, GRID, GRID, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  const floats = (d, n) => { const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const farH = new Float32Array(FN * FN); { const u = new Uint16Array(far16); for (let k = 0; k < u.length; k++) farH[k] = u[k] / 25 - 40; }
  const nearH = floats(ground.height, GRID), wetness = { value: 0 }, uCam = { value: new THREE.Vector2() }, noise = noiseTexture(THREE);
  // The forest floor lies under the trees the vegetation plants, by the same rule.
  let forest = () => 0, turfs = null, paint = null; { const f = Object.values(import.meta.glob('./veg/biome.js'))[0]; if (f) try { const B = (await f()).createBiome(ground); forest = B.forest; if (tier.layers > 2) turfs = turfMap(B, HALF); else if (ctx.lite) paint = (await import('./smooth/paint.js')).paintMap(B, HALF); } catch (e) { console.warn('terrain: no biome', e); } }
  const WS = 512, wd = new Uint8Array(WS * WS); for (let j = 0; j < WS; j++) for (let i = 0; i < WS; i++) wd[j * WS + i] = 255 * forest(i * 4 + 2 - HALF, j * 4 + 2 - HALF);
  // Rank grass and wet meadow belong to open ground: glades and forest edges keep their short turf.
  if (turfs) { const R = 6, sum = new Float32Array((WS + 1) * (WS + 1)); for (let j = 0; j < WS; j++) for (let i = 0, a = 0; i < WS; i++) { a += wd[j * WS + i]; sum[(j + 1) * (WS + 1) + i + 1] = sum[j * (WS + 1) + i + 1] + a; }
    for (let j = 0; j < WS * 2; j++) for (let i = 0; i < WS * 2; i++) { const a = i >> 1, b = j >> 1, x0 = Math.max(0, a - R), x1 = Math.min(WS, a + R + 1), y0 = Math.max(0, b - R), y1 = Math.min(WS, b + R + 1), W1 = WS + 1, m = (sum[y1 * W1 + x1] - sum[y0 * W1 + x1] - sum[y1 * W1 + x0] + sum[y0 * W1 + x0]) / ((x1 - x0) * (y1 - y0) * 255), k = Math.max(0, 1 - Math.max(0, m - 0.05) / 0.16), q = (j * WS * 2 + i) * 4; turfs[q + 3] *= k; turfs[q + 2] *= 0.35 + 0.65 * k; } }
  if (turfs) { const W = WS * 2; for (let j = 0; j < W; j++) { const fy = Math.max(0, j / 2 - 0.25), y = Math.min(WS - 2, fy | 0), v = fy - y; for (let i = 0; i < W; i++) { const fx = Math.max(0, i / 2 - 0.25), x = Math.min(WS - 2, fx | 0), u = fx - x, p = y * WS + x; turfs[(j * W + i) * 4] = (wd[p] * (1 - u) + wd[p + 1] * u) * (1 - v) + (wd[p + WS] * (1 - u) + wd[p + WS + 1] * u) * v; } } }
  if (paint) for (let p = 0; p < wd.length; p++) paint[p * 4] = wd[p];
  const tWoods = paint ? new THREE.DataTexture(paint, WS, WS) : turfs ? new THREE.DataTexture(turfs, WS * 2, WS * 2) : new THREE.DataTexture(wd, WS, WS, THREE.RedFormat); tWoods.magFilter = THREE.LinearFilter; tWoods.minFilter = THREE.LinearMipmapLinearFilter; tWoods.generateMipmaps = true; tWoods.needsUpdate = true;
  const shared = { ...(scans ? { tG: { value: array(scans.data, false) }, uBase: { value: scans.base }, uAxis: { value: scans.axis } } : { tC: { value: array(arrC, true) }, tN: { value: array(arrN, false) } }), tMask: { value: bytes(ground.mask) }, tAux: { value: Object.assign(image(aux), { anisotropy: 1 }) }, tNoise: { value: noise }, tWoods: { value: tWoods }, uWet: wetness, uCam, tPeak: { value: Object.assign(image(peakB), { colorSpace: THREE.SRGBColorSpace }) }, tSun: { value: Object.assign(image(sunB), { anisotropy: 1 }) }, uDay: { value: 0.5 }, uTide: { value: new THREE.Vector4(-0.42, -0.42, -0.42, 0.18) }, uTideR: { value: 0.46 } };
  // The band along the water, by the season of the fen: dark and wet as it always was, darker and higher when the fen is up, and a pale crust of salt and dry mud when it has gone down. k runs from -1, lowest, to 1.
  const setTide = (v, k) => { const e = (a, b) => k < 0 ? a + (b - a) * -k : a - 0.2 * k; shared.uTide.value.set(e(-0.42, 1.9), e(-0.42, 1.7), e(-0.42, 1.35), 0.18 + v); shared.uTideR.value = k < 0 ? 0.46 - 0.42 * k : 0.46 - 0.12 * k; };
  const sets = {
    near: { tH: { value: nearH }, uGridInfo: { value: new THREE.Vector3(GRID, HALF, 2) }, tSurf: { value: image(surfB) }, uSurf: { value: new THREE.Vector2(HALF, 1 / (2 * HALF)) }, uFine: { value: 0.5 } },
    far: { tH: { value: floats(farH, FN) }, uGridInfo: { value: new THREE.Vector3(FN, FAR, 8) }, tSurf: { value: image(farB) }, uSurf: { value: new THREE.Vector2(FAR + 4, 1 / (8 * FN)) }, uFine: { value: 0.5 } },
  };
  // Grid patch with a skirt; quads split along the same diagonal as heightAt.
  const n = tier.cells, verts = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) verts.push(i, j, 0);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + n + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const rim = []; for (let i = 0; i < n; i++) rim.push([i, 0]); for (let j = 0; j < n; j++) rim.push([n, j]); for (let i = n; i > 0; i--) rim.push([i, n]); for (let j = n; j > 0; j--) rim.push([0, j]);
  const s0 = verts.length / 3; for (const [i, j] of rim) verts.push(i, j, 1); rim.forEach(([i, j], k) => { const q = (k + 1) % rim.length, a = j * (n + 1) + i, b = rim[q][1] * (n + 1) + rim[q][0]; idx.push(a, b, s0 + k, b, s0 + q, s0 + k); });
  const grid = new THREE.BufferAttribute(new Float32Array(verts), 3), index = new THREE.BufferAttribute(new Uint16Array(idx), 1);
  const material = kind => {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), u = { ...shared, ...sets[kind] }; m.name = `terrain-${kind}`; m.defines = { ...m.defines, TERRAIN_LAYERS: tier.layers, WLEVEL: WATER_LEVEL.toFixed(2), TERRAIN_CANOPY: 1, ...(kind === 'far' ? { TERRAIN_FAR: 1 } : {}) };
    m.onBeforeCompile = s => {
      if (scans) { groundShader(s, u, HALF); s.vertexShader = s.vertexShader.replace('PATCH', () => VERT); return; }
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT}\nuniform sampler2D tSurf; uniform vec2 uSurf; varying highp vec3 vWP;`)
        .replace('#include <beginnormal_vertex>', 'vec3 tp = patchPos(); vWP = tp; vec2 tn2 = textureLod( tSurf, ( tp.xz + uSurf.x ) * uSurf.y, 0.0 ).xy * 2.0 - 1.0; vec3 objectNormal = normalize( vec3( tn2.x, sqrt( max( 0.02, 1.0 - dot( tn2, tn2 ) ) ), tn2.y ) );')
        .replace('#include <begin_vertex>', 'vec3 transformed = tp;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;\n${UBO}${FRAG}`)
        .replace('#include <map_fragment>', 'terrainSurface(); diffuseColor.rgb = gAlb;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( ( viewMatrix * vec4( gN, 0.0 ) ).xyz ); vec3 nonPerturbedNormal = normalize( vNormal );')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO; reflectedLight.directSpecular *= ( 1.0 - gSub ) * gShade * ( 1.0 - 0.8 * gDry ); reflectedLight.directDiffuse *= gShade; reflectedLight.indirectSpecular *= ( 1.0 - gSub ) * ( 1.0 - 0.6 * gDry ) * gAO * mix( 1.0, gMir, gPud );' + (ctx.lite ? ' { float dull = 1.0 - 0.85 * max( uWet, gTurf ) * ( 1.0 - gPud ); reflectedLight.indirectSpecular *= dull; reflectedLight.directSpecular *= dull; }' : ''));
    };
    m.customProgramCacheKey = () => `terrain-${kind}-${tier.layers}`;
    const depth = new THREE.MeshDepthMaterial(); depth.onBeforeCompile = s => { Object.assign(s.uniforms, { tH: u.tH, uGridInfo: u.uGridInfo, uCam }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', 'vec3 transformed = patchPos();'); }; depth.customProgramCacheKey = () => 'terrain-depth';
    return { m, depth };
  };
  const MAX = 512, count = { near: 0, far: 0 }, group = new THREE.Group(); group.name = 'terrain'; const meshes = {}, data = {}; const casters = [0, 0]; // patches that can shade the two nearest cascades
  for (const kind of ['near', 'far']) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('aGrid', grid); g.setAttribute('position', grid); g.setAttribute('normal', grid); g.setIndex(index); data[kind] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aNode', data[kind]); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9000);
    const { m, depth } = material(kind), mesh = new THREE.Mesh(g, m); mesh.customDepthMaterial = depth; mesh.name = `terrain-${kind}`; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; if (ctx.lite) mesh.renderOrder = 5; /* after everything that can hide it */ mesh.castShadow = kind === 'near' && !low; if (mesh.castShadow) { mesh.onBeforeShadow = (r, o, c, sc) => { g.instanceCount = casters[sc.right < 20 ? 0 : 1]; }; mesh.onAfterShadow = () => { g.instanceCount = count.near; }; } meshes[kind] = mesh; group.add(mesh);
  }
  ctx.scene.add(group); const stones = createStones(ctx, shared, low);
  // Height bounds per 128 m block for culling.
  const BL = 80, lo = new Float32Array(BL * BL).fill(1e9), hi = new Float32Array(BL * BL).fill(-1e9);
  for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const y = farH[j * FN + i]; for (let b = Math.max(0, Math.ceil(j / 16) - 1); b <= Math.min(BL - 1, j >> 4); b++) for (let a = Math.max(0, Math.ceil(i / 16) - 1); a <= Math.min(BL - 1, i >> 4); a++) { const k = b * BL + a; if (y < lo[k]) lo[k] = y; if (y > hi[k]) hi[k] = y; } }
  const bounds = new Map(), bound = (x, z, s) => { const k = ((x + FAR) / 32 | 0) * 65536 + ((z + FAR) / 32 | 0) * 128 + Math.round(Math.log2(s)); let b = bounds.get(k); if (!b) { b = new THREE.Box3(new THREE.Vector3(x, 1e9, z), new THREE.Vector3(x + s, -1e9, z + s)); const e = Math.max(1, s / 128); for (let q = 0; q < e; q++) for (let p = 0; p < e; p++) { const c = (Math.min(BL - 1, (z + FAR) / 128 + q | 0)) * BL + Math.min(BL - 1, (x + FAR) / 128 + p | 0); b.min.y = Math.min(b.min.y, lo[c] - 14); b.max.y = Math.max(b.max.y, hi[c] + 14); } bounds.set(k, b); } return b; };
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), keep = low ? 0 : 170;
  function visit(x, z, s, kind, cx, cz) {
    const dx = Math.max(x - cx, 0, cx - x - s), dz = Math.max(z - cz, 0, cz - z - s), d = Math.hypot(dx, dz), k = kind === 'near' ? tier.k : tier.kf;
    if (d > keep && !frustum.intersectsBox(bound(x, z, s))) return;
    if (d < k * s && s / n > (kind === 'near' ? 2 : 8)) { const h = s / 2, a = cx > x + h ? 1 : 0, b = cz > z + h ? 1 : 0; for (let q = 0; q < 4; q++) visit(x + ((q & 1) ^ a ? h : 0), z + ((q >> 1) ^ b ? h : 0), h, kind, cx, cz); return; }
    if (count[kind] < MAX) data[kind].array.set([x, z, s / n, 2 * k * s], count[kind]++ * 4); if (kind === 'near') { if (d < 60) casters[0] = count.near; if (d < 160) casters[1] = count.near; } // farther hills shade through the far shadow map
  }
  const roots = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) roots.push([i * ROOT - HALF, j * ROOT - HALF, i || j ? 'far' : 'near']);
  const sample = (x, z) => { const fx = Math.min(FN - 1.001, Math.max(0, (x + FAR) / 8)), fz = Math.min(FN - 1.001, Math.max(0, (z + FAR) / 8)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, p = j * FN + i; return (farH[p] * (1 - u) + farH[p + 1] * u) * (1 - v) + (farH[p + FN] * (1 - u) + farH[p + FN + 1] * u) * v; };
  if (!ctx.lite) createFarWoods(ctx, sample, low);
  // Woodland mask (0..1) the forest floor is painted from: the planting rule itself.
  const woodsAt = (x, z) => forest(x, z);
  ctx.terrain = { setTide, mesh: meshes.near, group, material: meshes.near.material, wetness, heightTexture: nearH, farHeightTexture: sets.far.tH.value, surfaceTexture: sets.near.tSurf.value, layers: shared.tC?.value, normals: shared.tN?.value, noise, turf: turfs ? tWoods : null, woodsAt, farHeightAt: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < HALF ? ground.heightAt(x, z) : sample(x, z) };
  // Patches are chosen for the camera a frame is drawn with, not the one it was updated with: systems that move the camera run after this one.
  const drawn = new THREE.Matrix4().makeScale(0, 0, 0);
  function select() {
      const cam = ctx.camera; cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (drawn.equals(pv)) return; drawn.copy(pv); uCam.value.set(cam.position.x, cam.position.z);
      frustum.setFromProjectionMatrix(pv); count.near = count.far = casters[0] = casters[1] = 0;
      for (const r of roots) visit(r[0], r[1], ROOT, r[2], cam.position.x, cam.position.z);
      stones(cam.position.x, cam.position.z);
      for (const q of ['near', 'far']) { meshes[q].geometry.instanceCount = count[q]; meshes[q].visible = count[q] > 0; data[q].clearUpdateRanges(); data[q].addUpdateRange(0, count[q] * 4); data[q].needsUpdate = true; }
  }
  const before = ctx.scene.onBeforeRender; ctx.scene.onBeforeRender = function (...a) { before.apply(this, a); select(); };
  return { mesh: meshes.near, update() { wetness.value = ctx.sky?.wetness ?? 0; shared.uDay.value = (ctx.sky?.night ?? 0) > 0.5 ? 0.5 : (ctx.time.hour - 5) / 15; select(); } };
}
