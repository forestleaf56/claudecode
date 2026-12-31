// createCharacter(look): one skinned mesh (body, clothes, hair, face decal) + ink outline, procedural animation, springs.
import * as THREE from 'three';
import { follow, toon, shared } from '../render/toon.js';
import { addOutline } from '../render/outline.js';
import { quality } from '../core/quality.js';
import { clamp, damp, lerp, rng } from '../core/rng.js';
import { SkinBuilder } from './geo.js';
import { BodyKit } from './body.js';
import { HeadKit } from './head.js';
import { OUTFITS } from './outfits.js';
import { Cloth, skinTone, isDark, apart } from './cloth.js';
import { Face, eyeMetrics, traits } from './face.js';
import { Rig, dims, B, P } from './rig.js';
import { hull } from './guard.js';
import { Poser, CLIPS, ONESHOT, trayArms } from './anims.js';
import { Tools, TOOL } from './tools.js';
import { bags } from './bags.js';
import { normalizeLook } from './looks.js';
import { addLevels, coarser, level } from './lod.js';

/** Cel material with a painted decal layer: uv.x < 2 -> cloth atlas, uv.x > 2 -> face. */
export function decalMaterial(cloth, face, key = 'character', { skin, ...opts } = {}) {
  const base = toon({ mode: 'cel', vertexColors: true, key, rim: 0.22, ...opts }), ud = base.userData; base.userData = {}; /* clone() would turn every texture in there into a data url */ const m = base.clone(); base.userData = ud; m.defines = { ...base.defines }; const u = { uCloth: { value: cloth }, uFaceMap: { value: face }, uFaceLight: shared.uFxLight, uSkinLift: { value: 0 }, uSkin: { value: new THREE.Color(skin || '#000') } }; m.userData = { ...base.userData, decal: u };
  m.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDec;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDec = uv;')
      // sample the sun shadow a little closer to the sun: a fringe or hat brim must not blacken the face, the room still can
      .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[0].z -= (uv.x > 2. ? .5 : .32) / 79.;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDec; uniform sampler2D uCloth, uFaceMap; uniform vec3 uFaceLight, uSkin; uniform float uSkinLift;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>').replace('#include <color_fragment>', `#include <color_fragment>
      { bool loose = vDec.x > 1. && vDec.x < 2.; vec4 dc = texture2D(uCloth, loose ? vDec - vec2(1., 0.) : vDec), df = texture2D(uFaceMap, vDec - vec2(4., 0.), -.8); vec4 dd = vDec.x > 2. ? df : dc; if (dd.a > .004) diffuseColor.rgb = mix(diffuseColor.rgb, pow(min(dd.rgb / dd.a, vec3(1.)), vec3(2.2)), dd.a); }`)
      // faces stay readable: never darker than a soft portrait light, whatever the head or hat does
      .replace('#include <opaque_fragment>', 'if (vDec.x > 2.) outgoingLight = max(outgoingLight, diffuseColor.rgb * clamp(uFaceLight * 1.1 + .12, .26, .95) * (1. + uSkinLift * vec3(.3, .2, .14)));\n{ vec3 ds = abs(vColor.rgb - uSkin); if (vDec.x > 2. || max(ds.r, max(ds.g, ds.b)) < .012) { float mx = dot(outgoingLight, vec3(.2126, .7152, .0722)); if (mx > .36) { outgoingLight *= (.36 + .2 * (1. - exp(-(mx - .36) / .2))) / mx; float l2 = dot(outgoingLight, vec3(.2126, .7152, .0722)); outgoingLight = max(mix(vec3(l2), outgoingLight, 1. + .3 * smoothstep(.36, .8, mx)), 0.); } float sl = dot(uSkin, vec3(.2126, .7152, .0722)); vec3 hue = uSkin / max(sl, .001); hue = mix(vec3(1.), hue, 1.35); outgoingLight = mix(outgoingLight, max(hue, .1) * dot(outgoingLight, vec3(.2126, .7152, .0722)), .85 * smoothstep(.35, .7, sl) * (vDec.x > 2. ? smoothstep(.5, .9, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)) / max(sl, .001)) * .75 : 1.)); } } /* shoulder for face, neck, ears and hands: pale skin gets warmer as it gets brighter instead of clipping to white */\n#include <opaque_fragment>').replace('uInkMask * inkK', 'uInkMask * inkK * (vDec.x > 1. && vDec.x < 2. ? .12 : vDec.x < -8. ? .5 : vDec.x < -5. ? 0. : 1.)');
  };
  m.customProgramCacheKey = () => `${base.customProgramCacheKey()}-decal18`; return follow(m);
}
/** triangles are sorted by importance: the shadow map and the ink shell only draw the part of the index they need */
const all = (r, s, c, g) => g.setDrawRange(0, g.userData.lod?.all ?? Infinity);
export function limitDraws(m) {
  m.onBeforeShadow = (r, ob, c, sc, g) => { const L = level(m, c, g, true); L ? g.setDrawRange(L.farAt, L.far) : g.setDrawRange(0, g.userData.shadowCount); }; m.onAfterShadow = (r, ob, c, sc, g) => all(r, ob, c, g);
  m.onBeforeRender = (r, s, c, g) => { const L = level(m, c, g); if (L) g.setDrawRange(L.midAt, L.mid); }; m.onAfterRender = all;
}
export function limitInk(o, m = o) { o.onBeforeRender = (r, s, c, g) => { const L = level(m, c, g); L ? g.setDrawRange(L.inkAt ?? L.midAt, L.midInk) : g.setDrawRange(0, g.userData.inkCount); }; o.onAfterRender = all; }
const cache = new Map(), LIMIT = 36;
/** colours as drawn: keeps silhouettes and faces legible for every combination */
const legible = (l) => { const skin = skinTone(l.skin); return { ...l, skin, hair: { ...l.hair, color: apart(l.hair.color, skin, isDark(skin) ? -0.5 : -0.24) }, outfit: { ...l.outfit, colors: l.outfit.colors.map((c) => apart(c, skin)) } }; };
/** the bare shape of a look: every part in one builder, nothing painted into textures yet */
export function sculpt(look, hd, cloth) {
  const d = dims(look.body, look.seed), b = new SkinBuilder(), kit = new BodyKit(b, d, look, cloth), head = new HeadKit(b, d, look, kit), em = eyeMetrics(d.body, traits(look)); head.eyeX = em.x; head.eyeY = em.y; b.detail = hd ? 1 : 0;
  d.wide = look.hair.style === 'pigtails' ? 1 : 0; const parts = {}; let n0 = 0; const mark = (k) => { parts[k] = b.count - n0; n0 = b.count; };
  kit.neck(); OUTFITS[look.outfit.style](kit, look.outfit.colors); mark('outfit'); kit.own ??= b.n; bags(kit, look); mark('bags'); head.head(); mark('head'); head.prepareHat(); head.hair(); mark('hair'); head.beard(); head.glasses(); head.hats(); mark('extras');
  if (look.accessories.includes('scarf')) kit.scarf(look.outfit.colors[2], look.outfit.colors[1]); kit.dyn[B.sway] = { at: [0, d.hipY + 0.02, 0], tail: [0, -0.32, 0], k: 34, drag: 5, max: 0.45 }; return { d, b, kit, parts };
}
function buildModel(look0, hd) {
  const look = legible(look0), key = (hd ? 'hd' : '') + JSON.stringify(look); let e = cache.get(key); if (e) { cache.delete(key); cache.set(key, e); e.refs++; return e; }
  const size = hd ? 1024 : quality.texSize >= 1024 ? 512 : 256, cloth = new Cloth(size, look.seed), { d, b, kit, parts } = sculpt(look, hd, cloth);
  const geo = b.build(); geo.userData.bands = b.bands.map((q) => ({ kind: q.kind, from: q.from, to: q.to, on: q.S.map((k) => [k[0], k[1], k[2]]) })); if (!hd) { addLevels(geo, b.loose); geo.userData.loose = b.loose; } geo.userData.shared = true; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, d.H * 0.5, 0), d.H * 0.95); if (geo.userData.sit) geo.userData.sit.boundingSphere = geo.boundingSphere; const tex = cloth.texture();
  e = { key, geo, hull: hull(geo, kit.own, d), tex, d, dyn: kit.dyn, refs: 1, tris: b.count, parts: { ...parts, bands: b.bands.length, shadow: b.tiers[0].length / 3, ink: geo.userData.inkCount / 3, ...(geo.userData.lod ? { midMain: geo.userData.lod.mid / 3, midInk: geo.userData.lod.midInk / 3, midShadow: geo.userData.lod.far / 3 } : {}) } }; cache.set(key, e);
  for (const [k, v] of cache) { if (cache.size <= LIMIT) break; if (v.refs <= 0) { v.geo.userData.sit?.dispose(); v.geo.dispose(); v.tex.dispose(); cache.delete(k); } } return e;
}
const MOVES = { walk: 1, run: 1.875, carryWalk: 1 }; // clips that share one stride
const v1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
const ANIM_FACE = { sad: 'sad', angry: 'angry', cheer: 'joy', sleep: 'sleepy', wave: 'happy', dance: 'joy' };
let uid = 0, redraws = 0, frame = -1;

export function createCharacter(lookIn, { hd = false } = {}) {
  const root = new THREE.Group(), rnd = rng((lookIn?.seed ?? 1) * 31 + ++uid), anchor = new THREE.Group(), tools = new Tools(root); root.name = 'character'; root.add(anchor);
  let look, model, rig, K, face, mesh, mat, ink, from = new Float32Array(P.N), last = new Float32Array(P.N), first = true;
  const S = { anim: 'idle', base: 'idle', t: rnd() * 20, speed: 1, loop: true, onEnd: null, fade: 1, dur: 0.25, expr: 'neutral', held: null, mode: 'hand', hw: 0, look: null, gx: 0, gy: 0, blinkT: 1 + rnd() * 3, blink: 0, talk: 0, sac: 0, sx: 0, sy: 0, time: rnd() * 100, seat: 0.45, table: 0.72, counter: 0.95, vx: 0, vz: 0, tx: 0, tz: 0, px: 0, pz: 0, sq: 0, vT: 2 + rnd() * 6, iv: Math.floor(rnd() * 8), legs: false, dr: 0, gv: 0, rx: 0, rz: 0, nod: 0.13 };
  function build(l) {
    look = normalizeLook(l); const old = model; model = buildModel(look, hd); if (mesh) { freeMix(); mesh.removeFromParent(); mat.dispose(); face.dispose(); old.refs--; rig.skeleton.dispose(); }
    rig = new Rig(model.d, model.dyn); rig.hull = model.hull; K = new Poser(model.d); K.wrap = look.outfit.style === 'poncho'; face = new Face(legible(look), look.body, hd ? 512 : quality.texSize >= 1024 ? 256 : 192); mat = decalMaterial(model.tex, face.tex, 'character', isDark(look.skin) ? { rim: 0.5, skin: skinTone(look.skin) } : { skin: skinTone(look.skin) }); mat.userData.decal.uSkinLift.value = isDark(look.skin) ? 1 : 0;
    mesh = new THREE.SkinnedMesh(model.geo, mat); mesh.add(rig.bones[0]); mesh.updateMatrixWorld(true); mesh.bind(rig.skeleton, new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = model.geo.boundingSphere.clone(); mesh.name = 'character-mesh'; limitDraws(mesh); const o = ink = addOutline(mesh, { width: 0.95, color: 0x2b1822 }); if (o) { o.boundingSphere = mesh.boundingSphere; limitInk(o, mesh); } root.add(mesh); root.userData.height = model.d.H; root.userData.tris = model.tris; root.userData.parts = model.parts; first = true;
  }
  /** steps match the ground really covered when the owner moves the root; on the spot (menus, tests) the requested speed counts */
  function stride(dt, k) {
    root.updateWorldMatrix(true, false); const e = root.matrixWorld.elements, x = e[12], z = e[14], l = Math.hypot(e[8], e[10]) || 1; let gd = ((x - S.rx) * e[8] + (z - S.rz) * e[10]) / l; if (Math.abs(gd) > 0.7) gd = S.gv = 0; if (dt > 0) S.gv = damp(S.gv, gd / dt, 10, dt); S.rx = x; S.rz = z;
    if (!k) { K.G.stop(); return; } const v = K.v * k, q = S.gv / v; K.G.step(model.d, dt, q > 0.6 && q < 1.6 ? S.gv : v, k > 1, S.gv > 0.2 ? gd : undefined);
  }
  /** the cloth over the legs settles into its seated shape while the body sits down, and back again: between the two a private copy of the positions is blended */
  let mix = null; const freeMix = () => { if (!mix) return; for (const k in mix.attributes) if (k !== 'position') mix.deleteAttribute(k); mix.setIndex(null); mix.dispose(); mix = null; };
  function drape(dt) {
    const A = model.geo; coarser(mesh, A); if (mix && mix.index !== A.index) mix.setIndex(A.index); const Z = A.userData.sit, want = Z && /^sit|^sleep/.test(S.anim) ? 1 : 0; S.dr = first ? want : want ? Math.min(1, S.dr + dt / 0.4) : Math.max(0, S.dr - dt / 0.4);
    let g = S.dr >= 1 ? Z : A; if (Z && S.dr > 0 && S.dr < 1) {
      if (!mix) { mix = new THREE.BufferGeometry(); for (const k in A.attributes) mix.setAttribute(k, k === 'position' ? new THREE.BufferAttribute(new Float32Array(A.attributes.position.array.length), 3).setUsage(THREE.DynamicDrawUsage) : A.attributes[k]); mix.setIndex(A.index); mix.userData = { shadowCount: A.userData.shadowCount, inkCount: A.userData.inkCount, lod: A.userData.lod }; mix.setDrawRange(0, A.drawRange.count); mix.boundingSphere = A.boundingSphere; }
      const k = S.dr * S.dr * (3 - 2 * S.dr), a = A.attributes.position.array, b = Z.attributes.position.array, o = mix.attributes.position; for (let i = 0; i < a.length; i++) o.array[i] = a[i] + (b[i] - a[i]) * k; o.needsUpdate = true; g = mix;
    }
    if (mesh.geometry !== g) { mesh.geometry = g; if (ink) ink.geometry = g; }
  }
  build(lookIn);
  const api = {
    root, get look() { return look; }, get height() { return model.d.H; }, get anim() { return S.anim; }, get rig() { return rig; },
    /** opts: speed (1 = 1.6 m/s walk, 3 m/s run), loop, onEnd, seat (m), table (m), counter (m), variant (0-7: one standing pose of idle) */
    setAnim(name, o = {}) {
      if (!CLIPS[name]) name = 'idle'; if (o.speed !== undefined) S.speed = o.speed; if (o.seat !== undefined) S.seat = o.seat; if (o.table !== undefined) S.table = o.table; if (o.counter !== undefined) S.counter = o.counter; if (o.variant !== undefined) { S.iv = o.variant; S.vT = 6 + rnd() * 9; }
      const one = ONESHOT[name]; if (name === S.anim && !(one && (o.onEnd || o.loop === false || S.t > one))) return api; const same = MOVES[name] && MOVES[S.anim];
      from.set(last); S.fade = first ? 1 : 0; S.legs = same && S.fade >= 1; S.dur = same ? 0.22 : name.startsWith('sit') !== S.anim.startsWith('sit') || name === 'sleep' ? 0.42 : one ? 0.2 : ONESHOT[S.anim] ? 0.38 : 0.26; if (!one) S.base = name; S.anim = name; if (!same) S.t = one ? 0 : rnd() * 3; S.loop = o.loop ?? !one; S.onEnd = o.onEnd || null; return api;
    },
    setFace(x) { S.expr = x || 'neutral'; return api; },
    setHeld(obj, mode = 'hand') { if (S.held && S.held !== obj) anchor.remove(S.held); S.held = obj || null; if (obj) { anchor.add(obj); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); S.mode = mode; } return api; },
    lookAt(p) { S.look = p ? (S.look || new THREE.Vector3()).copy(p) : null; return api; },
    setLook(l) { build(l); return api; },
    update(dt) {
      if (dt > 0.1) dt = 0.1; const d = model.d, one = ONESHOT[S.anim]; S.time += dt; const moving = MOVES[S.anim]; S.t += dt * (moving ? 1 : S.speed || 1);
      if (one && S.t >= one) { if (S.loop) { S.t %= one; from.set(last); S.fade = 0; S.dur = 0.16; S.legs = false; } else { const cb = S.onEnd, b = S.base; S.onEnd = null; api.setAnim(b); cb?.(); } }
      K.v = 1.6 * Math.max(0.2, S.speed || 1); K.seat = S.seat; K.table = S.table; K.counter = S.counter; K.time = S.time; if (S.anim === 'idle' && (S.vT -= dt) < 0) { S.vT = 6 + rnd() * 9; from.set(last); S.fade = 0; S.legs = false; S.dur = 0.5; S.iv = Math.floor(rnd() * 8); } K.iv = S.held ? 0 : S.iv; K.mir = S.iv & 1; K.sitY = 0; stride(dt, moving); drape(dt); K.tip = K.push = K.lift = K.chew = 0; CLIPS[S.anim](K, S.t); const p = K.p;
      if (d.stoop && S.anim !== 'sleep') { const k = d.stoop * (S.anim.startsWith('sit') ? 0.6 : 1); p[P.spine] += k * 0.55; p[P.chest] += k * 0.75; p[P.head] -= k * 0.9; }
      if (d.belly > 0.05) { p[P.spine] -= 0.05; }
      S.hw = damp(S.hw, S.held && !S.anim.startsWith('sitD') && S.anim !== 'cheer' ? 1 : 0, 9, dt); if (S.hw > 0.01 && S.held) trayArms(K, S.t, S.hw, S.mode);
      if (S.fade < 1) { S.fade = Math.min(1, S.fade + dt / S.dur); const k = S.fade * S.fade * (3 - 2 * S.fade); for (let i = 0, n = S.legs ? P.legL : P.N; i < n; i++) p[i] = lerp(from[i], p[i], k); } last.set(p); first = false;
      // look-at: eyes lead, head follows, clamped to a natural cone
      let ty = 0, tp = 0; if (S.look) { root.updateWorldMatrix(true, false); v1.copy(S.look); root.worldToLocal(v1); const hy = d.headC + p[1], r = Math.hypot(v1.x, v1.z); let a = Math.atan2(v1.x, v1.z); if (Math.abs(a) > 2.3) a = 0; ty = clamp(a, -1.15, 1.15); tp = clamp(-Math.atan2(v1.y - hy, r), -0.45, 0.6); }
      rig.look.y = damp(rig.look.y, ty * 0.85, 6, dt); rig.look.x = damp(rig.look.x, tp * 0.8, 6, dt); if ((S.sac -= dt) < 0) { S.sac = 0.8 + rnd() * 2.6; S.sx = rnd() < 0.45 ? 0 : (rnd() - 0.5) * 1.3; S.sy = rnd() < 0.7 ? 0 : (rnd() - 0.5) * 0.8; }
      const down = S.anim === 'sitRead' || S.anim === 'chop' || S.anim === 'knead' || S.anim === 'brew' || S.anim === 'wipe' || S.anim === 'water' ? -0.75 : 0; S.gx = damp(S.gx, S.look ? clamp((ty - rig.look.y) * 3 + S.sx * 0.15, -1, 1) : S.sx, 22, dt); S.gy = damp(S.gy, S.look ? clamp(-(tp - rig.look.x) * 3, -1, 1) : down || S.sy, 22, dt);
      if ((S.blinkT -= dt) < 0) { S.blink += dt / 0.17; if (S.blink >= 1) { S.blink = 0; S.blinkT = rnd() < 0.15 ? 0.12 : 1.8 + rnd() * 3.6; } } const talking = S.anim === 'talk' || S.anim === 'sitTalk', tt = S.time; S.talk = talking ? clamp(Math.abs(Math.sin(tt * 9.3)) * (0.6 + 0.4 * Math.sin(tt * 3.7)) * (Math.sin(tt * 1.7) > -0.55 ? 1 : 0)) : K.chew ? 0 : 0;
      S.nod = damp(S.nod, /^(sleep|sad|sitRead)$/.test(S.anim) ? 0 : 0.13, 8, dt); p[P.head] -= S.nod; const expr = S.anim === 'sleep' ? 'sleepy' : S.expr === 'neutral' && ANIM_FACE[S.anim] ? ANIM_FACE[S.anim] : S.expr, bl = S.anim === 'sleep' ? 1 : S.anim === 'sitDrink' && K.tip > 0.4 ? 1 : Math.sin(Math.min(1, S.blink) * Math.PI);
      const now = Math.floor(performance.now() / 8); if (now !== frame) { frame = now; redraws = 0; } if (redraws < 4 && face.draw({ expr, blink: bl, gx: S.gx, gy: S.gy, talk: S.talk })) redraws++;
      rig.sitK = S.dr; rig.solve(p, dt); root.updateWorldMatrix(true, false); rig.spring(root, dt); const tn = S.held && (S.anim === 'sitDrink' || S.anim === 'sitEat') ? null : TOOL[S.anim] || null; tools.show(S.fade > 0.4 || !tn ? tn : tools.cur); tools.update(rig, K, dt);
      if (S.held) { const [l, r] = rig.handW; if (S.mode === 'hand') { v1.set(0.045 * d.hand / 0.15, 0, 0).applyQuaternion(rig.q[B.handR]); anchor.position.copy(r).add(v1); anchor.position.y -= 0.035; } else { anchor.position.copy(l).add(r).multiplyScalar(0.5); anchor.position.y += S.mode === 'tray' ? 0.028 : -0.06; anchor.position.z += S.mode === 'tray' ? 0.03 : 0.02; }
        // liquid-safe levelling: only a hint of lag tilt from acceleration
        if (dt > 0) { v1.setFromMatrixPosition(root.matrixWorld); const vx = (v1.x - S.px) / dt, vz = (v1.z - S.pz) / dt; S.px = v1.x; S.pz = v1.z; if (Math.abs(vx) < 8 && Math.abs(vz) < 8) { const ax = clamp((vx - S.vx) * 0.012, -0.09, 0.09), az = clamp((vz - S.vz) * 0.012, -0.09, 0.09); S.vx = vx; S.vz = vz; S.tx = damp(S.tx, az, 5, dt); S.tz = damp(S.tz, -ax, 5, dt); } } const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y); anchor.quaternion.setFromEuler(e1.set(S.tx * c + S.tz * s * -1, 0, S.tz * c + S.tx * s)); }
    },
    dispose() { freeMix(); root.removeFromParent(); mat.dispose(); face.dispose(); rig.skeleton.dispose(); model.refs--; },
  };
  void q1; api.update(0); return api;
}
