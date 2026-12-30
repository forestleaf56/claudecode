// Mirrors the headless sim into the 3D scene: characters, furniture, food, effects, camera. Reads game state, never writes it.
import * as THREE from 'three';
import { createCharacter, createPet, randomLook, normalizeLook } from '../characters/index.js';
import { archPieces } from './arch.js';
import { createItem, createFood, ghostify, unghost, bakeItems } from '../props/models.js';
import { ITEMS, footprint } from '../props/catalog.js';
import { RECIPES } from '../data/recipes.js';
import { REGULARS } from '../data/regulars.js';
import { STAFF } from '../data/staff.js';
import { ZONES, PLOTS } from '../core/layout.js';
import { quality } from '../core/quality.js';
import { shared, toon } from '../render/toon.js';
import { addContact } from '../render/contact.js';
import { rng, clamp, damp } from '../core/rng.js';
import { createPortraits } from './portraits.js';
import { turned, mesh, merge, tint, at } from '../core/kit.js';
import { addOutline } from '../render/outline.js';

const QT = Math.PI / 2, HEAD = { child: 1.2, teen: 1.6, stout: 1.72, elder: 1.62, adult: 1.76 };
const v = new THREE.Vector3(), v2 = new THREE.Vector3(), ray = new THREE.Raycaster(), box = new THREE.Box3(), ndc = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const LOOKS = { adult: 14, teen: 5, stout: 4, elder: 4, child: 4 }; // a cast of regular strangers: bounded memory, reused models
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createView({ game, engine, env, fx, bus }) {
  const scene = engine.scene, root = new THREE.Group(); root.name = 'game-view'; scene.add(root);
  const items = new Map(), chars = new Map(), hidden = new Set(), dishes = new Map(), cooking = new Map(); let t = 0, budget = 0, itemsDirty = true, bakeIn = 0.6, baked = null, lampRef = null, lampsDirty = true, clock = -1, live = false;

  // ------------------------------------------------------------------ looks and character pool
  const cast = {}; for (const [body, n] of Object.entries(LOOKS)) cast[body] = Array.from({ length: Math.max(2, Math.round(n * (quality.name === 'low' ? 0.6 : 1))) }, (_, i) => normalizeLook({ ...randomLook(rng(`guest-${body}-${i}`), [body]), body, seed: 900 + i * 7 + body.length * 131 }));
  const lookFor = (e) => { if (e.look) return e.look; const r = rng(e.lookSeed || 1), k = r(), body = e.body || (k < 0.52 ? 'adult' : k < 0.7 ? 'teen' : k < 0.84 ? 'stout' : 'elder'); const here = new Set(); for (const c of chars.values()) here.add(c.key); const fresh = (b) => cast[b].filter((l) => !here.has(keyOf(l))); let all = fresh(body); if (!all.length && !e.body) all = [...fresh('adult'), ...fresh('teen')]; if (!all.length) all = cast[body]; /* no two of the same stranger in one room */ const ready = all.filter((l) => pool.get(keyOf(l))?.length); return r.pick(ready.length ? ready : all); }; // strangers prefer a face that is already built
  const pool = new Map(), keys = new WeakMap(), keyOf = (l) => { let k = keys.get(l); if (!k) keys.set(l, (k = JSON.stringify(l))); return k; };
  // A new look costs ~0.1 s, so they are built behind the loading screen, then ahead of time in quiet frames: today's regulars and the staff first, then the rest of the cast.
  const warm = []; for (let i = 0; i < 20; i++) for (const l of [cast.adult[i * 2], cast.adult[i * 2 + 1], cast.teen[i], cast.stout[i], cast.elder[i], cast.child[i]]) if (l) warm.push(l);
  const built = (l) => { const k = keyOf(l); if (pool.get(k)?.length) return true; for (const c of chars.values()) if (c.key === k) return true; return false; };
  function nextLook() { // soonest arrivals first
    const s = game.state; for (const r of game._G.spawn?.regs || []) { const l = REGULARS[r.id]?.look; if (l && !built(l)) return l; } if (s.time.phase === 'prep') for (const [id, r] of Object.entries(s.regulars)) { const l = r.met && REGULARS[id]?.look; if (l && game._G.visitsOn(id, s.time.day) && !built(l)) return l; }
    for (const [id, r] of Object.entries(s.staff)) { const l = r.hired && STAFF[id]?.look; if (l && !built(l)) return l; } while (warm.length) { const l = warm.shift(); if (!built(l)) return l; } return null;
  }
  function prebuild() { const l = nextLook(); if (!l) return false; const k = keyOf(l); pool.set(k, [...(pool.get(k) || []), createCharacter(l)]); return true; }
  function acquire(e) {
    if (e.kind === 'pet') { let p = null; try { p = createPet({ kind: e.petKind, coat: e.coat, colors: e.colors }); } catch { return null; } return { api: p, key: null, look: null, h: 0.4 }; }
    const look = lookFor(e), key = keyOf(look), idle = pool.get(key)?.pop(); const api = idle || createCharacter(look); return { api, key, look, h: Math.max(api.height || 0, (HEAD[look.body] || 1.7) - 0.12) };
  }
  function release(id) { const c = chars.get(id); if (!c) return; chars.delete(id); c.contact?.stop(); c.zz?.stop(); setHeld(c, []); c.api.root.removeFromParent(); if (c.key) { const l = pool.get(c.key) || []; pool.set(c.key, l); if (l.length < 2 && id !== 'hero') { c.api.lookAt(null); l.push(c.api); return; } } c.api.dispose?.(); }

  // ------------------------------------------------------------------ food
  const crockery = toon({ color: 0xf4e6cc, mode: 'cel', key: 'view:crockery' });
  function food(serve) { let g = null; try { g = createFood(serve); } catch (e) { console.warn('food', serve?.kind, e.message); } if (!g?.children.length) { g = new THREE.Group(); const m = mesh(turned([[0.001, 0], [0.05, 0.005], [0.075, 0.07], [0.06, 0.066], [0.001, 0.05]], 16), crockery); addOutline(m); g.add(m); } g.userData.k = 1; return g; }
  function eat(g, left) { // the food model may know how to be eaten; otherwise it shrinks bite by bite
    const k = Math.ceil(clamp(left) * 6) / 6; if (g.userData.k === k) return false; g.userData.k = k; if (g.userData.setAmount) g.userData.setAmount(k); else if (g.userData.edible) { g.userData.edible.visible = k > 0; g.userData.edible.scale.setScalar(0.45 + 0.55 * k); } else g.scale.setScalar(k > 0 ? 0.6 + 0.4 * k : 0.55); return true;
  }
  const trayGeo = turned([[0.001, 0], [0.2, 0], [0.225, 0.028], [0.212, 0.028], [0.195, 0.012], [0.001, 0.012]], 28); trayGeo.userData.shared = true; const trayMat = toon({ color: 0xb9743a, mode: 'cel', rim: 0.4, key: 'view:tray' });
  function setHeld(c, held) {
    const sig = held.map((h) => h.recipe + h.quality).join('|'); if (c.sig === sig) return; c.sig = sig; if (!c.api.setHeld) return; if (!held.length) { c.api.setHeld(null); return; }
    const g = new THREE.Group(), tray = c.kind === 'staff' || c.kind === 'hero' || held.length > 1; if (tray) { const m = mesh(trayGeo, trayMat); addOutline(m); g.add(m); }
    held.slice(0, 6).forEach((h, i) => { const f = food(h), n = Math.min(held.length, 6), a = (i / n) * 6.283 + 0.6, r = n > 1 ? 0.105 : 0; f.position.set(Math.sin(a) * r, tray ? 0.014 : 0, Math.cos(a) * r); f.scale.multiplyScalar(n > 3 ? 0.66 : n > 1 ? 0.8 : 1); g.add(f); }); c.api.setHeld(g, tray ? 'tray' : 'hand');
  }

  // ------------------------------------------------------------------ entities
  const FALL = { idle: 1, walk: 1, sit: 1, sleep: 1, stretch: 1, play: 1, eat: 1 };
  function syncEntity(e, dt, running) {
    let c = chars.get(e.id); if (c && c.ent !== e) { release(e.id); c = null; }
    if (!c) { if (budget <= 0 && e.kind !== 'hero') return; budget--; const a = acquire(e); if (!a) { if (!e.noModel) { e.noModel = true; console.warn('no model for', e.kind, e.petKind); } return; } c = { ...a, ent: e, kind: e.kind, x: e.x, z: e.z, y: 0, r: e.heading, sig: '' }; c.contact = addContact(a.api.root, e.kind === 'pet' ? { radius: 0.17 } : { radius: 0.27, depth: 0.21 }); root.add(a.api.root); chars.set(e.id, c); }
    c.mark = t; const api = c.api, r = api.root, jump = Math.hypot(e.x - c.x, e.z - c.z) > 1.4, k = jump ? 1 : 1 - Math.exp(-22 * dt), px = c.x, pz = c.z; c.x += (e.x - c.x) * k; c.z += (e.z - c.z) * k; c.r += wrap(e.heading - c.r) * (1 - Math.exp(-14 * dt)); const pet = e.kind === 'pet'; c.y = damp(c.y, pet && e.sit ? e.sit.y || 0 : 0, 10, dt); r.position.set(c.x, c.y, c.z); r.rotation.y = c.r; r.userData.star = e.kind === 'hero' || e.id === game.scene?.entity; // these two always wear the finer version
    let anim = e.anim; if (e.sit && !pet && !/^sit|sleep/.test(anim)) anim = 'sit'; const v0 = running && dt > 0 && !jump ? Math.hypot(c.x - px, c.z - pz) / dt : 0; c.v = damp(c.v || 0, v0, 12, dt); if (/walk|run|carryWalk/i.test(anim) && c.v < 0.12) anim = e.held.length ? 'carry' : 'idle'; if (pet && !FALL[anim]) anim = 'idle';
    const o = c.opt || (c.opt = { speed: 1, seat: 0.45, table: 0.72 }); o.speed = /walk/i.test(anim) ? clamp(c.v / 1.6, 0.35, 2) : anim === 'run' ? clamp(c.v / 3, 0.5, 1.5) : 1; if (e.sit) { o.seat = e.sit.y; const s = e.seat && seatOf(e.seat); if (s?.ty) o.table = s.ty; }
    if (anim !== c.anim || Math.abs(o.speed - (c.sp || 0)) > 0.06) { api.setAnim(anim, o); c.anim = anim; c.sp = o.speed; }
    if (!pet) { const f = e.face || 'neutral'; if (f !== c.face) { api.setFace(f); c.face = f; } setHeld(c, seatFood(e) || e.held); gaze(e, c); }
    if ((e.bubble?.kind === 'zzz' || (pet && anim === 'sleep')) !== !!c.zz) { if (c.zz) { c.zz.stop(); c.zz = null; } else c.zz = fx.attach('zzz', r, { offset: [0.1, pet ? 0.35 : c.h, 0] }); }
    onScreen(c); if (c.see || e.kind === 'hero') api.update(dt);
  }
  const seatOf = (k) => game._G.seatMap.get(k);
  const seatFood = (e) => { if (!e.sit || !e.wants) return null; const s = seatOf(e.seat); if (!s || s.table) return null; const w = e.wants.find((q) => q.got && q.left > 0.02); return w ? [w.got] : e.held; }; // no table: the plate rests in the hands
  const onScreen = (c) => { v.set(c.x, 0.9, c.z).project(engine.camera); c.see = Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.3; };
  function gaze(e, c) {
    const h = game.entities.hero, sc = game.scene; let tx = null, y = 1.2; if (sc?.entity) { if (e.id === sc.entity) tx = h; else if (e === h) tx = game._G.findEntity(sc.entity); }
    if (!tx && e !== h && !e.moving && /order|wait|talk/.test(e.bubble?.kind || '') && Math.hypot(h.x - e.x, h.z - e.z) < 2.4) tx = h; if (!tx && e === h && game.nearest && !h.moving) { tx = game.nearest; y = /serve|order|regular|customer|staff/.test(tx.kind) ? 1.2 : 0.8; }
    if (!tx && e.party?.m.length > 1 && /sitTalk/.test(e.anim)) tx = e.party.m.find((q) => q !== e); if (tx) { v2.set(tx.x, y, tx.z); c.api.lookAt(v2); c.gz = true; } else if (c.gz) { c.api.lookAt(null); c.gz = false; }
  }

  // ------------------------------------------------------------------ furniture
  const failed = new Set(), crate = toon({ color: 0xc98a52, mode: 'cel', key: 'view:crate' });
  function build(type, style) { // a model that fails to build becomes a plain wooden block, so one bad prop never stops the café
    try { return createItem(type, { style }); } catch (e) { if (!failed.has(type)) { failed.add(type); console.warn('[view] model failed:', type, e.message); } const d = ITEMS[type], [w, l] = d.size, h = Math.max(0.06, d.h || 0.6), g = new THREE.Group(), m = mesh(at(new THREE.BoxGeometry(w * 0.86, h, l * 0.86), 0, h / 2, 0), crate); addOutline(m); g.add(m); g.userData = { type, anchors: {}, plain: true }; return g; }
  }
  function unbake() { if (baked) { baked.release(); baked = null; } bakeIn = 0.8; }
  function syncItems() {
    itemsDirty = false; lampsDirty = true; const seen = new Set(); let changed = false;
    for (const it of game.state.items) {
      if (!ITEMS[it.type]) continue; seen.add(it.uid); let o = items.get(it.uid);
      if (o && (o.type !== it.type || o.style !== it.style)) { if (!changed) unbake(); changed = true; o.root.removeFromParent(); items.delete(it.uid); o = null; }
      if (!o) { if (!changed) unbake(); changed = true; o = { type: it.type, style: it.style, root: build(it.type, it.style), d: ITEMS[it.type] }; o.u = o.root.userData; root.add(o.root); items.set(it.uid, o); }
      if (o.x !== it.x || o.z !== it.z || o.rot !== it.rot) { if (!changed) unbake(); changed = true; Object.assign(o, { x: it.x, z: it.z, rot: it.rot }); o.root.position.set(it.x, 0, it.z); o.root.rotation.y = it.rot * QT; o.root.updateMatrixWorld(true); } o.root.visible = !hidden.has(it.uid);
    }
    for (const [uid, o] of items) if (!seen.has(uid)) { if (!changed) unbake(); changed = true; o.root.removeFromParent(); items.delete(uid); }
  }
  const keepLive = (o) => o.u.plain || o.d.cat === 'station' || o.d.cat === 'pet';
  function bake() { const l = []; for (const [uid, o] of items) if (!keepLive(o) && !hidden.has(uid)) l.push(o.root); if (l.length < 4) return; baked = bakeItems(l); root.add(baked.group); }
  function itemPoint(o, a, y, z) { const p = o.u.anchors?.[a], q = Array.isArray(p) ? p[0] : p, s = q?.pos || q; v.set(s?.x ?? 0, s?.y ?? y, s?.z ?? z); return o.root.localToWorld(v); }
  function updateItems(dt) {
    const jobs = game.jobs, lamp = engine.lighting.lamp;
    for (const [uid, o] of items) { if (!o.u.animated && !o.busy && !(o.wake > 0)) continue; o.wake -= dt; let act = false, pr = 0; for (const j of jobs) if (j.uid === uid && j.state === 'working') { act = true; pr = Math.max(pr, j.progress); } const e = o.env || (o.env = { active: false, progress: 0, lamp: 0 }); e.active = act || (o.pokeT = (o.pokeT || 0) - dt) > 0; e.progress = pr; e.lamp = lamp; o.u.update?.(dt, t, e); }
    for (const [id, c] of cooking) if (!jobs.some((j) => j.id === id)) { c.steam?.stop(); c.food?.removeFromParent(); cooking.delete(id); }
    for (const j of jobs) {
      const o = items.get(j.uid); if (!o) continue; let c = cooking.get(j.id); if (!c) cooking.set(j.id, (c = {})); if (j.state === 'working' && !c.steam) c.steam = fx.attach('steam', itemPoint(o, 'steam', 1.2, 0).clone(), { rate: 0.9 });
      if (j.state === 'ready') { if (!c.food) { c.steam?.stop(); c.steam = null; c.food = food(RECIPES[j.recipe].serve); const p = itemPoint(o, 'dish', 1, 0.3); c.food.position.copy(p); c.food.position.x += (j.slot || 0) * 0.24; c.food.rotation.y = 0.4; root.add(c.food); c.y = p.y; c.t = 0; if (/warm/.test(RECIPES[j.recipe].tags?.join() || '')) c.steam = fx.attach('steam', c.food, { rate: 0.35, offset: [0, 0.12, 0] }); }
        c.t += dt; c.food.position.y = c.y + Math.max(0, Math.sin(c.t * 9) * 0.12 * Math.exp(-c.t * 3)); }
    }
  }

  // ---- dishes on tables, the display case, crumbs on the floor
  function updateDishes() {
    for (const s of game.seats) {
      const l = s.table && s.dish ? s.dish.serves : null; if (!l) continue; l.forEach((w, i) => {
        const id = s.key + i, sg = w.recipe + w.got?.quality; let d = dishes.get(id); if (d && d.sg !== sg) { drop(id); d = null; } if (!d) { const g = food(w.got || RECIPES[w.recipe].serve), side = l.length > 1 ? (i - 0.5) * 0.26 : 0; g.position.set(s.tx + Math.cos(s.h) * side, s.ty, s.tz - Math.sin(s.h) * side); g.rotation.y = s.h + Math.PI + 0.3; g.scale.multiplyScalar(l.length > 1 ? 0.88 : 1); root.add(g); d = { g, sg, side, t: 0 }; dishes.set(id, d); if (dishes.size < 14 && RECIPES[w.recipe].serve.extras?.includes('steam')) d.steam = fx.attach('steam', g, { rate: 0.25, offset: [0, 0.1, 0] }); }
        d.mark = t; if (l.length > 1 && !d.side) { d.side = -0.13; d.g.position.x += Math.cos(s.h) * d.side; d.g.position.z -= Math.sin(s.h) * d.side; } const left = s.dish.dirty ? 0 : w.left ?? 1; if (eat(d.g, left) && left > 0 && left < 1) fx.burst('crumbs', v.set(s.tx, s.ty + 0.05, s.tz), { count: 4, floor: s.ty }); if (left < 0.5 && d.steam) { d.steam.stop(); d.steam = null; }
      });
    }
    for (const [id, d] of dishes) if (d.mark !== t) drop(id);
  }
  function drop(id) { const d = dishes.get(id); d.steam?.stop(); d.g.removeFromParent(); dishes.delete(id); }
  const shown = []; let caseSig = '';
  function updateCase() {
    const st = game.state, cases = game.world.displays, sig = st.display.map((d) => d.recipe + d.n).join() + cases.map((c) => c.uid + c.x + c.z).join() + items.size; if (sig === caseSig) return; caseSig = sig; shown.splice(0).forEach((g) => g.removeFromParent()); const list = []; for (const d of st.display) for (let i = 0; i < d.n; i++) list.push(d.recipe); let k = 0;
    for (const c of cases) { const o = items.get(c.uid), S = o?.u.anchors?.surface; if (!S) continue; for (const a of S) { if (k >= list.length) return; const g = food(RECIPES[list[k++]].serve), p = a.pos || a; g.position.copy(o.root.localToWorld(v.set(p.x, p.y ?? 1, p.z))); g.scale.multiplyScalar(0.8); g.rotation.y = o.rot * QT; root.add(g); shown.push(g); } }
  }
  const crumbGeo = (() => { const r = rng('mess'), l = []; for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.17; l.push(tint(at(new THREE.IcosahedronGeometry(0.012 + r() * 0.016, 0), Math.sin(a) * d, 0.008, Math.cos(a) * d, r() * 3, r() * 3, 0, [1.2, 0.6, 1]), r.pick(['#e0a552', '#b9743a', '#f3d79a']))); } return merge(l); })();
  const mess = new THREE.InstancedMesh(crumbGeo, toon({ mode: 'cel', vertexColors: true, key: 'view:mess' }), 14); mess.frustumCulled = false; mess.count = 0; root.add(mess); const m4 = new THREE.Matrix4(); let messSig = -1;
  function updateMess() { const d = game.dirt, s = d.length + (d[0]?.x || 0); if (s === messSig) return; messSig = s; mess.count = Math.min(14, d.length); for (let i = 0; i < mess.count; i++) mess.setMatrixAt(i, m4.makeRotationY(d[i].x * 9).setPosition(d[i].x, 0.012, d[i].z)); mess.instanceMatrix.needsUpdate = true; }

  // ------------------------------------------------------------------ highlight ring, build grid, ghost
  const flat = (w, frag, u = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-QT), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { uT: { value: 0 }, uA: { value: 0 }, ...u }, vertexShader: 'varying vec2 vP; varying vec2 vW; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec2 vP; varying vec2 vW; uniform float uT, uA; ${frag}` })); m.renderOrder = 3; m.raycast = () => {}; m.visible = false; root.add(m); return m; };
  const ring = flat(2, 'void main(){ float d = length(vP), a = atan(vP.y, vP.x) + uT * .7, r = .44 + .018 * sin(uT * 4.); float dash = smoothstep(-.35, -.2, sin(a * 7.)); float l = smoothstep(.034, .02, abs(d - r)) * dash, e = smoothstep(.052, .036, abs(d - r)) * dash; vec3 c = mix(vec3(.34, .12, .1), vec3(1., .82, .4), l); gl_FragColor = vec4(c, max(l, e * .75) * uA); }');
  const grid = flat(1, 'uniform vec4 uZ[3]; uniform vec2 uC; void main(){ float own = 0.; for (int i = 0; i < 3; i++) own = max(own, step(uZ[i].x, vW.x) * step(vW.x, uZ[i].z) * step(uZ[i].y, vW.y) * step(vW.y, uZ[i].w)); if (own < .5) discard; vec2 g = abs(fract(vW) - .5); float e = smoothstep(.465, .49, max(g.x, g.y)); float dots = smoothstep(.09, .05, length(.5 - g)); float n = 1. - smoothstep(1.5, 7., length(vW - uC)); gl_FragColor = vec4(1., .93, .74, (e * .2 + dots * .55) * mix(.35, 1., n) * uA); }', { uZ: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uC: { value: new THREE.Vector2(6, 5) } });
  grid.scale.set(18, 1, 14); grid.position.set(9, 0.03, 7); let gridOn = false;
  const pad = flat(1, 'uniform vec3 uCol; uniform vec2 uS; void main(){ vec2 q = abs(vP) * uS; vec2 b = uS * .5 - q; float e = min(b.x, b.y); float s = step(.5, fract((vW.x + vW.y) * 3. - uT * .6)); gl_FragColor = vec4(uCol, (smoothstep(.09, .05, e) * .85 + .22 + .1 * s) * smoothstep(0., .015, e) * uA); }', { uCol: { value: new THREE.Color() }, uS: { value: new THREE.Vector2(1, 1) } });
  let ghost = null;
  function setBuildGhost(o) {
    const key = o ? o.type + (o.style || '') : ''; if (ghost && ghost.key !== key) { ghost.root.removeFromParent(); ghost = null; } if (!o) { pad.visible = false; return; }
    if (!ghost) { ghost = { key, root: build(o.type, o.style), ok: null, x: o.x, z: o.z, r: o.rot * QT }; root.add(ghost.root); } if (ghost.ok !== o.ok) { ghost.ok = o.ok; if (!ghost.root.userData.plain) { if (o.ok) unghost(ghost.root); else ghostify(ghost.root, false); } } /* a piece that fits shows its own colours, so styles can be compared before buying; the pad says yes */ Object.assign(ghost, { tx: o.x, tz: o.z, tr: (o.rot || 0) * QT, wall: !!ITEMS[o.type].wall }); const [w, d] = footprint(o.type, o.rot || 0); pad.scale.set(w, 1, d); pad.material.uniforms.uS.value.set(w, d); pad.material.uniforms.uCol.value.set(o.ok ? 0x9fe08a : 0xf0705c); pad.material.uniforms.uA.value = 1; grid.material.uniforms.uC.value.set(o.x, o.z);
  }
  function updateMarks(dt) {
    const n = game.nearest, U = ring.material.uniforms, build = open.has('build'), on = !!n && live && !game.scene && !game.minigame && !build; U.uT.value = t; U.uA.value = damp(U.uA.value, on ? 1 : 0, 12, dt); ring.visible = U.uA.value > 0.02;
    if (on) { const e = game._G.findEntity(n.entity || n.id), x = e ? e.x : n.x, z = e ? e.z : n.z, far = Math.hypot(ring.position.x - x, ring.position.z - z) > 2.5; ring.position.set(far ? x : damp(ring.position.x, x, 16, dt), 0.035, far ? z : damp(ring.position.z, z, 16, dt)); const s = /station|collect|register|display|pantry/.test(n.kind) ? 1.45 : n.kind === 'pet' || n.kind === 'dirt' ? 0.7 : 1; ring.scale.setScalar(damp(ring.scale.x, s, 12, dt)); }
    const G = grid.material.uniforms; G.uA.value = damp(G.uA.value, gridOn || build ? 1 : 0, 8, dt); grid.visible = G.uA.value > 0.02; if (grid.visible) ['hall', 'conservatory', 'terrace'].forEach((id, i) => { const q = ZONES[id]; if (q && (id === 'hall' || game.state.zones[id])) G.uZ.value[i].set(q.x0 - 0.04, q.z0 - 0.04, q.x1 + 0.04, q.z1 + 0.04); else G.uZ.value[i].set(1, 1, 0, 0); }); if (build && !ghost) G.uC.value.set(engine.rig.to.pos.x, engine.rig.to.pos.z);
    if (ghost) { const g = ghost; g.x = damp(g.x, g.tx, 20, dt); g.z = damp(g.z, g.tz, 20, dt); g.r += wrap(g.tr - g.r) * (1 - Math.exp(-18 * dt)); g.root.position.set(g.x, 0.06 + 0.025 * Math.sin(t * 5), g.z); g.root.rotation.y = g.r; pad.visible = !g.wall; pad.position.set(g.tx, 0.04, g.tz); pad.material.uniforms.uT.value = t; }
  }

  // ------------------------------------------------------------------ the door arch sinks out of the way when it hides someone; the night curtain covers a season change
  const ARCH = { x0: 3.6, x1: 8.2, y: 1.2, z0: 8.7, z1: 9.98, plane: 9.12, top: 3.1, px0: 4.2, px1: 7.9 }, arch = new THREE.Group(), split = new WeakSet(), parts = new Map(), veil = { value: 1 }, veiled = new Map(); arch.name = 'door-arch'; root.add(arch); let archHold = 0, signs = null;
  /** the same material with a fine screen-door fade; everything else stays shared with the original, light and weather included */
  function veilOf(m) {
    let c = veiled.get(m); if (c) return c; c = m.clone(); c.defines = m.defines; c.userData = m.userData; c.shadowSide = m.shadowSide;
    c.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.uniforms.uVeil = veil; s.fragmentShader = 'uniform float uVeil;\n' + s.fragmentShader.replace('void main() {', 'void main() { if (uVeil < .995 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= uVeil) discard;'); };
    c.customProgramCacheKey = () => m.customProgramCacheKey() + '|veil'; c.userVersion = m.version; veiled.set(m, c); return c;
  }
  function splitArch() { // the hall is merged by material: lift the arch, piece by whole piece, into meshes of our own whenever the world rebuilds one
    for (const m of env.group.children) {
      const g = m.geometry; if (!m.isMesh || m.isInstancedMesh || !m.name.startsWith('world:') || /leaf|grass/.test(m.name) || g.index || !g.attributes.position || split.has(g)) continue; split.add(g); parts.get(m)?.removeFromParent(); parts.get(m)?.geometry.dispose(); parts.delete(m);
      const hit = archPieces(g.attributes.position.array, ARCH); if (!hit.length) continue; const p = g.attributes.position, o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const s = a.itemSize, out = new a.array.constructor(hit.length * 3 * s); hit.forEach((i, n) => out.set(a.array.subarray(i * s, (i + 3) * s), n * 3 * s)); o.setAttribute(k, new THREE.BufferAttribute(out, s, a.normalized)); }
      for (const i of hit) for (const j of [i + 1, i + 2]) p.setXYZ(j, p.getX(i), p.getY(i), p.getZ(i)); p.needsUpdate = true; const c = new THREE.Mesh(o, veilOf(m.material)); c.userData.casts = c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.renderOrder = m.renderOrder; c.customDepthMaterial = m.customDepthMaterial; c.name = 'arch:' + m.name; arch.add(c); parts.set(m, c);
    }
    if (!signs?.parent) { signs = env.group.getObjectByName('world:signface')?.parent || null; signs?.traverse((o) => { if (o.isMesh) { o.material = veilOf(o.material); o.userData.casts = o.castShadow; } }); }
  }
  const behind = (c) => { const e = engine.camera.position, k = (ARCH.plane - c.z) / (e.z - c.z); if (!(k > 0 && k < 1)) return false; const x = c.x + (e.x - c.x) * k, y = 1 + (e.y - 1) * k; return x > ARCH.px0 && x < ARCH.px1 && y < ARCH.top; };
  function updateArch(dt) {
    splitArch(); let hide = open.has('build'); /* decorating: the floor by the door must be in sight */ if (!hide && /follow|dialogue|station/.test(cam.mode) && !open.has('title')) for (const c of chars.values()) if (c.kind !== 'passer' && c.kind !== 'pet' && behind(c)) { hide = true; break; } archHold = hide ? 0.9 : archHold - dt;
    veil.value = Math.max(0, Math.min(1, veil.value + (archHold > 0 ? -dt * 4 : dt * 2.5))); const on = veil.value > 0.01, cast = veil.value > 0.5; for (const [m, c] of veiled) if (c.userVersion !== m.version) { c.userVersion = m.version; c.map = m.map; c.needsUpdate = true; }
    arch.visible = on; if (signs) signs.visible = on; for (const c of arch.children) c.castShadow = cast && c.userData.casts; signs?.traverse((o) => { if (o.isMesh) o.castShadow = cast && o.userData.casts; });
  }
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(.022, .01, .035, uA); }' })); curtain.frustumCulled = false; curtain.renderOrder = 1e4; curtain.visible = false; curtain.raycast = () => {}; root.add(curtain); let dark = 0, wake = 0;
  bus.on('season', () => { if (live || dark > 0.5) wake = 4; });
  function updateCurtain(dt) { const n = game._G.night; if (n != null) dark = Math.max(dark, Math.min(1, (0.6 - n) / 0.4)); else if (wake > 0) { dark = 1; wake--; } else dark = Math.max(0, dark - dt * 1.1); curtain.material.uniforms.uA.value = dark; curtain.visible = dark > 0.005; } // stays shut for a few frames while the world rebuilds

  // ------------------------------------------------------------------ camera
  const open = new Set(['title']), cam = { mode: 'title', opts: {}, zoom: 1, px: 0, pz: 0, lx: 0, lz: 0, cut: true };
  bus.on('ui:open', ({ id }) => open.add(id)); bus.on('ui:close', ({ id }) => open.delete(id));
  function setCamera(mode, opts = {}) { cam.mode = mode; cam.opts = opts; if (opts.snap) cam.cut = true; if (mode !== 'title') open.delete('title'); }
  function updateCamera(dt) {
    const rig = engine.rig, h = game.entities.hero; if (open.has('build')) return; // the build screen drives the rig itself
    let mode = cam.mode; if (open.has('title')) mode = 'title'; else if (mode === 'title') { mode = cam.mode = 'follow'; } const sc = game.scene, talk = sc?.entity && game._G.findEntity(sc.entity); if (mode === 'follow' && talk) mode = 'dialogue'; else if (mode === 'follow' && game.minigame) mode = 'station'; const snap = cam.cut; cam.cut = false; let x, z, dist, yaw = 0.5, pitch = 0.54, y = 0.8; rig.stiff = 3.6;
    if (mode === 'title') { const a = t * 0.05; x = 6.4 + Math.sin(a) * 2.2; z = 6.2 + Math.cos(a * 0.8) * 1; dist = 21 + Math.sin(a * 0.6) * 1.5; yaw = 0.5 + Math.sin(a * 0.7) * 0.1; pitch = 0.5; rig.stiff = 1.2; }
    else if (mode === 'overview') { x = 7.5; z = 6.5; dist = 25; }
    else if (mode === 'build') { x = cam.opts.x ?? 6; z = cam.opts.z ?? 5.5; dist = 20 * cam.zoom; pitch = 0.86; }
    else if (mode === 'dialogue') { const o = cam.opts.entity ? game._G.findEntity(cam.opts.entity) : talk; x = (h.x + (o?.x ?? h.x)) / 2 + 0.3; z = (h.z + (o?.z ?? h.z)) / 2 + 0.5; const wide = o ? Math.abs((o.x - h.x) * Math.cos(yaw) - (o.z - h.z) * Math.sin(yaw)) + 1.9 : 0, see = 2 * Math.tan(engine.camera.fov * Math.PI / 360) * rig.aspect * rig.fit; dist = clamp(wide / see, 9.5, 17); /* both speakers stay in the picture, on a tall phone too */ pitch = 0.42; y = 0.75; }
    else if (mode === 'station') { const s = game._G.world.byUid.get(game.minigame.stationUid); x = ((s?.x ?? h.x) + h.x) / 2; z = ((s?.z ?? h.z) + h.z) / 2; dist = 12; pitch = 0.55; }
    else { const m = h.moving ? 1 : 0; cam.lx = damp(cam.lx, Math.sin(h.heading) * 0.9 * m, 2, dt); cam.lz = damp(cam.lz, Math.cos(h.heading) * 0.9 * m, 2, dt); cam.px = damp(cam.px, h.moving ? 0 : cam.px, 1.6, dt); cam.pz = damp(cam.pz, h.moving ? 0 : cam.pz, 1.6, dt); const in0 = h.z < 9 && h.x < 12, k = clamp((cam.zoom - 0.7) / 0.6); // indoors the frame leans toward the middle of the room, more so when zoomed out
      x = h.x + cam.lx + cam.px; z = h.z + cam.lz + cam.pz; const open1 = /open|closing/.test(game.state.time.phase); cam.busy = damp(cam.busy || 0, in0 && open1 ? 1 : 0, 1.5, dt); const busy = cam.busy * clamp((cam.zoom - 0.6) / 0.3); /* service: the frame widens to hold the seated guests; zooming in follows the hero closely again */ if (in0) { x += (6.2 - x) * Math.min(0.9, 0.25 + 0.35 * k + 0.45 * busy); z += (4.8 - z) * Math.min(0.85, 0.2 + 0.35 * k + 0.45 * busy); } dist = (16.5 + 4 * busy) * cam.zoom; }
    rig.look(x, z, { y, dist: cam.opts.dist && mode === cam.mode ? cam.opts.dist : dist, yaw, pitch, snap });
  }
  const zoomBy = (d) => { cam.zoom = clamp(cam.zoom * (1 + d), 0.55, 1.65); };
  const panBy = (dx, dy) => { const c = Math.cos(engine.rig.yaw), s = Math.sin(engine.rig.yaw), k = engine.rig.focusDist * 0.00065; cam.px = clamp(cam.px - (dx * c + dy * 1.5 * s) * k * 1.3, -9, 9); cam.pz = clamp(cam.pz - (-dx * s + dy * 1.5 * c) * k * 1.3, -7, 7); };

  // ------------------------------------------------------------------ picking and projection
  function screenPos(o) { if (typeof o === 'string') o = game._G.findEntity(o) || items.get(o) || {}; const c = chars.get(o.id); v.set(c ? c.x : o.x ?? 0, o.y ?? (c ? c.h + 0.25 - (o.sit ? 0.4 : 0) : 1), c ? c.z : o.z ?? 0); const depth = v.clone().applyMatrix4(engine.camera.matrixWorldInverse).z; v.project(engine.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight, visible: depth < 0 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; }
  function pick(cx, cy, { build = false } = {}) {
    ray.setFromCamera(ndc.set((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2), engine.camera); const R = ray.ray, g = R.intersectPlane(floor, v2), x = g?.x ?? 0, z = g?.z ?? 0; let best = null, bd = 1e9; const hitp = new THREE.Vector3();
    if (!build) for (const [id, c] of chars) { const e = c.ent; if (id === 'hero' || e.kind === 'passer') continue; const h = e.kind === 'pet' ? 0.45 : c.h - (e.sit ? 0.35 : 0), r = e.kind === 'pet' ? 0.3 : 0.3; box.min.set(c.x - r, c.y, c.z - r); box.max.set(c.x + r, c.y + h, c.z + r); if (R.intersectBox(box, hitp)) { const d = hitp.distanceTo(R.origin) - 0.6; if (d < bd) { bd = d; best = { kind: e.kind === 'regular' ? 'customer' : e.kind, id, x: e.x, z: e.z }; } } }
    for (const it of game.state.items) { const d = ITEMS[it.type]; if (!build && (d.wall || d.hang || d.walkable)) continue; const [w, dd] = footprint(it.type, it.rot), hy = d.hang ? 1.9 : d.wall ? 1.2 : 0; if (d.wall) { const n = it.rot === 0; box.min.set(it.x - (n ? w / 2 : 0), 1.1, it.z - (n ? 0 : dd / 2)); box.max.set(it.x + (n ? w / 2 : 0.3), d.h || 2.5, it.z + (n ? 0.3 : dd / 2)); } else { box.min.set(it.x - w / 2 + 0.08, hy, it.z - dd / 2 + 0.08); box.max.set(it.x + w / 2 - 0.08, Math.max(d.h || 0.8, 0.05), it.z + dd / 2 - 0.08); } if (R.intersectBox(box, hitp)) { const q = hitp.distanceTo(R.origin) + (d.walkable ? 5 : 0); if (q < bd) { bd = q; best = { kind: 'item', id: it.uid, uid: it.uid, type: it.type, x: it.x, z: it.z }; } } }
    if (!best && game.state.zones.garden) { const i = PLOTS.findIndex((p) => Math.abs(p.x - x) < 0.42 && Math.abs(p.z - z) < 0.6); if (i >= 0 && i < game.query.plotCount()) best = { kind: 'plot', id: i, x: PLOTS[i].x, z: PLOTS[i].z }; }
    return best || { kind: 'floor', id: null, x, z };
  }

  // ------------------------------------------------------------------ events
  const P = (x, y, z) => v2.set(x, y, z), pos = (e, y) => P(e.x, y, e.z); const on = (k, f) => bus.on(k, (p) => { try { f(p); } catch (e) { console.error('[view]', k, e); } });
  const poke = (uid, k = 1) => { const o = items.get(uid); if (o) { o.u.poke?.(k); o.wake = 1.5; o.pokeT = 0.2; } return o; };
  on('state:replaced', () => { for (const id of [...chars.keys()]) release(id); for (const id of [...dishes.keys()]) drop(id); for (const c of cooking.values()) { c.steam?.stop(); c.food?.removeFromParent(); } cooking.clear(); itemsDirty = true; cam.cut = !open.has('title'); caseSig = ''; });
  on('dirty:items', () => { itemsDirty = true; }); on('style', () => { itemsDirty = true; });
  on('hero:look', () => { release('hero'); });
  on('item:place', ({ item, moved }) => { syncItems(); const o = items.get(item.uid); if (!o) return; o.wake = 1.5; if (moved) o.u.poke?.(1); else (o.u.pop || o.u.poke)?.(1); const [w, d] = footprint(item.type, item.rot); if (!item.wall) for (const s of [-1, 1]) fx.burst('dust', P(item.x + (s * w) / 2.4, 0.05, item.z + d / 2.4), { count: 5 }); else fx.burst('sparkle', P(item.x, 1.8, item.z), { count: 5 }); engine.rig.shake = 0.12; });
  on('item:pickup', ({ item, sold }) => fx.burst(sold ? 'coins' : 'poof', P(item.x, 0.5, item.z), {}));
  on('cook:start', ({ job }) => poke(job.uid, 0.8)); on('cook:ready', ({ job }) => { const o = poke(job.uid, 1); if (o) fx.burst('sparkle', itemPoint(o, 'dish', 1, 0.3), { count: job.quality === 'perfect' ? 14 : 7 }); });
  on('money', ({ delta, x, z, why }) => { if (delta > 0 && x !== undefined) fx.burst('coins', P(x, why === 'tip' ? 1.3 : 1, z), { count: clamp(2 + Math.round(delta / 9), 2, 9) }); });
  on('customer:served', ({ entity, serve }) => { const y = entity.sit ? 1.2 : 1.6; if (serve.quality === 'perfect') { fx.burst('hearts', pos(entity, y), { count: 4 }); fx.burst('sparkle', pos(entity, y - 0.3), { count: 6 }); } else if (serve.quality === 'great') fx.burst('hearts', pos(entity, y), { count: 2 }); });
  on('customer:angry', ({ entity }) => fx.burst('smoke', pos(entity, 1.7), { count: 3 })); on('heart', ({ id }) => { const e = game._G.present(id); if (e) fx.burst('hearts', pos(e, 1.5), { count: 7 }); });
  on('level', () => { const h = game.entities.hero; fx.burst('confetti', pos(h, 1.9), {}); game._G.heroPose('cheer', 1.2); }); on('recipe:mastered', () => fx.burst('sparkle', pos(game.entities.hero, 1.6), { count: 12 }));
  on('dish:clear', ({ x, z }) => fx.burst('sparkle', P(x, 0.85, z), { count: 4 })); on('dirt:clear', ({ x, z }) => fx.burst('dust', P(x, 0.05, z), { count: 6 })); on('dish:drop', ({ x, z }) => fx.burst('poof', P(x, 0.8, z), {})); on('pet:pat', ({ x, z }) => fx.burst('hearts', P(x, 0.55, z), { count: 4 }));
  on('garden:water', ({ x, z }) => fx.burst('splash', P(x, 0.35, z), {})); on('garden:plant', ({ x, z }) => fx.burst('dust', P(x, 0.2, z), { count: 6 })); on('garden:harvest', ({ x, z }) => { fx.burst('leaves', P(x, 0.4, z), { count: 6 }); fx.burst('sparkle', P(x, 0.5, z), { count: 6 }); });
  on('zone:unlock', ({ id }) => { const q = ZONES[id]; for (let i = 0; i < 4; i++) fx.burst(i % 2 ? 'confetti' : 'poof', P(q.x0 + ((i + 0.5) / 4) * (q.x1 - q.x0), 0.8, (q.z0 + q.z1) / 2), {}); }); on('step', ({ x, z }) => { if (game.entities.hero.v > 2.6) fx.burst('dust', P(x, 0.03, z), { count: 1, size: 0.6 }); });
  on('settings', ({ key, value }) => { if (key === 'quality' && value) { engine.setQuality(value); } if (key === 'reducedMotion') engine.lighting.lightning = !value; }); engine.lighting.lightning = !game.state.settings.reducedMotion;

  // ------------------------------------------------------------------ frame
  let warmT = 0; const lists = ['customers', 'staff', 'pets', 'passers'];
  function update(dt) {
    t += dt; budget = 1; const G = game._G, running = G.clock !== clock; if (running && clock >= 0 && open.has('title')) open.delete('title'); clock = G.clock; live = running; const h = game.entities.hero;
    if (itemsDirty) syncItems(); if (!baked && !open.has('build') && (bakeIn -= dt) < 0) { bake(); if (!baked) bakeIn = 5; } else if (baked && open.has('build')) unbake();
    syncEntity(h, dt, running); for (const k of lists) for (const e of game.entities[k]) syncEntity(e, dt, running); for (const [id, c] of chars) if (c.mark !== t) release(id);
    warmT += dt; if (budget > 0 && (open.has('title') ? warmT > 0.25 : warmT > 0.8 && (!running || !h.moving || warmT > 5))) { warmT = 0; if (!prebuild()) warmT = -2; } // one per quiet frame, never in a frame where someone enters
    updateItems(dt); updateDishes(); updateCase(); updateMess(); updateMarks(dt); updateCamera(dt); updateArch(dt); updateCurtain(dt); portraits.update(dt); shared.uPush?.value.set(h.x, 0, h.z, 0.7); env.setHero?.(h.x, h.z);
    if (lampsDirty || lampRef !== env.lampPositions) { lampsDirty = false; lampRef = env.lampPositions; engine.lighting.setLampPositions([...(lampRef || []), ...game.world.lamps.map((l) => new THREE.Vector3(l.x, l.y, l.z))]); }
  }
  const t0 = performance.now(); while (performance.now() - t0 < (quality.name === 'low' ? 1600 : 1100) && prebuild()); // still behind the loading screen
  const portraits = createPortraits({ engine, take(look) { const k = keyOf(look), a = pool.get(k)?.pop(); return a || createCharacter(look); }, give(look, a) { const k = keyOf(look), l = pool.get(k) || []; pool.set(k, l); a.root.position.set(0, 0, 0); a.root.rotation.y = 0; if (l.length < 1) l.push(a); else a.dispose(); } });
  const view = { root, portrait: portraits.portrait, previewHero: portraits.preview, update, /** builds one more waiting look; false when all are ready. The loading screen may call it in a loop. */ prebuild, setCamera, zoomBy, panBy, screenPos, pick, setBuildGhost, setGrid: (b) => { gridOn = !!b; }, hideItem(uid, h) { if (h) hidden.add(uid); else hidden.delete(uid); const o = items.get(uid); if (o) { if (baked) unbake(); o.root.visible = !h; } }, get camera() { return cam; }, chars, items, rebuild() { itemsDirty = true; },
    /** main or UI may forward the input object each frame: wheel / pinch zoom and drag pan */
    control(i) { if (open.has('build') || open.has('title')) return; if (i.zoom) { zoomBy(i.zoom); i.zoom = 0; } if (i.panX || i.panY) { panBy(i.panX, i.panY); i.panX = i.panY = 0; } } };
  return view;
}
