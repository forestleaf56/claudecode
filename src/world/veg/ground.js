// Contact shade: soft dark patches that follow the terrain exactly, under timber and boulders.
import * as THREE from 'three';
import { GRID, HALF, CELL } from '../heightfield.js';
import { Cells } from './scatter.js';
import { U } from './shader.js';
export function createGround(ctx, tex, list, Q) {
  const n = Q.low ? 6 : 10, geo = new THREE.InstancedBufferGeometry(), src = new THREE.PlaneGeometry(2, 2, n, n), group = new THREE.Group(), R = Q.low ? 30 : 75, cap = 420; geo.index = src.index; for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, src.attributes[k]);
  const at = ['iA', 'iB'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }); geo.instanceCount = 0;
  const mat = new THREE.MeshStandardMaterial({ roughness: .95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), own = { tH: { value: tex.h }, uR: { value: R } };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
attribute vec4 iA, iB; uniform highp sampler2D tH; uniform vec3 uEye; uniform float uR; varying vec2 vQ; varying float vK;
float gH( ivec2 p ) { return texelFetch( tH, clamp( p, ivec2( 0 ), ivec2( ${GRID - 1} ) ), 0 ).r; }
vec3 gGround( vec2 w ) { vec2 f = ( w + ${HALF}.0 ) / ${CELL.toFixed(1)}; ivec2 i = ivec2( floor( f ) ); f -= vec2( i ); float a = gH( i ), b = gH( i + ivec2( 1, 0 ) ), c = gH( i + ivec2( 0, 1 ) ), d = gH( i + ivec2( 1, 1 ) );
	return f.x + f.y <= 1.0 ? vec3( a + ( b - a ) * f.x + ( c - a ) * f.y, b - a, c - a ) : vec3( d + ( c - d ) * ( 1.0 - f.x ) + ( b - d ) * ( 1.0 - f.y ), d - c, d - b ); }`)
      .replace('#include <beginnormal_vertex>', /* glsl */`vec2 gq = position.xy * iA.zw, gw = iA.xy + vec2( gq.x * iB.x + gq.y * iB.y, gq.y * iB.x - gq.x * iB.y ); vec3 gg = gGround( gw ), objectNormal = normalize( vec3( - gg.y, ${CELL.toFixed(1)}, - gg.z ) );
	vQ = position.xy; float ed = distance( gw, uEye.xz ); vK = 1.0 - smoothstep( uR * 0.7, uR, ed );`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3( gw.x, gg.x + 0.012 + 0.0006 * ed, gw.y );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying float vK;').replace('#include <map_fragment>', 'diffuseColor = vec4( 0.006, 0.005, 0.003, 0.95 * vK * pow( saturate( 1.0 - length( vQ ) ), 1.35 ) );')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= 0.0; reflectedLight.directSpecular *= 0.0;');
  }; mat.customProgramCacheKey = () => 'vegcontact';
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.renderOrder = -5; m.visible = false; group.add(m);
  const cells = new Cells(24, list, o => Math.max(o.hx, o.hz));
  return { group, refresh(eye, fr) {
    let k = 0; cells.each(eye, R, fr, (c, seen) => { if (!seen) return; for (const o of c.items) { if (k >= cap || o.of?.dead || Math.hypot(o.x - eye.x, o.z - eye.z) > R) continue; at[0].array.set([o.x, o.z, o.hx, o.hz], k * 4); at[1].array.set([o.cos, o.sin, 0, 0], k * 4); k++; } });
    for (const a of at) { a.clearUpdateRanges(); if (k) { a.addUpdateRange(0, k * 4); a.needsUpdate = true; } } geo.instanceCount = k; m.visible = k > 0;
  } };
}
// Beds logs and stumps into the ground they lie on: `part` of the surface points end up below it.
export function settle(list, geos, ground) {
  for (const o of list) {
    const part = o.t.startsWith('log') ? .42 : o.t.startsWith('stump') ? .2 : 0; if (!part) continue; const p = geos[o.t].attributes.position, step = Math.max(1, Math.floor(p.count / 90)), d = [];
    const ul = Math.hypot(o.ux, 1, o.uz), ux = o.ux / ul, uy = 1 / ul, uz = o.uz / ul, rl = Math.hypot(uy, ux), rx = uy / rl, ry = -ux / rl, fx = ry * uz, fy = -rx * uz, fz = rx * uy - ry * ux; // the same frame the rock shader tilts by
    for (let i = 0; i < p.count; i += step) { const a = p.getX(i) * o.s, y = p.getY(i) * o.s, c = p.getZ(i) * o.s, x = a * o.cos + c * o.sin, z = c * o.cos - a * o.sin; d.push(o.y + ry * x + uy * y + fy * z - ground.heightAt(o.x + rx * x + ux * y + fx * z, o.z + uz * y + fz * z)); }
    d.sort((a, b) => a - b); o.y -= d[Math.floor(d.length * part)];
  }
}
