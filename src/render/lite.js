// The light path for entry phones (ctx.lite). Their graphics chip is limited by work per pixel, and most of the picture is rough and
// not metal: turf, leaves, bark, cloth, planks. There the full reflection model costs a lot and shows almost nothing, so it is replaced
// by plain diffuse light with a small constant sheen. Smooth or metal surfaces (bell, water, shield) keep the full model.
import * as THREE from 'three';
import { FOG } from './chunks.js';
const C = THREE.ShaderChunk;
const swap = (k, a, b) => { if (!C[k].includes(a)) throw new Error(`lite: chunk ${k} changed: ${a.slice(0, 40)}`); C[k] = C[k].replace(a, () => b); };
const early = (name, code) => { const k = 'lights_physical_pars_fragment', s = C[k], i = s.indexOf('void ' + name + '('), j = s.indexOf('{', i); if (i < 0) throw new Error('lite: ' + name); C[k] = s.slice(0, j + 1) + `\n\t#ifdef TW_ROUGH\n\tif ( TW_ROUGH ) { ${code} return; }\n\t#endif\n` + s.slice(j + 1); };
export function installLite() {
  {
    early('RE_Direct_Physical', 'vec3 irr = saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color; reflectedLight.directDiffuse += irr * material.diffuseContribution * ( 0.96 * RECIPROCAL_PI ); reflectedLight.directSpecular += irr * 0.006;');
    early('RE_IndirectDiffuse_Physical', 'reflectedLight.indirectDiffuse += irradiance * material.diffuseContribution * ( 0.96 * RECIPROCAL_PI );');
    early('RE_IndirectSpecular_Physical', 'reflectedLight.indirectSpecular += radiance * 0.036;');
    C.lights_physical_pars_fragment = '#if ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )\n#define TW_ROUGH material.roughness > 0.6 && material.metalness < 0.5\n#endif\n' + C.lights_physical_pars_fragment;
    swap('lights_fragment_begin', 'material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;', `#ifdef TW_ROUGH
	if ( TW_ROUGH ) material.dfg = vec2( 0.6, 0.02 ); else
	#endif
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;`);
    swap('lights_fragment_maps', 'vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `vec3 iblRadiance;
		#ifdef TW_ROUGH
		if ( TW_ROUGH ) iblRadiance = irradiance * RECIPROCAL_PI; else
		#endif
		iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );`);
  }
  { // a lamp that is off costs one comparison
    const k = 'lights_fragment_begin', s = C[k], i = s.indexOf('pointLight = pointLights[ i ];'), j = s.indexOf('}', s.indexOf('RE_Direct(', i)); if (i < 0 || j < 0) throw new Error('lite: point lights');
    C[k] = s.slice(0, i) + 'pointLight = pointLights[ i ]; if ( pointLight.color.r > 0.0 ) {' + s.slice(i + 30, j) + '}\n\t' + s.slice(j);
  }
  { // the compare sampler already blends four texels: two taps across the diagonal are enough at this map size
    const k = 'shadowmap_pars_fragment', s = C[k], i = s.indexOf('return ( TW_CMP('), j = s.indexOf('* 0.25;', i); if (i < 0 || j < 0) throw new Error('lite: shadow taps');
    C[k] = s.slice(0, i) + 'return ( TW_CMP( map, vec3( c.xy - e * 0.7, c.z ) ) + TW_CMP( map, vec3( c.xy + e * 0.7, c.z ) ) ) * 0.5;' + s.slice(j + 7);
  }
  { // haze with one density per layer, taken halfway along the ray, and no drifting banks in the mist
    const a = FOG.indexOf('void twFogSegment('), b = FOG.lastIndexOf('#endif'), cheap = FOG.slice(0, a) + `void twFogSegment( vec3 cam, vec3 rel, float aerial, out vec3 add, out vec3 trans ) {
	float d2 = max( dot( rel, rel ), 1e-6 ), id = inversesqrt( d2 ), d = d2 * id, y = cam.y + rel.y * 0.5; vec3 v = rel * id;
	vec3 e = exp( - max( vec3( 0.0 ), vec3( y, y - twHeight.y, y - twMist.y ) ) * vec3( 1.0 / twBeta.w, twHeight.z, twMist.z ) );
	vec3 T1 = exp( - twBeta.rgb * ( d * aerial * e.x ) ); float od = ( twHeight.x * e.y + twMist.x * e.z ) * d, T2 = exp( - od ), i = inversesqrt( max( 1.25 - dot( v, twSun.xyz ), 1e-4 ) ), ph = 0.025067 * i * i * i + 0.045;
	add = twHorizon( v ) * ( 1.0 - T1 ) * T2 + ( twAmb.rgb + twSunCol.rgb * ph ) * ( 1.0 - T2 ); trans = T1 * T2;
}
` + FOG.slice(b);
    if (a < 0 || !C.fog_pars_fragment.includes(FOG)) throw new Error('lite: fog'); C.fog_pars_fragment = C.fog_pars_fragment.replace(FOG, () => cheap);
  }
}
