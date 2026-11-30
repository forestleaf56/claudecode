/* ==========================================================================
   UI: HUD (health, combo, area/pixels, lock reticle, enemy + boss bars,
   banner, toasts, fanfares, context hints), dialogue (KERN), menus
   ========================================================================== */
PF.hud = (() => {
  const $ = (id) => document.getElementById(id);
  const el = {
    hud: $('hud'), hpFill: $('hpFill'), hpTrail: $('hpTrail'), wave: $('waveN'), kills: $('killN'),
    combo: $('combo'), comboN: $('comboN'), banner: $('banner'), hint: $('hint'), reticle: $('reticle'), ebars: $('ebars'),
    toasts: $('toasts'), fan: $('fanfare'), boss: $('bossBar'), bossName: $('bossName'), bossSub: $('bossSub'), bossFill: $('bossFill'), bossTrail: $('bossTrail'),
    ctx: $('ctxHint'),
  };
  const bars = new Map();
  const v = new THREE.Vector3();
  let bannerT = 0, hintT = 0, fanT = 0, ctxT = 0, boss = null, mode = 'arena', bossSub = '';

  function hp() {
    const P = PF.player.P;
    const k = (P.hp / P.maxHp) * 100;
    el.hpFill.style.width = k + '%';
    el.hpTrail.style.width = k + '%';
    el.hpFill.classList.toggle('low', k < 30);
    document.getElementById('hpWrap').style.width = `min(${Math.round(240 + (P.maxHp - 100) * 1.2)}px,52vw)`;
  }
  PF.events.on('playerHp', hp);
  PF.events.on('combo', (n) => {
    el.comboN.textContent = n;
    el.combo.classList.toggle('show', n >= 2);
    el.combo.classList.remove('pop'); void el.combo.offsetWidth; el.combo.classList.add('pop');
  });
  PF.events.on('pixels', () => { if (mode === 'story') area(); });

  const K = (k) => `<span class="kbd">${k}</span>`;
  const HINTS = {
    kbm: `${K('WASD')} move · ${K('Mouse')} look · ${K('LMB')} attack · ${K('RMB')} heavy · ${K('Shift')} dodge · ${K('Space')} jump · ${K('Q')} parry · ${K('Tab')} lock · ${K('E')} lens · ${K('Esc')} pause`,
    pad: `${K('LS')} move · ${K('RS')} look · ${K('X')} attack · ${K('Y')} heavy · ${K('B')} dodge · ${K('A')} jump · ${K('LB')} parry · ${K('RB')} lock · ${K('L3')} lens`,
    touch: 'Left side: move · Right side: look · Tap ATK for combos, hold HVY to charge · LENS to switch style',
  };
  // context prompts, keyed by action, per device
  const KEYS = {
    move: { kbm: 'WASD', pad: 'Left stick', touch: 'Left side' }, look: { kbm: 'Mouse', pad: 'Right stick', touch: 'Right side' },
    jump: { kbm: 'Space', pad: 'A', touch: 'JUMP' }, light: { kbm: 'LMB', pad: 'X', touch: 'ATK' }, heavy: { kbm: 'RMB', pad: 'Y', touch: 'HVY' },
    dodge: { kbm: 'Shift', pad: 'B', touch: 'DODGE' }, parry: { kbm: 'Q', pad: 'LB', touch: 'PARRY' }, lock: { kbm: 'Tab', pad: 'RB', touch: 'LOCK' },
    lens: { kbm: 'E (hold)', pad: 'L3 (hold)', touch: 'LENS' }, interact: { kbm: 'C', pad: 'Back', touch: 'CMD' }, quick: { kbm: '1–9', pad: 'L3', touch: 'LENS' },
  };
  const key = (a) => {
    const dev = PF.input.device;
    if (dev === 'kbm' && a !== 'move' && a !== 'look' && a !== 'quick' && PF.input.codesFor(a).length) {
      const mouse = { light: 'LMB', heavy: 'RMB' }[a];
      const k = PF.input.keyLabel(a);
      return mouse && (a === 'light' || a === 'heavy') ? `${mouse} / ${k}` : k + (a === 'lens' ? ' (hold)' : '');
    }
    return KEYS[a] ? KEYS[a][dev] || KEYS[a].kbm : a;
  };
  function setHint() { el.hint.innerHTML = (HINTS[PF.input.device] || HINTS.kbm).replace(/(<\/span>) ([a-z][a-z -]*?)( ·|$)/g, (m, a, w, b) => `${a} ${t(w)}${b}`).replace(/^([A-Z][^<]*)$/, (m) => t(m)); }
  PF.events.on('device', setHint);

  function screenPos(x, y, z) {
    v.set(x, y, z).project(PF.R.camera);
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, vis: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 };
  }
  function area() {
    const L = PF.world.level;
    el.wave.textContent = L ? t(L.name).toUpperCase() : '';
    el.kills.innerHTML = `<span class="px"></span>${PF.Save.slot ? PF.Save.slot.pixels : 0}`;
  }

  const api = {
    key,
    show(on, m = 'arena') { mode = m; el.hud.classList.toggle('hidden', !on); if (on) { hp(); setHint(); hintT = 0; if (m === 'story') area(); } },
    hp, area,
    wave(n, kills) { el.wave.textContent = t('WAVE {0}', n); el.kills.textContent = t('{0} DEFEATED', kills); },
    banner(text, sub = '', dur = 2) {
      text = t(text); sub = t(sub);
      el.banner.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
      el.banner.classList.add('show');
      bannerT = dur;
    },
    toast(title, sub = '', color = '#fff') {
      const tt = document.createElement('div');
      tt.className = 'toast';
      tt.style.setProperty('--tc', color);
      tt.innerHTML = `<b>${t(title)}</b><span>${t(sub)}</span>`;
      el.toasts.appendChild(tt);
      setTimeout(() => tt.classList.add('out'), 2800);
      setTimeout(() => tt.remove(), 3300);
      while (el.toasts.children.length > 4) el.toasts.firstChild.remove();
    },
    fanfare(title, sub = '', color = '#fff', dur = 3.4) {
      el.fan.innerHTML = `<i></i><b>${t(title)}</b><span>${t(sub)}</span>`;
      el.fan.style.setProperty('--fc', color);
      el.fan.classList.remove('show'); void el.fan.offsetWidth; el.fan.classList.add('show');
      fanT = dur;
    },
    // short contextual prompt; {light} etc. are replaced by the current device's binding
    hint(text, dur = 3) {
      el.ctx.innerHTML = t(text).replace(/\{(\w+)\}/g, (_, a) => `<span class="kbd">${key(a)}</span>`);
      el.ctx.classList.add('show');
      ctxT = dur;
    },
    bossBar(e, sub = '') {
      boss = e;
      el.boss.classList.toggle('show', !!e);
      if (e) { el.bossName.textContent = t(e.name); el.bossSub.textContent = sub; bossSub = sub; el.bossFill.style.width = el.bossTrail.style.width = '100%'; }
    },
    update(dt) {
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) el.banner.classList.remove('show'); }
      if (fanT > 0) { fanT -= dt; if (fanT <= 0) el.fan.classList.remove('show'); }
      if (ctxT > 0) { ctxT -= dt; if (ctxT <= 0) el.ctx.classList.remove('show'); }
      hintT += dt;
      el.hint.style.opacity = PF.Save.data.settings.hints && hintT < 20 && mode === 'arena' ? 1 : 0;
      if (boss) {
        const k = Math.max(0, boss.hp / boss.maxHp) * 100;
        el.bossFill.style.width = k + '%'; el.bossTrail.style.width = k + '%';
        el.boss.classList.toggle('stag', boss.staggered);
        // colour-blind aid: name the lens a boss is vulnerable in, in words
        const aura = boss.vuln && PF.Save.data.settings.colorAid ? ` · ${PF.i18n ? PF.i18n.t('AURA') : 'AURA'}: ${boss.vuln.toUpperCase()}` : '';
        const want = (PF.i18n ? PF.i18n.t(bossSub) : bossSub) + aura;
        if (el.bossSub.textContent !== want) el.bossSub.textContent = want;
      }
      const lock = PF.player.P.lock;
      if (lock && lock.alive) {
        const s = screenPos(lock.pos.x, lock.pos.y + Math.min(lock.H * 0.55, 3), lock.pos.z);
        el.reticle.style.display = s.vis ? 'block' : 'none';
        el.reticle.style.transform = `translate(${s.x}px,${s.y}px)`;
      } else el.reticle.style.display = 'none';
      const seen = new Set();
      for (const e of PF.enemies.list) {
        if (!e.alive || e.boss || (e.shownBar <= 0 && e !== lock && e.hp >= e.maxHp)) continue;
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
    clear() {
      for (const b of bars.values()) b.remove(); bars.clear();
      el.combo.classList.remove('show'); el.banner.classList.remove('show'); el.fan.classList.remove('show'); el.ctx.classList.remove('show');
      el.toasts.innerHTML = ''; api.bossBar(null); bannerT = fanT = ctxT = 0;
    },
  };
  return api;
})();

