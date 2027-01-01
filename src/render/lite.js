// The light path for entry phones (ctx.lite). Their graphics chip is limited by work per pixel and by memory traffic, and most of the
// picture is rough and not metal: turf, leaves, bark, planks. So what changes slowly across a surface is worked out at its corners (haze, cloud
// shadow, place in the shadow map), and rough surfaces that say so with the define TW_FLAT get plain diffuse light with a small constant
// sheen instead of the full reflection model. Call installLite() after installShadows() and before any material compiles.
import * as THREE from 'three';
import { UBO, FOG } from './chunks.js';
const C = THREE.ShaderChunk;
const swap = (k, a, b) => { if (!C[k].includes(a)) throw new Error(`lite: chunk ${k} changed: ${a.slice(0, 40)}`); C[k] = C[k].replace(a, () => b); };
const LIT = '#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) || defined( TOON )';
export function installLite() {
  // Haze: three triangles' corners carry it. A triangle never spans more than a few degrees of the view, except on water, which asks for
  // the exact form with the define TW_FOG_PIXEL. The fourth number of the first varying is the sunlight that hills and clouds let through.
  const i = C.lights_pars_begin.indexOf('uniform sampler2D twFarShadow;'), j = C.lights_pars_begin.indexOf('#endif', i); if (i < 0 || j < 0) throw new Error('lite: far shadow');
  const vis = C.lights_pars_begin.slice(i, j);
  C.lights_pars_begin = C.lights_pars_begin.slice(0, i) + '\n\t#define TW_LIT\n' + C.lights_pars_begin.slice(j);
  C.fog_pars_vertex = `#ifdef USE_FOG
	#ifdef TW_FOG_PIXEL
		varying highp vec3 vTwRel;
	#else
		${UBO}${FOG}
		varying mediump vec3 vTwT;
	#endif
	varying mediump vec4 vTwAdd;
	#ifdef TW_FOG_PIXEL
		${UBO}
	#endif
	${LIT}
		${vis}
	#endif
#endif
`;
  C.fog_vertex = `#ifdef USE_FOG
	{ vec3 twRel = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz; vTwAdd = vec4( 0.0, 0.0, 0.0, 1.0 );
	#ifdef TW_FOG_PIXEL
		vTwRel = twRel;
	#else
		vec3 twA, twT; twFogSegment( cameraPosition, twRel, 1.0, twA, twT ); vTwAdd.rgb = twA; vTwT = twT;
	#endif
	${LIT}
		vTwAdd.w = twFarVis( cameraPosition + twRel );
	#endif
	}
#endif
`;
  C.fog_pars_fragment = UBO + FOG + `#ifdef USE_FOG
	varying mediump vec4 vTwAdd;
	#ifdef TW_FOG_PIXEL
		varying highp vec3 vTwRel;
	#else
		varying mediump vec3 vTwT;
	#endif
#endif
`;
  C.fog_fragment = `#ifdef USE_FOG
	#ifdef TW_FOG_PIXEL
		{ vec3 twAdd, twT; twFogSegment( cameraPosition, vTwRel, 1.0, twAdd, twT ); gl_FragColor.rgb = gl_FragColor.rgb * twT + twAdd; }
	#else
		gl_FragColor.rgb = gl_FragColor.rgb * vTwT + vTwAdd.rgb;
	#endif
#endif
#ifdef TW_ENCODE
	gl_FragColor.rgb = sqrt( gl_FragColor.rgb * 0.1 );
#endif
`;
  swap('lights_fragment_begin', 'directLight.color *= twFarVis( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz );', '#ifdef USE_FOG\n\t\tdirectLight.color *= vTwAdd.w;\n\t\t#endif');
  { // Nothing reads the share of ambient light in alpha on this tier
    const k = 'opaque_fragment', a = C[k].indexOf('#if defined( OPAQUE ) &&'); if (a < 0) throw new Error('lite: opaque'); C[k] = C[k].slice(0, a);
  }
  { // The one shadow cascade: its place in the map is linear across a triangle. Two compare taps, each of which already blends four texels.
    const pars = 'uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];\n\t\tuniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];';
    if (!C.shadowmap_pars_fragment.includes('#define SUN_LIGHT_CASCADES 1')) throw new Error('lite: expects one cascade');
    swap('shadowmap_pars_vertex', 'varying vec4 vSunShadowWorldPosition;\n\t\tvarying vec3 vSunShadowWorldNormal;', `#define SUN_LIGHT_CASCADES 1\n\t\t${pars}\n\t\tvarying highp vec4 vTwSh;`);
    swap('shadowmap_pars_fragment', 'varying vec4 vSunShadowWorldPosition;\n\t\tvarying vec3 vSunShadowWorldNormal;', 'varying highp vec4 vTwSh;');
    swap('shadowmap_vertex', 'vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );\n\t\tvSunShadowWorldNormal = shadowWorldNormal;', `{ vec3 n = dot( shadowWorldNormal, shadowWorldNormal ) > 0.0 ? normalize( shadowWorldNormal ) : vec3( 0.0 );
		vTwSh = vec4( ( sunShadowMatrix[ 0 ] * vec4( worldPosition.xyz + n * ( sunShadowCascade[ 0 ].w * 1.7 + 0.008 ), 1.0 ) ).xyz, - mvPosition.z ); }`);
    const k = 'shadowmap_pars_fragment', s = C[k], a = s.indexOf('float twCascade('), b = s.indexOf('#endif', s.indexOf('return mix( 1.0, s, l.shadowIntensity )')); if (a < 0 || b < 0) throw new Error('lite: shadow');
    C[k] = s.slice(0, a) + `float getSunShadow( TW_SHADOW_MAP shadowMap, SunLightShadow l, int shadowIndex ) {
			highp vec4 c = vTwSh; if ( c.w >= sunShadowCascade[ 0 ].y || c.z >= 1.0 || c.z <= 0.0 ) return 1.0;
			vec2 e = 0.7 / l.shadowMapSize; float s = ( TW_CMP( shadowMap, vec3( c.xy - e, c.z ) ) + TW_CMP( shadowMap, vec3( c.xy + e, c.z ) ) ) * 0.5;
			return mix( 1.0, mix( s, 1.0, smoothstep( sunShadowCascade[ 0 ].z, sunShadowCascade[ 0 ].y, c.w ) ), l.shadowIntensity );
		}

	` + s.slice(b);
  }
  { // A lamp that is off costs one comparison.
    const k = 'lights_fragment_begin', s = C[k], a = s.indexOf('getPointLightInfo( pointLight'), b = s.indexOf('}', a); if (a < 0 || b < 0) throw new Error('lite: point lights');
    C[k] = s.slice(0, a) + 'if ( pointLight.color.r > 0.0 ) { ' + s.slice(a, b) + '}\n\t' + s.slice(b);
  }
  // Against the sun every contour mirrors it whole, and a contour here is one pixel wide: a row of white dots. All but water keeps to a mirror of a
  // sixth, as if seen no flatter than this.
  { const k = 'lights_physical_pars_fragment', s = C[k], a = s.indexOf('float dotVH = saturate( dot( viewDir, halfDir ) );', s.indexOf('vec3 BRDF_GGX( const')), b = s.indexOf(';', a) + 1; if (a < 0 || !s.slice(0, a).endsWith('float dotNH = saturate( dot( normal, halfDir ) );\n\t')) throw new Error('lite: BRDF_GGX');
    C[k] = s.slice(0, a) + '#ifdef PHYSICAL\n\t' + s.slice(a, b) + '\n\t#else\n\tfloat dotVH = max( dot( viewDir, halfDir ), 0.32 ); dotNV = max( dotNV, 0.25 );\n\t#endif' + s.slice(b); }
  { // Rough surfaces
    const early = (name, code) => { const k = 'lights_physical_pars_fragment', s = C[k], a = s.indexOf(`void ${name}(`), b = s.indexOf('{', a); if (a < 0) throw new Error('lite: ' + name); C[k] = `${s.slice(0, b + 1)}\n\t#ifdef TW_FLAT\n\t\t${code}\n\t#else\n${s.slice(b + 1).replace(/\n}/, '\n\t#endif\n}')}`; };
    early('RE_Direct_Physical', 'mediump vec3 irr = saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color; reflectedLight.directDiffuse += irr * material.diffuseContribution * ( 0.96 * RECIPROCAL_PI ); reflectedLight.directSpecular += irr * 0.006;');
    early('RE_IndirectDiffuse_Physical', 'reflectedLight.indirectDiffuse += irradiance * material.diffuseContribution * ( 0.96 * RECIPROCAL_PI );');
    early('RE_IndirectSpecular_Physical', 'reflectedLight.indirectSpecular += radiance * 0.036;');
    swap('lights_fragment_begin', 'float dotNVms =', '#ifndef TW_FLAT\n\tfloat dotNVms ='); swap('lights_fragment_begin', 'material.specularColorBlended * ( 1.0 / EssMs - 1.0 );\n\t#endif', 'material.specularColorBlended * ( 1.0 / EssMs - 1.0 );\n\t#endif\n\t#endif');
    swap('lights_fragment_maps', 'vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', '#ifdef TW_FLAT\n\t\tvec3 iblRadiance = irradiance * RECIPROCAL_PI;\n\t\t#else\n\t\tvec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n\t\t#endif');
    const k = 'lights_physical_fragment', s = C[k], a = s.indexOf('vec3 dxy ='), b = s.indexOf('material.roughness = max(', a), c = s.indexOf('material.roughness += geometryRoughness;', b); if (a < 0 || b < 0 || c < 0) throw new Error('lite: physical');
    C[k] = s.slice(0, a) + '#ifdef TW_FLAT\n\tfloat geometryRoughness = 0.0;\n#else\n\t' + s.slice(a, b) + '#endif\n' + s.slice(b);
  }
}
