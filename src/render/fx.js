// Particles. One pooled, premultiplied, instanced draw call for every burst/attached effect (additive glow included) and one
// stateless, vertex-animated instanced draw call for weather and ambience. All sprites are drawn here. Owner: render agent.
//   fx.burst(kind, pos, { count, color, size, dir:[x,y,z], power, floor, spread })      fx.attach(kind, object3D | vec3, { offset:[x,y,z], rate, color, size }) -> { stop() }
import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { rng } from '../core/rng.js';
import { shared, LIGHT_GLSL } from './toon.js';

export const KINDS = ['steam', 'sparkle', 'hearts', 'coins', 'crumbs', 'dust', 'splash', 'confetti', 'smoke', 'petals', 'leaves', 'snow', 'rain', 'fireflies', 'notes', 'zzz', 'poof', 'dustMotes'];

// ---------------------------------------------------------------- sprite atlas (8 x 4 cells), painted on canvas
const CELLS = ['glow', 'star', 'heart', 'coin', 'coinEdge', 'crumb', 'drop', 'ring', 'puff', 'puff2', 'puff3', 'ribbon', 'square', 'dotp', 'petal', 'petal2', 'leaf', 'leaf2', 'flake', 'flakeS', 'streak', 'note', 'note2', 'zed', 'crown', 'spark', 'cookie', 'mote', 'fluff', 'tri', 'fluff2', 'blank'];
const CELL = Object.fromEntries(CELLS.map((n, i) => [n, i])), INK = '#3a2230', SZ = 128;
let atlasTex = null;
function atlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas'); c.width = SZ * 8; c.height = SZ * 4; const g = c.getContext('2d', { willReadFrequently: true }); g.lineJoin = g.lineCap = 'round';
  const at = (name, fn) => { const i = CELL[name]; g.save(); g.beginPath(); g.rect((i % 8) * SZ + 3, Math.floor(i / 8) * SZ + 3, SZ - 6, SZ - 6); g.clip(); g.translate((i % 8) * SZ + SZ / 2, Math.floor(i / 8) * SZ + SZ / 2); fn(); g.restore(); };
  const path = (f, fill, line = 6) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } };
  /** cel shading for a closed path: white body, one cool shadow shape, one highlight; tinted later by the instance colour */
  const cel = (f, { line = 7, sx = 9, sy = 11, shade = '#b9aecb', hi } = {}) => { path(f, '#fff', line * 2); g.save(); g.beginPath(); f(); g.clip(); g.fillStyle = shade; g.fillRect(-64, -64, 128, 128); g.translate(-sx, -sy); path(f, '#fff', 0); g.restore(); if (hi) { g.fillStyle = '#fff'; hi(); } };
  const radial = (r, stops) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([p, a]) => q.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); };
  const starP = (n, R, r, rot = -Math.PI / 2) => () => { for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, q = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
  const spike = (R, r) => () => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + Math.PI / 4; if (!i) g.moveTo(R, 0); g.quadraticCurveTo(Math.cos(b) * r * 0.5, Math.sin(b) * r * 0.5, Math.cos(a + Math.PI / 2) * R, Math.sin(a + Math.PI / 2) * R); } g.closePath(); };
  const heart = (s) => () => { g.moveTo(0, 40 * s); g.bezierCurveTo(-58 * s, 2 * s, -46 * s, -44 * s, -20 * s, -40 * s); g.bezierCurveTo(-8 * s, -39 * s, -2 * s, -30 * s, 0, -22 * s); g.bezierCurveTo(4 * s, -32 * s, 12 * s, -40 * s, 24 * s, -39 * s); g.bezierCurveTo(50 * s, -36 * s, 54 * s, 4 * s, 0, 40 * s); };
  at('glow', () => radial(60, [[0, 1], [0.12, 0.72], [0.35, 0.24], [0.7, 0.05], [1, 0]])); at('mote', () => radial(40, [[0, 1], [0.3, 0.8], [0.55, 0.22], [1, 0]]));
  at('star', () => { path(spike(58, 34), '#fff', 0); radial(34, [[0, 0.9], [0.4, 0.3], [1, 0]]); }); at('spark', () => path(spike(56, 14), '#fff', 0));
  at('heart', () => cel(heart(1.12), { shade: '#c793b4', hi: () => { g.save(); g.translate(-24, -22); g.rotate(-0.6); g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, 7); g.fill(); g.restore(); } }));
  at('coin', () => { cel(() => g.arc(0, 0, 48, 0, 7), { shade: '#c08d86', sx: 7, sy: 8 }); g.strokeStyle = '#a87468'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.stroke(); path(() => { g.moveTo(-14, 16); g.quadraticCurveTo(-20, -6, 0, -22); g.quadraticCurveTo(20, -6, 14, 16); g.quadraticCurveTo(0, 24, -14, 16); }, '#fff', 5); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-26, -26, 12, 5, -0.8, 0, 7); g.fill(); });
  at('coinEdge', () => cel(() => g.roundRect(-9, -48, 18, 96, 8), { shade: '#c08d86', sx: 5, sy: 0, line: 6 }));
  at('crumb', () => cel(() => { [[-30, -8], [-14, -30], [16, -26], [34, -4], [22, 26], [-10, 30], [-32, 14]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); }, { line: 6 }));
  at('cookie', () => { cel(() => { g.moveTo(-40, 10); g.quadraticCurveTo(-36, -34, 6, -38); g.lineTo(14, -18); g.lineTo(30, -12); g.quadraticCurveTo(30, 28, -6, 32); g.closePath(); }, { line: 6 }); g.fillStyle = '#6b4038'; [[-16, -8], [4, 10], [-4, -24]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }); });
  at('drop', () => cel(() => { g.moveTo(0, -48); g.bezierCurveTo(8, -20, 32, -2, 30, 18); g.bezierCurveTo(28, 48, -28, 48, -30, 18); g.bezierCurveTo(-32, -2, -8, -20, 0, -48); }, { line: 4, shade: '#a9b9dc', hi: () => { g.beginPath(); g.ellipse(-12, 14, 5, 10, 0.4, 0, 7); g.fill(); } }));
  at('ring', () => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 0, 50, 50, 0, 0.3, 5.2); g.stroke(); g.lineWidth = 4; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(0, 0, 30, 30, 0, 1.6, 6.8); g.stroke(); });
  at('crown', () => { g.fillStyle = '#fff'; [[-0.95, 24, 3], [-0.6, 40, 4], [-0.22, 30, 3], [0.12, 47, 4], [0.5, 26, 3], [0.86, 36, 3.5]].forEach(([a, l, w], i) => { const sx = Math.sin(a), cy = Math.cos(a); g.globalAlpha = 0.55 + 0.1 * (i % 3); g.beginPath(); g.moveTo(sx * 9 - w, 40); g.quadraticCurveTo(sx * l * 0.5, 40 - cy * l * 0.7, sx * l, 40 - cy * l); g.quadraticCurveTo(sx * l * 0.5 + w, 40 - cy * l * 0.5, sx * 9 + w, 40); g.fill(); }); g.globalAlpha = 0.7; [[-34, 4, 2.6], [22, -20, 2.2], [40, 12, 3]].forEach(([x, y, q]) => { g.beginPath(); g.ellipse(x, y, q * 0.8, q * 1.3, x * 0.01, 0, 7); g.fill(); }); }); // a brushed flick of water
  const r = rng('puffs'); ['puff', 'puff2', 'puff3'].forEach((n) => at(n, () => { // storybook cloud: scalloped edge, soft inner modelling, no hard ink
    const lobes = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283 + r() * 0.5, q = r.range(20, 30); return [Math.cos(a) * q, Math.sin(a) * q * 0.9, r.range(17, 26)]; }); const f = () => { lobes.forEach(([x, y, s]) => { g.moveTo(x + s, y); g.arc(x, y, s, 0, 7); }); g.moveTo(26, 0); g.arc(0, 0, 28, 0, 7); };
    g.filter = 'blur(1.6px)'; path(f, '#fff', 0); g.save(); g.beginPath(); f(); g.clip(); g.filter = 'blur(5px)'; g.fillStyle = '#b3a6c8'; g.fillRect(-64, -64, 128, 128); g.translate(-8, -13); lobes.forEach(([x, y, s]) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, s * 0.94, 0, 7); g.fill(); }); g.beginPath(); g.arc(-2, -2, 26, 0, 7); g.fill(); g.restore(); g.filter = 'none'; }));
  at('ribbon', () => { g.lineWidth = 24; g.strokeStyle = INK; const f = () => { g.beginPath(); g.moveTo(-34, 26); g.bezierCurveTo(-20, -44, 8, 44, 34, -26); }; f(); g.stroke(); g.lineWidth = 14; g.strokeStyle = '#fff'; f(); g.stroke(); }); at('square', () => cel(() => g.roundRect(-34, -24, 68, 48, 7), { line: 5, sx: 0, sy: 9 })); at('dotp', () => cel(() => g.arc(0, 0, 30, 0, 7), { line: 5 })); at('tri', () => cel(starP(3, 44, 24), { line: 5 }));
  const petal = (w) => () => { g.moveTo(0, 48); g.bezierCurveTo(-w, 22, -w * 0.9, -34, -10, -44); g.quadraticCurveTo(-2, -36, 2, -34); g.quadraticCurveTo(6, -40, 14, -44); g.bezierCurveTo(w, -26, w * 0.8, 24, 0, 48); }; at('petal', () => cel(petal(44), { line: 3, shade: '#e3a9c4', sx: 12, sy: 4 })); at('petal2', () => cel(petal(26), { line: 3, shade: '#e3a9c4', sx: 8, sy: 2 }));
  at('leaf', () => { cel(() => { g.moveTo(0, 52); g.bezierCurveTo(-40, 30, -40, -20, 0, -54); g.bezierCurveTo(40, -20, 40, 30, 0, 52); }, { line: 5, shade: '#b59a92', sx: 14, sy: 2 }); g.strokeStyle = '#8d6d62'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 50); g.lineTo(0, -36); [-16, 4, 24].forEach((y) => { g.moveTo(0, y); g.lineTo(-17, y - 13); g.moveTo(0, y); g.lineTo(17, y - 13); }); g.stroke(); });
  at('leaf2', () => { cel(() => { [[0, 54], [-6, 26], [-40, 34], [-30, 10], [-52, -8], [-24, -12], [-26, -38], [-8, -26], [0, -56], [10, -26], [28, -38], [24, -10], [52, -8], [30, 10], [40, 34], [6, 26]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); }, { line: 5, shade: '#b59a92', sx: 8, sy: 6 }); g.strokeStyle = '#8d6d62'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 50); g.lineTo(0, -30); g.moveTo(0, 18); g.lineTo(-26, 0); g.moveTo(0, 18); g.lineTo(26, 0); g.stroke(); });
  at('flake', () => { for (const [w, c] of [[13, '#a4aae0'], [7, '#fff']]) for (let i = 0; i < 6; i++) { g.strokeStyle = c; g.lineWidth = w; g.save(); g.rotate((i * Math.PI) / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46); g.moveTo(0, -30); g.lineTo(-12, -42); g.moveTo(0, -30); g.lineTo(12, -42); g.stroke(); g.restore(); } }); at('flakeS', () => { g.filter = 'blur(5px)'; g.fillStyle = '#8494d4'; g.beginPath(); g.ellipse(2, 4, 28, 25, 0.4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-2, -3, 21, 18, 0.4, 0, 7); g.fill(); g.filter = 'none'; }); // the violet shade keeps a flake readable on white drifts and on dark wood
  at('streak', () => { const q = g.createLinearGradient(0, -60, 0, 60); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.75, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.beginPath(); g.moveTo(-1, -60); g.lineTo(1, -60); g.lineTo(7, 48); g.arc(0, 50, 7, 0, Math.PI); g.closePath(); g.fill(); });
  const note = (two) => () => { const head = (x, y) => { g.save(); g.translate(x, y); g.rotate(-0.4); g.beginPath(); g.ellipse(0, 0, 17, 12, 0, 0, 7); g.restore(); }; for (const [w, col] of [[12, INK], [0, '#fff']]) { g.strokeStyle = g.fillStyle = col; const lw = 7 + w; g.lineWidth = lw; if (two) { g.beginPath(); g.moveTo(-18, 30); g.lineTo(-18, -30); g.lineTo(34, -40); g.lineTo(34, 20); g.stroke(); g.lineWidth = 12 + w; g.beginPath(); g.moveTo(-18, -28); g.lineTo(34, -38); g.stroke(); [[-32, 32], [20, 22]].forEach((p) => { head(...p); g.lineWidth = Math.max(w, 0.1); g.stroke(); g.fill(); }); } else { g.beginPath(); g.moveTo(8, 28); g.lineTo(8, -44); g.quadraticCurveTo(12, -22, 32, -14); g.quadraticCurveTo(34, 2, 26, 8); g.stroke(); head(-8, 30); g.lineWidth = Math.max(w, 0.1); g.stroke(); g.fill(); } } };
  at('note', note(false)); at('note2', note(true)); at('zed', () => { for (const [w, col] of [[30, INK], [16, '#fff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-26, -30); g.lineTo(26, -32); g.lineTo(-26, 30); g.lineTo(28, 28); g.stroke(); } });
  // snow comes as clumps: uneven lobes, soft rim, a little violet on the shaded side
  const fluff = (n, lobes, blur) => at(n, () => { const f = (dx, dy, k) => lobes.forEach(([x, y, q]) => { g.beginPath(); g.ellipse(x + dx, y + dy, q * k, q * k * 0.86, x * 0.03, 0, 7); g.fill(); }); g.filter = `blur(${blur}px)`; g.fillStyle = '#8494d4'; f(2, 4, 1.06); g.fillStyle = '#fff'; f(-2, -4, 0.76); g.filter = 'none'; });
  fluff('fluff', [[-12, -6, 17], [11, -11, 14], [6, 12, 18], [-15, 14, 10]], 3); fluff('fluff2', [[-8, 2, 22], [15, -4, 13], [8, 17, 9]], 5);
  // premultiply by hand so mip levels do not bleed black fringes
  const d = g.getImageData(0, 0, c.width, c.height), o = new Uint8Array(d.data.length); for (let i = 0; i < o.length; i += 4) { const a = d.data[i + 3] / 255; o[i] = d.data[i] * a; o[i + 1] = d.data[i + 1] * a; o[i + 2] = d.data[i + 2] * a; o[i + 3] = d.data[i + 3]; }
  const t = new THREE.DataTexture(o, c.width, c.height, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (atlasTex = t);
}
const SPRITE = /* glsl */`
uniform sampler2D tAtlas; uniform vec3 uFxLight;
// returns premultiplied colour. glow 0: lit paper sprite, 1: additive light
vec4 sprite(vec2 uv, float cell, vec3 tint, float alpha, float glow) {
  vec2 o = vec2(mod(cell, 8.), floor(cell / 8.)); uv = clamp(uv, .03, .97); vec4 t = texture2D(tAtlas, (o + vec2(uv.x, 1. - uv.y)) / vec2(8., 4.));
  vec3 c = t.a > .001 ? pow(t.rgb / t.a, vec3(2.2)) : vec3(0.); c *= tint * mix(min(uFxLight * .6 + .48, vec3(1.12)), vec3(1.), glow);
  return vec4(c * t.a, t.a * (1. - glow)) * alpha;
}`;

// ---------------------------------------------------------------- pooled CPU particles
const MODE = { SPIN: 0, FLAT: 1, COIN: 2, FLUTTER: 3, WISP: 4, STRETCH: 5 };
const VERT = /* glsl */`
attribute vec4 iPos, iCol, iMisc, iVel; // xyz,size  rgb,alpha  rot,cell,glow,mode  vel xyz, life 0..1
varying vec2 vUv; varying vec4 vCol; varying vec4 vMisc; varying float vLife; varying vec3 vGlow; uniform vec4 uLampP[4]; uniform vec3 uLampC[4]; uniform int uLampN;
void main() {
  vGlow = vec3(0.); if (iMisc.w > 3.5 && iMisc.w < 4.5) for (int i = 0; i < 4; i++) { if (i >= uLampN) break; vec3 d = (uLampP[i].xyz - iPos.xyz) * vec3(1., .5, 1.); float k = max(1. - dot(d, d) / (uLampP[i].w * uLampP[i].w), 0.); vGlow += uLampC[i] * k * k; }
  vUv = uv; vCol = iCol; vMisc = iMisc; vLife = iVel.w; vec2 q = position.xy; float m = iMisc.w, s = iPos.w, r = iMisc.x;
  vec4 mv = viewMatrix * vec4(iPos.xyz, 1.);
  if (m < .5) { float c = cos(r), n = sin(r); mv.xy += mat2(c, n, -n, c) * q * s; }
  else if (m < 1.5) { mv = viewMatrix * vec4(iPos.xyz + vec3(q.x, 0., -q.y) * s, 1.); }                       // lies on the floor
  else if (m < 2.5) { float w = cos(r); q.x *= max(abs(w), .2); float l = r * .23, c = cos(l), n = sin(l); mv.xy += mat2(c, n, -n, c) * q * s; vMisc.z = 0.; } // tumbling coin
  else if (m < 3.5) { vec3 a = vec3(cos(r), sin(r * .7) * .5, sin(r)), b = normalize(cross(a, vec3(sin(r * .53), .6, cos(r * .31)))); mv = viewMatrix * vec4(iPos.xyz + (normalize(a) * q.x + b * q.y) * s, 1.); } // paper flutter, real 3D plane
  else if (m < 4.5) { mv.xy += vec2(q.x * s * .95, (q.y + .5) * s * 1.9); } // grows from its emitter, never below it
  else { vec3 v = mat3(viewMatrix) * iVel.xyz; vec2 d = length(v.xy) > .01 ? normalize(v.xy) : vec2(0., 1.); float k = 1. + min(length(v.xy) * .22, 2.); mv.xy += (vec2(-d.y, d.x) * -q.x + d * q.y * k) * s; }
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
varying vec2 vUv; varying vec4 vCol, vMisc; varying float vLife; varying vec3 vGlow; uniform float uTime; uniform sampler2D tPaint;
${SPRITE}
void main() {
  if (vMisc.w > 3.5 && vMisc.w < 4.5) { // steam: broad veils of wet ink that lean, curl and dissolve; never more than a third opaque
    float v = vUv.y, u = (vUv.x - .5) * 2., ph = vMisc.x, tt = uTime * .7, a = 0.;
    for (int i = 0; i < 2; i++) { float k = float(i), p = ph + k * 1.9, sw = v * (5.4 + k) - tt * (1.4 + k * .35) + p;
      float x = mix(.03, .5, v) * sin(sw) + .12 * v * sin(sw * 2.1 + 1.), w = mix(.09, .3, v) * (1. + .3 * k), d = (u - x) / w;
      float s = d * cos(sw) > 0. ? exp(-d * d * 2.2) : exp(-d * d * .8); a += s * (.62 - .16 * k); } // firmer on the outside of each curl
    float n = texture2D(tPaint, vec2(u * .13 + ph, v * .17 - uTime * .045)).g; a *= .45 + .85 * smoothstep(vLife * .8 - .2, vLife * .8 + .45, n);
    a *= smoothstep(0., .2, v) * smoothstep(1., .3, v) * smoothstep(1., .6, abs(u)); a = min(a * vCol.a, .35); if (a < .004) discard;
    float l = dot(uFxLight, vec3(.3, .5, .2)); vec3 c = vCol.rgb * min(mix(uFxLight, vec3(l), .65) * .75 + .1 + vGlow * .62, vec3(1.05)); gl_FragColor = vec4(c * a, a * .85);
  } else { float cell = vMisc.y; if (vMisc.w > 1.5 && vMisc.w < 2.5 && abs(cos(vMisc.x)) < .26) cell = 4.; 
    vec4 c = sprite(vUv, cell, vCol.rgb, vCol.a, vMisc.z); if (c.a + c.r + c.g + c.b < .004) discard; gl_FragColor = c; }
}`;
const pre = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
function quads(n) { const p = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); g.instanceCount = 0; g.userData.max = n; return g; }

const R = Math.random, rr = (a, b) => a + (b - a) * R(), pick = (a) => a[(R() * a.length) | 0];
const col = (h) => new THREE.Color(h), list = (...a) => a.map(col);
const PARTY = list('#ff6f61', '#ffc94a', '#4fc3b0', '#7b9cf0', '#f59ac0', '#9bd45f', '#fff2d6'), PETAL = list('#ffc4d6', '#ffd9e2', '#fff0f0', '#ffaec6'), LEAF = list('#e88a34', '#d65a32', '#f2b544', '#b8452f', '#c9a13a');
/* Each kind: spawn(i) recipe. vel = [spread xz, up min, up max]; g gravity, drag, bounce, turb(ulence), size range, grow (size multiplier at death), fade [in, out start] */
const DEF = {
  steam: { n: 2, rate: 0.75, cells: ['blank'], mode: MODE.WISP, life: [2.4, 3.4], size: [0.4, 0.54], grow: 1.35, vel: [0.012, 0.1, 0.16], spread: 0.018, g: 0, drag: 0.1, color: list('#fffaf2'), alpha: 0.6, fade: [0.3, 0.45], lift: 0.05 },
  smoke: { n: 6, rate: 4.5, cells: ['puff', 'puff2', 'puff3'], life: [1.8, 2.8], size: [0.16, 0.26], grow: 3, vel: [0.12, 0.45, 0.75], spread: 0.05, g: -0.12, drag: 0.6, spin: 0.6, turb: 0.5, color: list('#c9bcae', '#b5a79e'), alpha: 0.62, fade: [0.15, 0.35] },
  dust: { n: 5, rate: 5, cells: ['puff', 'puff2', 'puff3'], life: [0.45, 0.8], size: [0.09, 0.17], grow: 2.1, vel: [0.7, 0.15, 0.5], spread: 0.1, g: 0.3, drag: 4, spin: 1.4, color: list('#e9d6b4', '#dcc59c'), alpha: 0.8, fade: [0.05, 0.45] },
  poof: { n: 14, rate: 10, cells: ['puff', 'puff2', 'puff3'], life: [0.5, 0.95], size: [0.24, 0.44], grow: 1.7, ring: 2.6, vel: [0.6, 0.2, 1.1], spread: 0.12, g: -0.2, drag: 4.5, spin: 1.2, color: list('#fffaf0', '#fdeee0'), alpha: 0.95, fade: [0.02, 0.5], also: ['sparkle', 6] },
  sparkle: { n: 12, rate: 5, cells: ['star', 'spark', 'star'], life: [0.55, 1.15], size: [0.1, 0.26], grow: 0.2, pop: 1, vel: [1.1, 0.5, 1.7], spread: 0.14, g: 0.9, drag: 2.4, spin: 1.2, glow: 0.8, color: list('#ffe9a0', '#fff6da', '#ffd76a'), alpha: 1, fade: [0.05, 0.55], twinkle: 1 },
  hearts: { n: 6, rate: 1.6, cells: ['heart'], life: [1.2, 1.9], size: [0.17, 0.3], grow: 1.12, pop: 1, vel: [0.45, 0.65, 1.15], spread: 0.16, g: -0.12, drag: 1.3, sway: 1.1, tilt: 0.3, color: list('#ff5f7c', '#ff7d95', '#f74a68'), alpha: 1, fade: [0.02, 0.72] },
  coins: { n: 7, rate: 4, cells: ['coin'], mode: MODE.COIN, life: [1.25, 1.7], size: [0.19, 0.23], grow: 1, vel: [0.95, 2.6, 3.7], spread: 0.06, g: 9.4, drag: 0.15, bounce: 0.52, spin: 13, color: list('#ffcf4a', '#ffd95e'), alpha: 1, fade: [0.01, 0.84], also: ['sparkle', 4] },
  crumbs: { n: 10, rate: 7, cells: ['crumb', 'cookie', 'crumb', 'crumb'], life: [0.8, 1.4], size: [0.045, 0.095], grow: 1, vel: [0.85, 0.9, 2.1], spread: 0.08, g: 9, drag: 0.3, bounce: 0.36, spin: 9, color: list('#e2a65a', '#c98744', '#f0c27c'), alpha: 1, fade: [0.01, 0.8] },
  splash: { n: 14, rate: 8, cells: ['drop'], mode: MODE.STRETCH, life: [0.5, 0.9], size: [0.05, 0.11], grow: 0.7, vel: [1.05, 1.3, 2.7], spread: 0.05, g: 9, drag: 0.2, color: list('#a8dcf2', '#d8f2fb', '#86c8ea'), alpha: 0.95, fade: [0.01, 0.75], floorKill: 1, also: ['ripple', 2] },
  ripple: { n: 1, rate: 1, cells: ['ring'], mode: MODE.FLAT, life: [0.6, 0.9], size: [0.12, 0.2], grow: 4, vel: [0, 0, 0], spread: 0.08, g: 0, drag: 0, color: list('#e2f6ff'), alpha: 0.85, fade: [0.02, 0.2], onFloor: 1 },
  confetti: { n: 46, rate: 14, cells: ['square', 'ribbon', 'dotp', 'square', 'tri'], mode: MODE.FLUTTER, life: [2.4, 3.8], size: [0.085, 0.15], grow: 1, vel: [2.1, 2.8, 5.4], spread: 0.12, g: 4.4, drag: 2.1, bounce: 0.05, spin: 8, turb: 1.5, color: PARTY, alpha: 1, fade: [0.01, 0.86] },
  petals: { n: 12, rate: 3, cells: ['petal', 'petal2'], mode: MODE.FLUTTER, life: [2.6, 4.2], size: [0.09, 0.15], grow: 1, vel: [0.9, 0.7, 1.7], spread: 0.3, g: 0.95, drag: 1.7, bounce: 0, spin: 2.6, turb: 1.3, color: PETAL, alpha: 1, fade: [0.05, 0.85] },
  leaves: { n: 9, rate: 2.4, cells: ['leaf', 'leaf2'], mode: MODE.FLUTTER, life: [2.8, 4.4], size: [0.15, 0.24], grow: 1, vel: [0.9, 0.7, 1.7], spread: 0.3, g: 1.2, drag: 1.6, bounce: 0, spin: 2.4, turb: 1.5, color: LEAF, alpha: 1, fade: [0.05, 0.85] },
  snow: { n: 14, rate: 7, cells: ['flakeS', 'fluff', 'fluff2', 'flake'], life: [2.2, 3.4], size: [0.05, 0.11], grow: 1, vel: [0.5, 0.3, 1], spread: 0.35, g: 0.6, drag: 1.4, spin: 1, turb: 0.8, color: list('#ffffff', '#eef6ff'), alpha: 0.95, fade: [0.08, 0.75] },
  rain: { n: 12, rate: 16, cells: ['streak'], mode: MODE.STRETCH, life: [0.5, 0.7], size: [0.12, 0.2], grow: 1, vel: [0.1, -5, -4], spread: 0.4, g: 9, drag: 0, color: list('#bfe2f5'), alpha: 0.75, fade: [0.05, 0.9], floorKill: 1, lift: 1.6, flip: 1 },
  fireflies: { n: 6, rate: 1.4, cells: ['glow'], life: [3, 5], size: [0.16, 0.26], grow: 1, vel: [0.25, 0.05, 0.3], spread: 0.45, g: 0, drag: 0.5, glow: 1, turb: 0.7, color: list('#f4ff8a', '#ffe97a', '#d8ff7a'), alpha: 1, fade: [0.2, 0.7], twinkle: 2.4 },
  notes: { n: 3, rate: 1.3, cells: ['note', 'note2'], life: [1.6, 2.4], size: [0.2, 0.28], grow: 1.1, pop: 1, vel: [0.3, 0.5, 0.75], spread: 0.12, g: -0.05, drag: 0.7, sway: 1.7, tilt: 0.35, color: list('#ffd667', '#8fdccb', '#ffa6b8', '#b8b4f5'), alpha: 1, fade: [0.02, 0.7] },
  zzz: { n: 1, rate: 0.85, cells: ['zed'], life: [2.1, 2.5], size: [0.12, 0.15], grow: 2.1, pop: 1, vel: [0, 0.32, 0.4], bias: [0.16, 0, 0], spread: 0.03, g: 0, drag: 0.1, sway: 1.1, tilt: 0.2, color: list('#cfe0ff', '#e6dcff'), alpha: 1, fade: [0.05, 0.65] },
  dustMotes: { n: 10, rate: 3, cells: ['mote'], life: [3, 5.5], size: [0.025, 0.06], grow: 1, vel: [0.08, -0.03, 0.08], spread: 0.6, g: 0, drag: 0.3, glow: 0.9, turb: 0.2, color: list('#ffe6b0', '#fff4d8'), alpha: 0.7, fade: [0.3, 0.6], twinkle: 0.8 },
};
Object.values(DEF).forEach((d) => { d.cellIds = d.cells.map((c) => CELL[c]); });

const INKED = new Set(['hearts', 'coins', 'crumbs', 'confetti', 'petals', 'leaves', 'notes', 'zzz'].map((k) => DEF[k])); // outlined sprites shrink away instead of turning into ghosts
const SCALE = 1.35; // sprites are drawn a little larger than life so they read from the diorama camera
class Pool {
  constructor(max) {
    this.max = max; this.n = 0; const f = (k) => new Float32Array(max * k); this.p = f(3); this.v = f(3); this.age = f(1); this.life = f(1); this.size = f(1); this.rot = f(1); this.spin = f(1); this.rgb = f(3); this.cell = f(1); this.floor = f(1); this.ph = f(1); this.def = new Array(max).fill(null); this.gain = f(1);
    this.geo = quads(max); this.attrs = ['iPos', 'iCol', 'iMisc', 'iVel'].map((k) => { const a = new THREE.InstancedBufferAttribute(f(4), 4).setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(k, a); return a; });
  }
  spawn(d, x, y, z, o) {
    if (this.n >= this.max) return; const i = this.n++, a = R() * 6.283, sp = Math.sqrt(R()) * (o.spread ?? d.spread), k = o.power ?? 1, h = d.vel[0] * Math.sqrt(R()) * k + (d.ring || 0) * rr(0.75, 1) * k, j = i * 3;
    this.p[j] = x + Math.cos(a) * sp; this.p[j + 1] = y + (d.lift || 0) + (d.onFloor ? 0 : R() * sp * 0.6); this.p[j + 2] = z + Math.sin(a) * sp; const b = d.bias, dir = o.dir;
    this.v[j] = Math.cos(a) * h + (b ? b[0] : 0) + (dir ? dir[0] : 0); this.v[j + 1] = rr(d.vel[1], d.vel[2]) * k + (dir ? dir[1] : 0); this.v[j + 2] = Math.sin(a) * h + (dir ? dir[2] : 0);
    this.age[i] = 0; this.life[i] = rr(d.life[0], d.life[1]); this.size[i] = rr(d.size[0], d.size[1]) * SCALE * (o.size ?? 1); this.ph[i] = R() * 6.283; this.spin[i] = d.spin ? rr(0.6, 1) * d.spin * (R() < 0.5 ? -1 : 1) : 0; this.rot[i] = d.tilt ? rr(-1, 1) * d.tilt : d.mode === MODE.WISP || d.spin || d.mode === MODE.FLUTTER ? R() * 6.283 : 0;
    const c = o._c || pick(d.color); this.rgb[j] = c.r; this.rgb[j + 1] = c.g; this.rgb[j + 2] = c.b; this.cell[i] = pick(d.cellIds); this.floor[i] = o.floor ?? (y < -0.06 ? -0.22 : 0); this.def[i] = d; this.gain[i] = o.alpha ?? 1; if (d.onFloor) this.p[j + 1] = this.floor[i] + 0.02;
  }
  kill(i) { const l = --this.n; if (i === l) return; for (const a of [this.p, this.v, this.rgb]) { a[i * 3] = a[l * 3]; a[i * 3 + 1] = a[l * 3 + 1]; a[i * 3 + 2] = a[l * 3 + 2]; } for (const a of [this.age, this.life, this.size, this.rot, this.spin, this.cell, this.floor, this.ph, this.gain, this.def]) a[i] = a[l]; }
  update(dt, t, wind) {
    const { p, v, attrs } = this, [A, B, C, D] = attrs.map(arr), w = wind * 0.12;
    for (let i = this.n - 1; i >= 0; i--) if ((this.age[i] += dt) >= this.life[i]) this.kill(i);
    for (let i = 0; i < this.n; i++) {
      const d = this.def[i], j = i * 3, q = i * 4, k = this.age[i] / this.life[i], ph = this.ph[i], dr = Math.exp(-d.drag * dt);
      v[j] *= dr; v[j + 2] *= dr; v[j + 1] = v[j + 1] * dr - d.g * dt;
      if (d.turb) { const s = d.turb * dt, fl = p[j + 1] - this.floor[i] > 0.03 ? 1 : 0; v[j] += (Math.sin(p[j + 1] * 3.1 + t * 1.7 + ph) + w) * s * fl; v[j + 2] += Math.cos(p[j] * 2.7 + t * 1.3 + ph * 2) * s * fl; v[j + 1] += Math.sin(p[j + 2] * 2.9 + t * 2.1 + ph) * s * 0.5 * fl; }
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; this.rot[i] += this.spin[i] * dt;
      if (p[j + 1] < this.floor[i] + 0.015 && !d.onFloor) { // settle, bounce or splat
        if (d.floorKill) { this.age[i] = this.life[i]; } p[j + 1] = this.floor[i] + 0.015; if (d.bounce !== undefined && v[j + 1] < 0) { v[j + 1] *= -d.bounce; if (v[j + 1] < 0.35) v[j + 1] = 0; const f = d.bounce > 0.2 ? 0.72 : 0.2; v[j] *= f; v[j + 2] *= f; this.spin[i] *= d.bounce > 0.2 ? 0.7 : 0.1; }
      }
      const fi = Math.min(1, k / d.fade[0]), fo = k > d.fade[1] ? 1 - (k - d.fade[1]) / (1 - d.fade[1]) : 1; const solid = INKED.has(d); let al = d.alpha * this.gain[i] * fi * (solid ? Math.min(1, fo * 5) : fo), s = (solid ? Math.min(1, fo * (2.2 - fo * 1.2)) : 1) * this.size[i] * (1 + (d.grow - 1) * (d.grow > 1 ? 1 - (1 - k) * (1 - k) : k));
      if (d.pop) { const e = Math.min(1, this.age[i] / 0.22); s *= e < 1 ? 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2 : 1; } if (d.twinkle) al *= 0.55 + 0.45 * Math.sin(t * (3 + d.twinkle * 4) + ph * 5); // back-out pop
      const sw = d.sway ? Math.sin(this.age[i] * 3.2 + ph) * 0.07 * d.sway * Math.min(1, k * 3) : 0;
      A[q] = p[j] + sw; A[q + 1] = p[j + 1]; A[q + 2] = p[j + 2] - sw * 0.5; A[q + 3] = s; B[q] = this.rgb[j]; B[q + 1] = this.rgb[j + 1]; B[q + 2] = this.rgb[j + 2]; B[q + 3] = al;
      C[q] = d.sway && d.tilt ? Math.sin(this.age[i] * 2.4 + ph) * d.tilt : this.rot[i]; C[q + 1] = this.cell[i]; C[q + 2] = d.glow || 0; C[q + 3] = d.mode || 0; const fl = d.flip ? -1 : 1; D[q] = v[j] * fl; D[q + 1] = v[j + 1] * fl; D[q + 2] = v[j + 2] * fl; D[q + 3] = k;
    }
    this.geo.instanceCount = this.n; for (const a of attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); if (this.n) a.needsUpdate = true; }
  }
}
const arr = (a) => a.array;

// ---------------------------------------------------------------- stateless ambience: every instance is a function of its seed and time
const LAYERS = ['rain', 'ripple', 'crown', 'snow', 'petals', 'leaves', 'fireflies', 'motes', 'pollen'], SHARE = [2100, 300, 260, 1500, 60, 60, 46, 150, 60];
const WVERT = /* glsl */`
${LIGHT_GLSL}
attribute vec4 iSeed; attribute vec2 iKind; // random4, layer id + rank 0..1
uniform float uLevel[9]; uniform vec3 uCenter; uniform sampler2DShadow tSun; uniform mat4 uSunMat;
varying vec2 vUv; varying vec4 vCol, vWp; varying vec2 vMisc;
vec3 pal(float s, vec3 a, vec3 b, vec3 c) { return s < .4 ? a : (s < .75 ? b : c); }
void main() {
  vUv = uv; int k = int(iKind.x + .5); float lvl = 0.; for (int i = 0; i < 9; i++) if (i == k) lvl = uLevel[i];
  float on = smoothstep(iKind.y, iKind.y + .08, lvl * 1.08); vec4 s = iSeed; vec2 q = position.xy; vec3 p; float a = 1., size = .1, cell = 0., glow = 0.; vec3 tint = vec3(1.); vec4 mv; float t = uTime;
  vec3 box = vec3(24., 9., 22.); bool outside = true, free = false; float veto = 1.; // free: lens-space drops; veto: how strongly the picture of the rooms hides a layer
  if (k == 0) { // rain
    float r = fract(s.w * 7.31 + s.x * 3.7); bool near = r > .965; float w = near ? 1. : r * r, sp = 11. + 5. * w; vec3 dir = vec3(uWind.x * .9 + .5, -sp, .4); p = vec3(s.x * box.x, 0., s.z * box.z); float f = fract(s.y + t * sp / 10.); p.y = 9.5 - f * 10.; p.xz += dir.xz / sp * f * 10.;
    p.xz = mod(p.xz - uCenter.xz + box.xz * .5, box.xz) - box.xz * .5 + uCenter.xz; vec3 dv = normalize(mat3(viewMatrix) * dir); vec2 d = normalize(dv.xy); mv = viewMatrix * vec4(p, 1.);
    if (near) { free = true; float z = 5. + 5. * s.z, ph = fract(s.y + t * (1.5 + s.w * .6)), id = floor(s.y + t * (1.5 + s.w * .6)); mv.z = -z; mv.xy = z / vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * vec2(fract(s.x + id * .618) * 2.2 - 1.1, 0.) + d * (ph - .5) * z / projectionMatrix[1][1] * 3.2; } // a few drops right in front of the lens
    float wd = -mv.z * (near ? .009 : mix(.0052, .0085, w)); size = near ? 1.1 + .7 * s.w : mix(.42, .95, w); mv.xy += vec2(d.y, -d.x) * q.x * wd - d * q.y * size; cell = 20.; a = (near ? .3 : mix(.4, .8, w)) * mix(.95, 1.3, smoothstep(1.6, 2.6, uWind.x)); tint = mix(vec3(.62, .76, .92), vec3(.86, .95, 1.), w);
  } else if (k == 1 || k == 2) { // ground impacts
    float per = k == 1 ? .85 : .32, c = t / per + s.w * 7., id = floor(c), f = fract(c); vec2 h = fract(vec2(s.x, s.z) + id * vec2(.754877, .569840)); p = vec3(h.x * box.x, .03, h.y * box.z); p.xz = mod(p.xz - uCenter.xz + box.xz * .5, box.xz) - box.xz * .5 + uCenter.xz;
    if (k == 1) { size = .08 + .46 * sqrt(f) * (.6 + .6 * s.w); mv = viewMatrix * vec4(p + vec3(q.x, .02, -q.y) * size, 1.); cell = 7.; a = (1. - f) * .8; tint = vec3(.86, .95, 1.); }
    else { size = .1 + .15 * s.w * s.w; vUv.x = s.x > .5 ? 1. - uv.x : uv.x; mv = viewMatrix * vec4(p + vec3(0., size * .4, 0.), 1.); mv.xy += q * vec2(.8 + f * .5, 1. - f * .55) * size; cell = 24.; a = (1. - f) * (.4 + .35 * s.w); tint = vec3(.88, .95, 1.); }
  } else if (k == 3) { // snow
    float r0 = fract(s.w * 5.17 + s.z * 2.3); bool near = r0 > .95; float w = r0 * r0 * r0, sp = .55 + .75 * w; float f = fract(s.y + t * sp / 8.); veto = .97; p = vec3(s.x * box.x, 8. - f * 8.2, s.z * box.z); p.x += uWind.x * f * 5. + sin(t * .9 + s.w * 20.) * .3; p.z += cos(t * .7 + s.x * 30.) * .28; p.xz = mod(p.xz - uCenter.xz + box.xz * .5, box.xz) - box.xz * .5 + uCenter.xz;
    if (!near && fract(r0 * 37.) > .9) w = .7 + .3 * s.y; /* a few big ones in the middle distance */ size = mix(.11, .3, w); float r = t * (s.x - .5) * 2.; mv = viewMatrix * vec4(p, 1.); a = smoothstep(0., .08, f) * smoothstep(1., .97, f) * .95;
    if (near) { free = true; float z = 6. + 5. * s.z, ph = fract(s.y + t * (.11 + .06 * s.w)), id = floor(s.y + t * (.11 + .06 * s.w)); mv.z = -z; mv.xy = z / vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * vec2(fract(s.x + id * .618) * 2.3 - 1.15 + .3 * uWind.x * ph + .05 * sin(t * .8 + s.w * 20.), 1.15 - 2.3 * ph); size = .06 + .2 * s.w * s.w; }
    mv.xy += mat2(cos(r), sin(r), -sin(r), cos(r)) * q * size; float sh = fract(s.y * 9.7 + s.z * 4.1); cell = near ? 30. : w < .12 ? 19. : sh < .16 ? 18. : sh < .6 ? 28. : 30.; a = near ? .34 + .24 * sh : a * mix(.75, 1., sh); /* far: soft specks; mid: clumps and a few stars; lens: large and out of focus */ tint = vec3(.98, 1., 1.06);
  } else if (k == 4 || k == 5) { // blossom petals, autumn leaves riding the wind
    float sp = k == 4 ? .5 + .3 * s.w : .7 + .5 * s.w, f = fract(s.y + t * sp / 9.); p = vec3(s.x * box.x, 6.5 - f * 6.7, s.z * box.z); p.x += uWind.x * f * 7. + sin(f * 14. + s.w * 9.) * .5; p.z += cos(f * 11. + s.x * 9.) * .5; p.xz = mod(p.xz - uCenter.xz + box.xz * .5, box.xz) - box.xz * .5 + uCenter.xz;
    float r = t * (1.6 + s.w) + s.x * 40.; vec3 ax = normalize(vec3(cos(r), sin(r * .7) * .8, sin(r))), ay = normalize(cross(ax, vec3(sin(r * .53), .6, cos(r * .31)))); size = k == 4 ? .1 + .05 * s.w : .15 + .09 * s.w; mv = viewMatrix * vec4(p + (ax * q.x + ay * q.y) * size, 1.);
    if (k == 4) { cell = 14. + step(.5, s.w); tint = pal(s.x, vec3(1., .56, .7), vec3(1., .72, .8), vec3(1., .88, .9)); } else { cell = 16. + step(.5, s.x); tint = pal(s.w, vec3(.8, .27, .05), vec3(.9, .47, .08), vec3(.6, .1, .05)); } a = smoothstep(0., .06, f) * smoothstep(1., .96, f);
  } else if (k == 6) { // fireflies
    p = vec3(s.x * box.x, .15 + s.y * 1.6, s.z * box.z); p += vec3(sin(t * .31 + s.w * 40.) + .4 * sin(t * .83 + s.x * 30.), .3 * sin(t * .6 + s.z * 30.), cos(t * .27 + s.y * 40.)) * .9; p.xz = mod(p.xz - uCenter.xz + box.xz * .5, box.xz) - box.xz * .5 + uCenter.xz;
    float b = pow(.5 + .5 * sin(t * (1.1 + s.w) + s.x * 60.), 3.); size = .1 + .2 * b; mv = viewMatrix * vec4(p, 1.); mv.xy += q * size; cell = 0.; glow = 1.; a = .1 + 1.5 * b; tint = vec3(.95, 1., .3);
  } else { // dust motes in the hall (7) and drifting pollen outdoors (8)
    bool hall = k == 7; vec3 B = hall ? vec3(uRoom.z - uRoom.x, 3., uRoom.w - uRoom.y) : vec3(24., 3., 22.); p = fract(s.xyz + t * vec3(.006, -.004 + .006 * s.w, .004) * (hall ? 1. : 2.4)) * B; p += vec3(sin(t * .4 + s.w * 30.), sin(t * .33 + s.x * 30.), cos(t * .37 + s.z * 30.)) * .18; outside = !hall;
    if (hall) p.xz += uRoom.xy; else p.xz = mod(p.xz - uCenter.xz + B.xz * .5, B.xz) - B.xz * .5 + uCenter.xz; float lit = .06; vec3 c = (uSunMat * vec4(p, 1.)).xyz; 
    if (hall) lit = max(.05, roofFilter(p).y * texture(tSun, c)); else lit = .35 * canopy(p); size = .02 + .035 * s.w; mv = viewMatrix * vec4(p, 1.); mv.xy += q * size * 1.6; cell = 27.; glow = 1.; a = lit * (.7 + .5 * sin(t * (.8 + s.w) + s.x * 50.)); tint = hall ? vec3(1., .85, .56) : vec3(1., .96, .72);
  }
  if (outside && !free && p.x > uRoom.x - .1 && p.z > uRoom.y - .1 && p.x < 18.2 && p.z < uRoom.w + .1 && uRoof.z > .5) on = 0.; // never indoors
  vWp = vec4(cameraPosition + transpose(mat3(viewMatrix)) * mv.xyz, outside ? veto : 0.); // the room mask is cut per pixel: a long streak may start and end outside and still cross the open rooms
  vCol = vec4(tint, clamp(a, 0., 2.) * on); vMisc = vec2(cell, glow); gl_Position = on * a <= .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv;
}`;
const WFRAG = /* glsl */`varying vec2 vUv; varying vec4 vCol, vWp; varying vec2 vMisc; uniform vec4 uRoom; uniform vec3 uRoof; ${SPRITE}
// 1 where the eye ray through p looks into the roofless rooms: weather there would read as falling indoors
float overRoom(vec3 p) {
  if (uRoof.z < .5) return 0.; vec3 d = p - cameraPosition; float dy = min(d.y, -.05); vec2 lo = uRoom.xy - .3, hi = vec2(18.3, uRoom.w + .15); float o = 0.;
  for (int i = 0; i < 4; i++) { vec2 g = cameraPosition.xz + d.xz * ((uRoof.x * float(i) / 3. - cameraPosition.y) / dy); vec2 e = smoothstep(vec2(0.), vec2(.35), g - lo) * smoothstep(vec2(0.), vec2(.35), hi - g); o = max(o, e.x * e.y); }
  return o;
}
void main() { vec4 c = sprite(vUv, vMisc.x, vCol.rgb, vCol.a, vMisc.y); if (vWp.w > 0.) c *= 1. - overRoom(vWp.xyz) * vWp.w; if (c.a + c.r + c.g + c.b < .004) discard; gl_FragColor = c; }`;

const v3 = new THREE.Vector3(), dirV = new THREE.Vector3();
export function createFx(scene) {
  const tier = quality.smooth ? 0.28 : { low: 0.45, medium: 0.75 }[quality.name] ?? 1, max = { low: 420, medium: 800 }[quality.name] ?? 1300, pool = new Pool(max), handles = new Set(); let t = 0, env = { hour: 10, weather: 'sunny', season: 'spring' }, first = true;
  const tAtlas = { value: atlas() }, u = { tAtlas, uLampP: shared.uLampP, uLampC: shared.uLampC, uLampN: shared.uLampN, uFxLight: shared.uFxLight, uTime: shared.uTime, tPaint: shared.tPaint };
  const m = new THREE.Mesh(pool.geo, pre(VERT, FRAG, u)); m.frustumCulled = false; m.renderOrder = 20; m.name = 'fx'; m.raycast = () => {}; scene.add(m);

  const share = SHARE.map((n, k) => Math.round(n * (k < 4 ? Math.max(tier, 0.72) : tier))), total = share.reduce((a, b) => a + b, 0), wg = quads(total), seed = new Float32Array(total * 4), kind = new Float32Array(total * 2), r = rng('weather'); let q = 0;
  share.forEach((n, k) => { for (let i = 0; i < n; i++, q++) { for (let c = 0; c < 4; c++) seed[q * 4 + c] = r(); kind[q * 2] = k; kind[q * 2 + 1] = i / n; } }); wg.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 4)); wg.setAttribute('iKind', new THREE.InstancedBufferAttribute(kind, 2)); wg.instanceCount = total;
  const level = new Array(LAYERS.length).fill(0), want = [...level], sun = { tSun: { value: null }, uSunMat: { value: new THREE.Matrix4() } };
  const wm = new THREE.Mesh(wg, pre(WVERT, WFRAG, { ...u, ...sun, uLevel: { value: level }, uCenter: { value: new THREE.Vector3(6, 0, 7) }, uRoom: shared.uRoom, uRoof: shared.uRoof, uSunDir: shared.uSunDir, uDapple: shared.uDapple, uCloud: shared.uCloud, uWind: shared.uWind })); wm.frustumCulled = false; wm.renderOrder = 19; wm.name = 'weather'; wm.raycast = () => {}; scene.add(wm);
  let light = null; wm.onBeforeRender = (rn, sc, cam) => { // keep the weather volume where the camera looks
    cam.getWorldDirection(dirV); const d = Math.min(60, cam.position.y / Math.max(0.15, -dirV.y)); wm.material.uniforms.uCenter.value.set(cam.position.x + dirV.x * d, 0, cam.position.z + dirV.z * d); light ||= sc.children.find((c) => c.isDirectionalLight && c.castShadow); const s = light?.shadow; if (s?.map) { sun.tSun.value = s.map.depthTexture; sun.uSunMat.value = s.matrix; }
  };
  const NONE = {}, tintOf = (o) => { if (o.color !== undefined && !o._c) o._c = new THREE.Color(o.color); return o; };
  const emit = (d, n, x, y, z, o) => { for (let i = 0; i < n; i++) pool.spawn(d, x, y, z, o); };
  const api = {
    /** One-shot effect at pos (vec3 | {x,y,z}). opts: count, color, size, power, spread, dir:[x,y,z], floor, alpha */
    burst(kindName, pos, opts = NONE) {
      const d = DEF[kindName] || DEF.sparkle, o = opts === NONE ? NONE : tintOf({ ...opts }), y = pos.y ?? 0.8; emit(d, Math.max(1, Math.round((o.count ?? d.n) * (d.n > 8 ? 0.55 + 0.45 * tier : 1))), pos.x, y, pos.z, o);
      if (d.also) emit(DEF[d.also[0]], d.also[1], pos.x, y, pos.z, o.floor !== undefined ? { floor: o.floor } : NONE);
    },
    /** Continuous effect that follows an Object3D (world position) or a fixed point. opts: offset:[x,y,z], rate (multiplier), plus burst opts */
    attach(kindName, target, opts = {}) { const h = { d: DEF[kindName] || DEF.steam, target, o: tintOf({ ...opts }), acc: 0.999, live: true, paused: false, stop() { h.live = false; handles.delete(h); } }; handles.add(h); return h; },
    update(dt, e) {
      if (e) api.setWeather(e); t += dt;
      handles.forEach((h) => {
        if (h.paused) return; const tg = h.target; if (tg.isObject3D) { let vis = tg.visible && !!tg.parent, p = tg.parent; while (p) { vis = vis && p.visible; if (!p.parent && p !== scene) vis = false; p = p.parent; } if (!vis) return; tg.getWorldPosition(v3); } else v3.copy(tg);
        const f = h.o.offset; if (f) { v3.x += f[0]; v3.y += f[1]; v3.z += f[2]; } h.acc += dt * h.d.rate * (h.o.rate ?? 1); while (h.acc >= 1) { h.acc--; pool.spawn(h.d, v3.x, v3.y, v3.z, h.o); }
      });
      pool.update(Math.min(dt, 0.05), t, shared.uWind.value.x); const k = first ? 1 : 1 - Math.exp(-dt * 0.8); first = false; let any = false; for (let i = 0; i < level.length; i++) { level[i] += (want[i] - level[i]) * k; if (level[i] > 0.01) any = true; } wm.visible = any;
    },
    /** env = { hour, weather, season }; layers cross-fade */
    setWeather(e) {
      env = e; const w = e.weather, h = e.hour, calm = w === 'sunny' || w === 'cloudy', day = h > 6 && h < 19, dusk = h > 18.6; want.fill(0);
      if (w === 'rain') { want[0] = 0.85; want[1] = 0.7; want[2] = 0.65; } if (w === 'storm') { want[0] = want[1] = want[2] = 1; } if (w === 'snow') want[3] = 1;
      if (calm && e.season === 'spring') want[4] = w === 'sunny' ? 0.75 : 0.45; if (e.season === 'autumn' && w !== 'rain' && w !== 'snow') want[5] = w === 'storm' ? 1 : 0.6; if (dusk && calm && (e.season === 'summer' || e.season === 'spring')) want[6] = e.season === 'summer' ? 1 : 0.5; if (day && w === 'sunny') { want[7] = 1; want[8] = e.season === 'winter' ? 0 : 0.8; }
    },
    get count() { return pool.n; }, kinds: KINDS,
    dispose() { scene.remove(m, wm); pool.geo.dispose(); wg.dispose(); m.material.dispose(); wm.material.dispose(); },
  };
  return api;
}
