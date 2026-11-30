/* ==========================================================================
   PLAYER: Echo. Model, procedural animation, controller, combat
   ========================================================================== */
PF.player = (() => {
  const { world, fx, cam, input } = PF;
  const sfx = (n, ...a) => PF.audio.play(n, ...a);

  /* ---------- model: sculpted from lathe-turned and extruded forms ----------
     same rig as before (root > body > spine > limbs, pivots at the joints),
     so every animation and attack pose is unchanged */
  const M = {
    suit: new THREE.MeshStandardMaterial({ color: 0xe9e7f7, roughness: 0.38, metalness: 0.08 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x272540, roughness: 0.42, metalness: 0.55 }),
    visor: PF.R.mats.glow(0x5ff0c8, 3),
    scarf: new THREE.MeshStandardMaterial({ color: 0xff5f8f, roughness: 0.75, emissive: 0x501020, side: THREE.DoubleSide }),
    blade: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7fd8ff, emissiveIntensity: 0.8, roughness: 0.15, metalness: 0.7 }),
    joint: new THREE.MeshStandardMaterial({ color: 0x15142a, roughness: 0.7, metalness: 0.2 }),
  };
  const shadowed = (m) => { m.castShadow = true; return m; };
  const mesh = (g, mat) => shadowed(new THREE.Mesh(g, mat));
  const V2 = (x, y) => new THREE.Vector2(x, y);
  // a smooth tapered segment hanging down from its pivot (0 .. -len)
  function taper(len, r0, r1, mat, seg = 14) {
    const pts = [V2(0, 0.02), V2(r0 * 0.7, 0.01), V2(r0, -0.03), V2(r0 * 1.02, -len * 0.3), V2((r0 + r1) / 2, -len * 0.65), V2(r1, -len + 0.03), V2(r1 * 0.7, -len - 0.01), V2(0, -len - 0.02)];
    return mesh(new THREE.LatheGeometry(pts, seg), mat);
  }
  const sph = (r, mat, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 18, 12), mat); m.scale.set(sx, sy, sz); return m; };

  const root = new THREE.Group();
  const body = new THREE.Group(); // facing + squash + roll
  body.rotation.order = 'YXZ';
  const ROLL_C = new THREE.Vector3(0, 0.6, 0), tmpV = new THREE.Vector3();
  root.add(body);
  const spine = new THREE.Group(); spine.position.y = 0.95; body.add(spine); // torso twist/pitch
  // torso: narrow waist, broad chest, sloped shoulders
  const torso = mesh(new THREE.LatheGeometry([V2(0, -0.04), V2(0.19, -0.02), V2(0.23, 0.06), V2(0.205, 0.2), V2(0.25, 0.36), V2(0.3, 0.52), V2(0.295, 0.63), V2(0.22, 0.73), V2(0.1, 0.79), V2(0, 0.81)], 20), M.suit);
  torso.scale.set(1, 1, 0.74); spine.add(torso);
  M.plate = new THREE.MeshStandardMaterial({ color: 0xc9c6e2, roughness: 0.3, metalness: 0.35 });
  const chest = sph(0.27, M.plate, 1.08, 0.66, 0.62); chest.position.set(0, 0.52, 0.06); spine.add(chest);
  const chestTrim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 32, Math.PI), M.visor); chestTrim.position.set(0, 0.44, 0.19); chestTrim.rotation.set(0.25, 0, Math.PI); spine.add(chestTrim);
  const belt = mesh(new THREE.TorusGeometry(0.215, 0.045, 8, 28), M.dark); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.76, 1); belt.position.y = 0.11; spine.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.1, 0.08, 0.03), M.dark); buckle.position.set(0, 0.11, 0.17); spine.add(buckle);
  const tabard = mesh(new THREE.LatheGeometry([V2(0.21, 0.08), V2(0.24, -0.02), V2(0.27, -0.16), V2(0.25, -0.2)], 18, 0, Math.PI * 2), M.dark); tabard.scale.set(1, 1, 0.8); spine.add(tabard);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), M.visor); core.position.set(0, 0.56, 0.24); spine.add(core);
  // prism pack: two crystal shards floating behind the shoulders
  [-1, 1].forEach((sd) => { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), M.visor); c.scale.set(0.7, 1.9, 0.7); c.position.set(0.13 * sd, 0.62, -0.22); c.rotation.z = -0.35 * sd; spine.add(c); });
  // head: helmet, curved visor band, ear discs, floating prism crest
  const head = new THREE.Group(); head.position.y = 1.0; spine.add(head);
  const neck = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 12), M.joint); neck.position.y = -0.2; head.add(neck);
  const skull = sph(0.25, M.suit, 0.94, 1.04, 1.02); head.add(skull);
  const jaw = sph(0.2, M.suit, 0.95, 0.7, 1.0); jaw.position.set(0, -0.1, 0.04); head.add(jaw);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.248, 28, 6, Math.PI * 0.5 - 0.95, 1.9, Math.PI * 0.47, Math.PI * 0.14), M.visor); visor.scale.set(0.96, 1.04, 1.06); head.add(visor);
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.256, 28, 4, Math.PI * 0.5 - 1.0, 2.0, Math.PI * 0.4, Math.PI * 0.06), M.dark); brow.scale.copy(visor.scale); head.add(brow);
  [-1, 1].forEach((sd) => {
    const ear = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 18), M.dark); ear.rotation.z = Math.PI / 2; ear.position.set(0.235 * sd, -0.01, -0.01); head.add(ear);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20), M.visor); ring.rotation.y = Math.PI / 2; ring.position.set(0.262 * sd, -0.01, -0.01); head.add(ring);
  });
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), M.visor); crest.scale.set(0.6, 1.8, 0.6); crest.position.set(0, 0.38, -0.02); head.add(crest);
  // scarf: a wrapped collar and two cloth tails, each in two hinged segments
  const scarfRoot = new THREE.Group(); scarfRoot.position.set(0, 0.8, -0.12); spine.add(scarfRoot);
  const scarfRing = mesh(new THREE.TorusGeometry(0.17, 0.065, 10, 28), M.scarf); scarfRing.rotation.x = Math.PI / 2 - 0.15; scarfRing.scale.set(1.05, 1, 0.9); scarfRing.position.set(0, 0.0, 0.12); scarfRoot.add(scarfRing);
  const ribbon = (len, w0, w1) => { const g = new THREE.PlaneGeometry(1, len, 1, 4); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + len / 2) / len; p.setX(k, p.getX(k) * (w1 + (w0 - w1) * t)); p.setZ(k, Math.sin(t * Math.PI) * 0.025); } g.translate(0, -len / 2, 0); g.computeVertexNormals(); return mesh(g, M.scarf); };
  const tails = [0, 1].map((i) => {
    const g = new THREE.Group(); g.position.set(i ? 0.09 : -0.09, 0, -0.06);
    const a = ribbon(0.34, 0.13, 0.11); g.add(a);
    const knee = new THREE.Group(); knee.position.y = -0.33; g.add(knee);
    const b = ribbon(0.32, 0.11, 0.06); knee.add(b);
    g.userData.knee = knee;
    scarfRoot.add(g); return g;
  });
  function limb(len, r0, r1, mat) {
    const pivot = new THREE.Group();
    pivot.add(taper(len, r0, r1, mat));
    const joint = new THREE.Group(); joint.position.y = -len; pivot.add(joint);
    return { pivot, joint };
  }
  // arms (right arm at -x since the character faces +z)
  const armR = limb(0.42, 0.085, 0.07, M.suit), foreR = limb(0.4, 0.072, 0.058, M.dark);
  const armL = limb(0.42, 0.085, 0.07, M.suit), foreL = limb(0.4, 0.072, 0.058, M.dark);
  armR.pivot.position.set(-0.4, 0.72, 0); armL.pivot.position.set(0.4, 0.72, 0);
  armR.pivot.rotation.order = armL.pivot.rotation.order = 'YXZ';
  armR.joint.add(foreR.pivot); armL.joint.add(foreL.pivot);
  [armR, armL].forEach((a) => {
    const pad = mesh(new THREE.SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M.dark); pad.scale.set(1, 0.85, 0.95); pad.position.y = 0.02; a.pivot.add(pad);
    const padTrim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.01, 6, 24), M.visor); padTrim.rotation.x = Math.PI / 2; padTrim.position.y = -0.02; a.pivot.add(padTrim);
    a.joint.add(sph(0.075, M.joint));
  });
  [foreR, foreL].forEach((f) => {
    const cuff = mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.16, 14), M.suit); cuff.position.y = -0.3; f.pivot.add(cuff);
    const hand = sph(0.07, M.joint, 0.9, 1.15, 1.0); hand.position.y = -0.44; f.pivot.add(hand);
  });
  spine.add(armR.pivot, armL.pivot);
  // legs
  const legR = limb(0.46, 0.12, 0.09, M.suit), shinR = limb(0.46, 0.09, 0.068, M.dark);
  const legL = limb(0.46, 0.12, 0.09, M.suit), shinL = limb(0.46, 0.09, 0.068, M.dark);
  legR.pivot.position.set(-0.15, 0.95, 0); legL.pivot.position.set(0.15, 0.95, 0);
  legR.joint.add(shinR.pivot); legL.joint.add(shinL.pivot);
  [legR, legL].forEach((l) => { const knee = sph(0.085, M.dark, 1, 1.1, 0.9); knee.position.set(0, 0.0, 0.05); l.joint.add(knee); });
  [shinR, shinL].forEach((sh) => {
    const boot = mesh(new THREE.LatheGeometry([V2(0.075, 0.13), V2(0.1, 0.1), V2(0.105, 0.0), V2(0.098, -0.1), V2(0.09, -0.13)], 16), M.suit); boot.position.y = -0.33; sh.pivot.add(boot);
    const bootTrim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.009, 6, 20), M.visor); bootTrim.rotation.x = Math.PI / 2; bootTrim.position.y = -0.22; sh.pivot.add(bootTrim);
    const foot = sph(0.1, M.dark, 0.95, 0.62, 1.7); foot.position.set(0, -0.44, 0.07); sh.pivot.add(foot);
    const sole = mesh(new THREE.BoxGeometry(0.17, 0.035, 0.32), M.joint); sole.position.set(0, -0.48, 0.07); sh.pivot.add(sole);
  });
  body.add(legR.pivot, legL.pivot);
  // the Brush (sword): bevelled extruded blade with a glowing core line
  const swordPivot = new THREE.Group(); foreR.joint.add(swordPivot);
  const hilt = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 10), M.joint); hilt.position.y = 0.02; swordPivot.add(hilt);
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), M.visor); pommel.position.y = 0.16; swordPivot.add(pommel);
  const guard = mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 18, Math.PI), M.dark); guard.position.y = -0.07; guard.rotation.z = Math.PI; swordPivot.add(guard);
  const bs = new THREE.Shape();
  bs.moveTo(-0.05, 0); bs.lineTo(0.05, 0); bs.lineTo(0.045, -0.95); bs.lineTo(0, -1.2); bs.lineTo(-0.045, -0.95); bs.lineTo(-0.05, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(bs, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.012, bevelSegments: 1, steps: 1 });
  bladeGeo.translate(0, 0, -0.004);
  const blade = mesh(bladeGeo, M.blade); blade.position.y = -0.1; swordPivot.add(blade);
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.9, 0.03), PF.R.mats.glow(0x7fd8ff, 2.2)); fuller.position.y = -0.6; swordPivot.add(fuller);
  const bladeBase = new THREE.Object3D(); bladeBase.position.y = -0.2; swordPivot.add(bladeBase);
  const bladeTip = new THREE.Object3D(); bladeTip.position.y = -1.3; swordPivot.add(bladeTip);
  // one vertex-coloured material for suit, plate, dark metal and joints, so each
  // rigid part draws once; outfits repaint the colours by role
  const ROLE = new Map([[M.suit, 0], [M.plate, 1], [M.dark, 2], [M.joint, 3]]);
  const pal = [new THREE.Color(0xe9e7f7), new THREE.Color(0xc9c6e2), new THREE.Color(0x272540), new THREE.Color(0x15142a)];
  M.body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.28 });
  root.traverse((o) => {
    if (!o.isMesh || !ROLE.has(o.material)) return;
    if (o.geometry.index) { const g = o.geometry.toNonIndexed(); o.geometry.dispose(); o.geometry = g; }
    const n = o.geometry.attributes.position.count;
    o.geometry.setAttribute('role', new THREE.BufferAttribute(new Float32Array(n).fill(ROLE.get(o.material)), 1));
    o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    o.material = M.body;
  });
  function paint() {
    root.traverse((o) => {
      const g = o.isMesh && o.geometry.attributes.role; if (!g) return;
      const c = o.geometry.attributes.color;
      for (let i = 0; i < g.count; i++) { const col = pal[g.getX(i)]; c.setXYZ(i, col.r, col.g, col.b); }
      c.needsUpdate = true;
    });
  }
  // collapse each rigid part (spine, head, each limb segment, sword) into one mesh
  // per material: the joints stay separate, so the rig animates exactly as before
  const keepLive = new Set([core, crest]);
  function mergeRigid(grp) {
    const byMat = new Map();
    for (const o of grp.children.slice()) {
      if (!o.isMesh || o.children.length || keepLive.has(o)) continue;
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(o);
    }
    for (const [mat, list] of byMat) {
      if (list.length < 2) continue;
      const geos = list.map((o) => { o.updateMatrix(); let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrix); return g; });
      let n = 0; geos.forEach((g) => (n += g.attributes.position.count));
      const out = new THREE.BufferGeometry();
      for (const [name, sz] of [['position', 3], ['normal', 3], ['color', 3], ['role', 1]]) {
        if (!geos[0].attributes[name]) continue;
        const arr = new Float32Array(n * sz); let off = 0; for (const g of geos) { arr.set(g.attributes[name].array, off); off += g.attributes[name].array.length; }
        out.setAttribute(name, new THREE.BufferAttribute(arr, sz));
      }
      out.computeBoundingSphere();
      geos.forEach((g) => g.dispose());
      const m = new THREE.Mesh(out, mat); m.castShadow = list.some((o) => o.castShadow);
      list.forEach((o) => { grp.remove(o); o.geometry.dispose(); });
      grp.add(m);
    }
  }
  const groups = []; root.traverse((o) => { if (!o.isMesh) groups.push(o); });
  groups.forEach(mergeRigid);
  paint();
  PF.R.scene.add(root);
  const trail = fx.trail(0x9fe8ff, 16);

  /* ---------- state ---------- */
  const R = 0.42, H = 1.9;
  const P = {
    pos: new THREE.Vector3(0, 0, 12), prev: new THREE.Vector3(0, 0, 12), vel: new THREE.Vector3(),
    facing: Math.PI, faceVis: Math.PI, state: 'ground', t: 0, grounded: true,
    coyote: 0, jumpBuf: 0, atkBuf: null, atkBufT: 0, dodgeBuf: 0, parryBuf: 0,
    airDash: true, hp: 100, maxHp: 100, iframes: 0, atk: null, hitSet: new Set(),
    chargeT: 0, charged: false, lock: null, hang: null, ledgeCooldown: 0, dodgeDir: { x: 0, z: 1 },
    squash: 0, phase: 0, combo: 0, comboT: 0, god: false, perfectT: 0, landed: 0, climbFrom: null,
    groundBox: null, safe: new THREE.Vector3(0, 0, 12), safeT: 0, airJumps: 1, atkMult: 1, fallT: 0,
    // M6: skill/job modifiers (PF.meta.mods), extra air dashes, style-shift window, second boot
    mod: { hp: 0, atk: 1, comboMul: 1, heavyMul: 1, critMul: 1.5, shiftMul: 1, spd: 1, dodge: 1, airDashes: 1, dmgTaken: 1, guardMul: 1, regen: 0, secondBoot: false, parry: 0, magnet: 1, pixelMul: 1, finisherHeal: 0, bolt: false },
    extraDash: 0, shiftT: 0, bootUsed: false, calmT: 0, regenAcc: 0,
  };
  PF.events.on('lens', () => { P.shiftT = 3; });

  /* ---------- attack table ---------- */
  // pose: arm (x,y,z) start->end, torso yaw start->end, blade tilt
  const ATK = {
    l1: { dur: 0.38, act: [0.09, 0.17], dmg: 10, range: 2.6, arc: 2.2, lunge: 5, poise: 14, knock: 3, cancel: 0.22, next: 'l2', stop: 3, shake: 0.16,
      a0: [-1.5, -1.9, -0.2], a1: [-1.3, 1.4, 0], t0: -0.55, t1: 0.55, tilt: -0.2 },
    l2: { dur: 0.4, act: [0.09, 0.18], dmg: 12, range: 2.6, arc: 2.2, lunge: 5, poise: 16, knock: 3.5, cancel: 0.24, next: 'l3', stop: 3, shake: 0.18,
      a0: [-1.25, 1.5, 0.6], a1: [-1.5, -1.8, 0.4], t0: 0.55, t1: -0.65, tilt: -0.1 },
    l3: { dur: 0.62, act: [0.17, 0.27], dmg: 22, range: 3.0, arc: 2.3, lunge: 8, poise: 34, knock: 9, cancel: 0.46, next: null, stop: 6, shake: 0.38, fin: true,
      a0: [-3.0, -0.25, 0], a1: [-0.45, 0.15, 0], t0: 0, t1: 0, tilt: 0, pitch: 0.35 },
    h1: { dur: 0.74, act: [0.3, 0.4], dmg: 26, range: 3.1, arc: 2.6, lunge: 7, poise: 42, knock: 10, cancel: 0.56, next: null, stop: 7, shake: 0.42, heavy: true,
      a0: [-1.65, -2.5, -0.3], a1: [-1.3, 1.9, 0], t0: -1.0, t1: 1.0, tilt: -0.15 },
    spin: { dur: 0.62, act: [0.06, 0.4], dmg: 16, range: 3.5, arc: 7, lunge: 2, poise: 30, knock: 11, cancel: 0.5, next: null, stop: 5, shake: 0.45, multi: 0.17,
      a0: [-1.55, -1.6, 0], a1: [-1.55, -1.6, 0], t0: 0, t1: 0, tilt: 0, spin: true },
    a1: { dur: 0.34, act: [0.07, 0.15], dmg: 10, range: 2.5, arc: 2.4, lunge: 2, poise: 12, knock: 2, cancel: 0.2, next: 'a2', stop: 3, shake: 0.15, air: true,
      a0: [-1.5, -1.9, -0.2], a1: [-1.3, 1.4, 0], t0: -0.5, t1: 0.5, tilt: -0.2 },
    a2: { dur: 0.42, act: [0.08, 0.17], dmg: 13, range: 2.6, arc: 2.4, lunge: 2, poise: 16, knock: 6, cancel: 0.3, next: null, stop: 4, shake: 0.22, air: true,
      a0: [-1.25, 1.5, 0.6], a1: [-1.5, -1.8, 0.4], t0: 0.5, t1: -0.6, tilt: -0.1 },
    plunge: { dur: 9, act: [0, 9], dmg: 24, range: 3.8, arc: 7, lunge: 0, poise: 40, knock: 9, cancel: 9, next: null, stop: 7, shake: 0.55,
      a0: [-3.1, 0, 0], a1: [-0.4, 0, 0], t0: 0, t1: 0, tilt: 0 },
  };

  /* ---------- helpers ---------- */
  function setState(s) { P.state = s; P.t = 0; }
  function enemies() { return PF.enemies ? PF.enemies.list.filter((e) => e.alive) : []; }
  function angleTo(e) { return Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z); }
  function moveWorld() {
    if (PF.lens && PF.lens.wheelOpen) return { x: 0, z: 0, mag: 0 };
    const m = input.move();
    const f = cam.forward(), r = cam.right();
    const x = f.x * m.y + r.x * m.x, z = f.z * m.y + r.z * m.x;
    const mag = Math.min(1, Math.hypot(x, z));
    return { x, z, mag };
  }
  function autoTarget(dirAngle, maxD = 5.5, cone = 1.0) {
    let best = null, bs = Infinity;
    for (const e of enemies()) {
      const d = len2(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
      if (d > maxD) continue;
      const da = Math.abs(wrapAngle(angleTo(e) - dirAngle));
      if (da > cone) continue;
      const s = d + da * 3;
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }
  function toggleLock() {
    if (P.lock) { P.lock = null; sfx('ui'); return; }
    const f = cam.forward();
    const fa = Math.atan2(f.x, f.z);
    let best = null, bs = Infinity;
    for (const e of enemies()) {
      const d = len2(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
      if (d > 20) continue;
      const s = d + Math.abs(wrapAngle(angleTo(e) - fa)) * 8;
      if (s < bs) { bs = s; best = e; }
    }
    P.lock = best;
    if (best) sfx('uiOk');
  }
  function retarget() {
    if (P.lock && !P.lock.alive) {
      let best = null, bd = 12;
      for (const e of enemies()) { const d = len2(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < bd) { bd = d; best = e; } }
      P.lock = best;
    }
  }
  function moveToward(cur, target, maxDelta) { return Math.abs(target - cur) <= maxDelta ? target : cur + Math.sign(target - cur) * maxDelta; }

  /* ---------- attacks ---------- */
  function startAttack(key) {
    const a = ATK[key];
    P.atk = a; P.atkKey = key; P.hitSet.clear(); P.finHealed = false; P.chargeT = 0; P.charged = false; P.nextHit = 0;
    setState('attack');
    const mv = moveWorld();
    const inDir = mv.mag > 0.2 ? Math.atan2(mv.x, mv.z) : P.facing;
    const tgt = P.lock && P.lock.alive ? P.lock : autoTarget(inDir, a.air ? 4 : 5.5, mv.mag > 0.2 ? 1.0 : 1.6);
    P.target = tgt;
    P.facing = tgt ? angleTo(tgt) : inDir;
    if (a.air) { P.vel.y = Math.max(P.vel.y, 1.5); }
    if (key === 'plunge') { P.vel.set(0, 3, 0); }
    if (!a.heavy && key !== 'plunge') sfx(key === 'spin' ? 'heavySwing' : 'swing', key === 'l3' ? 0.7 : 1 + Math.random() * 0.15);
    trail.color = a.heavy || key === 'spin' || key === 'plunge' ? 0xffd88a : 0x9fe8ff;
    if (P.mod.bolt && (key === 'l3' || key === 'spin')) setTimeout(() => fireBolt(), key === 'l3' ? 150 : 60);
  }
  // Compiler job: a homing bolt that seeks the nearest enemy
  function fireBolt() {
    if (P.state === 'dead' || !PF.enemies) return;
    const ox = P.pos.x + Math.sin(P.facing) * 0.6, oy = P.pos.y + 1.3, oz = P.pos.z + Math.cos(P.facing) * 0.6;
    let tgt = P.target && P.target.alive ? P.target : autoTarget(P.facing, 14, 1.4);
    const s = PF.enemies.shoot(ox, oy, oz, Math.sin(P.facing) * 16, 0, Math.cos(P.facing) * 16, { color: 0xb07cff, size: 0.24, life: 1.6, player: true, pdmg: Math.round(14 * P.atkMult),
      onUpdate: (b, dt) => { if (!tgt || !tgt.alive) return; const dx = tgt.pos.x - b.x, dy = tgt.pos.y + tgt.H * 0.5 - b.y, dz = tgt.pos.z - b.z, d = Math.hypot(dx, dy, dz) || 1, sp = 18; b.vx = damp(b.vx, dx / d * sp, 6, dt); b.vy = damp(b.vy, dy / d * sp, 6, dt); b.vz = damp(b.vz, dz / d * sp, 6, dt); } });
    sfx('dash', 1.4);
    return s;
  }

  function hitCheck(a, mult = 1, radialOnly = false) {
    let any = false, power = 0;
    for (const e of enemies()) {
      if (P.hitSet.has(e) || e.invuln) continue;
      const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > a.range + e.R) continue;
      if (e.pos.y > P.pos.y + 2.4 || e.pos.y + e.H < P.pos.y - 0.6) continue;
      if (!radialOnly && d > e.R + 0.7 && Math.abs(wrapAngle(Math.atan2(dx, dz) - P.facing)) > a.arc / 2) continue;
      const nx = d > 0.01 ? dx / d : Math.sin(P.facing), nz = d > 0.01 ? dz / d : Math.cos(P.facing);
      const crit = e.staggered;
      const heavyHit = !!(a.heavy || a.spin || P.atkKey === 'plunge');
      const styleMul = (heavyHit ? P.mod.heavyMul : P.mod.comboMul) * (P.shiftT > 0 ? P.mod.shiftMul : 1);
      const dmg = Math.round(a.dmg * mult * P.atkMult * styleMul * (crit ? P.mod.critMul : 1) * (0.92 + Math.random() * 0.16));
      const res = e.takeHit({ dmg, nx, nz, knock: a.knock, poise: a.poise, launch: a.fin || P.atkKey === 'plunge' ? 5 : a.air ? 3 : 0, air: a.air, heavy: !!(a.heavy || a.spin || P.atkKey === 'plunge'), src: 'player' });
      if (res === 'blocked') { P.hitSet.add(e); any = true; power = Math.max(power, 2); continue; }
      P.hitSet.add(e);
      any = true;
      power = Math.max(power, a.stop);
      const hx = e.pos.x - nx * e.R * 0.6, hz = e.pos.z - nz * e.R * 0.6;
      fx.presets.hit(hx, e.pos.y + e.H * 0.55, hz, nx, nz, a.stop / 5, crit ? 0xffd88a : 0xffffff);
      fx.number(e.pos.x, e.pos.y + e.H + 0.3, e.pos.z, dmg, crit ? 'crit' : '');
      P.combo++; P.comboT = 2.6;
      PF.events.emit('combo', P.combo);
    }
    // Mold: strikes reshape clay columns in CLAY lens
    if (moldActive()) for (const b of world.molds) {
      if (P.hitSet.has(b)) continue;
      const cx = clamp(P.pos.x, b.min.x, b.max.x), cz = clamp(P.pos.z, b.min.z, b.max.z);
      const dx = cx - P.pos.x, dz = cz - P.pos.z, d = Math.hypot(dx, dz);
      if (d > a.range) continue;
      if (b.max.y < P.pos.y + 0.1 || b.min.y > P.pos.y + 2) { if (!(b.max.y >= P.pos.y - 0.2 && b.max.y < P.pos.y + 0.6)) continue; }
      if (d > 0.3 && Math.abs(wrapAngle(Math.atan2(dx, dz) - P.facing)) > a.arc / 2) continue;
      P.hitSet.add(b); world.toggleMold(b);
      fx.presets.hit(cx, P.pos.y + 1, cz, -dx / (d || 1), -dz / (d || 1), 0.6, 0xff8f6a);
      cam.shake(0.2); any = true; power = Math.max(power, 3);
    }
    if (any) {
      PF.game.hitstop(power);
      cam.shake(a.shake);
      sfx(power >= 6 ? 'crit' : 'hit', power / 5); PF.haptic(power >= 6 ? 30 : 12);
      if (P.target && P.target.alive) P.vel.x = P.vel.z = 0; // stop lunging on contact
      if (a.fin && P.mod.finisherHeal && !P.finHealed && power >= a.stop) { P.finHealed = true; heal(P.mod.finisherHeal); }
    }
    return any;
  }

  function updateAttack(dt, mv) {
    const a = P.atk;
    // heavy charge: hold to charge into a spin
    if (P.atkKey === 'h1' && input.held('heavy') && P.t >= 0.24 && P.chargeT < 1.2) {
      P.chargeT += dt; P.t = 0.24;
      if (P.chargeT >= 0.45 && !P.charged) { P.charged = true; sfx('charge'); fx.flash(0.12); }
      if (Math.random() < 0.6) fx.presets.charge(P.pos.x, P.pos.y + 1.1, P.pos.z);
      if (P.lock && P.lock.alive) P.facing = dampAngle(P.facing, angleTo(P.lock), 10, dt);
      else if (mv.mag > 0.2) P.facing = dampAngle(P.facing, Math.atan2(mv.x, mv.z), 8, dt);
      P.vel.x = moveToward(P.vel.x, 0, 60 * dt); P.vel.z = moveToward(P.vel.z, 0, 60 * dt);
      return;
    }
    if (P.atkKey === 'h1' && P.charged) { startAttack('spin'); return; }
    if (P.atkKey === 'h1' && P.t >= 0.24 && P.t - dt <= 0.24) sfx('heavySwing');

    if (P.atkKey === 'plunge') {
      if (P.t < 0.14) { P.vel.y = 0; }
      else if (!P.grounded) { P.vel.y = -32; if (P.lock && P.lock.alive) { const k = Math.min(1, dt * 4); P.vel.x = (P.lock.pos.x - P.pos.x) * k * 6; P.vel.z = (P.lock.pos.z - P.pos.z) * k * 6; } }
      else if (!P.plunged) {
        P.plunged = true; P.plungeT = P.t;
        hitCheck(a, 1, true);
        fx.presets.slam(P.pos.x, P.pos.z, 3.8);
        cam.shake(0.55); sfx('slam');
      } else if (P.t - P.plungeT > 0.32) { P.plunged = false; setState('ground'); P.atk = null; }
      if (P.plunged) { P.vel.x = P.vel.z = 0; }
      return;
    }

    // lunge (aim-assisted, stops short of the target)
    const k = P.t < a.act[1] ? 1 - P.t / a.act[1] : 0;
    let lunge = a.lunge * k;
    if (P.target && P.target.alive) {
      const d = len2(P.target.pos.x - P.pos.x, P.target.pos.z - P.pos.z) - P.target.R - R;
      if (d < 0.6) lunge = 0;
      if (P.t < a.act[0]) P.facing = dampAngle(P.facing, angleTo(P.target), 20, dt);
    }
    P.vel.x = Math.sin(P.facing) * lunge;
    P.vel.z = Math.cos(P.facing) * lunge;
    if (a.air) P.vel.y = Math.max(P.vel.y, -2);

    // active frames
    if (P.t >= a.act[0] && P.t <= a.act[1]) {
      if (a.multi) {
        if (P.t >= P.nextHit) { P.hitSet.clear(); hitCheck(a, 1, true); P.nextHit = P.t + a.multi; }
      } else hitCheck(a);
    }
    if (a.spin && P.t < a.act[1]) fx.presets.afterimage(P.pos.x, P.pos.y, P.pos.z);

    // cancels
    if (P.t >= a.cancel) {
      if (P.atkBuf === 'light' && a.next) { P.atkBuf = null; startAttack(a.next); return; }
      if (P.atkBuf === 'heavy' && !a.heavy && !a.spin && !a.air) { P.atkBuf = null; startAttack('h1'); return; }
      if (P.atkBuf === 'heavy' && a.air && !P.grounded) { P.atkBuf = null; startAttack('plunge'); return; }
    }
    if (P.t >= a.act[1] + 0.04 && P.dodgeBuf > 0) { P.atk = null; tryDodge(mv); return; }
    if (P.t >= a.act[1] + 0.06 && P.jumpBuf > 0 && P.grounded) { P.atk = null; setState('ground'); return; }
    if (P.t >= a.dur) { P.atk = null; setState(P.grounded ? 'ground' : 'air'); }
  }

  function tryDodge(mv) {
    P.dodgeBuf = 0;
    const ang = mv.mag > 0.2 ? Math.atan2(mv.x, mv.z) : P.facing + (P.lock ? Math.PI : 0);
    P.dodgeDir.x = Math.sin(ang); P.dodgeDir.z = Math.cos(ang);
    if (P.grounded) {
      setState('dodge');
      if (!P.lock) P.facing = ang;
      sfx('dodge');
      fx.presets.dust(P.pos.x, P.pos.y, P.pos.z, 6, 0.6);
    } else if (P.airDash || P.extraDash > 0) {
      if (P.airDash) P.airDash = false; else P.extraDash--;
      setState('airdash');
      P.facing = ang;
      sfx('dash'); cam.kick(4);
    }
  }

  /* ---------- damage intake ---------- */
  function hurt(h) {
    if (P.state === 'dead') return 'none';
    if (P.iframes > 0) {
      if (P.state === 'dodge' && P.t < 0.2 && P.perfectT <= 0) {
        P.perfectT = 1.2;
        fx.number(P.pos.x, P.pos.y + 2.2, P.pos.z, 'PERFECT', 'txt');
        PF.game.slowmo(0.35, 0.45);
        sfx('charge');
      }
      return 'dodged';
    }
    const facingSrc = Math.abs(wrapAngle(Math.atan2(-h.nx, -h.nz) - P.facing)) < 1.9;
    if (P.state === 'parry' && facingSrc && !h.hazard) {
      if (P.t <= PF.game.parryWindow()) {
        P.iframes = 0.4;
        PF.game.hitstop(9); PF.game.slowmo(0.25, 0.4);
        fx.flash(0.35);
        fx.presets.parry(P.pos.x + Math.sin(P.facing) * 0.8, P.pos.y + 1.3, P.pos.z + Math.cos(P.facing) * 0.8);
        fx.number(P.pos.x, P.pos.y + 2.3, P.pos.z, 'PARRY', 'txt');
        cam.shake(0.3); cam.kick(-5);
        sfx('parry'); PF.haptic(40);
        P.parried = 0.3;
        PF.events.emit('parry');
        if (P.mod.parryHeal) heal(P.mod.parryHeal);
        return 'parry';
      }
      // guard
      const d = Math.ceil(h.dmg * 0.2 * P.mod.guardMul);
      if (!P.god && !PF.Save.data.settings.assist) P.hp = Math.max(1, P.hp - d);
      P.vel.x = h.nx * 4; P.vel.z = h.nz * 4;
      fx.presets.hit(P.pos.x + Math.sin(P.facing) * 0.6, P.pos.y + 1.2, P.pos.z + Math.cos(P.facing) * 0.6, -h.nx, -h.nz, 0.5, 0x9fe8ff);
      cam.shake(0.2); sfx('guard');
      PF.events.emit('playerHp');
      return 'guard';
    }
    const dmgIn = Math.max(1, Math.round(h.dmg * P.mod.dmgTaken));
    if (!P.god && !PF.Save.data.settings.assist) P.hp = Math.max(0, P.hp - dmgIn);
    if (P.hp <= 0 && P.mod.secondBoot && !P.bootUsed) {
      P.bootUsed = true; P.hp = 1;
      fx.number(P.pos.x, P.pos.y + 2.6, P.pos.z, 'SECOND BOOT', 'txt'); fx.flash(0.5); PF.game.slowmo(0.3, 0.6); sfx('charge');
    }
    P.calmT = 0;
    PF.haptic(70);
    P.combo = 0; PF.events.emit('combo', 0);
    fx.number(P.pos.x, P.pos.y + 2.1, P.pos.z, dmgIn, 'player');
    fx.hurt(0.9); cam.shake(0.5); sfx('hurt');
    PF.game.hitstop(5);
    const kr = snapActive() ? 0.2 : 1; // Pixel Snap: knockback resistance
    P.vel.set(h.nx * h.knock * kr, (h.launch || 4) * (kr < 1 ? 0.5 : 1), h.nz * h.knock * kr);
    P.grounded = false;
    P.facing = Math.atan2(-h.nx, -h.nz);
    P.atk = null; trail.stop();
    PF.events.emit('playerHp');
    if (P.hp <= 0) { setState('dead'); sfx('death'); PF.events.emit('playerDead'); P.iframes = 99; return 'hit'; }
    setState('hurt');
    P.iframes = 0.9;
    return 'hit';
  }

  /* ---------- fixed update ---------- */
  function update(dt) {
    P.prev.copy(P.pos);
    P.t += dt;
    P.iframes -= dt; P.coyote -= dt; P.jumpBuf -= dt; P.dodgeBuf -= dt; P.parryBuf -= dt; P.atkBufT -= dt;
    P.ledgeCooldown -= dt; P.perfectT -= dt; P.comboT -= dt; P.shiftT -= dt; P.calmT += dt;
    // Self-Repair: out of combat, slowly restore integrity
    if (P.mod.regen && P.state !== 'dead' && P.hp < P.maxHp && P.calmT > 4 && !(PF.bosses && PF.bosses.active) && !(PF.enemies && PF.enemies.list.some((e) => e.alive))) {
      P.regenAcc += P.mod.regen * dt;
      if (P.regenAcc >= 1) { const n = Math.floor(P.regenAcc); P.regenAcc -= n; P.hp = Math.min(P.maxHp, P.hp + n); PF.events.emit('playerHp'); }
    }
    if (P.comboT <= 0 && P.combo) { P.combo = 0; PF.events.emit('combo', 0); }
    if (P.atkBufT <= 0) P.atkBuf = null;
    retarget();

    const live = P.state !== 'dead';
    if (live) {
      if (input.consume('jump')) P.jumpBuf = 0.14;
      if (input.consume('light')) { P.atkBuf = 'light'; P.atkBufT = 0.32; }
      if (input.consume('heavy')) { P.atkBuf = 'heavy'; P.atkBufT = 0.32; }
      if (input.consume('dodge')) P.dodgeBuf = 0.16;
      if (input.consume('parry')) P.parryBuf = 0.12;
      if (input.consume('lock')) toggleLock();
    }
    const mv = moveWorld();
    const G = 34;
    let gravityScale = 1, useVel = true;

    switch (P.state) {
      case 'ground':
      case 'air': {
        const lockFace = P.lock && P.lock.alive && P.grounded;
        const max = 7.6 * mv.mag * P.mod.spd;
        const acc = P.grounded ? 75 : 24;
        P.vel.x = moveToward(P.vel.x, mv.x / (mv.mag || 1) * max, acc * dt);
        P.vel.z = moveToward(P.vel.z, mv.z / (mv.mag || 1) * max, acc * dt);
        if (lockFace) P.facing = dampAngle(P.facing, angleTo(P.lock), 14, dt);
        else if (mv.mag > 0.1) P.facing = dampAngle(P.facing, Math.atan2(mv.x, mv.z), P.grounded ? 16 : 7, dt);
        // jump (with coyote time + buffer)
        if (P.jumpBuf > 0 && (P.grounded || P.coyote > 0)) {
          P.jumpBuf = 0; P.coyote = 0;
          P.vel.y = bounceActive() ? 15.5 : 12; P.grounded = false; setState('air');
          if (bounceActive()) { P.squash = -0.45; PF.audio.play('jump'); fx.ring(P.pos.x, P.pos.y + 0.1, P.pos.z, { color: 0xd9c8a0, from: 0.4, to: 2.2, life: 0.3 }); }
          P.squash = -0.22; sfx('jump');
          fx.presets.dust(P.pos.x, P.pos.y, P.pos.z, 5, 0.5);
        } else if (P.jumpBuf > 0 && !P.grounded && P.airJumps > 0 && snapActive()) {
          // Pixel Snap double jump
          P.jumpBuf = 0; P.airJumps--;
          P.vel.y = 11; setState('air');
          P.squash = -0.25; sfx('jump'); PF.audio.play('ui');
          for (let i = 0; i < 12; i++) fx.emit('spark', { x: P.pos.x, y: P.pos.y + 0.2, z: P.pos.z, vx: Math.cos(i / 2) * 5, vy: -2, vz: Math.sin(i / 2) * 5, life: 0.35, size: 0.14, color: 0x5ff0c8, drag: 6 });
          fx.ring(P.pos.x, P.pos.y + 0.1, P.pos.z, { color: 0x5ff0c8, from: 0.3, to: 1.8, life: 0.25 });
        }
        if (!P.grounded) {
          gravityScale = P.vel.y < 0 ? 1.65 : input.held('jump') ? 1 : 2.0; // variable jump height
          // Fold: hold jump while falling in PAPER lens to glide
          P.gliding = P.vel.y < 0 && input.held('jump') && foldActive();
          if (P.gliding) { gravityScale = 0.25; P.vel.y = Math.max(P.vel.y, -2.4); if (Math.random() < 0.3) fx.emit('spark', { x: P.pos.x, y: P.pos.y + 1.2, z: P.pos.z, vy: 1, life: 0.3, size: 0.08, color: 0xffb84d }); }
          // ledge grab
          if (P.vel.y < 0 && mv.mag > 0.3 && P.ledgeCooldown <= 0) {
            const L = world.findLedge(P.pos, R, mv.x / mv.mag, mv.z / mv.mag);
            if (L) {
              P.hang = L; setState('hang'); P.vel.set(0, 0, 0);
              P.pos.set(L.x, L.top - 1.72, L.z); P.facing = Math.atan2(-L.nx, -L.nz);
              P.airDash = true; P.extraDash = P.mod.airDashes - 1; sfx('land', 0.6); break;
            }
          }
        }
        if (P.dodgeBuf > 0) tryDodge(mv);
        else if (P.atkBuf && (P.grounded || P.state === 'air')) {
          const k = P.atkBuf; P.atkBuf = null;
          if (P.grounded) startAttack(k === 'light' ? 'l1' : 'h1');
          else startAttack(k === 'light' ? 'a1' : 'plunge');
        } else if (P.parryBuf > 0 && P.grounded) {
          P.parryBuf = 0; setState('parry'); P.vel.x *= 0.2; P.vel.z *= 0.2;
        }
        break;
      }
      case 'dodge': {
        const D = (vdashActive() ? 0.46 : 0.38) * P.mod.dodge, k = P.t / D;
        const sp = lerp(17, 3, easeOut(k));
        P.vel.x = P.dodgeDir.x * sp; P.vel.z = P.dodgeDir.z * sp;
        if (P.t < 0.26) P.iframes = Math.max(P.iframes, 0.02);
        if (P.t > 0.05 && Math.random() < 0.7) fx.presets.afterimage(P.pos.x, P.pos.y, P.pos.z);
        if (P.t > 0.22 && P.atkBuf) { const kk = P.atkBuf; P.atkBuf = null; startAttack(kk === 'light' ? 'l1' : 'h1'); break; }
        if (P.t > 0.2 && P.jumpBuf > 0 && P.grounded) { setState('ground'); break; }
        if (P.t >= D) setState(P.grounded ? 'ground' : 'air');
        break;
      }
      case 'airdash': {
        P.vel.x = P.dodgeDir.x * 19; P.vel.z = P.dodgeDir.z * 19; P.vel.y = 0; gravityScale = 0;
        P.iframes = Math.max(P.iframes, 0.02);
        fx.presets.afterimage(P.pos.x, P.pos.y, P.pos.z);
        if (P.t >= (vdashActive() ? 0.3 : 0.2)) { P.vel.x *= 0.45; P.vel.z *= 0.45; setState('air'); }
        break;
      }
      case 'attack':
        updateAttack(dt, mv);
        if (P.atk && P.atk.air) gravityScale = 0.35;
        if (P.atkKey === 'plunge') gravityScale = 0;
        break;
      case 'parry': {
        const win = PF.game.parryWindow();
        P.vel.x = moveToward(P.vel.x, mv.x * 2.2, 30 * dt);
        P.vel.z = moveToward(P.vel.z, mv.z * 2.2, 30 * dt);
        if (P.lock && P.lock.alive) P.facing = dampAngle(P.facing, angleTo(P.lock), 12, dt);
        if (P.t > win + 0.12 && !input.held('parry')) setState('ground');
        if (P.t > win && P.dodgeBuf > 0) tryDodge(mv);
        if (P.t > win && P.atkBuf) { const kk = P.atkBuf; P.atkBuf = null; startAttack(kk === 'light' ? 'l1' : 'h1'); }
        break;
      }
      case 'hang': {
        useVel = false;
        P.vel.set(0, 0, 0);
        const into = mv.mag > 0.3 ? (mv.x * -P.hang.nx + mv.z * -P.hang.nz) / mv.mag : 0;
        if (P.jumpBuf > 0 || (into > 0.7 && P.t > 0.25)) {
          P.jumpBuf = 0;
          P.climbFrom = P.pos.clone();
          P.climbTo = new THREE.Vector3(P.hang.x - P.hang.nx * (R + 0.35), P.hang.top, P.hang.z - P.hang.nz * (R + 0.35));
          setState('climb'); sfx('jump');
        } else if (P.dodgeBuf > 0 || into < -0.6) {
          P.dodgeBuf = 0; P.ledgeCooldown = 0.4;
          P.pos.x += P.hang.nx * 0.15; P.pos.z += P.hang.nz * 0.15;
          setState('air'); P.grounded = false;
        }
        break;
      }
      case 'climb': {
        useVel = false; gravityScale = 0;
        const k = Math.min(1, P.t / 0.3);
        const up = Math.min(1, k * 1.6), fwd = smooth(Math.max(0, (k - 0.35) / 0.65));
        P.pos.set(lerp(P.climbFrom.x, P.climbTo.x, fwd), lerp(P.climbFrom.y, P.climbTo.y, easeOut(up)), lerp(P.climbFrom.z, P.climbTo.z, fwd));
        if (k >= 1) { P.grounded = true; P.vel.set(0, 0, 0); setState('ground'); P.squash = 0.15; }
        break;
      }
      case 'hurt': {
        P.vel.x = moveToward(P.vel.x, 0, 14 * dt); P.vel.z = moveToward(P.vel.z, 0, 14 * dt);
        if (P.t > 0.4) setState(P.grounded ? 'ground' : 'air');
        break;
      }
      case 'dead': {
        P.vel.x *= 0.9; P.vel.z *= 0.9;
        break;
      }
    }

    if (useVel) {
      if (!P.grounded || P.vel.y > 0) P.vel.y = Math.max(-26, P.vel.y - G * gravityScale * dt);
      P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; P.pos.y += P.vel.y * dt;
      // ceiling
      if (P.vel.y > 0) { const c = world.ceilingAt(P.pos.x, P.pos.z, R * 0.8, P.pos.y, H); if (P.pos.y + H > c) { P.pos.y = c - H; P.vel.y = 0; } }
      // ground
      const g = world.groundAt(P.pos.x, P.pos.z, R, P.pos.y);
      if (P.vel.y <= 0 && P.pos.y <= g + (P.grounded ? 0.46 : 0)) {
        if (!P.grounded) {
          const impact = -P.landVy || 0;
          P.squash = clamp(impact / 60, 0.08, 0.3);
          if (impact > 8) { sfx('land', impact / 20); fx.presets.dust(P.pos.x, g, P.pos.z, 6, impact / 18); }
          P.airDash = true; P.airJumps = 1; P.extraDash = P.mod.airDashes - 1;
          if (P.state === 'air') setState('ground');
        }
        P.pos.y = g; P.vel.y = 0; P.grounded = true;
      } else if (P.grounded && P.pos.y > g + 0.46) {
        P.grounded = false; P.coyote = 0.12;
        if (P.state === 'ground') setState('air');
      } else if (!P.grounded && P.state === 'ground') setState('air');
      P.landVy = P.vel.y;
      if (P.pos.y > g + 0.01 && P.vel.y === 0 && P.grounded) P.pos.y = g;
      world.pushOut(P.pos, R, H, P.grounded, passThrough);
      P.groundBox = P.grounded ? world.lastGround : null;
      // remember a safe spot to return to after falls
      const gb = P.groundBox;
      if (P.grounded && P.state === 'ground' && (!gb || (!gb.mover && !gb.only && !gb.hazard && (!gb.tile || gb.tile.keep)))) {
        P.safeT += dt;
        if (P.safeT > 0.25) { P.safe.copy(P.pos); P.safeT = 0; }
      } else P.safeT = 0;
      // hazards
      if (P.state !== 'dead' && world.hazardAt(P.pos, R * 0.8) && P.iframes <= 0) {
        hurt({ dmg: 12, nx: -Math.sin(P.facing), nz: -Math.cos(P.facing), knock: 4, launch: 9, hazard: true });
      }
    }
    if (P.pos.y < world.killY && P.state !== 'dead') PF.events.emit('playerFell');
  }
  // powers: each works only while its lens is active
  const lensNow = () => (PF.lens ? PF.lens.st.to : 'prism');
  const has = (a) => PF.game && PF.game.hasAbility(a);
  function vdashActive() { return lensNow() === 'vector' && has('vdash'); }
  function foldActive() { return lensNow() === 'paper' && has('fold'); }
  function bounceActive() { return lensNow() === 'toon' && has('bounce'); }
  function moldActive() { return lensNow() === 'clay' && has('mold'); }
  function cmdActive() { return lensNow() === 'ascii' && has('cmd'); }
  // which special walls the player may pass right now
  function passThrough(b) {
    if (b.wire) return (P.state === 'dodge' || P.state === 'airdash') && vdashActive();
    if (b.slit) return foldActive();
    return false;
  }
  function snapActive() {
    const L = PF.lens ? PF.lens.st.to : 'prism';
    return L === 'pixel' && PF.game && PF.game.hasAbility('snap');
  }

  function heal(n) { const before = P.hp; P.hp = Math.min(P.maxHp, P.hp + n); if (P.hp > before) { fx.number(P.pos.x, P.pos.y + 2.2, P.pos.z, '+' + (P.hp - before), 'heal'); fx.presets.heal(P.pos.x, P.pos.y, P.pos.z); } PF.events.emit('playerHp'); }
  function respawn(x = 0, y = 0, z = 12, facing = Math.PI, keepHp = false) {
    P.pos.set(x, y, z); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.safe.copy(P.pos);
    if (!keepHp) P.hp = P.maxHp;
    P.state = 'ground'; P.t = 0; P.iframes = 1.5; P.lock = null; P.atk = null; P.combo = 0;
    P.facing = P.faceVis = facing; P.grounded = true; P.groundBox = null; P.hang = null; P.extraDash = P.mod.airDashes - 1; P.calmT = 0;
    trail.stop(); trail._on = false;
    cam.snapBehind(P.facing);
    PF.events.emit('playerHp');
  }

  /* ---------- render-time animation ---------- */
  const tip = new THREE.Vector3(), base = new THREE.Vector3();
  const pose = { ax: 0, ay: 0, az: 0, ex: 0, lx: 0, ly: 0, lz: 0, elx: 0, tilt: -1, yaw: 0, pitch: 0 };
  function setArm(x, y, z) { pose.ax = x; pose.ay = y; pose.az = z; }
  function animate(dt, alpha, time) {
    root.position.lerpVectors(P.prev, P.pos, alpha);
    P.faceVis = dampAngle(P.faceVis, P.facing, 22, dt);
    body.rotation.set(0, P.faceVis, 0);
    root.visible = !(P.iframes > 0 && P.state !== 'dodge' && P.state !== 'airdash' && P.state !== 'dead' && P.state !== 'attack' && P.iframes < 5 && Math.floor(time * 20) % 2 === 0);

    const speed = len2(P.vel.x, P.vel.z);
    const k = clamp(speed / 7.6, 0, 1);
    const st = P.state;
    let legA = 0, kneeA = 0, legB = 0, kneeB = 0, bob = 0, lean = 0;
    // defaults
    let aX = 0.25, aY = 0, aZ = -0.12, eX = -0.25, lX = 0.2, lY = 0, lZ = 0.12, elX = -0.3, tilt = -1.05, yaw = 0, pitch = 0, roll = 0, lower = 0;

    if ((st === 'ground' || st === 'parry') && P.grounded) {
      P.phase += dt * (3 + speed * 1.25);
      const s = Math.sin(P.phase), c = Math.cos(P.phase);
      legA = s * 0.85 * k; legB = -s * 0.85 * k;
      kneeA = Math.max(0, -c) * 1.2 * k + 0.05; kneeB = Math.max(0, c) * 1.2 * k + 0.05;
      bob = Math.abs(c) * 0.08 * k + Math.sin(time * 2) * 0.015 * (1 - k);
      lean = 0.18 * k;
      aX = 0.25 - s * 0.6 * k; lX = 0.2 + s * 0.6 * k;
      eX = -0.3 - 0.5 * k; elX = -0.3 - 0.5 * k;
      tilt = -1.05 + 0.3 * k;
    } else if (st === 'air' || st === 'airdash' || (st === 'attack' && !P.grounded)) {
      const up = clamp(P.vel.y / 12, -1, 1);
      legA = 0.9 + up * 0.2; kneeA = 1.3; legB = -0.25; kneeB = 0.6 + up * 0.3;
      aX = -0.6 - up * 0.6; aZ = -0.6; lX = -0.4 - up * 0.6; lZ = 0.6;
      if (st === 'airdash') { lean = 0.7; legA = 0.5; legB = 0.6; kneeA = kneeB = 0.4; aX = 0.9; lX = 0.9; }
    } else if (st === 'dodge') {
      const kk = clamp(P.t / 0.38, 0, 1);
      roll = smooth(kk) * Math.PI * 2;
      lower = Math.sin(kk * Math.PI) * 0.45;
      legA = legB = 1.4; kneeA = kneeB = 2.1; aX = lX = -1.2; eX = elX = -1.5;
    } else if (st === 'hang') {
      aX = lX = -2.9; aZ = 0.15; lZ = -0.15; eX = elX = -0.2;
      legA = 0.2 + Math.sin(time * 2) * 0.1; legB = -0.1; kneeA = kneeB = 0.3;
      tilt = 0.4;
    } else if (st === 'climb') {
      const kk = P.t / 0.3;
      aX = lX = lerp(-2.9, -0.6, kk); legA = 1.4 * Math.sin(kk * Math.PI); kneeA = 1.6; legB = 0.4; kneeB = 1;
      lean = 0.5;
    } else if (st === 'hurt') {
      lean = -0.5; aX = lX = -0.9; aZ = -0.8; lZ = 0.8; legA = -0.3; legB = 0.3;
    } else if (st === 'dead') {
      const kk = clamp(P.t / 0.6, 0, 1);
      lean = -1.45 * easeOut(kk); lower = 0.75 * kk; aX = lX = -1.2; legA = -0.6; legB = -0.2; kneeA = 0.8;
    }
    if (st === 'parry') {
      const win = P.t < PF.game.parryWindow();
      aX = -1.4; aY = 0.9; aZ = -0.2; eX = -0.6; tilt = win ? 0.1 : -0.1;
      lX = -1.1; lY = -0.4; lZ = 0.3; elX = -0.9; yaw = 0.25;
      if (win && Math.random() < 0.5) fx.presets.charge(P.pos.x + Math.sin(P.facing) * 0.8, P.pos.y + 1.4, P.pos.z + Math.cos(P.facing) * 0.8);
    }
    if (st === 'attack' && P.atk) {
      const a = P.atk;
      let A, T;
      if (P.atkKey === 'plunge') {
        const kk = P.plunged ? 1 : 0;
        A = kk ? a.a1 : a.a0; T = 0; pitch = kk ? 0.4 : -0.1;
        legA = 1.2; kneeA = 1.8; legB = 0.6; kneeB = 1.4;
      } else {
        const t = P.t;
        let w0, w1;
        if (t < a.act[0]) { w0 = smooth(t / a.act[0]); A = [lerp(aX, a.a0[0], w0), lerp(0, a.a0[1], w0), lerp(aZ, a.a0[2], w0)]; T = lerp(0, a.t0, w0); }
        else if (t <= a.act[1]) { w1 = easeOut((t - a.act[0]) / (a.act[1] - a.act[0])); A = [lerp(a.a0[0], a.a1[0], w1), lerp(a.a0[1], a.a1[1], w1), lerp(a.a0[2], a.a1[2], w1)]; T = lerp(a.t0, a.t1, w1); }
        else { const w2 = smooth(clamp((t - a.act[1]) / (a.dur - a.act[1]), 0, 1)) * 0.7; A = [lerp(a.a1[0], aX, w2), lerp(a.a1[1], 0, w2), lerp(a.a1[2], aZ, w2)]; T = lerp(a.t1, 0, w2); }
        if (a.pitch) pitch = t < a.act[0] ? -0.15 : a.pitch * (t <= a.act[1] + 0.1 ? 1 : 0.5);
        if (a.spin) { const sk = clamp(t / a.act[1], 0, 1); yaw = -easeOut(sk) * Math.PI * 4; }
        if (P.atkKey === 'h1' && P.chargeT > 0) { A = a.a0; T = a.t0; lower = 0.12; }
        if (P.grounded && t < a.act[1] + 0.1) { legA = 0.55; kneeA = 0.35; legB = -0.45; kneeB = 0.5; lower = Math.max(lower, 0.06); }
      }
      aX = A[0]; aY = A[1]; aZ = A[2]; eX = -0.1; tilt = a.tilt; yaw += T;
      lX = -0.5; lZ = 0.6; elX = -0.6;
      const active = P.t >= a.act[0] - 0.03 && P.t <= a.act[1] + 0.05;
      if (active && !trail._on) { trail.start(); trail._on = true; }
      if (!active && trail._on) { trail.stop(); trail._on = false; }
      M.blade.emissiveIntensity = active ? 2.2 : P.charged ? 1.8 + Math.sin(time * 40) * 0.6 : 0.8;
    } else {
      if (trail._on) { trail.stop(); trail._on = false; }
      M.blade.emissiveIntensity = damp(M.blade.emissiveIntensity, 0.8, 8, dt);
    }

    // apply with smoothing (attacks snap harder)
    const sharp = st === 'attack' ? 40 : st === 'dodge' ? 30 : 14;
    pose.ax = damp(pose.ax, aX, sharp, dt); pose.ay = damp(pose.ay, aY, sharp, dt); pose.az = damp(pose.az, aZ, sharp, dt);
    pose.ex = damp(pose.ex, eX, sharp, dt); pose.tilt = damp(pose.tilt, tilt, sharp, dt);
    pose.lx = damp(pose.lx, lX, 14, dt); pose.ly = damp(pose.ly, lY, 14, dt); pose.lz = damp(pose.lz, lZ, 14, dt); pose.elx = damp(pose.elx, elX, 14, dt);
    const spinning = st === 'attack' && P.atk && P.atk.spin;
    if (!spinning) pose.yaw = wrapAngle(pose.yaw);
    pose.yaw = spinning ? yaw : damp(pose.yaw, yaw, sharp, dt);
    pose.pitch = damp(pose.pitch, pitch + lean, 14, dt);

    armR.pivot.rotation.set(pose.ax, pose.ay, pose.az);
    foreR.pivot.rotation.x = pose.ex;
    swordPivot.rotation.x = pose.tilt;
    armL.pivot.rotation.set(pose.lx, pose.ly, pose.lz);
    foreL.pivot.rotation.x = pose.elx;
    legR.pivot.rotation.x = -legA; shinR.pivot.rotation.x = kneeA;
    legL.pivot.rotation.x = -legB; shinL.pivot.rotation.x = kneeB;
    spine.rotation.set(pose.pitch, pose.yaw, 0);
    spine.position.y = 0.95 + bob - lower;
    legR.pivot.position.y = legL.pivot.position.y = 0.95 - lower;
    body.rotation.x = roll;
    // roll around the centre of mass, not the feet
    if (roll) { tmpV.copy(ROLL_C).applyEuler(body.rotation); body.position.copy(ROLL_C).sub(tmpV); } else body.position.set(0, 0, 0);
    if (st === 'dead') body.position.y = 0;
    // squash & stretch
    P.squash = damp(P.squash, 0, 10, dt);
    body.scale.set(1 + P.squash * 0.5, 1 - P.squash, 1 + P.squash * 0.5);
    // scarf trails behind motion
    const sw = Math.sin(time * 9) * 0.15;
    tails.forEach((g, i) => { g.rotation.x = clamp(0.25 + speed * 0.12 + (P.vel.y < 0 ? -P.vel.y * 0.03 : 0), 0, 1.4) + sw * (i ? 1 : -1); g.rotation.z = sw * 0.5; });
    // cloth follow-through: the lower segment lags and over-swings
    tails.forEach((g, i) => { const k = g.userData.knee; k.rotation.x = damp(k.rotation.x, g.rotation.x * 0.55 + Math.sin(time * 7 + i * 1.7) * (0.06 + speed * 0.02), 7, dt || 0.016); k.rotation.z = damp(k.rotation.z, g.rotation.z * 0.8, 6, dt || 0.016); });
    head.rotation.y = P.lock && P.lock.alive ? clamp(wrapAngle(angleTo(P.lock) - P.faceVis), -0.8, 0.8) : 0;
    crest.rotation.y = time * 2;
    core.rotation.y = time * 3;

    // trail sampling
    root.updateMatrixWorld(true);
    bladeTip.getWorldPosition(tip); bladeBase.getWorldPosition(base);
    trail.push(base, tip);
  }

  return {
    P, R, H, root, update, animate, hurt, respawn, toggleLock, snapActive, vdashActive, foldActive, bounceActive, moldActive, cmdActive,
    setStats({ maxHp = 100, atk = 1, mod = null } = {}) { if (mod) P.mod = mod; P.maxHp = maxHp; P.atkMult = atk; P.hp = Math.min(P.hp, maxHp); PF.events.emit('playerHp'); },
    fireBolt, heal,
    setOutfit(o) {
      pal[0].set(o.suit); pal[1].set(o.suit).multiplyScalar(0.82); paint(); M.scarf.color.set(o.scarf); M.scarf.emissive.set(o.scarf).multiplyScalar(0.3);
      M.visor.color.set(o.visor).multiplyScalar(3); M.blade.emissive.set(o.blade);
    },
    get alive() { return P.state !== 'dead'; },
  };
})();
