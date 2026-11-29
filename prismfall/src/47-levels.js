/* ==========================================================================
   LEVELS: data + build scripts. Levels run toward -z; the player starts
   facing -z (facing = PI). B = world builder, L = props.
   ========================================================================== */
PF.lore = {
  boot1: { title: 'Boot Log 0x01', text: 'PRISM was built to draw one world perfectly. When the core overheated it tried to draw that world every way at once, and split.' },
  boot2: { title: 'Boot Log 0x02', text: 'Eight Shards drifted out of the core. Each one kept a single style and forgot the rest. Each one grew a Renderer to guard it.' },
  boot3: { title: 'Lens Theory', text: 'A lens is not a filter. In PRISM, how a thing is drawn decides whether it exists. Change the lens and the world changes its mind.' },
  boot4: { title: 'Self-Test Notes', text: 'POST checks every block of memory on startup. Since the crash it has been checking the same block forever, and failing.' },
  boot5: { title: 'Recovery Process', text: 'ECHO: a background process with no style of its own. That is why it can wear all of them.' },
  coast1: { title: 'Tide Table', text: 'The coast was a cartridge game once: sixteen colours, a beach, a castle, a king. When the Shard broke away it kept playing itself.' },
  coast2: { title: 'Crab Behaviour', text: 'Crab sprites were drawn facing forward only. Their backs were never finished, which is why they never let you see them.' },
  coast3: { title: 'Snap Cartridge', text: 'In a pixel world every position is rounded to the grid. Round up hard enough, mid-air, and you are standing on something.' },
  coast4: { title: 'Palette Memo', text: 'The Sprite King keeps two palettes and refuses to be hit in the wrong one. Royal privilege, or a rendering bug. Possibly both.' },
  coast5: { title: 'High Score', text: 'Someone set a high score on this coast long before the crash. The name is three letters. They are all question marks.' },
};

