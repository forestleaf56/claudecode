// Dev views: room (painted interior + cel figure), look (materials), fx (particles), mood (real world at any hour/weather/season).
import { THREE, rbox, turned, mesh, at, tube } from '../core/kit.js';
import { rng } from '../core/rng.js';
import { toon } from './toon.js'; import { addOutline, outlineAll } from './outline.js'; import { addContact } from './contact.js'; import { tex } from '../art/textures.js';

const P = (name, o = {}) => toon({ map: tex(name), mode: 'paint', ...o });
const put = (scene, geo, mat, x = 0, y = 0, z = 0, ry = 0, line = 1.2) => { const m = mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; if (line) addOutline(m, { width: line }); scene.add(m); return m; };

function figure() { // cel test dummy: checks two-tone skin, hair, cloth and ink weight
  const g = new THREE.Group(), add = (geo, color, o = {}) => { const m = mesh(geo, toon({ color, ...o })); g.add(m); return m; };
  const S = (r, x, y, z, s = 1) => at(new THREE.SphereGeometry(r, 28, 20), x, y, z, 0, 0, 0, s);
  add(S(0.235, 0, 1.2, 0, [1, 1.02, 0.95]), 0xf2c59c); add([S(0.262, 0, 1.27, -0.035, [1.02, 1, 1]), S(0.1, -0.13, 1.2, 0.17, [1.1, 1.2, 0.7]), S(0.09, 0.1, 1.33, 0.18, [1.5, 0.8, 0.7]), S(0.13, 0, 1.52, -0.05)], 0xc9552e);
  add(turned([[0.02, 0.98], [0.12, 0.96], [0.17, 0.85], [0.19, 0.62], [0.27, 0.34], [0.25, 0.32], [0.02, 0.36]], 28), 0xf0e4cb, { side: 2 }); add(turned([[0.1, 0.9], [0.17, 0.92], [0.18, 0.98], [0.1, 1.02]], 24), 0xb8362f, { side: 2 });
  add([tube([[-0.16, 0.88, 0], [-0.27, 0.72, 0.04], [-0.26, 0.55, 0.13]], 0.05), tube([[0.16, 0.88, 0], [0.27, 0.72, 0.04], [0.24, 0.56, 0.16]], 0.05)], 0x2f8d8a); add([S(0.055, -0.26, 0.54, 0.14), S(0.055, 0.24, 0.55, 0.17)], 0xf2c59c);
  add([tube([[-0.09, 0.4, 0], [-0.1, 0.12, 0]], 0.065), tube([[0.09, 0.4, 0], [0.1, 0.12, 0]], 0.065)], 0x34425c); add([S(0.09, -0.1, 0.07, 0.04, [1, 0.8, 1.45]), S(0.09, 0.1, 0.07, 0.04, [1, 0.8, 1.45])], 0x8a4a34);
  add([S(0.026, -0.085, 1.19, 0.215, [1, 1.5, 0.5]), S(0.026, 0.085, 1.19, 0.215, [1, 1.5, 0.5])], 0x2c1c22).userData.noOutline = true; add(rbox(0.24, 0.3, 0.02, 0.01), 0x3f9c7c).position.set(0, 0.45, 0.225);
  outlineAll(g, { width: 1.7 }); return g;
}
function bush(scene, x, z, s = 1, y = 0) {
  const r = rng(x * 7 + z), geo = new THREE.PlaneGeometry(0.34, 0.34), c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#6fa03e'; for (let i = 0; i < 9; i++) { const a = r() * 6.28; g.save(); g.translate(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28); g.rotate(a); g.fillStyle = ['#5b8f38', '#7fb044', '#4a7c34'][i % 3]; g.beginPath(); g.ellipse(0, 0, 30, 13, 0, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.InstancedMesh(geo, toon({ map: t, alphaTest: 0.5, side: 2, mode: 'paint', wind: 0.03, foliage: 1 }), 260), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 260; i++) { const a = r() * 6.28, u = r.range(-0.2, 1), rad = Math.sqrt(1 - Math.min(1, u * u)) * 0.6; e.set(-u, a, r() * 6); q.setFromEuler(e); M.compose(new THREE.Vector3(x + Math.sin(a) * rad * s, y + (0.35 + u * 0.55) * s, z + Math.cos(a) * rad * s), q, new THREE.Vector3(s, s, s)); m.setMatrixAt(i, M); }
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
}
/** Small stand-in café with real window holes, independent of the world folder. */
function testRoom(scene) {
  const W = 0.24, wall = (w, h, d, x, y, z, t) => put(scene, rbox(w, h, d, 0.03, { uv: { ox: x + z, oy: y } }), P(t), x, y, z, 0, 0), beam = (w, h, d, x, y, z, t = 'woodDark') => put(scene, rbox(w, h, d, 0.03), P(t), x, y, z, 0, 0.9);
  wall(12, 0.2, 9, 6, -0.2, 4.5, 'woodFloor'); wall(12.2, 3.4, W, 6, 0, -W / 2, 'plaster');
  const holes = [2.2, 5.4], w = 1.5, y0 = 1.0, y1 = 2.6; wall(W, y0, 9, -W / 2, 0, 4.5, 'wallpaper'); wall(W, 3.4 - y1, 9, -W / 2, y1, 4.5, 'wallpaper'); let z = 0; for (const h of [...holes, 9 + w / 2]) { const e = h - w / 2; wall(W, y1 - y0, e - z, -W / 2, y0, (z + e) / 2, 'wallpaper'); z = h + w / 2; }
  holes.forEach((h) => { beam(0.34, 0.1, w + 0.3, -W / 2, y0 - 0.08, h); beam(0.34, 0.1, w + 0.3, -W / 2, y1, h); [-1, 0, 1].forEach((k) => beam(k ? 0.3 : 0.1, y1 - y0, k ? 0.1 : 0.05, -W / 2, y0, h + (k * w) / 2)); beam(0.1, 0.05, w, -W / 2, (y0 + y1) / 2, h); const gl = put(scene, new THREE.PlaneGeometry(w, y1 - y0).rotateY(Math.PI / 2), toon({ color: 0xcfe9f2, emissive: 0xfff0c8, emissiveIntensity: 0.55, transparent: true, opacity: 0.6, depthWrite: false, key: 'pane' }), -W / 2, (y0 + y1) / 2, h, 0, 0); gl.castShadow = false; });
  beam(12.3, 0.22, 0.3, 6, 3.3, -W / 2); beam(0.3, 0.22, 9.2, -W / 2, 3.3, 4.5); [0.1, 4, 8, 12].forEach((x) => beam(0.2, 3.4, 0.16, x, 0, 0.02)); beam(5, 0.8, 0.2, 2.5, 0, 9, 'brick'); beam(5, 0.8, 0.2, 9.5, 0, 9, 'brick'); beam(0.2, 0.8, 9, 12, 0, 4.5, 'brick');
  wall(70, 0.2, 9.8, 6, -0.42, 14, 'cobble'); wall(70, 0.2, 40, 6, -0.44, -10, 'grass'); [[-4, 11], [1.4, 10.2], [10.8, 10.4], [15, 9], [10.5, 17.2], [3.4, 17.6]].forEach(([x, q]) => bush(scene, x, q, 1.1, -0.2));
  // props
  beam(3.4, 0.86, 0.7, 5.6, 0, 1.1, 'woodLight'); beam(3.6, 0.09, 0.86, 5.6, 0.86, 1.1); [[2.6, 5.6], [6.6, 4.6], [9.4, 6.6]].forEach(([x, q], i) => { for (const [a, b, r] of [[0, 0, 0.4], [0.8, 0, 0.2], [-0.75, 0.3, 0.2]]) { const o = new THREE.Object3D(); o.position.set(x + a, 0, q + b); scene.add(o); addContact(o, { radius: r, depth: r, strength: 0.6 }); } put(scene, at(turned([[0.02, 0.72], [0.5, 0.72], [0.52, 0.69], [0.5, 0.65], [0.08, 0.63], [0.06, 0.2], [0.24, 0.02], [0.02, 0]], 28), 0), P('woodLight', { side: 2 }), x, 0, q, i, 1.1); put(scene, turned([[0.02, 0], [0.07, 0.01], [0.1, 0.1], [0.09, 0.1], [0.06, 0.03]], 20), toon({ color: 0xf1ead8, side: 2, spec: 0.5 }), x + 0.1, 0.725, q + 0.05, 0, 1); [[0.8, 0], [-0.75, 0.3]].forEach(([a, b]) => put(scene, turned([[0.02, 0.45], [0.2, 0.45], [0.21, 0.41], [0.05, 0.38], [0.04, 0.05], [0.16, 0]], 20), P('woodDark', { side: 2 }), x + a, 0, q + b, 0, 1)); });
  put(scene, turned([[0.02, 0], [0.24, 0.02], [0.34, 0.3], [0.3, 0.55], [0.22, 0.66], [0.28, 0.72]], 28), toon({ color: 0x2f9b94, side: 2, spec: 0.5 }), 1.1, 0, 7.4, 0, 1.4); bush(scene, 1.1, 7.4, 0.7, 0.75); put(scene, rbox(0.7, 0.7, 0.7, 0.05), P('woodLight'), 10.9, 0, 1, 0.3); put(scene, rbox(0.55, 0.5, 0.55, 0.05), P('woodLight'), 10.8, 0.7, 1.05, 0.9);
  [[3, 3.4], [9, 3.4], [6.2, 6.8]].forEach(([x, q]) => { put(scene, turned([[0.28, 0], [0.1, 0.2], [0.03, 0.24], [0.02, 1.0]], 24), toon({ color: 0xe8d4a4, emissive: 0xffa84a, emissiveIntensity: 0.9, side: 2, key: 'lampshade' }), x, 2.35, q, 0, 1).castShadow = false; });
}
export const views = {
  room: async ({ scene, engine, params, fx }) => {
    testRoom(scene); const a = figure(), b = figure(); a.position.set(4.6, 0, 6.4); a.rotation.y = 0.6; b.position.set(1.5, 0, 3.6); b.rotation.y = 1.1; const c = figure(); c.position.set(6, -0.2, 11.6); c.rotation.y = 0.2; scene.add(a, b, c); [a, b, c].forEach((q) => addContact(q, { radius: 0.27, strength: 0.75 }));
    if (fx) { fx.attach('steam', new THREE.Vector3(2.7, 0.85, 5.65)); fx.attach('steam', new THREE.Vector3(6.7, 0.85, 4.65)); }
    engine.rig.look(+(params.x ?? 5), +(params.z ?? 5), { dist: +(params.dist ?? 18), snap: true }); const lamp = toon({ color: 0xe8d4a4, emissive: 0xffa84a, emissiveIntensity: 0.9, side: 2, key: 'lampshade' }), pane = toon({ color: 0xcfe9f2, emissive: 0xfff0c8, emissiveIntensity: 0.55, transparent: true, opacity: 0.6, depthWrite: false, key: 'pane' });
    return { update() { pane.emissiveIntensity = 0.12 + 2.6 * Math.max(0, engine.lighting.sunColor.r); lamp.emissiveIntensity = 0.1 + engine.lighting.lamp * 1.7; } };
  },
  look: async ({ scene, engine, params }) => {
    engine.lighting.setRoom(null); put(scene, rbox(24, 0.2, 16, 0.02), P('woodLight'), 6, -0.2, 5, 0, 0); const ball = new THREE.SphereGeometry(0.45, 40, 28), cols = [0xf1ead8, 0xd9503f, 0x8d2d32, 0xe6a83c, 0x5f9a40, 0x2f8f86, 0x3a4f86, 0x6a4a80, 0x4a2b1b];
    cols.forEach((c, i) => { put(scene, ball, toon({ color: c, spec: i % 2 ? 0.6 : 0 }), 1.6 + i * 1.1, 0.45, 3, 0, 1.4); put(scene, ball, toon({ color: c, mode: 'paint' }), 1.6 + i * 1.1, 0.45, 4.5, 0, 0); const q = put(scene, new THREE.PlaneGeometry(0.9, 0.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c }), 1.6 + i * 1.1, 0.02, 7.2, 0, 0); q.receiveShadow = false; put(scene, new THREE.PlaneGeometry(0.9, 0.6).rotateX(-Math.PI / 2), toon({ color: c, mode: 'paint' }), 1.6 + i * 1.1, 0.021, 6.6, 0, 0); });
    ['plaster', 'wallpaper', 'brick', 'stoneWall', 'grass', 'copper'].forEach((t, i) => put(scene, rbox(1.1, 1.1, 0.5, 0.06), P(t), 2 + i * 1.7, 0, 1, 0.2)); put(scene, new THREE.TorusKnotGeometry(0.32, 0.11, 120, 18), toon({ color: 0x2f8f86, spec: 0.6 }), 12, 0.7, 4, 0, 1.4); bush(scene, 0, 3.4, 1);
    engine.rig.look(+(params.x ?? 6), 4.3, { dist: +(params.dist ?? 15), snap: true }); return {};
  },
  mood: async ({ scene, engine, fx, params }) => {
    const { createEnvironment } = await import('../world/environment.js'); const env = createEnvironment({ scene, engine, fx }); engine.rig.look(+(params.x ?? 6), +(params.z ?? 6), { dist: +(params.dist ?? 21), snap: true });
    return { env, update: (dt) => env.update(dt, engine.lighting.env) };
  },
  fx: async ({ scene, engine, fx, params }) => {
    testRoom(scene); const { KINDS } = await import('./fx.js'), kinds = params.kind ? [params.kind] : KINDS, solo = !!params.kind; engine.rig.look(+(params.x ?? 6), +(params.z ?? 4.6), { dist: +(params.dist ?? (solo ? 6 : 15)), snap: true }); let t = 0; const pos = kinds.map((k, i) => (solo ? new THREE.Vector3(6, 0.9, 4.6) : new THREE.Vector3(1.6 + (i % 6) * 1.75, 0.9, 2.4 + Math.floor(i / 6) * 2.3)));
    const cont = ['steam', 'smoke', 'fireflies', 'zzz', 'notes', 'dustMotes', 'snow', 'rain', 'petals', 'leaves']; kinds.forEach((k, i) => { put(scene, turned([[0.02, 0.85], [0.2, 0.85], [0.22, 0.8], [0.06, 0.76], [0.05, 0.05], [0.18, 0]], 20), P('woodDark', { side: 2 }), pos[i].x, 0, pos[i].z, 0, 1); if (cont.includes(k)) fx.attach(k, pos[i]); });
    return { update(dt) { const was = Math.floor((t + 0.6) / 1.6); t += dt; if (Math.floor((t + 0.6) / 1.6) !== was || t === dt) kinds.forEach((k, i) => { if (!cont.includes(k)) fx.burst(k, pos[i], {}); }); } };
  },
};
