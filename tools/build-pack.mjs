// Packs .cache/kit/*.bin (from the Blender scripts) into meshopt GLBs, converts textures to webp, and trims the CC0 props.
// Usage: node tools/build-pack.mjs [kit|tex|courses|props ...]
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, weld, simplify, flatten, join, dedup, prune, simplifyPrimitive, reorder, clearNodeTransform, quantize, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
const root = path.resolve(import.meta.dirname, '..'), out = `${root}/public/assets/build`, C = `${root}/.cache`, what = process.argv.slice(2), want = k => !what.length || what.includes(k);
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
import { Logger } from '@gltf-transform/core'; const quiet = new Logger(Logger.Verbosity.ERROR);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
fs.mkdirSync(`${out}/tex`, { recursive: true }); fs.mkdirSync(`${out}/low`, { recursive: true }); fs.mkdirSync(`${out}/props`, { recursive: true });
if (want('kit')) {
  const metas = {}, files = fs.readdirSync(`${C}/kit`).filter(f => f.endsWith('.json')), only = what.filter(w => files.includes(w + '.json'));
  for (const f of files) {
    const man = JSON.parse(fs.readFileSync(`${C}/kit/${f}`)); metas[man.name] = man.meta; if (only.length && !only.includes(man.name)) continue;
    // The nearest LOD is a file of its own, so phones never fetch it.
    for (const part of ['hi', 'lo']) {
    const file = `${out}/${man.name}${part === 'hi' ? '.hi' : ''}.glb`, bin = fs.readFileSync(`${C}/kit/${man.name}.bin`), doc = new Document().setLogger(quiet), buf = doc.createBuffer(), scene = doc.createScene(), mats = {};
    man.lods.forEach((L, i) => {
      if ((part === 'hi') !== (i === 0)) return;
      const mesh = doc.createMesh(`${man.name}_${i}`);
      for (const [m, { nv, ni, off }] of Object.entries(L)) {
        const cut = (a, n, T) => new T(bin.buffer.slice(bin.byteOffset + a, bin.byteOffset + a + n * T.BYTES_PER_ELEMENT)); let o = off;
        const P = cut(o, nv * 3, Float32Array); o += nv * 12; const N = cut(o, nv * 3, Float32Array); o += nv * 12; const U = cut(o, nv * 2, Float32Array); o += nv * 8; const D = cut(o, nv * 4, Uint8Array); o += nv * 4; const I = cut(o, ni, Uint32Array);
        const acc = (t, a, norm) => doc.createAccessor().setType(t).setArray(a).setNormalized(!!norm).setBuffer(buf);
        mesh.addPrimitive(doc.createPrimitive().setMaterial(mats[m] ??= doc.createMaterial(m)).setIndices(acc('SCALAR', I)).setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TEXCOORD_0', acc('VEC2', U)).setAttribute('COLOR_0', acc('VEC4', D, true)));
      }
      scene.addChild(doc.createNode(`${man.name}_${i}`).setMesh(mesh));
    });
    await doc.transform(weld()); const all = [...doc.getRoot().listMeshes()];
    // Drops points that lie on a flat face: within 7 mm on the timbers of the near model and 10 mm on the rest of it, within 2.5 cm on the far one, which is never seen from closer than about 15 m.
    for (const me of all) { const far = me.getName().endsWith('_2'); if (part === 'lo' && !far) continue; for (const p of me.listPrimitives()) { const a = p.getAttribute('POSITION'), lo = a.getMin([]), hi = a.getMax([]), size = Math.max(...hi.map((v, i) => v - lo[i])); if (/glass|net|cloth|eel|dark|rope/.test(p.getMaterial().getName())) continue; simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: far ? .1 : .25, error: far ? Math.min(.01, .025 / size) : (/tar|wood|pale/.test(p.getMaterial().getName()) ? Math.min(.0008, .007 / size) : Math.min(.0012, .01 / size)), lockBorder: false }); } }
    await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13, quantizeNormal: 8, quantizeTexcoord: 11, quantizeGeneric: 8, quantizeColor: 8 }));
    await io.write(file, doc); console.log(man.name, part, all.map(m => m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0) | 0).join('/'), (fs.statSync(file).size / 1024 | 0) + 'K'); }
  }
  fs.writeFileSync(`${out}/kit.json`, JSON.stringify(metas));
}
if (want('tex') || what.includes('courses')) {   // Smooth tier: old turf painted whole: hanging tufts with light tips and dark roots, moss, dry patches, bare earth, and only here and there the lap of a course
  const { data: d, info: { width: W, height: H } } = await sharp(`${out}/low/turf_c.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true }), hash = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const N = (x, y, fx, fy, o) => { const a = x * fx, b = y * fy, i = Math.floor(a), j = Math.floor(b), u = step(0, 1, a - i), v = step(0, 1, b - j), q = (m, n) => hash((m % fx) + o, (n % fy) + o * 3); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };   // noise that repeats with the texture
  const cuts = [[.04, .31, .47, .86], [.17, .62, .81], [.09, .24, .58, .74], [.36, .52, .95]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (x + .5) / W, Yv = 1 - (y + .5) / H, w = (N(X, Yv, 4, 3, 3) - .5) * 1.5 + (N(X, Yv, 17, 9, 5) - .5) * .4, v = (Yv * 4 + w + 4) % 4, c = Math.floor(v), f = v - c, lean = (N(X, Yv, 7, 16, 9) - .5) * .05, J = cuts[c], n0 = J.length; let i = J.filter(q => q <= X + lean).length % n0, g = 1; for (const q of J) { const e = Math.abs(X + lean - q); g = Math.min(g, e, 1 - e); }
    const h = hash(i + 1, c + 1), moss = step(.5, .68, N(X, Yv, 6, 5, 17) * .65 + N(X, Yv, 23, 21, 23) * .35), brk = .4 * step(.5, .68, N(X, Yv, 6, 5, 31)), clump = N(X + (N(X, Yv, 9, 9, 71) - .5) * .06, Yv, 26, 11, 53) * .6 + N(X, Yv, 61, 19, 59) * .4, strand = N(X, Yv, 128, 17, 61), tuft = (.55 + .95 * step(.28, .72, clump)) * (.78 + .44 * strand), dry = step(.55, .74, N(X, Yv, 5, 7, 83) * .6 + N(X, Yv, 17, 13, 89) * .4), bare = step(.68, .8, N(X, Yv, 7, 9, 97) * .7 + N(X, Yv, 29, 27, 101) * .3);
    const tone = tuft * (.92 + .16 * h) * (.85 + .3 * N(X, Yv, 11, 13, 41)) * (1 + .32 * step(.34, .05, f) * brk), dark = Math.max(step(.012, .0, g) * .3 * brk, step(.6, .98, f) * .6 * brk, bare * .5) * (1 - .8 * moss), base = [.84, 1.03, .94].map((q, n) => q * (1 - dry) + [1.24, 1.16, .84][n] * dry), tint = base.map((q, n) => q * (1 - moss) + [.66, 1.06, .44][n] * moss), k = (y * W + x) * 3; for (let n = 0; n < 3; n++) { const l = Math.pow(d[k + n] / 255, 2.2) * tone * tint[n]; d[k + n] = Math.round(255 * Math.pow(Math.min(1, l * (1 - dark) + [.012, .01, .006][n] * dark), 1 / 2.2)); }
  }
  await sharp(d, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 78 }).toFile(`${out}/low/turf_l.webp`);
}
if (want('tex')) {
  // name: [source, 2K-tier size, colour treatment]
  const T = { wood: ['rough_wood', 1024], tar: ['wood_planks_grey', 1024], lichen: ['mossy_rock', 1536], stone: ['rock_face_03', 1024, i => i.modulate({ saturation: 0.32, brightness: 1.02 })], turf: ['sparse_grass', 1024], soil: ['brown_mud_03', 1024], ground: ['forest_ground_04', 1024], linen: ['rough_linen', 1024, i => i.modulate({ saturation: 0.05, brightness: 1.05 })], metal: ['rust_coarse_01', 1024], hessian: ['hessian_230', 512] };
  for (const [n, [src, size, fx = i => i]] of Object.entries(T)) for (const [k, sfx, q] of [['Diffuse', 'c', 84], ['nor_gl', 'n', 88], ['arm', 'r', 78]]) for (const [dir, s] of [['tex', size], ['low', Math.min(512, size / 2)]]) {
    let im = sharp(`${C}/tex/${src}/${k}.jpg`).resize(k === 'arm' ? s / 2 : s); if (k === 'Diffuse') im = fx(im);
    await im.webp({ quality: q, effort: 5 }).toFile(`${out}/${dir}/${n}_${sfx}.webp`);
  }
}
if (want('props')) {
  const P = { wine_barrel_01: 3500, wooden_crate_01: 2500, wooden_axe_03: 1800, wooden_bucket_01: 3000, wooden_bucket_02: 3000, wicker_basket_01: 5000, wicker_basket_02: 5000, wooden_lantern_01: 3500, ceramic_pot: 2500, brass_pot_02: 2500, wooden_stool_02: 2000, wooden_table_02: 1500, rusted_spade_01: 1500, tree_stump_01: 5000, stone_fire_pit: 6000, rock_moss_set_01: 12000, rock_moss_set_02: 12000, nettle_plant: 9000 };
  for (const [n, budget] of Object.entries(P)) {
    const src = `${C}/mod/${n}/${n}.gltf`; if (!fs.existsSync(src)) { console.log('missing', n); continue; }
    const doc = (await io.read(src)).setLogger(quiet), scene = doc.getRoot().listScenes()[0];
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (/TANGENT|TEXCOORD_[1-9]|COLOR/.test(s)) p.setAttribute(s, null);
    await doc.transform(flatten(), dedup(), weld());
    const tris = () => doc.getRoot().listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + p.getIndices().getCount() / 3, 0), 0), t0 = tris();
    if (t0 > budget) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: budget / t0, error: 0.02, lockBorder: false }));
    // LOD1: clone every mesh node and simplify harder.
    const low = new Set();
    for (const nd of doc.getRoot().listNodes().filter(x => x.getMesh())) { const m = nd.getMesh().clone().setName(nd.getMesh().getName() + '_lod1'); m.listPrimitives().forEach(p => { m.removePrimitive(p); const q = p.clone(); q.setIndices(p.getIndices().clone()); for (const s of q.listSemantics()) q.setAttribute(s, p.getAttribute(s).clone()); m.addPrimitive(q); low.add(q); }); const c = doc.createNode(nd.getName() + '_lod1').setMesh(m).setMatrix(nd.getWorldMatrix()); scene.addChild(c); }
    const { simplifyPrimitive } = await import('@gltf-transform/functions'); for (const q of low) simplifyPrimitive(q, { simplifier: MeshoptSimplifier, ratio: 0.18, error: 0.08 });
    for (const t of doc.getRoot().listTextures()) { const big = /rock/.test(n) ? 1024 : 512, img = await sharp(t.getImage()).resize(big, big, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(); t.setImage(img).setMimeType('image/webp'); }
    const { EXTTextureWebP } = await import('@gltf-transform/extensions'); doc.createExtension(EXTTextureWebP).setRequired(true);
    await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${out}/props/${n}.glb`, doc);
    console.log(n, t0 | 0, '->', tris() | 0, (fs.statSync(`${out}/props/${n}.glb`).size / 1024 | 0) + 'K', doc.getRoot().listNodes().filter(x => x.getMesh()).length, 'nodes');
  }
}
