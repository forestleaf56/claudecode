// Studio shots of the real character models: cached busts for the UI and a live full-length preview for the creator.
import * as THREE from 'three';
import { createCharacter, normalizeLook } from '../characters/index.js';
import { shared } from '../render/toon.js';

const W = 184, WIDE = 290, H = 200, PW = 300, PH = 400, KEEP = 160, SV = 160, FULL = 1.1, CHEST = 0.63;
const F = THREE.DataUtils.fromHalfFloat, enc = (c) => { c = (c * 1.5) / (1 + c * 0.34); return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.min(1, c) ** (1 / 2.4) - 0.055); };
const HALF = new Float32Array(65536), LUT = new Uint8ClampedArray(4097); for (let i = 0; i < 0x7c00; i++) HALF[i] = F(i); for (let i = 0; i <= 4096; i++) LUT[i] = enc(i / 2048); const tone = (c) => LUT[Math.min(4096, (c * 2048) | 0)];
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
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 40), cache = new Map(), queue = [], targets = new Map(), old = new THREE.Color(); let live = null, wait = 0;
  const target = (w, h) => { const k = w + 'x' + h; let t = targets.get(k); if (!t) targets.set(k, (t = { rt: new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }), px: new Uint16Array(w * h * 4), pw: new Uint16Array(w * h * 4), im: new ImageData(w, h) })); return t; };
  const cover = (T, k) => 1 - (HALF[T.pw[k + 1]] - HALF[T.px[k + 1]]);
  /** Frames a bust on what is really there: hat, hair and shoulders whole, a clean cut only across the chest. The crop is a window in the survey's own view. */
  function fit(T, asp, near) {
    const lo = new Float32Array(SV).fill(9), hi = new Float32Array(SV).fill(-9); let top = -1; for (let j = 0; j < SV; j++) { const a = (SV - 1 - j) * SV * 4; for (let i = 0; i < SV; i++) if (cover(T, a + i * 4) > 0.04) { if (top < 0) top = j; if (lo[j] > 8) lo[j] = i / SV; hi[j] = (i + 1) / SV; } } if (top < 0) return [0.3, 0.3, 0.4 * asp, 0.4];
    const y = top / SV - 0.02, chest = 0.5 + (0.835 - CHEST) / FULL, m = 0.014; let hl = 9, hr = -9, l = 9, r = -9, j = top; for (; j < SV && j / SV < chest - 0.12; j++) { hl = Math.min(hl, lo[j]); hr = Math.max(hr, hi[j]); } j = top;
    for (let s = Math.max((0.47 * near) / FULL, chest - y); ; s += 0.004) { for (; j < SV && j / SV < y + s + 0.01; j++) { l = Math.min(l, lo[j]); r = Math.max(r, hi[j]); } const w = s * asp; if (r - l + m * 2 <= w || s > 0.9) return [Math.min(Math.max((hl + hr - w) / 2, r + m - w), l - m), y, w, s]; }
  }
  function shoot(char, w, h, { y, span, yaw, roll = 0, crop = null, raw = false }) {
    const r = engine.renderer, T = target(w, h), d = span / 2 / Math.tan((10 * Math.PI) / 180); if (crop) { cam.fov = Math.atan((char.height * FULL) / 2 / d) * 360 / Math.PI; cam.aspect = 1; cam.setViewOffset(1, 1, ...crop); } else { cam.fov = 20; cam.aspect = w / h; cam.clearViewOffset(); } cam.updateProjectionMatrix(); cam.position.set(Math.sin(0.12) * d, UP + y + d * 0.05, Math.cos(0.12) * d); cam.lookAt(0, UP + y, 0); cam.updateMatrixWorld();
    char.root.position.set(0, UP, 0); char.root.rotation.y = yaw; char.root.rotation.z = roll; const home = char.root.parent; scene.add(char.root); char.root.updateMatrixWorld(true);
    const dark = studio();
    const was = r.getRenderTarget(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.getClearColor(old);
    try { r.shadowMap.autoUpdate = false; r.setRenderTarget(T.rt); for (const [bg, px] of [[0, T.px], [0xffffff, T.pw]]) { r.setClearColor(bg, 1); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(T.rt, 0, 0, w, h, px); } } finally { char.root.rotation.z = 0; char.root.position.y = 0;
      r.setRenderTarget(was); r.setClearColor(old, al); r.shadowMap.autoUpdate = sh; dark(); if (home) home.add(char.root); else char.root.removeFromParent();
    }
    if (raw) return T;
    // ink writes alpha 0 for the main pipeline, so coverage comes from the difference between a black and a white backdrop
    const p = T.px, q = T.pw, o = T.im.data; for (let j = 0; j < h; j++) for (let i = 0, a = (h - 1 - j) * w * 4, b = j * w * 4; i < w; i++, a += 4, b += 4) { const al = 1 - (HALF[q[a + 1]] - HALF[p[a + 1]]); if (al < 0.01) { o[b + 3] = 0; continue; } const k = 1 / Math.min(1, al); const R = HALF[p[a]] * k * 1.05, G = HALF[p[a + 1]] * k, B = HALF[p[a + 2]] * k * 0.93, l = R * 0.21 + G * 0.72 + B * 0.07; o[b] = tone(Math.max(0, l + (R - l) * 1.12)); o[b + 1] = tone(Math.max(0, l + (G - l) * 1.12)); o[b + 2] = tone(Math.max(0, l + (B - l) * 1.12)); o[b + 3] = al * 255; } return T.im;
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** -> a fresh canvas for this look and expression. It fills in within a few frames the first time, at once after that. */
  function portrait(look, face = 'neutral', wide = false) { // wide keeps both shoulders whole, for busts that stand free
    const L = normalizeLook(look || {}), w = wide ? WIDE : W, key = JSON.stringify(L) + face + w, c = canvas(w, H); let e = cache.get(key); if (e) { cache.delete(key); cache.set(key, e); } else { e = { L, w, face, img: null, to: [] }; cache.set(key, e); queue.push(key); for (const [k, v] of cache) { if (cache.size <= KEEP) break; if (v.img) cache.delete(k); } }
    if (e.img) c.getContext('2d').drawImage(e.img, 0, 0); else e.to.push(c); return c;
  }
  /** live full-length model of the creator's look; null ends it */
  function preview(look) {
    if (!look) { live?.char.dispose?.(); live = null; return null; } const L = normalizeLook(look), k = JSON.stringify(L); if (!live) { live = { char: createCharacter(L), el: canvas(PW, PH), k, t: 0 }; live.el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain'; live.char.setAnim('idle'); live.char.setFace('happy'); } else if (live.k !== k) { live.k = k; live.char.setLook(L); live.char.setFace('happy'); live.t = 0; } draw(0.016); return live.el;
  }
  function draw(dt) { live.t += dt; live.char.update(dt); live.el.getContext('2d').putImageData(shoot(live.char, PW, PH, { y: live.char.height * 0.53, span: live.char.height * 1.24, yaw: Math.sin(live.t * 0.7) * 0.45 }), 0, 0); }
  function update(dt) {
    if (live && (wait += dt) > 1 / 25) { draw(wait); wait = 0; } if (!queue.length) return; const k = queue.shift(), e = cache.get(k); if (!e) return;
    let a = null; try { a = createCharacter(e.L); const pose = POSE[e.face] || POSE.neutral; a.setAnim('idle', { variant: 0 }); a.setFace(e.face); a.root.rotation.y = pose[0]; /* hair hangs in world space, so turn first */ for (let i = 0; i < 8; i++) a.update(0.1); // a fresh model never blinks in its first second, one from the pool may be mid-blink
      const o = { y: a.height * 0.835, span: a.height * 0.47, yaw: pose[0], roll: pose[1] }, crop = fit(shoot(a, SV, SV, { ...o, crop: [0, 0, 1, 1], raw: true }), e.w / H, pose[2]); a.update(0); e.img = canvas(e.w, H); e.img.getContext('2d').putImageData(shoot(a, e.w, H, { ...o, crop }), 0, 0); } catch (err) { console.warn('[view] portrait', err); e.img = canvas(e.w, H); }
    a?.dispose(); for (const c of e.to) c.getContext('2d').drawImage(e.img, 0, 0); e.to.length = 0;
  }
  return { portrait, preview, update };
}
