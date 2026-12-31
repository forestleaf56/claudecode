// Studio shots of the real character models: cached busts for the UI and a live full-length preview for the creator.
import * as THREE from 'three';
import { createCharacter, normalizeLook } from '../characters/index.js';
import { shared } from '../render/toon.js';

const W = 184, WIDE = 290, H = 200, PW = 300, PH = 400, SV = 128, FULL = 1.1, CHEST = 0.63;
const SIZES = [1, 1.75, 2.5], ROOM = 160 * W * H * 1.5; // drawn at the size it is shown; the cache is limited by pixels
// a soft morning studio, whatever the hour is in the café
export const UP = 120; // the studio floats far above the town, or the café's own walls would throw their shadow across every face
const STUDIO = { uSunDir: [-0.5, 0.46, 0.73], uSun: [0.92, 0.79, 0.6], uFillUp: [0.36, 0.33, 0.36], uFillDn: [0.38, 0.3, 0.27], uFillIn: [0.56, 0.48, 0.45], uBounce: [0.16, 0.1, 0.06], uRim: [1.3, 0.98, 0.6], uShadeTint: [1, 1, 1], uFxLight: [1, 1, 1], uDapple: 0, uCloud: 0, uWet: 0, uSnowfall: 0, uLampN: 0, uShadowNB: 0.02 };
/** switches the studio lights on; the returned function gives the café its own light back */
export function studio() {
  const keep = {}; for (const [k, v] of Object.entries(STUDIO)) { const u = shared[k]; if (!u) continue; if (typeof v === 'number') { keep[k] = u.value; u.value = v; } else { keep[k] = u.value.clone(); if (u.value.isColor) u.value.setRGB(...v); else u.value.set(...v).normalize(); } } const roof = shared.uRoof.value.z; shared.uRoof.value.z = 0;
  return () => { shared.uRoof.value.z = roof; for (const [k, v] of Object.entries(keep)) { if (typeof v === 'number') shared[k].value = v; else shared[k].value.copy(v); } };
}
// how a bust is held for a feeling: turn, lean, and how close the camera comes
const POSE = { neutral: [0.2, 0.03, 1], happy: [0.24, 0.075, 0.98], joy: [0.16, -0.09, 0.95], love: [0.26, 0.1, 0.95], sad: [0.34, 0.09, 1], angry: [0.06, -0.03, 0.94], surprised: [0.1, -0.05, 0.93], think: [0.4, 0.08, 1], sleepy: [0.3, 0.12, 1] };

