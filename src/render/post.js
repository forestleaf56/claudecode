// Post chain: HDR MSAA scene -> depth ink edges + AO -> DOF -> bloom -> grade. Owner: render agent.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { quality } from '../core/quality.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform vec2 uCam;
float lin(vec2 uv){ float z = texture2D(tDepth, uv).x * 2. - 1.; return 2. * uCam.x * uCam.y / (uCam.y + uCam.x - z * (uCam.y - uCam.x)); }`;
const mk = (fs, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 vUv;\n${fs}`, uniforms, depthTest: false, depthWrite: false }));
const U = (value = null) => ({ value });

export class Post {
  constructor(renderer) {
    this.r = renderer; const cam = U(new THREE.Vector2(0.1, 100)), px = U(new THREE.Vector2());
    this.cam = cam; this.px = px;
    this.look = { exposure: 1, saturation: 1.08, contrast: 1.06, vignette: 0.32, bloom: 0.55, ink: 0.75, ao: 0.55, dof: 1, lift: new THREE.Color(0x1b1230), gain: new THREE.Color(1.02, 1.0, 0.97) };
    this.focus = { dist: 20, range: 5 };
    this.ink = mk(/* glsl */`${DEPTH}
      uniform sampler2D tMap; uniform vec2 uPx; uniform float uInk, uAO, uFar;
      void main(){
        vec4 c = texture2D(tMap, vUv); float d = lin(vUv);
        vec2 o = uPx * 1.0;
        float l = lin(vUv - vec2(o.x, 0.)), r = lin(vUv + vec2(o.x, 0.)), t = lin(vUv + vec2(0., o.y)), b = lin(vUv - vec2(0., o.y));
        // second derivative of depth: ignores slanted planes, catches silhouettes and creases
        float e = max(abs(l + r - 2. * d), abs(t + b - 2. * d)) / d;
        float edge = smoothstep(.006, .02, e) * (1. - smoothstep(uFar * .8, uFar * 1.8, d));
        float ao = 0.;
        for (int i = 0; i < 10; i++) { float a = float(i) * 2.4, q = (float(i) + 1.) / 10.; vec2 s = vec2(cos(a), sin(a)) * q * .35 / d; s.x *= uPx.x / uPx.y;
          float dd = d - lin(vUv + s * 1.2); ao += smoothstep(.03, .25, dd) * (1. - smoothstep(.4, 1.1, dd)); }
        ao = 1. - uAO * ao / 10.;
        vec3 col = c.rgb * mix(vec3(.42, .26, .38), vec3(1.), ao);
        col = mix(col, col * vec3(.2, .12, .16), edge * uInk);
        gl_FragColor = vec4(col, 1.);
      }`, { tMap: U(), tDepth: U(), uCam: cam, uPx: px, uInk: U(0.7), uAO: U(0.5), uFar: U(30) });
    this.down = mk(/* glsl */`uniform sampler2D tMap; uniform vec2 uPx; uniform float uThr;
      void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) c += min(texture2D(tMap, vUv + vec2(x, y) * uPx).rgb, vec3(12.)); c *= .25;
        float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThr, uThr + .6, l); gl_FragColor = vec4(c, 1.); }`, { tMap: U(), uPx: U(new THREE.Vector2()), uThr: U(0) });
    this.up = mk(/* glsl */`uniform sampler2D tMap, tAdd; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tMap, vUv).rgb * 4.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) if (x != 0 || y != 0) c += texture2D(tMap, vUv + vec2(x, y) * uPx).rgb * ((x == 0 || y == 0) ? 2. : 1.);
        gl_FragColor = vec4(c / 16. + texture2D(tAdd, vUv).rgb, 1.); }`, { tMap: U(), tAdd: U(), uPx: U(new THREE.Vector2()) });
    this.dof = mk(/* glsl */`${DEPTH}
      uniform sampler2D tMap; uniform vec2 uPx; uniform vec2 uFocus; uniform float uAmt;
      float coc(float d){ float x = (d - uFocus.x); float f = x > 0. ? smoothstep(uFocus.y, uFocus.y * 4.5, x) : smoothstep(uFocus.y * .9, uFocus.y * 2.2, -x) * .8; return f; }
      void main(){
        float d = lin(vUv), c0 = coc(d); vec3 c = texture2D(tMap, vUv).rgb; float w = 1.; float R = uAmt * 7.;
        for (int i = 0; i < 28; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 28.); vec2 uv = vUv + vec2(cos(a), sin(a)) * q * R * uPx;
          float ds = lin(uv), cs = coc(ds); float k = smoothstep(q - .25, q + .1, ds < d ? cs : min(cs, c0)); vec3 s = texture2D(tMap, uv).rgb; k *= 1. + min(dot(s, vec3(.33)), 3.) * .5; c += s * k; w += k; }
        gl_FragColor = vec4(c / w, c0); }`, { tMap: U(), tDepth: U(), uCam: cam, uPx: U(new THREE.Vector2()), uFocus: U(new THREE.Vector2()), uAmt: U(1) });
    this.final = mk(/* glsl */`
      uniform sampler2D tMap, tBloom; uniform vec2 uPx; uniform float uExp, uSat, uCon, uVig, uBloom, uTime, uFade; uniform vec3 uLift, uGain;
      vec3 tm(vec3 x){ // soft shoulder that keeps mid-tone chroma (toon friendly)
        vec3 a = min(x, vec3(.6)), b = max(x - .6, 0.); return a + (1. - exp(-b * 1.6)) * .42; }
      void main(){
        vec2 q = vUv - .5; vec3 c = texture2D(tMap, vUv).rgb;
        #ifdef FXAA
          vec3 n = texture2D(tMap, vUv + vec2(0., uPx.y)).rgb, s = texture2D(tMap, vUv - vec2(0., uPx.y)).rgb, e = texture2D(tMap, vUv + vec2(uPx.x, 0.)).rgb, w = texture2D(tMap, vUv - vec2(uPx.x, 0.)).rgb;
          vec3 L = vec3(.3, .6, .1); float ln = dot(n, L), ls = dot(s, L), le = dot(e, L), lw = dot(w, L); vec2 g = vec2(ls - ln, le - lw); float gl = length(g);
          if (gl > .06) { g /= gl; c = .5 * (texture2D(tMap, vUv + g * uPx * .5).rgb + texture2D(tMap, vUv - g * uPx * .5).rgb); }
        #endif
        c += texture2D(tBloom, vUv).rgb * uBloom * .12;
        c = tm(c * uExp * uGain);
        float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, uSat); c = mix(vec3(.42), c, uCon); c += uLift * (1. - smoothstep(0., .5, l)) * .22;
        c *= 1. - uVig * smoothstep(.25, .85, dot(q, q) * 2.);
        c = pow(max(c, 0.), vec3(1. / 2.2));
        float n1 = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453); c += (n1 - .5) * .012;
        gl_FragColor = vec4(c * uFade, 1.);
      }`, { tMap: U(), tBloom: U(), uPx: px, uExp: U(1), uSat: U(1), uCon: U(1), uVig: U(0.3), uBloom: U(0.5), uTime: U(0), uFade: U(1), uLift: U(new THREE.Color()), uGain: U(new THREE.Color()) });
  }
  setSize(w, h) {
    this.dispose(); const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: quality.msaa }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.a = new THREE.WebGLRenderTarget(w, h, o); this.b = new THREE.WebGLRenderTarget(w, h, o);
    this.chain = []; let cw = w, ch = h; for (let i = 0; i < 5; i++) { cw = Math.max(2, cw >> 1); ch = Math.max(2, ch >> 1); this.chain.push([new THREE.WebGLRenderTarget(cw, ch, o), new THREE.WebGLRenderTarget(cw, ch, o)]); }
    this.px.value.set(1 / w, 1 / h); this.w = w; this.h = h;
    const D = this.final.material.defines; if (quality.msaa) delete D.FXAA; else D.FXAA = 1; this.final.material.needsUpdate = true;
  }
  dispose() { this.main?.depthTexture?.dispose(); [this.main, this.a, this.b, ...(this.chain || []).flat()].forEach((t) => t?.dispose()); }
  pass(q, target) { this.r.setRenderTarget(target); q.render(this.r); }
  render(scene, camera, time) {
    const L = this.look, r = this.r; this.cam.value.set(camera.near, camera.far);
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    const depth = this.main.depthTexture; let u = this.ink.material.uniforms;
    u.tMap.value = this.main.texture; u.tDepth.value = depth; u.uInk.value = L.ink; u.uAO.value = L.ao; u.uFar.value = this.focus.dist * 1.4; this.pass(this.ink, this.a);
    let cur = this.a;
    if (quality.dof && L.dof > 0) { u = this.dof.material.uniforms; u.tMap.value = cur.texture; u.tDepth.value = depth; u.uPx.value.set(1 / this.w, 1 / this.h).multiplyScalar(this.h / 900); u.uFocus.value.set(this.focus.dist, this.focus.range); u.uAmt.value = L.dof; this.pass(this.dof, this.b); cur = this.b; }
    if (quality.bloom) {
      let src = cur.texture, w = this.w, h = this.h;
      this.chain.forEach(([d], i) => { u = this.down.material.uniforms; u.tMap.value = src; u.uPx.value.set(.5 / w, .5 / h); u.uThr.value = i ? 0 : 0.9; this.pass(this.down, d); src = d.texture; w = d.width; h = d.height; });
      for (let i = this.chain.length - 2; i >= 0; i--) { const lo = this.chain[i + 1]; u = this.up.material.uniforms; u.tMap.value = i === this.chain.length - 2 ? lo[0].texture : lo[1].texture; u.tAdd.value = this.chain[i][0].texture; u.uPx.value.set(1 / lo[0].width, 1 / lo[0].height); this.pass(this.up, this.chain[i][1]); }
    }
    u = this.final.material.uniforms; u.tMap.value = cur.texture; u.tBloom.value = quality.bloom ? this.chain[0][1].texture : null; u.uBloom.value = quality.bloom ? L.bloom : 0;
    u.uExp.value = L.exposure; u.uSat.value = L.saturation; u.uCon.value = L.contrast; u.uVig.value = L.vignette; u.uTime.value = time % 10; u.uLift.value = L.lift; u.uGain.value = L.gain;
    this.pass(this.final, null);
  }
}
