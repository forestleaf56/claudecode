// Furniture thumbnails: each item model is rendered once into a small target (one per frame) and cached as an image.
import { h } from './dom.js';
import { icon } from './icons.js';
export function createThumbs(U) {
  const cache = new Map(), want = new Map(), queue = []; let kit = null, load = null, failed = false; const SIZE = 256, OUT = 176;
  async function boot() { try { const [THREE, m, light] = await Promise.all([import('three'), import('../props/models.js'), import('../game/portraits.js')]); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60), rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4, type: THREE.HalfFloatType }); kit = { THREE, m, light, scene, cam, rt, px: new Uint16Array(SIZE * SIZE * 4), pw: new Uint16Array(SIZE * SIZE * 4), box: new THREE.Box3(), v: new THREE.Vector3(), s: new THREE.Vector3() }; } catch (e) { failed = true; console.warn('[ui] thumbnails unavailable', e); } }
  const enc = (c) => { c = (c * 0.8) / (1 + c * 0.16); return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.min(1, c) ** (1 / 2.4) - 0.055); };
  function shoot(type, style) {
    const { THREE, m, light, scene, cam, rt, px, pw, box, v, s } = kit, r = U.engine.renderer, o = m.createItem(type, { style }); o.userData.update?.(0.016, 1, {}); scene.add(o); o.position.y += light.UP; /* out of the shadow of the café's own walls */ o.updateMatrixWorld(true); box.setFromObject(o); box.getCenter(v); box.getSize(s);
    const R = Math.max(0.35, s.length() / 2), d = (R / Math.sin(12 * Math.PI / 180)) * 0.9, wall = U.db.ITEMS[type]?.wall, yaw = wall ? 0.35 : 0.62, pitch = U.db.ITEMS[type]?.cat === 'rug' ? 0.95 : 0.42; cam.position.set(v.x + Math.sin(yaw) * Math.cos(pitch) * d, v.y + Math.sin(pitch) * d, v.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(v); cam.updateMatrixWorld();
    const old = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate, bg = scene.background; const dark = light.studio(); r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); for (const [back, to] of [[0, px], [0xffffff, pw]]) { r.setClearColor(back, 1); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, to); } r.setRenderTarget(old); r.setClearColor(col, al); r.shadowMap.autoUpdate = sh; dark(); scene.background = bg; scene.remove(o);
    // alpha is the ink mask of the main pipeline (pictures, slates and leaves write 0), so coverage is the difference between a black and a white backdrop
    const F = THREE.DataUtils.fromHalfFloat, c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'), im = g.createImageData(SIZE, SIZE); let x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = ((SIZE - 1 - y) * SIZE + x) * 4, j = (y * SIZE + x) * 4, al2 = Math.min(1, 1 - F(pw[i + 1]) + F(px[i + 1])); if (al2 < 0.02) continue; for (let k = 0; k < 3; k++) im.data[j + k] = enc(F(px[i + k]) / al2); im.data[j + 3] = al2 * 255; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    g.putImageData(im, 0, 0); const w = Math.max(x1 - x0, y1 - y0, 8) + 6, o2 = document.createElement('canvas'); o2.width = o2.height = OUT; const q = o2.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, (x0 + x1 - w) / 2, (y0 + y1 - w) / 2, w, w, 0, 0, OUT, OUT); return o2.toDataURL('image/webp', 0.9);
  }
  const sw = new Map(), swq = []; let paint = null;
  let idle = 0; const warm = [], shot = (k) => { const [type, style] = k.split('|'); try { const url = shoot(type, style || undefined); cache.set(k, url); for (const b of want.get(k) || []) b.innerHTML = `<img alt="" src="${url}">`; } catch (e) { console.warn('[ui] thumb', type, e); } want.delete(k); };
  return {
    /** items a card will show soon: their pictures are taken one by one in quiet frames, so the card opens with them */
    warm(types) { for (const t of types) if (!cache.has(t + '|') && !warm.includes(t + '|')) warm.push(t + '|'); },
    /** little painted sample of a floor or wall covering */
    swatch(d) { const k = d.tex + JSON.stringify(d.opts), box = h('span.pic.swa'); if (sw.get(k)?.url) box.style.backgroundImage = `url(${sw.get(k).url})`; else { if (!sw.has(k)) { sw.set(k, { boxes: [], d }); swq.push(k); } sw.get(k).boxes.push(box); } return box; },
    /** element showing the item; an inked category icon stands in until the model render is ready */
    el(type, style) { const k = type + '|' + (style || ''), it = U.db.ITEMS[type], box = h('span.pic'); if (cache.has(k)) box.innerHTML = `<img alt="" src="${cache.get(k)}">`; else { box.innerHTML = icon(it?.station || (it?.cat === 'seat' && it.size[0] > 1 ? 'bench' : it?.cat) || 'box'); if (!failed) { if (!want.has(k)) { want.set(k, []); queue.push(k); } want.get(k).push(box); } } return box; },
    update() { if (swq.length && !paint) { paint = () => {}; import('../art/textures.js').then((m) => { paint = m.paintCanvas; }); } else if (swq.length && paint.length) { const q = sw.get(swq.shift()); try { const src = paint(q.d.tex, q.d.opts), c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(src, 0, 0, src.width / 2, src.height / 2, 0, 0, 128, 128); q.url = c.toDataURL('image/webp', 0.85); for (const b of q.boxes) b.style.backgroundImage = `url(${q.url})`; } catch (e) { console.warn('[ui] swatch', e); q.url = ''; } }
      if (!queue.length && warm.length && ++idle > 20) { idle = 0; const k = warm.shift(); if (!cache.has(k)) { want.set(k, want.get(k) || []); queue.push(k); } }
      if (!queue.length || !U.engine?.renderer) return; if (!load) load = boot(); if (!kit) return; let k; while (queue.length) { k = queue.shift(); const w = want.get(k); if (w && (!w.length || w.some((b) => b.isConnected))) break; want.delete(k); k = null; } if (k) shot(k); },
  };
}
