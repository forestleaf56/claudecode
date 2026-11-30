/* ==========================================================================
   FX: instanced particles, shockwave rings, weapon trails, telegraphs,
   screen flashes, floating damage numbers
   ========================================================================== */
PF.fx = (() => {
  const scene = PF.R.scene;
  const MAX = 600;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // glowing sparks (unlit, additive look) and solid shards (lit)
  function makePool(geo, mat) {
    const mesh = new THREE.InstancedMesh(geo, mat, MAX);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    for (let i = 0; i < MAX; i++) mesh.setColorAt(i, col.set(0xffffff));
    scene.add(mesh);
    return { mesh, list: [] };
  }
  const sparks = makePool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const shards = makePool(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.2, flatShading: true }));
  shards.mesh.castShadow = true;

  function emit(pool, o) {
    if (PF.R.tier.fx < 1 && Math.random() > PF.R.tier.fx) return; // low tier: fewer particles
    if (pool.list.length >= MAX) pool.list.shift();
    pool.list.push({
      x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0,
      life: o.life || 0.5, max: o.life || 0.5, size: o.size || 0.1, grav: o.grav ?? 0,
      drag: o.drag ?? 2, color: o.color ?? 0xffffff, rx: Math.random() * 6, ry: Math.random() * 6,
      spin: o.spin ?? 6, stretch: o.stretch ?? 1, bounce: o.bounce ?? false,
    });
  }
  function updatePool(pool, dt) {
    const L = pool.list;
    let n = 0;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.life -= dt;
      if (p.life <= 0) { L.splice(i, 1); continue; }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.bounce && p.y < p.size * 0.5) { p.y = p.size * 0.5; p.vy = Math.abs(p.vy) * 0.4; p.vx *= 0.7; p.vz *= 0.7; p.spin *= 0.7; }
      p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
    }
    for (const p of L) {
      const t = p.life / p.max;
      const s = p.size * (pool === sparks ? t : Math.min(1, t * 3));
      dummy.position.set(p.x, p.y, p.z);
      if (p.stretch > 1) {
        // orient along velocity
        dummy.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
        dummy.scale.set(s, s, s * p.stretch * (0.4 + Math.hypot(p.vx, p.vy, p.vz) * 0.08));
      } else {
        dummy.rotation.set(p.rx, p.ry, 0);
        dummy.scale.setScalar(s);
      }
      dummy.updateMatrix();
      pool.mesh.setMatrixAt(n, dummy.matrix);
      pool.mesh.setColorAt(n, col.set(p.color));
      n++;
    }
    pool.mesh.count = n;
    pool.mesh.instanceMatrix.needsUpdate = true;
    if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
  }

  /* ---------- rings (shockwaves) and ground telegraphs ---------- */
  const ringGeo = new THREE.RingGeometry(0.85, 1, 64);
  const discGeo = new THREE.CircleGeometry(1, 64);
  const rings = [];
  function ring(x, y, z, { color = 0xffffff, from = 0.2, to = 4, life = 0.4, opacity = 0.9, vertical = false } = {}) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), transparent: true, opacity, toneMapped: false, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(x, y, z);
    if (!vertical) m.rotation.x = -Math.PI / 2;
    scene.add(m);
    rings.push({ m, from, to, life, max: life, opacity });
  }
  // persistent telegraph disc controlled by owner
  function telegraph(radius, color = 0xff3060) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false }));
    const edge = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    const fill = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }));
    [disc, edge, fill].forEach((m) => { m.rotation.x = -Math.PI / 2; g.add(m); });
    edge.scale.setScalar(radius); disc.scale.setScalar(radius);
    g.visible = false;
    scene.add(g);
    return {
      group: g,
      show(x, y, z, progress) { g.visible = true; g.position.set(x, y + 0.04, z); fill.scale.setScalar(Math.max(0.01, radius * progress)); },
      hide() { g.visible = false; },
      dispose() { scene.remove(g); },
    };
  }

  /* ---------- weapon trail ribbon ---------- */
  function trail(color = 0xffffff, segs = 14) {
    const pos = new Float32Array(segs * 2 * 3);
    const alpha = new Float32Array(segs * 2);
    const idx = [];
    for (let i = 0; i < segs - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(color) } },
      vertexShader: 'attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor*3.0, vA*vA); }',
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const pts = []; // [{a:Vector3,b:Vector3}]
    let on = false;
    return {
      mesh,
      set color(c) { mat.uniforms.uColor.value.set(c); },
      start() { on = true; pts.length = 0; },
      stop() { on = false; },
      push(a, b) {
        if (on) { pts.unshift({ a: a.clone(), b: b.clone(), t: 1 }); if (pts.length > segs) pts.pop(); }
      },
      update(dt) {
        for (const p of pts) p.t -= dt * (on ? 3 : 7);
        while (pts.length && pts[pts.length - 1].t <= 0) pts.pop();
        for (let i = 0; i < segs; i++) {
          const p = pts[Math.min(i, pts.length - 1)];
          const k = i * 6;
          if (!p) { alpha[i * 2] = alpha[i * 2 + 1] = 0; continue; }
          pos[k] = p.a.x; pos[k + 1] = p.a.y; pos[k + 2] = p.a.z;
          pos[k + 3] = p.b.x; pos[k + 4] = p.b.y; pos[k + 5] = p.b.z;
          const f = i < pts.length ? Math.max(0, p.t) * (1 - i / segs) : 0;
          alpha[i * 2] = f * 0.15; alpha[i * 2 + 1] = f;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.alpha.needsUpdate = true;
      },
    };
  }

  /* ---------- presets ---------- */
  const PRISM = [0xff5f8f, 0xffb84d, 0x5ff0c8, 0x5fa8ff, 0xb07cff];
  const R = () => Math.random() - 0.5;
  const presets = {
    hit(x, y, z, dx, dz, power = 1, color = 0xffffff) {
      const n = 10 + power * 8;
      for (let i = 0; i < n; i++) {
        const sp = 6 + Math.random() * 10 * power;
        emit(sparks, { x, y, z, vx: (dx + R() * 1.6) * sp, vy: (Math.random() * 1.2 - 0.2) * sp * 0.6, vz: (dz + R() * 1.6) * sp, life: 0.18 + Math.random() * 0.25, size: 0.06 + Math.random() * 0.05, stretch: 5, drag: 5, grav: 8, color: i % 3 ? color : PRISM[i % 5] });
      }
      ring(x, y, z, { color, from: 0.2, to: 1.4 + power * 0.6, life: 0.18, vertical: true });
    },
    parry(x, y, z) {
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2, e = R() * 2;
        const sp = 10 + Math.random() * 10;
        emit(sparks, { x, y, z, vx: Math.cos(a) * sp, vy: e * sp * 0.5, vz: Math.sin(a) * sp, life: 0.4, size: 0.08, stretch: 6, drag: 4, color: PRISM[i % 5] });
      }
      ring(x, y, z, { color: 0xffffff, from: 0.3, to: 5, life: 0.35 });
      ring(x, y, z, { color: 0xffd88a, from: 0.2, to: 3, life: 0.3, vertical: true });
    },
    shatter(x, y, z, color, n = 16, scale = 1) {
      for (let i = 0; i < n; i++) {
        emit(shards, { x: x + R() * scale, y: y + R() * scale, z: z + R() * scale, vx: R() * 10, vy: 3 + Math.random() * 7, vz: R() * 10, life: 1.4 + Math.random() * 0.8, size: (0.12 + Math.random() * 0.22) * scale, grav: 20, drag: 0.6, spin: 10, bounce: true, color: i % 4 ? color : PRISM[i % 5] });
      }
      for (let i = 0; i < 24; i++) emit(sparks, { x, y, z, vx: R() * 14, vy: R() * 14, vz: R() * 14, life: 0.5, size: 0.08, stretch: 3, drag: 3, color: PRISM[i % 5] });
      ring(x, 0.1, z, { color, from: 0.3, to: 4 * scale, life: 0.5 });
    },
    dust(x, y, z, n = 8, s = 1) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        emit(shards, { x, y: y + 0.1, z, vx: Math.cos(a) * 3 * s, vy: 0.5 + Math.random(), vz: Math.sin(a) * 3 * s, life: 0.4, size: 0.08 + Math.random() * 0.06, drag: 4, grav: 2, color: 0x8c88a8, spin: 4 });
      }
    },
    slam(x, z, r) {
      ring(x, 0.1, z, { color: 0xff5f8f, from: 0.5, to: r * 1.2, life: 0.45 });
      ring(x, 0.1, z, { color: 0xffffff, from: 0.2, to: r, life: 0.3 });
      presets.dust(x, 0, z, 24, r * 0.6);
    },
    spawnPillar(x, z, color) {
      for (let i = 0; i < 30; i++) emit(sparks, { x: x + R() * 1.4, y: Math.random() * 0.5, z: z + R() * 1.4, vx: 0, vy: 6 + Math.random() * 8, vz: 0, life: 0.6 + Math.random() * 0.4, size: 0.07, stretch: 6, drag: 1, color: i % 2 ? color : PRISM[i % 5] });
      ring(x, 0.1, z, { color, from: 2, to: 0.2, life: 0.6 });
    },
    heal(x, y, z) {
      for (let i = 0; i < 24; i++) emit(sparks, { x: x + R(), y: y + Math.random() * 1.6, z: z + R(), vy: 2 + Math.random() * 2, life: 0.7, size: 0.07, color: 0x5ff0c8, drag: 1 });
    },
    charge(x, y, z) {
      const a = Math.random() * Math.PI * 2, r = 1.4;
      emit(sparks, { x: x + Math.cos(a) * r, y: y + R(), z: z + Math.sin(a) * r, vx: -Math.cos(a) * 5, vy: 0, vz: -Math.sin(a) * 5, life: 0.25, size: 0.06, stretch: 4, drag: 0, color: 0xffd88a });
    },
    afterimage(x, y, z) {
      for (let i = 0; i < 3; i++) emit(sparks, { x: x + R() * 0.6, y: y + 0.3 + Math.random() * 1.3, z: z + R() * 0.6, life: 0.3, size: 0.09, color: PRISM[(Math.random() * 5) | 0], drag: 2 });
    },
  };

  /* ---------- DOM: damage numbers, flashes ---------- */
  const dmgLayer = document.getElementById('dmgs');
  const nums = [];
  const v = new THREE.Vector3();
  function number(x, y, z, text, cls = '') {
    const el = document.createElement('div');
    el.className = 'dmg ' + cls;
    el.textContent = cls.includes('txt') ? t(String(text)) : text;
    dmgLayer.appendChild(el);
    nums.push({ el, x: x + R() * 0.5, y, z: z + R() * 0.5, t: 0, life: cls.includes('txt') ? 1.1 : 0.8, vx: R() * 40 });
    if (nums.length > 40) { nums[0].el.remove(); nums.shift(); }
  }
  function updateNumbers(dt) {
    const cam = PF.R.camera;
    for (let i = nums.length - 1; i >= 0; i--) {
      const n = nums[i];
      n.t += dt;
      if (n.t >= n.life) { n.el.remove(); nums.splice(i, 1); continue; }
      v.set(n.x, n.y, n.z).project(cam);
      if (v.z > 1) { n.el.style.opacity = 0; continue; }
      const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight;
      const k = n.t / n.life;
      const rise = -40 * easeOut(Math.min(1, k * 1.5));
      const sc = k < 0.12 ? 1.5 - k * 4 : 1;
      n.el.style.transform = `translate(${sx + n.vx * k}px,${sy + rise}px) translate(-50%,-50%) scale(${sc})`;
      n.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
    }
  }
  const flashEl = document.getElementById('flash');
  const hurtEl = document.getElementById('hurt');
  let flashA = 0, hurtA = 0;

  /* ---------- ambient motes: one Points cloud that wraps around the camera ---------- */
  let amb = null;
  function ambient(cfg) {
    if (amb) { scene.remove(amb.pts); amb.pts.geometry.dispose(); amb.pts.material.dispose(); amb = null; }
    if (!cfg) return;
    const n = Math.round(cfg.n * (PF.R.tier.fx < 1 ? 0.5 : 1)), BOX = 36;
    const pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * BOX; pos[i * 3 + 1] = (Math.random() - 0.5) * 16; pos[i * 3 + 2] = (Math.random() - 0.5) * BOX; seed[i] = Math.random() * 6.28; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const dark = cfg.dark;
    const mat = new THREE.PointsMaterial({ color: new THREE.Color(cfg.c).multiplyScalar(dark ? 1 : 2.2), size: cfg.size || 0.06, transparent: true, opacity: dark ? 0.6 : 0.85, depthWrite: false, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
    scene.add(pts);
    amb = { pts, pos, seed, n, BOX, cfg, t: 0 };
  }
  function updateAmbient(dt) {
    if (!amb) return;
    const c = PF.R.camera.position, { pos, seed, n, BOX, cfg } = amb;
    amb.t += dt;
    const sp = PF.Save.data.settings.reduceMotion ? 0.3 : 1;
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      pos[k] += Math.sin(amb.t * 0.5 + seed[i]) * (cfg.drift || 0.2) * dt * sp;
      pos[k + 1] += (cfg.vy || 0) * dt * sp;
      pos[k + 2] += Math.cos(amb.t * 0.4 + seed[i]) * (cfg.drift || 0.2) * dt * sp;
      // wrap into a box around the camera so the field never runs out
      for (const [ax, half] of [[0, BOX / 2], [1, 8], [2, BOX / 2]]) {
        const rel = pos[k + ax] - c.getComponent(ax);
        if (rel > half) pos[k + ax] -= half * 2; else if (rel < -half) pos[k + ax] += half * 2;
      }
    }
    amb.pts.geometry.attributes.position.needsUpdate = true;
  }
  const trails = [];
  return {
    ambient,
    emit: (kind, o) => emit(kind === 'shard' ? shards : sparks, o),
    ring, telegraph, presets, number,
    trail(c, s) { const t = trail(c, s); trails.push(t); return t; },
    flash(a = 0.5) { flashA = Math.max(flashA, PF.Save.data.settings.reduceFlash ? a * 0.25 : a); },
    hurt(a = 0.8) { hurtA = Math.max(hurtA, a); },
    update(dt) {
      updateAmbient(dt);
      updatePool(sparks, dt);
      updatePool(shards, dt);
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life -= dt;
        if (r.life <= 0) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
        const k = 1 - r.life / r.max;
        r.m.scale.setScalar(lerp(r.from, r.to, easeOut(k)));
        r.m.material.opacity = r.opacity * (1 - k);
      }
      for (const t of trails) t.update(dt);
      updateNumbers(dt);
      flashA = Math.max(0, flashA - dt * 4);
      hurtA = Math.max(0, hurtA - dt * 1.8);
      flashEl.style.opacity = flashA;
      hurtEl.style.opacity = hurtA;
    },
    clear() {
      sparks.list.length = 0; shards.list.length = 0;
      for (const n of nums) n.el.remove();
      nums.length = 0;
    },
  };
})();
