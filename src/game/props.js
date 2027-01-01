// Meshes the quests need that the world does not already hold: bells, cart, lamps, waypost bells, herbs and stand-in folk.
import { PLANTS } from './tinctures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function makeProps(ctx) {
  const { THREE, scene, ground } = ctx;
  const rnd = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  // Small tiling grain textures: value noise stretched along one axis, with a matching bump.
  function grain(dark, light, sx, sy, seed) {
    const n = 256, c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = c.height = b.width = b.height = n; const x = c.getContext('2d'), y = b.getContext('2d'), I = x.createImageData(n, n), J = y.createImageData(n, n);
    const r = rnd(seed), tab = Float32Array.from({ length: 4096 }, r), at = (i, j, w, h) => tab[(((i % w + w) % w) * 57 + ((j % h + h) % h) * 131 + seed) & 4095];
    const noise = (u, v, w, h) => { const i = Math.floor(u * w), j = Math.floor(v * h); let f = u * w - i, g = v * h - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (at(i, j, w, h) * (1 - f) + at(i + 1, j, w, h) * f) * (1 - g) + (at(i, j + 1, w, h) * (1 - f) + at(i + 1, j + 1, w, h) * f) * g; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, o = (j * n + i) * 4; let k = noise(u, v, sx, sy) * 0.45 + noise(u, v, sx * 3, sy * 3) * 0.3 + noise(u, v, sx * 9, sy * 7) * 0.25; k = Math.min(1, Math.max(0, (k - 0.2) * 1.6)); for (let q = 0; q < 3; q++) { I.data[o + q] = dark[q] + (light[q] - dark[q]) * k; J.data[o + q] = k * 255; } I.data[o + 3] = J.data[o + 3] = 255; }
    x.putImageData(I, 0, 0); y.putImageData(J, 0, 0); const wrap = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }; return { map: wrap(c, true), bumpMap: wrap(b) };
  }
  const M = {
    wood: new THREE.MeshStandardMaterial({ ...grain([44, 35, 27], [112, 95, 76], 14, 2, 11), bumpScale: 2.2, roughness: 0.92 }),
    iron: new THREE.MeshStandardMaterial({ ...grain([28, 25, 23], [84, 62, 48], 9, 9, 5), bumpScale: 1, roughness: 0.62, metalness: 0.75 }),
    bronze: new THREE.MeshStandardMaterial({ ...grain([48, 40, 24], [88, 128, 106], 7, 11, 23), bumpScale: 1.4, roughness: 0.55, metalness: 0.7 }),
    rope: new THREE.MeshStandardMaterial({ ...grain([84, 70, 48], [148, 128, 92], 4, 22, 31), bumpScale: 2, roughness: 1 }),
    cloth: new THREE.MeshStandardMaterial({ ...grain([120, 112, 96], [178, 168, 148], 40, 40, 41), bumpScale: 0.8, roughness: 1, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: 0x4a3a22, emissive: 0xffa04a, emissiveIntensity: 0, roughness: 0.25, transparent: true, opacity: 0.85 }),
  };
  const box = (w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1), o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  const cyl = (a, b, h, m, x = 0, y = 0, z = 0, rx = 0, rz = 0, n = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); return o; };
  // Folds a built prop into one mesh per material. Children flagged `keep` (swinging bells, lamp glass) stay separate.
  function fold(root) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
    const walk = o => { if (o.userData.keep) { fold2(o); return; } if (o.isMesh) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); (by.get(o.material) ?? by.set(o.material, []).get(o.material)).push(g); gone.push(o); } for (const c of [...o.children]) walk(c); };
    const kept = [], fold2 = o => kept.push(o); for (const c of [...root.children]) walk(c); for (const k of kept) if (k.parent !== root) root.attach(k); for (const o of gone) o.removeFromParent(); for (const c of [...root.children]) if (!kept.includes(c)) root.remove(c);
    for (const [m, list] of by) root.add(new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], m)); return root;
  }
  // Props and herbs lie all over the world: draw only those near the camera. Props switch camera layer 0, because quests own `visible`.
  const placed = [], herbSets = [], seen = new THREE.Vector3(1e9, 0, 0), REACH = ctx.lite ? 90 : ctx.quality === 'low' ? 150 : 320, HERB_REACH = ctx.lite ? 32 : ctx.quality === 'low' ? 50 : 110, shut = new Set(); let patch = null;
  function cull(eye) {
    if (seen.distanceToSquared(eye) < 25) return; seen.copy(eye);
    for (let i = placed.length - 1; i >= 0; i--) { const g = placed[i]; if (!g.parent) { placed.splice(i, 1); continue; } const near = Math.hypot(g.position.x - eye.x, g.position.z - eye.z) < REACH; if (g.userData.near === near) continue; g.userData.near = near; g.traverse(o => { if (near) o.layers.enable(0); else o.layers.disable(0); }); }
    if (patch) return patch(eye); for (const [mesh, own, kind] of herbSets) { let n = 0; if (!shut.has(kind)) for (const h of own) if (!h.gone && Math.hypot(h.x - eye.x, h.z - eye.z) < HERB_REACH) mesh.setMatrixAt(n++, h.m); mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true; }
  }
  const place = (g, x, z, yaw = 0, sink = 0) => { fold(g); g.position.set(x, ground.heightAt(x, z) - sink, z); g.rotation.y = yaw; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); scene.add(g); placed.push(g); seen.x = 1e9; return g; };
  function bell(r) { // lathe profile with a sound-bow, inscription band and crown
    const p = [[0, 1.5], [0.3, 1.5], [0.46, 1.42], [0.52, 1.24], [0.55, 1.05], [0.57, 1.03], [0.57, 0.97], [0.56, 0.95], [0.6, 0.7], [0.66, 0.45], [0.75, 0.25], [0.86, 0.1], [0.94, 0.02], [0.96, 0], [0.9, 0], [0.82, 0.08], [0.7, 0.3], [0.58, 0.7], [0.48, 1.3], [0, 1.4]].map(([a, b]) => new THREE.Vector2(a * r, b * r));
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.LatheGeometry(p, 48), M.bronze); g.add(m); for (const a of [0, 1.05, 2.1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.17 * r, 0.05 * r, 8, 18, Math.PI), M.bronze); t.position.y = 1.48 * r; t.rotation.y = a; g.add(t); } return g;
  }
  function frame(w, h, r) { // two braced posts and a headstock with a bell under it
    const g = new THREE.Group(), pivot = new THREE.Group(); for (const s of [-1, 1]) { g.add(cyl(0.13, 0.17, h + 0.8, M.wood, s * w / 2, h / 2 - 0.2, 0, 0, s * 0.03, 9)); for (const q of [-1, 1]) g.add(box(0.12, h * 0.75, 0.12, M.wood, s * w / 2, h * 0.32, q * 0.55, q * -0.55)); }
    g.add(box(w + 0.7, 0.24, 0.26, M.wood, 0, h, 0)); const b = bell(r); b.position.y = -1.78 * r; pivot.add(b, cyl(0.03, 0.03, 0.4 * r, M.iron, 0, -0.1 * r, 0)); pivot.position.y = h - 0.08; pivot.userData.keep = true; g.add(pivot); g.userData.pivot = pivot; g.userData.bell = b; return g;
  }
  function lamp() { // crooked post, iron arm, four-paned lantern
    const g = new THREE.Group(); g.add(cyl(0.075, 0.12, 3.5, M.wood, 0, 1.4, 0, 0, 0.035, 9), box(0.85, 0.05, 0.05, M.iron, 0.34, 3.02, 0), box(0.5, 0.04, 0.04, M.iron, 0.22, 2.82, 0, 0, 0, 0.7));
    const l = new THREE.Group(), glass = M.glass.clone(); l.position.set(0.7, 2.6, 0); const pane = cyl(0.1, 0.085, 0.3, glass, 0, 0, 0, 0, 0, 4); pane.userData.keep = true; l.add(pane, cyl(0.02, 0.17, 0.13, M.iron, 0, 0.22, 0, 0, 0, 4), cyl(0.12, 0.12, 0.03, M.iron, 0, -0.165, 0, 0, 0, 4), cyl(0.008, 0.008, 0.2, M.iron, 0, 0.33, 0)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; l.add(cyl(0.009, 0.009, 0.32, M.iron, Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1, 0, 0, 5)); }
    g.add(l, cyl(0.12, 0.13, 0.28, M.iron, 0.3, 0.14, 0.3)); g.userData = { glass, light: new THREE.Vector3(0.7, 2.6, 0) }; return g;
  }
  function cart() {
    const g = new THREE.Group(), r = rnd(3); for (let i = 0; i < 7; i++) g.add(box(2.5, 0.05, 0.19, M.wood, 0, 0.72 + r() * 0.012, -0.62 + i * 0.205, 0, 0, (r() - 0.5) * 0.01));
    for (const s of [-1, 1]) { for (let k = 0; k < 2; k++) g.add(box(2.5, 0.17, 0.045, M.wood, 0, 0.86 + k * 0.19, s * 0.73, s * 0.08)); for (const x of [-1.1, 0, 1.1]) g.add(box(0.07, 0.52, 0.07, M.wood, x, 0.9, s * 0.78, s * 0.08)); g.add(box(1.9, 0.08, 0.08, M.wood, 2, 0.6, s * 0.42, 0, 0, -0.22)); }
    g.add(box(0.045, 0.4, 1.4, M.wood, 1.25, 0.92, 0), box(0.045, 0.4, 1.4, M.wood, -1.42, 0.56, 0.05, 0, 0, 1.2), cyl(0.05, 0.05, 1.9, M.iron, -0.1, 0.55, 0, Math.PI / 2));
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.055, 8, 28), M.wood)); const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.018, 6, 28), M.iron); w.add(tyre, cyl(0.1, 0.1, 0.2, M.wood, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 8; i++) w.add(box(0.05, 0.98, 0.05, M.wood, 0, 0, 0, 0, 0, i * Math.PI / 8)); w.position.set(-0.1, 0.55, s * 0.92); w.rotation.x = s > 0 ? 0.16 : 0; g.add(w); }
    const tilt = new THREE.Group(); g.rotation.set(0.16, 0, 0.12); g.position.y = -0.08; tilt.add(g); return tilt;
  }
  function ferry(east, west, z) { // rope ferry: a planked raft at the east bank, mooring posts, and the rope that hauls it over
    const g = new THREE.Group(), raft = new THREE.Group(), r = rnd(17), top = (x) => Math.max(ground.heightAt(x, z), 0.4); for (let i = 0; i < 13; i++) raft.add(box(0.31, 0.07, 2.5 + r() * 0.12, M.wood, -2.1 + i * 0.35, 0.2 + r() * 0.015, 0, 0, (r() - 0.5) * 0.02));
    for (const s of [-1, 1]) { raft.add(cyl(0.2, 0.2, 4.7, M.wood, 0, 0, s * 0.85, 0, Math.PI / 2, 10)); for (const x of [-1.9, 0, 1.9]) raft.add(cyl(0.045, 0.055, 0.95, M.wood, x, 0.66, s * 1.18, 0, 0, 7)); raft.add(cyl(0.035, 0.035, 4.1, M.wood, 0, 1.08, s * 1.18, 0, Math.PI / 2, 7)); }
    raft.position.set(east - 2.6, 0.38, z); raft.rotation.y = 0.05; g.add(raft); const pts = [];
    for (const x of [east + 1.6, west - 1.6]) g.add(cyl(0.13, 0.17, 2.6, M.wood, x, top(x) + 0.7, z - 1.4, 0, (x > west ? -1 : 1) * 0.06, 9)); const ay = top(east + 1.6) + 1.7, by = top(west - 1.6) + 1.7;
    for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3(east + 1.6 + (west - east - 3.2) * t, Math.max(0.55, ay + (by - ay) * t - 5 * t * (1 - t)), z - 1.4)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.028, 5), M.rope)); fold(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
  }
  function board() { // a lidded slip-board: two posts, a boarded back, a small roof, and papers nailed anyhow
    const g = new THREE.Group(), r = rnd(23), paper = new THREE.MeshStandardMaterial({ color: 0xcdbf9c, roughness: 0.95, side: THREE.DoubleSide }); g.add(cyl(0.07, 0.085, 2.3, M.wood, -0.72, 0.95, 0, 0, 0.02, 8), cyl(0.07, 0.085, 2.35, M.wood, 0.72, 0.97, 0, 0, -0.03, 8));
    for (let i = 0; i < 5; i++) g.add(box(1.36 + r() * 0.06, 0.19, 0.04, M.wood, 0, 0.92 + i * 0.205, 0, 0, 0, (r() - 0.5) * 0.02)); for (const q of [-1, 1]) g.add(box(1.75, 0.035, 0.42, M.wood, 0, 2.1, q * 0.17, q * 0.55, 0, 0));
    for (let i = 0; i < 9; i++) { const w = 0.17 + r() * 0.1, h = 0.22 + r() * 0.12, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 3, 4), paper), q = m.geometry.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, q.getY(k) < 0 ? 0.02 * (0.5 - q.getY(k) / h) * (1 + r()) : 0); m.geometry.computeVertexNormals(); m.position.set(-0.5 + (i % 5) * 0.25 + (r() - 0.5) * 0.08, 1.58 - Math.floor(i / 5) * 0.38 + (r() - 0.5) * 0.08, 0.032); m.rotation.z = (r() - 0.5) * 0.24; g.add(m); g.add(box(0.012, 0.012, 0.02, M.iron, m.position.x, m.position.y + h * 0.42, 0.04)); } return g;
  }
  function planks(len) { // three barge boards somebody laid across the break in the causeway. Local +X is along the walk
    const g = new THREE.Group(), r = rnd(9); for (let i = 0; i < 3; i++) g.add(box(len + r() * 0.5, 0.07, 0.3 + r() * 0.05, M.wood, (r() - 0.5) * 0.3, -0.035 + i * 0.006, (i - 1) * 0.36, 0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.02)); for (const x of [-len * 0.36, len * 0.33]) g.add(box(0.12, 0.09, 1.15, M.wood, x, -0.11, 0)); return g;
  }
  function doorframe() { // Oxbow Farm: a door with no door, drowned footings, and roof ribs still trying to meet
    const g = new THREE.Group(), r = rnd(41), rib = (z, sx, k, a = 0.13) => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * k; p.push(new THREE.Vector3(sx * (3.1 * Math.cos(t * 1.5) + 0.12 * Math.sin(i * 2.1 + z)), 4.3 * Math.sin(t * 1.5) - 0.25, z + 0.35 * t * Math.sin(z * 3 + sx))); } const c = new THREE.CatmullRomCurve3(p), t = new THREE.TubeGeometry(c, 22, a, 7), q = t.attributes.position; for (let i = 0; i < q.count; i++) { const s = 1 - 0.45 * Math.floor(i / 8) / 22, o = c.getPointAt(Math.min(1, Math.floor(i / 8) / 22)); q.setXYZ(i, o.x + (q.getX(i) - o.x) * s, o.y + (q.getY(i) - o.y) * s, o.z + (q.getZ(i) - o.z) * s); } t.computeVertexNormals(); return new THREE.Mesh(t, M.wood); };
    for (const [z, a, b] of [[0, 1, 0.96], [-1.9, 0.98, 0.55], [-3.8, 0.4, 0.9], [-5.7, 0.86, 0.3]]) g.add(rib(z, -1, a), rib(z, 1, b)); g.add(cyl(0.09, 0.11, 2.6, M.wood, 0.05, 3.95, -1.1, Math.PI / 2 + 0.05, 0, 8));
    g.add(cyl(0.1, 0.13, 2.7, M.wood, -0.62, 1, 0, 0.02, 0.05, 7), cyl(0.1, 0.12, 2.6, M.wood, 0.64, 1, 0, 0, -0.03, 7), cyl(0.09, 0.11, 1.75, M.wood, 0, 2.27, 0, 0, Math.PI / 2 + 0.05, 7)); for (let i = 0; i < 34; i++) g.add(box(0.075, 0.012, 0.02, M.iron, 0.6, 0.55 + i * 0.042, 0.125));
    for (let i = 0; i < 13; i++) { const x = -2.75 + i * 0.44, h = 0.5 + r() * (Math.abs(x) > 1.9 ? 1.1 : 1.9); if (Math.abs(x) < 0.85 || r() < 0.18) continue; g.add(box(0.36 + r() * 0.05, h, 0.05, M.wood, x, h / 2 - 0.12, (r() - 0.5) * 0.08, (r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.07)); }
    const stone = new THREE.DodecahedronGeometry(0.3, 1), sm = new THREE.MeshStandardMaterial({ map: M.iron.map, bumpMap: M.iron.bumpMap, bumpScale: 3, color: 0xc8c8bc, roughness: 0.96 }); { const q = stone.attributes.position; for (let i = 0; i < q.count; i++) { const n = Math.sin(q.getX(i) * 19) * Math.cos(q.getZ(i) * 17 + q.getY(i) * 13) * 0.05; q.setXYZ(i, q.getX(i) * (1 + n), q.getY(i) * (0.62 + n), q.getZ(i) * (1 + n)); } stone.computeVertexNormals(); }
    for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1, m = new THREE.Mesh(stone, sm), end = i > 29; m.position.set(end ? -3 + (i - 29) * 0.55 : side * (3.05 + r() * 0.2), 0.02 + r() * 0.1, end ? -6.2 : -(i >> 1) * 0.43 + 0.1); m.rotation.set(r() * 3, r() * 6, r() * 3); m.scale.setScalar(0.6 + r() * 0.65); g.add(m); }
    for (let i = 0; i < 7; i++) g.add(box(0.2, 0.05, 1.6 + r() * 1.4, M.wood, -1.8 + r() * 3.6, 0.05 + r() * 0.1, -1.4 - r() * 3.6, (r() - 0.5) * 0.2, r() * 3, (r() - 0.5) * 0.2)); return g;
  }
  function waypost() { // bell-post: carved upright, small roof, hand bell
    const g = new THREE.Group(); g.add(cyl(0.1, 0.14, 2.6, M.wood, 0, 1.1, 0, 0, 0, 8), box(0.7, 0.1, 0.1, M.wood, 0.22, 2.18, 0), box(0.62, 0.035, 0.34, M.wood, 0.22, 2.42, 0.13, 0.65), box(0.62, 0.035, 0.34, M.wood, 0.22, 2.42, -0.13, -0.65)); const b = bell(0.13); b.position.set(0.4, 1.88, 0); g.add(b, cyl(0.008, 0.008, 0.1, M.iron, 0.4, 2.12, 0), cyl(0.012, 0.012, 0.8, M.rope, 0.4, 1.6, 0)); g.userData.bell = b; return g;
  }
  // Stand-in person: a robed lathe body, shawl and head. Used only if actors/npcs has not supplied this one.
  function person(b) {
    const g = new THREE.Group(), h = b.height, tint = (m, c) => { const k = m.clone(); k.color.set(c).multiplyScalar(1.7); return k; }, coat = tint(M.cloth, b.coat), cloak = tint(M.cloth, b.cloak), skin = new THREE.MeshStandardMaterial({ color: b.skin, roughness: 0.65 }), hair = tint(M.cloth, b.hair);
    const lathe = (pts, m, o = Math.PI * 2) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * h, y * h)), 26, 0, o), m);
    g.add(lathe([[0.2, 0], [0.175, 0.15], [0.14, 0.38], [0.115, 0.55], [0.13, 0.68], [0.12, 0.78], [0.055, 0.845], [0.04, 0.88]], coat)); const s = lathe([[0.185, 0.42], [0.18, 0.55], [0.165, 0.7], [0.135, 0.8], [0.07, 0.85], [0.062, 0.89]], cloak, 5.2); s.rotation.y = 0.54; g.add(s);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.062 * h, 22, 18), skin); head.scale.set(0.88, 1.2, 1); head.position.y = 0.93 * h; const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068 * h, 22, 16, 0, 6.3, 0, 1.75), hair); cap.position.set(0, 0.945 * h, -0.008 * h); cap.rotation.x = -0.45; const nose = new THREE.Mesh(new THREE.ConeGeometry(0.011 * h, 0.03 * h, 8), skin); nose.position.set(0, 0.925 * h, 0.064 * h); nose.rotation.x = 0.35; g.add(head, cap, nose);
    for (const q of [-1, 1]) { const a = cyl(0.036 * h, 0.03 * h, 0.34 * h, coat, q * 0.14 * h, 0.63 * h, 0.03 * h, -0.25, q * 0.14); const hand = new THREE.Mesh(new THREE.SphereGeometry(0.025 * h, 10, 8), skin); hand.position.set(q * 0.155 * h, 0.46 * h, 0.08 * h); g.add(a, hand); } return fold(g);
  }
  // Herbs, one instanced mesh per kind. Leaves are bent blades merged by hand.
  // top: the colour of the kind, on its flower head and on the three beads of its sign. Bold on purpose, and no two alike that grow in one place and hour.
  const HERB = { bogbean: { n: 9, h: 0.46, w: 0.11, c: 0x4a7a44, tip: 0xf4f0e6, blob: 0.055, top: [1, 0.95, 0.86] }, sallowbark: { n: 12, h: 0.85, w: 0.045, c: 0x9b8a4a, tip: 0xe6c84a, blob: 0.034, top: [1, 0.66, 0.06] }, kindlecap: { n: 5, h: 0.22, w: 0.08, c: 0x5a3018, tip: 0xe65a1e, blob: 0.13, top: [1, 0.24, 0.03] }, stillmoss: { n: 24, h: 0.22, w: 0.036, c: 0x4f9a7a, tip: 0x8ff0c4, blob: 0.03, top: [0.16, 1, 0.5] },
    latchbell: { n: 7, h: 0.52, w: 0.065, c: 0x4c7a44, tip: 0x6a6ce6, blob: 0.06, top: [0.28, 0.34, 1] }, owlpenny: { n: 6, h: 0.48, w: 0.07, c: 0x3d5e4c, tip: 0xf4f1e2, blob: 0.08, flat: 0.28, top: [1, 0.9, 0.55] }, mistthread: { n: 24, h: 0.32, w: 0.028, c: 0x9aaaa6, tip: 0xdde8ec, blob: 0.042, top: [0.5, 0.86, 1] }, cragleek: { n: 9, h: 0.42, w: 0.08, c: 0x5f9078, tip: 0xc060c4, blob: 0.075, top: [1, 0.22, 0.9] },
    saltroot: { n: 11, h: 0.28, w: 0.1, c: 0xa4bc9c, tip: 0xfff2da, blob: 0.038, top: [0.1, 0.85, 0.8] }, redrush: { n: 18, h: 0.95, w: 0.022, c: 0x9c2c1c, tip: 0xdc4428, blob: 0.03, top: [1, 0.07, 0.04] }, sloeknot: { n: 10, h: 0.66, w: 0.045, c: 0x55543c, tip: 0x4038a8, blob: 0.052, top: [0.42, 0.14, 1] }, ashlily: { n: 7, h: 0.5, w: 0.09, c: 0x7e9482, tip: 0xffc4b8, blob: 0.08, flat: 0.6, top: [1, 0.42, 0.46] } };
  function herbGeometry(k, seed) {
    const q = HERB[k], r = rnd(seed), P = [], C = [], c1 = new THREE.Color(q.c), c2 = new THREE.Color(q.tip), v = (x, y, z, c, s = 1) => { P.push(x, y, z); C.push(c.r * s, c.g * s, c.b * s); };
    for (let i = 0; i < q.n; i++) {
      const a = r() * 6.28, l = q.h * (0.6 + r() * 0.5), lean = 0.25 + r() * 0.45, cx = Math.cos(a), cz = Math.sin(a), px = -cz * q.w / 2, pz = cx * q.w / 2, pt = t => [cx * lean * l * t * t, l * t * (1 - 0.15 * t), cz * lean * l * t * t];
      for (let s = 0; s < 3; s++) { const A = pt(s / 3), B = pt((s + 1) / 3), wa = Math.sin(0.5 + s / 3 * 2.2), wb = s === 2 ? 0.05 : Math.sin(0.5 + (s + 1) / 3 * 2.2), d = 0.55 + s * 0.2; v(A[0] - px * wa, A[1], A[2] - pz * wa, c1, d); v(A[0] + px * wa, A[1], A[2] + pz * wa, c1, d); v(B[0], B[1], B[2], c1, d + 0.2); v(A[0] + px * wa, A[1], A[2] + pz * wa, c1, d); v(B[0] + px * wb, B[1], B[2] + pz * wb, c1, d + 0.2); v(B[0] - px * wb, B[1], B[2] - pz * wb, c1, d + 0.2); }
      if (i % 2 === 0 || k === 'kindlecap') { const T = pt(1), o = new THREE.IcosahedronGeometry(q.blob, ctx.lite && !(q.blob > 0.04) ? 0 : 1), g = o.attributes.position; for (let j = 0; j < g.count; j++) v(T[0] + g.getX(j), T[1] + g.getY(j) * (q.flat ?? (k === 'kindlecap' ? 0.45 : 1.2)), T[2] + g.getZ(j), c2, 0.75 + g.getY(j) / q.blob * 0.3); }
    }
    // The sign that it can be picked: one seed-stalk above the rest, with three beads in a row, each smaller than the one over it. They hold a little light of the plant's own colour. A colour above two is such a light.
    const top = Math.max(0.88, q.h * 1.25), a0 = r() * 6.28, glow = { r: q.top[0] + 2, g: q.top[1] + 2, b: q.top[2] + 2 };
    for (let s = 0; s < 3; s++) { const u = a0 + s * 2.094, w = u + 2.094, R = 0.011, size = [0.048, 0.039, 0.03][s], y = top - [0, 0.118, 0.212][s]; v(Math.cos(u) * R, 0, Math.sin(u) * R, c1); v(Math.cos(w) * R, 0, Math.sin(w) * R, c1); v(0.03, top, 0, c1, 1.1); const o = new THREE.IcosahedronGeometry(size, 0).attributes.position; for (let j = 0; j < o.count; j++) v(0.03 * y / top + o.getX(j), y + o.getY(j) * 1.15, o.getZ(j), glow); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  }
  // On phones all the plants near her are written into one mesh, whatever their kind, so that twelve kinds cost one draw where four used to cost up to four, and none when they are behind the camera.
  // Written only when she has walked five metres. The buffers are made once.
  function patchwork(list, shapes, mat) {
    const MAX = 36000, P = new Float32Array(MAX * 3), N = new Float32Array(MAX * 3), C = new Float32Array(MAX * 3), g = new THREE.BufferGeometry(), at = [P, N, C].map(a => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)), near = [], order = (a, b) => a.d - b.d;
    ['position', 'normal', 'color'].forEach((k, i) => g.setAttribute(k, at[i])); g.boundingSphere = new THREE.Sphere(); g.setDrawRange(0, 0); const mesh = new THREE.Mesh(g, mat); mesh.name = 'herbs'; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh); for (const h of list) h.mesh = mesh;
    patch = eye => {
      near.length = 0; for (const h of list) if (!h.gone && !shut.has(h.kind) && (h.d = Math.hypot(h.x - eye.x, h.z - eye.z)) < HERB_REACH) near.push(h);
      let n = 0, far = 0; near.sort(order); const S = g.boundingSphere, c = S.center.set(0, 0, 0);
      for (const h of near) { const q = shapes[h.kind], p = q.attributes.position.array, u = q.attributes.normal.array, k = q.attributes.color.array, e = h.m.elements, s = Math.hypot(e[0], e[2]); if (n + p.length > MAX * 3) { near.length = near.indexOf(h); break; } C.set(k, n); c.x += h.x; c.y += h.y; c.z += h.z;
        for (let i = 0; i < p.length; i += 3, n += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], a = u[i], b = u[i + 2]; P[n] = e[0] * x + e[8] * z + e[12]; P[n + 1] = e[5] * y + e[13]; P[n + 2] = e[2] * x + e[10] * z + e[14]; N[n] = (e[0] * a + e[8] * b) / s; N[n + 1] = u[i + 1]; N[n + 2] = (e[2] * a + e[10] * b) / s; } }
      mesh.visible = n > 0; mesh.userData.plants = near.length; g.setDrawRange(0, n / 3); if (!n) return; c.divideScalar(near.length); for (const h of near) far = Math.max(far, Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z)); S.radius = far + 2; for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; }
    };
  }
  function herbs() {
    const kinds = Object.keys(HERB), list = [], shapes = {}, one = ctx.quality === 'low', per = ctx.quality === 'low' ? 60 : 90, r = rnd(99), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), sc = new THREE.Vector3();
    mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'float lit = step( 1.5, vColor.r ); vec3 hue = vColor.rgb - 2.0 * lit; diffuseColor.rgb *= hue * ( 1.0 - 0.45 * lit );').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lit * hue * ( 0.10 / max( 0.4, dot( hue, vec3( 0.21, 0.72, 0.07 ) ) ) );'); };
    kinds.forEach((k, ki) => {
      const plan = PLANTS[k], cap = plan.patches ? plan.patches * 3 : per, shape = shapes[k] = herbGeometry(k, 7 + ki), mesh = one ? null : new THREE.InstancedMesh(shape, mat, cap); let n = 0;
      if (plan.patches) { // later kinds stand in patches of three. Each has its own dice, so that no plant in an older save ever moves
        const d = rnd(500 + ki * 31), good = (x, z) => Math.abs(x) < 920 && Math.abs(z) < 920 && ground.waterAt(x, z) < 0.02 && plan.land(x, z, ground);
        for (let tries = 0; n < cap && tries < 40000; tries++) {
          const near = plan.near, cx = near ? near[0] + (d() - 0.5) * 2 * near[2] : (d() - 0.5) * 1840, cz = near ? near[1] + (d() - 0.5) * 2 * near[2] : (d() - 0.5) * 1840; if (!good(cx, cz)) continue;
          for (let j = 0, a = d() * 6.28; j < 3; j++) { const x = cx + (j ? Math.cos(a + j * 2.4) * (0.9 + d()) : 0), z = cz + (j ? Math.sin(a + j * 2.4) * (0.9 + d()) : 0), s = 0.85 + d() * 0.5, turn = d() * 6.28; if (!good(x, z)) continue; const y = ground.heightAt(x, z); list.push({ id: `${k}${n}`, kind: k, x, y, z, mesh, i: n, m: new THREE.Matrix4().compose(pos.set(x, y - 0.02, z), q.setFromAxisAngle(up, turn), sc.setScalar(s)), gone: false }); if (++n >= cap) break; }
        }
      } else
      for (let tries = 0; n < per && tries < 30000; tries++) {
        const x = (r() - 0.5) * 1840, z = (r() - 0.5) * 1840, y = ground.heightAt(x, z), wet = ground.wetAt(x, z), road = ground.roadAt(x, z);
        if (y < 0.7 || ground.waterAt(x, z) > 0.02 || road > 0.2 || ground.slopeAt(x, z) > 0.55) continue;
        if (k === 'bogbean' ? wet < 0.2 || y > 22 : k === 'sallowbark' ? y > 45 || wet > 0.6 : k === 'kindlecap' ? z > 60 : y < 40 && (z < 500 || r() > 0.2)) continue;
        pos.set(x, y - 0.02, z); const s = 0.85 + r() * 0.6; m4.compose(pos, q.setFromAxisAngle(up, r() * 6.28), sc.setScalar(s)); list.push({ id: `${k}${n}`, kind: k, x, y, z, mesh, i: n, m: m4.clone(), gone: false }); n++;
      }
      if (mesh) { mesh.name = 'herb-' + k; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); herbSets.push([mesh, list.filter(h => h.mesh === mesh), k]); }
    });
    for (const h of list) ctx.vegetation?.clear?.(h.x, h.z, 0.8); // a small ring of short ground round each, or the grass would hide them
    if (one) patchwork(list, shapes, mat);
    return { list, shut, /** Which kinds can be found now. Asked with every look round, five times a second; costs nothing unless the answer changes. */ season(open) { let moved = false; for (const k of kinds) { const s = !open(k); if (s !== shut.has(k)) { s ? shut.add(k) : shut.delete(k); moved = true; } } if (moved) seen.x = 1e9; return moved; }, show(h, on) { if (h.gone === !on) return; h.gone = !on; seen.x = 1e9; } };
  }
  return { M, bell, frame, lamp, cart, ferry, planks, board, doorframe, waypost, person, herbs, place, cull };
}
