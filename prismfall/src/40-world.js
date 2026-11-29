/* ==========================================================================
   WORLD: graybox arena "Boot Sector Proving Ground", AABB collision, raycast
   ========================================================================== */
PF.world = (() => {
  const scene = PF.R.scene;
  const boxes = []; // {min:{x,y,z}, max:{x,y,z}}
  const group = new THREE.Group();
  scene.add(group);
  const ARENA_R = 30;
  const decor = [];

  /* ---------- floor grid texture ---------- */
  function gridTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#2a2740'; g.fillRect(0, 0, 256, 256);
    // subtle tile noise
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    g.strokeStyle = 'rgba(180,170,255,.16)'; g.lineWidth = 2;
    g.strokeRect(1, 1, 254, 254);
    g.strokeStyle = 'rgba(180,170,255,.06)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(ARENA_R, ARENA_R);
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const blockMat = new THREE.MeshStandardMaterial({ color: 0x8c88a8, roughness: 0.75, metalness: 0.05 });
  const blockMat2 = new THREE.MeshStandardMaterial({ color: 0x6d6990, roughness: 0.8 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x1a1830, transparent: true, opacity: 0.55 });
  const trimColors = [0xff5f8f, 0xffb84d, 0x5ff0c8, 0x5fa8ff, 0xb07cff];

  function addBox(x, y, z, w, h, d, opt = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, opt.mat || blockMat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true; m.receiveShadow = true;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
    m.add(e);
    if (opt.trim !== undefined) {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04), PF.R.mats.glow(trimColors[opt.trim % 5]));
      tr.position.y = h / 2 - 0.03;
      m.add(tr);
    }
    group.add(m);
    if (!opt.noCollide) boxes.push({ min: { x: x - w / 2, y, z: z - d / 2 }, max: { x: x + w / 2, y: y + h, z: z + d / 2 }, mesh: m });
    return m;
  }

  function build() {
    // floor disc
    const floor = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R + 14, 96), new THREE.MeshStandardMaterial({ map: gridTexture(), roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    // glowing boundary ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ARENA_R, 0.08, 8, 160), PF.R.mats.glow(0x9a8cff));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.05;
    group.add(ring);

    // outer wall: segmented monoliths (collide)
    const N = 28;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const r = ARENA_R + 2.2;
      const h = 3 + ((i * 7) % 5) * 0.9;
      addBox(Math.sin(a) * r, 0, Math.cos(a) * r, 4.2, h, 4.2, { mat: blockMat2, trim: i });
    }

    // central dais with steps (step-up handles these)
    addBox(0, 0, 0, 9, 0.4, 9, { trim: 3 });
    addBox(0, 0.4, 0, 6.6, 0.4, 6.6);
    addBox(0, 0.8, 0, 4.2, 0.4, 4.2, { trim: 1 });

    // ledge-grab pillars
    addBox(-11, 0, -8, 2.4, 2.3, 2.4, { trim: 0 });
    addBox(11, 0, -8, 2.4, 2.3, 2.4, { trim: 2 });
    addBox(-11, 0, 9, 2.4, 3.4, 2.4, { trim: 4 });
    addBox(11, 0, 9, 3.2, 1.2, 3.2, { trim: 1 });
    // jump course: rising floating blocks
    const course = [[-19, 1.0, -2], [-21, 2.0, -6.5], [-18, 3.0, -11], [-13.5, 4.0, -14.5], [-8, 4.6, -18]];
    course.forEach(([x, y, z], i) => addBox(x, y, z, 2.6, 0.5, 2.6, { trim: i }));
    // low cover walls
    addBox(4, 0, 15, 7, 1.1, 1, {});
    addBox(-5, 0, -16, 1, 1.1, 6, {});
    addBox(19, 0, 0, 1, 1.6, 8, { trim: 3 });
    // high perch with a ramp of steps
    for (let i = 0; i < 6; i++) addBox(16, 0, -16.6 + i * 0.9, 3, 0.4 * (6 - i), 0.9, {});
    addBox(16, 0, -19, 5, 2.4, 4, { trim: 2 });

    // floating prism crystals (decor, no collide)
    const cg = new THREE.OctahedronGeometry(1, 0);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const r = ARENA_R + 9 + (i % 3) * 4;
      const mat = new THREE.MeshStandardMaterial({ color: trimColors[i % 5], emissive: trimColors[i % 5], emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.3, flatShading: true });
      const m = new THREE.Mesh(cg, mat);
      const s = 1.2 + (i % 4) * 0.6;
      m.scale.set(s * 0.6, s * 1.6, s * 0.6);
      m.position.set(Math.sin(a) * r, 6 + (i % 5) * 2.5, Math.cos(a) * r);
      m.userData.base = m.position.y; m.userData.ph = i;
      group.add(m);
      decor.push(m);
    }
    // central beacon
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xb07cff, emissiveIntensity: 1.4, flatShading: true }));
    beacon.position.set(0, 3.4, 0); beacon.userData.base = 3.4; beacon.userData.ph = 0; beacon.userData.beacon = true;
    group.add(beacon); decor.push(beacon);
    const bl = new THREE.PointLight(0xb07cff, 30, 14, 2);
    bl.position.set(0, 3.4, 0);
    group.add(bl);
  }

  function update(dt, t) {
    for (const m of decor) {
      m.position.y = m.userData.base + Math.sin(t * 0.7 + m.userData.ph) * 0.4;
      m.rotation.y += dt * (m.userData.beacon ? 1.2 : 0.25);
    }
  }

  /* ---------- collision queries (player/enemies are vertical cylinders) ---------- */
  const STEP_H = 0.45;
  // highest supporting surface under a circle whose feet are at y (allows step-up)
  function groundAt(x, z, r, y) {
    let g = 0;
    for (const b of boxes) {
      if (b.max.y > y + STEP_H) continue;
      if (x + r * 0.7 < b.min.x || x - r * 0.7 > b.max.x || z + r * 0.7 < b.min.z || z - r * 0.7 > b.max.z) continue;
      if (b.max.y > g) g = b.max.y;
    }
    return g;
  }
  // push circle out of boxes it intersects vertically; returns wall normal (or null)
  const nrm = { x: 0, z: 0 };
  function pushOut(p, r, h, grounded = false) {
    let hitWall = null;
    for (let iter = 0; iter < 2; iter++) {
      for (const b of boxes) {
        if (b.max.y <= p.y + STEP_H * (grounded ? 1 : 0.15) || b.min.y >= p.y + h) continue;
        const cx = clamp(p.x, b.min.x, b.max.x), cz = clamp(p.z, b.min.z, b.max.z);
        let dx = p.x - cx, dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r;
          nrm.x = dx / d; nrm.z = dz / d;
        } else {
          // centre inside the box: push along least penetration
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
    // soft arena boundary
    const d = len2(p.x, p.z);
    if (d > ARENA_R + 1) { p.x *= (ARENA_R + 1) / d; p.z *= (ARENA_R + 1) / d; }
    return hitWall;
  }
  // lowest box bottom above head (for ceiling bumps)
  function ceilingAt(x, z, r, y, h) {
    let c = Infinity;
    for (const b of boxes) {
      if (b.min.y < y + h - 0.3 || b.min.y > y + h + 0.5) continue;
      if (x + r < b.min.x || x - r > b.max.x || z + r < b.min.z || z - r > b.max.z) continue;
      c = Math.min(c, b.min.y);
    }
    return c;
  }
  // find a ledge the player can grab: box top near hand height, player adjacent and outside
  function findLedge(p, r, dirX, dirZ) {
    for (const b of boxes) {
      const top = b.max.y;
      const hand = p.y + 1.75;
      if (top < hand - 0.45 || top > hand + 0.2 || top < 1.2) continue;
      const cx = clamp(p.x, b.min.x, b.max.x), cz = clamp(p.z, b.min.z, b.max.z);
      const dx = p.x - cx, dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < 0.01 || d > r + 0.25) continue;
      const nx = dx / d, nz = dz / d;
      if (dirX * -nx + dirZ * -nz < 0.5) continue; // must be pushing into the wall
      return { top, nx, nz, x: cx + nx * (r + 0.02), z: cz + nz * (r + 0.02) };
    }
    return null;
  }
  // ray vs boxes + floor; returns distance
  function raycast(o, d, max) {
    let best = max;
    if (d.y < -1e-4) { const t = -o.y / d.y; if (t > 0 && t < best) best = t; }
    for (const b of boxes) {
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
  // is there clear line of sight between two points (used by AI)
  function clearLine(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const L = Math.hypot(dx, dy, dz);
    return raycast(a, { x: dx / L, y: dy / L, z: dz / L }, L) >= L - 0.05;
  }

  return { build, update, boxes, groundAt, pushOut, ceilingAt, findLedge, raycast, clearLine, ARENA_R };
})();
