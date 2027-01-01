// HDR post chain. Sets ctx.render(dt). Full chain (medium and up): scene, ground-truth AO with contact shadows, shadowed light shafts,
// TAA, bloom, auto exposure, then one output pass with sharpening, filmic curve and grade. Phone chain (low): scene, three small bloom
// mips, exposure, and one output pass that also does FXAA. ctx.post = { scale, exposure, motionBlur, grain, frameMs }.
import * as THREE from 'three';
import { UBO, FOG, U, pass, drawPass } from './chunks.js';
import { tierOf } from './tiers.js';
import { createDynamicScale } from './dynres.js';
import { createLiteOut } from './lite-post.js';
const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform vec4 uProj; uniform vec2 uNF; // uProj: 1/P00, 1/P11, P20, P21
float lin( float d ) { return uNF.x * uNF.y / ( uNF.y - d * ( uNF.y - uNF.x ) ); }
vec3 vpos( vec2 p, float z ) { return vec3( ( p * 2.0 - 1.0 + uProj.zw ) * uProj.xy * z, -z ); }
`;
const AO = /* glsl */`
${UBO}${DEPTH}
uniform vec2 uRes, uFull; uniform vec3 uL; uniform float uRadius;
vec3 P( vec2 p ) { return vpos( p, lin( textureLod( tDepth, p, 0.0 ).r ) ); }
void main() {
	float raw = textureLod( tDepth, uv, 0.0 ).r; if ( raw >= 1.0 ) { o = vec4( 1.0 ); return; }
	vec3 p = vpos( uv, lin( raw ) ); vec2 e = 1.0 / uFull;
	vec3 r = P( uv + vec2( e.x, 0.0 ) ) - p, l = p - P( uv - vec2( e.x, 0.0 ) ), t = P( uv + vec2( 0.0, e.y ) ) - p, b = p - P( uv - vec2( 0.0, e.y ) );
	vec3 n = normalize( cross( abs( r.z ) < abs( l.z ) ? r : l, abs( t.z ) < abs( b.z ) ? t : b ) ), v = normalize( - p );
	float noise = twIgn( gl_FragCoord.xy ), n2 = fract( noise * 7.31 + 0.37 * mod( twFrame.y, 16.0 ) ), ao = 0.0, rad = uRadius * ( 1.0 + - p.z * 0.012 ), px = min( rad / ( uProj.y * -p.z ) * 0.5 * uRes.y, uRes.y * 0.22 );
	if ( px > 1.3 ) {
		for ( int s = 0; s < SLICES; s ++ ) {
			float ph = ( float( s ) + noise ) * 3.14159265 / float( SLICES ); vec2 d2 = vec2( cos( ph ), sin( ph ) ); vec3 d = vec3( d2, 0.0 ), od = d - dot( d, v ) * v, ax = normalize( cross( od, v ) ), pn = n - ax * dot( n, ax ); float ln = max( 1e-4, length( pn ) ), cn = clamp( dot( pn, v ) / ln, 0.0, 1.0 ), a = sign( dot( od, pn ) ) * acos( cn );
			float hz[2];
			for ( int k = 0; k < 2; k ++ ) { float sg = k == 0 ? -1.0 : 1.0, low = cos( a + sg * 1.5707963 ), h = low;
				for ( int i = 0; i < STEPS; i ++ ) { float f = ( float( i ) + n2 ) / float( STEPS ); f = f * f; vec2 q = uv + sg * d2 * ( f * px + 1.0 ) / uRes; if ( q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ) break; vec3 w = P( q ) - p; float len = length( w ); float fall = saturate( 1.0 - ( len / rad - 0.35 ) / 0.65 ); h = max( h, mix( low, dot( w, v ) / max( len, 1e-4 ), fall ) ); }
				hz[ k ] = h; }
			float h0 = a + max( - acos( clamp( hz[0], -1.0, 1.0 ) ) - a, -1.5707963 ), h1 = a + min( acos( clamp( hz[1], -1.0, 1.0 ) ) - a, 1.5707963 );
			ao += ln * ( ( cn + 2.0 * h0 * sin( a ) - cos( 2.0 * h0 - a ) ) + ( cn + 2.0 * h1 * sin( a ) - cos( 2.0 * h1 - a ) ) ) * 0.25;
		}
		ao = saturate( ao / float( SLICES ) );
	} else ao = 1.0;
	float cs = 1.0;
	if ( dot( n, uL ) > 0.02 && - p.z < 90.0 ) {
		float len = 0.16 + - p.z * 0.011, bias = 0.004 + - p.z * 0.0011; vec3 st = uL * len / 12.0, q = p + n * bias * 1.5 + st * ( 0.35 + 0.8 * n2 );
		for ( int i = 0; i < 12; i ++ ) { vec2 u = ( q.xy / ( - q.z * uProj.xy ) - uProj.zw ) * 0.5 + 0.5; if ( u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 ) break; float dz = - q.z - lin( textureLod( tDepth, u, 0.0 ).r ); if ( dz > bias && dz < len * 0.6 + bias ) { cs = smoothstep( 0.5, 1.0, float( i ) / 12.0 ); break; } q += st; }
		cs = mix( cs, 1.0, smoothstep( 60.0, 90.0, - p.z ) );
	}
	o = vec4( ao, cs, 0.0, 1.0 );
}`;
const AOBLUR = /* glsl */`
${DEPTH}uniform sampler2D tAO; uniform vec2 uRes;
void main() { float z = lin( textureLod( tDepth, uv, 0.0 ).r ), w = 0.0; vec2 s = vec2( 0.0 ); for ( int j = -2; j <= 1; j ++ ) for ( int i = -2; i <= 1; i ++ ) { vec2 p = uv + ( vec2( i, j ) + 0.5 ) / uRes; float k = exp( - abs( lin( textureLod( tDepth, p, 0.0 ).r ) - z ) / ( 0.02 * z + 0.02 ) ); s += textureLod( tAO, p, 0.0 ).rg * k; w += k; } vec2 c = textureLod( tAO, uv, 0.0 ).rg; o = vec4( w > 0.01 ? s / w : c, 0.0, 1.0 ); o.g = mix( o.g, c.g, 0.4 ); }`;
const SHAFT = /* glsl */`
${UBO}${FOG}${DEPTH}
uniform sampler2DShadow tShadow; uniform sampler2D tFar; uniform mat4 uSM[ CASC ]; uniform vec4 uSC[ CASC ]; uniform mat4 uCam; uniform vec3 uEye; uniform float uDust;
void main() {
	float z = lin( min( textureLod( tDepth, uv, 0.0 ).r, 0.9999999 ) ); vec3 vp = vpos( uv, 1.0 ), ray = mat3( uCam ) * vp; float len = length( vp ), dmax = min( z * len, twSun.w ); vec3 v = ray / len;
	float ph = twPhase( dot( v, twSun.xyz ) ), phD = twHG( dot( v, twSun.xyz ), 0.58 ), T = 1.0, acc = 0.0, prev = 0.0, n = twIgn( gl_FragCoord.xy + 17.0 );
	for ( int i = 0; i < SSTEPS; i ++ ) {
		float f1 = float( i + 1 ) / float( SSTEPS ), t1 = dmax * f1 * f1, dt = t1 - prev, t = prev + dt * n; prev = t1; vec3 p = uEye + v * t; float vd = t / len;
		float vis = 1.0; for ( int c = 0; c < CASC; c ++ ) if ( vd < uSC[ c ].y ) { vec4 s = uSM[ c ] * vec4( p, 1.0 ); if ( s.z < 1.0 && s.z > 0.0 ) vis = texture( tShadow, s.xyz ); break; }
		vec4 fs = textureLod( tFar, p.xz / ( 2.0 * twMisc.y ) + 0.5, 0.0 ); vis *= smoothstep( 0.0, 1.0, ( p.y - fs.r ) / fs.b + 0.75 ) * mix( 1.0, fs.g, 0.8 );
		float lo = twHeight.x * exp( - max( 0.0, p.y - twHeight.y ) * twHeight.z ), mi = 0.0;
		if ( twMist.x > 0.0 && p.y < twMist.y + 6.0 / twMist.z ) { vec2 w = twFrame.zw * twFrame.x * 0.35; float q = twN2( ( p.xz - w ) * 0.021 ) * 0.65 + twN2( ( p.xz - w * 1.6 ) * 0.061 ) * 0.35; mi = twMist.x * exp( - max( 0.0, p.y - twMist.y ) * twMist.z ) * smoothstep( 0.18, 0.85, q ) * 1.7; }
		float s = lo + mi, a = exp( - s * dt ); acc += T * vis * ( ( 1.0 - a ) * ph + uDust * dt * phD ); T *= a;
	}
	o = vec4( twSunCol.rgb * acc, 1.0 );
}`;
const COMP = /* glsl */`
${DEPTH}uniform sampler2D tScene, tAO, tShaft; uniform vec2 uShaftPx; uniform float uAO;
void main() {
	vec4 c = textureLod( tScene, uv, 0.0 ); float d = textureLod( tDepth, uv, 0.0 ).r, z = lin( min( d, 0.9999999 ) );
	#ifdef USE_AO
	if ( d < 1.0 ) { vec2 a = textureLod( tAO, uv, 0.0 ).rg; float ao = mix( 1.0, pow( a.x, 1.55 ), uAO ), am = saturate( c.a ); vec3 mb = max( vec3( ao ), ( ( ao * 0.66 - 0.87 ) * ao + 1.21 ) * ao * vec3( 1.02, 1.0, 0.96 ) ); c.rgb *= mb * am + ( 1.0 - am ) * mix( 0.12, 1.0, a.y ) * mix( 1.0, ao, 0.55 ); }
	#endif
	#ifdef USE_SHAFT
	vec3 s = vec3( 0.0 ); float w = 0.0; for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) { vec2 p = uv + vec2( i, j ) * uShaftPx; float k = exp( - abs( lin( min( textureLod( tDepth, p, 0.0 ).r, 0.9999999 ) ) - z ) / ( 0.06 * z + 0.05 ) ) * ( i == 0 || j == 0 ? 1.0 : 0.6 ); s += textureLod( tShaft, p, 0.0 ).rgb * k; w += k; } c.rgb += s / max( w, 1e-3 );
	#endif
	o = vec4( min( max( c.rgb, 0.0 ), vec3( 400.0 ) ), 1.0 );
}`;
const TAA = /* glsl */`
uniform sampler2D tCur, tHist, tDepth; uniform vec2 uRes, uJit; uniform mat4 uRep; uniform float uBlend, uClip, uExp;
vec3 enc( vec3 c ) { c /= 1.0 + dot( c, vec3( 0.25, 0.5, 0.25 ) ) * uExp; return vec3( dot( c, vec3( 0.25, 0.5, 0.25 ) ), c.r - c.b, c.g - 0.5 * ( c.r + c.b ) ); }
vec3 dec( vec3 y ) { float t = y.x - y.z * 0.5; vec3 c = vec3( t + y.y * 0.5, y.x + y.z * 0.5, t - y.y * 0.5 ); return max( c, 0.0 ) / max( 1e-3, 1.0 - dot( c, vec3( 0.25, 0.5, 0.25 ) ) * uExp ); }
vec3 hist( vec2 p ) { vec2 q = p * uRes, c = floor( q - 0.5 ) + 0.5, f = q - c, w0 = f * ( -0.5 + f * ( 1.0 - 0.5 * f ) ), w1 = 1.0 + f * f * ( -2.5 + 1.5 * f ), w2 = f * ( 0.5 + f * ( 2.0 - 1.5 * f ) ), w3 = f * f * ( -0.5 + 0.5 * f ), w12 = w1 + w2, a = ( c - 1.0 ) / uRes, b = ( c + w2 / w12 ) / uRes, d = ( c + 2.0 ) / uRes;
	vec4 s = vec4( textureLod( tHist, vec2( b.x, a.y ), 0.0 ).rgb, 1.0 ) * w12.x * w0.y + vec4( textureLod( tHist, vec2( a.x, b.y ), 0.0 ).rgb, 1.0 ) * w0.x * w12.y + vec4( textureLod( tHist, b, 0.0 ).rgb, 1.0 ) * w12.x * w12.y + vec4( textureLod( tHist, vec2( d.x, b.y ), 0.0 ).rgb, 1.0 ) * w3.x * w12.y + vec4( textureLod( tHist, vec2( b.x, d.y ), 0.0 ).rgb, 1.0 ) * w12.x * w3.y; return max( s.rgb / s.a, 0.0 ); }
