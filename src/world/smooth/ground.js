// The ground of the lightest tier. The same rules as in terrain.js, laid out for a phone's graphics chip: whatever is broader than a couple of
// metres (which ground lies where, hues, roads, shape) is worked out at the corners of the 2 m grid, and a pixel only reads one noise and one
// packed scan (grain, height and slope in one texture) when near, or the painted map when far. Rough ground gets plain diffuse light; only
// puddles and wet banks pay for a reflection.
const TILE = [2.6, 2.4, 1.9, 1.7, 6.8, 3.0, 5.0, 2.9], LATE = [.35, .6, 0, .9, 0, .8, 0, .9];
const MEAN = [[.0586, .0649, .0245], [.0449, .0350, .0212], [.0509, .0390, .0264], [.1113, .0897, .0646], [.1326, .1290, .1195], [.1306, .1254, .1146], [.5711, .5943, .6328], [.0910, .0801, .0605]];

// Colour over mean colour hardly leaves one straight line in these scans (bright to dark along one hue shift). So a scan becomes: r place on
// that line, g height, ba slope. Returns the texture data and, per layer, where the line starts and where it goes.
export function packScans(C, N, S, layers) {
  const out = new Uint8Array(S * S * 4 * layers), base = new Float32Array(layers * 4), axis = new Float32Array(layers * 4), L = Float32Array.from({ length: 256 }, (_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), n = S * S;
  for (let l = 0; l < layers; l++) {
    const o = l * n * 4, T = MEAN[l].map(m => L.map(v => Math.min(3, v / m))), m = [0, 0, 0], q = [0, 0, 0, 0, 0, 0]; let k = 0;
    for (let i = 0; i < n; i += 13, k++) { const a = T[0][C[o + i * 4]], b = T[1][C[o + i * 4 + 1]], c = T[2][C[o + i * 4 + 2]]; m[0] += a; m[1] += b; m[2] += c; q[0] += a * a; q[1] += a * b; q[2] += a * c; q[3] += b * b; q[4] += b * c; q[5] += c * c; }
    for (let i = 0; i < 3; i++) m[i] /= k; const v = [q[0] / k - m[0] * m[0], q[1] / k - m[0] * m[1], q[2] / k - m[0] * m[2], q[3] / k - m[1] * m[1], q[4] / k - m[1] * m[2], q[5] / k - m[2] * m[2]]; let e = [1, 1, 1];
    for (let i = 0; i < 24; i++) { const f = [v[0] * e[0] + v[1] * e[1] + v[2] * e[2], v[1] * e[0] + v[3] * e[1] + v[4] * e[2], v[2] * e[0] + v[4] * e[1] + v[5] * e[2]], h = Math.hypot(...f) || 1; e = f.map(x => x / h); }
    const at = i => (T[0][C[o + i * 4]] - m[0]) * e[0] + (T[1][C[o + i * 4 + 1]] - m[1]) * e[1] + (T[2][C[o + i * 4 + 2]] - m[2]) * e[2]; let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i += 3) { const t = at(i); if (t < lo) lo = t; if (t > hi) hi = t; }
    const u = T.map((t, c) => t.map(x => (x - m[c]) * e[c] / (hi - lo) * 255)), z = -lo / (hi - lo) * 255 + .5;
    for (let i = 0, p = o; i < n; i++, p += 4) { const t = u[0][C[p]] + u[1][C[p + 1]] + u[2][C[p + 2]] + z; out[p] = t < 0 ? 0 : t > 255 ? 255 : t; out[p + 1] = C[p + 3]; out[p + 2] = N[p]; out[p + 3] = N[p + 1]; }
    for (let c = 0; c < 3; c++) { base[l * 4 + c] = m[c] + e[c] * lo; axis[l * 4 + c] = e[c] * (hi - lo); } base[l * 4 + 3] = 1 / TILE[l]; axis[l * 4 + 3] = LATE[l];
  }
  return { data: out, base, axis };
}

