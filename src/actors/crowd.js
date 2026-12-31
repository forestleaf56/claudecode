// Everyone on the lightest tier in three draws: clothes, skin and hair. People, animals and what they hold are copied into shared buffers,
// one row of a texture carries each one's joints, dyes and skin, and the shaders of ./materials.js are kept as they are.
import * as THREE from 'three';
import { outfitMaterial, skinMaterial, hairMaterial } from './materials.js';
import { Pieces, attach } from '../world/smooth/runs.js';
const W = 256, ROWS = 48, JOINTS = 82, KINDS = ['outfit', 'skin', 'hair'], SIZES = { position: 3, normal: 4, uv: 2, _tint: 4, _mat: 4, aJ: 4, aW: 4 }, DIR = './assets/actors/tex/';
const HEAD = /* glsl */`attribute vec4 aJ, aW; uniform highp sampler2D uCrowd; flat varying vec4 vCol; flat varying vec2 vWho; vec4 uDye, uDye2;\n`;
const BONES = /* glsl */`int cRow = int(aW.w * 255.0 + 0.5), cAt = aJ.w > 254.5 ? 248 : 252; uDye = texelFetch(uCrowd, ivec2(cAt, cRow), 0); uDye2 = texelFetch(uCrowd, ivec2(cAt + 1, cRow), 0); vCol = texelFetch(uCrowd, ivec2(cAt + 2, cRow), 0); vWho = texelFetch(uCrowd, ivec2(cAt + 3, cRow), 0).xy;
  ivec4 cJ = ivec4(aJ + 0.5) * 3; vec4 cW = vec4(aW.xyz, max(0.0, 1.0 - aW.x - aW.y - aW.z)), cR0, cR1, cR2; if (cAt == 248) { cW = vec4(1.0, 0.0, 0.0, 0.0); cJ.w = 0; }
  #define CROW(k) (texelFetch(uCrowd, ivec2(cJ.x + k, cRow), 0) * cW.x + texelFetch(uCrowd, ivec2(cJ.y + k, cRow), 0) * cW.y + texelFetch(uCrowd, ivec2(cJ.z + k, cRow), 0) * cW.z + texelFetch(uCrowd, ivec2(cJ.w + k, cRow), 0) * cW.w)
  cR0 = CROW(0); cR1 = CROW(1); cR2 = CROW(2);\n`;
