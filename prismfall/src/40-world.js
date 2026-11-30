/* ==========================================================================
   WORLD: level loader + builder API, themes, AABB collision, raycasts.
   Box features: lens-phased (solid only in some lenses), movers (carry the
   player), hazards, barriers (toggled by encounters), droppable tiles.
   ========================================================================== */
PF.world = (() => {
  const scene = PF.R.scene;
  let group = new THREE.Group();
  scene.add(group);
  let boxes = [], movers = [], phased = [], anims = [], molds = [];
  let level = null;
  let time = 0;
  const STEP_H = 0.45;
  const LENS_COL = { prism: 0xb07cff, vector: 0x5fa8ff, pixel: 0x5ff0c8, silhouette: 0xf2a07b, paper: 0xffb84d, toon: 0xd9c8a0, blueprint: 0x7fd8ff, clay: 0xff8f6a, ascii: 0x9bff9b, popart: 0xff4f7a, vapor: 0xff7ad9, bauhaus: 0xe0301e, pointil: 0x7fbf6a, papyrus: 0xd9a441, comic: 0x4f8fff };

  /* ---------- materials (per level theme) ---------- */
  let M = {};
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x1a1830, transparent: true, opacity: 0.55 });
  const trimColors = [0xff5f8f, 0xffb84d, 0x5ff0c8, 0x5fa8ff, 0xb07cff];
  function gridTexture(base, line) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
    g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  /* ---------- surface detail: world-space value noise on albedo and roughness ----------
     breaks up flat colour so large surfaces read as material, not paint */
  function detail(mat, amt = 0.07, scale = 0.45) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uDet = { value: amt }; sh.uniforms.uDetS = { value: scale };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; uniform float uDet, uDetS;
        float dh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(mix(dh(i), dh(i+vec3(1,0,0)), f.x), mix(dh(i+vec3(0,1,0)), dh(i+vec3(1,1,0)), f.x), f.y),
                     mix(mix(dh(i+vec3(0,0,1)), dh(i+vec3(1,0,1)), f.x), mix(dh(i+vec3(0,1,1)), dh(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float dN = dn(vWP*uDetS)*0.6 + dn(vWP*uDetS*4.3)*0.3 + dn(vWP*uDetS*17.)*0.1;
        diffuseColor.rgb *= 1. + (dN - 0.5)*2.*uDet;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (dN - 0.5)*uDet*2.5, 0.04, 1.);`);
    };
    mat.customProgramCacheKey = () => 'det' + amt + '_' + scale;
    return mat;
  }
  // chamfered box (port of the RoundedBoxGeometry idea, one segment per bevel):
  // edges catch the light, which is most of what makes blockouts look finished
  function bevelBox(w, h, d, r) {
    const geo = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed();
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r, hs = 0.5 / 3;
    const n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const sx = Math.sign(x), sy = Math.sign(y), sz = Math.sign(z);
      n.set(x - sx * hs, y - sy * hs, z - sz * hs).normalize();
      pos.setXYZ(i, bx * sx + n.x * r, by * sy + n.y * r, bz * sz + n.z * r);
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    return geo;
  }
  function makeMats(theme) {
    for (const k in M) { if (M[k].map) M[k].map.dispose(); M[k].dispose(); }
    const m = theme.mats || {};
    const std = (c, o = {}) => detail(new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0.05 }, o)));
    M = {
      base: std(m.base ?? 0x8c88a8),
      alt: std(m.alt ?? 0x6d6990, { roughness: 0.8 }),
      dark: std(m.dark ?? 0x3a3756),
      floor: std(0xffffff, { map: gridTexture(m.floorBase || '#2a2740', m.floorLine || 'rgba(180,170,255,.16)'), roughness: 0.9 }),
      sand: std(m.sand ?? 0xe8cf94, { roughness: 0.95 }),
      grass: std(m.grass ?? 0x4fae5a, { roughness: 0.9 }),
      crate: std(m.crate ?? 0xc9874a, { roughness: 0.7 }),
      water: new THREE.MeshStandardMaterial({ color: m.water ?? 0x2f8fd1, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88 }),
      hazard: new THREE.MeshStandardMaterial({ color: 0x220814, emissive: 0xff2a6a, emissiveIntensity: 1.6, roughness: 0.4 }),
      barrier: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5f8f).multiplyScalar(1.6), transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
      wire: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5fa8ff).multiplyScalar(2.2), wireframe: true, toneMapped: false }),
      slit: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffb84d, emissiveIntensity: 0.25, roughness: 0.9, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
      clay: detail(new THREE.MeshStandardMaterial({ color: 0xd9784a, roughness: 0.85, emissive: 0x501a08, emissiveIntensity: 0.25 }), 0.1, 0.8),
      ghost: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false, wireframe: true }),
    };
  }

  /* ---------- builder ---------- */
  function box(x, y, z, w, h, d, o = {}) {
    const bevel = !o.wire && !o.slit && !o.barrier && !o.mold && Math.min(w, h, d) > 0.12;
    const geo = bevel ? bevelBox(w, h, d, Math.min(0.1, Math.min(w, h, d) * 0.18)) : new THREE.BoxGeometry(w, h, d);
    if (o.mat === 'floor') {
      // world-aligned UVs: one grid cell per 2 units, continuous across neighbouring boxes
      const uv = geo.attributes.uv, n = geo.attributes.normal, p = geo.attributes.position, cy = y + h / 2;
      for (let i = 0; i < uv.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        const px = p.getX(i) + x, py = p.getY(i) + cy, pz = p.getZ(i) + z;
        if (ay >= ax && ay >= az) uv.setXY(i, px / 2, pz / 2);
        else if (ax >= az) uv.setXY(i, pz / 2, py / 2);
        else uv.setXY(i, px / 2, py / 2);
      }
    }
    if (o.plan) o.only = ['blueprint'];
    const mat = o.mold ? M.clay : o.wire ? M.wire : o.slit ? M.slit : o.only ? new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, emissive: LENS_COL[o.only[0]] || 0xffffff, emissiveIntensity: 0.45, roughness: 0.5 })
      : o.hazard ? M.hazard : o.barrier ? M.barrier : (M[o.mat || 'base'] || M.base);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = !o.barrier && !o.noShadow; mesh.receiveShadow = !o.barrier;
    if (o.edges !== false && !o.barrier) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(bevel ? new THREE.BoxGeometry(w, h, d) : geo), edgeMat));
    if (o.trim !== undefined) {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04), PF.R.mats.glow(o.trim > 10 ? o.trim : trimColors[o.trim % 5]));
      tr.position.y = h / 2 - 0.03;
      mesh.add(tr);
    }
    group.add(mesh);
    const b = { min: { x: x - w / 2, y, z: z - d / 2 }, max: { x: x + w / 2, y: y + h, z: z + d / 2 }, mesh, w, h, d, active: !o.barrier, only: o.only || null, wire: !!o.wire, slit: !!o.slit, hazard: !!o.hazard, barrier: !!o.barrier, tag: o.tag || null };
    if (o.barrier) mesh.visible = false;
    if (!o.noCollide) boxes.push(b);
    if (o.only) { b.solidMat = mat; b.plan = !!o.plan; phased.push(b); }
    if (o.mold) { b.mold = { lo: o.mold.lo ?? 0.3, hi: h, up: o.mold.up !== false, cur: o.mold.up !== false ? h : (o.mold.lo ?? 0.3), base: y }; molds.push(b); setMold(b, b.mold.cur); }
    if (o.move) {
      b.mover = { base: { x, y, z }, to: o.move.to, period: o.move.period || 4, phase: o.move.phase || 0, dx: 0, dy: 0, dz: 0, cur: { x, y, z } };
      movers.push(b);
    }
    return b;
  }
  const slab = (x, z, w, d, top = 0, th = 1.5, o = {}) => box(x, top - th, z, w, th, d, Object.assign({ mat: 'floor' }, o));
  function add(obj) { group.add(obj); return obj; }
  function anim(obj, fn) { anims.push({ obj, fn }); return obj; }

  const cgeo = new THREE.OctahedronGeometry(1, 0);
  function crystal(x, y, z, s, color, bob = 0.4) {
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.1, roughness: 0.2, metalness: 0.3, flatShading: true });
    const m = new THREE.Mesh(cgeo, mat);
    m.scale.set(s * 0.6, s * 1.6, s * 0.6);
    m.position.set(x, y, z);
    add(m);
    const ph = Math.random() * 6;
    anim(m, (o, t, dt) => { o.position.y = y + Math.sin(t * 0.7 + ph) * bob; o.rotation.y += dt * 0.25; });
    return m;
  }
  function palm(x, y, z, h = 5, lean = 0.3) {
    const g = new THREE.Group();
    let px = 0, py = 0;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - i * 0.015, 0.25 - i * 0.015, h / 6 + 0.05, 7), M.crate);
      px += Math.sin(lean) * (h / 6) * (i / 5); py += h / 6;
      seg.position.set(px, py - h / 12, 0); seg.rotation.z = -lean * (i / 5);
      seg.castShadow = true; g.add(seg);
    }
    for (let i = 0; i < 7; i++) {
      const lg = new THREE.BoxGeometry(2.6, 0.08, 0.7); lg.translate(1.3, 0, 0);
      const leaf = new THREE.Mesh(lg, M.grass);
      leaf.position.set(px, py, 0); leaf.rotation.set(0, (i / 7) * Math.PI * 2, -0.45);
      leaf.castShadow = true; g.add(leaf);
    }
    g.position.set(x, y, z);
    g.rotation.y = Math.random() * 6;
    add(g);
    mergeChildren(g);
    const ph = Math.random() * 6;
    anim(g, (o, t) => { o.rotation.z = Math.sin(t * 0.8 + ph) * 0.03; });
    return g;
  }
  function water(y, size = 700) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), M.water);
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
    add(m);
    anim(m, (o, t) => { o.position.y = y + Math.sin(t * 0.9) * 0.08; });
    return m;
  }
  function light(x, y, z, color, intensity = 30, dist = 14) {
    const l = new THREE.PointLight(color, intensity, dist, 2);
    l.position.set(x, y, z);
    return add(l);
  }

  /* ---------- geometry batching (draw-call budget) ----------
     Static level meshes are merged per material after build(): one draw call
     per material instead of one per box/edge/trim. Moving, phased, barrier,
     clay and tile boxes stay separate because they change at runtime. */
  function mergeInto(parent, objs) {
    const groups = new Map();
    parent.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
    for (const o of objs) {
      if (!o.geometry || Array.isArray(o.material)) continue;
      const key = (o.isLineSegments ? 'L' : 'M') + o.material.uuid + (o.castShadow ? 's' : '');
      if (!groups.has(key)) groups.set(key, { line: !!o.isLineSegments, mat: o.material, shadow: o.castShadow, recv: o.receiveShadow, list: [] });
      groups.get(key).list.push(o);
    }
    for (const g of groups.values()) {
      let n = 0;
      const geos = g.list.map((o) => {
        let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        n += geo.attributes.position.count;
        return geo;
      });
      const merged = new THREE.BufferGeometry();
      for (const name of g.line ? ['position'] : ['position', 'normal', 'uv']) {
        const size = name === 'uv' ? 2 : 3;
        const arr = new Float32Array(n * size);
        let off = 0;
        for (const geo of geos) { const at = geo.attributes[name]; if (at) arr.set(at.array.subarray(0, at.count * size), off); off += geo.attributes.position.count * size; }
        merged.setAttribute(name, new THREE.BufferAttribute(arr, size));
      }
      geos.forEach((geo) => geo.dispose());
      const m = g.line ? new THREE.LineSegments(merged, g.mat) : new THREE.Mesh(merged, g.mat);
      m.castShadow = g.shadow; m.receiveShadow = g.recv;
      parent.add(m);
      for (const o of g.list) { o.parent && o.parent.remove(o); if (o.geometry) o.geometry.dispose(); }
    }
  }
  // collapse a decoration group (palm, tree, prop) into one mesh per material
  function mergeChildren(grp) { const objs = []; grp.traverse((o) => { if (o !== grp && (o.isMesh || o.isLineSegments)) objs.push(o); }); mergeInto(grp, objs); }
  function batchStatic() {
    const objs = [];
    for (const b of boxes) {
      if (b.mover || b.only || b.barrier || b.mold || b.tile || b.wire || b.slit) continue;
      b.mesh.updateMatrixWorld(true);
      objs.push(b.mesh, ...b.mesh.children.filter((c) => c.isMesh || c.isLineSegments));
      b.mesh = null;
    }
    // dynamic-but-unbatched boxes keep their meshes; everything else becomes a handful of batches
    mergeInto(group, objs);
  }

  /* ---------- level lifecycle ---------- */
  function clear() {
    scene.remove(group);
    const keep = new Set(Object.values(M));
    group.traverse((o) => {
      if (o.geometry && o.geometry !== cgeo) o.geometry.dispose();
      if (o.material && o.material.isMaterial && !keep.has(o.material) && o.material !== edgeMat && !o.material.userData.shared) o.material.dispose();
    });
    group = new THREE.Group();
    scene.add(group);
    boxes = []; movers = []; phased = []; anims = []; molds = [];
    level = null; time = 0;
  }
  function load(def) {
    clear();
    level = def;
    makeMats(def.theme);
    PF.R.setTheme(def.theme);
    PF.post.setLook(def.theme.palette, def.theme.sil);
    def.build(api, PF.props);
    batchStatic();
    if (PF.backdrop) PF.backdrop.build(def, api);
    lensChanged(PF.lens ? PF.lens.st.to : 'prism');
  }
  function lensChanged(id) {
    for (const b of phased) {
      const on = b.only.includes(id) && (!b.plan || (PF.game && PF.game.hasAbility('xray')));
      b.active = on;
      b.mesh.material = on ? b.solidMat : M.ghost;
      b.mesh.castShadow = on;
      b.mesh.children.forEach((c) => (c.visible = on));
    }
  }
  PF.events.on('lens', lensChanged);

  /* ---------- per-step / per-frame ---------- */
  function fixedUpdate(dt) {
    time += dt;
    updateMolds(dt);
    const P = PF.player.P;
    for (const b of movers) {
      const m = b.mover;
      const k = 0.5 - 0.5 * Math.cos((time / m.period + m.phase) * Math.PI * 2);
      const nx = m.base.x + m.to[0] * k, ny = m.base.y + m.to[1] * k, nz = m.base.z + m.to[2] * k;
      m.dx = nx - m.cur.x; m.dy = ny - m.cur.y; m.dz = nz - m.cur.z;
      m.cur.x = nx; m.cur.y = ny; m.cur.z = nz;
      b.min.x = nx - b.w / 2; b.max.x = nx + b.w / 2; b.min.y = ny; b.max.y = ny + b.h; b.min.z = nz - b.d / 2; b.max.z = nz + b.d / 2;
      b.mesh.position.set(nx, ny + b.h / 2, nz);
      if (P.groundBox === b && P.grounded) { P.pos.x += m.dx; P.pos.y += m.dy; P.pos.z += m.dz; }
    }
  }
  function update(dt, t) { for (const a of anims) a.fn(a.obj, t, dt); }
  /* ---------- clay columns (Mold) ---------- */
  function setMold(b, h) {
    b.mold.cur = h; b.max.y = b.mold.base + h;
    b.mesh.scale.y = Math.max(0.02, h / b.mold.hi); b.mesh.position.y = b.mold.base + h / 2;
  }
  function toggleMold(b) {
    b.mold.up = !b.mold.up;
    PF.audio.play('door'); PF.fx.presets.dust(b.mesh.position.x, b.mold.base + b.mold.cur, b.mesh.position.z, 10, 1);
    if (b.mold.up) PF.events.emit('moldRise', b);
  }
  function updateMolds(dt) {
    for (const b of molds) {
      const tgt = b.mold.up ? b.mold.hi : b.mold.lo;
      if (Math.abs(b.mold.cur - tgt) < 1e-3) continue;
      setMold(b, b.mold.cur + clamp(tgt - b.mold.cur, -14 * dt, 14 * dt));
    }
  }

  /* ---------- collision queries (entities are vertical cylinders) ---------- */
  let lastGround = null;
  function groundAt(x, z, r, y) {
    let g = -1e9; lastGround = null;
    for (const b of boxes) {
      if (!b.active || b.max.y > y + STEP_H) continue;
      if (x + r * 0.7 < b.min.x || x - r * 0.7 > b.max.x || z + r * 0.7 < b.min.z || z - r * 0.7 > b.max.z) continue;
      if (b.max.y > g) { g = b.max.y; lastGround = b; }
    }
    if (level && level.floor !== undefined && level.floor > g) { g = level.floor; lastGround = null; }
    return g;
  }
  const nrm = { x: 0, z: 0 };
  function pushOut(p, r, h, grounded = false, pass = null) {
    let hitWall = null;
    for (let iter = 0; iter < 2; iter++) {
      for (const b of boxes) {
        if (!b.active || (pass && (b.wire || b.slit) && pass(b))) continue;
        if (b.max.y <= p.y + STEP_H * (grounded ? 1 : 0.15) || b.min.y >= p.y + h) continue;
        const cx = clamp(p.x, b.min.x, b.max.x), cz = clamp(p.z, b.min.z, b.max.z);
        const dx = p.x - cx, dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r;
          nrm.x = dx / d; nrm.z = dz / d;
        } else {
          const pen = [p.x - b.min.x, b.max.x - p.x, p.z - b.min.z, b.max.z - p.z];
          const i = pen.indexOf(Math.min(...pen));
          if (i === 0) { p.x = b.min.x - r; nrm.x = -1; nrm.z = 0; }
          if (i === 1) { p.x = b.max.x + r; nrm.x = 1; nrm.z = 0; }
          if (i === 2) { p.z = b.min.z - r; nrm.x = 0; nrm.z = -1; }
          if (i === 3) { p.z = b.max.z + r; nrm.x = 0; nrm.z = 1; }
        }
        hitWall = nrm;
      }
    }
    if (level && level.bounds) {
      const R = level.bounds, d = len2(p.x, p.z);
      if (d > R) { p.x *= R / d; p.z *= R / d; }
    }
    return hitWall;
  }
  function ceilingAt(x, z, r, y, h) {
    let c = Infinity;
    for (const b of boxes) {
      if (!b.active || b.min.y < y + h - 0.3 || b.min.y > y + h + 0.5) continue;
      if (x + r < b.min.x || x - r > b.max.x || z + r < b.min.z || z - r > b.max.z) continue;
      c = Math.min(c, b.min.y);
    }
    return c;
  }
  function findLedge(p, r, dirX, dirZ) {
    for (const b of boxes) {
      if (!b.active || b.barrier || b.hazard) continue;
      const top = b.max.y;
      const hand = p.y + 1.75;
      if (top < hand - 0.45 || top > hand + 0.2 || top - p.y < 1.2) continue;
      const cx = clamp(p.x, b.min.x, b.max.x), cz = clamp(p.z, b.min.z, b.max.z);
      const dx = p.x - cx, dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < 0.01 || d > r + 0.25) continue;
      const nx = dx / d, nz = dz / d;
      if (dirX * -nx + dirZ * -nz < 0.5) continue;
      return { top, nx, nz, x: cx + nx * (r + 0.02), z: cz + nz * (r + 0.02), box: b };
    }
    return null;
  }
  function hazardAt(p, r) {
    for (const b of boxes) {
      if (!b.hazard || !b.active) continue;
      if (p.y > b.max.y + 0.15 || p.y + 1.8 < b.min.y) continue;
      if (p.x + r < b.min.x || p.x - r > b.max.x || p.z + r < b.min.z || p.z - r > b.max.z) continue;
      return b;
    }
    return null;
  }
  function raycast(o, d, max, skipBarrier = false) {
    let best = max;
    const fl = level && level.floor !== undefined ? level.floor : null;
    if (fl !== null && d.y < -1e-4) { const t = (fl - o.y) / d.y; if (t > 0 && t < best) best = t; }
    for (const b of boxes) {
      if (!b.active || (skipBarrier && b.barrier)) continue;
      let tmin = 0, tmax = best;
      for (const ax of ['x', 'y', 'z']) {
        const inv = 1 / (d[ax] || 1e-9);
        let t1 = (b.min[ax] - o[ax]) * inv, t2 = (b.max[ax] - o[ax]) * inv;
        if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) break;
      }
      if (tmin <= tmax && tmin > 0 && tmin < best) best = tmin;
    }
    return best;
  }
  function clearLine(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const L = Math.hypot(dx, dy, dz) || 1e-6;
    return raycast(a, { x: dx / L, y: dy / L, z: dz / L }, L, true) >= L - 0.05;
  }
  function remove(b) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); group.remove(b.mesh); b.mesh.geometry.dispose(); }
  function setBarrier(b, on) { b.active = on; b.mesh.visible = on; }

  const api = {
    load, clear, fixedUpdate, update, box, slab, add, anim, mergeChildren, crystal, palm, water, light,
    groundAt, pushOut, ceilingAt, findLedge, hazardAt, raycast, clearLine, setBarrier, lensChanged, remove, toggleMold, get molds() { return molds; },
    get boxes() { return boxes; }, get level() { return level; }, get lastGround() { return lastGround; },
    get mats() { return M; }, trimColors, LENS_COL, bevelBox, detail,
    get killY() { return level ? (level.killY ?? -10) : -10; },
    get time() { return time; },
  };
  return api;
})();
