// Post chain: HDR MSAA scene -> AO (half) + sun shafts (third) -> ink & composite -> bokeh DOF (half) -> bloom -> AA, grade. Owner: render agent.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { quality } from '../core/quality.js';
import { shared, LIGHT_GLSL } from './toon.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform vec2 uCam;
float inv(vec2 uv){ float z = texture2D(tDepth, uv).x; return mix(1. / uCam.x, 1. / uCam.y, z); } // 1/depth is linear on screen, so planes have zero curvature
float lin(vec2 uv){ return 1. / inv(uv); }`;
const COC = /* glsl */`
uniform vec4 uFocus; uniform float uNear; // distance, sharp to +far, far ramp, near ramp; sharp to -near
float coc(float d){ float x = d - uFocus.x; return x > 0. ? smoothstep(0., 1., (x - uFocus.y) / uFocus.z) : -.85 * smoothstep(0., 1., (-x - uNear) / uFocus.w); }`;
const U = (value = null) => ({ value }), V2 = () => U(new THREE.Vector2());
const mk = (fs, uniforms, defines = {}) => { const q = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 vUv;\n${fs}`, uniforms, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending })); q.u = uniforms; return q; };
const SHAFT_WARM = new THREE.Color(1.3, 0.98, 0.72);
const MAX_PIXELS = { smooth: 0.6e6, low: 1.1e6, medium: 2.4e6, high: 4.2e6 };

