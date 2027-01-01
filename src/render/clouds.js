// Sky dome, raymarched clouds, terrain and cloud sun shadows.
// Clouds are marched into a panorama of the upper hemisphere in small tiles per frame, then cross-faded between finished panoramas with
// wind reprojection. Camera motion therefore never smears them, one still frame is already converged, and phones can afford them.
import * as THREE from 'three';
import { UBO, FOG, pass, drawPass } from './chunks.js';
import { SKY_W, SKY_H } from './atmosphere.js';
const SKYVIEW = /* glsl */`
uniform sampler2D tSky; uniform vec4 uSunDir, uMoonDir, uOver;
vec3 skyLookup( vec3 v, vec3 l, float row ) {
	float a = acos( clamp( dot( v.xz, l.xz ) / max( 1e-5, length( v.xz ) * length( l.xz ) ), -1.0, 1.0 ) ), e = asin( clamp( v.y, -1.0, 1.0 ) ) / 1.5707963;
	float s = ( sign( e ) * sqrt( abs( e ) ) * ( e < 0.0 ? 0.5 : 1.0 ) + 0.5 ) / 1.5;
	vec2 p = vec2( sqrt( a / 3.14159265 ) * ${SKY_W - 1}.0 + 0.5, s * ${SKY_H - 1}.0 + 0.5 + row );
	return texture( tSky, p / vec2( ${SKY_W}.0, ${SKY_H * 2}.0 ) ).rgb;
}
// uOver: overcast luminance rgb and amount. uSunDir.w / uMoonDir.w: whether each table is live.
vec3 skyView( vec3 v ) {
	vec3 c = vec3( 0.0022, 0.0032, 0.0056 );
	if ( uSunDir.w > 0.0 ) c += skyLookup( v, uSunDir.xyz, 0.0 );
	if ( uMoonDir.w > 0.0 ) c += skyLookup( v, uMoonDir.xyz, ${SKY_H}.0 );
	return mix( c, uOver.rgb * ( 0.62 + 0.38 * max( v.y, 0.0 ) ), uOver.a );
}
#ifdef ENCODE
#define PENC( c ) sqrt( ( c ) * 0.1 )
#define PDEC( c ) ( ( c ) * ( c ) * 10.0 )
#else
#define PENC( c ) ( c )
#define PDEC( c ) ( c )
#endif
`;
const FIELD = /* glsl */`
uniform sampler3D tShape, tDetail; uniform sampler2D tWeather; uniform vec4 uCloud, uLayer; uniform vec2 uWind;
// uCloud: coverage, density, stratus, cirrus. uLayer: base, thickness
float cloudMap( vec3 p, float h, out float top ) {
	vec2 w = textureLod( tWeather, ( p.xz + uWind ) / 26000.0, 0.0 ).rg;
#ifdef RICH
	// A slow field lifts whole neighbourhoods together, so clouds gather in banks
	float bank = textureLod( tWeather, ( p.zx + uWind.yx ) / 71000.0 + 0.41, 0.0 ).g - 0.5, c = smoothstep( -0.04, 0.46, w.r - 1.0 + uCloud.x + bank * 0.34 ); c = mix( c, 1.0, uCloud.z );
#else
	float c = smoothstep( 0.0, 0.42, w.r - 1.0 + uCloud.x ); c = mix( c, 1.0, uCloud.z );
#endif
	top = mix( mix( 0.26, 1.0, w.g * w.g ) * mix( 0.55, 1.0, c ), 0.8, uCloud.z * 0.7 ); return c;
}
float cloudDensity( vec3 p, float h, bool fine ) {
	if ( h <= 0.0 || h >= 1.0 ) return 0.0;
	float top, c = cloudMap( p, h, top ); if ( c <= 0.01 ) return 0.0;
	float f = h / top; if ( f >= 1.0 ) return 0.0;
	float prof = smoothstep( 0.0, 0.09, f ) * ( 1.0 - f * f * 0.75 ) * ( 1.0 - smoothstep( 0.75, 1.0, f ) );
	vec3 q = p + vec3( uWind.x, 0.0, uWind.y ) * 1.15; q.x += h * 420.0;
	float s = textureLod( tShape, q / vec3( 5600.0, 4400.0, 5600.0 ), 0.0 ).r;
	// Coverage raises the threshold and also thins the edge, so a cloud never ends in a wall where the weather map runs out
#ifdef RICH
	float d = saturate( ( s * prof - ( 1.0 - c ) * 0.76 ) / ( 0.24 + 0.76 * c ) ) * smoothstep( 0.04, 0.46, c );
#else
	float d = saturate( ( s * prof - ( 1.0 - c ) * 0.82 ) / ( 0.18 + 0.82 * c ) ) * smoothstep( 0.0, 0.32, c );
#endif
	if ( d <= 0.0 ) return 0.0;
	d = saturate( d * 1.9 );
	if ( fine ) {
		// Detail finer than the march can resolve fades to its mean with distance instead of tearing the edge
		float fd = smoothstep( 7000.0, 20000.0, length( p.xz ) ), e = textureLod( tShape, q.zxy / 1730.0, 0.0 ).r * 0.45 + mix( textureLod( tDetail, q / 610.0, 0.0 ).r, 0.5, fd * 0.6 ) * 0.33 + mix( textureLod( tDetail, q.yzx / 233.0, 0.0 ).r, 0.5, fd ) * 0.22;
#ifdef RICH
		// A cloud ends in a thin veil, not a wall: density climbs slowly inwards, and torn shreds of the finest noise hang in the rim
		float e0 = e, rim = d; e = mix( 1.0 - e, e, saturate( f * 6.0 ) ); e = saturate( ( 1.0 - e ) * 1.55 - 0.17 ) * mix( 1.0, 0.86, c );
		d *= mix( 0.50, 1.0, c ); d = saturate( ( d - e ) / ( 1.0 - e ) );
		float core = smoothstep( 0.0, 0.72, d ), shred = smoothstep( 0.0, 0.35, rim ) * ( 1.0 - core ) * smoothstep( 0.46, 0.80, 1.0 - e0 ); d = d * mix( 0.07, 1.0, core * core ) + shred * 0.045;
#else
		e = mix( 1.0 - e, e, saturate( f * 6.0 ) ); // Small clouds are mostly edge: they erode harder and stay thin
		e = saturate( ( 1.0 - e ) * 1.55 - 0.17 ) * mix( 1.0, 0.86, c ); d *= mix( 0.62, 1.0, c ); d = saturate( ( d - e ) / ( 1.0 - e ) ); float core = smoothstep( 0.0, 0.65, d ); d *= mix( 0.12, 1.0, core * core ); // a veil at the rim
#endif
	}
	return d * uCloud.y * mix( 0.45, 1.0, saturate( f * 2.5 ) );
}
`;
const MARCH = /* glsl */`
${SKYVIEW}${FIELD}
uniform sampler2D tCirrus; uniform vec3 uLight, uSunE, uSunHi, uAmbTop, uAmbBot; uniform vec4 uTile; uniform float uFlash;
float hg( float c, float g ) { float k = g * g; return ( 1.0 - k ) * 0.0795775 / pow( 1.0 + k - 2.0 * g * c, 1.5 ); }
const float RE = 6360000.0;
float shell( float mu, float h ) { float b = RE * mu; return ( 2.0 * RE * h + h * h ) / ( b + sqrt( b * b + 2.0 * RE * h + h * h ) ); }
void main() {
	vec2 pu = uTile.xy + uv * uTile.zw; float az = pu.x * 6.2831853, el = pu.y * pu.y * 1.5707963;
	vec3 v = vec3( cos( az ) * cos( el ), sin( el ), sin( az ) * cos( el ) ), sky = skyView( v );
	float c = dot( v, uLight ), t0 = shell( v.y, uLayer.x ), t1 = shell( v.y, uLayer.x + uLayer.y ), T = 1.0, tw = 0.0, ts = 0.0; vec3 L = vec3( 0.0 );
	float tEnd = t0 + 30000.0; t1 = min( t1, tEnd );
	float far = exp( - t0 / 42000.0 );
	if ( t0 < 90000.0 ) {
		float dt = min( t1 - t0, 15000.0 ) / float( STEPS ), t = t0 + dt * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
		float ph0 = mix( min( hg( c, 0.70 ), 0.55 ), hg( c, -0.2 ), 0.35 ) + 0.10 * hg( c, 0.88 ), ph1 = mix( hg( c, 0.42 ), hg( c, -0.12 ), 0.35 ), ph2 = hg( c, 0.15 );
		float sub = 1.0;
		for ( int i = 0; i < STEPS * 4; i ++ ) {
			if ( t > t1 || T < 0.012 ) break;
			vec3 p = v * t; float a = p.y + t * t * ( 1.0 - v.y * v.y ) / ( 2.0 * RE ), h = ( a - uLayer.x ) / uLayer.y; p.y = a;
			float d = cloudDensity( p, h, false );
			if ( d > 0.0 && sub > 0.9 ) { sub = 0.22; t -= dt * 0.78; continue; } // entered a cloud: back up and take short steps
			if ( d > 0.0 ) d = cloudDensity( p, h, true );
			d *= smoothstep( tEnd, tEnd - 9000.0, t ); float st = dt * sub;
			if ( d > 0.0005 ) {
				float od = 0.0, s = 24.0, q = 0.0;
				for ( int k = 0; k < LSTEPS; k ++ ) { q += s; vec3 lp = p + uLight * q; od += cloudDensity( lp, ( lp.y - uLayer.x ) / uLayer.y, k < 2 ) * s; q += s * 0.35; s *= 2.0; }
				float pow_ = mix( 1.0, 1.0 - exp( - ( od + d * 60.0 ) * 1.6 ), 0.55 * saturate( 0.6 - c * 0.6 ) );
				vec3 S = uSunE * ( ph0 * exp( - od ) + 1.2 * ph1 * exp( - od * 0.42 ) + 1.15 * ph2 * exp( - od * 0.17 ) ) * 1.75 * pow_;
#ifdef RICH
				// Volume: crevices and bases lose the sky, crowns keep it
				S *= 1.10 - 0.16 * exp( - od * 0.6 ) * saturate( 1.0 - h * 2.2 ); S += mix( uAmbBot, uAmbTop, saturate( h * 1.5 ) ) * ( 0.26 + 0.82 * saturate( h * 1.5 ) ) * exp( - d * 26.0 );
#else
				S *= mix( 0.42, 1.0, smoothstep( 0.02, 0.42, h ) ); S += mix( uAmbBot, uAmbTop, saturate( h * 1.5 ) ) * ( 0.42 + 0.58 * saturate( h * 1.6 ) ) * exp( - d * 14.0 );
#endif
				S += vec3( 0.75, 0.82, 1.0 ) * uFlash * exp( - od * 0.2 );
				float a_ = 1.0 - exp( - d * st ); L += S * a_ * T; tw += t * a_ * T; ts += a_ * T; T *= 1.0 - a_;
			} else if ( sub < 0.9 ) sub += 0.06;
			t += dt * sub * ( 1.0 + ( t - t0 ) * 0.00006 );
		}
		if ( ts > 0.0 ) far = exp( - tw / ts / 42000.0 );
		L = mix( sky * ( 1.0 - T ), L, far );
		// Under a full deck single scattering says little: relight from the diffuse luminance, keeping the relief of the march
		float relief = dot( L, vec3( 0.333 ) ) / max( 1e-4, dot( uOver.rgb, vec3( 0.333 ) ) * ( 1.0 - T ) + 1e-5 );
		L = mix( L, uOver.rgb * ( 1.0 - T ) * ( 0.5 + 0.3 * v.y + 0.32 * clamp( relief, 0.0, 1.9 ) ) + uFlash * 0.12 * ( 1.0 - T ), uOver.a * 0.85 );
		float fade = smoothstep( 90000.0, 45000.0, t0 ); L *= fade; T = mix( 1.0, T, fade );
	}
	float tc = shell( v.y, 8200.0 );
	if ( uCloud.w > 0.0 && tc < 160000.0 ) {
		vec2 p = ( v.xz * tc + uWind * 1.7 ) / 39000.0; p = mat2( 0.82, 0.57, -0.57, 0.82 ) * p;
		float k = texture( tCirrus, p ).r, k2 = texture( tCirrus, p * 3.1 + 0.37 ).r; float pm = textureLod( tWeather, p * 0.31 + 0.6, 0.0 ).g; k = saturate( k * 0.8 + k * k2 * 1.1 - 0.07 ) * smoothstep( 0.25, 0.75, pm );
		float a = saturate( k * uCloud.w ) * 0.72 * exp( - tc / 70000.0 );
		vec3 S = uSunHi * ( min( hg( c, 0.62 ), 0.5 ) * 0.5 + 0.105 ) + uAmbTop * 0.5; L += T * a * mix( sky, S, exp( - tc / 60000.0 ) ); T *= 1.0 - a;
	}
	o = vec4( PENC( L ), T );
}`;
const FAR = /* glsl */`
${FIELD}
uniform sampler2D tHeight; uniform vec3 uLight; uniform float uHalf, uCloudShade;
void main() {
	vec2 p = ( uv * 2.0 - 1.0 ) * uHalf, dir = uLight.xz; float len = max( 1e-3, length( dir ) ), te = uLight.y / len, t = 14.0, best = -999.0, soft = 2.0; dir /= len;
	for ( int i = 0; i < 56; i ++ ) { vec2 q = p + dir * t; if ( max( abs( q.x ), abs( q.y ) ) > uHalf ) break; float h = textureLod( tHeight, q / ( 2.0 * uHalf ) + 0.5, 0.0 ).r - t * te; if ( h > best ) { best = h; soft = 1.5 + t * 0.018; } t *= 1.09; t += 1.0; }
	float od = 0.0; if ( uCloudShade > 0.0 ) for ( int i = 0; i < 5; i ++ ) { float h = ( float( i ) + 0.5 ) * 0.2; vec3 q = vec3( p.x, 0.0, p.y ) + uLight * ( ( uLayer.x + h * uLayer.y ) / max( 0.08, uLight.y ) ); od += cloudDensity( vec3( q.x, uLayer.x + h * uLayer.y, q.z ), h, false ); }
	float shade = mix( 1.0, exp( - od * 34.0 ), uCloudShade );
	#ifdef DRIFT
	// On a fair day the small clouds overhead lay slow pools of shade on the land, so that no wide view is lit evenly.
	{ vec2 q = p + uWind; float n = textureLod( tShape, vec3( q / 1150.0, 0.31 ), 0.0 ).r * 0.7 + textureLod( tShape, vec3( q / 390.0, 0.63 ), 0.0 ).r * 0.3; shade = min( shade, 1.0 - 0.58 * smoothstep( 0.56, 0.68, n ) * smoothstep( 0.26, 0.42, uLight.y ) * ( 1.0 - uCloud.z ) ); }
	#endif
	o = vec4( best, shade, soft, 1.0 );
}`;
const DOME_V = 'out vec3 vRay; void main() { vec4 p = vec4( position.xy, 1.0, 1.0 ); vec3 r = vec3( ( p.x + projectionMatrix[2][0] ) / projectionMatrix[0][0], ( p.y + projectionMatrix[2][1] ) / projectionMatrix[1][1], -1.0 ); vRay = ( vec4( r, 0.0 ) * viewMatrix ).xyz; gl_Position = p; }';
const DOME_F = /* glsl */`
precision highp sampler3D;
#define saturate( a ) clamp( a, 0.0, 1.0 )
${UBO}${FOG}${SKYVIEW}
in vec3 vRay; uniform sampler2D tPanoA, tPanoB, tPanoE; uniform sampler3D tShape; uniform vec2 tWind, uGain; uniform float uMix, uEnv, uStars, uTime, uBaseH, uPixel; uniform vec4 uPano; uniform vec3 uSunDisc, uMoonLit, uGround; uniform vec2 uDriftA, uDriftB;
vec4 pano( sampler2D t, vec3 v, vec2 drift ) {
	vec3 q = v; q.xz += drift * v.y / uBaseH; q = normalize( q );
	vec2 p = vec2( atan( q.z, q.x ) / 6.2831853, sqrt( max( 0.0, asin( clamp( q.y, 0.0, 1.0 ) ) ) / 1.5707963 ) ); vec4 c = textureLod( t, vec2( fract( p.x ), p.y ), 0.0 ); c.rgb = PDEC( c.rgb );
	#ifndef COARSE
	// Dissolves the march's jitter without a separate blur pass
	vec2 e = 0.75 / vec2( textureSize( t, 0 ) ); vec4 s = textureLod( t, vec2( p.x + e.x, p.y + e.y * 0.4 ), 0.0 ) + textureLod( t, vec2( p.x - e.x, p.y - e.y * 0.4 ), 0.0 ) + textureLod( t, vec2( p.x - e.x * 0.4, p.y + e.y ), 0.0 ) + textureLod( t, vec2( p.x + e.x * 0.4, p.y - e.y ), 0.0 ); c = mix( c, s * 0.25, 0.8 );
	#endif
	return c;
}
vec3 h3( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
vec3 stars( vec3 v ) {
	float a = uTime * 0.0006; vec3 r = v; r.xy = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) ) * r.xy; vec3 s = vec3( 0.0 );
	for ( int l = 0; l < 2; l ++ ) { float f = l == 0 ? 62.0 : 130.0; vec3 c = floor( r * f ), hh = h3( c + float( l ) * 71.0 ); vec3 p = normalize( c + 0.2 + 0.6 * h3( c + 17.0 ) ); float d = length( p - r ) / uPixel;
#ifdef RICH
		float m = pow( hh.x, l == 0 ? 22.0 : 12.0 ) * ( l == 0 ? 1.0 : 0.16 ) * step( l == 0 ? 0.62 : 0.80, hh.y ); s += m * exp( - d * d * 2.6 ) * mix( vec3( 1.0, 0.82, 0.66 ), vec3( 0.72, 0.84, 1.0 ), hh.z ); }
#else
		float m = pow( hh.x, l == 0 ? 16.0 : 9.0 ) * ( l == 0 ? 1.0 : 0.22 ) * step( 0.45, hh.y ); s += m * exp( - d * d * 1.5 ) * mix( vec3( 1.0, 0.82, 0.66 ), vec3( 0.72, 0.84, 1.0 ), hh.z ); }
#endif
	float band = exp( - pow( abs( dot( r, normalize( vec3( 0.45, 0.35, 0.82 ) ) ) ) * 4.2, 2.0 ) ), n = textureLod( tShape, r * 1.7, 0.0 ).r, n2 = textureLod( tShape, r * 4.9 + 0.3, 0.0 ).r;
	return s * 0.26 + vec3( 0.75, 0.85, 1.1 ) * band * ( 0.2 + 0.8 * n ) * mix( 0.4, 1.0, n2 ) * smoothstep( 0.15, 0.7, n * 0.5 + n2 * 0.5 ) * 0.012;
}
void main() {
	vec3 v = normalize( vRay ), u = normalize( vec3( v.x, max( v.y, 0.0008 ), v.z ) ); vec3 c = skyView( u );
	if ( uEnv > 0.5 ) { vec4 k = pano( tPanoE, u, vec2( 0.0 ) ); c = c * k.a + min( k.rgb, vec3( 5.0 ) ); c = mix( vec3( dot( c, vec3( 0.3, 0.55, 0.15 ) ) ), c, 0.72 ); // shade reads as neutral, not navy
		 if ( v.y < 0.0 ) c = mix( c, uGround, smoothstep( 0.0, -0.09, v.y ) ); gl_FragColor = vec4( c, 1.0 ); return; }
	#ifdef RICH
	float day = smoothstep( 0.12, 0.45, uSunDir.y ) * uSunDir.w * ( 1.0 - uOver.a ); { float low = exp( - 2.6 * max( v.y, 0.0 ) ); c = mix( c, dot( c, vec3( 0.3, 0.55, 0.15 ) ) * vec3( 0.84, 1.02, 1.12 ), 0.66 * low * day ) * ( 1.0 + ( 0.50 + 0.95 * low ) * day ); } // bright summer haze above the hills
	#endif
	float md = dot( v, uMoonDir.xyz ), mr = 0.0135; vec3 body = vec3( 0.0 );
	float mm = 0.0;
	if ( uStars > 0.001 && v.y > -0.01 ) {
		if ( md > 0.99 ) { vec3 mx = normalize( cross( vec3( 0.0, 1.0, 0.0 ), uMoonDir.xyz ) ), my = cross( uMoonDir.xyz, mx ); vec2 q = vec2( dot( v, mx ), dot( v, my ) ) / mr; float r2 = dot( q, q ); mm = 1.0 - smoothstep( 0.9, 1.1, r2 );
			if ( r2 < 1.1 ) { vec3 n = vec3( q, sqrt( max( 0.0, 1.0 - r2 ) ) ); float lit = saturate( dot( n, normalize( vec3( -0.42, 0.18, 0.82 ) ) ) * 1.6 ), mar = textureLod( tShape, n * 0.21 + 0.13, 0.0 ).r, cr = textureLod( tShape, n * 0.9 + 0.4, 0.0 ).r; body += uMoonLit * mm * ( lit + 0.012 ) * mix( 0.42, 1.0, smoothstep( 0.3, 0.72, mar ) ) * ( 0.78 + 0.35 * cr ); }
			body += uMoonLit * 0.010 * exp( - max( 0.0, sqrt( r2 ) - 1.0 ) * 0.55 ); }
		body += stars( v ) * uStars * ( 1.0 - mm ) * smoothstep( 0.0, 0.25, v.y );
	}
	float sd = acos( clamp( dot( v, uSunDir.xyz ), -1.0, 1.0 ) ) / 0.0062;
	if ( sd < 1.2 ) body += uSunDisc * ( 1.0 - smoothstep( 0.92, 1.08, sd ) ) * ( 0.45 + 0.55 * sqrt( max( 0.0, 1.0 - sd * sd ) ) );
	#ifdef SOFT
	// The panorama is coarser than the screen: fray the cloud edges. The noise lives on a sphere, because on the flat
	// cloud plane it foreshortens into horizontal streaks away from the zenith
	vec3 fp = u * 3400.0 + vec3( tWind.x, 0.0, tWind.y ) * 0.6; float w1 = textureLod( tShape, fp / 1500.0, 0.0 ).r - 0.5, w2 = textureLod( tShape, fp.zxy / 640.0 + 0.3, 0.0 ).r - 0.5; vec3 u0 = u; u = normalize( u + ( vec3( w1, w2 * 0.6, -w1 ) + vec3( w2, w1 * 0.5, w2 ) * 0.6 ) * 0.0034 );
	#endif
	vec4 k = pano( tPanoB, u, uDriftB ); k.rgb *= uGain.y; if ( uMix < 1.0 ) { vec4 ka = pano( tPanoA, u, uDriftA ); ka.rgb *= uGain.x; k = mix( ka, k, uMix ); }
	#ifdef SOFT
	{ float ed = 4.0 * k.a * ( 1.0 - k.a ), na = saturate( k.a + ed * ( w1 * 0.40 + w2 * 0.45 ) ); k.rgb *= ( 1.0 - na ) / max( 1e-3, 1.0 - k.a ); k.a = na; u = u0; }
	#endif
	#ifdef RICH
		k.rgb *= 1.0 + 0.32 * day; // clouds keep up with the brighter air
	#endif
	c = ( c + body * ( 1.0 - uOver.a ) ) * k.a + k.rgb;
	// Low fog reaches to the horizon; the haze itself is already in the sky table
	vec3 add, tr; twFogSegment( cameraPosition, u * 5000.0, 0.0, add, tr ); vec3 fogged = c * tr + add;
	c = mix( twHorizon( v ) * tr + add, fogged, smoothstep( -0.002, 0.035, v.y ) );
	#ifdef ENCODE
		c = sqrt( c * 0.1 );
	#endif
	#ifdef TW_DITHER
		// The frame keeps six bits a colour within each doubling on the lightest tier (see post.js): a grain of one step hides the steps in smooth sky
		c *= 1.0 + ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) + vec3( 0.0, 0.37, 0.71 ) ) ) - 0.5 ) * vec3( 0.0117, 0.0117, 0.0234 );
	#endif
	gl_FragColor = vec4( c, 1.0 );
}`;
const bin = async f => { const r = await fetch(`./assets/sky/${f}`); if (!r.ok) throw new Error(`sky ${f}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
export async function createClouds(ctx, { width, height, steps, lsteps, tilePixels, hdr, farSize, envWidth }) {
  const { renderer, headless: still } = ctx, H = THREE.HalfFloatType, type = hdr ? H : THREE.UnsignedByteType;
  const [sh, de, we, ci] = await Promise.all(['shape.r8', 'detail.r8', 'weather.rg8', 'cirrus.r8'].map(bin));
  const set = (t, fmt, mips) => { t.format = fmt; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (t.isData3DTexture) t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = !!mips; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const tShape = set(new THREE.Data3DTexture(sh, 128, 128, 128), THREE.RedFormat), tDetail = set(new THREE.Data3DTexture(de, 32, 32, 32), THREE.RedFormat);
  const tWeather = set(new THREE.DataTexture(we, 512, 512), THREE.RGFormat), tCirrus = set(new THREE.DataTexture(ci, 1024, 1024), THREE.RedFormat, true);
  const skyData = new Uint16Array(SKY_W * SKY_H * 2 * 4), tSky = new THREE.DataTexture(skyData, SKY_W, SKY_H * 2, THREE.RGBAFormat, H); tSky.magFilter = tSky.minFilter = THREE.LinearFilter;
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const mk = () => { const t = rt(width, height, { wrapS: THREE.RepeatWrapping }); t.drift = new THREE.Vector2(); t.light = 1; return t; };
  let A = mk(), B = mk(), C = mk(); const E = rt(envWidth, envWidth / 4, { wrapS: THREE.RepeatWrapping }), Q = still ? null : rt(width / 4, height / 4, { wrapS: THREE.RepeatWrapping });
  const defines = { ...(hdr ? {} : { ENCODE: 1 }), ...(ctx.lite ? {} : { RICH: 1 }) }; // Smooth keeps its own, settled look
  const shared = { tSky: { value: tSky }, uSunDir: { value: new THREE.Vector4() }, uMoonDir: { value: new THREE.Vector4() }, uOver: { value: new THREE.Vector4() }, tShape: { value: tShape }, tDetail: { value: tDetail }, tWeather: { value: tWeather },
    uCloud: { value: new THREE.Vector4() }, uLayer: { value: new THREE.Vector4(1350, 1900, 0, 0) }, uWind: { value: new THREE.Vector2() } };
  const mu = { ...shared, tCirrus: { value: tCirrus }, uLight: { value: new THREE.Vector3() }, uSunE: { value: new THREE.Color() }, uSunHi: { value: new THREE.Color() }, uAmbTop: { value: new THREE.Color() }, uAmbBot: { value: new THREE.Color() }, uTile: { value: new THREE.Vector4(0, 0, 1, 1) }, uFlash: { value: 0 } };
  const march = pass(MARCH, mu, { defines: { ...defines, STEPS: steps, LSTEPS: lsteps } }), marchE = pass(MARCH, mu, { defines: { ...defines, STEPS: 28, LSTEPS: 3 } });
  const copyMat = pass('uniform sampler2D t; void main() { o = texture( t, uv ); }', { t: { value: E.texture } });
  // Cubic B-spline in four bilinear taps: a quarter-size panorama stretches into soft clouds, not squares
  const primeMat = pass(`uniform sampler2D t; void main() { vec2 s = vec2( textureSize( t, 0 ) ), p = uv * s - 0.5, f = fract( p ), i = floor( p ), g = 1.0 - f;
	vec2 w0 = g * g * g / 6.0, w1 = ( 4.0 - 6.0 * f * f + 3.0 * f * f * f ) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, x = ( i - 0.5 + w1 / a ) / s, y = ( i + 1.5 + w3 / b ) / s;
	o = ( textureLod( t, x, 0.0 ) * a.x + textureLod( t, vec2( y.x, x.y ), 0.0 ) * b.x ) * a.y + ( textureLod( t, vec2( x.x, y.y ), 0.0 ) * a.x + textureLod( t, y, 0.0 ) * b.x ) * b.y; }`, { t: { value: Q?.texture } });
  // Terrain height for long shadows
  const N = Math.round(Math.sqrt(ctx.ground.height.length)), hh = new Uint16Array(N * N); for (let i = 0; i < hh.length; i++) hh[i] = THREE.DataUtils.toHalfFloat(ctx.ground.height[i]);
  const tHeight = new THREE.DataTexture(hh, N, N, THREE.RedFormat, H); tHeight.magFilter = tHeight.minFilter = THREE.LinearFilter; tHeight.needsUpdate = true;
  const farRT = rt(hdr ? farSize : 1, hdr ? farSize : 1), farMat = pass(FAR, { ...shared, tHeight: { value: tHeight }, uLight: mu.uLight, uHalf: { value: 1024 }, uCloudShade: { value: .85 } }, { defines: ctx.lite ? {} : { DRIFT: 1 } });
  const du = { ...shared, tPanoA: { value: A.texture }, tPanoB: { value: B.texture }, tPanoE: { value: E.texture }, tWind: shared.uWind, uGain: { value: new THREE.Vector2(1, 1) }, uMix: { value: 1 }, uEnv: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 }, uBaseH: { value: 1800 }, uPixel: { value: .001 }, uPano: { value: new THREE.Vector4() },
    uSunDisc: { value: new THREE.Color() }, uMoonLit: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uDriftA: { value: new THREE.Vector2() }, uDriftB: { value: new THREE.Vector2() } };
  const domeMat = (u, more = {}) => new THREE.ShaderMaterial({ uniforms: u, defines: { ...defines, ...more, ...(hdr && width > 1600 ? { SOFT: 1 } : {}) }, vertexShader: DOME_V, fragmentShader: DOME_F, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, toneMapped: false, fog: false });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mkDome = m => { const d = new THREE.Mesh(geo, m); d.frustumCulled = false; d.renderOrder = 1000; d.name = 'sky'; d.raycast = () => {}; return d; };
  const dome = mkDome(domeMat(du, ctx.lite && hdr ? { TW_DITHER: 1 } : {})), envScene = new THREE.Scene(), envDome = mkDome(domeMat({ ...du, uEnv: { value: 1 } }, { COARSE: 1 })); envDome.material.side = dome.material.side = THREE.DoubleSide; envScene.add(envDome);
  let tile = 0, order = null, primed = false, eager = false; const size = Math.max(32, Math.round(Math.sqrt(tilePixels) / 32) * 32), cols = Math.ceil(width / size), rows = Math.ceil(height / size);
  const drawTile = (t, x, y, w, h, m = march) => { t.viewport.set(x, y, w, h); t.scissor.set(x, y, w, h); t.scissorTest = true; mu.uTile.value.set(x / t.width, y / t.height, w / t.width, h / t.height); drawPass(renderer, m, t); };
  const wind = shared.uWind.value;
  // How bright clouds are under the present light; finished panoramas are rescaled by it, so a storm or dusk never shows old sunlit clouds
  const lum = c => c.r * .3 + c.g * .5 + c.b * .2, light = () => { const O = shared.uOver.value; return Math.max(1e-6, (lum(mu.uSunE.value) * .16 + lum(mu.uAmbTop.value)) * (1 - O.w) + (O.x * .3 + O.y * .5 + O.z * .2) * O.w); }, gain = t => Math.min(4, Math.max(.05, light() / t.light));
  const api = {
    dome, envScene, shared, mu, du, farRT, farMat, skyData, tSky, E,
    renderEnv() { drawTile(E, 0, 0, E.width, E.height, marchE); },
    renderFar() { if (hdr) { farRT.viewport.set(0, 0, farRT.width, farRT.height); drawPass(renderer, farMat, farRT); } },
    // Still views: a coarse panorama everywhere, full detail where the camera (or a reflection of its view) looks
    renderStill(cam) {
      B.scissorTest = false; B.viewport.set(0, 0, width, height); drawPass(renderer, copyMat, B); const v = new THREE.Vector3(), seen = new Set(), n = 48;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { v.set(i / n * 2.04 - 1.02, j / n * 2.04 - 1.02, .5).unproject(cam).sub(cam.position).normalize(); const p = Math.sqrt(Math.abs(Math.asin(v.y)) / (Math.PI / 2)), a = ((Math.atan2(v.z, v.x) / (2 * Math.PI)) % 1 + 1) % 1; if (v.y > -.35) seen.add(Math.min(cols - 1, a * width / size | 0) + cols * Math.min(rows - 1, p * height / size | 0)); }
      for (const k of seen) { const x = k % cols * size, y = (k / cols | 0) * size; drawTile(B, x, y, Math.min(size, width - x), Math.min(size, height - y)); }
      B.drift.copy(wind); B.light = light(); du.tPanoB.value = B.texture; du.uMix.value = 1; primed = true; api.drift();
    },
    drift() { du.uDriftA.value.copy(wind).sub(A.drift); du.uDriftB.value.copy(wind).sub(B.drift); du.uGain.value.set(gain(A), gain(B)); },
    // Live: a few tiles per frame, horizon-first order does not matter because a panorama is only shown once complete
    updateLive() {
      if (!primed) { primed = eager = true; drawTile(Q, 0, 0, Q.width, Q.height); for (const t of [A, B]) { t.scissorTest = false; t.viewport.set(0, 0, width, height); drawPass(renderer, primeMat, t); t.drift.copy(wind); t.light = light(); } tile = 0; }
      for (let n = eager ? 4 : 1; n--;) api.tile();
      du.uMix.value = Math.min(1, tile / (cols * rows - 1)); api.drift();
    },
    tile() {
      if (tile === 0) { C.drift.copy(wind); C.light = light(); order = { x: wind.x, y: wind.y }; }
      const kx = wind.x, ky = wind.y; wind.set(order.x, order.y); const x = tile % cols * size, y = (tile / cols | 0) * size; drawTile(C, x, y, Math.min(size, width - x), Math.min(size, height - y)); wind.set(kx, ky);
      if (++tile >= cols * rows) { tile = 0; const a = A; A = B; B = C; C = a; eager = false; du.tPanoA.value = A.texture; du.tPanoB.value = B.texture; }
    },
    invalidate() { primed = false; tile = 0; },
    dispose() { for (const t of [A, B, C, E, Q, farRT]) t?.dispose(); for (const t of [tShape, tDetail, tWeather, tCirrus, tSky, tHeight]) t.dispose(); for (const m of [march, marchE, copyMat, primeMat, farMat, dome.material, envDome.material]) m.dispose(); geo.dispose(); },
  };
  return api;
}
