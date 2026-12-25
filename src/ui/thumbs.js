// Furniture thumbnails: each item model is rendered once into a small target (one per frame) and cached as an image.
import { h } from './dom.js';
import { icon } from './icons.js';
export function createThumbs(U) {
  const cache = new Map(), want = new Map(), queue = []; let kit = null, load = null, failed = false; const SIZE = 144;
  async function boot() { try { const [THREE, m] = await Promise.all([import('three'), import('../props/models.js')]); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60), rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 }); kit = { THREE, m, scene, cam, rt, px: new Uint8Array(SIZE * SIZE * 4), box: new THREE.Box3(), v: new THREE.Vector3(), s: new THREE.Vector3() }; } catch (e) { failed = true; console.warn('[ui] thumbnails unavailable', e); } }
  const lin = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255); });
  function shoot(type, style) {
    const { THREE, m, scene, cam, rt, px, box, v, s } = kit, r = U.engine.renderer, o = m.createItem(type, { style }); o.userData.update?.(0.016, 1, {}); scene.add(o); o.updateMatrixWorld(true); box.setFromObject(o); box.getCenter(v); box.getSize(s);
    const R = Math.max(0.35, s.length() / 2), d = (R / Math.sin(12 * Math.PI / 180)) * 0.9, wall = U.db.ITEMS[type]?.wall, yaw = wall ? 0.35 : 0.62, pitch = U.db.ITEMS[type]?.cat === 'rug' ? 0.95 : 0.42; cam.position.set(v.x + Math.sin(yaw) * Math.cos(pitch) * d, v.y + Math.sin(pitch) * d, v.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(v); cam.updateMatrixWorld();
    const old = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate, bg = scene.background; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px); r.setRenderTarget(old); r.setClearColor(col, al); r.shadowMap.autoUpdate = sh; scene.background = bg; scene.remove(o);
    const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'), im = g.createImageData(SIZE, SIZE); for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = ((SIZE - 1 - y) * SIZE + x) * 4, j = (y * SIZE + x) * 4, a = px[i + 3], k = a ? 255 / a : 0; im.data[j] = lin[Math.min(255, px[i] * k) | 0]; im.data[j + 1] = lin[Math.min(255, px[i + 1] * k) | 0]; im.data[j + 2] = lin[Math.min(255, px[i + 2] * k) | 0]; im.data[j + 3] = a; } g.putImageData(im, 0, 0); return c.toDataURL('image/webp', 0.9);
  }
  return {
    /** element showing the item; an inked category icon stands in until the model render is ready */
    el(type, style) { const k = type + '|' + (style || ''), it = U.db.ITEMS[type], box = h('span.pic'); if (cache.has(k)) box.innerHTML = `<img alt="" src="${cache.get(k)}">`; else { box.innerHTML = icon(it?.station || it?.cat || 'box'); if (!failed) { if (!want.has(k)) { want.set(k, []); queue.push(k); } want.get(k).push(box); } } return box; },
    update() { if (!queue.length || !U.engine?.renderer) return; if (!load) load = boot(); if (!kit) return; let k; while (queue.length) { k = queue.shift(); if (want.get(k)?.some((b) => b.isConnected)) break; want.delete(k); k = null; } if (!k) return; const [type, style] = k.split('|'); try { const url = shoot(type, style || undefined); cache.set(k, url); for (const b of want.get(k)) b.innerHTML = `<img alt="" src="${url}">`; } catch (e) { console.warn('[ui] thumb', type, e); } want.delete(k); },
  };
}
