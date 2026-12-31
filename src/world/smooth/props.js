// The scanned props of the lightest tier, baked where they stand and drawn together. Their pictures lie in the layers of two shared textures,
// colour in one, normal, roughness and metal in the other, so that one material serves barrels, pots, baskets and the rest.
import * as THREE from 'three';
import { Pieces, attach, Sight } from './runs.js';
const KINDS = [ // names, size of a picture. Stones cover more of the view and keep a finer one.
  { size: 512, names: ['brass_pot_02', 'ceramic_pot', 'rusted_spade_01', 'stone_fire_pit', 'tree_stump_01', 'wicker_basket_01', 'wicker_basket_02', 'wine_barrel_01', 'wooden_axe_03', 'wooden_bucket_01', 'wooden_bucket_02', 'wooden_crate_01', 'wooden_lantern_01', 'wooden_stool_02', 'wooden_table_02'] },
  { size: 1024, names: ['rock_moss_set_01', 'rock_moss_set_02'] }];
export const kindOf = name => KINDS.findIndex(k => k.names.includes(name));
const must = (s, a, b) => { if (!s.includes(a)) throw new Error('scan shader: no ' + a); return s.replace(a, b); };
let canvas = null; const read = (img, n) => { canvas ??= document.createElement('canvas'); canvas.width = canvas.height = n; const g = canvas.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, n, n); g.drawImage(img, 0, 0, n, n); return g.getImageData(0, 0, n, n).data; };
function store(k) { // the shared textures and material of one kind, made at first use
  if (k.mat) return k; const n = k.size, texture = srgb => { const t = new THREE.DataArrayTexture(new Uint8Array(n * n * 4 * k.names.length), n, n, k.names.length); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; return t; };
  k.map = texture(true); k.nrm = texture(false); k.have = new Set();
  const blank = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); blank.needsUpdate = true; const m = k.mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, metalness: 1, normalMap: blank });
  m.onBeforeCompile = s => {
    s.uniforms.tScan = { value: k.map }; s.uniforms.tScanN = { value: k.nrm };
    s.vertexShader = 'attribute vec4 aPart, aTone; flat varying vec4 vPart, vTone;\n' + must(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvPart = aPart; vTone = aTone;');
    let f = 'uniform sampler2DArray tScan, tScanN; flat varying vec4 vPart, vTone;\n' + s.fragmentShader; // aPart: layer, wood, metal. aTone: tint, saturation
    f = must(f, '#include <map_fragment>', 'vec3 scanP = vec3(vNormalMapUv, vPart.x); diffuseColor.rgb = texture(tScan, scanP).rgb; vec4 scanN = texture(tScanN, scanP); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))), diffuseColor.rgb, vTone.a) * vTone.rgb;');
    f = must(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = mix(scanN.b, 1.0, vPart.y);'); f = must(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = scanN.a * vPart.z;');
    f = must(f, '#include <normal_fragment_maps>', 'vec3 mapN = vec3(scanN.xy * 2.0 - 1.0, 0.0); mapN.z = sqrt(max(0.0, 1.0 - dot(mapN.xy, mapN.xy))); mapN.xy *= 1.0 - .75 * vPart.y; normal = normalize(tbn * mapN);');
    s.fragmentShader = must(f, '#include <aomap_fragment>', 'reflectedLight.directDiffuse *= 1.0 - .5 * vPart.y; reflectedLight.indirectDiffuse *= 1.0 + .9 * vPart.y; reflectedLight.directSpecular *= 1.0 - .94 * vPart.y; reflectedLight.indirectSpecular *= 1.0 - .6 * vPart.y;');
  }; m.customProgramCacheKey = () => 'tw-scan'; return k;
}
function fill(k, name, m) { // copies one prop's pictures into its layer and lets the originals go
  const layer = k.names.indexOf(name); if (k.have.has(name)) return layer; k.have.add(name); const n = k.size, at = layer * n * n * 4, N = read(m.normalMap.image, n), D = k.nrm.image.data; k.map.image.data.set(read(m.map.image, n), at);
  for (let i = 0; i < N.length; i += 4) { D[at + i] = N[i]; D[at + i + 1] = N[i + 1]; } if (m.roughnessMap) { const R = read(m.roughnessMap.image, n); for (let i = 0; i < R.length; i += 4) { D[at + i + 2] = R[i + 1]; D[at + i + 3] = R[i + 2]; } }
  for (const t of [k.map, k.nrm]) { t.addLayerUpdate(layer); t.needsUpdate = true; } return layer;
}
const v = new THREE.Vector3(), N3 = new THREE.Matrix3();
function bake(parts) { // [{ geometry, matrix, part, tone }]: one geometry in world space; returns where each part's triangles lie
  let nv = 0, ni = 0; for (const { geometry: g } of parts) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), part = new Uint8Array(nv * 4), tone = new Uint8Array(nv * 4), idx = new Uint32Array(ni), spans = []; let b = 0, k = 0;
  for (const p of parts) { const a = p.geometry.attributes, ix = p.geometry.index, n = a.position.count; N3.getNormalMatrix(p.matrix);
    for (let i = 0; i < n; i++) { const o = b + i; v.fromBufferAttribute(a.position, i).applyMatrix4(p.matrix).toArray(pos, o * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize(); nor[o * 4] = Math.round(v.x * 127); nor[o * 4 + 1] = Math.round(v.y * 127); nor[o * 4 + 2] = Math.round(v.z * 127); uv[o * 2] = a.uv.getX(i); uv[o * 2 + 1] = a.uv.getY(i); part.set(p.part, o * 4); tone.set(p.tone, o * 4); }
    for (let i = 0; i < ix.count; i++) idx[k + i] = ix.getX(i) + b; spans.push([k, ix.count]); k += ix.count; b += n; }
  const g = new THREE.BufferGeometry(), A = (n, x, s, z) => g.setAttribute(n, new THREE.BufferAttribute(x, s, z)); A('position', pos, 3); A('normal', nor, 4, true); A('uv', uv, 2); A('aPart', part, 4); A('aTone', tone, 4, true); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(); return [g, spans];
}
/** group: where the meshes go. reach(name, item): how far an item is drawn. near: where its fuller shape begins. */
export class ScanProps {
  constructor(ctx, group, reach, near) { this.ctx = ctx; this.group = group; this.reach = reach; this.near = near; this.items = KINDS.map(() => []); this.sets = []; this.sight = new Sight(); this.stale = true; }
  /** Takes one kind of prop: its items and, for each of two details, its meshes. */
  add(its, name, lods, off, look) {
    const ki = kindOf(name), k = store(KINDS[ki]), wood = look.wood ? 1 : 0, tone = [...look.k.map(x => Math.round(x * 255)), Math.round(look.sat * 255)];
    for (const it of its) { const e = { it, name, on: 0, own: null, full: [], light: [], size: it.big ?? 1, at: new THREE.Vector3().setFromMatrixPosition(it.matrix) }; lods.forEach((L, l) => { for (const o of L) { const m = o.material, layer = fill(k, name, m); (l ? e.light : e.full).push({ geometry: o.geometry, matrix: it.matrix.clone().multiply(off).multiply(o.matrixWorld), part: [layer, wood, wood ? 0 : Math.round(m.metalness), 1], tone }); } }); this.items[ki].push(e); }
  }
  still(mesh) { mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.receiveShadow = true; mesh.renderOrder = -7; this.group.add(mesh); return mesh; }
  finish() {
    this.items.forEach((list, ki) => { if (!list.length) return; const mat = KINDS[ki].mat, entries = [], parts = []; list.sort((a, b) => Math.floor(a.at.x / 12) - Math.floor(b.at.x / 12) || a.at.z - b.at.z); for (const e of list) for (const p of e.light) { parts.push(p); entries.push({ e }); }
      const [g, spans] = bake(parts); spans.forEach(([s, n], i) => { entries[i].start = s; entries[i].count = n; }); for (const e of list) { const box = new THREE.Box3(); for (const p of e.light) { p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox.clone().applyMatrix4(p.matrix)); } e.sphere = box.getBoundingSphere(new THREE.Sphere()); }
      const mesh = this.still(new THREE.Mesh(g, mat)), P = new Pieces(entries, 600); mesh.name = 'scans-' + ki; mesh.frustumCulled = false; mesh.onAfterRender = attach(mesh, P); this.sets.push({ list, mesh, P, mat }); }); this.items = [];
  }
  update(cam) { for (const s of this.sets) for (const e of s.list) { const d = e.at.distanceTo(cam) / e.size, on = d > this.reach(e.name, e.it) ? 0 : d < this.near ? 2 : 1; if (on === e.on) continue; e.on = on; this.stale = true; if (on === 2 && !e.own) { const [g] = bake(e.full); g.computeBoundingSphere(); e.own = this.still(new THREE.Mesh(g, s.mat)); } if (e.own) e.own.visible = on === 2; } }
  cull() { if (!this.sight.moved(this.ctx.camera, this.stale)) return; this.stale = false; for (const s of this.sets) { s.mesh.visible = s.P.runs(q => q.e.on === 1 && this.sight.seen(q.e)) > 0; if (s.mesh.visible) s.mesh.userData.first(); } }
  dispose() { for (const s of this.sets) { s.mesh.geometry.dispose(); for (const e of s.list) e.own?.geometry.dispose(); } }
}