void main() {
	vec2 e = 1.0 / uRes; float d = 1.0; vec2 dp = vec2( 0.0 ); vec3 m = vec3( 0.0 ), s2 = vec3( 0.0 ), cur = vec3( 0.0 ); float cw = 0.0;
	for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) { vec2 q = vec2( i, j ); vec3 c = enc( textureLod( tCur, uv + q * e, 0.0 ).rgb ); float z = textureLod( tDepth, uv + q * e, 0.0 ).r; if ( z < d ) { d = z; dp = q; } m += c; s2 += c * c; vec2 r = q - uJit; float w = exp( - 2.3 * dot( r, r ) ); cur += c * w; cw += w; }
	cur /= cw; m /= 9.0; vec3 sg = sqrt( max( s2 / 9.0 - m * m, 0.0 ) );
	vec4 pp = uRep * vec4( ( uv + dp * e ) * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 ); vec2 pu = pp.xy / pp.w * 0.5 + 0.5 - dp * e; float bl = uBlend;
	if ( bl >= 1.0 || pu.x < 0.0 || pu.y < 0.0 || pu.x > 1.0 || pu.y > 1.0 || pp.w <= 0.0 ) { o = vec4( dec( cur ), 1.0 ); return; }
	vec3 h = enc( hist( pu ) ), g = sg * uClip + 1e-4, k = ( h - m ) / g; float mx = max( abs( k.x ), max( abs( k.y ), abs( k.z ) ) ); if ( mx > 1.0 ) h = m + ( h - m ) / mx;
	bl = mix( bl, max( bl, 0.16 ), saturate( length( ( pu - uv ) * uRes ) * 0.08 ) ); o = vec4( dec( mix( h, cur, bl ) ), 1.0 );
}`;
const CODEC = '#ifdef ENCODE\n#define RD( c ) ( ( c ) * ( c ) * 10.0 )\n#define WR( c ) sqrt( max( c, 0.0 ) * 0.1 )\n#else\n#define RD( c ) ( c )\n#define WR( c ) ( c )\n#endif\n';
const DOWN = /* glsl */`
${CODEC}uniform sampler2D t, tExp; uniform vec2 uPx; uniform float uFirst, uExpCpu;
// The first level keeps only what is brighter than display white, with a soft knee: haze and pale sky do not bloom
vec3 s( float x, float y ) { vec3 c = min( RD( textureLod( t, uv + vec2( x, y ) * uPx, 0.0 ).rgb ), vec3( BMAX ) ); if ( uFirst > 0.5 ) { float e = uExpCpu > 0.0 ? uExpCpu : texelFetch( tExp, ivec2( 0 ), 0 ).r, l = dot( c, vec3( 0.3, 0.55, 0.15 ) ) * e, q = max( 0.0, l - 1.1 ); c *= min( q * q / ( q + 1.2 ), BMAX * 0.2 ) / max( l, 1e-3 ); } return c; }
float k( vec3 c ) { return uFirst > 0.5 ? 1.0 / ( 1.0 + max( c.r, max( c.g, c.b ) ) * 0.6 ) : 1.0; }
void main() {
	#ifdef CHEAP
	vec3 a = s( -1.0, -1.0 ), b = s( 1.0, -1.0 ), c = s( -1.0, 1.0 ), d = s( 1.0, 1.0 ); vec4 w = vec4( k( a ), k( b ), k( c ), k( d ) ); o = vec4( WR( ( a * w.x + b * w.y + c * w.z + d * w.w ) / dot( w, vec4( 1.0 ) ) ), 1.0 );
	#else
	vec3 c = s( 0.0, 0.0 ), a1 = s( -2.0, 2.0 ), b1 = s( 0.0, 2.0 ), c1 = s( 2.0, 2.0 ), d1 = s( -2.0, 0.0 ), f1 = s( 2.0, 0.0 ), g1 = s( -2.0, -2.0 ), h1 = s( 0.0, -2.0 ), i1 = s( 2.0, -2.0 ), j = s( -1.0, 1.0 ), l = s( 1.0, 1.0 ), m = s( -1.0, -1.0 ), n = s( 1.0, -1.0 );
	vec3 g[5]; g[0] = ( j + l + m + n ) * 0.25; g[1] = ( a1 + b1 + d1 + c ) * 0.25; g[2] = ( b1 + c1 + c + f1 ) * 0.25; g[3] = ( d1 + c + g1 + h1 ) * 0.25; g[4] = ( c + f1 + h1 + i1 ) * 0.25; vec3 r = vec3( 0.0 ); float w = 0.0; for ( int i = 0; i < 5; i ++ ) { float q = ( i == 0 ? 0.5 : 0.125 ) * k( g[ i ] ); r += g[ i ] * q; w += q; } o = vec4( r / w, 1.0 );
	#endif
}`;
const UP = 'uniform sampler2D t, tBase; uniform vec2 uPx; uniform float uW; void main() { vec3 s = vec3( 0.0 ); for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) s += textureLod( t, uv + vec2( i, j ) * uPx, 0.0 ).rgb * float( ( 2 - abs( i ) ) * ( 2 - abs( j ) ) ); o = vec4( mix( textureLod( tBase, uv, 0.0 ).rgb, s / 16.0, uW ), 1.0 ); }';
// Metering: centre-weighted log average. Partial adaptation keeps night darker than day.
const EXPO = /* glsl */`
${CODEC}uniform sampler2D t, tPrev; uniform float uK, uBias;
void main() { float s = 0.0, w = 0.0; for ( int j = 0; j < 14; j ++ ) for ( int i = 0; i < 24; i ++ ) { vec2 p = ( vec2( i, j ) + 0.5 ) / vec2( 24.0, 14.0 ); vec3 c = RD( textureLod( t, p, 0.0 ).rgb ); float l = clamp( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), 5e-4, 4.0 ), k = exp( - dot( p - vec2( 0.5, 0.42 ), p - vec2( 0.5, 0.42 ) ) * 5.0 ); s += log2( l ) * k; w += k; }
	float L = exp2( s / w ), e = clamp( 0.53 * pow( L, -0.64 ), 0.12, 11.0 ) * uBias; float p = texelFetch( tPrev, ivec2( 0 ), 0 ).r; o = vec4( uK >= 1.0 || !( p > 0.0 ) ? e : exp2( mix( log2( p ), log2( e ), uK ) ), L, 0.0, 1.0 ); }`;
const OUT = /* glsl */`
${CODEC}uniform sampler2D t, tB0, tB1, tB2, tExp, tDepth; uniform vec2 uRes, uPx; uniform float uBloom, uTime, uGrain, uGold, uNight, uSharp, uExpCpu, uMB; uniform mat4 uRep;
float E; vec3 S( vec2 p ) { vec3 c = RD( textureLod( t, p, 0.0 ).rgb ) * E; return c / ( 1.0 + dot( c, vec3( 0.3, 0.55, 0.15 ) ) ); }
float Y( vec3 c ) { return sqrt( dot( c, vec3( 0.3, 0.55, 0.15 ) ) ); }
vec3 I( vec3 c ) { return max( c, 0.0 ) / max( 0.004, 1.0 - dot( c, vec3( 0.3, 0.55, 0.15 ) ) ); }
vec3 agx( vec3 c ) {
	const mat3 A = mat3( 0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104 );
	const mat3 B = mat3( 1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116 );
	c = clamp( ( log2( max( A * c, 1e-10 ) ) + 12.47393 ) / 16.5, 0.0, 1.0 ); vec3 x2 = c * c, x4 = x2 * x2;
	c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
	// Look: contrast, density and a restrained saturation lift, then a split tone led by the hour
	#ifdef CHEAP
		c = pow( max( c, 0.0 ), vec3( LOOKP ) ) * LOOKG;
	#else
		c = pow( max( c, 0.0 ), mix( vec3( LOOKP - 0.13 ), vec3( LOOKP ), smoothstep( 0.04, 0.42, c ) ) ) * LOOKG;
	#endif
	 float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = l + ( c - l ) * mix( 1.30, 1.06, uNight );
	// By night the eye sees little colour: moonlit grass turns grey-blue, warm lamplight stays, and the deepest shade keeps a trace of blue.
	c = mix( c, l * vec3( 0.80, 0.98, 1.20 ), uNight * 0.68 * max( smoothstep( -0.01, 0.05, max( c.g, c.b ) - c.r ), 0.7 * smoothstep( 0.34, 0.14, l ) ) ); c += ( c * 0.5 + vec3( 0.010, 0.017, 0.028 ) ) * uNight * smoothstep( 0.22, 0.0, l );
	#ifdef LEAF
	// By day sunlit leaves and turf lean to lime: take some of the yellow out of them, and out of nothing else
	c -= LEAF * vec3( 0.28, 0.17, -0.06 ) * smoothstep( 0.0, 0.10, c.g - c.r ) * max( c.r - c.b, 0.0 ) * ( 1.0 - uGold ) * ( 1.0 - uNight );
	#endif
	c += mix( vec3( -0.005, 0.001, 0.006 ) * ( 1.0 + GOLDK * uGold ), vec3( 0.010, 0.003, -0.008 ), smoothstep( 0.05, 0.62, l ) ) * smoothstep( 0.0, 0.1, l );
	c = B * max( c, 0.0 ); return pow( max( c, 0.0 ), vec3( 2.2 ) );
}
float h12( vec2 p ) { vec3 q = fract( p.xyx * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
#ifdef CHEAP
// Small bloom levels stretch over many pixels: a wide tent hides their texels
vec3 tent( sampler2D m, vec2 p ) { vec2 e = 0.5 / vec2( textureSize( m, 0 ) ); return ( RD( textureLod( m, p + e, 0.0 ).rgb ) + RD( textureLod( m, p - e, 0.0 ).rgb ) + RD( textureLod( m, p + vec2( e.x, -e.y ), 0.0 ).rgb ) + RD( textureLod( m, p + vec2( -e.x, e.y ), 0.0 ).rgb ) ) * 0.25; }
#endif
void main() {
	#ifdef CPUEXP
	E = uExpCpu;
	#else
	E = texelFetch( tExp, ivec2( 0 ), 0 ).r;
	#endif
	vec2 e = 1.0 / uRes; vec3 c;
	#ifdef FXAA
	vec3 m = S( uv ), a = S( uv + vec2( -e.x, e.y ) * 0.5 ), b = S( uv + e * 0.5 ), d = S( uv - e * 0.5 ), f = S( uv + vec2( e.x, -e.y ) * 0.5 ); float ym = Y( m ), ya = Y( a ), yb = Y( b ), yd = Y( d ), yf = Y( f ), lo = min( ym, min( min( ya, yb ), min( yd, yf ) ) ), hi = max( ym, max( max( ya, yb ), max( yd, yf ) ) );
	if ( hi - lo < max( 0.02, hi * 0.09 ) ) c = m; else { vec2 dir = vec2( ( ya + yb ) - ( yd + yf ), ( ya + yd ) - ( yb + yf ) ); float rr = 1.0 / ( min( abs( dir.x ), abs( dir.y ) ) + max( ( ya + yb + yd + yf ) * 0.03, 0.0078 ) ); dir = clamp( dir * rr, -6.0, 6.0 ) * e; vec3 r1 = 0.5 * ( S( uv - dir / 6.0 ) + S( uv + dir / 6.0 ) ), r2 = r1 * 0.5 + 0.25 * ( S( uv - dir * 0.5 ) + S( uv + dir * 0.5 ) ); float y = Y( r2 ); c = y < lo || y > hi ? r1 : r2; }
	#ifdef SHARP
	// The frame is small and gets stretched: put back the contrast that stretching takes, from the texels already read. Strong contours
	// get less, and the result stays near the range of its neighbours, so roofs and posts gain no halo.
	{ vec3 lm = min( m, min( min( a, b ), min( d, f ) ) ), hm = max( m, max( max( a, b ), max( d, f ) ) ), rg = ( hm - lm ) * 0.45; c = clamp( c + ( m - ( a + b + d + f ) * 0.25 ) * uSharp / ( 1.0 + 5.0 * ( hi - lo ) ), max( lm - rg, 0.0 ), min( hm + rg, vec3( 0.995 ) ) ); }
	#endif
	#else
	vec3 m = S( uv ), n = S( uv + vec2( 0.0, e.y ) ), s = S( uv - vec2( 0.0, e.y ) ), w = S( uv - vec2( e.x, 0.0 ) ), r = S( uv + vec2( e.x, 0.0 ) ); vec3 mn = min( m, min( min( n, s ), min( w, r ) ) ), mx = max( m, max( max( n, s ), max( w, r ) ) ); vec3 k = sqrt( saturate( min( mn, 1.0 - mx ) / max( mx, 1e-4 ) ) ) * uSharp; c = clamp( ( m - ( n + s + w + r ) * k ) / ( 1.0 - 4.0 * k ), mn * 0.92, mix( mx, vec3( 1.0 ), 0.04 ) );
	#ifdef MOTION
	{ vec4 pp = uRep * vec4( uv * 2.0 - 1.0, textureLod( tDepth, uv, 0.0 ).r * 2.0 - 1.0, 1.0 ); vec2 vel = ( uv - ( pp.xy / pp.w * 0.5 + 0.5 ) ) * uMB; float lv = length( vel ); vel *= min( 1.0, 0.03 / max( lv, 1e-5 ) ); if ( lv * uRes.x > 1.5 ) { float j = h12( gl_FragCoord.xy ) - 0.5; for ( int i = -3; i <= 3; i ++ ) if ( i != 0 ) c += S( uv + vel * ( float( i ) + j ) / 7.0 ); c /= 7.0; } }
	#endif
	#endif
	c = I( c );
	#ifdef CHEAP
	vec3 bl = ( RD( textureLod( tB0, uv, 0.0 ).rgb ) * 0.25 + tent( tB1, uv ) * 0.35 + tent( tB2, uv ) * 0.4 ) * E;
	#else
	vec3 bl = textureLod( tB0, uv, 0.0 ).rgb * E;
	#endif
	c += bl * uBloom; { float l = max( c.r, max( c.g, c.b ) ), q = max( 0.0, l - 1.4 ); c *= ( min( l, 1.4 ) + q / ( 1.0 + q * 0.22 ) ) / max( l, 1e-4 ); } vec2 q = uv - 0.5; c *= 1.0 - VIGN * smoothstep( 0.12, 0.62, dot( q, q ) * 1.15 );
	c = agx( c ); c = mix( 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, 12.92 * c, step( c, vec3( 0.0031308 ) ) );
	float g = h12( gl_FragCoord.xy + fract( uTime ) * 311.0 ) + h12( gl_FragCoord.xy * 1.31 + fract( uTime * 1.7 ) * 173.0 ) - 1.0, l = dot( c, vec3( 0.3, 0.59, 0.11 ) ); c += g * ( uGrain * ( 1.0 - 0.7 * l ) + 0.5 / 255.0 );
	o = vec4( saturate( c ), 1.0 );
}`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export async function createPost(ctx) {
  const { renderer, scene, camera, sky } = ctx, tier = tierOf(ctx), hdr = sky?.hdr ?? true, cheap = !tier.taa || !hdr, still = ctx.headless, HF = THREE.HalfFloatType, canvas = renderer.domElement;
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const useAO = !cheap && tier.ao > 0, useShaft = !cheap && tier.shafts > 0 && !!sky, casc = tier.shadow.splits.length; if (sky) sky.shaftRange = useShaft ? Math.min(170, tier.shadow.splits[casc - 1]) : 0;
  // Smooth has no use for alpha, and 32 bits a pixel instead of 64 halve the memory traffic that slows phones down.
  const packed = hdr && !!ctx.lite && !!renderer.getContext().getExtension('EXT_color_buffer_float'), base = hdr ? HF : THREE.UnsignedByteType, type = packed ? THREE.UnsignedInt101111Type : base, V = v => ({ value: v }), V2 = () => V(new THREE.Vector2());
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type, format: packed ? THREE.RGBFormat : THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const depthTexture = new THREE.DepthTexture(4, 4, hdr ? THREE.FloatType : THREE.UnsignedIntType); depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter;
  const R = { scene: rt(4, 4, { depthBuffer: true, depthTexture: cheap ? null : depthTexture }), mips: [], ups: [], expo: [0, 1].map(() => rt(1, 1, { type: base, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })) };
  if (!cheap) { R.comp = rt(4, 4); R.hist = [rt(4, 4), rt(4, 4)]; if (useAO) R.ao = [0, 1].map(() => rt(4, 4, { type: THREE.UnsignedByteType })); if (useShaft) R.shaft = rt(4, 4); }
  for (let i = 0; i < tier.bloom; i++) { R.mips.push(rt(4, 4)); if (!cheap && i < tier.bloom - 1) R.ups.push(rt(4, 4)); }
  const D = { tDepth: V(depthTexture), uProj: V(new THREE.Vector4()), uNF: V2() }, res = V2(), aoRes = V2(), rep = V(new THREE.Matrix4()), enc = hdr ? {} : { ENCODE: 1 };
  const M = {
    down: pass(DOWN, { t: V(null), tExp: V(null), uPx: V2(), uFirst: V(0), uExpCpu: V(0) }, { defines: { ...enc, BMAX: cheap ? '14.0' : '60.0', ...(cheap ? { CHEAP: 1 } : {}) } }), expo: pass(EXPO, { t: V(null), tPrev: V(null), uK: V(1), uBias: V(1) }, { defines: enc }),
    out: pass(OUT, { t: V(null), tB0: V(null), tB1: V(null), tB2: V(null), tExp: V(null), tDepth: D.tDepth, uRes: res, uPx: V2(), uBloom: V(cheap ? .16 : .13), uTime: V(0), uGrain: V(cheap ? .010 : .016), uGold: V(0), uNight: V(0), uSharp: V(cheap ? .38 : .11), uExpCpu: V(1), uMB: V(.5), uRep: rep }, { defines: { ...enc, GOLDK: ctx.lite ? '1.6' : '4.2', LOOKP: ctx.lite ? '1.23' : '1.29', LOOKG: ctx.lite ? '1.05' : '1.05', VIGN: ctx.lite ? '0.26' : '0.42', LEAF: ctx.lite ? '0.75' : '1.0', ...(cheap ? { CHEAP: 1, FXAA: 1, ...(ctx.lite ? { SHARP: 1 } : {}) } : {}), ...(hdr ? {} : { CPUEXP: 1 }) } }),
  };
  // Smooth: the same last pass with its curves in a table. A phone draws in tiles: what a pass will cover completely, or nobody reads again, need not
  // travel between the tiles and memory.
  const gl = renderer.getContext(), lite = packed ? createLiteOut({ curve: OUT.slice(OUT.indexOf('vec3 agx('), OUT.indexOf('float h12(')), defines: M.out.defines, target: () => rt(4, 4), values: { uRes: res, uBloom: M.out.uniforms.uBloom, uGrain: M.out.uniforms.uGrain, uSharp: M.out.uniforms.uSharp } }) : null; if (lite) M.out = lite.material;
  const draw = lite ? (m, target) => { renderer.setRenderTarget(target); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); drawPass(renderer, m, target); } : (m, target) => drawPass(renderer, m, target);
  if (!cheap) {
    M.up = pass(UP, { t: V(null), tBase: V(null), uPx: V2(), uW: V(.6) });
    M.comp = pass(COMP, { ...D, tScene: V(null), tAO: V(null), tShaft: V(null), uShaftPx: V2(), uAO: V(1) }, { defines: { ...(useAO ? { USE_AO: 1 } : {}), ...(useShaft ? { USE_SHAFT: 1 } : {}) } });
    M.taa = pass(TAA, { tCur: V(null), tHist: V(null), tDepth: D.tDepth, uRes: res, uJit: V2(), uRep: rep, uBlend: V(1), uClip: V(1.25), uExp: V(1) });
    if (useAO) { M.ao = pass(AO, { ...D, uRes: aoRes, uFull: res, uL: V(new THREE.Vector3()), uRadius: V(2.1) }, { defines: { SLICES: tier.aoSlices, STEPS: tier.aoSteps } }); M.aoBlur = pass(AOBLUR, { ...D, tAO: V(null), uRes: aoRes }); }
    if (useShaft) M.shaft = pass(SHAFT, { ...D, tShadow: V(null), tFar: V(null), uSM: V(ctx.sun.shadow._mats), uSC: V(ctx.sun.shadow._cascadeData), uCam: V(camera.matrixWorld), uEye: V(camera.position), uDust: V(.0003) }, { defines: { CASC: casc, SSTEPS: tier.shafts } });
  }
  const post = ctx.post = { scale: 1, exposure: 1, bias: 1, motionBlur: false, grain: M.out.uniforms.uGrain.value, frameMs: 0, dynamic: !still, reset() { frames = 0; } };
  let W = 0, H = 0, frames = 0, histI = 0, expI = 0, tick = 0, lost = false, time = 0, resizeAt = 0, pending = false;
  // Smooth holds a quicker pace than Low. Its floor is 0.7 of a page pixel.
  const target = ctx.lite ? 23 : ctx.platform?.touch ? 1000 / 30 : 1000 / 60, minScale = ctx.lite ? .5625 : ctx.platform?.touch ? .5 : .6;
  function allocate() {
    const w = canvas.width, h = canvas.height; W = Math.max(8, Math.round(w * post.scale)); H = Math.max(8, Math.round(h * post.scale)); res.value.set(W, H); R.scene.setSize(W, H);
    if (!cheap) { R.comp.setSize(W, H); R.hist.forEach(r => r.setSize(W, H)); if (useAO) { aoRes.value.set(Math.ceil(W * tier.ao), Math.ceil(H * tier.ao)); R.ao.forEach(r => r.setSize(aoRes.value.x, aoRes.value.y)); } if (useShaft) R.shaft.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); }
    let mw = cheap ? W / 2 : W, mh = cheap ? H / 2 : H; R.mips.forEach((r, i) => { mw = Math.max(2, Math.ceil(mw / 2)); mh = Math.max(2, Math.ceil(mh / 2)); r.setSize(mw, mh); R.ups[i]?.setSize(mw, mh); }); lite?.target.setSize(R.mips[0].width, R.mips[0].height); frames = 0;
  }
  // A phone rotating or a browser bar sliding fires many resize events: only the last one reallocates
  ctx.events.on('resize', () => { pending = true; resizeAt = performance.now() + (still || !W ? 0 : 140); });
  // Smooth keeps speed in reserve for walking and crowds.
  const dyn = createDynamicScale({ target, min: minScale, ...(ctx.lite ? { max: .75, step: .88, proof: .08 } : {}) }); post.dyn = dyn; if (!still) post.scale = dyn.scale; post.setScale = s => { post.scale = s; allocate(); };
  function dynamic(now) { if (!post.dynamic || document.hidden) return dyn.skip(); if (dyn.frame(now)) { post.scale = dyn.scale; allocate(); } post.frameMs = dyn.ms; }
  const onLost = () => { lost = true; }, onRestored = () => { lost = false; sky?.restore(); lite?.reset(); W = 0; frames = 0; dyn.skip(); };
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onRestored);
  const VP = new THREE.Matrix4(), prevVP = new THREE.Matrix4(), inv = new THREE.Matrix4(), stable = new THREE.Matrix4(), lastPos = new THREE.Vector3(1e9, 0, 0), lastQ = new THREE.Quaternion(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3(); let refresh = -1, weatherKey = '';
  ctx.render = dt => {
    const now = performance.now(); if (lost || !canvas.width || !canvas.height) return;
    if (!still) dynamic(now); if (!W || (pending && now >= resizeAt)) { pending = false; allocate(); }
    time += dt; tick++; renderer.info.reset(); camera.updateMatrixWorld(); camera.matrixWorld.decompose(pos, quat, scl); stable.copy(camera.projectionMatrix); inv.copy(camera.projectionMatrixInverse); VP.multiplyMatrices(stable, camera.matrixWorldInverse);
    const k = `${ctx.time.hour}|${sky?.weather}`; if (pos.distanceToSquared(lastPos) > (still ? 1e-8 : 36) || Math.abs(quat.dot(lastQ)) < (still ? .9999999 : .9) || (still && (k !== weatherKey || refresh !== sky?.refresh))) frames = 0; weatherKey = k; refresh = sky?.refresh; lastPos.copy(pos); lastQ.copy(quat); frames++;
    U.frame[1] = cheap ? 0 : tick % 64; const pe = camera.projectionMatrix.elements; let jx = 0, jy = 0;
    if (!cheap) { const n = still ? frames : tick % 16 + 1; jx = halton(n, 2) - .5; jy = halton(n, 3) - .5; pe[8] += jx * 2 / W; pe[9] += jy * 2 / H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
    if (sky) { U.sun[3] = sky.shaftRange; sky.upload(); }
    if (ctx.sun?.shadow.schedule) { ctx.sun.shadow.everyFrame = still; ctx.sun.shadow.schedule(); }
    renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(R.scene); renderer.clear(); renderer.render(scene, camera); if (lite) { renderer.setRenderTarget(R.scene); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); }
    let src = R.scene; const o = M.out.uniforms;
    if (!cheap) {
      D.uProj.value.set(1 / pe[0], 1 / pe[5], pe[8], pe[9]); D.uNF.value.set(camera.near, camera.far);
      if (useAO) { M.ao.uniforms.uL.value.copy(ctx.sun ? ctx.sun.position : pos.set(0, 1, 0)).normalize().transformDirection(camera.matrixWorldInverse); drawPass(renderer, M.ao, R.ao[0]); M.aoBlur.uniforms.tAO.value = R.ao[0].texture; drawPass(renderer, M.aoBlur, R.ao[1]); M.comp.uniforms.tAO.value = R.ao[1].texture; }
      if (useShaft) { const u = M.shaft.uniforms; u.tShadow.value = ctx.sun.shadow.map?.depthTexture ?? null; u.tFar.value = sky.farShadow; drawPass(renderer, M.shaft, R.shaft); M.comp.uniforms.tShaft.value = R.shaft.texture; M.comp.uniforms.uShaftPx.value.set(1 / R.shaft.width, 1 / R.shaft.height); }
      M.comp.uniforms.tScene.value = R.scene.texture; drawPass(renderer, M.comp, R.comp);
      camera.projectionMatrix.copy(stable); camera.projectionMatrixInverse.copy(inv);
      rep.value.copy(VP).invert(); rep.value.premultiply(frames === 1 ? VP : prevVP); prevVP.copy(VP);
      const T = M.taa.uniforms; T.tCur.value = R.comp.texture; T.tHist.value = R.hist[histI].texture; T.uJit.value.set(jx, jy); T.uBlend.value = Math.max(still ? .02 : .07, 1 / frames); T.uClip.value = still ? 3.5 : 1.25; histI ^= 1; drawPass(renderer, M.taa, R.hist[histI]); src = R.hist[histI];
    }
    const d = M.down.uniforms; d.tExp.value = R.expo[expI].texture; d.uExpCpu.value = hdr ? (frames < 2 ? .9 : 0) : o.uExpCpu.value; let from = src; for (let i = 0; i < R.mips.length; i++) { d.t.value = from.texture; d.uPx.value.set(1 / from.width, 1 / from.height); d.uFirst.value = i ? 0 : 1; draw(M.down, R.mips[i]); from = R.mips[i]; }
    if (hdr) { const e = M.expo.uniforms; e.t.value = src.texture; e.tPrev.value = R.expo[expI].texture; e.uK.value = still || frames < 3 ? 1 : 1 - Math.exp(-dt * 1.4); e.uBias.value = post.bias; expI ^= 1; draw(M.expo, R.expo[expI]); o.tExp.value = R.expo[expI].texture; }
    else { const L = Math.max(.002, sky.skyColor.g * .55 + sky.sunColor.g * .06); o.uExpCpu.value += (Math.min(11, .53 * L ** -.64) - o.uExpCpu.value) * (still || frames < 3 ? 1 : 1 - Math.exp(-dt * 1.4)); }
    if (lite); else if (cheap) { o.tB0.value = R.mips[0].texture; o.tB1.value = R.mips[1].texture; o.tB2.value = R.mips[2].texture; }
    else { let up = R.mips[R.mips.length - 1]; const u = M.up.uniforms; for (let i = R.ups.length - 1; i >= 0; i--) { u.t.value = up.texture; u.tBase.value = R.mips[i].texture; u.uPx.value.set(1 / up.width, 1 / up.height); drawPass(renderer, M.up, R.ups[i]); up = R.ups[i]; } o.tB0.value = up.texture; }
    if (!cheap && !!M.out.defines.MOTION !== !!post.motionBlur) { if (post.motionBlur) M.out.defines.MOTION = 1; else delete M.out.defines.MOTION; M.out.needsUpdate = true; }
    o.t.value = src.texture; o.uTime.value = still ? .37 : time % 61; o.uGrain.value = post.grain; const sd = sky?.sunDir.y ?? 1; o.uNight.value = sky?.night ?? 0; o.uGold.value = (1 - Math.min(1, Math.max(0, (sd - .08) / .35))) * (1 - o.uNight.value); lite?.prepare(renderer, R.mips, draw); drawPass(renderer, M.out, null);
  };
  return { update() {}, dispose() { canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored); ctx.render = null; for (const r of [R.scene, R.comp, R.shaft, ...(R.hist ?? []), ...(R.ao ?? []), ...R.mips, ...R.ups, ...R.expo]) r?.dispose(); Object.values(M).forEach(m => m.dispose()); lite?.dispose(); } };
}
