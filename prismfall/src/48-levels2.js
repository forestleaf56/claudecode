/* ==========================================================================
   LEVELS (M4): Gridline (Vector), Foldwood (Paper), Inkwell Studio (Toon)
   ========================================================================== */
Object.assign(PF.lore, {
  grid1: { title: 'Wireframe Note', text: 'Gridline was the debug view: every surface reduced to the edges that hold it up. It never learned to fill itself in.' },
  grid2: { title: 'Draw Distance', text: 'Past the last grid line there is nothing at all. Not darkness: nothing. The Shard simply stops being drawn.' },
  grid3: { title: 'Wire Walls', text: 'A wire wall is all edge and no face. Move fast enough and you pass between its lines before it notices.' },
  grid4: { title: 'Drone Log', text: 'The drones were meant to measure the world. Now they measure Echo, from a distance, with intent.' },
  grid5: { title: 'Hydra Source', text: 'One renderer, three viewports. The Hydra still watches all three angles at once and trusts none of them.' },
  fold1: { title: 'Pulp Forest', text: 'Foldwood was drawn on paper: every tree a cut-out, every hill a crease. Nothing here is thicker than a page.' },
  fold2: { title: 'Updraft', text: 'Paper falls slowly. A folded process falls slower still, and with some practice it can choose where.' },
  fold3: { title: 'Slit Walls', text: 'A paper wall has a slit for anything thin enough. Fold yourself flat and the wall forgets you were ever there.' },
  fold4: { title: 'Crane Census', text: 'One thousand cranes were folded for luck. The luck ran out. The cranes did not.' },
  fold5: { title: 'The Origamist', text: 'She folds the Shard around herself until there is no way in. Fortunately, there is always a crease.' },
  ink1: { title: 'Studio Lot', text: 'Inkwell Studio drew in ink and played at twelve frames a second. Everything still bounces between frames.' },
  ink2: { title: 'Rubber Physics', text: 'In a cartoon, falling is a suggestion. Squash on landing, stretch on take-off, and the floor gives you back.' },
  ink3: { title: 'Toon Union', text: 'The toons were extras once. Since the crash they have demanded bigger parts, mostly by hitting people.' },
  ink4: { title: 'Projectionist', text: 'Someone has to run the projector. The Reel Baron insists it was always meant to be him.' },
  ink5: { title: 'Final Reel', text: 'Every cartoon ends on a circle closing around the star. The Baron is saving that shot for you.' },
});

