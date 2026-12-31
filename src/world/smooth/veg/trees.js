// Trees: two or three mesh LODs near the camera, impostor chunks for everything else, and cheap stand-ins for shadows.
import * as THREE from 'three';
import { InstanceSet, Cells } from './scatter.js';
import { vegMaterial, impostorMaterial } from './shader.js';
import { TREES } from './catalog.js';
import info from './impostors.json';
import { Pieces, attach } from '../runs.js';
// Phones have an atlas of their own with tighter frames (tools/veg-impostor.mjs).
const frameOf = (f, low) => low ? [block(f), f.hl, f.cy, f.wl] : [block(f), f.h, f.cy, f.w];
const block = f => f.x / 678 + f.y / 128 * 4 + (f.fh < 200 ? 64 : 0);
export async function createTrees(ctx, parts, tex, list, Q) {
  const lacks = TREES.filter(t => !info[t] || [2].some(g => !parts[`${t}_${g}`])); if (lacks.length) { console.warn('vegetation: no geometry for', lacks.join()); const spare = TREES.find(t => !lacks.includes(t)); for (const o of list) if (lacks.includes(o.t)) o.t = spare; }
  if (Q.low) Q.band = .8; // no temporal filter here to hide a dithered change of detail, so it is kept short
  const group = new THREE.Group(), low = Q.low, V4 = (a, b, c, d) => new THREE.Vector4(a, b, c, d), pre = Q.lods.map((l, i) => ({ d: l, fade: V4(i ? Q.lods[i - 1] - Q.band : -2, i ? Q.lods[i - 1] : -1, l - Q.band, l) }));
  const [firD, firN, leafD, leafN, birchD, birchN, barkD, barkN, impD, impN] = await Promise.all([tex('fir_d', 1), tex('fir_n'), tex('leaf_d', 1), tex('leaf_n'), tex('birch_d', 1, 1), tex('birch_n', 0, 1), tex('bark_d', 1, 1), tex('bark_n', 0, 1), tex('imp_d', 1), tex('imp_n')]);
  const cache = new Map(), mat = (m, lod) => { const k = m + lod; if (cache.has(k)) return cache.get(k); const fade = pre[lod].fade; let r;
    if (m === 'fir') r = vegMaterial('leaf', { map: firD, nrm: firN, fade, amp: [.0011, .16, .012], trans: [.36, .42, .2], tint: [.92, .94, .92], cover: 0, normalScale: .7, autumn: .3 });
    else if (m === 'leaf') r = vegMaterial('leaf', { map: leafD, nrm: leafN, fade, amp: [.0015, .30, .035], trans: [.42, .50, .20], tint: [.60, .66, .54], cover: 0, normalScale: .8 });
    else if (m === 'birch') r = vegMaterial('wood', { map: birchD, nrm: birchN, limb: 1, fade, amp: [.0015, .30, 0], normalScale: .9 }); else if (m === 'bark') r = vegMaterial('wood', { map: barkD, nrm: barkN, fade, amp: [.0015, .30, 0] });
    else r = vegMaterial('wood', { map: barkD, nrm: barkN, bark: barkD, barkN, fade, amp: [.0011, .16, 0], normalScale: 1.4, tint: [1.45, 1.36, 1.25] }); cache.set(k, r); return r; };
  // Uniform buffers differ per LOD, so each LOD needs its own material instance; programs are shared.
  const sets = {}, build = (t, g, m, cap) => { const p = parts[`${t}_${g}`], s = new InstanceSet(p[0].geo, m(p[0].mat), cap); group.add(s.mesh); for (const q of p.slice(1)) group.add(s.share(q.geo, m(q.mat))); return s; };
  for (const t of TREES) { if (lacks.includes(t)) continue;
    sets[t] = Q.lods.map((_, i) => build(t, Q.geo[i], m => mat(m, i), Q.caps[i]));
  }
  const cells = new Cells(24, list, () => 9), S = Q.shadowR;
  // Impostors: every tree in one still mesh, laid out by neighbourhood. The parts in sight go out in one submission, nearest first, and collapse
  // by themselves where the mesh LODs take over.
  const last = Q.lods.at(-1), fade = V4(last - Q.band, last, 0, 0), im = impostorMaterial({ map: impD, nrm: impN, fade, low }), quad = new THREE.PlaneGeometry(2, 2), C = 128, chunks = new Map(), frames = Object.fromEntries(Object.entries(info).map(([k, f]) => [k, new Float32Array(frameOf(f, low))]));
  for (const o of list) { const k = Math.floor(o.x / C) * 64 + Math.floor(o.z / C); let c = chunks.get(k); if (!c) chunks.set(k, c = []); c.push(o); }
  const N = list.length, pos = new Int8Array(N * 16), nor = new Int8Array(N * 16), uvs = new Uint8Array(N * 16), iA = new Float32Array(N * 16), iB = new Float32Array(N * 16), iD = new Float32Array(N * 16), idx = new Uint32Array(N * 6), entries = []; let at = 0;
  for (const items of chunks.values()) {
    const box = new THREE.Box3(), v = new THREE.Vector3(), e = { items, start: at * 6, count: items.length * 6, first: at, d: 0 };
    for (const o of items) { for (let q = 0; q < 4; q++) { const i = (at * 4 + q) * 4, p = quad.attributes; pos[i] = p.position.getX(q); pos[i + 1] = p.position.getY(q); nor[i + 2] = 127; uvs[i] = p.uv.getX(q) * 255; uvs[i + 1] = p.uv.getY(q) * 255; iA.set([o.x, o.y, o.z, o.s], i); iB.set([o.cos, o.sin, o.tint, o.seed], i); iD.set(frames[o.t], i); } for (let q = 0; q < 6; q++) idx[at * 6 + q] = at * 4 + quad.index.array[q]; box.expandByPoint(v.set(o.x, o.y, o.z)); at++; }
    box.expandByScalar(9); box.max.y += 14; e.sphere = box.getBoundingSphere(new THREE.Sphere()); entries.push(e);
  }
  const far = new THREE.Mesh(new THREE.BufferGeometry(), im), P = new Pieces(entries, 0), order = [...entries], fr = new THREE.Frustum(), pv = new THREE.Matrix4(); { const g = far.geometry, A = (k, a, n, z) => g.setAttribute(k, new THREE.BufferAttribute(a, n, z)); A('position', pos, 4); A('normal', nor, 4, true); A('uv', uvs, 4, true); A('iA', iA, 4); A('iB', iB, 4); A('iD', iD, 4); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(); }
  far.name = 'far-trees'; far.frustumCulled = false; far.receiveShadow = false; far.onAfterRender = attach(far, P); group.add(far);
  const nearFirst = (a, b) => a.d - b.d, before = ctx.scene.onBeforeRender; ctx.scene.onBeforeRender = function (...q) {
    before.apply(this, q); const cam = ctx.camera, e = cam.matrixWorld.elements; fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let n = 0, sum = 0; for (const c of order) c.d = Math.hypot(c.sphere.center.x - e[12], c.sphere.center.z - e[14]); order.sort(nearFirst);
    for (const c of order) if (c.count && fr.intersectsSphere(c.sphere)) { P.starts[n] = c.start * 4; P.counts[n++] = c.count; sum += c.count; } P.n = n; P.indices = sum; far.visible = n > 0; far.userData.first();
  };
  // Phones: one compact draw of sun-facing cards for the trees nearby, in place of whole chunks.
  let sq = null; const SQ = 92; if (low) { const cap = 1400, g = new THREE.InstancedBufferGeometry(), at = ['iA', 'iB', 'iD'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.index = quad.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, quad.attributes[k]);
    g.instanceCount = 0; const m = new THREE.Mesh(g, im); m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = true; m.customDepthMaterial = im.userData.depth; sq = { g, at, n: 0, cap }; m.onBeforeShadow = (r, o, c, sc) => { g.instanceCount = sq.n; }; m.onAfterShadow = () => { g.instanceCount = 0; }; m.layers.mask = 1 << 24; /* seen by the sun alone */ group.add(m); }
  const pushQuad = o => { if (sq.n >= sq.cap) return; const i = sq.n++ * 4, [a, b, d] = sq.at; a.array[i] = o.x; a.array[i + 1] = o.y; a.array[i + 2] = o.z; a.array[i + 3] = o.s; b.array[i] = o.cos; b.array[i + 1] = o.sin; b.array[i + 2] = o.tint; b.array[i + 3] = o.seed; d.array.set(frames[o.t], i); };
  const all = Object.values(sets).flat();
  return { group, count: list.length, recleared() {
    let cut = false; for (const c of entries) { let k = 0; const n = c.items.length; c.items = c.items.filter((o, i) => { if (o.dead) return false; if (k !== i) for (const a of [iA, iB, iD]) a.copyWithin((c.first + k) * 16, (c.first + i) * 16, (c.first + i + 1) * 16); k++; return true; }); if (k !== n) { cut = true; c.count = k * 6; } } if (cut) for (const k of ['iA', 'iB', 'iD']) far.geometry.attributes[k].needsUpdate = true;
  }, refresh(eye, fr) {
    for (const s of all) s.n = 0; const sd = ctx.sun?.position, sl = sd ? Math.hypot(sd.x, sd.y, sd.z) || 1 : 1, sx = sd ? sd.x / sl : 0, sz = sd ? sd.z / sl : 0;
    if (sq) sq.n = 0; cells.each(eye, Math.max(last, S, sq ? SQ : 0) + 4, fr, (c, seen, d) => {
      if (!seen && d > (sq ? SQ : S)) return;
      for (const o of c.items) { if (o.dead) continue; const q = Math.hypot(o.x - eye.x, o.z - eye.z);
        if (seen) for (let i = 0; i < pre.length; i++) if (q < pre[i].d + 2 && (i === 0 || q > pre[i - 1].d - Q.band - 2)) sets[o.t][i].push(o);
        // Casters reach further towards the sun, where long shadows come from.
        const w = q - Math.max(0, ((o.x - eye.x) * sx + (o.z - eye.z) * sz)) * .5; if (sq && w < SQ) pushQuad(o); }
    });
    for (const s of all) s.flush(); if (sq) for (const a of sq.at) { a.clearUpdateRanges(); if (sq.n) { a.addUpdateRange(0, sq.n * 4); a.needsUpdate = true; } }
  } };
}
