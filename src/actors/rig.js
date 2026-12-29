// Skeleton access for characters whose joints rest unrotated: every pose is a plain rotation about the model axes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
const cache = new Map(), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export function loadActor(name) {
  if (!cache.has(name)) cache.set(name, loader.loadAsync(`./assets/actors/${name}.glb`).then(g => { g.scene.userData.meta = { ...g.scene.userData, ...g.parser.json.scenes[0].extras }; return g.scene; }));
  return cache.get(name);
}
export class Rig {
  constructor(scene, { share = true } = {}) {
    this.root = share ? clone(scene) : scene; this.meta = scene.userData.meta; this.bones = {}; this.meshes = {};
    this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) this.meshes[o.name] = o; });
    // GLTFLoader strips dots from node names: "hand.L" arrives as "handL".
    this.rest = {}; const v = new THREE.Vector3(); this.root.updateMatrixWorld(true);
    for (const [n, b] of Object.entries(this.bones)) { this.rest[n] = b.getWorldPosition(v).clone(); b.userData.offset = b.position.clone(); }
    for (const m of Object.values(this.meshes)) { m.frustumCulled = true; m.castShadow = m.receiveShadow = true; m.geometry.boundingSphere ??= new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.9); m.boundingBox = new THREE.Box3(new THREE.Vector3(-1.6, -0.9, -1.6), new THREE.Vector3(1.6, 2.6, 1.6)); m.computeBoundingSphere = m.computeBoundingBox = () => {}; }
  }
  /** Attach another detail level that follows the same bones. */
  addLevel(scene) {
    const out = {}, src = clone(scene); src.updateMatrixWorld(true);
    src.traverse(o => { if (o.isSkinnedMesh) out[o.name] = o; });
    for (const m of Object.values(out)) {
      const any = Object.values(this.meshes)[0], sk = new THREE.Skeleton(m.skeleton.bones.map(b => this.bones[b.name]), m.skeleton.boneInverses);
      m.removeFromParent(); m.position.set(0, 0, 0); this.root.add(m); m.bind(sk, any.bindMatrix); m.castShadow = m.receiveShadow = true; m.boundingSphere = any.boundingSphere; m.boundingBox = any.boundingBox; m.computeBoundingSphere = m.computeBoundingBox = () => {}; m.visible = false;
    }
    return out;
  }
}
