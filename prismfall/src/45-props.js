/* ==========================================================================
   PROPS: checkpoints, collectibles (pixels, glyphs, fragments), lens/ability
   pickups, trigger zones, combat encounters with barrier walls and waves,
   exit portal. Everything here is created by a level's build() and wiped on
   level load.
   ========================================================================== */
PF.props = (() => {
  const fx = new Proxy({}, { get: (_, k) => PF.fx[k] }); // fx loads after this module
  const scene = PF.R.scene;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);
  let group = new THREE.Group(); scene.add(group);
  let items = [], triggers = [], encounters = [], pixels = [];
  let checkpoint = null;
  let levelPixels = 0;
  const v3 = new THREE.Vector3();

  const G = {
    pixel: new THREE.BoxGeometry(0.22, 0.22, 0.22),
    glyph: new THREE.BoxGeometry(0.7, 0.95, 0.08),
    frag: new THREE.OctahedronGeometry(0.45, 0),
    pylon: new THREE.OctahedronGeometry(0.32, 0),
    base: new THREE.CylinderGeometry(0.55, 0.75, 0.35, 8),
    ring: new THREE.TorusGeometry(1.5, 0.12, 8, 48),
    disc: new THREE.CircleGeometry(1.4, 40),
  };
  const shared = (m) => { m.userData.shared = true; return m; };
  const MAT = {
    pixel: shared(PF.R.mats.glow(0x5ff0c8, 3)),
    pixelGold: shared(PF.R.mats.glow(0xffd88a, 3)),
    glyph: shared(new THREE.MeshStandardMaterial({ color: 0x1a1830, emissive: 0xffd88a, emissiveIntensity: 0.15, roughness: 0.4, metalness: 0.5 })),
    frag: shared(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff5f8f, emissiveIntensity: 2.2, flatShading: true, roughness: 0.1 })),
    base: shared(new THREE.MeshStandardMaterial({ color: 0x3a3756, roughness: 0.6, metalness: 0.4 })),
    pylonOff: shared(new THREE.MeshStandardMaterial({ color: 0x555577, emissive: 0x222244, emissiveIntensity: 0.5, flatShading: true })),
    pylonOn: shared(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x5ff0c8, emissiveIntensity: 2.6, flatShading: true })),
  };
  // glyph face texture: a procedural rune
  function runeTexture(seed) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 88;
    const g = c.getContext('2d');
    g.fillStyle = '#120f22'; g.fillRect(0, 0, 64, 88);
    g.strokeStyle = '#ffd88a'; g.lineWidth = 4; g.lineCap = 'round';
    const r = PF.makeRng(seed);
    g.beginPath();
    for (let i = 0; i < 5; i++) { const x = 12 + r.int(0, 4) * 10, y = 14 + r.int(0, 6) * 10; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
    g.beginPath(); g.arc(32, 70, 6, 0, Math.PI * 2); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function slot() { return PF.Save.slot; }
  function clear() {
    scene.remove(group);
    group.traverse((o) => {
      if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) if (!m.userData.shared) { if (m.map) m.map.dispose(); m.dispose(); }
    });
    group = new THREE.Group(); scene.add(group);
    items = []; triggers = []; encounters = []; pixels = [];
    checkpoint = null; levelPixels = 0;
  }

  /* ---------- checkpoints ---------- */
  function checkpointProp(id, x, y, z, facing = Math.PI) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const b = new THREE.Mesh(G.base, MAT.base); b.position.y = 0.17; b.castShadow = true; g.add(b);
    const p = new THREE.Mesh(G.pylon, MAT.pylonOff); p.scale.set(1, 2.4, 1); p.position.y = 1.4; g.add(p);
    group.add(g);
    const it = { kind: 'checkpoint', id, x, y, z, facing, g, p, on: false };
    items.push(it);
    if (!checkpoint) activateCheckpoint(it, true); // first checkpoint is the level start
    return it;
  }
  function activateCheckpoint(it, silent) {
    for (const o of items) if (o.kind === 'checkpoint' && o !== it && o.on) { o.on = false; o.p.material = MAT.pylonOff; }
    it.on = true; it.p.material = MAT.pylonOn;
    checkpoint = { x: it.x, y: it.y, z: it.z + (Math.cos(it.facing) * 1.5), facing: it.facing, id: it.id };
    checkpoint.x = it.x + Math.sin(it.facing) * 1.5;
    if (!silent) {
      sfx('pickup'); fx.presets.spawnPillar(it.x, it.z, 0x5ff0c8);
      PF.hud.toast('CHECKPOINT', 'Progress saved', '#5ff0c8');
      PF.player.heal(PF.player.P.maxHp);
      PF.game.autosave();
    }
  }

  /* ---------- collectibles ---------- */
  function pixel(x, y, z, o = {}) {
    const m = new THREE.Mesh(G.pixel, o.gold ? MAT.pixelGold : MAT.pixel);
    m.position.set(x, y, z);
    group.add(m);
    const p = { m, x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, loose: !!o.loose, t: 0, value: o.gold ? 5 : 1, life: o.loose ? 20 : Infinity, ph: Math.random() * 6 };
    pixels.push(p);
    return p;
  }
  function pixelLine(x0, y0, z0, x1, y1, z1, n) {
    for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : i / (n - 1); pixel(lerp(x0, x1, k), lerp(y0, y1, k) + 0.9, lerp(z0, z1, k)); }
  }
  function pixelRing(x, y, z, r, n) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pixel(x + Math.cos(a) * r, y + 0.9, z + Math.sin(a) * r); } }
  function dropPixels(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 3;
      pixel(x, y + 1, z, { loose: true, vx: Math.cos(a) * s, vy: 5 + Math.random() * 4, vz: Math.sin(a) * s, gold: n >= 8 && i === 0 });
    }
  }
  function glyph(id, x, y, z) {
    const sl = slot();
    const have = sl && sl.glyphs.includes(id);
    const mats = [MAT.glyph, MAT.glyph, MAT.glyph, MAT.glyph, new THREE.MeshStandardMaterial({ map: runeTexture(id.length * 977 + id.charCodeAt(id.length - 1) * 31), emissive: 0xffd88a, emissiveMap: null, emissiveIntensity: 0.0 }), MAT.glyph];
    const m = new THREE.Mesh(G.glyph, have ? MAT.glyph : mats);
    m.position.set(x, y + 1.2, z);
    if (have) { m.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, wireframe: true }); }
    group.add(m);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.03, 6, 32), have ? new THREE.MeshBasicMaterial({ visible: false }) : PF.R.mats.glow(0xffd88a, 3));
    m.add(halo);
    items.push({ kind: 'glyph', id, x, y: y + 1.2, z, m, taken: have });
  }
  function fragment(id, x, y, z) {
    const sl = slot();
    if (sl && sl.fragments.includes(id)) return;
    const m = new THREE.Mesh(G.frag, MAT.frag); m.scale.set(0.8, 1.4, 0.8);
    m.position.set(x, y + 1.3, z); m.castShadow = true;
    group.add(m);
    const l = new THREE.PointLight(0xff5f8f, 12, 6, 2); l.position.set(x, y + 1.3, z); group.add(l);
    items.push({ kind: 'fragment', id, x, y: y + 1.3, z, m, l, taken: false });
  }
  function pickup(kind, id, x, y, z, color, onCollect) {
    const g = new THREE.Group(); g.position.set(x, y + 1.4, z);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 3, flatShading: true }));
    g.add(core);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.04, 6, 48), PF.R.mats.glow(color, 3)); g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.03, 6, 48), PF.R.mats.glow(0xffffff, 2)); g.add(r2);
    group.add(g);
    const l = new THREE.PointLight(color, 25, 9, 2); l.position.copy(g.position); group.add(l);
    items.push({ kind: 'pickup', sub: kind, id, x, y: y + 1.4, z, g, core, r1, r2, l, color, onCollect, taken: false });
  }

  /* ---------- lens-phased collectibles: palette swatches, developer notes ---------- */
  // visible and collectable only in their lens; a faint spark trail hints at them in any other lens
  function phased(kind, id, x, y, z, lens, have) {
    const col = PF.world.LENS_COL[lens] || 0xffffff;
    const g = new THREE.Group(); g.position.set(x, y + 1.3, z);
    if (kind === 'swatch') {
      const O = PF.meta.OUTFITS[id] || PF.meta.OUTFITS.default;
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.06), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 0.5 }));
      g.add(card);
      [O.suit, O.scarf, O.visor].forEach((c, i) => { const chip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.08), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 })); chip.position.y = 0.28 - i * 0.28; g.add(chip); });
    } else {
      const disk = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.08), new THREE.MeshStandardMaterial({ color: 0x222233, emissive: col, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.4 }));
      g.add(disk);
      const label = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.1), PF.R.mats.glow(0xffffff, 1.6)); label.position.y = -0.12; g.add(label);
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.1), PF.R.mats.glow(col, 2.5)); shutter.position.y = 0.25; g.add(shutter);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.03, 6, 32), PF.R.mats.glow(col, 3)); g.add(halo);
    if (have) g.traverse((o) => { if (o.material) { o.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, wireframe: true }); } });
    group.add(g);
    const it = { kind, id, x, y: y + 1.3, z, g, lens, col, taken: have, have, sparkT: Math.random() };
    g.visible = PF.lens.st.to === lens;
    items.push(it);
    return it;
  }

  /* ---------- terminal nodes (Command) ---------- */
  function node(id, x, y, z, o = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.7), MAT.base); post.position.y = 0.7; post.castShadow = true; g.add(post);
    const scr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.12), PF.R.mats.glow(0x9bff9b, 2.5)); scr.position.set(0, 1.75, 0); scr.rotation.x = -0.25; g.add(scr);
    group.add(g);
    const it = { kind: 'node', id, x, y, z, g, scr, label: o.label || 'run', onRun: o.onRun, once: o.once !== false, used: false, hintT: 0 };
    items.push(it);
    return it;
  }
  function runNode(it) {
    it.used = true;
    it.scr.material.color.setRGB(4, 4, 4);
    setTimeout(() => it.scr.material.color.set(it.once ? 0x224422 : 0x9bff9b).multiplyScalar(it.once ? 1 : 2.5), 300);
    sfx('boot'); sfx('uiOk'); fx.ring(it.x, it.y + 1.75, it.z, { color: 0x9bff9b, from: 0.3, to: 2.5, life: 0.35, vertical: true });
    PF.hud.toast('> ' + it.label, 'command executed', '#9bff9b');
    if (it.onRun) it.onRun(it);
    if (!it.once) it.used = false;
  }

  /* ---------- trigger zones ---------- */
  function trigger(o) { triggers.push(Object.assign({ r: 3, h: 6, once: true, fired: false, y: 0 }, o)); }

  /* ---------- encounters ---------- */
  function encounter(o) {
    const e = Object.assign({ state: 'idle', wave: -1, queue: [], r: 6, y: 0 }, o);
    e.barriers = e.barriers || [];
    encounters.push(e);
    return e;
  }
  function startEncounter(e) {
    e.state = 'active'; e.wave = -1;
    e.barriers.forEach((b) => PF.world.setBarrier(b, true));
    sfx('wave');
    if (e.title) PF.hud.banner(e.title, e.sub || '', 1.8);
    nextWave(e);
    PF.events.emit('encounterStart', e);
  }
  function nextWave(e) {
    e.wave++;
    const w = e.waves[e.wave];
    e.queue = w.map((s, i) => ({ type: s[0], x: s[1], z: s[2], y: s[3] ?? e.y, elite: s[4], t: 0.3 + i * 0.35 }));
  }
  function updateEncounter(e, dt) {
    if (e.state !== 'active') return;
    for (let i = e.queue.length - 1; i >= 0; i--) {
      const q = e.queue[i]; q.t -= dt;
      if (q.t <= 0) { PF.enemies.spawn(q.type, q.x, q.z, q.y, { enc: e.id, elite: q.elite }); e.queue.splice(i, 1); }
    }
    if (e.queue.length) return;
    // watchdog: an encounter must never lock its barriers forever. Enemies that
    // end up far outside the arena or below it, or that nobody has touched for a
    // long time, are removed so the fight can always finish.
    const now = PF.world.time;
    for (const en of PF.enemies.list) {
      if (!en.alive || en.enc !== e.id) continue;
      const far = Math.hypot(en.pos.x - e.x, en.pos.z - e.z) > e.r + 14 || en.pos.y < e.y - 4;
      en.lostT = far ? (en.lostT || 0) + dt : 0;
      if (en.lostT > 2.5 || now - Math.max(en.lastHit || 0, en.born || 0) > 75) PF.enemies.killWhere((x) => x === en);
    }
    const alive = PF.enemies.list.some((en) => en.alive && en.enc === e.id);
    if (alive) return;
    if (e.wave < e.waves.length - 1) { nextWave(e); return; }
    e.state = 'cleared';
    e.barriers.forEach((b) => PF.world.setBarrier(b, false));
    PF.hud.banner('SECTOR SECURED', '', 1.6);
    sfx('pickup');
    if (e.onClear) e.onClear();
    PF.events.emit('encounterClear', e);
  }
  function resetActiveEncounters() {
    for (const e of encounters) {
      if (e.state !== 'active') continue;
      PF.enemies.killWhere((en) => en.enc === e.id);
      e.barriers.forEach((b) => PF.world.setBarrier(b, false));
      e.state = 'idle'; e.queue = [];
    }
  }

  /* ---------- exit portal ---------- */
  function exit(x, y, z, o = {}) {
    const g = new THREE.Group(); g.position.set(x, y + 1.8, z);
    const ring = new THREE.Mesh(G.ring, PF.R.mats.glow(0xffffff, 3)); g.add(ring);
    const disc = new THREE.Mesh(G.disc, new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `varying vec2 vUv; uniform float uT;
        void main(){ vec2 p = vUv-0.5; float r = length(p)*2.; float a = atan(p.y,p.x);
          vec3 c = 0.5+0.5*cos(6.2831*(vec3(0.,0.33,0.67)+r*1.5-uT*0.6+a*0.159));
          float sw = 0.5+0.5*sin(a*5.+r*12.-uT*4.);
          gl_FragColor = vec4(c*(1.5+sw), (1.-r)*0.85+0.1); }`,
    }));
    g.add(disc);
    group.add(g);
    const l = new THREE.PointLight(0xffffff, 30, 12, 2); l.position.copy(g.position); group.add(l);
    const it = { kind: 'exit', x, y, z, g, disc, ring, l, open: !o.hidden, armT: 0, wasOut: !!o.hidden ? false : true };
    g.visible = l.visible = it.open;
    items.push(it);
    return { show() { it.open = true; it.armT = 2.5; it.wasOut = false; g.visible = l.visible = true; fx.presets.spawnPillar(x, z, 0xffffff); sfx('spawn'); } };
  }

  /* ---------- per fixed step ---------- */
  function fixedUpdate(dt) {
    const P = PF.player.P;
    const alive = PF.player.alive;
    for (const it of items) {
      if (it.taken) continue;
      const d = Math.hypot(P.pos.x - it.x, P.pos.y + 1 - it.y, P.pos.z - it.z);
      if (it.kind === 'checkpoint') {
        if (!it.on && alive && Math.hypot(P.pos.x - it.x, P.pos.z - it.z) < 2.6 && Math.abs(P.pos.y - it.y) < 3) activateCheckpoint(it);
      } else if (it.kind === 'glyph' && d < 1.5 && alive) {
        it.taken = true; group.remove(it.m);
        const sl = slot(); if (sl && !sl.glyphs.includes(it.id)) sl.glyphs.push(it.id);
        const L = PF.lore[it.id] || { title: it.id };
        PF.hud.toast('GLYPH RECOVERED', L.title, '#ffd88a');
        sfx('pickup'); fx.presets.parry(it.x, it.y, it.z);
        PF.events.emit('glyph', it.id);
      } else if ((it.kind === 'swatch' || it.kind === 'note') && d < 1.6 && alive && PF.lens.st.to === it.lens) {
        it.taken = true; group.remove(it.g);
        sfx('pickup'); fx.presets.shatter(it.x, it.y, it.z, it.col, 18);
        PF.events.emit('collect', it);
      } else if (it.kind === 'fragment' && d < 1.6 && alive) {
        it.taken = true; group.remove(it.m); group.remove(it.l);
        const sl = slot(); if (sl && !sl.fragments.includes(it.id)) sl.fragments.push(it.id);
        PF.game.applyStats(); PF.player.heal(999);
        PF.hud.fanfare('HEART FRAGMENT', 'Maximum integrity +10', '#ff5f8f');
        PF.events.emit('fragment', it.id);
        sfx('wave'); fx.presets.shatter(it.x, it.y, it.z, 0xff5f8f, 20);
      } else if (it.kind === 'pickup' && (d < 1.8 || (Math.abs(P.pos.z - it.z) < 1.2 && Math.abs(P.pos.y + 1 - it.y) < 3 && Math.abs(P.pos.x - it.x) < 6)) && alive) {
        it.taken = true; group.remove(it.g); group.remove(it.l);
        fx.presets.shatter(it.x, it.y, it.z, it.color, 24); fx.flash(0.4); PF.cam.shake(0.3);
        sfx('wave');
        if (it.onCollect) it.onCollect();
      } else if (it.kind === 'node' && !it.used && alive) {
        it.hintT -= dt;
        if (Math.hypot(P.pos.x - it.x, P.pos.z - it.z) < 2.6 && Math.abs(P.pos.y - it.y) < 2) {
          if (PF.player.cmdActive()) {
            if (it.hintT <= 0) { PF.hud.hint(`<span class="mono">&gt; ${it.label}</span> · {interact} to run`, 0.6); it.hintT = 0.5; }
            if (PF.input.consume('interact')) runNode(it);
          } else if (it.hintT <= 0) { PF.hud.hint('Terminal node: run it in ASCII with Command', 0.6); it.hintT = 0.5; }
        }
      } else if (it.kind === 'exit' && it.open && alive) {
        // arm after a moment, and only fire when the player walks *into* it,
        // so victory lines play out even if the portal opens underfoot
        it.armT -= dt;
        const inside = Math.hypot(P.pos.x - it.x, P.pos.z - it.z) < 1.6 && Math.abs(P.pos.y - it.y) < 3;
        if (!inside) it.wasOut = true;
        if (inside && it.wasOut && it.armT <= 0) { it.taken = true; PF.game.completeLevel(); }
      }
    }
    for (const t of triggers) {
      if (t.fired && t.once) continue;
      const inside = Math.hypot(P.pos.x - t.x, P.pos.z - t.z) < t.r && P.pos.y > t.y - 1 && P.pos.y < t.y + t.h && alive;
      if (inside && !t.inside) { t.fired = true; t.onEnter && t.onEnter(t); }
      t.inside = inside;
    }
    for (const e of encounters) {
      if (e.state === 'idle' && alive && Math.hypot(P.pos.x - e.x, P.pos.z - e.z) < e.r && Math.abs(P.pos.y - e.y) < 4) startEncounter(e);
      updateEncounter(e, dt);
    }
    PF.input.consume('interact'); // drop stray presses away from nodes
    // pixels
    for (let i = pixels.length - 1; i >= 0; i--) {
      const p = pixels[i];
      p.t += dt; p.life -= dt;
      const dx = P.pos.x - p.x, dy = P.pos.y + 1 - p.y, dz = P.pos.z - p.z;
      const d = Math.hypot(dx, dy, dz);
      const mag = 2.6 * (PF.player.P.mod ? PF.player.P.mod.magnet : 1);
      if (alive && d < mag && (!p.loose || p.t > 0.4)) {
        const pull = 16 + Math.max(0, mag - d) * 10;
        p.vx = (dx / d) * pull; p.vy = (dy / d) * pull; p.vz = (dz / d) * pull; p.loose = true;
      } else if (p.loose) {
        p.vy -= 18 * dt; p.vx *= 0.97; p.vz *= 0.97;
      }
      if (p.loose) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const g = PF.world.groundAt(p.x, p.z, 0.1, p.y) + 0.15;
        if (p.y < g && g > -1e8) { p.y = g; p.vy = Math.abs(p.vy) * 0.4; }
      }
      if (alive && d < 0.9) {
        const pm = PF.player.P.mod ? PF.player.P.mod.pixelMul : 1;
        const v = p.value + (Math.random() < pm - 1 ? 1 : 0);
        levelPixels += v;
        const sl = slot(); if (sl) sl.pixels += v;
        PF.events.emit('pixels', p.value);
        if (Math.random() < 0.6) sfx('ui');
        group.remove(p.m); pixels.splice(i, 1); continue;
      }
      if (p.life <= 0 || p.y < PF.world.killY) { group.remove(p.m); pixels.splice(i, 1); }
    }
  }
  /* ---------- per frame (visual) ---------- */
  function update(dt, t) {
    for (const p of pixels) { p.m.position.set(p.x, p.y + (p.loose ? 0 : Math.sin(t * 3 + p.ph) * 0.12), p.z); p.m.rotation.set(t * 2 + p.ph, t * 3, 0); p.m.visible = p.life > 4 || Math.floor(t * 10) % 2 === 0; }
    for (const it of items) {
      if (it.taken) continue;
      if (it.kind === 'glyph') { it.m.rotation.y = t * 1.2; it.m.position.y = it.y + Math.sin(t * 2) * 0.12; }
      if (it.kind === 'swatch' || it.kind === 'note') {
        const on = PF.lens.st.to === it.lens;
        it.g.visible = on;
        if (on) { it.g.rotation.y = t * 1.4; it.g.position.y = it.y + Math.sin(t * 2.2) * 0.12; }
        else if ((it.sparkT -= dt) <= 0) {
          it.sparkT = 0.35;
          const P = PF.player.P;
          if (Math.hypot(P.pos.x - it.x, P.pos.z - it.z) < 14) fx.emit('spark', { x: it.x + (Math.random() - 0.5) * 0.6, y: it.y + (Math.random() - 0.5) * 0.6, z: it.z + (Math.random() - 0.5) * 0.6, vy: 0.8, life: 0.6, size: 0.09, color: it.col });
        }
      }
      if (it.kind === 'fragment') { it.m.rotation.y = t * 2; it.m.position.y = it.y + Math.sin(t * 2.4) * 0.15; }
      if (it.kind === 'pickup') { it.core.rotation.y = t * 2; it.r1.rotation.set(t * 1.3, t, 0); it.r2.rotation.set(-t * 0.9, 0, t * 0.7); it.g.position.y = it.y + Math.sin(t * 2) * 0.15; }
      if (it.kind === 'checkpoint') { it.p.rotation.y = t * (it.on ? 2 : 0.4); it.p.position.y = 1.4 + (it.on ? Math.sin(t * 3) * 0.1 : 0); }
      if (it.kind === 'exit' && it.open) { it.disc.material.uniforms.uT.value = t; it.ring.rotation.z = t; it.g.lookAt(PF.R.camera.position.x, it.g.position.y, PF.R.camera.position.z); }
    }
  }

  return {
    clear, fixedUpdate, update, node, runNode, phased, checkpoint: checkpointProp, pixel, pixelLine, pixelRing, dropPixels, glyph, fragment, pickup, trigger, encounter, exit,
    resetActiveEncounters, startEncounter,
    get respawnPoint() { return checkpoint; },
    get levelPixels() { return levelPixels; },
    get encounters() { return encounters; },
    get items() { return items; },
    counts() {
      const g = items.filter((i) => i.kind === 'glyph');
      return { glyphs: g.filter((i) => i.taken).length, glyphTotal: g.length };
    },
  };
})();
