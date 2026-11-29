/* ==========================================================================
   UI: HUD (health, combo, wave, lock reticle, enemy bars, banner, hints)
   and menus (title, pause, settings, controls) with pad/keyboard navigation
   ========================================================================== */
PF.hud = (() => {
  const $ = (id) => document.getElementById(id);
  const el = {
    hud: $('hud'), hpFill: $('hpFill'), hpTrail: $('hpTrail'), wave: $('waveN'), kills: $('killN'),
    combo: $('combo'), comboN: $('comboN'), banner: $('banner'), hint: $('hint'), reticle: $('reticle'), ebars: $('ebars'),
  };
  const bars = new Map();
  const v = new THREE.Vector3();
  let bannerT = 0, hintT = 0;

  function hp() {
    const P = PF.player.P;
    const k = (P.hp / P.maxHp) * 100;
    el.hpFill.style.width = k + '%';
    el.hpTrail.style.width = k + '%';
    el.hpFill.classList.toggle('low', k < 30);
  }
  PF.events.on('playerHp', hp);
  PF.events.on('combo', (n) => {
    el.comboN.textContent = n;
    el.combo.classList.toggle('show', n >= 2);
    el.combo.classList.remove('pop'); void el.combo.offsetWidth; el.combo.classList.add('pop');
  });

  const HINTS = {
    kbm: '<span class="kbd">WASD</span> move · <span class="kbd">Mouse</span> look · <span class="kbd">LMB</span> attack · <span class="kbd">RMB</span> heavy (hold to charge) · <span class="kbd">Shift</span> dodge · <span class="kbd">Space</span> jump · <span class="kbd">Q</span> parry · <span class="kbd">Tab</span> lock-on · <span class="kbd">E</span> hold: lens wheel (<span class="kbd">1</span>–<span class="kbd">4</span> quick) · <span class="kbd">Esc</span> pause',
    pad: '<span class="kbd">LS</span> move · <span class="kbd">RS</span> look · <span class="kbd">X</span> attack · <span class="kbd">Y</span> heavy (hold) · <span class="kbd">B</span> dodge · <span class="kbd">A</span> jump · <span class="kbd">LB</span> parry · <span class="kbd">RB</span> lock-on · <span class="kbd">L3</span> hold: lens wheel',
    touch: 'Left side: move · Right side: look · Tap ATK for combos, hold HVY to charge · LENS to switch style',
  };
  function setHint() { el.hint.innerHTML = HINTS[PF.input.device] || HINTS.kbm; }
  PF.events.on('device', setHint);

  function screenPos(x, y, z) {
    v.set(x, y, z).project(PF.R.camera);
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, vis: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 };
  }

  return {
    show(on) { el.hud.classList.toggle('hidden', !on); if (on) { hp(); setHint(); hintT = 0; } },
    hp,
    wave(n, kills) { el.wave.textContent = 'WAVE ' + n; el.kills.textContent = kills + ' DEFEATED'; },
    banner(text, sub = '', dur = 2) {
      el.banner.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
      el.banner.classList.add('show');
      bannerT = dur;
    },
    update(dt) {
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) el.banner.classList.remove('show'); }
      hintT += dt;
      el.hint.style.opacity = PF.Save.data.settings.hints && hintT < 30 ? 1 : 0;
      // lock-on reticle
      const lock = PF.player.P.lock;
      if (lock && lock.alive) {
        const s = screenPos(lock.pos.x, lock.pos.y + lock.H * 0.55, lock.pos.z);
        el.reticle.style.display = s.vis ? 'block' : 'none';
        el.reticle.style.transform = `translate(${s.x}px,${s.y}px)`;
      } else el.reticle.style.display = 'none';
      // enemy health bars
      const seen = new Set();
      for (const e of PF.enemies.list) {
        if (!e.alive || (e.shownBar <= 0 && e !== lock && e.hp >= e.maxHp)) continue;
        seen.add(e.id);
        let b = bars.get(e.id);
        if (!b) {
          b = document.createElement('div'); b.className = 'ebar'; b.innerHTML = '<div></div>';
          el.ebars.appendChild(b); bars.set(e.id, b);
        }
        const s = screenPos(e.pos.x, e.pos.y + e.H + 0.45, e.pos.z);
        b.style.display = s.vis ? 'block' : 'none';
        b.style.transform = `translate(${s.x}px,${s.y}px)`;
        b.firstChild.style.width = Math.max(0, (e.hp / e.maxHp) * 100) + '%';
        b.classList.toggle('stag', e.staggered);
      }
      for (const [id, b] of bars) if (!seen.has(id)) { b.remove(); bars.delete(id); }
    },
    clear() { for (const b of bars.values()) b.remove(); bars.clear(); el.combo.classList.remove('show'); },
  };
})();