const V = 'varying highp vec3 vWP; varying mediump vec4 g1; varying mediump vec4 g2; varying mediump vec4 g3; varying mediump vec4 g4; varying mediump vec4 g5; varying mediump vec4 g6; varying mediump vec4 g7;';
// g1: normal xz, sky light, forest | g2: road, water bed, village, wet | g3: across the road, distance to it, height over water, woods seen from afar
// g4: 41 m noise | g5: turf colour, broad tone | g6: hue of patches, rock hue | g7: scree, snow, bare spots, breaks in the grass between the wheel tracks
const VERT = half => /* glsl */`
${V}
uniform sampler2D tSurf, tMask, tAux, tNoise, tWoods; uniform vec2 uSurf; uniform float uFine;
void groundCorner( vec3 p, float cell ) {
	float lod = max( 0.0, log2( cell * uFine ) ); vec3 g0 = textureLod( tSurf, ( p.xz + uSurf.x ) * uSurf.y, 0.0 ).xyz; vec2 nxz = g0.xy * 2.0 - 1.0; float ny = sqrt( max( 0.02, 1.0 - dot( nxz, nxz ) ) ), tn = length( nxz ) / ny;
	vec4 a = textureLod( tNoise, p.xz / 41.0, lod + 1.6 ), b = textureLod( tNoise, p.xz / 233.0 + 0.31, lod ), c = textureLod( tNoise, p.xz / 1370.0 + 0.7, 0.0 );
	#ifdef TERRAIN_FAR
		vec4 mask = vec4( 0.0, 0.0, 0.0, smoothstep( 2.6, 0.7, p.y ) ); vec3 ax = vec3( 0.50196, 1.0, 0.45 ); float cover = -1.0; vec4 pt = vec4( 0.0, 0.5, 0.0, 0.0 );
	#else
		vec2 mu = ( p.xz + ${half}.0 + 1.0 ) / ${2050}.0; vec4 mask = textureLod( tMask, mu, max( 0.0, lod - 0.6 ) ); vec3 ax = textureLod( tAux, mu, 0.0 ).rgb; vec4 pt = textureLod( tWoods, ( p.xz + 1024.0 ) / 2048.0, 0.0 ); float cover = pt.r; // g: how dry the turf stands, b: worn earth, a: flowers (paint.js)
	#endif
	float n2 = b.g * 0.7 + a.g * 0.3, high = smoothstep( 150.0, 330.0, p.y + ( n2 - 0.5 ) * 190.0 ), scr = ax.b;
	#ifdef TERRAIN_FAR
		cover = smoothstep( 0.46, 0.60, b.r * 0.6 + a.b * 0.25 + c.b * 0.25 ) * smoothstep( 215.0, 150.0, p.y + ( n2 - 0.5 ) * 60.0 ) * smoothstep( 2.0, 9.0, p.y ) * smoothstep( 1.35, 0.9, tn ); float flow = 0.0;
	#else
		float flow = ax.b;
	#endif
	vec4 broad = c.brga;
	vec3 tb = mix( vec3( 1.0 ), mix( vec3( 1.12, 0.96, 0.76 ), vec3( 0.62, 0.74, 0.62 ), smoothstep( 0.42, 0.58, broad.r ) ), smoothstep( 0.12, 0.34, abs( broad.r - 0.5 ) ) ) * ( 0.78 + 0.44 * broad.b );
	g1 = vec4( nxz, g0.z, cover ); g2 = mask; g3 = vec4( ( ax.r - 0.50196 ) * 16.0, ax.g * 16.0, p.y - WLEVEL, high ); g4 = a;
	g5 = vec4( mix( mix( vec3( 0.0470, 0.0690, 0.0260 ), vec3( 0.0960, 0.0920, 0.0350 ), pt.g ), vec3( 0.0880, 0.0690, 0.0450 ), pt.b ) * ( 0.72 + 0.56 * n2 ) * mix( vec3( 0.74, 0.88, 0.80 ), vec3( 1.20, 1.09, 0.92 ), smoothstep( 0.36, 0.64, a.g ) ) * tb + vec3( 0.060, 0.050, 0.030 ) * pt.a, n2 );
	g6 = vec4( tb, smoothstep( 0.35, 0.65, c.g * 0.4 + b.a * 0.6 ) );
	g7 = vec4( clamp( smoothstep( 0.44, 0.78, tn + ( n2 - 0.5 ) * 0.3 ) * smoothstep( 40.0, 130.0, p.y ) * ( 0.35 + scr ) + high * 0.75 + flow * 0.6 * smoothstep( 0.18, 0.5, tn ), 0.0, 1.0 ), smoothstep( 0.0, 95.0, p.y - 395.0 + ( n2 - 0.5 ) * 210.0 + ny * 60.0 ), ( b.r - 0.5 ) * 0.3, b.a );
}
`;
const FRAG = /* glsl */`
${V}
precision highp sampler2DArray;
uniform highp sampler2DArray tG; uniform sampler2D tNoise, tPeak, tSun, tSurf; uniform vec2 uSurf; uniform float uWet, uDay; uniform mediump vec4 uBase[ 8 ], uAxis[ 8 ], uTide; uniform mediump float uTideR;
const mediump mat2 ROT = mat2( 0.7986, 0.6018, -0.6018, 0.7986 ); const mediump vec3 LUM = vec3( 0.3, 0.55, 0.15 );
// One scan: r grain, g height, ba slope in the plane. The tile grows five times with every step of lod, blending between the two sizes; the even
// and the odd sizes keep to their own coordinates, so that no size ever changes where it can be seen.
mediump vec4 scan( highp vec2 q, int l, mediump float lod ) {
	lod = clamp( lod - uAxis[ l ].w, 0.0, 3.0 ); mediump float k = floor( lod ), kf = smoothstep( 0.25, 0.95, lod - k ), odd = mod( k, 2.0 ), wo = mix( kf, 1.0 - kf, odd ); highp float s = uBase[ l ].w;
	highp vec2 ue = q * ( s * ( lod < 1.0 ? 1.0 : 0.04 ) ), uo = ROT * q * ( s * ( lod < 2.0 ? 0.2 : 0.008 ) ); mediump vec4 t = vec4( 0.0 );
	if ( wo < 0.99 ) { mediump vec4 e = texture( tG, vec3( ue, float( l ) ) ); t = vec4( e.xy, e.zw * vec2( 2.0, -2.0 ) + vec2( -1.0, 1.0 ) ) * ( 1.0 - wo ); }
	if ( wo > 0.01 ) { mediump vec4 e = texture( tG, vec3( uo, float( l ) ) ); t += vec4( e.xy, ( e.zw * vec2( 2.0, -2.0 ) + vec2( -1.0, 1.0 ) ) * ROT ) * wo; }
	return t;
}
void main() {
	highp vec3 p = vWP, toEye = cameraPosition - p; highp float dist = length( toEye );
	mediump vec3 N, alb, d = vec3( 0.0 ), n; mediump float ao = g1.z, shade = 1.0, sheen = 0.036, pud = 0.0, wetR = 1.0, sub = 0.0, up;
	#ifdef TERRAIN_FAR
		{ mediump vec3 g0 = texture2D( tSurf, ( p.xz + uSurf.x ) * uSurf.y ).xyz; mediump vec2 q = g0.xy * 2.0 - 1.0; N = vec3( q.x, sqrt( max( 0.02, 1.0 - dot( q, q ) ) ), q.y ); ao = g0.z;
		highp vec2 st = texture2D( tSun, ( p.xz + 5120.0 ) / 10240.0 ).rg; shade = smoothstep( -0.022, 0.022, uDay - st.r ) * smoothstep( -0.022, 0.022, st.g - uDay ); }
	#else
		N = vec3( g1.x, sqrt( max( 0.02, 1.0 - dot( g1.xy, g1.xy ) ) ), g1.y );
	#endif
	if ( N.y < 0.62 ) { highp vec3 gn = cross( dFdy( p ), dFdx( p ) ); gn = normalize( gn.y < 0.0 ? - gn : gn ); N = normalize( mix( N, gn, smoothstep( 0.45, 0.25, gn.y ) * 0.8 ) ); } // walls steeper than the map can say
	mediump float tn = length( N.xz ) / N.y, bk = smoothstep( 150.0, 420.0, dist ), n1 = 0.5, wC = 0.0, snowy = 0.0, w4 = 0.0, w5 = 0.0, w6 = 0.0;
	mediump vec4 f = vec4( 0.5 ); if ( dist < 160.0 ) f = mix( texture2D( tNoise, p.xz / 7.3 ), f, smoothstep( 50.0, 160.0, dist ) );
	n1 = g4.r * 0.65 + f.g * 0.35;
	mediump float high = g3.w, wS;
	wC = smoothstep( 0.62, 0.98, tn + ( n1 - 0.5 ) * 0.55 + high * 0.10 ); wS = ( 1.0 - wC ) * g7.x; snowy = g7.y * smoothstep( 1.25, 0.62, tn + ( n1 - 0.5 ) * 0.5 );
	mediump vec3 pk = vec3( 0.0 );
	#ifndef TERRAIN_FAR
		bk *= min( 1.0, mix( wC + wS, 1.0, snowy ) * 1.15 );
	#endif
	if ( bk > 0.0 ) { // distant ground is painted once by tools/bake-peaks.mjs
		pk = texture2D( tPeak, ( p.xz + 5120.0 ) / 10240.0 ).rgb; if ( N.y < 0.92 ) pk *= mix( 1.0, 0.88 + 0.24 * texture2D( tNoise, vec2( ( p.x + p.z ) / 71.0, ( p.y + p.x * 0.3 ) / 43.0 ) ).r, 0.85 * smoothstep( 0.92, 0.62, N.y ) );
	}
	if ( bk >= 1.0 ) { alb = pk; n = N; sheen *= 0.45; }
	else {
		mediump float wet = g2.w, n2 = g5.w, woods = smoothstep( 0.25, 0.75, g1.w + ( n1 - 0.5 ) * 0.7 ), rise = g3.z;
		mediump float mud = clamp( smoothstep( 0.55, 1.0, wet + ( n1 - 0.5 ) * 0.7 ) + g2.z * smoothstep( 0.62, 0.86, n1 - 0.10 + 0.30 * smoothstep( 8.0, 2.5, g3.y ) + 0.25 * wet ) * 0.85, 0.0, 1.0 ) * smoothstep( 1.3, 0.5, tn );
		mud = max( mud, smoothstep( 0.26, 0.50, tn + ( n1 - 0.5 ) * 0.25 ) * smoothstep( 3.4, 1.6, rise + ( n1 - 0.5 ) * 1.2 ) ); // raw earth where the bank has been cut
		mud = max( mud, 0.24 * smoothstep( 0.56, 0.76, g4.b * 0.6 + f.a * 0.4 + g7.z ) * ( 1.0 - woods ) * ( 1.0 - mud ) * smoothstep( 1.0, 0.5, tn ) ); // worn spots, by the rule that thins the grass
		mediump float bed = g2.y > 0.0 ? g2.y * max( smoothstep( 60.0, -160.0, p.z ), 0.35 * smoothstep( 0.4, 0.7, n1 ) ) : 0.0, road = g2.x * ( 1.0 - bed ), rut = 0.0, keep;
		if ( road > 0.004 ) { // two worn wheel tracks with a grassy crown between them, broken up along the way: too fine for the corners, so read here
			mediump vec4 a = texture2D( tNoise, p.xz / 41.0 ); mediump float wob = abs( g3.x + ( a.a - 0.5 ) * 0.7 ), edge = max( smoothstep( 3.0, 1.5, g3.y + ( n1 - 0.5 ) * 2.6 ), smoothstep( 4.0, 5.5, g3.y ) * smoothstep( 0.05, 0.5, g2.x + ( n1 - 0.5 ) * 0.7 ) ), q = ( wob - 0.80 ) / 0.26;
			road = min( 1.0, road * 2.0 ) * edge; rut = exp( - q * q ) * road * ( 0.25 + 0.4 * smoothstep( 0.3, 0.6, a.g ) ); road *= 1.0 - 0.85 * smoothstep( 0.5, 0.15, wob ) * smoothstep( 0.42, 0.62, g7.w * 0.4 + a.b * 0.6 ) * ( 1.0 - g2.z * 0.8 );
		}
		keep = ( 1.0 - bed ) * ( 1.0 - road ) * ( 1.0 - snowy ); mediump float rest = ( 1.0 - wC ) * ( 1.0 - wS ) * keep, muddy = clamp( rut * 0.8 + wet * 0.5, 0.0, 0.85 ), dry = 1.0 - snowy;
		mediump float w0 = rest * ( 1.0 - mud ) * ( 1.0 - woods ), w1 = rest * ( 1.0 - mud ) * woods, w2 = rest * mud + road * muddy * dry, w3 = road * ( 1.0 - muddy ) * dry, w7 = bed * ( 1.0 - road ) * dry; w4 = wC * keep; w5 = wS * keep; w6 = snowy;
		// One scan per pixel gives the grain, the mean colours of all the ground types here give the hue, so no border shows where the scan changes.
		mediump float g = 0.75 + 0.5 * n1, soil = 1.0 - clamp( w0 + w1, 0.0, 1.0 );
		alb = w0 * g5.rgb + ( w1 * g ) * vec3( 0.0470, 0.0560, 0.0180 ) * g6.rgb + ( w2 * g ) * vec3( 0.0509, 0.0390, 0.0264 ) + ( w3 * g ) * vec3( 0.1113, 0.0897, 0.0646 );
		if ( w4 + w5 + w6 + w7 > 0.01 ) alb += ( w4 * vec3( 0.1326, 0.1290, 0.1195 ) + w5 * vec3( 0.1306, 0.1254, 0.1146 ) ) * mix( vec3( 1.10, 0.99, 0.88 ), vec3( 0.86, 0.93, 1.0 ), g6.w ) * ( 0.62 + 0.76 * n2 ) * g6.rgb + ( w7 * g ) * vec3( 0.0910, 0.0801, 0.0605 ) + w6 * vec3( 0.5711, 0.5943, 0.6328 );
		w3 += w2 * road; // wheel tracks keep the grain of the road they are pressed into
		int m = 0; mediump float best = w0; if ( w1 > best ) { best = w1; m = 1; } if ( w2 > best ) { best = w2; m = 2; } if ( w3 > best ) { best = w3; m = 3; } if ( w4 > best ) { best = w4; m = 4; } if ( w5 > best ) { best = w5; m = 5; } if ( w6 > best ) { best = w6; m = 6; } if ( w7 > best ) m = 7;
		mediump float lod = max( 0.0, log2( dist * 0.0625 ) * 0.430677 ); mediump vec4 t;
		if ( m == 4 ) {
			mediump vec3 q = N * N; q *= q; q *= q; q /= q.x + q.y + q.z; q = max( q - 0.12, 0.0 ); q /= q.x + q.y + q.z; t = vec4( 0.0 ); mediump vec4 s;
			if ( q.x > 0.0 ) { s = scan( vec2( p.z, - p.y ), 4, lod ) * q.x; t.xy += s.xy; d += vec3( 0.0, - s.w, s.z ) * 1.25; } if ( q.z > 0.0 ) { s = scan( vec2( p.x, - p.y ), 4, lod ) * q.z; t.xy += s.xy; d += vec3( s.z, - s.w, 0.0 ) * 1.25; } if ( q.y > 0.0 ) { s = scan( p.xz, 4, lod ) * q.y; t.xy += s.xy; d += vec3( s.z, 0.0, s.w ) * 1.25; }
		} else { t = scan( p.xz, m, lod ); d = vec3( t.z, 0.0, t.w ); }
		alb *= max( uBase[ m ].rgb + uAxis[ m ].rgb * t.x, 0.0 ); mediump float hgt = t.y;
		// Woods seen from afar: crowns read as dark, lumpy pile on every slope that would carry fir.
		mediump float cz = smoothstep( 0.30, 0.62, g1.w + ( n1 - 0.5 ) * 0.35 ) * smoothstep( 70.0, 300.0, dist );
		if ( cz > 0.0 ) { mediump vec4 c = texture2D( tNoise, p.xz / 97.0 ); alb = mix( alb, mix( vec3( 0.010, 0.016, 0.008 ), vec3( 0.036, 0.047, 0.018 ), c.a ) * ( 0.8 + 0.5 * n2 ), cz ); d = mix( d, vec3( c.r - 0.5, 0.0, c.g - 0.5 ) * 0.7, cz ); }
		// Standing water where wheels and hooves have pressed the ground down, wet turf and soil in the rain.
		mediump float tide = g2.w * smoothstep( 0.45, 0.05, abs( uTide.w - rise ) ), w = clamp( max( wet, rut * 0.45 ) + uWet * 0.7, 0.0, 1.0 ); alb *= ( 1.0 + uTide.rgb * tide ) * mix( 1.0, 0.52, w * smoothstep( 1.1, 0.3, tn ) );
		w *= 0.3 + 0.7 * soil; mediump float spot = smoothstep( 0.55, 0.9, w ) * smoothstep( 0.62, 0.74, g4.g ) * smoothstep( 0.10, 0.02, tn ) * ( 0.35 + uWet ) + g2.z * 0.6 * smoothstep( 0.68, 0.78, g4.r ) * road - hgt * 0.42 - ( f.r * 0.55 + f.b * 0.45 - 0.5 ) * 0.95 - 0.04, margin = smoothstep( -0.55, 0.15, spot );
		pud = smoothstep( 0.20, 0.30, spot ); alb = mix( alb * mix( 1.0, 0.48, margin ), vec3( 0.016, 0.012, 0.008 ), pud * 0.9 ); d *= ( 1.0 - 0.93 * pud );
		mediump float gloss = max( max( tide, uWet * 0.35 * soil ), smoothstep( 0.0, 0.3, snowy ) ), dull = 1.0 - 0.85 * max( uWet, 1.0 - soil ) * ( 1.0 - pud );
		if ( g2.y > 0.0 ) { sub = smoothstep( 0.3, 1.0, g2.y ); alb *= exp( ( min( 0.0, rise ) * g2.y ) * vec3( 0.55, 0.42, 0.62 ) ); } // light falls off through the water before it reaches the bed
		sheen *= ( 1.0 - sub ) * ( 1.0 - 0.6 * ( 1.0 - gloss ) * ( 1.0 - 0.6 * clamp( wC + wS, 0.0, 1.0 ) ) * ( 1.0 - pud ) ) * dull;
		wetR = mix( mix( mix( 0.90, uTideR, tide ), 0.62, margin * margin * 0.8 ), 0.05, pud ); tide *= ( 1.0 - sub ) * dull; ao *= mix( 0.62, 1.0, smoothstep( 0.0, 0.55, hgt ) );
		n = normalize( N + d * 0.95 ); if ( bk > 0.0 ) { alb = mix( alb, pk, bk ); n = normalize( mix( n, N, bk ) ); }
		if ( tide < 0.05 && pud <= 0.0 ) wetR = 1.0;
	}
	// Light. Everything in world space.
	up = twAmb.w * smoothstep( -0.1, 0.7, n.y ); alb *= 1.0 - 0.38 * up;
	mediump vec3 sun = twSunCol.rgb * ( shade * vTwAdd.w ), lamp = vec3( 0.0 );
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
		if ( receiveShadow ) sun *= getSunShadow( sunShadowMap[ 0 ], sunLightShadows[ 0 ], 0 );
	#endif
	#if NUM_POINT_LIGHTS > 0
		for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) if ( pointLights[ i ].color.r > 0.0 ) { IncidentLight dl; getPointLightInfo( pointLights[ i ], ( viewMatrix * vec4( p, 1.0 ) ).xyz, dl ); lamp += dl.color * max( 0.0, dot( ( viewMatrix * vec4( n, 0.0 ) ).xyz, dl.direction ) ) * shade; }
	#endif
	mediump vec3 sky = vec3( 0.0 );
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		sky = textureLod( envMap, envMapRotation * n, ENVMAP_MAX_LOD ).rgb * envMapIntensity;
	#elif NUM_HEMI_LIGHTS > 0
		sky = getHemisphereLightIrradiance( hemisphereLights[ 0 ], ( viewMatrix * vec4( n, 0.0 ) ).xyz ) * RECIPROCAL_PI;
	#endif
	mediump vec3 col = alb * 0.96 * ( ( sun * max( 0.0, dot( n, twSun.xyz ) ) + lamp ) * RECIPROCAL_PI + sky * ao );
	if ( wetR < 1.0 ) { // a puddle or a wet bank mirrors the sky and the sun
		highp vec3 v = toEye / dist, r = reflect( - v, n ), h = normalize( v + twSun.xyz ); mediump float nv = clamp( dot( n, v ), 0.0, 1.0 ), q = 1.0 - nv, rg = mix( wetR, wetR * 0.45 + 0.05, up ), F = 0.04 + max( 0.96 - rg, 0.0 ) * q * q * q * q * q; mediump vec3 mir = sky;
		#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
			mir = textureLod( envMap, envMapRotation * normalize( mix( r, n, rg * rg * rg * rg ) ), roughnessToMip( rg ) ).rgb * envMapIntensity;
		#endif
		highp float a2 = rg * rg; a2 *= a2; highp float nh = max( dot( n, h ), 0.0 ), dd = nh * nh * ( a2 - 1.0 ) + 1.0;
		col += ( mir * F * mix( 1.0, 0.62, pud ) * ao + sun * ( max( 0.0, dot( n, twSun.xyz ) ) * min( 60.0, a2 / ( 3.14159 * dd * dd ) ) * 0.04 * 0.25 / max( 0.1, nv ) ) ) * ( sheen / 0.036 );
	} else { mediump float q = 1.0 - clamp( dot( n, toEye ) / dist, 0.0, 1.0 ); col += sky * ao * sheen * ( 1.0 + twAmb.w * 5.0 * q * q * q ); }
	gl_FragColor = vec4( col, 1.0 );
	#include <fog_fragment>
}`;
export function groundShader(s, uniforms, half) {
  Object.assign(s.uniforms, uniforms);
  s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 tp = patchPos(); vWP = tp; groundCorner( tp, aNode.z ); vec3 objectNormal = normalize( vec3( g1.x, sqrt( max( 0.02, 1.0 - dot( g1.xy, g1.xy ) ) ), g1.y ) );').replace('#include <begin_vertex>', 'vec3 transformed = tp;').replace('#include <common>', `#include <common>\nPATCH\n${VERT(half)}`);
  s.fragmentShader = `#define STANDARD
uniform vec3 diffuse; uniform vec3 emissive; uniform float roughness; uniform float metalness; uniform float opacity;
#include <common>
#include <envmap_common_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${FRAG}`;
}
