/* ==========================================================================
   STYLE GALLERY (M8): six post-game time-trial rooms, each drawn in one of
   the remaining arcade styles. Collect six frames, then reach the portal.
   One course generator builds the geometry, the frames and the bot route.
   ========================================================================== */
(() => {
  const L0 = PF.levels;
  const ROOMS = [
    { id: 'popart', name: 'Pop Art Room', lens: 'popart', feature: 'movers', par: 30, foes: [['shardling', -3], ['shardling', 3], ['shardling', 0]],
      theme: { sky: ['#ffd84d', '#ff8f5f', '#ff4f7a'], fog: ['#ffb070', 60, 220], hemi: [0xffffff, 0x804040, 1.3], sun: [0xffffff, 2.4], palette: 'prism', sil: 'dawn', mats: { base: 0xffd84d, alt: 0xff4f7a, dark: 0x1a1a40, floorBase: '#fff2c0', floorLine: 'rgba(255,80,120,.4)' } },
      decor: 'dots' },
    { id: 'vapor', name: 'Vaporwave Room', lens: 'vapor', feature: 'pillars', par: 28, foes: [['shardling', -3], ['drone', 0], ['shardling', 3]],
      theme: { sky: ['#1a0838', '#7a2a8a', '#ff7ad9'], fog: ['#6a2a7a', 50, 220], hemi: [0xffc0ff, 0x200840, 1.2], sun: [0xff9ad9, 2.2], palette: 'prism', sil: 'dusk', mats: { base: 0x3a1a6a, alt: 0xff7ad9, dark: 0x100820, floorBase: '#2a1050', floorLine: 'rgba(80,240,255,.5)' } },
      decor: 'columns' },
    { id: 'bauhaus', name: 'Bauhaus Room', lens: 'bauhaus', feature: 'stairs', par: 30, foes: [['brute', 0], ['shardling', -4], ['shardling', 4]],
      theme: { sky: ['#f2ead6', '#efe4cc', '#e8dcc0'], fog: ['#efe6d0', 70, 240], hemi: [0xffffff, 0x807060, 1.3], sun: [0xffffff, 2.6], palette: 'prism', sil: 'dawn', mats: { base: 0xf2ead6, alt: 0xdb2a1e, dark: 0x1a1a1a, floorBase: '#f4ecd8', floorLine: 'rgba(20,20,20,.35)' } },
      decor: 'forms' },
    { id: 'pointil', name: 'Pointillist Garden', lens: 'pointil', feature: 'hazards', par: 28, foes: [['toon', -3], ['shardling', 3], ['toon', 0]],
      theme: { sky: ['#9fc8f0', '#d8e8f0', '#fff0c8'], fog: ['#d8e8d0', 60, 220], hemi: [0xfff8e0, 0x406030, 1.3], sun: [0xfff0d0, 2.4], palette: 'prism', sil: 'dawn', mats: { base: 0x8fbf6a, alt: 0xe0a040, dark: 0x3a5a2a, floorBase: '#a8d080', floorLine: 'rgba(60,100,40,.35)' } },
      decor: 'trees' },
    { id: 'papyrus', name: 'Papyrus Hall', lens: 'papyrus', feature: 'stairs', par: 30, foes: [['crab', 0], ['shardling', -3], ['shardling', 3]],
      theme: { sky: ['#e8d8a8', '#f0e0b0', '#f8ecc8'], fog: ['#ecdcb0', 70, 240], hemi: [0xfff0d0, 0x705030, 1.2], sun: [0xffe8b0, 2.6], palette: 'prism', sil: 'dawn', mats: { base: 0xd9b46a, alt: 0xc0502a, dark: 0x2a4a8a, floorBase: '#e8d098', floorLine: 'rgba(120,70,30,.35)' } },
      decor: 'pyramids' },
    { id: 'comic', name: 'Comic Rooftops', lens: 'comic', feature: 'movers', par: 30, foes: [['brute', 0], ['toon', -3], ['shardling', 3]],
      theme: { sky: ['#3a6ae8', '#6a9af0', '#a8d0ff'], fog: ['#8ab8f0', 60, 220], hemi: [0xffffff, 0x304060, 1.3], sun: [0xffffff, 2.5], palette: 'prism', sil: 'dawn', mats: { base: 0xe8e0d0, alt: 0x4f8fff, dark: 0x1a1a2a, floorBase: '#d8d4c8', floorLine: 'rgba(30,40,80,.35)' } },
      decor: 'city' },
  ];

  // pure layout: platforms, frames, encounter, exit and the bot route
  function layout(R) {
    const plats = [], frames = [], route = [];
    const P = (x, z, w, d, top, o = {}) => { plats.push(Object.assign({ x, z, w, d, top }, o)); return plats[plats.length - 1]; };
    P(0, 0, 14, 14, 0);                                   // start
    route.push([0, -5]);
    // A: rising stepping stones
    let z = -7, y = 0;
    for (let i = 0; i < 4; i++) {
      z -= 1.8 + 1.7; y += 0.6;
      const x = i % 2 ? 0.8 : -0.8;
      P(x, z, 3.4, 3.4, y, { trim: i }); route.push([x, z]);
      if (i === 1) frames.push([x, y, z]);
      z -= 1.7;
    }
    // B: fight arena
    z -= 1.8; const az = z - 8, ay = y;
    P(0, az, 16, 16, ay); route.push([0, z - 2], [0, az], [0, az - 6]);
    const arena = { x: 0, y: ay, z: az };
    frames.push([0, ay, az - 6.6]);     // reward for clearing the fight: spawns at the locked gate
    frames.push([-5, ay, az + 5]);      // arena entrance
    z = az - 8;
    // C: the room's feature
    if (R.feature === 'movers') {
      P(0, z - 4, 4, 4, ay, { move: { to: [0, 0, -6], period: 4 }, mover: true });
      route.push([0, z + 1], [0, z - 4, null, true]);
      z -= 13.5;
      P(0, z - 5, 8, 10, ay); route.push([0, z - 1.5, null, true], [0, z - 4]); frames.push([0, ay, z - 6]); z -= 10;
    } else if (R.feature === 'pillars') {
      for (let i = 0; i < 4; i++) { z -= 2.0 + 1.4; const x = [0, 0.9, -0.9, 0][i]; P(x, z, 2.8, 2.8, ay, { trim: i + 1 }); route.push([x, z]); if (i === 2) frames.push([x, ay, z]); z -= 1.4; }
      z -= 2.0; P(0, z - 4, 8, 8, ay); route.push([0, z - 2]); z -= 8;
    } else if (R.feature === 'stairs') {
      z -= 0; let yy = ay;
      for (let i = 0; i < 5; i++) { yy += 0.8; P(0, z - 1.5, 6, 3, yy, { trim: i }); route.push([0, z - 1.5]); z -= 3; }
      frames.push([0, yy, z + 1.5]);
      for (let i = 0; i < 2; i++) { z -= 2.0; P(0, z - 1.5, 4, 3, yy, { trim: 2 }); route.push([0, z - 1.5]); z -= 3; }
      z -= 2.0; P(0, z - 4, 8, 8, yy); route.push([0, z - 2]); z -= 8; y = yy;
    } else if (R.feature === 'hazards') {
      P(0, z - 9, 8, 18, ay);
      for (let i = 0; i < 2; i++) P(0, z - 5 - i * 8, 8, 2, ay, { hazard: true, base: ay });
      route.push([0, z - 2], [0, z - 9], [0, z - 16]); frames.push([0, ay, z - 9]); z -= 18;
    }
    y = Math.max(y, ay);
    // D: final climb to the portal
    for (let i = 0; i < 3; i++) { z -= 1.8 + 1.7; y += 0.6; const x = i % 2 ? -0.8 : 0.8; P(x, z, 3.4, 3.4, y, { trim: i + 2 }); route.push([x, z]); if (i === 1) frames.push([x, y, z]); z -= 1.7; }
    z -= 1.8; const ez = z - 6;
    P(0, ez, 12, 12, y); route.push([0, z - 2], [0, ez + 3]);
    frames.push([-3, y, ez + 2]);
    const exit = [0, y, ez - 3];
    route.push([0, ez - 3]);
    return { plats, frames, arena, exit, route, killY: -12 };
  }

  function decorate(B, R, len) {
    const M = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.6 });
    const side = (i) => (i % 2 ? 1 : -1) * (16 + (i * 7) % 9);
    for (let i = 0; i < 12; i++) {
      const x = side(i), z = -i * (len / 12) - 4, s = 1 + (i % 3) * 0.6;
      let m;
      if (R.decor === 'dots') { m = new THREE.Mesh(new THREE.SphereGeometry(2.4 * s, 20, 14), M([0xff4f7a, 0x3d7aff, 0xffd84d][i % 3], 0.15)); m.position.set(x, 3 + (i % 4) * 2, z); }
      else if (R.decor === 'columns') { m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 10 * s, 14), M(0xf0e8ff, 0.1)); m.position.set(x, 5 * s - 6, z); }
      else if (R.decor === 'forms') { const g = [new THREE.BoxGeometry(4 * s, 4 * s, 4 * s), new THREE.CylinderGeometry(2 * s, 2 * s, 5 * s, 24), new THREE.ConeGeometry(2.5 * s, 5 * s, 3)][i % 3]; m = new THREE.Mesh(g, M([0xdb2a1e, 0xf2c018, 0x1e46a0, 0x1a1a1a][i % 4])); m.position.set(x, 2 * s - 1, z); m.rotation.y = i; }
      else if (R.decor === 'trees') { m = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 6, 8), M(0x6a4a2a)); tr.position.y = 1; m.add(tr); const cr = new THREE.Mesh(new THREE.SphereGeometry(3 * s, 16, 12), M([0x5f9f4a, 0x8fbf4a, 0xe0a040][i % 3])); cr.position.y = 5; m.add(cr); m.position.set(x, -2, z); }
      else if (R.decor === 'pyramids') { m = new THREE.Mesh(i % 3 ? new THREE.ConeGeometry(6 * s, 7 * s, 4) : new THREE.BoxGeometry(1.2, 12, 1.2), M(i % 3 ? 0xd9b46a : 0x2a4a8a)); m.position.set(x * 1.3, i % 3 ? 3.5 * s - 3 : 3, z); m.rotation.y = Math.PI / 4; }
      else if (R.decor === 'city') { const h = 10 + (i * 5) % 14; m = new THREE.Mesh(new THREE.BoxGeometry(6, h, 6), M([0xe8e0d0, 0xf0c040, 0x4f8fff, 0xe05050][i % 4])); m.position.set(x * 1.2, h / 2 - 8, z); }
      m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      B.add(m);
    }
    // a gallery frame floor far below, so the void reads as a room
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: R.theme.mats.dark, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -14, -len / 2); floor.receiveShadow = true; B.add(floor);
  }

  function makeRoom(R) {
    const lay = layout(R);
    const id = 'gal_' + R.id;
    return {
      id, name: R.name, lens: R.lens, gallery: R, killY: lay.killY, route: lay.route, par: R.par,
      spawn: { x: 0, y: 0, z: 4, facing: Math.PI },
      theme: R.theme,
      build(B, L) {
        for (const p of lay.plats) {
          if (p.hazard) { B.box(p.x, p.base, p.z, p.w, 0.3, p.d, { hazard: true }); continue; }
          const th = p.move ? 0.6 : 1.5;
          B.box(p.x, p.top - th, p.z, p.w, th, p.d, Object.assign({ mat: p.trim !== undefined ? 'alt' : 'floor' }, p.trim !== undefined ? { trim: p.trim } : {}, p.move ? { move: p.move, mat: 'alt', trim: 3 } : {}));
        }
        decorate(B, R, -lay.exit[2]);
        const ex = L.exit(lay.exit[0], lay.exit[1], lay.exit[2], { hidden: true });
        const st = PF.game.levelState;
        st.frames = 0; st.frameTotal = 6;
        const col = PF.world.LENS_COL[R.lens];
        const got = () => {
          st.frames++;
          PF.hud.toast(PF.i18n.t('FRAME {0}/{1}', st.frames, st.frameTotal), '', '#' + col.toString(16).padStart(6, '0'));
          if (st.frames >= st.frameTotal) { ex.show(); PF.hud.banner(PF.i18n.t('GALLERY COMPLETE'), PF.i18n.t('Reach the portal'), 1.6); }
        };
        lay.frames.forEach(([x, y, z], i) => { if (i !== 1) L.pickup('frame', id + '-f' + i, x, y, z, col, got); });
        // the arena exit locks until the fight is won (the encounter watchdog guarantees it opens)
        const gate = B.box(0, lay.arena.y, lay.arena.z - 7.7, 16, 4, 0.6, { barrier: true });
        const a = lay.arena;
        L.encounter({ id: id + '-e', x: a.x, y: a.y, z: a.z, r: 7, barriers: [gate], title: PF.i18n.t(R.name).toUpperCase(), sub: PF.i18n.t('Clear the room for a frame'),
          waves: [R.foes.map(([t, x], k) => [t, x, a.z - 4 - k])],
          onClear: () => { const f = lay.frames[1]; L.pickup('frame', id + '-f1', f[0], f[1], f[2], col, got); } });
        L.checkpoint(id + '-c1', 0, a.y, a.z + 6, Math.PI);
      },
    };
  }
  L0.GALLERY = ROOMS.map((R) => { const lv = makeRoom(R); L0[lv.id] = lv; return { id: R.id, level: lv.id, name: R.name, lens: R.lens, par: R.par }; });
})();