/* ---------- menus ---------- */
PF.ui = (() => {
  const $ = (id) => document.getElementById(id);
  const sheet = $('sheet'), sheetBody = $('sheetBody');
  let focusIdx = 0;
  const S = () => PF.Save.data.settings;

  function activeMenu() {
    if (!sheet.classList.contains('hidden')) return sheetBody;
    if (!$('pause').classList.contains('hidden')) return $('pauseMenu');
    if (!$('title').classList.contains('hidden')) return $('titleMenu');
    return null;
  }
  function items() {
    const m = activeMenu();
    return m ? [...m.querySelectorAll('.btn, .row[data-k]')] : [];
  }
  function setFocus(i) {
    const it = items();
    it.forEach((b) => b.classList.remove('focus'));
    if (!it.length) return;
    focusIdx = (i + it.length) % it.length;
    it[focusIdx].classList.add('focus');
    it[focusIdx].scrollIntoView && it[focusIdx].scrollIntoView({ block: 'nearest' });
  }
  PF.events.on('press', (a) => {
    const st = PF.game && PF.game.state;
    if (st === 'play') return;
    const it = items();
    if (!it.length) return;
    if (a === 'up') { setFocus(focusIdx - 1); PF.audio.play('ui'); }
    else if (a === 'down') { setFocus(focusIdx + 1); PF.audio.play('ui'); }
    else if (a === 'left' || a === 'right') adjustRow(it[focusIdx], a === 'right' ? 1 : -1);
    else if (a === 'confirm' || a === 'jump') { const b = it[focusIdx]; if (b && b.classList.contains('btn')) b.click(); else if (b) adjustRow(b, 1, true); }
    else if (a === 'back' || a === 'dodge' || a === 'pause') {
      if (!sheet.classList.contains('hidden')) closeSheet();
      else if (st === 'pause') PF.game.resume();
    }
  });

  /* ---------- settings sheet ---------- */
  const ROWS = [
    { k: 'master', label: 'Master volume', type: 'range', min: 0, max: 1, step: 0.05 },
    { k: 'music', label: 'Music', type: 'range', min: 0, max: 1, step: 0.05 },
    { k: 'sfx', label: 'Effects', type: 'range', min: 0, max: 1, step: 0.05 },
    { k: 'sens', label: 'Look sensitivity', type: 'range', min: 0.3, max: 2.5, step: 0.1 },
    { k: 'invertY', label: 'Invert camera Y', type: 'toggle' },
    { k: 'shake', label: 'Screen shake', type: 'range', min: 0, max: 1.5, step: 0.1 },
    { k: 'reduceFlash', label: 'Reduce flashing', type: 'toggle' },
    { k: 'difficulty', label: 'Difficulty', type: 'select', opts: [['story', 'Story'], ['normal', 'Normal'], ['hard', 'Hard']] },
    { k: 'quality', label: 'Graphics quality', type: 'select', opts: [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']] },
    { k: 'hints', label: 'Show control hints', type: 'toggle' },
  ];
  function rowHtml(r) {
    const v = S()[r.k];
    let ctl = '';
    if (r.type === 'range') ctl = `<input type="range" min="${r.min}" max="${r.max}" step="${r.step}" value="${v}">`;
    if (r.type === 'toggle') ctl = `<div class="toggle${v ? ' on' : ''}"></div>`;
    if (r.type === 'select') ctl = `<select>${r.opts.map(([val, l]) => `<option value="${val}"${val === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
    return `<div class="row" data-k="${r.k}"><span>${r.label}</span>${ctl}</div>`;
  }
  function applySetting(k) {
    if (k === 'master' || k === 'music' || k === 'sfx') PF.audio.applyVolumes();
    if (k === 'quality') PF.R.applyQuality();
    PF.Save.save();
  }
  function adjustRow(row, dir, toggleOnly) {
    if (!row || !row.dataset.k) return;
    const r = ROWS.find((x) => x.k === row.dataset.k);
    const s = S();
    if (r.type === 'toggle') s[r.k] = !s[r.k];
    else if (toggleOnly) return;
    else if (r.type === 'range') s[r.k] = +clamp(s[r.k] + dir * r.step, r.min, r.max).toFixed(2);
    else if (r.type === 'select') { const i = r.opts.findIndex((o) => o[0] === s[r.k]); s[r.k] = r.opts[(i + dir + r.opts.length) % r.opts.length][0]; }
    row.outerHTML = rowHtml(r);
    bindRows();
    applySetting(r.k);
    setFocus(focusIdx);
    PF.audio.play('ui');
  }
  function bindRows() {
    sheetBody.querySelectorAll('.row[data-k]').forEach((row) => {
      const r = ROWS.find((x) => x.k === row.dataset.k);
      const inp = row.querySelector('input,select'), tg = row.querySelector('.toggle');
      if (inp) inp.addEventListener(r.type === 'range' ? 'input' : 'change', () => { S()[r.k] = r.type === 'range' ? +inp.value : inp.value; applySetting(r.k); });
      if (tg) tg.addEventListener('click', () => adjustRow(row, 1, true));
    });
  }
  function openSettings() {
    sheetBody.innerHTML = `<h2>SETTINGS</h2>${ROWS.map(rowHtml).join('')}
      <div style="display:flex;gap:10px;margin-top:16px"><button class="btn" data-act="export">Copy save</button><button class="btn" data-act="import">Paste save</button></div>
      <button class="btn" data-act="close" style="margin-top:10px">Done</button>`;
    bindRows();
    openSheet();
  }
  function openControls() {
    const rows = [
      ['Move', 'WASD / Arrows', 'Left stick', 'Left side drag'],
      ['Look', 'Mouse', 'Right stick', 'Right side drag'],
      ['Attack (combo)', 'LMB / J', 'X', 'ATK'],
      ['Heavy (hold: charge spin)', 'RMB / K', 'Y / RT', 'HVY'],
      ['Air heavy: plunge', 'RMB in air', 'Y in air', 'HVY in air'],
      ['Jump (hold: higher)', 'Space', 'A', 'JUMP'],
      ['Dodge / Air dash', 'Shift', 'B', 'DODGE'],
      ['Parry (hold: guard)', 'Q / F', 'LB / LT', 'PARRY'],
      ['Lock-on', 'Tab / R / MMB', 'RB / R3', 'LOCK'],
      ['Lens wheel (hold, aim, release)', 'E + mouse/WASD', 'L3 + stick', 'LENS, then tap'],
      ['Quick lens', '1 Prism · 2 Vector · 3 Pixel · 4 Silhouette', '-', '-'],
      ['Ledge: climb / drop', 'Jump / Dodge', 'A / B', 'JUMP / DODGE'],
      ['Pause', 'Esc / P', 'Start', 'II'],
      ['Debug overlay', '` (then G N B X M H)', 'Back', '-'],
    ];
    sheetBody.innerHTML = `<h2>CONTROLS</h2><div class="keys"><b></b><span>Keyboard · Mouse</span><span>Gamepad · Touch</span>${rows.map((r) => `<b>${r[0]}</b><span>${r[1]}</span><span>${r[2]} · ${r[3]}</span>`).join('')}</div>
      <p style="color:var(--dim);font-size:13px;line-height:1.5;margin:16px 0 0">Parry just before an attack lands to break the enemy's guard; staggered enemies take 50% more damage. A dodge that slips through an attack at the last moment slows time. Brutes wear armour while they wind up: parry them, or jump over the shockwave.</p>
      <button class="btn" data-act="close" style="margin-top:16px">Done</button>`;
    openSheet();
  }
  function openSheet() { sheet.classList.remove('hidden'); focusIdx = 0; setFocus(0); }
  function closeSheet() { sheet.classList.add('hidden'); focusIdx = 0; setFocus(0); PF.audio.play('ui'); }

  // click handling for every menu
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    PF.audio.init();
    const act = b.dataset.act;
    PF.audio.play('uiOk');
    if (act === 'start') PF.game.startRun();
    if (act === 'resume') PF.game.resume();
    if (act === 'quit') PF.game.toTitle();
    if (act === 'settings') openSettings();
    if (act === 'controls') openControls();
    if (act === 'close') closeSheet();
    if (act === 'export') { const t = PF.Save.exportText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => (b.textContent = 'Copied!'), () => prompt('Save data:', t)); }
    if (act === 'import') { const t = prompt('Paste save data:'); if (t) { try { PF.Save.importText(t); openSettings(); } catch (err) { alert('That save data could not be read.'); } } }
  });

  return { setFocus, openSettings, openControls, closeSheet, get sheetOpen() { return !sheet.classList.contains('hidden'); } };
})();