export class Post {
  constructor(renderer) {
    this.r = renderer; const cam = V2(), px = V2(), focus = U(new THREE.Vector4()), near = U(5), depth = U(); Object.assign(this, { cam, px, focusU: focus, nearU: near, depthU: depth });
    /** Artist multipliers on top of the time-of-day grade that Lighting supplies through `grade`. */
    this.look = { exposure: 1, saturation: 1, contrast: 1, vignette: 1, bloom: 1, ink: 0.8, ao: 1, dof: 1, shafts: 1, fade: 1 };
    this.grade = { exp: 1, sat: 1.04, con: 0.13, vig: 0.26, bloom: 0.5, shaft: 0.7, lift: new THREE.Color(0x241f42), gain: new THREE.Color(1, 1, 1) };
    this.focus = { dist: 20, far: 5, near: 5, farRamp: 11, nearRamp: 6 }; this.scale = 1; this.shadow = { map: U(), matrix: U(new THREE.Matrix4()) };

    this.ao = mk(/* glsl */`${DEPTH}
      uniform vec2 uPx; uniform float uTan;
      void main(){
        float i0 = inv(vUv), d = 1. / i0; float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 3.14159, occ = 0.;
        float asp = uPx.x / uPx.y, k = .5 / (uTan * d);
        for (int i = 0; i < PAIRS; i++) { // opposite pairs: a flat or tilted plane cancels exactly, only real hollows darken
          float a = a0 + float(i) * 3.14159 / float(PAIRS), q = (i - (i / 2) * 2 == 0) ? .16 : .55;
          vec2 s = vec2(cos(a) * asp, sin(a)) * q * k; float l = inv(vUv + s), r = inv(vUv - s);
          float bl = clamp((l - i0) * d * d / q, -1.2, 1.2), br = clamp((r - i0) * d * d / q, -1.2, 1.2); // height of each neighbour towards the eye, in radii
          bl *= 1. - smoothstep(1.4, 3., (l - i0) * d * d / q); br *= 1. - smoothstep(1.4, 3., (r - i0) * d * d / q);
          occ += clamp((bl + br) * .75 - .04, 0., 1.);
        }
        gl_FragColor = vec4(clamp(occ / float(PAIRS) * 1.5, 0., 1.), 0., 0., 1.);
      }`, { tDepth: depth, uCam: cam, uPx: V2(), uTan: U(0.23) }, { PAIRS: 8 });

    // Volumetric light: marches the shadow map, so shafts match whatever holes the scenery has.
    this.shafts = mk(/* glsl */`${DEPTH}
      uniform sampler2DShadow tSun; uniform mat4 uSunMat, uCamW; uniform vec2 uTanXY; uniform float uK;
      ${LIGHT_GLSL}
      void main(){
        vec3 o = uCamW[3].xyz, v = mat3(uCamW) * vec3((vUv * 2. - 1.) * uTanXY, -1.); float d = lin(vUv);
        float t0 = max((o.y - 3.6) / max(-v.y, .02), 0.), t1 = min(d, t0 + 14.); vec2 acc = vec2(0.);
        if (t1 > t0) {
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), dt = (t1 - t0) / float(STEPS);
          for (int i = 0; i < STEPS; i++) {
            vec3 p = o + v * (t0 + (float(i) + j) * dt); vec3 c = (uSunMat * vec4(p, 1.)).xyz; vec2 e = abs(c.xy - .5);
            float s = max(e.x, e.y) < .5 ? texture(tSun, c) : 1.; if (s <= 0.) continue;
            float hall = insideHall(p); vec2 rf = roofFilter(p);
            float mote = .65 + .7 * texture2D(tPaint, p.xz * .07 + p.y * .11 + uTime * vec2(.004, .007)).g;
            acc.x += s * hall * rf.y * mote; acc.y += s * (1. - hall) * smoothstep(3.6, .3, p.y) * (canopy(p) - (1. - uDapple));
          }
          acc *= dt;
        }
        acc.y /= max(uDapple, .1); gl_FragColor = vec4(1. - exp(-(acc.x * 2.4 + acc.y * .02) * uK), 0., 0., 1.);
      }`, { tDepth: depth, uCam: cam, tSun: this.shadow.map, uSunMat: this.shadow.matrix, uCamW: U(new THREE.Matrix4()), uTanXY: V2(), uK: U(1), uRoom: shared.uRoom, uRoof: shared.uRoof, uSunDir: shared.uSunDir, tPaint: shared.tPaint, uDapple: shared.uDapple, uCloud: shared.uCloud, uTime: shared.uTime, uWind: shared.uWind }, { STEPS: 14 });
    this.blur = mk(/* glsl */`uniform sampler2D tMap; uniform vec2 uPx;
      void main(){ float s = 0.; for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) s += texture2D(tMap, vUv + (vec2(x, y) + .5) * uPx).r; gl_FragColor = vec4(s / 16., 0., 0., 1.); }`, { tMap: U(), uPx: V2() });

    this.ink = mk(/* glsl */`${DEPTH}
      uniform sampler2D tMap, tAO, tShaft; uniform vec2 uPx, uAoPx; uniform float uInk, uAO, uLine, uFar, uPixel; uniform vec3 uShaftCol, uAoTint;
      void main(){
        vec4 c = texture2D(tMap, vUv); float i0 = inv(vUv), d = 1. / i0; vec2 o = uPx * uLine;
        float l = inv(vUv - vec2(o.x, 0.)), r = inv(vUv + vec2(o.x, 0.)), t = inv(vUv + vec2(0., o.y)), b = inv(vUv - vec2(0., o.y));
        float cx = (2. * i0 - l - r) * d * d, cy = (2. * i0 - t - b) * d * d;  // metres; >0 this pixel sits in front of its neighbours, <0 in a crease
        float q1 = (2. * i0 - inv(vUv + o) - inv(vUv - o)) * d * d, q2 = (2. * i0 - inv(vUv + vec2(o.x, -o.y)) - inv(vUv + vec2(-o.x, o.y))) * d * d;
        float m = max(cx, cy), px = uPixel * d;                                  // px = size of one pixel in metres here
        float front = smoothstep(.05 + px * 1.5, .16 + px * 3., m), n = .5 * min(cx, cy) + .3 * min(q1, q2); // both rings, or a fold blinks at every stair step of a slanted edge
        float crease = smoothstep(px * .8, px * 3., -n) * (1. - smoothstep(px * 5. + .03, px * 8. + .1, -n)) * .55;
        float edge = max(front, crease) * c.a * (1. - smoothstep(uFar, uFar * 1.7, d));
        if (crease > .02 && edge > .02) { // a hollow beside leaves, grass or drifts (low ink mask) is no contour
          vec4 k = vec4(texture2D(tMap, vUv - vec2(o.x, 0.)).a, texture2D(tMap, vUv + vec2(o.x, 0.)).a, texture2D(tMap, vUv + vec2(0., o.y)).a, texture2D(tMap, vUv - vec2(0., o.y)).a);
          edge = max(front, crease * smoothstep(.0, .6, min(min(k.x, k.y), min(k.z, k.w)))) * c.a * (1. - smoothstep(uFar, uFar * 1.7, d));
        }
        #ifdef LITE
          float a = texture2D(tAO, vUv).r * 4.;
        #else
          float a = texture2D(tAO, vUv + uAoPx * vec2(.5, .5)).r + texture2D(tAO, vUv + uAoPx * vec2(-1.5, .5)).r + texture2D(tAO, vUv + uAoPx * vec2(.5, -1.5)).r + texture2D(tAO, vUv + uAoPx * vec2(-1.5, -1.5)).r;
        #endif
        a = clamp(a * .25 * uAO, 0., 1.) * (1. - smoothstep(uFar, uFar * 2., d)); vec3 col = c.rgb;
        float lum = dot(col, vec3(.3, .55, .15)); a *= 1. - .6 * smoothstep(.9, 1.6, lum);        // glowing things are not occluded
        col *= mix(vec3(1.), uAoTint, a);
        col = mix(col, col * vec3(.20, .13, .17) + vec3(.004, .002, .004), edge * uInk);
        #ifdef SHAFTS
          float s = texture2D(tShaft, vUv).r; s = smoothstep(.02, .7, s); float pale = smoothstep(.07, .3, lum); col = col * (1. + s * uShaftCol * 2.8 * (1. - .93 * pale)) + uShaftCol * s * .25 * (1. - .86 * pale); // lights the air and what lies behind it, so grain stays readable through the beam
        #endif
        gl_FragColor = vec4(min(col, vec3(24.)), 1.);
      }`, { tMap: U(), tDepth: depth, tAO: U(), tShaft: U(), uCam: cam, uPx: px, uAoPx: V2(), uInk: U(0.8), uAO: U(1), uLine: U(1), uFar: U(30), uPixel: U(0.0004), uShaftCol: U(new THREE.Color()), uAoTint: U(new THREE.Color(0.34, 0.26, 0.42)) });

    // DOF, half resolution: prefilter packs signed circle of confusion, gather spreads near blur over sharp edges
    this.dofIn = mk(/* glsl */`${DEPTH}${COC}
      uniform sampler2D tMap; uniform vec2 uPx;
      void main(){ vec3 c = vec3(0.); float w = 0., nearC = 0., farC = 1.;
        for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) { vec2 uv = vUv + (vec2(x, y) - .5) * uPx; vec3 s = texture2D(tMap, uv).rgb; float k = coc(lin(uv)); nearC = min(nearC, k); farC = min(farC, max(k, 0.)); float g = 1. / (1. + max(s.r, max(s.g, s.b))); c += s * g; w += g; }
        gl_FragColor = vec4(c / w, nearC < -.01 ? nearC : farC); }`, { tMap: U(), tDepth: depth, uCam: cam, uFocus: focus, uNear: near, uPx: px });
    this.dof = mk(/* glsl */`
      uniform sampler2D tMap; uniform vec2 uPx; uniform float uR;
      void main(){
        vec4 c0 = texture2D(tMap, vUv); float own = abs(c0.a); vec3 far = c0.rgb * .02, near = vec3(0.); float fw = .02, nw = 0., cover = 0.;
        for (int i = 0; i < TAPS; i++) { float q = sqrt((float(i) + .5) / float(TAPS)), a = float(i) * 2.399963; vec4 s = texture2D(tMap, vUv + vec2(cos(a), sin(a)) * q * uR * uPx);
          float hi = 1. + 1.2 * smoothstep(.7, 1.8, max(s.r, max(s.g, s.b)));                    // highlights open into soft discs
          float nk = smoothstep(q - .22, q + .02, -s.a); near += s.rgb * nk * hi; nw += nk * hi; cover += nk;
          float fk = smoothstep(q - .22, q + .02, min(max(s.a, 0.), own + .12)) * hi; far += s.rgb * fk; fw += fk; }
        cover = clamp(cover / float(TAPS) * 2.1, 0., 1.); vec3 c = far / fw; if (nw > 0.) c = mix(c, near / nw, cover);
        gl_FragColor = vec4(c, max(smoothstep(.02, .3, max(c0.a, 0.)), cover));
      }`, { tMap: U(), uPx: V2(), uR: U(8) }, { TAPS: 28 });
    this.down = mk(/* glsl */`uniform sampler2D tMap; uniform vec2 uPx; uniform float uThr;
      void main(){ vec3 c = vec3(0.); float w = 0.; for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) { vec3 s = min(texture2D(tMap, vUv + vec2(x, y) * uPx).rgb, vec3(10.)); float g = uThr > 0. ? 1. / (1. + max(s.r, max(s.g, s.b))) : 1.; c += s * g; w += g; } c /= w;
        if (uThr > 0.) { float l = max(c.r, max(c.g, c.b)), k = clamp(l - uThr + .25, 0., .5); c *= max(k * k * 1., l - uThr) / max(l, 1e-3); } gl_FragColor = vec4(c, 1.); }`, { tMap: U(), uPx: V2(), uThr: U(0) });
    this.up = mk(/* glsl */`uniform sampler2D tMap, tAdd; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tMap, vUv).rgb * 4.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) if (x != 0 || y != 0) c += texture2D(tMap, vUv + vec2(x, y) * uPx).rgb * ((x == 0 || y == 0) ? 2. : 1.);
        gl_FragColor = vec4(c / 16. * .92 + texture2D(tAdd, vUv).rgb, 1.); }`, { tMap: U(), tAdd: U(), uPx: V2() });

    // smooth: ink, edge smoothing and grade in one pass straight from the scene. No other screen effect runs there.
    this.swift = mk(/* glsl */`${DEPTH}
      uniform sampler2D tMap; uniform vec2 uPx; uniform float uExp, uSat, uCon, uVig, uFade, uAspect, uInk, uFar, uPixel; uniform vec3 uLift, uGain;
      vec3 sq(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b))); } float luma(vec3 c){ return sqrt(dot(c, vec3(.3, .59, .11))); }
      void main(){
        vec4 m = texture2D(tMap, vUv); vec2 e = uPx * .5; vec3 a = sq(texture2D(tMap, vUv - e).rgb), b = sq(texture2D(tMap, vUv + vec2(e.x, -e.y)).rgb), f = sq(texture2D(tMap, vUv + vec2(-e.x, e.y)).rgb), g = sq(texture2D(tMap, vUv + e).rgb);
        float la = luma(a), lb = luma(b), lf = luma(f), lg = luma(g); vec3 c = sq(m.rgb); vec2 d = vec2((lf + lg) - (la + lb), (la + lf) - (lb + lg));
        if (max(abs(d.x), abs(d.y)) > .06) { d = clamp(d / max(min(abs(d.x), abs(d.y)), (la + lb + lf + lg) * .02 + .004), -5., 5.) * uPx; c = .25 * (sq(texture2D(tMap, vUv + d * .1667).rgb) + sq(texture2D(tMap, vUv - d * .1667).rgb) + sq(texture2D(tMap, vUv + d * .4).rgb) + sq(texture2D(tMap, vUv - d * .4).rgb)); }
        c /= max(1. - max(c.r, max(c.g, c.b)), .04);
        if (m.a > .05) { float i0 = inv(vUv), z = 1. / i0, cx = (2. * i0 - inv(vUv - vec2(uPx.x, 0.)) - inv(vUv + vec2(uPx.x, 0.))) * z * z, cy = (2. * i0 - inv(vUv - vec2(0., uPx.y)) - inv(vUv + vec2(0., uPx.y))) * z * z, px = uPixel * z, n = .5 * min(cx, cy); if (n < 0.) n += .3 * min((2. * i0 - inv(vUv + uPx) - inv(vUv - uPx)) * z * z, (2. * i0 - inv(vUv + vec2(uPx.x, -uPx.y)) - inv(vUv + vec2(-uPx.x, uPx.y))) * z * z); // both rings, or slanted folds break into dots
          float edge = max(smoothstep(.05 + px * 1.5, .16 + px * 3., max(cx, cy)), smoothstep(px * .8, px * 3., -n) * (1. - smoothstep(px * 5. + .03, px * 8. + .1, -n)) * .32) * (1. - .6 * smoothstep(.024, .038, px)) * m.a * (1. - smoothstep(uFar, uFar * 1.7, z)) * uInk;
          c = mix(c, c * vec3(.20, .13, .17) + vec3(.004, .002, .004), edge); }
        c = max(c, 0.) * uExp; float t = max(c.r, max(c.g, c.b)); if (t > .78) { float k = .78 + .22 * (1. - exp(-(t - .78) / .3)); c = mix(c * k / t, vec3(1., .955, .83) * k, .6 * smoothstep(.95, 2.2, t)); }
        c = pow(c, vec3(1. / 2.2)); float l = dot(c, vec3(.3, .56, .14)); c = mix(vec3(l), c, uSat * (1. + .12 * (1. - smoothstep(.1, .5, l)))); c = mix(c, c * c * (3. - 2. * c), uCon);
        c += uLift * (1. - c) * pow(1. - l, 3.) * .3; c *= mix(vec3(1.), uGain, smoothstep(.25, .9, l)); vec2 q = (vUv - .5) * vec2(mix(1., uAspect, .35), 1.); c *= mix(vec3(1.), vec3(.42, .36, .5), uVig * smoothstep(.12, .78, dot(q, q) * 1.7));
        gl_FragColor = vec4((c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.) * uFade, 1.);
      }`, { tMap: U(), tDepth: depth, uCam: cam, uPx: px, uExp: U(1), uSat: U(1), uCon: U(1), uVig: U(0.3), uFade: U(1), uAspect: U(1.6), uInk: U(0.8), uFar: U(30), uPixel: U(0.0004), uLift: U(new THREE.Color()), uGain: U(new THREE.Color()) });

    this.final = mk(/* glsl */`
      uniform sampler2D tMap, tBloom, tDof, tPaint; uniform vec2 uPx, uHPx; uniform float uExp, uSat, uCon, uVig, uBloom, uTime, uFade, uDof, uAspect; uniform vec3 uLift, uGain;
      vec3 sq(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b))); } vec3 usq(vec3 c){ return c / max(1. - max(c.r, max(c.g, c.b)), .04); }
      float luma(vec3 c){ return sqrt(dot(c, vec3(.3, .59, .11))); }
      vec3 scene(vec2 uv){ return sq(texture2D(tMap, uv).rgb); }
      vec3 aa(vec2 uv){ // compact FXAA in range-compressed light: cleans depth ink and foliage without softening paint
        vec3 m = scene(uv); float a = luma(scene(uv + uPx * vec2(-.5, -.5))), b = luma(scene(uv + uPx * vec2(.5, -.5))), c = luma(scene(uv + uPx * vec2(-.5, .5))), d = luma(scene(uv + uPx * vec2(.5, .5))), l = luma(m);
        float lo = min(l, min(min(a, b), min(c, d))), hi = max(l, max(max(a, b), max(c, d))); if (hi - lo < max(.03, hi * .09)) return m;
        vec2 g = vec2((c + d) - (a + b), (a + c) - (b + d)); g = clamp(g / max(min(abs(g.x), abs(g.y)), (a + b + c + d) * .02 + .004), -SPAN, SPAN) * uPx;
        vec3 A = .5 * (scene(uv + g * -.1667) + scene(uv + g * .1667)), B = A * .5 + .25 * (scene(uv - g * .5) + scene(uv + g * .5)); float y = luma(B); return (y < lo || y > hi) ? A : B; }
      vec3 shoulder(vec3 c){ // hue-preserving knee: mid-tones untouched, highlights roll to a warm paper white instead of clipping
        float m = max(c.r, max(c.g, c.b)); if (m <= .78) return c; float t = .78 + .22 * (1. - exp(-(m - .78) / .3)); c *= t / m; return mix(c, vec3(1., .955, .83) * t, .6 * smoothstep(.95, 2.2, m)); }
      void main(){
        vec3 c = usq(aa(vUv)); vec2 q = vUv - .5;
        if (uDof > 0.) { vec4 b;
        #ifdef LITE
          b = texture2D(tDof, vUv);
        #else
          b = texture2D(tDof, vUv + uHPx * vec2(.5, .5)) + texture2D(tDof, vUv + uHPx * vec2(-.5, .5)) + texture2D(tDof, vUv + uHPx * vec2(.5, -.5)) + texture2D(tDof, vUv - uHPx * .5); b *= .25;
        #endif
         c = mix(c, b.rgb, clamp(b.a * uDof, 0., 1.)); }
        c += texture2D(tBloom, vUv).rgb * uBloom;
        c = shoulder(max(c, 0.) * uExp); c = pow(c, vec3(1. / 2.2));
        float l = dot(c, vec3(.3, .56, .14));
        c = mix(vec3(l), c, uSat * (1. + .12 * (1. - smoothstep(.1, .5, l)))); // a little richer in the darks, like layered glazes
        c = mix(c, c * c * (3. - 2. * c), uCon);
        c += uLift * (1. - c) * pow(1. - l, 3.) * .3; c *= mix(vec3(1.), uGain, smoothstep(.25, .9, l));
        float v = dot(q * vec2(mix(1., uAspect, .35), 1.), q * vec2(mix(1., uAspect, .35), 1.)); c *= mix(vec3(1.), vec3(.42, .36, .5), uVig * smoothstep(.12, .78, v * 1.7));
        vec2 gp = gl_FragCoord.xy / 512.; c *= 1. + (texture2D(tPaint, gp).a - .5) * .018;   // paper tooth
        c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
        gl_FragColor = vec4(c * uFade, 1.);
      }`, { tMap: U(), tBloom: U(), tDof: U(), tPaint: shared.tPaint, uPx: px, uHPx: V2(), uExp: U(1), uSat: U(1), uCon: U(1), uVig: U(0.3), uBloom: U(0.5), uTime: U(0), uFade: U(1), uDof: U(0), uAspect: U(1.6), uLift: U(new THREE.Color()), uGain: U(new THREE.Color()) }, { SPAN: '4.' });
  }
  /** Output size in device pixels. Internal targets follow `scale` (adaptive resolution) and a per-tier pixel cap. */
  setSize(w, h, scale = this.scale) {
    this.scale = scale; this.outW = w; this.outH = h; const cap = Math.min(1, Math.sqrt((MAX_PIXELS[quality.tier] || 4.2e6) / (w * h)));
    w = Math.max(64, Math.round(w * cap * scale)); h = Math.max(64, Math.round(h * cap * scale)); const key = `${w}x${h}|${quality.tier}`; if (key === this.key) return; this.key = key; this.dispose();
    const rt = (a, b, extra) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...extra }), one = { type: THREE.UnsignedByteType, format: THREE.RedFormat };
    this.main = rt(w, h, { depthBuffer: true, samples: quality.msaa }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.main.depthTexture.minFilter = this.main.depthTexture.magFilter = THREE.NearestFilter;
    this.px.value.set(1 / w, 1 / h); this.w = w; this.hgt = h; if (quality.smooth) { this.a = this.aoT = this.aoB = this.sh = this.h = this.half = null; this.chain = []; this.useShafts = this.useDof = this.useBloom = false; return; }
    this.a = rt(w, h); const hq = quality.name === 'high', ak = hq ? 2 : 3, sk = hq ? 3 : 4; this.aoT = rt(w / ak, h / ak, one); this.aoB = hq ? null : rt(w / ak, h / ak, one); this.useShafts = !!quality.shafts; this.useDof = !!quality.dof; this.useBloom = !!quality.bloom;
    this.sh = this.useShafts ? [rt(w / sk, h / sk, one), rt(w / sk, h / sk, one)] : null; this.h = this.useDof ? [rt(w / 2, h / 2), rt(w / 2, h / 2)] : null;
    this.chain = []; if (this.useBloom) { let cw = w / 2, ch = h / 2; for (let i = 0; i < 6 && Math.min(cw, ch) > 8; i++) { cw /= 2; ch /= 2; this.chain.push([rt(cw, ch), rt(cw, ch)]); } this.half = this.h ? null : rt(w / 2, h / 2); }
    this.px.value.set(1 / w, 1 / h); this.w = w; this.hgt = h;
    const D = (q, k, v) => { const d = q.material.defines; if (v === null ? k in d : d[k] !== v) { if (v === null) delete d[k]; else d[k] = v; q.material.needsUpdate = true; } };
    D(this.final, 'SPAN', quality.msaa ? '4.' : '7.'); D(this.ink, 'SHAFTS', this.useShafts ? 1 : null); D(this.ao, 'PAIRS', hq ? 8 : quality.name === 'low' ? 4 : 6); D(this.dof, 'TAPS', hq ? 36 : 18); D(this.shafts, 'STEPS', hq ? 18 : 10); D(this.ink, 'LITE', hq ? null : 1); D(this.final, 'LITE', hq ? null : 1);
  }
  dispose() { this.main?.depthTexture?.dispose(); [this.main, this.a, this.aoT, this.aoB, this.half, ...(this.sh || []), ...(this.h || []), ...(this.chain || []).flat()].forEach((t) => t?.dispose()); this.half = null; }
  pass(q, target) { this.r.setRenderTarget(target); q.render(this.r); }
  render(scene, camera, time) {
    const L = this.look, G = this.grade, r = this.r, H = this.hgt, tan = Math.tan((camera.fov * Math.PI) / 360); let u;
    this.cam.value.set(camera.near, camera.far); r.setClearAlpha(1);
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera); this.depthU.value = this.main.depthTexture; if (quality.smooth) { u = this.swift.u; u.uInk.value = L.ink; u.uPixel.value = 2 * tan / H; u.uFar.value = this.focus.dist * 1.5; return this.finish(this.main.texture, null, false, camera, time, this.swift); } if (quality.plain) return this.finish(this.main.texture, null, false, camera, time);
    u = this.ao.u; u.uTan.value = tan; u.uPx.value.set(1 / this.aoT.width, 1 / this.aoT.height); this.pass(this.ao, this.aoT); if (this.aoB) { this.blur.u.tMap.value = this.aoT.texture; this.blur.u.uPx.value.set(1 / this.aoT.width, 1 / this.aoT.height); this.pass(this.blur, this.aoB); }
    const sy = shared.uSunDir.value.y, slant = 1 - Math.min(1, Math.max(0, (sy - 0.665) / 0.095)), beam = G.shaft * L.shafts * slant * slant * (3 - 2 * slant); // a low sun throws a beam across the room; a high one only a short stub under the sill, which reads as smoke, so it goes and the light on the boards stays
    const sun = this.shadow.light?.shadow, shafts = this.useShafts && sun?.map && beam > 0.02;
    if (shafts) {
      u = this.shafts.u; u.tSun.value = sun.map.depthTexture; u.uSunMat.value = sun.matrix; u.uCamW.value = camera.matrixWorld; u.uTanXY.value.set(tan * camera.aspect, tan); u.uK.value = 1; this.pass(this.shafts, this.sh[0]);
      this.blur.u.tMap.value = this.sh[0].texture; this.blur.u.uPx.value.set(1 / this.sh[0].width, 1 / this.sh[0].height); this.pass(this.blur, this.sh[1]);
      this.blur.u.tMap.value = this.sh[1].texture; this.blur.u.uPx.value.multiplyScalar(1.6); this.pass(this.blur, this.sh[0]); // second, wider pass irons out the march pattern
    }
    u = this.ink.u; u.tMap.value = this.main.texture; u.tAO.value = (this.aoB || this.aoT).texture; u.uAoPx.value.set(1 / this.aoT.width, 1 / this.aoT.height); u.uInk.value = L.ink; u.uAO.value = L.ao; u.uLine.value = Math.max(1, H / 1000); u.uPixel.value = (2 * tan / H) * Math.max(1, H / 1000); u.uFar.value = this.focus.dist * 1.5;
    u.tShaft.value = shafts ? this.sh[0].texture : null; u.uShaftCol.value.copy(shared.uSun.value).multiply(SHAFT_WARM).multiplyScalar(shafts ? 0.92 * beam : 0); this.pass(this.ink, this.a);

    const src = this.a.texture, dof = this.useDof && L.dof > 0; let half = this.half;
    this.focusU.value.set(this.focus.dist, this.focus.far, this.focus.farRamp, this.focus.nearRamp); this.nearU.value = this.focus.near;
    if (!dof) { this.focusU.value.set(1, 1e6, 1, 1); this.nearU.value = 1e6; }
    if (dof || this.useBloom) { half = this.h ? this.h[0] : this.half; this.dofIn.u.tMap.value = src; this.pass(this.dofIn, half); }
    if (dof) { u = this.dof.u; u.tMap.value = half.texture; u.uPx.value.set(1 / half.width, 1 / half.height); u.uR.value = L.dof * half.height * 0.018; this.pass(this.dof, this.h[1]); }
    if (this.useBloom) {
      let s = half; this.chain.forEach(([d], i) => { u = this.down.u; u.tMap.value = s.texture; u.uPx.value.set(0.5 / s.width, 0.5 / s.height); u.uThr.value = i ? 0 : 0.92; this.pass(this.down, d); s = d; });
      for (let i = this.chain.length - 2; i >= 0; i--) { const lo = i === this.chain.length - 2 ? this.chain[i + 1][0] : this.chain[i + 1][1]; u = this.up.u; u.tMap.value = lo.texture; u.tAdd.value = this.chain[i][0].texture; u.uPx.value.set(1 / lo.width, 1 / lo.height); this.pass(this.up, this.chain[i][1]); }
    }
    this.finish(src, this.useBloom, dof, camera, time);
  }
  /** Grade to screen. */
  finish(src, bloom, dof, camera, time, quad = this.final) {
    const L = this.look, G = this.grade, u = quad.u; u.tMap.value = src; if (quad === this.final) { u.tBloom.value = bloom ? this.chain[0][1].texture : null; u.uBloom.value = bloom ? G.bloom * L.bloom * 0.4 : 0; u.tDof.value = dof ? this.h[1].texture : null; u.uDof.value = dof ? 1 : 0; if (dof) u.uHPx.value.set(1 / this.h[1].width, 1 / this.h[1].height); u.uTime.value = time % 100; }
    u.uExp.value = L.exposure * G.exp; u.uSat.value = L.saturation * G.sat; u.uCon.value = L.contrast * G.con; u.uVig.value = L.vignette * G.vig * 1.6; u.uFade.value = L.fade; u.uAspect.value = camera.aspect; u.uLift.value.copy(G.lift).convertLinearToSRGB(); u.uGain.value.copy(G.gain).convertLinearToSRGB();
    this.pass(quad, null);
  }
}