/* ---------- dialogue: non-blocking typewriter lines from KERN (and others) ---------- */
PF.dialog = (() => {
  const box = document.getElementById('dialog');
  const who = box.querySelector('b'), txt = box.querySelector('p');
  let queue = [], cur = null, shown = 0, hold = 0;
  function parse(l) {
    if (typeof l === 'object') return l;
    const m = /^([A-Z]{2,12}):\s*(.*)$/.exec(l);
    return m ? { who: m[1], text: t(m[2]) } : { who: '', text: t(l) };
  }
  function next() {
    cur = queue.shift() || null;
    shown = 0;
    if (!cur) { box.classList.remove('show'); return; }
    hold = 1.6 + cur.text.length * 0.045;
    who.textContent = cur.who;
    who.style.display = cur.who ? '' : 'none';
    txt.textContent = '';
    box.classList.add('show');
    PF.audio.play('ui');
  }
  return {
    say(lines, interrupt = false) {
      const L = (Array.isArray(lines) ? lines : [lines]).map(parse);
      if (interrupt) { queue = L; next(); } else { queue.push(...L); if (!cur) next(); }
    },
    skip() { if (cur) { if (shown < cur.text.length) shown = cur.text.length; else next(); } },
    clear() { queue = []; cur = null; box.classList.remove('show'); },
    update(dt) {
      if (!cur) return;
      if (shown < cur.text.length) {
        const before = Math.floor(shown);
        shown = Math.min(cur.text.length, shown + dt * 55);
        if (Math.floor(shown) !== before) txt.textContent = cur.text.slice(0, Math.floor(shown));
        if (Math.floor(shown) % 4 === 0 && Math.floor(shown) !== before && cur.text[Math.floor(shown) - 1] !== ' ') PF.audio.play('blip');
      } else if ((hold -= dt) <= 0) next();
    },
    get busy() { return !!cur; },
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
    if (!$('credits').classList.contains('hidden')) return $('credits');
    if (!$('results').classList.contains('hidden')) return $('resultsBody');
    if (!$('title').classList.contains('hidden')) return $('titleMenu');
    if (PF.os && PF.os.isOpen) return PF.os.container();
    return null;
  }
  function items() {
    const m = activeMenu();
    return m ? [...m.querySelectorAll('.btn:not([disabled]):not(.locked), .row[data-k]')] : [];
  }
  function setFocus(i) {
    const it = items();
    document.querySelectorAll('.focus').forEach((b) => b.classList.remove('focus'));
    if (!it.length) return;
    focusIdx = (i + it.length) % it.length;
    it[focusIdx].classList.add('focus');
    it[focusIdx].scrollIntoView && it[focusIdx].scrollIntoView({ block: 'nearest' });
  }
  PF.events.on('press', (a) => {
    const st = PF.game && PF.game.state;
    if (st === 'play' || st === 'photo') return;
    if (PF.arcade && PF.arcade.running) { PF.arcade.press(a); return; }
    if (st === 'bootseq') { if (PF.game.skipBoot) PF.game.skipBoot(); return; }
    // back: B / Esc / Backspace / Start always unwinds one level
    if (a === 'back' || a === 'dodge' || a === 'pause') {
      if (!sheet.classList.contains('hidden')) closeSheet();
      else if (st === 'pause' && !$('pause').classList.contains('hidden')) PF.game.resume();
      else if (st === 'os' && PF.os.isOpen) PF.os.back();
      return;
    }
    const it = items();
    if (!it.length) {
      // nothing focusable (Codex text, credits roll): up/down scroll the panel instead
      const m = activeMenu();
      const sc = m && m.closest && m.closest('#osWin') ? document.getElementById('osWinBody') : m;
      if (sc && (a === 'up' || a === 'down')) sc.scrollBy({ top: a === 'up' ? -160 : 160, behavior: 'smooth' });
      return;
    }
    if (a === 'up') { setFocus(focusIdx - 1); PF.audio.play('ui'); }
    else if (a === 'down') { setFocus(focusIdx + 1); PF.audio.play('ui'); }
    else if (a === 'left' || a === 'right') { const b = it[focusIdx]; if (b && b.classList.contains('btn')) { setFocus(focusIdx + (a === 'right' ? 1 : -1)); PF.audio.play('ui'); } else adjustRow(b, a === 'right' ? 1 : -1); }
    else if (a === 'confirm' || a === 'jump') { const b = it[focusIdx]; if (b && b.classList.contains('btn')) b.click(); else if (b) adjustRow(b, 1, true); }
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
    { k: 'lang', label: 'Language', type: 'select', opts: [['en', 'English'], ['sv', 'Svenska']] },
    { k: 'speedrun', label: 'Speedrun timer', type: 'toggle' },
    { k: 'fullscreen', label: 'Fullscreen', type: 'toggle' },
    { h: 'Accessibility' },
    { k: 'gameSpeed', label: 'Game speed', type: 'range', min: 0.6, max: 1, step: 0.05, pct: true },
    { k: 'assist', label: 'Assist: take no damage', type: 'toggle' },
    { k: 'reduceMotion', label: 'Reduce motion', type: 'toggle' },
    { k: 'uiScale', label: 'Interface size', type: 'range', min: 0.8, max: 1.4, step: 0.05, pct: true },
    { k: 'bigText', label: 'Large subtitles and text', type: 'toggle' },
    { k: 'colorAid', label: 'Colour-blind aid (name lens cues)', type: 'toggle' },
    { k: 'haptics', label: 'Vibration (touch)', type: 'toggle' },
    { k: 'padLayout', label: 'Gamepad layout', type: 'select', opts: [['xbox', 'A confirm · B back'], ['nintendo', 'Swap A/B and X/Y']] },
  ];
  function rowHtml(r) {
    if (r.h) return `<div class="rowh">${T(r.h)}</div>`;
    const v = S()[r.k];
    let ctl = '';
    if (r.type === 'range') ctl = `<span class="rv">${r.pct ? Math.round(v * 100) + '%' : ''}</span><input type="range" min="${r.min}" max="${r.max}" step="${r.step}" value="${v}">`;
    if (r.type === 'toggle') ctl = `<div class="toggle${v ? ' on' : ''}"></div>`;
    if (r.type === 'select') ctl = `<select>${r.opts.map(([val, l]) => `<option value="${val}"${val === v ? ' selected' : ''}>${T(l)}</option>`).join('')}</select>`;
    return `<div class="row" data-k="${r.k}"><span>${T(r.label)}</span>${ctl}</div>`;
  }
  const T = (x) => (PF.i18n ? PF.i18n.t(x) : x);
  function applySetting(k) {
    if (['keys', 'padLayout', 'uiScale', 'bigText', 'reduceMotion', 'lang'].includes(k)) PF.game.applySettings();
    if (k === 'lang') { openSettings(); if (PF.game.state === 'title') PF.game.showTitle(); }
    if (k === 'master' || k === 'music' || k === 'sfx') PF.audio.applyVolumes();
    if (k === 'quality') PF.R.applyQuality();
    if (k === 'fullscreen') PF.game.fullscreen(S().fullscreen);
    PF.Save.save();
  }
  function adjustRow(row, dir, toggleOnly) {
    if (!row || !row.dataset.k) return;
    const r = ROWS.find((x) => x.k === row.dataset.k);
    if (!r) return;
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
      if (!r) return;
      const inp = row.querySelector('input,select'), tg = row.querySelector('.toggle');
      if (inp) inp.addEventListener(r.type === 'range' ? 'input' : 'change', () => { S()[r.k] = r.type === 'range' ? +inp.value : inp.value; const rv = row.querySelector('.rv'); if (rv && r.pct) rv.textContent = Math.round(S()[r.k] * 100) + '%'; applySetting(r.k); });
      if (tg) tg.addEventListener('click', () => adjustRow(row, 1, true));
    });
  }
  function openSettings() {
    sheetBody.innerHTML = `<h2>SETTINGS</h2>${ROWS.map(rowHtml).join('')}
      <button class="btn" data-act="bindings" style="margin-top:16px">${T('Keyboard bindings')}</button>
      <div style="display:flex;gap:10px;margin-top:10px"><button class="btn" data-act="export">${T('Copy save')}</button><button class="btn" data-act="import">${T('Paste save')}</button></div>
      <button class="btn" data-act="close" style="margin-top:10px">${T('Done')}</button>`;
    sheetBody.querySelector('h2').textContent = T('SETTINGS');
    bindRows();
    openSheet();
  }
  /* ---------- keyboard remapping ---------- */
  const BIND_ACTIONS = [['up', 'Move forward'], ['down', 'Move back'], ['left', 'Move left'], ['right', 'Move right'], ['jump', 'Jump'], ['light', 'Attack'], ['heavy', 'Heavy attack'], ['dodge', 'Dodge / air dash'], ['parry', 'Parry'], ['lock', 'Lock-on'], ['lens', 'Lens wheel'], ['interact', 'Run terminal command'], ['pause', 'Pause']];
  function openBindings(msg = '') {
    const I = PF.input;
    sheetBody.innerHTML = `<h2>${T('KEYBOARD')}</h2><p class="sheetSub">${msg || T('Select an action, then press the new key. Esc cancels.')}</p>
      ${BIND_ACTIONS.map(([a, l]) => `<button class="btn bindrow" data-act="bind" data-a="${a}">${T(l)}<small>${I.codesFor(a).map(I.keyName).join(' · ') || '—'}</small></button>`).join('')}
      <div style="display:flex;gap:10px;margin-top:12px"><button class="btn" data-act="bindReset">${T('Reset to defaults')}</button><button class="btn" data-act="settings">${T('Back')}</button></div>`;
    openSheet();
  }
  function startBind(btn) {
    const a = btn.dataset.a, I = PF.input;
    btn.querySelector('small').textContent = T('press a key…');
    btn.classList.add('listening');
    I.capture = (code) => {
      I.capture = null;
      if (code === 'Escape') { openBindings(); return; }
      const keys = PF.Save.data.settings.keys;
      const was = I.actionFor(code);
      // the action loses its old keys; the new key leaves whatever it did before
      for (const c of I.codesFor(a)) keys[c] = null;
      keys[code] = a;
      PF.Save.save(); PF.game.applySettings();
      const orphan = was && was !== a && !I.codesFor(was).length;
      openBindings(orphan ? `${I.keyName(code)} ${T('was used by')} “${T((BIND_ACTIONS.find((x) => x[0] === was) || [0, was])[1])}”, ${T('which is now unbound.')}` : '');
      PF.audio.play('uiOk');
    };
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
      ['Quick lens', '1 Prism · 2 Vector · 3 Pixel · 4 Silhouette · 5 Paper · 6 Toon · 7 Blueprint · 8 Clay · 9 ASCII', '-', '-'],
      ['Run terminal command', 'C', 'Back', 'CMD'],
      ['Ledge: climb / drop', 'Jump / Dodge', 'A / B', 'JUMP / DODGE'],
      ['Pause', 'Esc / P', 'Start', 'II'],
      ['Debug overlay', '` (then G N B X M H)', '-', '-'],
    ];
    const T = (x) => PF.i18n.t(x);
    sheetBody.innerHTML = `<h2>${T('CONTROLS')}</h2><div class="keys"><b></b><span>${T('Keyboard · Mouse')}</span><span>${T('Gamepad · Touch')}</span>${rows.map((r) => `<b>${T(r[0])}</b><span>${T(r[1])}</span><span>${T(r[2])} · ${T(r[3])}</span>`).join('')}</div>
      <p style="color:var(--dim);font-size:13px;line-height:1.5;margin:16px 0 0">${T("Parry just before an attack lands to break the enemy's guard; staggered enemies take 50% more damage. A dodge that slips through an attack at the last moment slows time. Brutes wear armour while they wind up: parry them, or jump over the shockwave.")}</p>
      <button class="btn" data-act="close" style="margin-top:16px">${T('Done')}</button>`;
    openSheet();
  }
  function openSheet() { sheet.classList.remove('hidden'); focusIdx = 0; setFocus(0); }
  function closeSheet() { sheet.classList.add('hidden'); focusIdx = 0; if (PF.game && PF.game.state === 'os') PF.os.refresh(); else setFocus(0); PF.audio.play('ui'); if (PF.game) PF.game.confirmOverwrite = null; }

  // click handling for every menu
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    PF.audio.init();
    const act = b.dataset.act;
    PF.audio.play('uiOk');
    if (act === 'start' || act === 'arena' || act === 'restartArena') PF.game.startArena();
    if (act === 'continue') PF.game.chooseSlot(PF.Save.data.active, false);
    if (act === 'newgame') PF.game.openSlots('new');
    if (act === 'load') PF.game.openSlots('load');
    if (act === 'slotNew') PF.game.chooseSlot(+b.dataset.slot, true);
    if (act === 'slotLoad') PF.game.chooseSlot(+b.dataset.slot, false);
    if (act === 'toOS') PF.game.toOS();
    if (act === 'restartCp') PF.game.restartCheckpoint();
    PF.events.emit('osAct', { act, el: b }); // apps (PRISM OS, gallery, photo, arcade) pick up their own actions
    if (act === 'resume') PF.game.resume();
    if (act === 'quit') PF.game.toTitle();
    if (act === 'settings') openSettings();
    if (act === 'controls') openControls();
    if (act === 'close') closeSheet();
    if (act === 'bindings') openBindings();
    if (act === 'bind') startBind(b);
    if (act === 'bindReset') { PF.Save.data.settings.keys = {}; PF.Save.save(); PF.game.applySettings(); openBindings(); }
    if (act === 'export') { const t = PF.Save.exportText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => (b.textContent = 'Copied!'), () => prompt('Save data:', t)); }
    if (act === 'import') { const t = prompt('Paste save data:'); if (t) { try { PF.Save.importText(t); if (PF.game.state === 'os') PF.os.refresh(); else if (PF.game.state === 'title') { closeSheet(); PF.game.showTitle(); } else openSettings(); } catch (err) { alert('That save data could not be read.'); } } }
  });

  function focusEl(el) { const i = items().indexOf(el); setFocus(i >= 0 ? i : 0); }
  return { focusIndex: () => focusIdx, setFocus, focusEl, openSettings, openBindings, openControls, closeSheet, get sheetOpen() { return !sheet.classList.contains('hidden'); } };
})();