const must = (s, from, to) => { if (!s.includes(from)) throw new Error('crowd shader: no ' + from); return s.replaceAll(from, to); };
async function layers(canvas, names, prefix, srgb) { // one picture per kind of skin, stacked
  const n = 1024, t = new THREE.DataArrayTexture(null, n, n, names.length); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.generateMipmaps = true;
  const fill = async () => {
    const data = new Uint8Array(n * n * 4 * names.length), cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d', { willReadFrequently: true });
    for (const [i, k] of names.entries()) { const r = await fetch(`${DIR}${prefix}_${k}.webp`); if (!r.ok) throw new Error(`${prefix}_${k}: ${r.status}`); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); g.drawImage(b, 0, 0, n, n); b.close(); data.set(g.getImageData(0, 0, n, n).data, i * n * n * 4); await new Promise(f => setTimeout(f)); }
    t.image.data = data; t.source.dataReady = true; t.needsUpdate = true;
  };
  // The 25 MB are let go once the phone's graphics hold them, and read again should it lose them.
  t.onUpdate = () => { if (t.source.dataReady) { t.image.data = null; t.source.dataReady = false; } }; canvas.addEventListener('webglcontextlost', () => { fill().catch(e => console.warn('[crowd]', e.message)); }); await fill(); return t;
}
// Shared buffers of one kind: each body owns a stretch of vertices and triangles, given back when it leaves.
class Pool {
  constructor(mat, name) { this.nv = 0; this.ni = 0; this.used = []; this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); Object.assign(this.mesh, { name, frustumCulled: false, matrixAutoUpdate: false, matrixWorldAutoUpdate: false, receiveShadow: true, visible: false, renderOrder: -9 }); this.P = new Pieces([], 0); }
  room(size, key, top) { let at = 0; for (const u of this.used) { const a = u[key], n = key === 'v0' ? u.nv : u.count; if (a - at >= size) return at; at = a + n; } return at + size <= top ? at : -1; }
  take(nv, ni) {
    this.used.sort((a, b) => a.v0 - b.v0); const v0 = this.room(nv, 'v0', this.nv); this.used.sort((a, b) => a.start - b.start); const i0 = this.room(ni, 'start', this.ni); if (v0 >= 0 && i0 >= 0) return [v0, i0];
    this.grow(Math.max(this.nv * 1.4, this.nv + nv * 6) | 0, Math.max(this.ni * 1.4, this.ni + ni * 6) | 0); return this.take(nv, ni);
  }
  grow(nv, ni) {
    const old = this.mesh.geometry, g = new THREE.BufferGeometry(); for (const k in SIZES) { const T = k === 'position' || k === 'uv' ? Float32Array : k === 'normal' ? Int8Array : Uint8Array, a = new T(nv * SIZES[k]); if (this.nv) a.set(old.attributes[k].array); g.setAttribute(k, new THREE.BufferAttribute(a, SIZES[k], k === 'normal' || k === '_tint' || k === 'aW')); }
    const ix = new Uint32Array(ni); if (this.ni) ix.set(old.index.array); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(); old.dispose(); this.mesh.geometry = g; this.nv = nv; this.ni = ni; this.mesh.onAfterRender = attach(this.mesh, this.P);
  }
  add(body, parts) { // parts: [{ mesh, joint of each of its bones, or one joint for all }]
    let nv = 0, ni = 0; for (const p of parts) { const g = p.mesh.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } if (!nv) return;
    const [v0, i0] = this.take(nv, ni), G = this.mesh.geometry, A = G.attributes, e = { body, v0, nv, start: i0, count: ni }; let b = v0, k = i0;
    for (const { mesh, joints, own } of parts) {
      const a = mesh.geometry.attributes, n = a.position.count, ix = mesh.geometry.index, T = a._tint, M = a._mat, raw = x => x.normalized ? 255 : 1;
      for (let i = 0; i < n; i++) {
        const o = b + i; for (let c = 0; c < 3; c++) { A.position.array[o * 3 + c] = a.position.getComponent(i, c); A.normal.array[o * 4 + c] = Math.round(a.normal.getComponent(i, c) * 127); } A.uv.array[o * 2] = a.uv.getX(i); A.uv.array[o * 2 + 1] = a.uv.getY(i);
        for (let c = 0; c < 4; c++) { A._tint.array[o * 4 + c] = T.itemSize > c ? Math.round(T.getComponent(i, c) * 255) : 255; A._mat.array[o * 4 + c] = Math.round(M.getComponent(i, c) * raw(M)); }
        const J = A.aJ.array, w = A.aW.array; if (own) { J[o * 4] = joints; J[o * 4 + 1] = J[o * 4 + 2] = 0; J[o * 4 + 3] = 255; w[o * 4] = 255; w[o * 4 + 1] = w[o * 4 + 2] = 0; }
        else { let sum = 0; for (let c = 0; c < 4; c++) sum += a.skinWeight.getComponent(i, c); for (let c = 0; c < 4; c++) { J[o * 4 + c] = joints[a.skinIndex.getComponent(i, c)]; if (c < 3) w[o * 4 + c] = Math.round(a.skinWeight.getComponent(i, c) / (sum || 1) * 255); } } w[o * 4 + 3] = body.row;
      }
      const m = ix ? ix.count : n, I = G.index.array; for (let i = 0; i < m; i++) I[k + i] = b + (ix ? ix.getX(i) : i); k += m; b += n;
    }
    for (const x in SIZES) { A[x].addUpdateRange(v0 * SIZES[x], nv * SIZES[x]); A[x].needsUpdate = true; } G.index.addUpdateRange(i0, ni); G.index.needsUpdate = true; this.used.push(e); this.used.sort((p, q) => p.start - q.start); this.P.resize(this.used);
  }
  drop(body) { const i = this.used.findIndex(e => e.body === body); if (i >= 0) { this.used.splice(i, 1); this.P.resize(this.used); } }
}
export async function createCrowd(ctx, A) {
  const skins = ['tan_f', 'fair_f', 'fair_m', 'old_f', 'old_m', 'dark_m'], data = new Float32Array(W * ROWS * 4), tex = new THREE.DataTexture(data, W, ROWS, THREE.RGBAFormat, THREE.FloatType), [map, nor] = [await layers(ctx.renderer.domElement, skins, 'skin', true), await layers(ctx.renderer.domElement, skins, 'skinn', false)]; tex.needsUpdate = true;
  const joined = (m, fix) => {
    const inner = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { inner(s, r); s.uniforms.uCrowd = { value: tex }; let v = s.vertexShader; if (v.includes('uniform vec4 uDye, uDye2;')) v = v.replace('uniform vec4 uDye, uDye2;', '');
      v = must(v, '#include <skinbase_vertex>', BONES); v = must(v, '#include <skinnormal_vertex>', 'objectNormal = vec3(dot(cR0.xyz, objectNormal), dot(cR1.xyz, objectNormal), dot(cR2.xyz, objectNormal));'); v = must(v, '#include <skinning_vertex>', 'transformed = vec3(dot(cR0, vec4(transformed, 1.0)), dot(cR1, vec4(transformed, 1.0)), dot(cR2, vec4(transformed, 1.0)));');
      s.vertexShader = HEAD + v; s.fragmentShader = 'flat varying vec4 vCol; flat varying vec2 vWho;\n' + fix(s.fragmentShader, s); }; m.customProgramCacheKey = () => key + '-crowd'; return m;
  };
  const mats = {
    outfit: joined(outfitMaterial(A, { side: THREE.DoubleSide, folk: true }), f => must(must(must(f, 'uniform float uMud, ', 'uniform float '), 'uMud', 'vCol.a'), 'vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vCol.rgb, opacity );')),
    skin: joined(skinMaterial(A, null, nor, { oil: .5, tint: 0xc9c4bd, scatter: .5 }), (f, s) => { s.uniforms.uSkinMap = { value: map }; return 'uniform sampler2DArray uSkinMap;\n' + must(must(must(f, 'uniform sampler2D uSkinN;', 'uniform sampler2DArray uSkinN;'), 'texture2D(uSkinN, vU)', 'texture(uSkinN, vec3(vU, vWho.x))'), '#include <map_fragment>', 'diffuseColor *= texture(uSkinMap, vec3(vU, vWho.x));'); }),
    hair: joined(hairMaterial(A, { gloss: .8 }), f => must(must(f, 'uniform float uGloss, uFlash', 'uniform float uFlash'), 'uGloss', 'vWho.y')),
  };
  const group = new THREE.Group(), pools = Object.fromEntries(KINDS.map(k => [k, new Pool(mats[k], 'crowd-' + k)])), bodies = [], rows = Array.from({ length: ROWS }, (_, i) => i), frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), M = new THREE.Matrix4(), sphere = new THREE.Sphere(); group.name = 'crowd'; group.matrixAutoUpdate = false; for (const k of KINDS) group.add(pools[k].mesh); ctx.scene.add(group);
  let changed = true, dirty = false, sent = false; tex.onUpdate = () => { sent = true; }; ctx.renderer.domElement.addEventListener('webglcontextrestored', () => { sent = false; dirty = true; tex.image.height = ROWS; }); // the first upload makes room for every row, later ones carry only the rows in use. It happens when someone is first drawn, which may be long after they are switched on
  const param = (row, at, { dye, dye2, color = 1.45, mud = .8, skin = 0, gloss = .8, folk = true }) => { const c = Array.isArray(color) ? color : [color, color, color]; data.set([...(dye ?? [1, 1, 1]), dye ? .84 : 0, ...(dye2 ?? dye ?? [1, 1, 1]), folk ? 1 : 0, ...c, mud, skin, gloss, 0, 0], (row * W + at) * 4); };
  function enter(b) { // copies its meshes in
    const row = rows.shift(); if (row === undefined) return false; b.row = row; b.bones = []; b.rigid = []; const joint = new Map(), parts = { outfit: [], skin: [], hair: [] };
    for (const m of b.meshes) {
      if (m.isSkinnedMesh) { const g = m.geometry.attributes, used = new Set(); for (let i = 0; i < g.skinIndex.count; i++) for (let c = 0; c < 4; c++) if (g.skinWeight.getComponent(i, c) > 0) used.add(g.skinIndex.getComponent(i, c)); const joints = new Uint8Array(m.skeleton.bones.length); for (const j of used) { const bone = m.skeleton.bones[j]; if (!joint.has(bone)) { joint.set(bone, b.bones.length); b.bones.push({ bone, inv: m.skeleton.boneInverses[j] }); } joints[j] = joint.get(bone); } (parts[m.name] ?? parts.outfit).push({ mesh: m, joints }); }
      else b.rigid.push(m);
    }
    b.rigid.forEach((m, i) => parts.outfit.push({ mesh: m, joints: b.bones.length + i, own: true })); if (b.bones.length + b.rigid.length > JOINTS) console.error('[crowd] too many joints', b.bones.length);
    param(row, 252, { ...b.look, skin: Math.max(0, skins.indexOf(b.look.skin)) }); param(row, 248, {}); for (const k of KINDS) pools[k].add(b, parts[k]); b.fresh = true; changed = true; return true;
  }
  function leave(b) { if (b.row < 0) return; for (const k of KINDS) pools[k].drop(b); rows.push(b.row); rows.sort((x, y) => x - y); b.row = -1; changed = true; }
  const put = (o, e) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[o++] = e[c * 4 + r]; };
  // Room to spare round the view, so that nobody is missing at its edge.
  const inView = b => { sphere.center.copy(b.root.position); sphere.center.y += b.radius * .45; sphere.radius = b.radius; return frustum.intersectsSphere(sphere); };
  const crowd = {
    /** root: the rig, kept out of the scene; extra: things standing beside it. look: { dye, dye2, color, mud, skin, gloss }. */
    add(root, look, radius = 2.3, extra = []) { const meshes = []; for (const r of [root, ...extra]) r.traverse(o => { if (o.isMesh) meshes.push(o); }); const b = { root, extra, look, radius, meshes, row: -1, on: false, seen: true, fresh: true, far: 0 }; bodies.push(b); return b; },
    remove(b) { leave(b); const i = bodies.indexOf(b); if (i >= 0) bodies.splice(i, 1); },
    show(b, on) { if (b.on !== on) { b.on = on; changed = true; if (on && b.row < 0) enter(b); } },
    /** Takes over the pose the rig is in now. */
    pose(b) {
      if (b.row < 0) return; b.root.updateMatrixWorld(true); for (const x of b.extra) x.updateMatrixWorld(true); let o = b.row * W * 4; for (const { bone, inv } of b.bones) { M.multiplyMatrices(bone.matrixWorld, inv); put(o, M.elements); o += 12; } for (const m of b.rigid) { put(o, m.matrixWorld.elements); o += 12; } b.fresh = false; dirty = true;
    },
    cull() {
      const c = ctx.camera; frustum.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); let top = -1; for (const b of bodies) { if (!b.on) { if (b.row >= 0 && ++b.far > 600) leave(b); continue; } b.far = 0; if (b.row < 0) continue; if (b.fresh) crowd.pose(b); const s = inView(b); if (s !== b.seen) { b.seen = s; changed = true; } if (b.row > top) top = b.row; }
      if (changed) { changed = false; for (const k of KINDS) { const p = pools[k]; p.mesh.visible = p.P.runs(e => e.body.on && e.body.seen) > 0; if (p.mesh.visible) p.mesh.userData.first(); } }
      if (dirty && top >= 0) { dirty = false; if (sent) tex.image.height = Math.max(top + 1, 1); tex.needsUpdate = true; }
    },
    bodies, group,
  };
  const before = ctx.scene.onBeforeRender; ctx.scene.onBeforeRender = function (...a) { before.apply(this, a); crowd.cull(); }; return crowd;
}