export function createPortraits({ engine }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 40), cache = new Map(), queue = [], later = [], targets = new Map(), old = new THREE.Color(); let live = null, wait = 0, job = null; const kinds = new Map();
  const target = (w, h) => { const k = w + 'x' + h; let t = targets.get(k); if (!t) { const mk = () => new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }); targets.set(k, (t = { a: mk(), b: mk(), out: new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), im: new ImageData(w, h) })); } return t; };
  // ink writes alpha 0 for the main pipeline, so coverage comes from the difference between a black and a white backdrop. The card works it out, so one small picture is read back
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), print = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, uniforms: { uB: { value: null }, uW: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = vec2(uv.x, 1. - uv.y); gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D uB, uW; void main() { vec3 b = texture2D(uB, vUv).rgb; float al = clamp(1. - texture2D(uW, vUv).g + b.g, 0., 1.); if (al < .01) { gl_FragColor = vec4(0.); return; } vec3 c = b / al * vec3(1.05, 1., .93); c = max(vec3(0.), mix(vec3(dot(c, vec3(.21, .72, .07))), c, 1.12)); c = min(c, vec3(2.)); c = min(vec3(1.), c * 1.5 / (1. + c * .34)); gl_FragColor = vec4(mix(1.055 * pow(c, vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308))), al); }' })); print.frustumCulled = false;
  const small = new THREE.WebGLRenderTarget(SV, SV, { type: THREE.HalfFloatType }), sil = new Uint16Array(SV * SV * 4), BRIGHT = new THREE.Color(60, 60, 60), COVERED = THREE.DataUtils.toHalfFloat(57.5); // nothing in the studio is that bright: whatever dims the backdrop is the sitter
  /** Frames a bust on what is really there: hat, hair and shoulders whole, a clean cut only across the chest. The crop is a window in the survey's own view. */
  function fit(asp, near) {
    const lo = new Float32Array(SV).fill(9), hi = new Float32Array(SV).fill(-9); let top = -1; for (let j = 0; j < SV; j++) { const a = (SV - 1 - j) * SV * 4; for (let i = 0; i < SV; i++) if (sil[a + i * 4 + 1] < COVERED) { if (top < 0) top = j; if (lo[j] > 8) lo[j] = i / SV; hi[j] = (i + 1) / SV; } } if (top < 0) return [0.3, 0.3, 0.4 * asp, 0.4];
    const y = top / SV - 0.02, chest = 0.5 + (0.835 - CHEST) / FULL, m = 0.014; let hl = 9, hr = -9, l = 9, r = -9, j = top; for (; j < SV && j / SV < chest - 0.12; j++) { hl = Math.min(hl, lo[j]); hr = Math.max(hr, hi[j]); } j = top;
    for (let s = Math.max((0.47 * near) / FULL, chest - y); ; s += 0.004) { for (; j < SV && j / SV < y + s + 0.01; j++) { l = Math.min(l, lo[j]); r = Math.max(r, hi[j]); } const w = s * asp; if (r - l + m * 2 <= w || s > 0.9) return [Math.min(Math.max((hl + hr - w) / 2, r + m - w), l - m), y, w, s]; }
  }
  function shoot(char, w, h, { y, span, yaw, roll = 0, crop = null, raw = false }) {
    const r = engine.renderer, T = raw ? null : target(w, h), d = span / 2 / Math.tan((10 * Math.PI) / 180); if (crop) { cam.fov = Math.atan((char.height * FULL) / 2 / d) * 360 / Math.PI; cam.aspect = 1; cam.setViewOffset(1, 1, ...crop); } else { cam.fov = 20; cam.aspect = w / h; cam.clearViewOffset(); } cam.updateProjectionMatrix(); cam.position.set(Math.sin(0.12) * d, UP + y + d * 0.05, Math.cos(0.12) * d); cam.lookAt(0, UP + y, 0); cam.updateMatrixWorld();
    char.root.position.set(0, UP, 0); char.root.rotation.y = yaw; char.root.rotation.z = roll; const home = char.root.parent; scene.add(char.root); char.root.updateMatrixWorld(true);
    const dark = studio();
    const was = r.getRenderTarget(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.getClearColor(old);
    const pass = (rt, bg) => { r.setRenderTarget(rt); r.setClearColor(bg, 1); r.clear(); r.render(scene, cam); };
    try { r.shadowMap.autoUpdate = false; if (raw) { pass(small, BRIGHT); r.readRenderTargetPixels(small, 0, 0, w, h, sil); } else { pass(T.a, 0); pass(T.b, 0xffffff); const U = print.material.uniforms; U.uB.value = T.a.texture; U.uW.value = T.b.texture; r.setRenderTarget(T.out); r.render(print, flat); r.readRenderTargetPixels(T.out, 0, 0, w, h, T.im.data); } } finally { char.root.rotation.z = 0; char.root.position.y = 0;
      r.setRenderTarget(was); r.setClearColor(old, al); r.shadowMap.autoUpdate = sh; dark(); if (home) home.add(char.root); else char.root.removeFromParent();
    }
    return T?.im;
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** -> a fresh canvas for this look and expression. It fills in within a few frames the first time, at once after that. */
  function portrait(look, face = 'neutral', wide = false, px = 0, wait = false) { // wide keeps both shoulders whole, for busts that stand free; px: the width on screen in device pixels; wait: may come after everything that is on screen now
    const L = normalizeLook(look || {}), base = wide ? WIDE : W, z = SIZES.find((q) => q * base >= px * 0.95) || SIZES.at(-1), w = Math.round(base * z), hh = Math.round(H * z), key = JSON.stringify(L) + face + w, c = canvas(w, hh); let e = cache.get(key);
    if (e) { cache.delete(key); cache.set(key, e); if (!wait && !e.img && job?.e !== e && !queue.includes(key)) queue.push(key); } else { e = { L, w, h: hh, face, img: null, to: [] }; cache.set(key, e); (wait ? later : queue).push(key); let sum = 0; for (const v of cache.values()) sum += v.w * v.h; for (const [k, v] of cache) { if (sum <= ROOM) break; if (v.img) { cache.delete(k); sum -= v.w * v.h; } } }
    if (e.img) c.getContext('2d').drawImage(e.img, 0, 0); else e.to.push(c); return c;
  }
  /** live full-length model of the creator's look; null ends it */
  function preview(look) {
    if (!look) { live?.char.dispose?.(); live = null; return null; } const L = normalizeLook(look), k = JSON.stringify(L); if (!live) { live = { char: createCharacter(L), el: canvas(PW, PH), k, t: 0 }; live.el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain'; live.char.setAnim('idle'); live.char.setFace('happy'); } else if (live.k !== k) { live.k = k; live.char.setLook(L); live.char.setFace('happy'); live.t = 0; } draw(0.016); return live.el;
  }
  function draw(dt) { live.t += dt; live.char.update(dt); live.el.getContext('2d').putImageData(shoot(live.char, PW, PH, { y: live.char.height * 0.53, span: live.char.height * 1.24, yaw: Math.sin(live.t * 0.7) * 0.45 }), 0, 0); }
  /** the studio's shaders compile in the background as soon as the game runs, so the first conversation does not wait for them */
  let set = false; function setUp() {
    set = true; const r = engine.renderer, was = r.getRenderTarget(), a = createCharacter(normalizeLook({})); try { r.setRenderTarget(small); r.compileAsync(a.root, cam, scene).then(() => keep(a), () => a.dispose()); r.compile(print, flat); } catch (err) { console.warn('[view] studio', err); a.dispose(); } finally { r.setRenderTarget(was); }
  }
  function update(dt) {
    if (!set) setUp();
    if (live && (wait += dt) > 1 / 25) { draw(wait); wait = 0; } if (!job && !queue.length && !later.length) return;
    // two frames a picture: the sitter takes the pose and is measured, then photographed
    if (!job) { let e = null; while (!e && (queue.length || later.length)) { e = cache.get(queue.length ? queue.shift() : later.shift()); if (e?.img) e = null; } if (!e) return; const [yaw, roll, near] = POSE[e.face] || POSE.neutral, a = createCharacter(e.L), o = { y: a.height * 0.835, span: a.height * 0.47, yaw, roll }; job = { e, a, o };
      try { a.setAnim('idle', { variant: 0 }); a.setFace(e.face); a.root.rotation.y = yaw; /* hair hangs in world space, so turn first */ for (let i = 0; i < 8; i++) a.update(0.1); /* a fresh model never blinks in its first second, one from the pool may be mid-blink */ shoot(a, SV, SV, { ...o, crop: [0, 0, 1, 1], raw: true }); o.crop = fit(e.w / e.h, near); } catch (err) { console.warn('[view] portrait', err); }
      return; }
    const { e, a, o } = job; job = null; e.img = canvas(e.w, e.h); try { a.update(0); if (o.crop) e.img.getContext('2d').putImageData(shoot(a, e.w, e.h, o), 0, 0); } catch (err) { console.warn('[view] portrait', err); }
    keep(a); for (const c of e.to) c.getContext('2d').drawImage(e.img, 0, 0); e.to.length = 0;
  }
  /** a shader is thrown away with its last user, and the next face would compile it again: the first sitter of each kind stays */
  function keep(a) { let id = 0; a.root.traverse((o) => { if (o.name === 'character-mesh') id = engine.renderer.properties.get(o.material).currentProgram?.id; }); if (id && !kinds.has(id)) kinds.set(id, a); else a.dispose(); }
  return { portrait, preview, update };
}
