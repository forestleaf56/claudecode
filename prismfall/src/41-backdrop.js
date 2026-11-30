/* ==========================================================================
   BACKDROP (art pass): every Shard gets a far field, so levels stop reading
   as corridors floating in a gradient. Layered low-poly ridges on both sides
   and past the end of the level (fog turns them into aerial perspective),
   cloud banks, and themed landmarks as instanced meshes. A few draw calls,
   no collision, nothing the player can reach.
   ========================================================================== */
PF.backdrop = (() => {
  // seeded value noise
  const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
  const fbm = (x) => noise(x) * 0.6 + noise(x * 2.3 + 7) * 0.28 + noise(x * 5.1 + 3) * 0.12;

  const KINDS = {
    //            ridge colours (near, far)        heights   distance  clouds  landmark
    boot: { ridge: [0x3a2440, 0x5a3550], h: [18, 34], d: [70, 120], clouds: 0xf6c9b0, mark: 'monolith', markC: 0x24162c },
    coast: { ridge: [0x3f7a5a, 0x7fb0c0], h: [10, 22], d: [90, 150], clouds: 0xffffff, mark: 'isle', markC: 0x4f9a5a, low: true },
    grid: { ridge: [0x0a1030, 0x101840], h: [16, 30], d: [70, 120], wire: 0x5fa8ff, mark: 'pylon', markC: 0x1a2a60 },
    fold: { ridge: [0x6aa06a, 0x9cc4a8], h: [14, 28], d: [70, 120], clouds: 0xfffaf0, mark: 'pine', markC: 0x4f8a4a, flat: true },
    ink: { ridge: [0x5a4a38, 0x8a7656], h: [12, 24], d: [70, 120], clouds: 0xf0e6c8, mark: 'chimney', markC: 0x3a3028 },
    draft: { ridge: [0x1a3a6a, 0x2a5a90], h: [16, 30], d: [70, 120], wire: 0xd8ecff, mark: 'crane', markC: 0x9fc4e8 },
    kiln: { ridge: [0x8a3a22, 0xb85a32], h: [14, 26], d: [70, 120], smooth: true, mark: 'kiln', markC: 0x6a2a18 },
    term: { ridge: [0x021006, 0x041a0a], h: [10, 20], d: [70, 120], wire: 0x3dff6a, mark: 'datatower', markC: 0x062a10 },
    arena: { ridge: [0x241a3a, 0x3a2a58], h: [14, 26], d: [60, 100], mark: 'spire', markC: 0x2a2046, ring: true },
    // Style Gallery rooms
    gal_popart: { ridge: [0xff4f7a, 0xffb04d], h: [14, 26], d: [55, 95], clouds: 0xffffff, mark: 'spire', markC: 0x3d7aff },
    gal_vapor: { ridge: [0x3a1a6a, 0x6a2a8a], h: [12, 24], d: [55, 95], wire: 0xff7ad9, mark: 'pylon', markC: 0xf0e8ff },
    gal_bauhaus: { ridge: [0x1e46a0, 0xdb2a1e], h: [12, 22], d: [55, 95], mark: 'monolith', markC: 0x1a1a1a },
    gal_pointil: { ridge: [0x5f9f4a, 0x9fc8a0], h: [12, 22], d: [55, 95], clouds: 0xfff8e8, mark: 'pine', markC: 0x3f7f3a },
    gal_papyrus: { ridge: [0xd9b46a, 0xe8d098], h: [8, 16], d: [55, 95], mark: 'pyramid', markC: 0xc89a50, low: true },
    gal_comic: { ridge: [0x4f6fcf, 0x8ab8f0], h: [12, 22], d: [55, 95], clouds: 0xffffff, mark: 'tower', markC: 0xe8e0d0 },
  };

  // a ridge: a strip of low-poly mountains running along z at distance d on one side
  function ridge(side, d, h, z0, z1, seed, color, smooth) {
    const step = smooth ? 5 : 7, rows = [0, 12, 30, 52];
    const nz = Math.ceil((z1 - z0) / step) + 1;
    const pos = [], idx = [];
    for (let r = 0; r < rows.length; r++) {
      for (let i = 0; i < nz; i++) {
        const z = z0 + i * step;
        const n = fbm(z * 0.025 + seed * 13.7 + r * 0.6);
        const peak = r === 0 ? -14 : r === 3 ? h * 0.35 * n : h * (0.45 + n * 0.75) * (r === 1 ? 0.75 : 1);
        const jitter = (hash(i * 3.1 + r * 17 + seed) - 0.5) * step * 0.6;
        pos.push(side * (d + rows[r] + (hash(i + r * 9 + seed) - 0.5) * 6), peak, z + jitter);
      }
    }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < nz - 1; i++) {
      const a = r * nz + i, b = a + 1, c = a + nz, e = c + 1;
      if (side > 0) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c);
    }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    if (!smooth) g = g.toNonIndexed();
    g.computeVertexNormals();
    // vertical colour fade: darker at the base
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c0 = new THREE.Color(color), c1 = c0.clone().multiplyScalar(0.45);
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) { tmp.copy(c1).lerp(c0, THREE.MathUtils.clamp((p.getY(i) + 10) / (h + 10), 0, 1)); col.set([tmp.r, tmp.g, tmp.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  // cloud bank: clusters of flattened icosahedra, merged
  function clouds(n, z0, z1, color, seed) {
    const parts = [];
    const ico = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const cx = side * (45 + hash(i + seed) * 70), cz = z0 + hash(i * 7.3 + seed) * (z1 - z0), cy = 24 + hash(i * 3.7) * 22;
      const puffs = 4 + Math.floor(hash(i * 5.1) * 4);
      for (let k = 0; k < puffs; k++) {
        const g = ico.clone();
        const s = 4 + hash(i * 11 + k) * 5;
        g.scale(s * 1.4, s * 0.62, s);
        g.translate(cx + (k - puffs / 2) * s * 1.1, cy + hash(k * 3 + i) * 2.5, cz + (hash(k + i * 2) - 0.5) * 8);
        parts.push(g);
      }
    }
    const merged = mergeGeos(parts);
    ico.dispose();
    const m = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 1, flatShading: true }));
    return m;
  }
  function mergeGeos(list) {
    let n = 0; list.forEach((g) => { if (g.index) { const ng = g.toNonIndexed(); g.copy(ng); ng.dispose(); } n += g.attributes.position.count; });
    const out = new THREE.BufferGeometry();
    for (const name of ['position', 'normal']) {
      const arr = new Float32Array(n * 3); let off = 0;
      for (const g of list) { arr.set(g.attributes[name].array, off); off += g.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
    }
    list.forEach((g) => g.dispose());
    out.computeBoundingSphere();
    return out;
  }
  // landmark geometry for instancing
  function markGeo(kind) {
    switch (kind) {
      case 'monolith': { const g = new THREE.BoxGeometry(4, 30, 4); g.translate(0, 15, 0); return g; }
      case 'isle': { const g = new THREE.ConeGeometry(9, 6, 7); g.translate(0, 0, 0); return g; }
      case 'pylon': { const g = new THREE.CylinderGeometry(0.6, 2.4, 34, 4, 1, true); g.translate(0, 17, 0); return g; }
      case 'pine': { const g = new THREE.ConeGeometry(3.2, 13, 6); g.translate(0, 6.5, 0); return g; }
      case 'chimney': { const g = new THREE.CylinderGeometry(1.4, 1.9, 22, 8); g.translate(0, 11, 0); return g; }
      case 'crane': { const g = new THREE.BoxGeometry(1.2, 36, 1.2); g.translate(0, 18, 0); return g; }
      case 'kiln': { const g = new THREE.CylinderGeometry(2.5, 6.5, 14, 10); g.translate(0, 7, 0); return g; }
      case 'datatower': { const g = new THREE.BoxGeometry(5, 40, 5); g.translate(0, 20, 0); return g; }
      case 'pyramid': { const g = new THREE.ConeGeometry(9, 9, 4); g.translate(0, 4.5, 0); return g; }
      case 'tower': { const g = new THREE.BoxGeometry(7, 30, 7); g.translate(0, 15, 0); return g; }
      default: { const g = new THREE.OctahedronGeometry(4, 0); g.scale(1, 4, 1); g.translate(0, 14, 0); return g; }
    }
  }

  function build(def, B) {
    const id = def.id;
    const K = KINDS[id] || (id === 'hub' ? null : null);
    if (!K) return;
    // level extent from its collision boxes
    let z0 = 1e9, z1 = -1e9;
    for (const b of PF.world.boxes) { z0 = Math.min(z0, b.min.z); z1 = Math.max(z1, b.max.z); }
    if (!isFinite(z0)) { z0 = -40; z1 = 40; }
    z0 -= 120; z1 += 90;
    const seed = id.length * 7.7 + id.charCodeAt(0);
    const add = (o) => { o.frustumCulled = true; B.add(o); return o; };
    // two ridge layers per side, plus a far wall past the end of the level
    const mat = (c, far) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: !K.smooth, color: 0xffffff, emissive: far ? new THREE.Color(K.ridge[1]).multiplyScalar(0.18) : 0x000000 });
    const near = [], far = [];
    for (const side of [-1, 1]) {
      near.push(ridge(side, K.d[0], K.h[0], z0, z1, seed + side, K.ridge[0], K.smooth));
      far.push(ridge(side, K.d[1], K.h[1], z0, z1, seed + side * 3 + 1, K.ridge[1], K.smooth));
    }
    // far wall: a ridge turned across the end of the level
    const wall = ridge(1, 0, K.h[1] * 1.1, -K.d[1] - 60, K.d[1] + 60, seed + 9, K.ridge[1], K.smooth);
    wall.rotateY(-Math.PI / 2); wall.translate(0, 0, z0 - 40);
    far.push(wall);
    const mergeCol = (list) => {
      list = list.map((g) => { if (!g.index) return g; const ng = g.toNonIndexed(); g.dispose(); return ng; });
      let n = 0; list.forEach((g) => (n += g.attributes.position.count));
      const out = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) {
        const arr = new Float32Array(n * 3); let off = 0;
        for (const g of list) { const a = g.attributes[name].array; arr.set(a, off); off += a.length; }
        out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
      }
      list.forEach((g) => g.dispose()); out.computeBoundingSphere(); return out;
    };
    const nearM = add(new THREE.Mesh(mergeCol(near), mat(K.ridge[0], false)));
    const farM = add(new THREE.Mesh(mergeCol(far), mat(K.ridge[1], true)));
    nearM.receiveShadow = false; farM.receiveShadow = false;
    // neon / construction worlds: glowing wire over the ridges
    if (K.wire) {
      const wm = new THREE.LineBasicMaterial({ color: new THREE.Color(K.wire).multiplyScalar(1.6), transparent: true, opacity: 0.55, toneMapped: false });
      add(new THREE.LineSegments(new THREE.WireframeGeometry(nearM.geometry), wm));
    }
    if (K.clouds) add(clouds(K.low ? 16 : 12, z0, z1, K.clouds, seed));
    // landmarks: one instanced draw
    const n = 26;
    const geo = markGeo(K.mark);
    const lm = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: K.markC, roughness: 0.8, flatShading: true, emissive: K.mark === 'datatower' || K.mark === 'kiln' ? new THREE.Color(K.mark === 'kiln' ? 0xff7a30 : 0x1aff4a).multiplyScalar(0.25) : 0x000000 }), n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const z = z0 + (i + hash(i + seed)) * ((z1 - z0) / n);
      const x = side * (K.d[0] + 4 + hash(i * 3 + seed) * 28);
      const s = 0.7 + hash(i * 5 + seed) * 0.8;
      o.position.set(x, K.mark === 'isle' ? -1 : -12 + hash(i * 7) * 4, z);
      o.rotation.set(0, hash(i * 9) * 6.28, K.mark === 'crane' ? 0 : (hash(i * 13) - 0.5) * 0.1);
      o.scale.set(s, s * (0.8 + hash(i * 17) * 0.6), s);
      o.updateMatrix(); lm.setMatrixAt(i, o.matrix);
    }
    lm.instanceMatrix.needsUpdate = true;
    add(lm);
    // the kiln Shard's furnaces glow at the mouth
    if (K.mark === 'kiln' || K.mark === 'datatower' || K.ring) {
      const glowGeo = K.mark === 'kiln' ? new THREE.CylinderGeometry(2.6, 2.6, 0.6, 10) : K.ring ? new THREE.TorusGeometry(6, 0.25, 6, 40) : new THREE.BoxGeometry(5.2, 0.5, 5.2);
      const gm = new THREE.InstancedMesh(glowGeo, PF.R.mats.glow(K.mark === 'kiln' ? 0xff8a3a : K.ring ? 0xb07cff : 0x3dff6a, 2.2), n * (K.mark === 'datatower' ? 3 : 1));
      let j = 0;
      for (let i = 0; i < n; i++) {
        lm.getMatrixAt(i, o.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale);
        const reps = K.mark === 'datatower' ? 3 : 1;
        for (let r = 0; r < reps; r++) {
          const m4 = new THREE.Object3D();
          m4.position.copy(o.position); m4.quaternion.copy(o.quaternion); m4.scale.copy(o.scale);
          if (K.mark === 'kiln') m4.position.y += 14 * o.scale.y;
          else if (K.ring) { m4.position.y += 16 * o.scale.y; m4.rotation.x = Math.PI / 2; m4.scale.setScalar(o.scale.x); }
          else m4.position.y += (8 + r * 12) * o.scale.y;
          m4.updateMatrix(); gm.setMatrixAt(j++, m4.matrix);
        }
      }
      gm.count = j; gm.instanceMatrix.needsUpdate = true;
      add(gm);
    }
  }
  return { build, KINDS };
})();
