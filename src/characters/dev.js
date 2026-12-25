import * as THREE from 'three';
import { createCharacter, createPet, randomLook, normalizeLook, HERO_LOOKS, LOOK_OPTIONS, EXPRESSIONS, ANIMS, PET_ANIMS, PET_OPTIONS } from './index.js';
import { rng } from '../core/rng.js';
import { toon, shared } from '../render/toon.js';
import { rbox, mesh, at } from '../core/kit.js';
import { addOutline } from '../render/outline.js';
function stage(engine, { w = 30, col = 0xb98a5a } = {}) { const g = mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), toon({ color: col, mode: 'paint' }), { cast: false }); engine.scene.add(g); engine.scene.background = new THREE.Color(0xe9d9bd); engine.post.look.dof = 0; engine.post.look.shafts = 0; engine.post.look.bloom = 0.4; const L = engine.lighting, up = L.update.bind(L); L.update = (...a) => { up(...a); if (shared.uDapple) shared.uDapple.value = 0; if (shared.uCloud) shared.uCloud.value = 0; const v = shared.uRoom?.value; if (v?.isVector4) v.set(900, 900, 901, 901); }; }
function look(params) {
  let l = params.hero !== undefined ? HERO_LOOKS[+params.hero] : randomLook(rng(+(params.seed ?? 3)), (params.tags || '').split(',').filter(Boolean)); l = JSON.parse(JSON.stringify(l));
  if (params.body) l.body = params.body; if (params.outfit) l.outfit.style = params.outfit; if (params.hair) l.hair.style = params.hair; if (params.hc) l.hair.color = '#' + params.hc; if (params.acc !== undefined) l.accessories = params.acc.split(',').filter(Boolean); for (const k of ['eyes', 'beard', 'glasses', 'mouth', 'nose', 'brows', 'blush']) if (params[k]) l.face[k] = params[k]; if (params.skin) l.skin = '#' + params.skin; return l;
}
function cam(engine, x, y, z, dist, pitch = 0.12, yaw = 0) { const r = engine.rig; r.bounds = { x: [-99, 99], z: [-99, 99] }; r.look(x, z, { y, dist, yaw, pitch, snap: true }); }
const chairMat = () => toon({ color: 0x8a5a38, mode: 'cel' });
function furniture(engine, x, z, rot, anim) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; const add = (geo) => { const m = mesh(geo, chairMat()); addOutline(m); g.add(m); }; if (/^sit|sleep/.test(anim)) { add(at(rbox(0.42, 0.05, 0.42, 0.02), 0, 0.4, 0)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(at(rbox(0.05, 0.4, 0.05, 0.01), a * 0.17, 0, b * 0.17)); if (anim !== 'sit') add(at(rbox(0.8, 0.05, 0.5, 0.02), 0, 0.67, 0.5)); } else if (['brew', 'knead', 'chop', 'wipe'].includes(anim)) add(at(rbox(1, 0.95, 0.5, 0.03), 0, 0, 0.45)); engine.scene.add(g); }
export const views = {
  // turnaround: front, 3/4, side, back
  character: async ({ engine, params }) => {
    stage(engine); const l = look(params), H = createCharacter(l, { hd: !params.lo }), h = H.height; H.dispose(); const cs = [0, -0.7, -Math.PI / 2, Math.PI].map((r, i) => { const c = createCharacter(l, { hd: !params.lo }); c.root.position.x = (i - 1.5) * +(params.gap || (params.close ? 0.62 : 0.95)); c.root.rotation.y = r; c.setAnim(params.anim || 'idle', { loop: true }); c.setFace(params.face || 'neutral'); furniture(engine, c.root.position.x, 0, r, params.anim || ''); engine.scene.add(c.root); return c; });
    const z = +(params.zoom || 1), close = params.close; cam(engine, 0, close ? h * 0.83 : h * 0.5, 0, close ? 2.9 : 4.6 / z, +(params.pitch ?? 0.1)); if (close) engine.camera.near = 0.3; console.info('tris', cs[0].root.userData.tris); window.__tris = [cs[0].root.userData.tris, cs[0].root.userData.parts]; return { cs, update: (dt) => cs.forEach((c) => c.update(dt)) };
  },
  lineup: async ({ engine, params, fx }) => {
    let env = null; if (params.cafe) env = (await import('../world/environment.js')).createEnvironment({ scene: engine.scene, engine, fx }); else stage(engine); const n = +(params.n || 12), r = rng(+(params.seed ?? 7)), cs = []; for (let i = 0; i < n; i++) { const l = params.outfits ? { ...randomLook(r, [['adult', 'teen', 'stout', 'elder'][i % 4]]), outfit: { style: LOOK_OPTIONS.outfit.style[(i + +(params.from || 0)) % 18], colors: r.pick(LOOK_OPTIONS.outfit.palettes) } } : params.hairs ? { ...randomLook(r, ['teen']), hair: { style: LOOK_OPTIONS.hair.style[(i + +(params.from || 0)) % 23], color: r.pick(LOOK_OPTIONS.hair.color.slice(0, 10)) }, accessories: [] } : randomLook(r); const c = createCharacter(l); const col = i % 6, row = Math.floor(i / 6); c.root.position.set(6 + (col - 2.5) * 0.95 + row * 0.45, 0, 4.5 + (row - 0.5) * 1.4 - (col - 2.5) * 0.5); c.root.rotation.y = +(params.rot ?? 0.5) + (r() - 0.5) * 1.9; c.setAnim(params.anim || 'idle'); engine.scene.add(c.root); cs.push(c); }
    engine.rig.look(+(params.cx || 6), 4.5, { y: +(params.cy || 0.8), dist: +(params.dist || 14), snap: true }); window.__tris = [cs.map((c) => c.root.userData.tris), cs[0].root.userData.parts, cs[1].root.userData.parts]; return { cs, update: (dt) => { cs.forEach((c) => c.update(dt)); env?.update(dt, engine.lighting.env); } };
  },
  anims: async ({ engine, params }) => {
    stage(engine); const list = params.list ? params.list.split(',') : ANIMS.slice(+(params.from || 0), +(params.from || 0) + 12), cs = list.map((a, i) => { const c = createCharacter(look({ hero: String(i % 4), ...params })); const col = i % 6, row = Math.floor(i / 6); c.root.position.set((col - 2.5) * 1.35, 0, (row - 0.5) * 2.2); c.root.rotation.y = +(params.rot ?? 0.5); furniture(engine, c.root.position.x, c.root.position.z, c.root.rotation.y, a); c.setAnim(a, { loop: true }); if (/carry/.test(a)) { const t = mesh(at(rbox(0.42, 0.025, 0.28, 0.01), 0, 0, 0), toon({ color: 0x8a5a38 })); addOutline(t); c.setHeld(t, 'tray'); } engine.scene.add(c.root); return c; });
    cam(engine, 0, 0.6, 0, +(params.dist || 13), 0.35); return { cs, update: (dt) => cs.forEach((c) => c.update(dt)) };
  },
  // one clip sampled over time
  strip: async ({ engine, params }) => {
    stage(engine); const n = +(params.n || 7), a = params.anim || 'walk', T = +(params.T || 1), cs = []; for (let i = 0; i < n; i++) { const c = createCharacter(look({ hero: '0', ...params })); c.root.position.x = (i - (n - 1) / 2) * +(params.gap || 1.1); c.root.rotation.y = +(params.rot ?? 1.2); furniture(engine, c.root.position.x, 0, c.root.rotation.y, a); c.setAnim(a, { loop: true, speed: +(params.speed || 1) }); if (/carry/.test(a)) { const t = mesh(rbox(0.42, 0.025, 0.28, 0.01), toon({ color: 0x8a5a38 })); c.setHeld(t, 'tray'); } engine.scene.add(c.root); for (let k = 0; k < 20; k++) c.update(0.05); for (let k = 0; k < i / n * T; k += 0.02) c.update(0.02); cs.push(c); }
    cam(engine, 0, +(params.cy || 0.75), 0, +(params.dist || 9), +(params.pitch ?? 0.12)); return { cs };
  },
  faces: async ({ engine, params }) => {
    stage(engine); const cs = EXPRESSIONS.map((x, i) => { const c = createCharacter(look({ hero: String(i % 4), ...params }), { hd: true }); const col = i % 5, row = Math.floor(i / 5); c.root.position.set((col - 2) * 0.56, row ? 0 : 0.62, row * 0.0); c.root.rotation.y = +(params.rot ?? 0); c.root.position.y += 1.45 - c.height; c.setFace(x); engine.scene.add(c.root); return c; }); cam(engine, 0, 1.55, 0, +(params.dist || 3.4), 0.05); engine.camera.near = 0.5; engine.camera.updateProjectionMatrix(); cs.slice(0, 5).forEach((c) => (c.root.position.z = -0.4)); return { cs, update: (dt) => cs.forEach((c) => c.update(dt)) };
  },
  pets: async ({ engine, params }) => {
    stage(engine); const kinds = params.kind ? [params.kind] : PET_OPTIONS.kind, cs = []; let i = 0; const items = params.kind ? (params.coats ? Object.values(PET_OPTIONS.coats[params.kind]).map((c) => [params.kind, c, params.anim || 'idle']) : PET_ANIMS.map((a) => [params.kind, Object.values(PET_OPTIONS.coats[params.kind])[+(params.coat || 0)], a])) : kinds.map((k) => [k, Object.values(PET_OPTIONS.coats[k])[0], params.anim || 'idle']);
    for (const [k, col, a] of items) { const c = createPet({ kind: k, colors: col }), n = Math.min(4, items.length); c.root.position.set((i % 4 - (n - 1) / 2) * +(params.gap || 0.85), 0, (Math.floor(i / 4) - 0.5) * 0.95); c.root.rotation.y = +(params.rot ?? 0.7); c.setAnim(a); engine.scene.add(c.root); cs.push(c); i++; } window.__tris = cs.map((c) => c.root.userData.tris); cam(engine, 0, 0.2, 0, +(params.dist || 5), +(params.pitch ?? 0.3)); return { cs, update: (dt) => cs.forEach((c) => c.update(dt)) };
  },
};
void normalizeLook;
