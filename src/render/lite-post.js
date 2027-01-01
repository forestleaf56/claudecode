// The last pass of the lightest tier, laid out for a phone. The picture is the one post.js would draw: the filmic curve, the grade and the
// display curve are baked into a small table that is redrawn only when the hour changes them, the three bloom levels are added up once at
// their own small size, and the exposure is read at the corners of the screen instead of in every pixel.
import * as THREE from 'three';
import { pass, drawPass } from './chunks.js';
const N = 32, K = 0.6; // table side; input = sqrt( c / ( c + K ) ), which spends the steps where the eye sees them
const HEAD = 'precision highp float; precision highp int; precision highp sampler2D;\n#define saturate( a ) clamp( a, 0.0, 1.0 )\n';
const OUT = /* glsl */`${HEAD}
in vec2 uv; flat in float vE; layout(location = 0) out vec4 o;
uniform sampler2D t, tBloom, tLut; uniform vec2 uRes; uniform float uBloom, uTime, uGrain, uSharp;
const mediump vec3 LUM = vec3( 0.3, 0.55, 0.15 );
mediump vec3 S( vec2 p ) { vec3 c = textureLod( t, p, 0.0 ).rgb * vE; return c / ( 1.0 + dot( c, LUM ) ); }
mediump float Y( mediump vec3 c ) { return sqrt( dot( c, LUM ) ); }
void main() {
	vec2 e = 1.0 / uRes, h = 0.5 * e; mediump vec3 c, m = S( uv ), a = S( uv + vec2( - h.x, h.y ) ), b = S( uv + h ), d = S( uv - h ), f = S( uv + vec2( h.x, - h.y ) ), sum = a + b + d + f;
	mediump float ym = Y( m ), ya = Y( a ), yb = Y( b ), yd = Y( d ), yf = Y( f ), lo = min( ym, min( min( ya, yb ), min( yd, yf ) ) ), hi = max( ym, max( max( ya, yb ), max( yd, yf ) ) ); c = m;
	// Along the edge, with y pointing up. With the wrong sign on x it runs across slanted edges, and every lone bright dot becomes a cross.
	if ( hi - lo >= max( 0.02, hi * 0.09 ) ) { vec2 dir = vec2( ( ya + yb ) - ( yd + yf ), ( ya + yd ) - ( yb + yf ) ); float rr = 1.0 / ( min( abs( dir.x ), abs( dir.y ) ) + max( ( ya + yb + yd + yf ) * 0.03, 0.0078 ) ); dir = clamp( dir * rr, -6.0, 6.0 ) * e;
		mediump vec3 r1 = 0.5 * ( S( uv - dir / 6.0 ) + S( uv + dir / 6.0 ) ), r2 = r1 * 0.5 + 0.25 * ( S( uv - dir * 0.5 ) + S( uv + dir * 0.5 ) ); mediump float y = Y( r2 ); c = ym - y > 0.5 * ( hi - lo ) ? m : y < lo || y > hi ? r1 : r2; } // a small light that the search runs out of is no edge: leave it whole
	// The frame is small and gets stretched: put back the contrast that stretching takes, from the texels already read. Strong contours
	// get less, and the result stays near the range of its neighbours, so roofs and posts gain no halo.
	{ mediump vec3 lm = min( m, min( min( a, b ), min( d, f ) ) ), hm = max( m, max( max( a, b ), max( d, f ) ) ), rg = ( hm - lm ) * 0.45; c = clamp( c + ( m - sum * 0.25 ) * ( uSharp / ( 1.0 + 5.0 * ( hi - lo ) ) ), max( lm - rg, 0.0 ), min( hm + rg, vec3( 0.995 ) ) ); }
	highp vec3 l = c / max( 0.004, 1.0 - dot( c, LUM ) ) + textureLod( tBloom, uv, 0.0 ).rgb * ( vE * uBloom ); mediump vec2 q = uv - 0.5; l *= 1.0 - VIGN * smoothstep( 0.12, 0.62, dot( q, q ) * 1.15 );
	vec3 x = sqrt( l / ( l + ${K} ) ) * ${N - 1}.0; float z = min( floor( x.b ), ${N - 2}.0 ); vec2 w = vec2( ( x.r + 0.5 + z * ${N}.0 ) / ${N * N}.0, ( x.g + 0.5 ) / ${N}.0 );
	c = mix( textureLod( tLut, w, 0.0 ).rgb, textureLod( tLut, w + vec2( ${(1 / N).toFixed(6)}, 0.0 ), 0.0 ).rgb, x.b - z );
	highp vec3 r = fract( ( gl_FragCoord.xyx + fract( uTime ) * 311.0 ) * 0.1031 ); r += dot( r, r.yzx + 33.33 ); mediump float g = ( fract( ( r.x + r.y ) * r.z ) - 0.5 ) * 1.414;
	o = vec4( c + g * ( uGrain * ( 1.0 - 0.7 * dot( c, vec3( 0.3, 0.59, 0.11 ) ) ) + 0.5 / 255.0 ), 1.0 );
}`;
const SUM = /* glsl */`uniform sampler2D tB0, tB1, tB2;
vec3 tent( sampler2D m, vec2 p ) { vec2 e = 0.5 / vec2( textureSize( m, 0 ) ); return ( textureLod( m, p + e, 0.0 ).rgb + textureLod( m, p - e, 0.0 ).rgb + textureLod( m, p + vec2( e.x, -e.y ), 0.0 ).rgb + textureLod( m, p + vec2( -e.x, e.y ), 0.0 ).rgb ) * 0.25; }
void main() { o = vec4( textureLod( tB0, uv, 0.0 ).rgb * 0.25 + tent( tB1, uv ) * 0.35 + tent( tB2, uv ) * 0.4, 1.0 ); }`;
// curve: the source of post.js's `vec3 agx( vec3 )` with its uniforms uGold and uNight
export function createLiteOut({ curve, defines, values, target }) {
  const v = value => ({ value }), lut = new THREE.WebGLRenderTarget(N * N, N, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), sum = target();
  const bake = pass(`uniform float uGold, uNight;\n${curve}
void main() { vec2 p = floor( gl_FragCoord.xy ); vec3 x = vec3( mod( p.x, ${N}.0 ), p.y, floor( p.x / ${N}.0 ) ) / ${N - 1}.0; x *= x; vec3 c = min( ${K} * x / max( 1.0 - x, 1e-4 ), vec3( 400.0 ) );
	float l = max( c.r, max( c.g, c.b ) ), q = max( 0.0, l - 1.4 ); c *= ( min( l, 1.4 ) + q / ( 1.0 + q * 0.22 ) ) / max( l, 1e-4 );
	c = agx( c ); o = vec4( saturate( mix( 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, 12.92 * c, step( c, vec3( 0.0031308 ) ) ) ), 1.0 ); }`, { uGold: v(-1), uNight: v(-1) }, { defines });
  const add = pass(SUM, { tB0: v(null), tB1: v(null), tB2: v(null) }), out = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, defines,
    uniforms: { t: v(null), tBloom: v(sum.texture), tLut: v(lut.texture), tExp: v(null), uRes: v(null), uBloom: v(0), uTime: v(0), uGrain: v(0), uGold: v(0), uNight: v(0), uSharp: v(0), uExpCpu: v(1), ...values },
    vertexShader: 'precision highp float; precision highp sampler2D; in vec3 position; uniform sampler2D tExp; out vec2 uv; flat out float vE; void main() { uv = position.xy * 0.5 + 0.5; vE = texelFetch( tExp, ivec2( 0 ), 0 ).r; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: OUT });
  return { material: out, target: sum, reset() { bake.uniforms.uGold.value = -1; },
    // Before the last pass, with the bloom levels finished
    prepare(renderer, mips, draw) {
      const a = add.uniforms, b = bake.uniforms, g = out.uniforms.uGold.value, n = out.uniforms.uNight.value; a.tB0.value = mips[0].texture; a.tB1.value = mips[1].texture; a.tB2.value = mips[2].texture; draw(add, sum);
      if (Math.abs(b.uGold.value - g) > .004 || Math.abs(b.uNight.value - n) > .004) { b.uGold.value = g; b.uNight.value = n; drawPass(renderer, bake, lut); }
    },
    dispose() { lut.dispose(); sum.dispose(); bake.dispose(); add.dispose(); } };
}
