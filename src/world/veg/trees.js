// Trees: two or three mesh LODs near the camera, impostor chunks for everything else, and cheap stand-ins for shadows.
import * as THREE from 'three';
import { InstanceSet, Cells } from './scatter.js';
import { vegMaterial, impostorMaterial } from './shader.js';
import { TREES } from './catalog.js';
import info from './impostors.json';
// Cascades smaller than this radius get real low-poly casters; wider ones get sun-facing impostor cards.
const NEAR = 18.5;
// Phones have an atlas of their own with tighter frames (tools/veg-impostor.mjs).
const frameOf = (f, low) => low ? [block(f), f.hl, f.cy, f.wl] : [block(f), f.h, f.cy, f.w];
const block = f => f.x / 678 + f.y / 128 * 4 + (f.fh < 200 ? 64 : 0);
export async function createTrees(ctx, parts, tex, list, Q) {
  const lacks = TREES.filter(t => !info[t] || [0, 1, 2].some(g => !parts[`${t}_${g}`])); if (lacks.length) { console.warn('vegetation: no geometry for', lacks.join()); const spare = TREES.find(t => !lacks.includes(t)); for (const o of list) if (lacks.includes(o.t)) o.t = spare; }
  if (Q.low) Q.band = .8; // no temporal filter here to hide a dithered change of detail, so it is kept short
  const group = new THREE.Group(), low = Q.low, V4 = (a, b, c, d) => new THREE.Vector4(a, b, c, d), pre = Q.lods.map((l, i) => ({ d: l, fade: V4(i ? Q.lods[i - 1] - Q.band : -2, i ? Q.lods[i - 1] : -1, l - Q.band, l) }));
  const [firD, firN, leafD, leafN, birchD, birchN, barkD, barkN, impD, impN] = await Promise.all([tex('fir_d', 1), tex('fir_n'), tex('leaf_d', 1), tex('leaf_n'), tex('birch_d', 1, 1), tex('birch_n', 0, 1), tex('bark_d', 1, 1), tex('bark_n', 0, 1), tex('imp_d', 1), tex('imp_n')]);
  const cache = new Map(), mat = (m, lod, sh) => { const k = m + lod + !!sh; if (cache.has(k)) return cache.get(k); const fade = sh ? V4(0, 0, 0, 0) : pre[lod].fade; let r;
    if (m === 'fir') r = vegMaterial('leaf', { map: firD, nrm: firN, fade, amp: [.0011, .13, .004], trans: [.42, .50, .24], tint: [.92, .98, .90], cover: 0, normalScale: .7, autumn: .3 });
    else if (m === 'leaf') r = vegMaterial('leaf', { map: leafD, nrm: leafN, fade, amp: [.0015, low ? .24 : .11, low ? .009 : .004], trans: [.60, .68, .28], tint: [.63, .68, .54], cover: 0, normalScale: .8 });
    else if (m === 'birch') r = vegMaterial('wood', { map: birchD, nrm: birchN, limb: 1, fade, amp: [.0015, .24, 0], normalScale: .9 }); else if (m === 'bark') r = vegMaterial('wood', { map: barkD, nrm: barkN, fade, amp: [.0015, .24, 0] });
    else r = vegMaterial('wood', { map: barkD, nrm: barkN, bark: barkD, barkN, fade, amp: [.0011, .13, 0], normalScale: 1.4, tint: [1.45, 1.36, 1.25] }); cache.set(k, r); return r; };
  // Uniform buffers differ per LOD, so each LOD needs its own material instance; programs are shared.
  const sets = {}, shA = {}, build = (t, g, m, cap) => { const p = parts[`${t}_${g}`], s = new InstanceSet(p[0].geo, m(p[0].mat), cap); group.add(s.mesh); for (const q of p.slice(1)) group.add(s.share(q.geo, m(q.mat))); return s; };
  for (const t of TREES) { if (lacks.includes(t)) continue;
    sets[t] = Q.lods.map((_, i) => build(t, Q.geo[i], m => mat(m, i), Q.caps[i]));
    shA[t] = build(t, 2, m => mat(m, 0, 1), 200).asShadow(0, NEAR);
  }
  const cells = new Cells(24, list, () => 9), S = Q.shadowR;
  // Impostor chunks: static, one draw each, collapse by themselves where the mesh LODs take over.
  const last = Q.lods.at(-1), fade = V4(last - Q.band, last, 0, 0), im = impostorMaterial({ map: impD, nrm: impN, fade, low }), quad = new THREE.PlaneGeometry(2, 2), C = 256, chunks = new Map();
  for (const o of list) { const k = Math.floor(o.x / C) * 64 + Math.floor(o.z / C); let c = chunks.get(k); if (!c) chunks.set(k, c = []); c.push(o); }
  const chunkMeshes = [], frames = Object.fromEntries(Object.entries(info).map(([k, f]) => [k, new Float32Array(frameOf(f, low))]));
  for (const items of chunks.values()) {
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('normal', quad.attributes.normal); g.setAttribute('uv', quad.attributes.uv); const n = items.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4), d = new Float32Array(n * 4), box = new THREE.Box3(), v = new THREE.Vector3();
    items.forEach((o, i) => { a.set([o.x, o.y, o.z, o.s], i * 4); b.set([o.cos, o.sin, o.tint, o.seed], i * 4); d.set(frames[o.t], i * 4); box.expandByPoint(v.set(o.x, o.y, o.z)); });
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n; box.expandByScalar(9); box.max.y += 14; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const rec = { g, items, n }; const m = new THREE.Mesh(g, im); m.matrixAutoUpdate = false; m.castShadow = !low; m.receiveShadow = false; m.customDepthMaterial = im.userData.depth; m.onBeforeShadow = (r, o, c, sc) => { g.instanceCount = sc.right >= NEAR ? rec.n : 0; }; m.onAfterShadow = () => { g.instanceCount = rec.n; }; group.add(m); chunkMeshes.push(rec);
  }
  // Phones: one compact draw of sun-facing cards for the trees nearby, in place of whole chunks.
  let sq = null; const SQ = 92; if (low) { const cap = 1400, g = new THREE.InstancedBufferGeometry(), at = ['iA', 'iB', 'iD'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.index = quad.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, quad.attributes[k]);
    g.instanceCount = 0; const m = new THREE.Mesh(g, im); m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = true; m.customDepthMaterial = im.userData.depth; sq = { g, at, n: 0, cap }; m.onBeforeShadow = (r, o, c, sc) => { g.instanceCount = sc.right >= NEAR ? sq.n : 0; }; m.onAfterShadow = () => { g.instanceCount = 0; }; group.add(m); }
  const pushQuad = o => { if (sq.n >= sq.cap) return; const i = sq.n++ * 4, [a, b, d] = sq.at; a.array[i] = o.x; a.array[i + 1] = o.y; a.array[i + 2] = o.z; a.array[i + 3] = o.s; b.array[i] = o.cos; b.array[i + 1] = o.sin; b.array[i + 2] = o.tint; b.array[i + 3] = o.seed; d.array.set(frames[o.t], i); };
  const all = [...Object.values(sets).flat(), ...Object.values(shA)];
  return { group, count: list.length, recleared() {
    for (const c of chunkMeshes) { let k = 0; const A = ['iA', 'iB', 'iD'].map(n => c.g.attributes[n]); c.items = c.items.filter((o, i) => { if (o.dead) return false; if (k !== i) for (const a of A) a.array.copyWithin(k * 4, i * 4, i * 4 + 4); k++; return true; }); if (k !== c.n) { c.n = c.g.instanceCount = k; for (const a of A) a.needsUpdate = true; } }
  }, refresh(eye, fr) {
    for (const s of all) s.n = 0; const sd = ctx.sun?.position, sl = sd ? Math.hypot(sd.x, sd.y, sd.z) || 1 : 1, sx = sd ? sd.x / sl : 0, sz = sd ? sd.z / sl : 0;
    if (sq) sq.n = 0; cells.each(eye, Math.max(last, S, sq ? SQ : 0) + 4, fr, (c, seen, d) => {
      if (!seen && d > (sq ? SQ : S)) return;
      for (const o of c.items) { if (o.dead) continue; const q = Math.hypot(o.x - eye.x, o.z - eye.z);
        if (seen) for (let i = 0; i < pre.length; i++) if (q < pre[i].d + 2 && (i === 0 || q > pre[i - 1].d - Q.band - 2)) sets[o.t][i].push(o);
        // Casters reach further towards the sun, where long shadows come from.
        const w = q - Math.max(0, ((o.x - eye.x) * sx + (o.z - eye.z) * sz)) * .5; if (w < S) shA[o.t].push(o); if (sq && w < SQ) pushQuad(o); }
    });
    for (const s of all) s.flush(); if (sq) for (const a of sq.at) { a.clearUpdateRanges(); if (sq.n) { a.addUpdateRange(0, sq.n * 4); a.needsUpdate = true; } }
  } };
}
