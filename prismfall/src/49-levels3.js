/* ==========================================================================
   LEVELS (M5): Draftworks (Blueprint), Kiln Hollow (Clay),
   Terminal Depths (ASCII) and the ROOT finale
   ========================================================================== */
Object.assign(PF.lore, {
  draft1: { title: 'Drawing Office', text: 'Draftworks is the plan PRISM drew before it built anything. Some of it was never built at all.' },
  draft2: { title: 'X-Ray Plan', text: 'Read the plan closely enough and the unbuilt parts hold your weight. Architects call this faith. PRISM calls it a render pass.' },
  draft3: { title: 'Compass Rose', text: 'The compasses were drawing tools. Left alone, they decided the only shape worth drawing was a circle around you.' },
  draft4: { title: 'Revision History', text: 'Every wall here has been redrawn a thousand times. The Architect keeps the oldest version, in case.' },
  draft5: { title: 'Architect Prime', text: 'It anchors its shield to points in the plan. Break the points and the shield has nothing left to hang from.' },
  kiln1: { title: 'Kiln Log', text: 'Kiln Hollow was modelled by hand in clay, one frame at a time. Thumbprints are part of the geometry.' },
  kiln2: { title: 'Mold', text: 'Clay remembers being pushed. Strike it in the right light and it stands up, or lies down, as asked.' },
  kiln3: { title: 'Mud Census', text: 'Split a mud and you get two smaller muds. The census office has stopped counting.' },
  kiln4: { title: 'Firing Schedule', text: 'Gorgo was never fired. Unbaked clay can take any blow, unless the ground itself hits back.' },
  kiln5: { title: 'Gorgo the Unbaked', text: 'Soft enough to swallow a sword. Not soft enough to ignore a pillar arriving from below.' },
  term1: { title: 'Root Directory', text: 'Terminal Depths is where PRISM keeps itself: every process, every log, every lens, written as plain text.' },
  term2: { title: 'Command', text: 'At the bottom of the stack there is no drawing at all, only instructions. Learn the right verb and the world complies.' },
  term3: { title: 'Glitches', text: 'Glitches are what is left when a process forgets its own name. They remember yours.' },
  term4: { title: 'Process List', text: 'PID 1 is ROOT. PID 2 was KERN. ECHO has no number. It was never supposed to be running.' },
  term5: { title: 'ROOT', text: 'ROOT believes a single correct style exists and the crash was everything else. It is wrong, and it is very large.' },
});

