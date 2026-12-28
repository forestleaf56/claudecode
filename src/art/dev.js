import { THREE, mesh } from '../core/kit.js';
import { toon, shared } from '../render/toon.js';
import * as T from './textures.js';
const lbl = (s) => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#2a1a24'; g.font = '40px sans-serif'; g.textAlign = 'center'; g.fillText(s, 256, 46); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true }); };
const plane = (w, h) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); g.rotateX(-Math.PI / 2); return g; };
/** Flat neutral light for reviewing swatches: no virtual roof, dapple, lamps, shafts, bloom, focus blur or vignette. */
const neutral = (engine) => { const L = engine.lighting, up = L.update.bind(L); L.update = (...a) => { up(...a); shared.uDapple.value = 0; shared.uCloud.value = 0; shared.uLampN.value = 0; shared.uFolK.value = 0; }; L.setRoom?.(null); L.setLampPositions?.([]); L.set({ hour: 12.5, weather: 'sunny', season: 'summer' }); Object.assign(engine.post?.look || {}, { shafts: 0, bloom: 0, dof: 0, vignette: 0 }); return {}; };
export const views = {
  // ?page=n grid, ?name=x&variant=v&moss=&worn= large tiled close-up, ?set=floors|walls style grids
  textures: async ({ scene, engine, params }) => {
    if (params.warm) { const t = performance.now(); await T.warmTextures(); window.__warm = { ms: performance.now() - t, painted: { ...T.stats } }; }
    const num = (k) => (params[k] !== undefined ? +params[k] : undefined);
    if (params.name) { const s = +(params.m || 6), m = mesh(plane(s, s), toon({ map: T.tex(params.name, { variant: params.variant, moss: num('moss'), worn: num('worn'), tint: params.tint }), mode: 'paint' })); m.position.set(6, 0, 4); scene.add(m); engine.rig.look(6, 4, { dist: +(params.dist || 9), snap: true }); return neutral(engine); }
    let list = Object.keys(T.TEX).map((n) => [n, n, {}]); if (params.set) list = Object.entries(T[params.set.toUpperCase()]).map(([k, v]) => [k, v.tex, v.opts]);
    const page = +(params.page || 0), n = 12; list.slice(page * n, page * n + n).forEach(([l, t, o], i) => { const x = (i % 4) * 3.3, z = ((i / 4) | 0) * 3.7; const m = mesh(plane(3, 3), toon({ map: T.tex(t, o), mode: 'paint' })); m.position.set(x, 0, z); const q = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), lbl(l)); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.01, z + 1.68); scene.add(m, q); });
    engine.rig.look(5, 3.7, { dist: +(params.dist || 16), snap: true }); return neutral(engine);
  },
  sprites: async ({ scene, engine, params }) => {
    if (!params.nofont) await T.loadFonts();
    const list = (params.name ? T.SPRITES.filter((s) => s[0] === params.name) : T.SPRITES), page = +(params.page || 0), n = +(params.n || 18); let x = 0, z = 0;
    for (const [nm, o] of list.slice(page * n, page * n + n)) { const t = T.sprite(nm, o), a = t.userData.aspect, w = Math.min(4, 1.9 * Math.sqrt(a)), h = w / a; if (x + w > 14) { x = 0; z += 2.7; } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t, transparent: true, alphaTest: 0.05, mode: 'paint', side: 2 })); m.position.set(x + w / 2, h / 2, z); scene.add(m); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.22), lbl(nm + ' ' + Object.values(o).join())); q.position.set(x + w / 2, -0.15, z + 0.02); scene.add(q); x += w + 0.25; }
    engine.rig.look(7, 4, { dist: 17, snap: true }); return neutral(engine);
  },
};
