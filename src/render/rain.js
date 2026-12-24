// Rain: one instanced draw of camera-facing streaks in a wrapping box around the camera, animated on the GPU.
import * as THREE from 'three';
import { UBO, FOG } from './chunks.js';
export function createRain(count) {
  const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(count * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < seed.length; i++) seed[i] = r();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = count;
  const u = { uTime: { value: 0 }, uAmount: { value: 0 }, uWind: { value: new THREE.Vector2() }, uColor: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `attribute vec4 seed; uniform float uTime, uAmount; uniform vec2 uWind; varying vec2 vUv; varying float vA; varying highp vec3 vRel;
    void main() { vec3 box = vec3( 26.0, 16.0, 26.0 ); float sp = 8.5 + seed.w * 3.0; vec3 vel = vec3( uWind.x, -sp, uWind.y );
      vec3 p = seed.xyz * box + vel * uTime; p = mod( p - cameraPosition, box ) - box * 0.5; float d = length( p );
      vec3 dir = normalize( vel ), side = normalize( cross( dir, normalize( p ) ) ); float w = max( 0.0016, d * 0.00062 );
      p += side * position.x * w - dir * position.y * ( 0.28 + 0.2 * seed.w ); vRel = p; vUv = position.xy;
      vA = step( fract( seed.w * 7.13 ), uAmount ) * smoothstep( 13.0, 8.0, d ) * smoothstep( 0.6, 1.8, d ); gl_Position = projectionMatrix * viewMatrix * vec4( cameraPosition + p, 1.0 ); }`,
    fragmentShader: `${UBO}${FOG} uniform vec3 uColor; varying vec2 vUv; varying float vA; varying highp vec3 vRel;
    void main() { float a = vA * ( 1.0 - vUv.x * vUv.x ) * sin( vUv.y * 3.14159 ) * 0.30; if ( a < 0.004 ) discard; gl_FragColor = vec4( uColor * ( 1.0 + 5.0 * twHG( dot( normalize( vRel ), twSun.xyz ), 0.6 ) ), a );
      #ifdef TW_ENCODE
      gl_FragColor.rgb = sqrt( gl_FragColor.rgb * 0.1 );
      #endif
    }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 900; mesh.visible = false; mesh.name = 'rain'; mesh.raycast = () => {}; return { mesh, u };
}