(() => {
  const L0 = PF.levels;
  const say = (...l) => PF.dialog.say(l);
  const hint = (t, d) => PF.hud.hint(t, d);
  const rails = (B, x, z, w, d, y, h = 0.8) => { B.box(x - w / 2 - 0.25, y, z, 0.5, h, d, { mat: 'dark' }); B.box(x + w / 2 + 0.25, y, z, 0.5, h, d, { mat: 'dark' }); };
  function bossGate(B, L, o) {
    const door = B.box(o.door[0], o.door[1], o.door[2], o.door[3], 5, 0.6, { barrier: true });
    const exit = o.noExit ? null : L.exit(o.exit[0], o.exit[1], o.exit[2], { hidden: true });
    L.trigger({ x: o.trig[0], z: o.trig[1], r: o.r || 4, y: o.y, once: false, onEnter: () => {
      if (PF.bosses.active || PF.game.levelState.bossDone) return;
      PF.world.setBarrier(door, true); PF.audio.play('door');
      PF.bosses.start(o.type, o.at[0], o.y, o.at[1], 0);
      PF.game.levelState.door = door;
    } });
    PF.game.levelState.onBoss = (type) => {
      if (type !== o.type) return;
      PF.world.setBarrier(door, false);
      PF.game.levelState.bossDone = true;
      if (o.onWin) return o.onWin();
      exit.show();
      const first = PF.game.unlockLens(o.lens);
      PF.hud.fanfare('RENDERER DEFEATED', first ? PF.i18n.t('{0} lens acquired', o.lens.toUpperCase()) : PF.i18n.t('{0} restored', PF.i18n.t(o.name)), o.color, 4);
      say(...o.lines);
    };
  }
  function powerPickup(L, id, x, y, z, color, title, sub, line, hintText) {
    L.pickup('ability', id, x, y, z, color, () => { PF.game.grantAbility(id); PF.hud.fanfare(title, sub, color.toString ? '#' + color.toString(16).padStart(6, '0') : color); say(line); hint(hintText, 6); });
  }

  /* ---------------- DRAFTWORKS ---------------- */
  L0.draft = {
    id: 'draft', name: 'Draftworks', lens: 'blueprint', killY: -10,
    spawn: { x: 0, y: 0, z: 0, facing: Math.PI },
    theme: {
      sky: ['#0b1a33', '#1d3d6b', '#6fa3d6'], fog: ['#16304f', 40, 180], hemi: [0xd0e8ff, 0x1a2a40, 1.1], sun: [0xffffff, 2.2], aurora: 0.1, stars: 0.5,
      palette: 'prism', sil: 'dawn', mats: { base: 0xdde8f2, alt: 0x9fb4c8, dark: 0x2a3a50, floorBase: '#e8eef4', floorLine: 'rgba(40,90,160,.35)' },
    },
    build(B, L) {
      B.slab(0, -8, 14, 24, 0);
      L.checkpoint('d0', 0, 0, 3, Math.PI);
      L.trigger({ x: 0, z: -1, r: 5, onEnter: () => say('KERN: Draftworks, the plan PRISM drew before it built anything. Half of it was never built.', 'KERN: The Architect draws the rules here. Let\'s check its work.') });
      L.pixelLine(0, 0, -5, 0, 0, -18, 7);
      L.glyph('draft1', -5, 0, -17);
      B.slab(-3, -26, 6, 6, 0.8); B.slab(3, -34, 6, 6, 1.6);
      B.box(0, 1.1, -41, 4, 0.5, 4, { mat: 'alt', trim: 3, move: { to: [0, 0, -4], period: 4 } });
      B.slab(0, -48, 10, 4, 0.8);
      B.slab(0, -60, 20, 20, 0); rails(B, 0, -60, 20, 20, 0);
      const e1 = [B.box(0, 0, -50.3, 20, 4, 0.6, { barrier: true }), B.box(0, 0, -69.7, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -52, r: 4, onEnter: () => say('KERN: Compasses! When their legs spread, they spin. Back off, then hit them.') });
      L.encounter({ id: 'd-e1', x: 0, y: 0, z: -60, r: 7, title: 'TOOLING', sub: 'Compasses spin when they spread', barriers: e1,
        waves: [[['compass', -4, -64], ['compass', 4, -64]], [['compass', 0, -66], ['shardling', -5, -56], ['shardling', 5, -56]]] });
      B.slab(0, -78.5, 10, 17, 0);
      powerPickup(L, 'xray', 0, 0, -76, 0x7fd8ff, 'X-RAY PLAN', 'In BLUEPRINT: plan platforms become solid', 'KERN: X-Ray Plan! In BLUEPRINT you can stand on the parts of the plan that were never built.', 'In BLUEPRINT: walk on the dashed plan outlines');
      for (let i = 0; i < 3; i++) B.box(0, -0.5, -90 - i * 6, 3, 0.5, 6, { plan: true });
      B.box(-6, -0.5, -96, 3, 0.5, 3, { plan: true });
      L.glyph('draft2', -6, 0, -96);
      B.slab(0, -111, 10, 12, 0);
      L.checkpoint('d1', 0, 0, -108, Math.PI);
      [[0, 1.2, -119.5], [0, 2.4, -123.5], [2.5, 3.6, -127.5], [0, 4.8, -131.5], [0, 6, -135.5]].forEach(([x, y, z]) => B.box(x, y - 0.5, z, 3, 0.5, 3, { plan: true }));
      B.slab(0, -146, 12, 16, 6, 3);
      B.box(9, 5.5, -142, 3, 0.5, 3, { plan: true });
      L.fragment('draftF1', 9, 6, -142);
      B.slab(0, -165, 22, 22, 6, 3); rails(B, 0, -165, 22, 22, 6);
      const e2 = [B.box(0, 6, -154.3, 22, 4, 0.6, { barrier: true }), B.box(0, 6, -175.7, 22, 4, 0.6, { barrier: true })];
      L.encounter({ id: 'd-e2', x: 0, y: 6, z: -165, r: 8, title: 'PLAN REVIEW', sub: '', barriers: e2,
        waves: [[['compass', -5, -170, 6], ['compass', 5, -170, 6], ['drone', 0, -172, 6]], [['brute', 0, -170, 6], ['compass', -6, -160, 6], ['sentry', 7, -173, 6]]] });
      L.glyph('draft3', -9, 6, -173); L.glyph('draft4', 9, 6, -158);
      B.slab(0, -180, 8, 8, 6, 3);
      L.checkpoint('d2', 0, 6, -179, Math.PI);
      L.glyph('draft5', 3, 6, -182);
      B.slab(0, -185, 6, 2, 6, 3);
      B.slab(0, -201, 30, 30, 6, 3); rails(B, 0, -201, 30, 30, 6, 0.6);
      const nodes = [[-10, -195], [10, -195], [0, -212]];
      nodes.forEach(([px, pz]) => {
        B.box(px, 6, pz, 3, 4.2, 3, { mat: 'alt', trim: 3 });
        const dx = -px, dz = -201 - pz, L2 = Math.hypot(dx, dz) || 1, ux = dx / L2, uz = dz / L2;
        B.box(px + ux * 4.2, 6.7, pz + uz * 4.2, 2.2, 0.5, 2.2, { plan: true });
        B.box(px + ux * 2.6, 7.9, pz + uz * 2.6, 2.0, 0.5, 2.0, { plan: true });
      });
      PF.game.levelState.archNodes = nodes.map(([x, z]) => [x, 10.2, z]);
      bossGate(B, L, { type: 'architect', lens: 'blueprint', name: 'Draftworks', color: '#7fd8ff', y: 6, door: [0, 6, -185.7, 6], exit: [0, 6, -201], trig: [0, -191], at: [0, -201],
        lines: ['KERN: Plan rejected. Draftworks is restored, and BLUEPRINT is yours.', 'KERN: Two Shards left.'] });
    },
  };

  /* ---------------- KILN HOLLOW ---------------- */
  L0.kiln = {
    id: 'kiln', name: 'Kiln Hollow', lens: 'clay', killY: -10,
    spawn: { x: 0, y: 0, z: 0, facing: Math.PI },
    theme: {
      sky: ['#3a1e14', '#7a3a22', '#e88a4a'], fog: ['#5a2a18', 40, 170], hemi: [0xffd8b0, 0x3a1a10, 1.2], sun: [0xffc890, 2.6], aurora: 0, stars: 0.2,
      palette: 'coast', sil: 'dusk', mats: { base: 0xd9784a, alt: 0xa8522e, dark: 0x4a2416, sand: 0xe8b07a, floorBase: '#c9794a', floorLine: 'rgba(80,30,10,.25)' },
    },
    build(B, L) {
      B.slab(0, -8, 14, 24, 0);
      L.checkpoint('k0', 0, 0, 3, Math.PI);
      L.trigger({ x: 0, z: -1, r: 5, onEnter: () => say('KERN: Kiln Hollow. Everything here was sculpted by hand and animated a frame at a time.', 'KERN: Its Renderer never got fired in the kiln. Gorgo is still soft, and very large.') });
      L.pixelLine(0, 0, -5, 0, 0, -18, 7);
      L.glyph('kiln1', 5, 0, -17);
      B.slab(0, -28, 10, 16, 0);
      B.box(-2.5, 0, -27, 5, 0.12, 1.4, { hazard: true }); B.box(2.5, 0, -31, 5, 0.12, 1.4, { hazard: true });
      L.trigger({ x: 0, z: -22, r: 4, onEnter: () => say('KERN: Molten glaze. Don\'t touch the glowing strips.') });
      B.slab(0, -42, 8, 8, 0);
      B.slab(0, -60, 20, 22, 0); rails(B, 0, -60, 20, 22, 0);
      const e1 = [B.box(0, 0, -49.3, 20, 4, 0.6, { barrier: true }), B.box(0, 0, -70.7, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -51, r: 4, onEnter: () => say('KERN: Muds. Hit one and it splits in two. Then hit those.') });
      L.encounter({ id: 'k-e1', x: 0, y: 0, z: -60, r: 7, title: 'CLAY PIT', sub: 'Muds split when they break', barriers: e1,
        waves: [[['mud', -4, -64], ['mud', 4, -64]], [['mud', 0, -67], ['shardling', -5, -56], ['shardling', 5, -56]]] });
      B.slab(0, -80, 10, 18, 0);
      powerPickup(L, 'mold', 0, 0, -75, 0xff8f6a, 'MOLD', 'In CLAY: strike clay columns to raise or lower them', 'KERN: Mold! In CLAY, a strike pushes clay columns up or down. Walls become doors, floors become stairs.', 'In CLAY: {light} a clay column to raise or lower it');
      B.box(0, 0, -81, 10, 3.5, 1.2, { mold: { lo: 0.2 } });
      B.box(0, 0, -87, 2.4, 2.4, 2.4, { mold: { lo: 0.25, up: false } });
      B.box(0, 0, -90, 10, 4.2, 3, { mat: 'alt', trim: 1 });
      B.slab(0, -102.25, 10, 21.5, 4.2, 4.2);
      L.checkpoint('k1', 0, 4.2, -98, Math.PI);
      B.box(-6, 4.2, -104, 2.5, 3.5, 2.5, { mold: { lo: 0.2 } }); B.slab(-8.5, -104, 3, 3, 4.2, 4.2);
      L.glyph('kiln2', -8.5, 4.2, -104);
      B.slab(0, -117, 8, 8, 4.2, 4.2);
      B.slab(0, -137, 22, 24, 0); rails(B, 0, -137, 22, 24, 0);
      const e2 = [B.box(0, 0, -125.3, 22, 4, 0.6, { barrier: true }), B.box(0, 0, -148.7, 22, 4, 0.6, { barrier: true })];
      L.encounter({ id: 'k-e2', x: 0, y: 0, z: -137, r: 8, title: 'KILN FLOOR', sub: '', barriers: e2,
        waves: [[['mud', -5, -142], ['mud', 5, -142], ['compass', 0, -144]], [['brute', 0, -142], ['mud', -6, -132], ['mud', 6, -132]]] });
      B.box(8, 0, -140, 2.2, 2.4, 2.2, { mold: { lo: 0.25, up: false } });
      B.box(8, 0, -143, 2.2, 4.8, 2.2, { mold: { lo: 0.25, up: false } });
      B.box(8, 0, -146.2, 2.4, 6, 2.4, { mat: 'alt', trim: 4 });
      L.fragment('kilnF1', 8, 6, -146.2);
      L.glyph('kiln3', -9, 0, -146); L.glyph('kiln4', -9, 0, -129);
      B.slab(0, -152, 8, 6, 0);
      L.checkpoint('k2', 0, 0, -151, Math.PI);
      L.glyph('kiln5', 3, 0, -154);
      B.slab(0, -157, 6, 4, 0);
      B.slab(0, -174, 30, 30, 0); rails(B, 0, -174, 30, 30, 0, 0.6);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; B.box(Math.sin(a) * 7.5, 0, -174 + Math.cos(a) * 7.5, 2.4, 3.4, 2.4, { mold: { lo: 0.3, up: false } }); }
      bossGate(B, L, { type: 'gorgo', lens: 'clay', name: 'Kiln Hollow', color: '#ff8f6a', y: 0, door: [0, 0, -158.7, 6], exit: [0, 0, -174], trig: [0, -164], at: [0, -177],
        lines: ['KERN: Baked at last, and broken. Kiln Hollow is restored, and CLAY is yours.', 'KERN: One Shard left. The deepest one.'] });
    },
  };

  /* ---------------- TERMINAL DEPTHS ---------------- */
  L0.term = {
    id: 'term', name: 'Terminal Depths', lens: 'ascii', killY: -10,
    spawn: { x: 0, y: 0, z: 0, facing: Math.PI },
    theme: {
      sky: ['#000000', '#020a04', '#0a2a10'], fog: ['#000000', 30, 150], hemi: [0x9bff9b, 0x001000, 0.9], sun: [0xc8ffc8, 1.6], aurora: 0.2, stars: 1.0,
      palette: 'prism', sil: 'dawn', mats: { base: 0x2a3a2e, alt: 0x16241a, dark: 0x050a06, floorBase: '#0a160c', floorLine: 'rgba(120,255,140,.45)' },
    },
    build(B, L) {
      B.slab(0, -8, 14, 24, 0);
      L.checkpoint('t0', 0, 0, 3, Math.PI);
      L.trigger({ x: 0, z: -1, r: 5, onEnter: () => say('KERN: Terminal Depths, the bottom of PRISM. No drawing here, only text.', 'KERN: ROOT is down here. It started all of this. Everything you have learned, you will need.') });
      L.pixelLine(0, 0, -5, 0, 0, -18, 7);
      L.glyph('term1', -5, 0, -17);
      B.slab(0, -27, 8, 6, 0);
      B.box(-4, -0.5, -34, 4, 0.5, 4, { mat: 'alt', trim: 2, move: { to: [8, 0, 0], period: 5 } });
      B.slab(0, -42, 8, 6, 0);
      B.slab(0, -60, 20, 22, 0); rails(B, 0, -60, 20, 22, 0);
      const e1 = [B.box(0, 0, -49.3, 20, 4, 0.6, { barrier: true }), B.box(0, 0, -70.7, 20, 4, 0.6, { barrier: true })];
      L.trigger({ x: 0, z: -51, r: 4, onEnter: () => say('KERN: Glitches. They blink in right beside you. In ASCII you can see them clearly.') });
      L.encounter({ id: 't-e1', x: 0, y: 0, z: -60, r: 7, title: 'SEGFAULT', sub: 'Glitches blink beside you', barriers: e1,
        waves: [[['glitch', -4, -64], ['glitch', 4, -64]], [['glitch', 0, -66], ['drone', -5, -62], ['shardling', 5, -56]]] });
      B.slab(0, -79, 10, 16, 0);
      powerPickup(L, 'cmd', 0, 0, -75, 0x9bff9b, 'COMMAND', 'In ASCII: run terminal nodes', 'KERN: Command! In ASCII, walk up to a terminal node and run it. The world does what the text says.', 'In ASCII: stand at a terminal node, press {interact}');
      const gate = B.box(0, 0, -86.7, 10, 5, 0.6, { barrier: true }); PF.world.setBarrier(gate, true);
      L.node('t-open', 3.5, 0, -84, { label: 'open gate_01', onRun: () => { PF.world.setBarrier(gate, false); PF.audio.play('door'); } });
      B.slab(0, -89, 10, 4, 0);
      L.node('t-bridge', -3.5, 0, -89, { label: 'mount /bridge', onRun: () => { for (let i = 0; i < 4; i++) { const b = PF.world.box(0, -0.5, -94 - i * 4, 3, 0.5, 4, { mat: 'alt', trim: 2 }); PF.fx.presets.spawnPillar(0, -94 - i * 4, 0x9bff9b); } } });
      B.slab(0, -114, 10, 20, 0);
      L.checkpoint('t1', 0, 0, -110, Math.PI);
      const vault = B.box(6.5, 0, -118, 0.6, 3, 4, { barrier: true }); PF.world.setBarrier(vault, true);
      L.node('t-vault', 3, 0, -121, { label: 'chmod +r vault', onRun: () => PF.world.setBarrier(vault, false) });
      B.slab(9, -118, 4, 4, 0);
      L.glyph('term2', 9, 0, -118);
      // the final exam: one gate per lens power
      L.trigger({ x: 0, z: -119, r: 4, onEnter: () => say('KERN: The last stretch is guarded by everything at once. Wire, paper, ink, plan, clay and pixel. Show me.') });
      B.box(0, 0, -122, 10, 4, 0.5, { wire: true });
      B.slab(0, -126, 8, 4, 0);
      B.slab(0, -145, 8, 10, -1);
      B.box(0, -1, -144, 8, 4, 0.4, { slit: true });
      B.box(0, -1, -151.5, 8, 4.2, 3, { mat: 'base', trim: 2 });
      B.slab(0, -159, 8, 12, 3.2, 4.2);
      L.glyph('term3', 3, 3.2, -158);
      for (let i = 0; i < 3; i++) B.box(0, 2.7, -168 - i * 4, 3, 0.5, 4, { plan: true });
      B.slab(0, -183, 10, 10, 3.2, 4.2);
      L.checkpoint('t2', 0, 3.2, -180, Math.PI);
      B.box(0, 3.2, -186, 10, 3.5, 1, { mold: { lo: 0.2 } });
      B.box(0, 3.2, -190, 10, 3.6, 2, { mat: 'base', trim: 4 });
      B.slab(0, -199, 10, 16, 6.8, 7.8);
      B.box(-7, 6.3, -197, 3, 0.5, 3, { plan: true }); B.box(-11, 6.3, -197, 3, 0.5, 3, { plan: true });
      L.fragment('termF1', -11, 6.8, -197);
      L.glyph('term4', 3.5, 6.8, -204);
      L.glyph('term5', -3.5, 6.8, -205);
      B.slab(0, -209, 6, 4, 6.8, 7.8);
      B.slab(0, -227, 32, 32, 6.8, 7.8); rails(B, 0, -227, 32, 32, 6.8, 0.6);
      PF.game.levelState.rootNodes = [[-9, 6.8, -218.5], [9, 6.8, -218.5], [-9, 6.8, -235.5], [9, 6.8, -235.5]];
      bossGate(B, L, { type: 'root', y: 6.8, door: [0, 6.8, -210.7, 6], noExit: true, trig: [0, -215], r: 3.5, at: [0, -229],
        onWin: () => PF.game.ending() });
    },
  };

  const S = L0.SHARDS;
  Object.assign(S.find((s) => s.id === 'draft'), { level: L0.draft, boss: 'Architect Prime', needs: 'ink' });
  Object.assign(S.find((s) => s.id === 'kiln'), { level: L0.kiln, boss: 'Gorgo the Unbaked', needs: 'draft', style: 'Clay' });
  Object.assign(S.find((s) => s.id === 'term'), { level: L0.term, boss: 'ROOT', needs: 'kiln' });
})();
