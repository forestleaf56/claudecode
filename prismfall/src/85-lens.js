/* ==========================================================================
   LENS MANAGER: owned styles, radial wheel (hold E / L3 / LENS), quick keys
   (1-4), transitions (radial wipe from the player), audio re-voicing
   ========================================================================== */
PF.lens = (() => {
  const { input, post } = PF;
  const LENSES = [
    { id: 'prism', name: 'PRISM', sub: 'Native render', color: '#b07cff', dir: 'N' },
    { id: 'vector', name: 'VECTOR', sub: 'Neon wireframe', color: '#5fa8ff', dir: 'E' },
    { id: 'pixel', name: 'PIXEL', sub: '16-colour grid', color: '#5ff0c8', dir: 'S' },
    { id: 'silhouette', name: 'SILHOUETTE', sub: 'Flat dusk shapes', color: '#f2a07b', dir: 'W' },
    { id: 'paper', name: 'PAPER', sub: 'Folded cut-outs', color: '#ffb84d' },
    { id: 'toon', name: 'TOON', sub: '1930s rubber-hose', color: '#d9c8a0' },
    { id: 'blueprint', name: 'BLUEPRINT', sub: 'Construction lines', color: '#7fd8ff' },
    { id: 'clay', name: 'CLAY', sub: 'Stop-motion plasticine', color: '#ff8f6a' },
    { id: 'ascii', name: 'ASCII', sub: 'Terminal glyphs', color: '#9bff9b' },
  ];
  // Style Gallery lenses: not on the wheel; forced in gallery rooms, usable in the Darkroom once earned
  const GALLERY = [
    { id: 'popart', name: 'POP ART', sub: 'Ben-Day dots', color: '#ff4f7a' },
    { id: 'vapor', name: 'VAPORWAVE', sub: 'Sunset grid', color: '#ff7ad9' },
    { id: 'bauhaus', name: 'BAUHAUS', sub: 'Primary forms', color: '#e0301e' },
    { id: 'pointil', name: 'POINTILLISM', sub: 'Dabs of colour', color: '#7fbf6a' },
    { id: 'papyrus', name: 'PAPYRUS', sub: 'Reed paper and pigment', color: '#d9a441' },
    { id: 'comic', name: 'COMIC', sub: 'Cel tone and hatching', color: '#4f8fff' },
  ];
  const SHADER_IDX = { prism: 0, silhouette: 1, pixel: 2, vector: 3, paper: 4, toon: 5, blueprint: 6, clay: 7, ascii: 8, popart: 9, vapor: 10, bauhaus: 11, pointil: 12, papyrus: 13, comic: 14 };
  const info = (id) => LENSES.find((l) => l.id === id) || GALLERY.find((l) => l.id === id) || LENSES[0];
  const ANG = (l) => -Math.PI / 2 + LENSES.indexOf(l) * (Math.PI * 2 / LENSES.length);
  const HALF = Math.PI / LENSES.length - 0.04;
  const DUR = 0.55;

  const st = {
    current: 'prism', from: 'prism', to: 'prism', t: 1,
    owned: new Set(LENSES.map((l) => l.id)), // all owned in the arena prototype
    wheelOpen: false, wheelSel: null, wheelVec: { x: 0, y: 0 }, touchMode: false, lastSwitchMs: 0,
  };

  /* ---------- DOM: wheel + HUD chip ---------- */
  const wheel = document.getElementById('wheel');
  const chip = document.getElementById('lensChip');
  const seg = (a0, a1, r0, r1) => {
    const p = (a, r) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
    return `M${p(a0, r1)} A${r1} ${r1} 0 0 1 ${p(a1, r1)} L${p(a1, r0)} A${r0} ${r0} 0 0 0 ${p(a0, r0)}Z`;
  };
  // segments first, hub, then every label on top so nothing paints over text
  wheel.innerHTML = `<svg viewBox="-110 -110 220 220">${LENSES.map((l) => {
    const c = ANG(l);
    return `<g class="wseg" data-lens="${l.id}"><path d="${seg(c - HALF, c + HALF, 40, 100)}" fill="${l.color}"/></g>`;
  }).join('')}<circle r="34" class="whub"/>${LENSES.map((l, i) => {
    const c = ANG(l), r = 70;
    const lx = Math.cos(c) * r, ly = Math.sin(c) * r;
    return `<g class="wlab" data-for="${l.id}"><text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}"${l.name.length > 7 ? ' class="long"' : ''}>${l.name}</text>
      <text class="ws" x="${lx.toFixed(1)}" y="${(ly + 11).toFixed(1)}">${i + 1}</text></g>`;
  }).join('')}</svg><div id="wheelInfo"></div>`;
  const infoEl = document.getElementById('wheelInfo');
  const segEls = [...wheel.querySelectorAll('.wseg')];
  wheel.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.wseg');
    e.stopPropagation();
    if (g) { st.wheelSel = g.dataset.lens; closeWheel(true); }
    else closeWheel(false);
  });

  function renderWheel() {
    segEls.forEach((g) => {
      g.classList.toggle('sel', g.dataset.lens === st.wheelSel);
      g.classList.toggle('cur', g.dataset.lens === st.current);
      g.classList.toggle('locked', !st.owned.has(g.dataset.lens));
    });
    const L = LENSES.find((l) => l.id === (st.wheelSel || st.current));
    infoEl.innerHTML = `<b style="color:${L.color}">${L.name}</b><span>${PF.i18n.t(L.sub)}</span>`;
  }
  function renderChip() {
    const L = info(st.current);
    chip.style.setProperty('--lc', L.color);
    chip.querySelector('span').textContent = L.name;
    const dev = input.device;
    chip.querySelector('small').textContent = dev === 'pad' ? 'L3' : dev === 'touch' ? '' : 'E';
  }
  PF.events.on('device', renderChip);

  /* ---------- switching ---------- */
  function originOnScreen() {
    const v = new THREE.Vector3();
    if (PF.game.state === 'play') v.copy(PF.player.root.position).add({ x: 0, y: 1.1, z: 0 }).project(PF.R.camera);
    else v.set(0, 0, 0);
    return { x: clamp(v.x * 0.5 + 0.5, 0, 1), y: clamp(v.y * 0.5 + 0.5, 0, 1) };
  }
  function switchTo(id, { quiet = false } = {}) {
    if (!st.owned.has(id) || (id === st.to && st.t < 1) || (id === st.current && st.t >= 1)) return false;
    const t0 = performance.now();
    if (st.t < 1) st.current = st.to; // finish any running transition instantly
    st.from = st.current; st.to = id; st.t = 0;
    const o = originOnScreen();
    post.U.uOrigin.value.set(o.x, o.y);
    post.U.uLensA.value = SHADER_IDX[st.from];
    post.U.uLensB.value = SHADER_IDX[st.to];
    PF.audio.setLens(id);
    if (!quiet) {
      PF.audio.play('lensShift');
      PF.cam.kick(7);
      PF.cam.shake(0.15);
      if (PF.game.state === 'play') PF.game.slowmo(0.45, 0.3);
    }
    PF.events.emit('lens', id);
    st.lastSwitchMs = performance.now() - t0;
    return true;
  }
  function finish() {
    st.current = st.to; st.t = 1;
    post.U.uLensA.value = SHADER_IDX[st.current];
    post.U.uMix.value = 0;
    renderChip();
  }

  /* ---------- wheel ---------- */
  function openWheel(touchMode) {
    if (st.wheelOpen) return;
    st.wheelOpen = true; st.touchMode = touchMode; st.wheelSel = null; st.wheelVec.x = st.wheelVec.y = 0;
    input.takeLook();
    wheel.classList.remove('hidden');
    renderWheel();
    PF.audio.play('wheel');
  }
  function closeWheel(apply) {
    if (!st.wheelOpen) return;
    st.wheelOpen = false;
    wheel.classList.add('hidden');
    if (apply && st.wheelSel) switchTo(st.wheelSel);
  }
  function pickFromVector(x, y) {
    if (Math.hypot(x, y) < 0.35) return null;
    const a = Math.atan2(y, x); // screen space: +y is down
    let best = null, bd = 9;
    for (const l of LENSES) { const d = Math.abs(wrapAngle(a - ANG(l))); if (d < bd) { bd = d; best = l.id; } }
    return best;
  }

  /* ---------- per-frame ---------- */
  function update(dt) {
    const playing = PF.game.state === 'play';
    if (playing) {
      for (let i = 1; i <= LENSES.length; i++) if (input.consume('lens' + i)) switchTo(LENSES[i - 1].id);
      if (input.consume('lens') && LENSES.some((l) => st.owned.has(l.id) && l.id !== st.current)) openWheel(input.device === 'touch');
      if (st.wheelOpen) {
        // direction from stick/WASD and from mouse/touch-look motion
        const m = input.move();
        const L = input.takeLook();
        st.wheelVec.x = clamp(st.wheelVec.x * 0.9 + L.x / 60, -1.5, 1.5);
        st.wheelVec.y = clamp(st.wheelVec.y * 0.9 + L.y / 60, -1.5, 1.5);
        let sel = pickFromVector(m.x, -m.y) || pickFromVector(st.wheelVec.x, st.wheelVec.y) || st.wheelSel;
        if (sel !== st.wheelSel) { st.wheelSel = sel; renderWheel(); PF.audio.play('wheel'); }
        if (!st.touchMode && !input.held('lens')) closeWheel(true);
      }
    } else if (st.wheelOpen) closeWheel(false);

    if (st.t < 1) {
      st.t = Math.min(1, st.t + dt / (PF.Save.data.settings.reduceMotion ? 0.12 : DUR));
      post.U.uMix.value = st.t < 1 ? easeOut(st.t) : 1;
      if (st.t >= 1) finish();
    }
    post.U.uFlash.value = 0;
  }

  // title screen showcase: cycle through the lenses
  let showT = 0, showI = 0;
  function titleShowcase(dt) {
    showT += dt;
    if (showT > 5.5) { showT = 0; showI = (showI + 1) % LENSES.length; st.owned.add(LENSES[showI].id); post.U.uOrigin.value.set(0.5, 0.55); switchTo(LENSES[showI].id, { quiet: true }); }
  }

  function setOwned(list) { st.owned = new Set(list); if (!st.owned.has(st.to)) force([...st.owned][0] || 'prism'); }
  // set the lens instantly (level loads, respawns): no transition, no effects
  function force(id) {
    st.current = st.from = st.to = id; st.t = 1;
    post.U.uLensA.value = post.U.uLensB.value = SHADER_IDX[id];
    post.U.uMix.value = 0;
    PF.audio.setLens(id);
    PF.events.emit('lens', id);
    renderChip();
  }
  renderChip();
  return {
    LENSES, GALLERY, info, st, update, switchTo, titleShowcase, openWheel, closeWheel, setOwned, force,
    get current() { return st.current; },
    get wheelOpen() { return st.wheelOpen; },
    reset() { showT = 0; showI = 0; force('prism'); },
  };
})();