PF.levels = (() => {
  const W = () => PF.world;
  const say = (...l) => PF.dialog.say(l);
  const hint = (t, d) => PF.hud.hint(t, d);
  const Y = 0xffd88a;

  /* ---------------- ARENA (sandbox) ---------------- */
  const arena = {
    id: 'arena', name: 'Proving Ground', lens: 'prism', floor: 0, bounds: 31, killY: -10,
    spawn: { x: 0, y: 0, z: 12, facing: Math.PI },
    theme: { sky: ['#0a0a1a', '#291a42', '#8c4d73'], fog: ['#1b1733', 40, 140], hemi: [0xc8d4ff, 0x30243e, 1.1], sun: [0xffe6cc, 2.4], palette: 'prism', sil: 'dusk' },
    build(B) {
      const floor = new THREE.Mesh(new THREE.CircleGeometry(45, 96), B.mats.floor);
      B.mats.floor.map.repeat.set(30, 30);
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; B.add(floor);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(30, 0.08, 8, 160), PF.R.mats.glow(0x9a8cff)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; B.add(ring);
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = 32.2, h = 3 + ((i * 7) % 5) * 0.9; B.box(Math.sin(a) * r, 0, Math.cos(a) * r, 4.2, h, 4.2, { mat: 'alt', trim: i }); }
      B.box(0, 0, 0, 9, 0.4, 9, { trim: 3 }); B.box(0, 0.4, 0, 6.6, 0.4, 6.6); B.box(0, 0.8, 0, 4.2, 0.4, 4.2, { trim: 1 });
      B.box(-11, 0, -8, 2.4, 2.3, 2.4, { trim: 0 }); B.box(11, 0, -8, 2.4, 2.3, 2.4, { trim: 2 }); B.box(-11, 0, 9, 2.4, 3.4, 2.4, { trim: 4 }); B.box(11, 0, 9, 3.2, 1.2, 3.2, { trim: 1 });
      [[-19, 1.0, -2], [-21, 2.0, -6.5], [-18, 3.0, -11], [-13.5, 4.0, -14.5], [-8, 4.6, -18]].forEach(([x, y, z], i) => B.box(x, y, z, 2.6, 0.5, 2.6, { trim: i }));
      B.box(4, 0, 15, 7, 1.1, 1); B.box(-5, 0, -16, 1, 1.1, 6); B.box(19, 0, 0, 1, 1.6, 8, { trim: 3 });
      for (let i = 0; i < 6; i++) B.box(16, 0, -16.6 + i * 0.9, 3, 0.4 * (6 - i), 0.9);
      B.box(16, 0, -19, 5, 2.4, 4, { trim: 2 });
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2, r = 39 + (i % 3) * 4; B.crystal(Math.sin(a) * r, 6 + (i % 5) * 2.5, Math.cos(a) * r, 1.2 + (i % 4) * 0.6, W().trimColors[i % 5]); }
      const beacon = B.crystal(0, 3.4, 0, 0.7, 0xb07cff, 0.3); beacon.material.emissiveIntensity = 3.2;
      B.light(0, 3.4, 0, 0xb07cff, 30, 14);
    },
  };

  /* ---------------- HUB backdrop (PRISM core + shards) ---------------- */
  const hub = {
    id: 'hub', name: 'PRISM', lens: 'prism', floor: -50, killY: -100,
    spawn: { x: 0, y: 0, z: 30, facing: Math.PI },
    theme: { sky: ['#03030a', '#0f0b24', '#2a1640'], fog: ['#08061a', 60, 260], hemi: [0x9aa0ff, 0x100818, 0.6], sun: [0xffffff, 1.2], aurora: 0.35, stars: 1.2, palette: 'prism', sil: 'dusk' },
    build(B) {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), new THREE.MeshStandardMaterial({ color: 0x222233, emissive: 0xb07cff, emissiveIntensity: 0.6, flatShading: true, metalness: 0.6, roughness: 0.3 }));
      B.add(core); B.anim(core, (o, t) => { o.rotation.y = t * 0.15; o.rotation.x = Math.sin(t * 0.2) * 0.2; });
      const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 1), new THREE.MeshBasicMaterial({ color: 0x8a7cff, wireframe: true, transparent: true, opacity: 0.25 }));
      B.add(cage); B.anim(cage, (o, t) => { o.rotation.y = -t * 0.1; });
      B.light(0, 0, 0, 0xb07cff, 60, 30);
      const sl = PF.Save.slot;
      PF.levels.SHARDS.forEach((s, i) => {
        const a = (i / 8) * Math.PI * 2;
        const lit = sl && sl.shards[s.id] && sl.shards[s.id].cleared;
        const c = B.crystal(Math.sin(a) * 13, Math.sin(i * 1.7) * 2, Math.cos(a) * 13, 1.5, lit ? s.color : 0x3a3756, 0.6);
        c.material.emissiveIntensity = lit ? 2.2 : 0.15;
        B.anim(c, (o, t) => { const aa = a + t * 0.05; o.position.x = Math.sin(aa) * 13; o.position.z = Math.cos(aa) * 13; });
      });
      for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(8 + i * 3, 0.03, 6, 120), PF.R.mats.glow([0x5ff0c8, 0xff5f8f, 0xffb84d][i], 2)); B.add(r); B.anim(r, (o, t) => { o.rotation.x = Math.PI / 2 + Math.sin(t * 0.1 + i) * 0.4; o.rotation.y = t * 0.05 * (i + 1); }); }
    },
  };

  /* ---------------- BOOT SECTOR ---------------- */
  const boot = {
    id: 'boot', name: 'Boot Sector', lens: 'silhouette', killY: -9,
    spawn: { x: 0, y: 0, z: 0, facing: Math.PI },
    theme: {
      sky: ['#14122a', '#3a2f5c', '#c98a8a'], fog: ['#2a2340', 40, 170], hemi: [0xd8dcff, 0x3a2a40, 1.15], sun: [0xffe0c0, 2.4],
      palette: 'prism', sil: 'dusk', aurora: 0.15,
      mats: { base: 0xb9b4d0, alt: 0x8c88a8, dark: 0x3a3756, floorBase: '#4a4468', floorLine: 'rgba(220,210,255,.2)' },
    },
    build(B, L) {
      const mono = (x, z, h, y = -6) => B.box(x, y, z, 2.2 + (h % 3) * 0.6, h - y, 2.2, { mat: 'alt', noShadow: true });
      // S0 start plaza
      B.slab(0, -10, 16, 28, 0, 6);
      L.checkpoint('b0', 0, 0, 3, Math.PI);
      [[-11, -2, 9], [11, -6, 12], [-12, -16, 7], [12, -20, 10], [-15, -30, 14], [15, -42, 9]].forEach(([x, z, h]) => mono(x, z, h));
      L.trigger({ x: 0, z: -1, r: 5, onEnter: () => { say('KERN: …signal acquired. Hello, process. I am KERN, what is left of PRISM\'s kernel.', 'KERN: The rendering core shattered into eight Shards. Each one is stuck drawing itself a single way.', 'KERN: You are ECHO, my recovery process. Let\'s get you moving.'); hint('{move} to move · {look} to look around', 6); } });
      L.pixelLine(0, 0, -6, 0, 0, -20, 8);
      L.glyph('boot1', 6, 0, -19);
      // S1 jumps
      L.trigger({ x: 0, z: -22, r: 6, onEnter: () => hint('{jump} to jump · hold it to jump higher', 5) });
      B.slab(0, -30.5, 8, 7, 0, 6); B.slab(0, -40, 8, 6, 0, 6); B.slab(0, -48, 8, 6, 1.2, 7); B.slab(0, -57.5, 10, 9, 1.2, 7);
      L.pixelLine(0, 0.8, -25, 0, 0.8, -27, 2); L.pixelLine(0, 0.8, -35, 0, 0.8, -36, 2); L.pixelLine(0, 2, -44, 0, 2, -45, 2);
      // S2 wall + ledge grab; S3 combat arena 1 on top
      L.trigger({ x: 0, z: -57, r: 5, y: 1.2, onEnter: () => hint('Jump at high ledges to grab them · {jump} again to climb', 5) });
      B.slab(0, -76, 20, 28, 4.4, 3.2);
      B.box(-10.25, 4.4, -76, 0.5, 0.8, 28, { mat: 'dark' }); B.box(10.25, 4.4, -76, 0.5, 0.8, 28, { mat: 'dark' });
      const e1b = [B.box(0, 4.4, -62.3, 20, 4, 0.6, { barrier: true }), B.box(0, 4.4, -89.7, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -66, r: 6, y: 4.4, onEnter: () => hint('{light} to attack · keep pressing for a combo', 5) });
      L.encounter({ id: 'b-e1', x: 0, y: 4.4, z: -76, r: 7, title: 'HOSTILES', sub: 'Corrupted shardlings', barriers: e1b,
        waves: [[['shardling', -3, -82], ['shardling', 3, -82]]],
        onClear: () => say('KERN: Good. Shardlings glow red right before they strike. That glow is your cue to dodge.'),
      });
      L.trigger({ x: 0, z: -74, r: 7, y: 4.4, onEnter: () => hint('{lock} lock on · {dodge} dodge through attacks', 5) });
      L.glyph('boot2', 8, 4.4, -87);
      [[-14, -70, 12], [14, -84, 14]].forEach(([x, z, h]) => mono(x, z, h));
      // S4 dash gap
      B.slab(0, -93, 8, 6, 4.4, 3); B.slab(0, -112, 10, 18, 4.4, 3);
      L.trigger({ x: 0, z: -92, r: 4, y: 4.4, onEnter: () => hint('Too far? {jump}, then {dodge} in mid-air to dash', 5) });
      L.pixelLine(0, 5.6, -97, 0, 5.6, -102, 4);
      L.checkpoint('b1', 0, 4.4, -106, Math.PI);
      [[9, 5.4, -115], [13, 6.6, -112], [16.5, 7.8, -108]].forEach(([x, y, z], i) => B.box(x, y - 0.5, z, 2.6, 0.5, 2.6, { trim: i + 1 }));
      B.box(16.5, 7.8 - 0.5, -108, 3, 0.5, 3, { trim: 0 });
      L.fragment('bootF1', 16.5, 7.8, -108);
      // S5 lens tutorial
      L.pickup('lens', 'prism', 0, 4.4, -118, 0xb07cff, () => {
        PF.game.unlockLens('prism');
        PF.hud.fanfare('LENS RECOVERED', 'PRISM · the native renderer', '#b07cff');
        say('KERN: That is PRISM, the native renderer. You can switch how the world is drawn now.', 'KERN: See the outlines over the gap? Those platforms only exist when PRISM draws them.');
        hint('Hold {lens} to open the lens wheel · quick switch {quick}', 7);
      });
      for (let i = 0; i < 3; i++) B.box(0, 3.9, -124 - i * 6, 3, 0.5, 6, { only: ['prism'] });
      B.slab(0, -143, 8, 8, 4.4, 3);
      L.trigger({ x: 0, z: -142, r: 4, y: 4.4, onEnter: () => say('KERN: These only exist in SILHOUETTE. And that middle piece only in PRISM. Switch as you go.') });
      B.box(0, 3.9, -150, 3, 0.5, 6, { only: ['silhouette'] });
      B.box(0, 3.9, -155.5, 3, 0.5, 5, { only: ['prism'] });
      B.box(0, 3.9, -160.5, 3, 0.5, 5, { only: ['silhouette'] });
      B.box(-7.5, 3.9, -143, 3, 0.5, 3, { only: ['prism'] });
      L.glyph('boot3', -7.5, 4.4, -143);
      // S6 combat arena 2 with sentries
      B.slab(0, -170, 12, 14, 4.4, 3);
      L.checkpoint('b1b', 0, 4.4, -166, Math.PI);
      B.slab(0, -196, 26, 38, 4.4, 3);
      B.box(-13.25, 4.4, -196, 0.5, 0.8, 38, { mat: 'dark' }); B.box(13.25, 4.4, -196, 0.5, 0.8, 38, { mat: 'dark' });
      B.box(-9, 4.4, -205, 2.5, 2.5, 2.5, { mat: 'alt', trim: 1 }); B.box(9, 4.4, -205, 2.5, 2.5, 2.5, { mat: 'alt', trim: 1 });
      B.box(-4, 4.4, -192, 3, 1.1, 1, {}); B.box(5, 4.4, -198, 1, 1.1, 3, {});
      const e2b = [B.box(0, 4.4, -177.3, 12, 5, 0.6, { barrier: true }), B.box(0, 4.4, -214.7, 26, 5, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -181, r: 6, y: 4.4, onEnter: () => { hint('{parry} just before a hit lands to parry it', 5); say('KERN: Sentries fire tracking shots. Parry a shot and it flies back at its owner.'); } });
      L.encounter({ id: 'b-e2', x: 0, y: 4.4, z: -193, r: 8, title: 'FIREWALL', sub: 'Clear the sector', barriers: e2b,
        waves: [
          [['sentry', -9, -205, 6.9], ['sentry', 9, -205, 6.9], ['shardling', -4, -200], ['shardling', 4, -200]],
          [['brute', 0, -206], ['shardling', -7, -190], ['shardling', 7, -190]],
        ],
        onClear: () => say('KERN: Sector clear. POST is just ahead. Brutes and bosses ignore light hits, so watch for openings.'),
      });
      L.glyph('boot4', -11, 4.4, -212);
      // S7 movers + hazards
      B.slab(0, -219, 10, 8, 4.4, 3);
      L.checkpoint('b2', 0, 4.4, -218, Math.PI);
      B.box(0, 3.8, -227, 4, 0.6, 4, { mat: 'alt', trim: 2, move: { to: [0, 0, -7], period: 5 } });
      B.box(-6, 3.8, -240, 4, 0.6, 4, { mat: 'alt', trim: 3, move: { to: [12, 0, 0], period: 4.5 } });
      B.box(0, 3.8, -247, 4, 0.6, 4, { mat: 'alt', trim: 4, move: { to: [0, 3.6, 0], period: 4 } });
      L.glyph('boot5', 6, 4.4, -240);
      L.pixelLine(0, 5.2, -228, 0, 5.2, -234, 4);
      B.slab(0, -258, 14, 14, 8.0, 3);
      L.trigger({ x: 0, z: -252, r: 6, y: 8, onEnter: () => say('KERN: Corrupted sectors ahead. Don\'t touch the red.') });
      B.box(-3, 8, -255, 8, 0.15, 1.4, { hazard: true }); B.box(3, 8, -260.5, 8, 0.15, 1.4, { hazard: true });
      L.checkpoint('b3', 0, 8, -264, Math.PI);
      // S8 boss arena
      B.slab(0, -267.5, 8, 5, 8, 3);
      B.slab(0, -287, 34, 34, 8, 4);
      for (const [x, z, w, d] of [[-17.25, -287, 0.5, 34], [17.25, -287, 0.5, 34], [0, -304.25, 34, 0.5], [-10.5, -270.25, 13, 0.5], [10.5, -270.25, 13, 0.5]]) B.box(x, 8, z, w, 1.2, d, { mat: 'dark', trim: 0 });
      [[-20, -276, 16], [20, -280, 18], [-21, -296, 20], [21, -300, 15], [0, -310, 24]].forEach(([x, z, h]) => mono(x, z, h, 2));
      const bossDoor = B.box(0, 8, -270.2, 8, 5, 0.6, { barrier: true });
      const exit = L.exit(0, 8, -292, { hidden: true });
      L.trigger({ x: 0, z: -277, r: 5, y: 8, once: false, onEnter: () => {
        const sl = PF.Save.slot;
        if (PF.bosses.active || (sl && sl.shards.boot && sl.shards.boot.cleared && PF.game.levelState.bossDone)) return;
        if (PF.game.levelState.bossDone) return;
        PF.world.setBarrier(bossDoor, true); PF.audio.play('door');
        PF.bosses.start('post', 0, 8, -293, 0);
        PF.game.levelState.door = bossDoor;
      } });
      PF.game.levelState.onBoss = (type) => {
        if (type !== 'post') return;
        PF.world.setBarrier(bossDoor, false);
        exit.show();
        PF.game.levelState.bossDone = true;
        const first = PF.game.unlockLens('silhouette');
        PF.hud.fanfare('RENDERER DEFEATED', first ? 'SILHOUETTE lens acquired' : 'Boot Sector restored', '#f2a07b', 4);
        say('KERN: POST is down, and the Boot Sector is ours again. Its style is yours now: SILHOUETTE.', 'KERN: Step into the portal. I will bring the desktop back online.');
      };
      for (let i = 0; i < 10; i++) B.crystal(-30 + Math.random() * 60, 14 + Math.random() * 10, -40 - i * 28, 1.3 + Math.random(), W().trimColors[i % 5]);
    },
  };

  /* ---------------- CARTRIDGE COAST ---------------- */
  const coast = {
    id: 'coast', name: 'Cartridge Coast', lens: 'pixel', killY: -1.2,
    spawn: { x: 0, y: 0.6, z: 0, facing: Math.PI },
    theme: {
      sky: ['#2f7fd6', '#86c4f2', '#fbe7c4'], fog: ['#a8d8f5', 70, 240], hemi: [0xe4f4ff, 0x7a6040, 1.4], sun: [0xfff2d6, 2.9], rim: [0xffe0b0, 0.5],
      aurora: 0, stars: 0, palette: 'coast', sil: 'dawn',
      mats: { base: 0xd9b77a, alt: 0xb88b52, dark: 0x6b4a2e, sand: 0xead39a, crate: 0xc9874a, grass: 0x4fae5a, water: 0x2f9fd8, floorBase: '#e5cd92', floorLine: 'rgba(150,110,60,.25)' },
    },
    build(B, L) {
      B.water(-0.4);
      const sand = (x, z, w, d, top = 0.6, th = 3) => B.slab(x, z, w, d, top, th, { mat: 'sand' });
      const pillar = (x, z, top, s = 4) => B.box(x, -2, z, s, top + 2, s, { mat: 'base', trim: 1 });
      const crate = (x, y, z, s = 1.2, o = {}) => B.box(x, y, z, s, s, s, Object.assign({ mat: 'crate' }, o));
      // C0 beach
      sand(0, -8, 22, 26);
      L.checkpoint('c0', 0, 0.6, 3, Math.PI);
      [[-9, 0.6, -2], [9, 0.6, -6], [-8, 0.6, -15], [10, 0.6, -18], [-3, 0.6, -19]].forEach(([x, y, z]) => B.palm(x, y, z, 4.5 + Math.random() * 2));
      crate(5, 0.6, 0); crate(6.3, 0.6, 0.4); crate(5.6, 1.8, 0.2);
      L.trigger({ x: 0, z: -1, r: 5, y: 0.6, onEnter: () => say('KERN: Cartridge Coast. This Shard renders in PIXEL: sixteen colours and a lot of attitude.', 'KERN: Its Renderer, the Sprite King, holds the castle across the bay. Pixels, those little cubes, are currency. Grab them.') });
      L.pixelLine(0, 0.6, -5, 0, 0.6, -19, 8);
      L.glyph('coast1', 8.5, 0.6, -14);
      // C1 island hops + raft + pixel-only crates
      sand(-3, -26, 6, 6); sand(3, -33, 6, 6, 1.4);
      B.box(0, -0.1, -42, 4, 0.5, 4, { mat: 'crate', move: { to: [0, 0, -8], period: 5 } });
      sand(0, -57, 10, 8);
      L.pixelLine(-3, 0.6, -24, -3, 0.6, -28, 3); L.pixelLine(3, 1.4, -31, 3, 1.4, -35, 3);
      [[6, 1.2, -38], [8, 2.6, -42], [10, 4.0, -46]].forEach(([x, y, z]) => crate(x, y, z, 1.6, { only: ['pixel'] }));
      L.pixel(10, 6, -46, { gold: true }); L.pixel(10.6, 6, -46.4, { gold: true });
      L.trigger({ x: 3, z: -34, r: 4, y: 1.4, onEnter: () => say('KERN: Those glowing crates only exist in PIXEL. In PRISM they vanish, which helps when they are in the way.') });
      // C2 crab beach encounter
      sand(0, -75, 20, 24);
      [[-8, 0.6, -66], [8.5, 0.6, -70], [-8.5, 0.6, -84]].forEach(([x, y, z]) => B.palm(x, y, z, 5));
      const c1b = [B.box(0, 0.6, -62.7, 20, 4, 0.6, { barrier: true }), B.box(0, 0.6, -87.3, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -66, r: 6, y: 0.6, onEnter: () => say('KERN: Crabs! Their claws block anything from the front. Get behind them, or break the guard with a heavy attack.') });
      L.encounter({ id: 'c-e1', x: 0, y: 0.6, z: -75, r: 7, title: 'SHORE PATROL', sub: 'Crabs guard their front', barriers: c1b,
        waves: [[['crab', -4, -80], ['crab', 4, -80]], [['crab', 0, -84], ['shardling', -6, -72], ['shardling', 6, -72]]] });
      L.glyph('coast2', -8, 0.6, -86);
      // C3 snap cartridge + tower
      sand(0, -96, 14, 14);
      L.checkpoint('c1', 0, 0.6, -91, Math.PI);
      L.pickup('ability', 'snap', 0, 0.6, -98, 0x5ff0c8, () => {
        PF.game.grantAbility('snap');
        PF.hud.fanfare('PIXEL SNAP', 'Double jump while in PIXEL lens', '#5ff0c8');
        say('KERN: A Snap cartridge! While you see the world in PIXEL you can jump again in mid-air, and knockback barely moves you.');
        hint('In PIXEL: {jump} again in mid-air', 6);
      });
      pillar(0, -108, 4.2); pillar(-5, -112.5, 7.8); pillar(0, -117, 11.4);
      L.glyph('coast3', -5, 7.8, -112.5);
      L.pixelLine(0, 4.2, -107, 0, 4.2, -109, 2);
      B.slab(0, -126, 14, 14, 11.4, 2, { mat: 'sand' });
      B.box(0, -2, -126, 10, 11.4 - 2 + 2, 10, { mat: 'alt', edges: false });
      L.checkpoint('c2', 0, 11.4, -122, Math.PI);
      // C4 lens puzzle in the sky
      L.trigger({ x: 0, z: -130, r: 5, y: 11.4, onEnter: () => hint('Each platform needs its lens · quick switch {quick}', 6) });
      B.box(0, 10.9, -137, 4, 0.5, 4, { only: ['pixel'] });
      B.box(0, 10.9, -144, 4, 0.5, 4, { only: ['prism'] });
      B.box(0, 11.9, -151, 4, 0.5, 4, { only: ['pixel'] });
      B.box(0, 11.9, -158, 4, 0.5, 4, { only: ['silhouette'] });
      B.box(3, 12.9, -164, 4, 0.5, 4, { only: ['prism'] });
      B.box(-7, 11.9, -151, 4, 0.5, 4, { only: ['silhouette'] });
      L.glyph('coast4', -7, 12.4, -151);
      // C5 fort
      B.slab(0, -176, 22, 20, 13.4, 2, { mat: 'sand' });
      B.box(0, -2, -176, 18, 13.4, 16, { mat: 'alt', edges: false });
      B.box(-8, 13.4, -183.5, 2.5, 2.5, 2.5, { mat: 'base', trim: 1 }); B.box(8, 13.4, -183.5, 2.5, 2.5, 2.5, { mat: 'base', trim: 1 });
      crate(-3, 13.4, -173, 1.4); crate(4, 13.4, -178, 1.4);
      const c2b = [B.box(0, 13.4, -166.3, 22, 4, 0.6, { barrier: true }), B.box(0, 13.4, -185.7, 22, 4, 0.6, { barrier: true })];
      L.encounter({ id: 'c-e2', x: 0, y: 13.4, z: -175, r: 8, title: 'SEA FORT', sub: 'Hold the walls', barriers: c2b,
        waves: [[['sentry', -8, -183.5, 15.9], ['sentry', 8, -183.5, 15.9], ['crab', 0, -179]], [['brute', 0, -180], ['shardling', -6, -171], ['crab', 6, -171]]],
        onClear: () => say('KERN: The castle gate is open. Last checkpoint before the King.'),
      });
      pillar(-16, -170, 16.4, 3);
      L.fragment('coastF1', -16, 16.4, -170);
      L.glyph('coast5', 9, 13.4, -168);
      // C6 bridge + castle courtyard (boss arena of droppable tiles)
      B.slab(0, -192, 6, 12, 13.4, 1.5, { mat: 'base' });
      L.checkpoint('c3', 0, 13.4, -192, Math.PI);
      const tileMats = [W().mats.sand, W().mats.base];
      for (let ix = 0; ix < 7; ix++) for (let iz = 0; iz < 7; iz++) {
        const x = -12 + ix * 4, z = -202 - iz * 4 - 2;
        const keep = (ix === 0 || ix === 6) && (iz === 0 || iz === 6) || (ix >= 2 && ix <= 4 && iz >= 2 && iz <= 4);
        const b = B.box(x, 12.4, z, 3.92, 1, 3.92, { mat: (ix + iz) % 2 ? 'sand' : 'base' });
        b.tile = { ix, iz, keep, baseY: b.mesh.position.y, mat: tileMats[(ix + iz) % 2 ? 0 : 1], state: 'up', t: 0 };
        b.mesh.material = b.tile.mat;
      }
      // castle walls and towers
      B.box(-15, 12.4, -216, 2, 7, 30, { mat: 'alt', trim: 1 }); B.box(15, 12.4, -216, 2, 7, 30, { mat: 'alt', trim: 1 });
      B.box(0, 12.4, -231, 32, 10, 2, { mat: 'alt', trim: 1 });
      [[-15, -231], [15, -231], [-15, -201], [15, -201]].forEach(([x, z]) => { B.box(x, 12.4, z, 4, 13, 4, { mat: 'base', trim: 4 }); for (let k = 0; k < 4; k++) B.box(x - 1.5 + (k % 2) * 3, 25.4, z - 1.5 + (k >> 1) * 3, 1, 1, 1, { mat: 'base' }); });
      B.box(-7, 12.4, -200.6, 10, 5, 1, { mat: 'alt' }); B.box(7, 12.4, -200.6, 10, 5, 1, { mat: 'alt' });
      B.box(0, -2, -216, 28, 14.4, 28, { mat: 'dark', edges: false, noCollide: true });
      const gate = B.box(0, 13.4, -200.6, 4, 5, 0.6, { barrier: true });
      const exit = L.exit(0, 13.4, -216, { hidden: true });
      L.trigger({ x: 0, z: -205, r: 3.5, y: 13.4, once: false, onEnter: () => {
        if (PF.bosses.active || PF.game.levelState.bossDone) return;
        PF.world.setBarrier(gate, true); PF.audio.play('door');
        PF.bosses.start('spriteKing', 0, 13.4, -216, 0);
      } });
      PF.game.levelState.onBoss = (type) => {
        if (type !== 'spriteKing') return;
        PF.world.setBarrier(gate, false);
        exit.show();
        PF.game.levelState.bossDone = true;
        const first = PF.game.unlockLens('pixel');
        PF.hud.fanfare('RENDERER DEFEATED', first ? 'PIXEL lens acquired · Pixel Snap works everywhere' : 'Cartridge Coast restored', '#5ff0c8', 4);
        say('KERN: Long live the… no. Just: well done. The Coast is restored and PIXEL is yours to wear anywhere.', 'KERN: Into the portal. Six Shards to go.');
      };
      for (let i = 0; i < 12; i++) B.palm(-30 + (i % 2) * 60 + Math.random() * 6, 0.6, -20 - i * 16, 6);
      for (let i = 0; i < 12; i++) sand(-34 + (i % 2) * 68, -20 - i * 16, 6, 6);
    },
  };

  const SHARDS = [
    { id: 'boot', name: 'Boot Sector', style: 'Silhouette', color: 0xf2a07b, level: boot, boss: 'POST' },
    { id: 'coast', name: 'Cartridge Coast', style: 'Pixel', color: 0x5ff0c8, level: coast, boss: 'Sprite King', needs: 'boot' },
    { id: 'grid', name: 'Gridline', style: 'Vector', color: 0x5fa8ff },
    { id: 'fold', name: 'Foldwood', style: 'Paper', color: 0xffb84d },
    { id: 'ink', name: 'Inkwell Studio', style: 'Rubber-hose', color: 0xd9c8a0 },
    { id: 'draft', name: 'Draftworks', style: 'Blueprint', color: 0x7fd8ff },
    { id: 'kiln', name: 'Kiln Hollow', style: 'Claymation', color: 0xff8f6a },
    { id: 'term', name: 'Terminal Depths', style: 'ASCII', color: 0x9bff9b },
  ];
  return { arena, hub, boot, coast, SHARDS };
})();
