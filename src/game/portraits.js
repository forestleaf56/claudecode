// Studio shots of the real character models: cached busts for the UI and a live full-length preview for the creator.
import * as THREE from 'three';
import { createCharacter, normalizeLook } from '../characters/index.js';
import { shared } from '../render/toon.js';

const W = 184, H = 200, PW = 300, PH = 400, KEEP = 160;
const F = THREE.DataUtils.fromHalfFloat, enc = (c) => { c = (c * 0.82) / (1 + c * 0.14); return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.min(1, c) ** (1 / 2.4) - 0.055); };
const HALF = new Float32Array(65536), LUT = new Uint8ClampedArray(4097); for (let i = 0; i < 0x7c00; i++) HALF[i] = F(i); for (let i = 0; i <= 4096; i++) LUT[i] = enc(i / 2048); const tone = (c) => LUT[Math.min(4096, (c * 2048) | 0)];
// a soft morning studio, whatever the hour is in the café
const STUDIO = { uSunDir: [-0.45, 0.62, 0.64], uSun: [0.86, 0.8, 0.7], uFillUp: [0.36, 0.42, 0.56], uFillDn: [0.46, 0.38, 0.32], uFillIn: [0.46, 0.4, 0.42], uBounce: [0.12, 0.09, 0.06], uShadeTint: [1, 1, 1], uFxLight: [1, 1, 1], uDapple: 0, uCloud: 0, uWet: 0, uSnowfall: 0, uLampN: 0, uShadowNB: 0.02 };

export function createPortraits({ engine, take, give }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 40), cache = new Map(), queue = [], targets = new Map(), old = new THREE.Color(); let live = null, wait = 0;
  const target = (w, h) => { const k = w + 'x' + h; let t = targets.get(k); if (!t) targets.set(k, (t = { rt: new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }), px: new Uint16Array(w * h * 4), pw: new Uint16Array(w * h * 4), im: new ImageData(w, h) })); return t; };
  function shoot(char, w, h, { y, span, yaw }) {
    const r = engine.renderer, T = target(w, h), d = span / 2 / Math.tan((10 * Math.PI) / 180); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(Math.sin(0.12) * d, y + d * 0.07, Math.cos(0.12) * d); cam.lookAt(0, y, 0); cam.updateMatrixWorld();
    char.root.position.set(0, 0, 0); char.root.rotation.y = yaw; const home = char.root.parent; scene.add(char.root); char.root.updateMatrixWorld(true);
    const keep = {}; for (const [k, v] of Object.entries(STUDIO)) { const u = shared[k]; if (!u) continue; if (typeof v === 'number') { keep[k] = u.value; u.value = v; } else { keep[k] = u.value.clone(); if (u.value.isColor) u.value.setRGB(...v); else u.value.set(...v).normalize(); } } const roof = shared.uRoof.value.z; shared.uRoof.value.z = 0;
    const was = r.getRenderTarget(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.getClearColor(old);
    try { r.shadowMap.autoUpdate = false; r.setRenderTarget(T.rt); for (const [bg, px] of [[0, T.px], [0xffffff, T.pw]]) { r.setClearColor(bg, 1); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(T.rt, 0, 0, w, h, px); } } finally {
      r.setRenderTarget(was); r.setClearColor(old, al); r.shadowMap.autoUpdate = sh; shared.uRoof.value.z = roof; for (const [k, v] of Object.entries(keep)) { if (typeof v === 'number') shared[k].value = v; else shared[k].value.copy(v); } if (home) home.add(char.root); else char.root.removeFromParent();
    }
    // ink writes alpha 0 for the main pipeline, so coverage comes from the difference between a black and a white backdrop
    const p = T.px, q = T.pw, o = T.im.data; for (let j = 0; j < h; j++) for (let i = 0, a = (h - 1 - j) * w * 4, b = j * w * 4; i < w; i++, a += 4, b += 4) { const al = 1 - (HALF[q[a + 1]] - HALF[p[a + 1]]); if (al < 0.01) { o[b + 3] = 0; continue; } const k = 1 / Math.min(1, al); o[b] = tone(HALF[p[a]] * k); o[b + 1] = tone(HALF[p[a + 1]] * k); o[b + 2] = tone(HALF[p[a + 2]] * k); o[b + 3] = al * 255; } return T.im;
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** -> a fresh canvas for this look and expression. It fills in within a few frames the first time, at once after that. */
  function portrait(look, face = 'neutral') {
    const L = normalizeLook(look || {}), key = JSON.stringify(L) + face, c = canvas(W, H); let e = cache.get(key); if (e) { cache.delete(key); cache.set(key, e); } else { e = { L, face, img: null, to: [] }; cache.set(key, e); queue.push(key); for (const [k, v] of cache) { if (cache.size <= KEEP) break; if (v.img) cache.delete(k); } }
    if (e.img) c.getContext('2d').drawImage(e.img, 0, 0); else e.to.push(c); return c;
  }
  /** live full-length model of the creator's look; null ends it */
  function preview(look) {
    if (!look) { live?.char.dispose?.(); live = null; return null; } const L = normalizeLook(look), k = JSON.stringify(L); if (!live) { live = { char: createCharacter(L), el: canvas(PW, PH), k, t: 0 }; live.el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain'; live.char.setAnim('idle'); live.char.setFace('happy'); } else if (live.k !== k) { live.k = k; live.char.setLook(L); live.char.setFace('happy'); live.t = 0; } draw(0.016); return live.el;
  }
  function draw(dt) { live.t += dt; live.char.update(dt); live.el.getContext('2d').putImageData(shoot(live.char, PW, PH, { y: live.char.height * 0.53, span: live.char.height * 1.24, yaw: Math.sin(live.t * 0.7) * 0.45 }), 0, 0); }
  function update(dt) {
    if (live && (wait += dt) > 1 / 25) { draw(wait); wait = 0; } if (!queue.length) return; const k = queue.shift(), e = cache.get(k); if (!e) return;
    try { const a = take(e.L); a.lookAt(null); a.setHeld(null); a.setAnim('idle'); a.setFace(e.face); for (let i = 0; i < 12; i++) a.update(0.05); e.img = canvas(W, H); e.img.getContext('2d').putImageData(shoot(a, W, H, { y: a.height * 0.79, span: a.height * 0.58, yaw: 0.2 }), 0, 0); give(e.L, a); } catch (err) { console.warn('[view] portrait', err); e.img = canvas(W, H); }
    for (const c of e.to) c.getContext('2d').drawImage(e.img, 0, 0); e.to.length = 0;
  }
  return { portrait, preview, update };
}