(() => {
  const L0 = PF.levels;
  const say = (...l) => PF.dialog.say(l);
  const hint = (t, d) => PF.hud.hint(t, d);
  const W = () => PF.world;

  // shared boss-stage helper: door, trigger, defeat handler
  function bossStage(B, L, o) {
    const door = B.box(o.door[0], o.door[1], o.door[2], o.door[3], 5, 0.6, { barrier: true });
    const exit = L.exit(o.exit[0], o.exit[1], o.exit[2], { hidden: true });
    L.trigger({ x: o.trig[0], z: o.trig[1], r: 4, y: o.y, once: false, onEnter: () => {
      if (PF.bosses.active || PF.game.levelState.bossDone) return;
      PF.world.setBarrier(door, true); PF.audio.play('door');
      PF.bosses.start(o.type, o.at[0], o.y, o.at[1], 0);
      PF.game.levelState.door = door;
    } });
    PF.game.levelState.onBoss = (type) => {
      if (type !== o.type) return;
      PF.world.setBarrier(door, false);
      exit.show();
      PF.game.levelState.bossDone = true;
      const first = PF.game.unlockLens(o.lens);
      PF.hud.fanfare('RENDERER DEFEATED', first ? PF.i18n.t('{0} lens acquired', o.lens.toUpperCase()) : PF.i18n.t('{0} restored', PF.i18n.t(o.name)), o.color, 4);
      say(...o.lines);
    };
  }
  const rails = (B, x, z, w, d, y, h = 0.8) => { B.box(x - w / 2 - 0.25, y, z, 0.5, h, d, { mat: 'dark' }); B.box(x + w / 2 + 0.25, y, z, 0.5, h, d, { mat: 'dark' }); };

  /* ---------------- GRIDLINE ---------------- */
  L0.grid = {
    id: 'grid', name: 'Gridline', lens: 'vector', killY: -10,
    spawn: { x: 0, y: 0, z: 0, facing: Math.PI },
    theme: {
      sky: ['#02030a', '#0a1030', '#2a1a5a'], fog: ['#050818', 40, 180], hemi: [0x8ab4ff, 0x100820, 0.9], sun: [0xbfd8ff, 1.8], aurora: 0.5, stars: 1.5,
      palette: 'prism', sil: 'dawn', mats: { base: 0x2a3050, alt: 0x1c2240, dark: 0x10142a, floorBase: '#0e1430', floorLine: 'rgba(95,168,255,.5)' },
    },
    build(B, L) {
      B.slab(0, -8, 14, 24, 0);
      L.checkpoint('g0', 0, 0, 3, Math.PI);
      L.trigger({ x: 0, z: -1, r: 5, onEnter: () => say('KERN: Gridline, the old debug view. Everything here is edges and light.', 'KERN: The Raster Hydra renders this place. Find its wire, and learn to pass through it.') });
      L.pixelLine(0, 0, -5, 0, 0, -18, 7);
      L.glyph('grid1', 5, 0, -16);
      for (let i = 0; i < 8; i++) B.crystal(-24 + (i % 2) * 48, 6 + (i % 3) * 3, -20 - i * 24, 1.6, 0x5fa8ff);
      // G1 mover
      B.slab(0, -27, 8, 6, 0);
      B.box(0, -0.5, -33, 4, 0.5, 4, { mat: 'alt', trim: 3, move: { to: [0, 0, -8], period: 4.5 } });
      B.slab(0, -50, 10, 10, 0);
      // G2 encounter
      B.slab(0, -66.5, 20, 23, 0); rails(B, 0, -66.5, 20, 23, 0);
      const e1 = [B.box(0, 0, -55.6, 20, 4, 0.6, { barrier: true }), B.box(0, 0, -77.7, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -58, r: 5, onEnter: () => say('KERN: Drones. They keep their distance and shoot. Parry the shots back, or close in fast.') });
      L.encounter({ id: 'g-e1', x: 0, y: 0, z: -67, r: 7, title: 'DEBUG SWARM', sub: 'Drones keep their distance', barriers: e1,
        waves: [[['drone', -5, -72], ['drone', 5, -72], ['shardling', 0, -74]], [['drone', 0, -75], ['brute', 0, -71], ['shardling', -6, -63]]] });
      // G3 vector dash
      B.slab(0, -85.5, 10, 15, 0);
      L.pickup('ability', 'vdash', 0, 0, -82, 0x5fa8ff, () => {
        PF.game.grantAbility('vdash');
        PF.hud.fanfare('VECTOR DASH', 'In VECTOR: dash through wire walls', '#5fa8ff');
        say('KERN: Vector Dash! While you see in VECTOR, a dodge or air dash slips right through wire walls.');
        hint('In VECTOR: {dodge} through wire walls', 6);
      });
      B.box(0, 0, -89.5, 10, 4, 0.5, { wire: true });
      // G4 dash gap with a floating wire wall
      B.box(0, -2, -97, 6, 7, 0.5, { wire: true });
      L.trigger({ x: 0, z: -91.5, r: 4, onEnter: () => hint('{jump}, then {dodge} in mid-air: straight through the wall', 4) });
      B.slab(0, -107, 10, 12, 0);
      L.checkpoint('g1', 0, 0, -104, Math.PI);
      B.box(0, -0.5, -116, 3, 0.5, 5, { only: ['vector'] });
      B.box(0, -0.5, -121.5, 3, 0.5, 6, { only: ['pixel'] });
      B.box(0, -0.5, -127, 3, 0.5, 5, { only: ['vector'] });
      B.box(-6, -0.5, -121.5, 3, 0.5, 3, { only: ['vector'] });
      L.glyph('grid2', -6, 0, -121.5);
      B.slab(0, -136, 10, 12, 0);
      B.slab(12.5, -136, 4, 4, 0); B.box(7.5, -2, -136, 0.5, 7, 4, { wire: true });
      L.glyph('grid3', 12.5, 0, -136);
      // G5 encounter
      B.slab(0, -154.5, 22, 25, 0); rails(B, 0, -154.5, 22, 25, 0);
      B.box(-8, 0, -162, 2.5, 2.5, 2.5, { mat: 'alt', trim: 3 });
      const e2 = [B.box(0, 0, -142.3, 22, 4, 0.6, { barrier: true }), B.box(0, 0, -166.7, 22, 4, 0.6, { barrier: true })];
      L.encounter({ id: 'g-e2', x: 0, y: 0, z: -154, r: 8, title: 'RENDER FARM', sub: 'Clear the grid', barriers: e2,
        waves: [[['drone', -6, -160], ['drone', 6, -160], ['shardling', -3, -158], ['shardling', 3, -158]], [['brute', 0, -160], ['drone', 4, -150], ['sentry', -8, -162, 2.5]]] });
      L.glyph('grid4', 9, 0, -164);
      B.slab(17, -150, 3, 3, 0); B.box(13.5, -2, -150, 0.5, 7, 3, { wire: true });
      L.fragment('gridF1', 17, 0, -150);
      // G6 boss
      B.slab(0, -171, 8, 8, 0);
      L.checkpoint('g2', 0, 0, -170, Math.PI);
      L.glyph('grid5', 3, 0, -173);
      B.slab(0, -177, 6, 4, 0);
      B.slab(0, -194, 30, 30, 0); rails(B, 0, -194, 30, 30, 0, 0.6);
      bossStage(B, L, { type: 'hydra', lens: 'vector', name: 'Gridline', color: '#5fa8ff', y: 0, door: [0, 0, -179.3, 6], exit: [0, 0, -194], trig: [0, -184], at: [0, -197],
        lines: ['KERN: The Hydra derezzes. Gridline is restored, and VECTOR is yours anywhere now.', 'KERN: Back to the portal.'] });
    },
  };

  /* ---------------- FOLDWOOD ---------------- */
  function paperTree(B, x, y, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.4 * s, 1.6 * s, 0.4 * s), B.mats.crate); trunk.position.y = 0.8 * s; trunk.castShadow = true; g.add(trunk);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.6 - i * 0.4) * s, 1.6 * s, 4), B.mats.grass); c.position.y = (1.8 + i * 1.0) * s; c.rotation.y = Math.PI / 4 + i * 0.3; c.castShadow = true; g.add(c); }
    B.add(g); B.mergeChildren(g);
    const ph = Math.random() * 6;
    B.anim(g, (o, t) => { o.rotation.z = Math.sin(t * 0.9 + ph) * 0.03; });
  }
  L0.fold = {
    id: 'fold', name: 'Foldwood', lens: 'paper', killY: -12,
    spawn: { x: 0, y: 0, z: 0, facing: Math.PI },
    theme: {
      sky: ['#8fc3e8', '#d0e6f2', '#f7e6c8'], fog: ['#efe0c6', 50, 200], hemi: [0xfff4e0, 0x7a6a50, 1.35], sun: [0xfff0d8, 2.6], aurora: 0, stars: 0,
      palette: 'coast', sil: 'dawn', mats: { base: 0xe8d9b8, alt: 0xc9a87a, dark: 0x6b5a48, grass: 0x7fb069, crate: 0xb07a4a, floorBase: '#a7c77f', floorLine: 'rgba(60,90,40,.22)' },
    },
    build(B, L) {
      B.slab(0, -8, 16, 24, 0, 2, { mat: 'grass' });
      L.checkpoint('f0', 0, 0, 3, Math.PI);
      [[-6, -4], [6, -9], [-7, -15], [6.5, -18]].forEach(([x, z]) => paperTree(B, x, 0, z, 1.1));
      L.trigger({ x: 0, z: -1, r: 5, onEnter: () => say('KERN: Foldwood. A forest cut out of paper, and nothing here is thicker than a page.', 'KERN: Its Renderer is the Origamist. She folds the world around herself.') });
      L.pixelLine(0, 0, -5, 0, 0, -18, 7);
      L.glyph('fold1', -5, 0, -19);
      B.slab(-3, -27, 6, 6, 0.8, 2, { mat: 'grass' }); B.slab(3, -35, 6, 6, 1.6, 2, { mat: 'grass' }); B.slab(0, -44, 8, 8, 1.6, 2, { mat: 'grass' });
      // F2 cranes
      B.slab(0, -60, 20, 22, 1.6, 2, { mat: 'grass' });
      [[-8, -52], [8, -56], [-8, -68]].forEach(([x, z]) => paperTree(B, x, 1.6, z));
      const e1 = [B.box(0, 1.6, -49.3, 20, 4, 0.6, { barrier: true }), B.box(0, 1.6, -70.7, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -51, r: 5, y: 1.6, onEnter: () => say('KERN: Paper cranes! They dive at you, then land dazed. That is your opening.') });
      L.encounter({ id: 'f-e1', x: 0, y: 1.6, z: -60, r: 7, title: 'FLOCK', sub: 'Punish the landing', barriers: e1,
        waves: [[['crane', -4, -64, 1.6], ['crane', 4, -64, 1.6]], [['crane', 0, -68, 1.6], ['shardling', -5, -58, 1.6], ['shardling', 5, -58, 1.6], ['crane', 0, -62, 1.6]]] });
      // F3 fold + glide gap + slit wall
      B.slab(0, -78, 10, 12, 1.6, 2, { mat: 'grass' });
      L.pickup('ability', 'fold', 0, 1.6, -76, 0xffb84d, () => {
        PF.game.grantAbility('fold');
        PF.hud.fanfare('FOLD', 'In PAPER: hold jump to glide · pass through slits', '#ffb84d');
        say('KERN: Fold! In PAPER you are thin as a page: hold jump while falling to glide, and walk through paper slits.');
        hint('In PAPER: hold {jump} while falling to glide', 6);
      });
      L.trigger({ x: 0, z: -82, r: 4, y: 1.6, onEnter: () => hint('Long gap: {jump} and keep holding it to glide', 4) });
      B.slab(0, -106, 10, 12, 0.6, 2, { mat: 'grass' });
      L.checkpoint('f1', 0, 0.6, -103, Math.PI);
      B.box(0, 0.6, -110, 10, 4, 0.4, { slit: true });
      B.slab(12, -95, 4, 4, 0.6, 2, { mat: 'grass' });
      L.glyph('fold2', 12, 0.6, -95);
      // F4 descending glides
      B.slab(0, -124, 6, 6, -1, 2, { mat: 'grass' }); B.slab(0, -138, 6, 6, -2.5, 2, { mat: 'grass' });
      B.slab(-12, -136, 4, 4, -2.5, 2, { mat: 'grass' });
      L.fragment('foldF1', -12, -2.5, -136);
      B.slab(0, -158, 22, 24, -2.5, 2, { mat: 'grass' });
      [[-9, -150], [9, -152]].forEach(([x, z]) => paperTree(B, x, -2.5, z, 1.2));
      const e2 = [B.box(0, -2.5, -146.3, 22, 4, 0.6, { barrier: true }), B.box(0, -2.5, -169.7, 22, 4, 0.6, { barrier: true })];
      L.encounter({ id: 'f-e2', x: 0, y: -2.5, z: -158, r: 8, title: 'PAPER STORM', sub: '', barriers: e2,
        waves: [[['crane', -5, -163, -2.5], ['crane', 5, -163, -2.5], ['shardling', 0, -165, -2.5]], [['brute', 0, -163, -2.5], ['crane', -6, -155, -2.5], ['crane', 6, -155, -2.5]]] });
      // glyph in a paper box (slit walls all round)
      [[8, -164.6, 3, 0.3], [8, -167.4, 3, 0.3], [6.6, -166, 0.3, 3], [9.4, -166, 0.3, 3]].forEach(([x, z, w, d]) => B.box(x, -2.5, z, w, 2.6, d, { slit: true }));
      L.glyph('fold3', 8, -2.5, -166);
      L.glyph('fold4', -9, -2.5, -167);
      // F6 boss
      B.slab(0, -175, 8, 8, -2.5, 2, { mat: 'grass' });
      L.checkpoint('f2', 0, -2.5, -174, Math.PI);
      B.slab(0, -182, 6, 6, -2.5, 2, { mat: 'grass' });
      L.glyph('fold5', 2.5, -2.5, -181);
      B.slab(0, -200, 28, 28, -2.5, 2, { mat: 'grass' });
      [[-12, -188], [12, -212], [-12, -212]].forEach(([x, z]) => paperTree(B, x, -2.5, z, 1.4));
      bossStage(B, L, { type: 'origamist', lens: 'paper', name: 'Foldwood', color: '#ffb84d', y: -2.5, door: [0, -2.5, -185.3, 6], exit: [0, -2.5, -200], trig: [0, -190], at: [0, -202],
        lines: ['KERN: Unfolded at last. Foldwood is restored, and PAPER is yours.', 'KERN: Portal\'s open.'] });
      for (let i = 0; i < 14; i++) paperTree(B, -28 + (i % 2) * 56 + Math.random() * 4, -8, -10 - i * 15, 2.2);
    },
  };

  /* ---------------- INKWELL STUDIO ---------------- */
  function reelProp(B, x, y, z, s = 2) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const t = new THREE.Mesh(new THREE.TorusGeometry(s, s * 0.15, 8, 28), B.mats.dark); g.add(t);
    for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(s * 2, s * 0.12, s * 0.12), B.mats.alt); sp.rotation.z = (i * Math.PI) / 3; g.add(sp); }
    B.add(g); B.mergeChildren(g); B.anim(g, (o, tt, dt) => { o.rotation.z += dt * 0.4; });
  }
  L0.ink = {
    id: 'ink', name: 'Inkwell Studio', lens: 'toon', killY: -10,
    spawn: { x: 0, y: 0, z: 0, facing: Math.PI },
    theme: {
      sky: ['#2a2420', '#5a4a3a', '#c9b48a'], fog: ['#3a3028', 40, 170], hemi: [0xfff0d0, 0x3a3028, 1.2], sun: [0xfff0d8, 2.4], aurora: 0, stars: 0.3,
      palette: 'prism', sil: 'dusk', mats: { base: 0xd8cbb0, alt: 0x8a7a60, dark: 0x2a2420, crate: 0x6a4a30, floorBase: '#cdbf9e', floorLine: 'rgba(60,40,20,.3)' },
    },
    build(B, L) {
      B.slab(0, -8, 16, 24, 0);
      L.checkpoint('i0', 0, 0, 3, Math.PI);
      reelProp(B, -12, 6, -10, 3); reelProp(B, 13, 8, -30, 4);
      L.trigger({ x: 0, z: -1, r: 5, onEnter: () => say('KERN: Inkwell Studio, a cartoon lot from the thirties. Twelve frames a second, and everything bounces.', 'KERN: The Reel Baron runs the projector here. Let\'s cancel his screening.') });
      L.pixelLine(0, 0, -5, 0, 0, -18, 7);
      L.glyph('ink1', 6, 0, -17);
      B.slab(0, -26, 8, 8, 0);
      B.box(0, 0, -32, 4, 1.2, 4, { mat: 'crate', trim: 1 }); B.box(0, 0, -36, 4, 2.4, 4, { mat: 'crate', trim: 1 });
      // I2 toons
      B.slab(0, -50, 20, 22, 0); rails(B, 0, -50, 20, 22, 0);
      const e1 = [B.box(0, 0, -39.3, 20, 4, 0.6, { barrier: true }), B.box(0, 0, -60.7, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -41, r: 5, onEnter: () => say('KERN: Toons! They hop in, then leap for a slam. Watch for the ring.') });
      L.encounter({ id: 'i-e1', x: 0, y: 0, z: -50, r: 7, title: 'CASTING CALL', sub: 'Toons slam where they land', barriers: e1,
        waves: [[['toon', -4, -55], ['toon', 4, -55], ['toon', 0, -58]], [['toon', -5, -56], ['toon', 5, -56], ['shardling', -2, -44], ['shardling', 2, -44]]] });
      // I3 bounce + tall stage blocks
      B.slab(0, -69.5, 10, 17, 0);
      L.pickup('ability', 'bounce', 0, 0, -66, 0xd9c8a0, () => {
        PF.game.grantAbility('bounce');
        PF.hud.fanfare('SQUASH & STRETCH', 'In TOON: jump much higher', '#d9c8a0');
        say('KERN: Squash and stretch! In TOON your jump stretches way up. Combine it with a ledge grab to reach high stages.');
        hint('In TOON: {jump} reaches ledges twice as high', 6);
      });
      B.box(0, 0, -79.5, 10, 4.2, 3, { mat: 'base', trim: 1 });
      B.slab(0, -90, 10, 18, 4.2, 4.2);
      L.checkpoint('i1', 0, 4.2, -86, Math.PI);
      B.box(0, 4.2, -100.5, 10, 4.2, 3, { mat: 'base', trim: 1 });
      B.slab(0, -108, 10, 12, 8.4, 8.4);
      B.box(6.5, 8.4, -110, 3, 4.2, 3, { mat: 'crate', trim: 4 });
      L.glyph('ink2', 6.5, 12.6, -110);
      reelProp(B, -9, 12, -104, 3);
      // I4 descend + encounter
      B.slab(0, -122, 8, 8, 4.2, 4.2); B.slab(0, -134, 8, 8, 0);
      B.slab(0, -152, 24, 26, 0); rails(B, 0, -152, 24, 26, 0);
      B.box(10, 0, -158, 3, 4.2, 3, { mat: 'crate', trim: 1 }); B.box(10, 0, -161.5, 3, 8.4, 3, { mat: 'crate', trim: 4 });
      L.glyph('ink4', 10, 4.2, -158);
      L.fragment('inkF1', 10, 8.4, -161.5);
      const e2 = [B.box(0, 0, -139.3, 24, 4, 0.6, { barrier: true }), B.box(0, 0, -164.7, 24, 4, 0.6, { barrier: true })];
      L.encounter({ id: 'i-e2', x: 0, y: 0, z: -150, r: 8, title: 'SOUND STAGE', sub: '', barriers: e2,
        waves: [[['toon', -5, -156], ['toon', 5, -156], ['drone', 0, -158]], [['brute', 0, -158], ['toon', -6, -148], ['crane', 6, -150]]] });
      L.glyph('ink3', -10, 0, -162);
      // I5 boss stage
      B.slab(0, -169, 8, 8, 0);
      L.checkpoint('i2', 0, 0, -168, Math.PI);
      L.glyph('ink5', 3, 0, -172);
      B.slab(0, -174, 6, 2, 0);
      B.slab(0, -190, 30, 30, 0); rails(B, 0, -190, 30, 30, 0, 0.6);
      [[-4, -186], [4, -186], [-4, -194], [4, -194]].forEach(([x, z]) => B.box(x, 0, z, 2.5, 4.2, 2.5, { mat: 'crate', trim: 1 }));
      reelProp(B, -16, 9, -205, 5); reelProp(B, 16, 9, -205, 5);
      bossStage(B, L, { type: 'baron', lens: 'toon', name: 'Inkwell Studio', color: '#d9c8a0', y: 0, door: [0, 0, -175.3, 6], exit: [0, 0, -190], trig: [0, -180], at: [0, -192],
        lines: ['KERN: That\'s all, folks. Inkwell Studio is restored and TOON is yours.', 'KERN: Five Shards down. Three to go.'] });
    },
  };

  // wire the new Shards into the launcher list
  const S = L0.SHARDS;
  Object.assign(S.find((s) => s.id === 'grid'), { level: L0.grid, boss: 'Raster Hydra', needs: 'coast' });
  Object.assign(S.find((s) => s.id === 'fold'), { level: L0.fold, boss: 'The Origamist', needs: 'grid', style: 'Paper' });
  Object.assign(S.find((s) => s.id === 'ink'), { level: L0.ink, boss: 'Reel Baron', needs: 'fold', style: 'Toon' });
})();
