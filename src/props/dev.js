import { THREE, rbox, mesh } from '../core/kit.js';
import { toon, shared } from '../render/toon.js';
import { tex } from '../art/textures.js';
import { ITEMS } from './catalog.js';
import { createItem, hasModel, setLamp } from './models.js';
import { createFood, createIngredient, FOOD_KINDS } from './food.js';
const label = (txt, w = 1.2, bg = '#fff6e0') => { const c = document.createElement('canvas'); c.width = 384; c.height = 48; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 384, 48); g.fillStyle = '#3a2430'; g.font = 'bold 27px sans-serif'; g.textAlign = 'center'; g.fillText(txt, 192, 34, 376); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 8), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.rotation.x = -0.75; return m; };
const floor = (scene, w, d, x, z, t = 'woodFloor') => { const m = mesh(rbox(w, 0.2, d, 0.02), toon({ map: tex(t), mode: 'paint' })); m.position.set(x, -0.2, z); scene.add(m); };
const neutral = (engine) => { engine.lighting.setRoom?.(null); for (const k of ['uDapple', 'uCloud']) if (shared[k]) Object.defineProperty(shared[k], 'value', { get: () => 0, set() {} }); };
const stats = (root) => { let tris = 0, calls = 0; root.traverse((o) => { if (o.isMesh) { calls++; if (!o.userData.isOutline) tris += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3; } }); return [Math.round(tris), calls]; };
export const views = {
  // ?cat=station&page=0&per=8  |  ?type=espresso2[&style=teal]  |  ?types=a,b,c  |  &active=1 &all=1 (all styles)
  items: async ({ scene, engine, params }) => {
    let list = params.type ? [params.type] : params.types ? params.types.split(',') : Object.keys(ITEMS).filter((k) => !params.cat || ITEMS[k].cat === params.cat); const per = +(params.per || 8), pg = +(params.page || 0); if (!params.type) list = list.slice(pg * per, pg * per + per);
    let jobs = list.map((k) => [k, params.style]); if (params.type && params.all) jobs = ITEMS[params.type].styles.map((s) => [params.type, s.id]);
    const cols = Math.min(+(params.cols || 4), jobs.length), items = [], out = []; const cw = Math.max(1.55, ...jobs.map(([k]) => ITEMS[k].size[0] + 0.45)), cd = Math.max(1.9, ...jobs.map(([k]) => ITEMS[k].size[1] + 0.9)), rows = Math.ceil(jobs.length / cols), ox = 4, oz = 3; engine.rig.bounds = { x: [-99, 99], z: [-99, 99] };
    floor(scene, 40, 40, 6, 5); const anyWall = jobs.some(([k]) => ITEMS[k].wall);
    jobs.forEach(([k, st], i) => { const it = ITEMS[k], x = ox + (i % cols) * cw, z = oz + Math.floor(i / cols) * (anyWall ? 3.2 : cd); const o = createItem(k, { style: st }); o.position.set(x, it.hang ? -1.4 : 0, z); o.rotation.y = +(params.rot || 0) * Math.PI / 2; scene.add(o); if (it.wall) { const w = mesh(rbox(cw, 3, 0.1, 0.01), toon({ map: tex('plaster'), mode: 'paint' })); w.position.set(x, 0, z - 0.05); scene.add(w); } items.push(o); const s = stats(o); out.push(`${k}:${s[0]}t/${s[1]}`); const l = label(st && params.all ? st : k, Math.min(1.4, cw)); l.position.set(x, 0.06, z + it.size[1] / 2 + 0.28); scene.add(l); if (!hasModel(k)) out.push('MISSING ' + k); });
    neutral(engine); window.__stats = out; engine.post.look.dof = 0; const cx = ox + (cols - 1) * cw / 2, cz = oz + (rows - 1) * (anyWall ? 3.2 : cd) / 2; engine.rig.look(cx, cz, { y: params.type || rows === 1 ? (anyWall ? 1.9 : 0.75) : anyWall ? 1.6 : 0.4, dist: +(params.dist || (Math.max(cols * cw / 1.7, rows * (anyWall ? 3 : cd * 0.8)) * 2.4 + 1)), yaw: +(params.yaw ?? 0.35), pitch: +(params.pitch ?? 0.55), snap: true }); let t = 0; const lamp = +(params.lamp ?? 0.6); setLamp(lamp); if (params.poke) items.forEach((o) => o.userData.poke());
    return { update(dt) { t += dt; items.forEach((o) => o.userData.update(dt, t, { active: !!params.active, progress: 0.5, lamp })); } };
  },
};
