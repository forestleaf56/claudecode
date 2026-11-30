/* ==========================================================================
   PRISM OS: the hub. A recovery-mode desktop over the 3D core backdrop.
   Apps: Launcher (shards), Echo.cfg (stats + upgrades), Codex (lore +
   bestiary), Arena.exe, Saves, Settings. Pad/keyboard navigable through the
   shared menu navigation (every focusable is a .btn).
   ========================================================================== */
PF.os = (() => {
  const $ = (id) => document.getElementById(id);
  const root = $('os'), icons = $('osIcons'), win = $('osWin'), winTitle = $('osWinTitle'), winBody = $('osWinBody'), bar = $('osBar');
  let open = null, lastApp = null;
  const slot = () => PF.Save.slot;
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const fmt = (s) => (s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '-');
  const cleared = () => { const sl = slot(); return sl ? Object.values(sl.shards).filter((s) => s.cleared).length : 0; };
  const restored = (id) => { const sl = slot(); return !!(sl && ((sl.shards[id] && sl.shards[id].cleared) || sl.ng > 0 || sl.finished)); };

  const APPS = [
    { id: 'launcher', name: 'Launcher', glyph: '◆', color: '#b07cff', desc: 'Enter a Shard' },
    { id: 'echo', name: 'Echo.cfg', glyph: '◎', color: '#5ff0c8', desc: 'Skills, job, wardrobe' },
    { id: 'codex', name: 'Codex', glyph: '▤', color: '#ffd88a', desc: 'Lore and bestiary', need: () => cleared() >= 1 || (slot() && slot().glyphs.length) },
    { id: 'map', name: 'Map', glyph: '⌖', color: '#7fd8ff', desc: 'Shard survey', need: () => restored('boot') },
    { id: 'darkroom', name: 'Darkroom', glyph: '◐', color: '#f2a07b', desc: 'Photo mode and roll', need: () => restored('coast') },
    { id: 'arcade', name: 'Arcade.exe', glyph: '▶', color: '#5fa8ff', desc: 'Mini-games for pixels', need: () => restored('grid') },
    { id: 'gallery', name: 'Gallery', glyph: '▦', color: '#ff4f7a', desc: 'Style Gallery time trials', need: () => !!(slot() && slot().finished) },
    { id: 'fracture', name: 'Fracture.exe', glyph: '◇', color: '#b07cff', desc: 'Endless runs', need: () => PF.fracture.unlocked() },
    { id: 'trophies', name: 'Trophies', glyph: '★', color: '#ffd88a', desc: 'Goals and rewards' },
    { id: 'arena', name: 'Arena.exe', glyph: '⬡', color: '#ff5f8f', desc: 'Combat simulation' },
    { id: 'saves', name: 'Saves', glyph: '▣', color: '#5fa8ff', desc: 'Slot and export' },
    { id: 'settings', name: 'Settings', glyph: '⚙', color: '#9aa0c0', desc: 'Options' },
    { id: 'terminal', name: 'Terminal', glyph: '>_', color: '#9bff9b', desc: 'PRISM shell', need: () => !!(slot() && slot().finished) },
  ];
  const UPG = [
    { k: 'hp', name: 'Integrity', desc: '+20 maximum health', cost: (l) => 40 + l * 40 },
    { k: 'atk', name: 'Brush Edge', desc: '+10% attack damage', cost: (l) => 50 + l * 50 },
    { k: 'parry', name: 'Timing Daemon', desc: 'Wider parry window', cost: (l) => 45 + l * 45 },
  ];
  const LENS_INFO = {
    prism: ['PRISM', 'Native render. Reveals PRISM-only geometry.'],
    silhouette: ['SILHOUETTE', 'Flat dusk shapes. Reveals shadow bridges.'],
    pixel: ['PIXEL', 'Sixteen colours. With Pixel Snap: double jump, knockback resistance.'],
    vector: ['VECTOR', 'Neon wireframe. With Vector Dash: dash through wire walls.'],
    paper: ['PAPER', 'Folded cut-outs. With Fold: glide, and pass through slits.'],
    toon: ['TOON', 'Rubber-hose ink. With Squash & Stretch: a much higher jump.'],
    blueprint: ['BLUEPRINT', 'Construction lines. With X-Ray Plan: stand on unbuilt plans.'],
    clay: ['CLAY', 'Stop-motion plasticine. With Mold: strike columns up or down.'],
    ascii: ['ASCII', 'Terminal glyphs. With Command: run terminal nodes.'],
  };

  function renderBar() {
    const sl = slot();
    bar.innerHTML = `<b>PRISM OS</b><span>${PF.i18n.t(sl && sl.finished ? 'all systems restored' : 'recovery mode · KERN online')}</span><i></i>
      <span>${PF.i18n.t('{0}/8 shards', cleared())}</span>${sl && sl.ng ? `<span class="ngtag">NG+${sl.ng}</span>` : ''}<span>${sl ? PF.i18n.t('Lv {0}', PF.meta.levelInfo().lv) : ''}</span><span>${sl ? PF.meta.completion().pct + '%' : ''}</span><span class="px">${sl ? sl.pixels : 0}</span><span>${sl ? PF.i18n.t('Slot {0}', PF.Save.data.active + 1) : ''}</span>`;
    // wallpaper from the Darkroom
    const wp = sl && sl.wallpaper && PF.darkroom && PF.darkroom.find(sl.wallpaper);
    root.style.setProperty('--wall', wp ? `url(${wp.data})` : 'none');
    root.classList.toggle('haswall', !!wp);
  }
  function renderIcons() {
    icons.innerHTML = APPS.map((a) => {
      const ok = !a.need || a.need();
      return `<button class="btn osicon${ok ? '' : ' locked'}" data-app="${a.id}" ${ok ? '' : 'aria-disabled="true"'}><i style="--ic:${a.color}">${a.glyph}</i><span>${PF.i18n.t(a.name)}</span><small>${PF.i18n.t(a.desc)}</small></button>`;
    }).join('');
  }

  /* ---------- apps ---------- */
  function launcher() {
    const sl = slot();
    return `<div class="shards">${PF.levels.SHARDS.map((s, i) => {
      const rec = sl && sl.shards[s.id];
      const playable = !!s.level && (!s.needs || (sl && sl.shards[s.needs] && sl.shards[s.needs].cleared));
      const lore = Object.keys(PF.lore).filter((k) => k.startsWith(s.id));
      const got = sl ? lore.filter((k) => sl.glyphs.includes(k)).length : 0;
      const status = PF.i18n.t(rec && rec.cleared ? 'RESTORED' : playable ? 'SIGNAL FOUND' : s.level ? 'LOCKED' : 'SIGNAL LOST');
      return `<div class="shard${playable ? '' : ' off'}" style="--sc:${hex(s.color)}">
        <div class="sh"><i></i><div><b>${i + 1}. ${PF.i18n.t(s.name)}</b><span>${PF.i18n.t(s.style)}${s.boss ? ' · ' + PF.i18n.t('Renderer') + ': ' + PF.i18n.t(s.boss) : ''}</span></div><em>${status}</em></div>
        ${s.level ? `<div class="sm">${PF.i18n.t('Glyphs')} ${got}/${lore.length} · ${PF.i18n.t('Best')} ${fmt(rec && rec.best)}</div>` : `<div class="sm">${PF.i18n.t('Not yet located. Restore more Shards to triangulate.')}</div>`}
        ${playable ? `<button class="btn" data-act="enterShard" data-shard="${s.id}">${PF.i18n.t(rec && rec.cleared ? 'Replay {0}' : 'Enter {0}', PF.i18n.t(s.name))}</button>` : ''}
      </div>`;
    }).join('')}</div>`;
  }
  function echo() {
    const sl = slot();
    const maxHp = 100 + sl.fragments.length * 10 + sl.upgrades.hp * 20 + (PF.meta.hasSkill('k1') ? 15 : 0);
    const T = PF.i18n.t;
    const M = PF.meta, li = M.levelInfo(), pts = M.points();
    const top = `<div class="lvl"><b>${T('Level {0}', li.lv)}</b><div class="xpbar"><i style="width:${li.max ? 100 : Math.round((li.into / li.need) * 100)}%"></i></div><span>${li.max ? T('Maximum level') : `${li.into} / ${li.need} XP`}</span><em>${T('{0} skill points', pts)}</em></div>
      <h3>${T('Job')}</h3><div class="jobs">${Object.entries(M.JOBS).map(([id, j]) => `<button class="btn job${sl.job === id ? ' on' : ''}" data-act="job" data-job="${id}" style="--jc:${j.color}"><b>${T(j.name)}</b><small>${T(j.role)}</small><span>${T(j.desc)}</span></button>`).join('')}</div>
      <h3>${T('Skill tree')} <small>${T('respec is free at the hub')}</small></h3>
      <div class="tree">${M.BRANCHES.map((b) => `<div class="branch" style="--bc:${b.color}"><b>${T(b.name)}</b><small>${T(b.desc)}</small>${M.SKILLS.filter((k) => k.br === b.id).map((k) => {
        const own = M.hasSkill(k.id), can = M.canBuy(k.id);
        return `<button class="btn skill${own ? ' own' : ''}" data-act="skill" data-k="${k.id}" ${own || !can ? 'aria-disabled="true"' : ''}><b>${T(k.name)}</b><span>${T(k.desc)}</span></button>`;
      }).join('')}</div>`).join('')}</div>
      <button class="btn" data-act="respec" ${M.spent() ? '' : 'disabled'}>${T('Reset skills')}</button>`;
    const outfits = ['default'].concat(sl.swatches.filter((id) => M.OUTFITS[id]));
    const ward = `<h3>${T('Wardrobe')} <small>${T('{0}/{1} swatches', sl.swatches.length, M.SWATCH_TOTAL)}</small></h3><div class="ward">${outfits.map((id) => { const o = M.OUTFITS[id]; return `<button class="btn sw${sl.outfit === id ? ' on' : ''}" data-act="outfit" data-o="${id}"><i style="background:linear-gradient(90deg,${hex(o.suit)} 0 40%,${hex(o.scarf)} 40% 75%,${hex(o.visor)} 75%)"></i>${T(o.name)}</button>`; }).join('')}</div>`;
    return top + `<div class="stats"><div><span>${T('Integrity')}</span><b>${maxHp}</b></div><div><span>${T('Attack')}</span><b>${Math.round((1 + sl.upgrades.atk * 0.1) * 100)}%</b></div><div><span>${T('Fragments')}</span><b>${sl.fragments.length}</b></div><div><span>${T('Pixels')}</span><b class="px">${sl.pixels}</b></div></div>
      <h3>${T('Upgrades')}</h3>${UPG.map((u) => {
        const l = sl.upgrades[u.k], max = l >= 3, cost = u.cost(l);
        return `<div class="upg"><div><b>${T(u.name)}</b><span>${T(u.desc)}</span><div class="pips">${[0, 1, 2].map((i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="btn" data-act="buy" data-k="${u.k}" ${max || sl.pixels < cost ? 'disabled' : ''}>${max ? 'MAX' : `<span class="px">${cost}</span>`}</button></div>`;
      }).join('')}
      <h3>${T('Lenses')}</h3>${['prism', 'silhouette', 'pixel', 'vector', 'paper', 'toon', 'blueprint', 'clay', 'ascii'].map((id) => {
        const has = sl.lenses.includes(id);
        return `<div class="lensrow${has ? '' : ' off'}" style="--lc:${hex(PF.world.LENS_COL[id])}"><i></i><b>${has ? LENS_INFO[id][0] : '???'}</b><span>${has ? T(LENS_INFO[id][1]) : T('Not recovered')}</span></div>`;
      }).join('')}
      ${ward}
      <h3>${T('Abilities')}</h3>${[['snap', 'PIXEL SNAP', 'In PIXEL: double jump, resist knockback.', '#5ff0c8'], ['vdash', 'VECTOR DASH', 'In VECTOR: dash through wire walls.', '#5fa8ff'], ['fold', 'FOLD', 'In PAPER: glide; pass through slits.', '#ffb84d'], ['bounce', 'SQUASH & STRETCH', 'In TOON: much higher jump.', '#d9c8a0'], ['xray', 'X-RAY PLAN', 'In BLUEPRINT: plan platforms are solid.', '#7fd8ff'], ['mold', 'MOLD', 'In CLAY: strike clay columns up or down.', '#ff8f6a'], ['cmd', 'COMMAND', 'In ASCII: run terminal nodes.', '#9bff9b']].map(([k, n, d, c]) => `<div class="lensrow${sl.abilities.includes(k) ? '' : ' off'}" style="--lc:${c}"><i></i><b>${sl.abilities.includes(k) ? T(n) : '???'}</b><span>${sl.abilities.includes(k) ? T(d) : T('Not yet found.')}</span></div>`).join('')}`;
  }
  function codex() {
    const sl = slot();
    const names = { shardling: 'Shardling', brute: 'Brute', sentry: 'Sentry', crab: 'Crab', drone: 'Drone', crane: 'Paper Crane', toon: 'Toon', compass: 'Compass', mud: 'Mud', mudlet: 'Mudlet', glitch: 'Glitch', post: 'POST', spriteKing: 'Sprite King', hydra: 'Raster Hydra', origamist: 'The Origamist', baron: 'Reel Baron', architect: 'Architect Prime', gorgo: 'Gorgo the Unbaked', root: 'ROOT' };
    const notes = { compass: 'Spreads its legs, then spins. Step back first.', mud: 'Splits into two mudlets when broken.', mudlet: 'Small, quick, fragile.', glitch: 'Blinks in beside you. Clearest in ASCII.', architect: 'Renderer of Draftworks. Break its Plan Nodes in BLUEPRINT.', gorgo: 'Renderer of Kiln Hollow. Slam a clay column up under him.', root: 'The core process. Hurt only in its aura lens; firewalls fall to Command.', drone: 'Hovers low and keeps its distance. Reflect its shots.', crane: 'Dives from above, then lands dazed. Punish the landing.', toon: 'Hops in and leaps for a slam. Watch for the ring.', hydra: 'Renderer of Gridline. Dash out of its wire cages in VECTOR.', origamist: 'Renderer of Foldwood. Glide back from her gusts in PAPER.', baron: 'Renderer of Inkwell Studio. Bounce up to the gantry in TOON.', shardling: 'Fast lunger. Glows red before it strikes.', brute: 'Armoured during its wind-up. Jump the slam or parry it.', sentry: 'Stationary turret. Parry its shots back.', crab: 'Blocks frontal hits. Flank it or use a heavy attack.', post: 'Renderer of the Boot Sector. Its core opens after a slam.', spriteKing: 'Renderer of Cartridge Coast. Only hurt in the lens his aura shows.' };
    const T = PF.i18n.t;
    return `<h3>${T('Glyphs')} · ${sl.glyphs.length}/${Object.keys(PF.lore).length}</h3>
      ${Object.entries(PF.lore).map(([id, L]) => sl.glyphs.includes(id) ? `<div class="glyph"><b>${T(L.title)}</b><p>${T(L.text)}</p></div>` : `<div class="glyph off"><b>??? </b><p>${T('Undiscovered glyph in {0}.', T((PF.levels.SHARDS.find((x) => id.startsWith(x.id)) || { name: '?' }).name))}</p></div>`).join('')}
      <h3>${T('Developer notes')} · ${sl.notes.length}/8</h3>
      ${Object.entries(PF.meta.NOTES).map(([id, N]) => sl.notes.includes(id) ? `<div class="glyph note"><b>${T(N.title)}</b><p>${T(N.text)}</p></div>` : `<div class="glyph off"><b>???</b><p>${T('Hidden in {0}, visible in one lens only.', T(PF.levels.SHARDS.find((x) => id.startsWith(x.id)).name))}</p></div>`).join('')}
      <h3>${T('Bestiary')}</h3>${Object.keys(names).map((k) => k in sl.seen ? `<div class="glyph"><b>${T(names[k])} <small>${T('{0} defeated', sl.seen[k])}</small></b><p>${T(notes[k])}</p></div>` : `<div class="glyph off"><b>???</b><p>${T('Not yet encountered.')}</p></div>`).join('')}`;
  }
  function arena() {
    const T = PF.i18n.t;
    return `<p>${T("A combat simulation running in PRISM's spare memory. Every lens is available in the simulation and nothing you earn there carries over.")}</p>
      <div class="stats"><div><span>${T('Best wave')}</span><b>${PF.Save.data.arena.bestWave || '-'}</b></div><div><span>${T('Total defeated')}</span><b>${PF.Save.data.stats.kills}</b></div></div>
      <button class="btn" data-act="arena">${T('Start simulation')}</button>`;
  }
  function saves() {
    const sl = slot();
    const T = PF.i18n.t;
    return `<div class="stats"><div><span>${T('Slot')}</span><b>${PF.Save.data.active + 1}</b></div><div><span>${T('Play time')}</span><b>${T('{0} min', Math.floor(sl.playtime / 60))}</b></div><div><span>${T('Reboots')}</span><b>${sl.deaths}</b></div><div><span>${T('Shards')}</span><b>${cleared()}/8</b></div></div>
      <h3>${T('Completion')} · ${PF.meta.completion().pct}%</h3>
      <div class="comp">${PF.meta.completion().parts.map(([n, a, b]) => `<div><span>${T(n)}</span><i><b style="width:${Math.round(Math.min(1, a / b) * 100)}%"></b></i><em>${Math.min(a, b)}/${b}</em></div>`).join('')}</div>
      ${sl.bestRun ? `<p class="dim">${T('Best full run')}: <b>${PF.meta.fmtT(sl.bestRun.t)}</b>${sl.bestRun.ng ? ' (NG+' + sl.bestRun.ng + ')' : ''}</p>` : ''}
      ${PF.meta.canNewGamePlus() ? `<button class="btn" data-act="ngplus">${T('Begin New Game+ {0}', (sl.ng || 0) + 1)}</button><p class="dim">${T('Keeps your level, skills, job, upgrades, lenses, powers and collectibles. The Shards reset and Renderers grow stronger.')}</p>` : ''}
      <button class="btn" data-act="saveNow">${T('Save now')}</button>
      <button class="btn" data-act="export">${T('Copy save to clipboard')}</button>
      <button class="btn" data-act="import">${T('Paste save')}</button>
      <button class="btn" data-act="quit">${T('Quit to title')}</button>`;
  }
  /* ---------- Terminal: a tiny shell over the save data (post-game) ---------- */
  let termLog = ['PRISM shell 0.93 (recovery complete)', "type 'help'", ''];
  function terminal() {
    return `<div class="termout" id="termOut">${termLog.map(escapeHtml).join('\n')}</div>
      <div class="termin"><input id="termIn" placeholder="command" autocomplete="off" spellcheck="false"></div>
      <div class="termbtns">${['help', 'status', 'level', 'completion', 'speedrun', 'shards', 'lenses', 'lore', 'ps', 'credits'].map((c) => `<button class="btn" data-act="termRun" data-cmd="${c}">${c}</button>`).join('')}</div>`;
  }
  function escapeHtml(s) { return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); }
  function runCmd(line) {
    const sl = slot(); const [cmd, ...args] = line.trim().split(/\s+/);
    const out = (t) => termLog.push(...String(t).split('\n'));
    out('> ' + line);
    switch ((cmd || '').toLowerCase()) {
      case '': break;
      case 'help': out('help, status, shards, lenses, lore [id], ps, credits, whoami, level, completion, speedrun, notes, clear'); break;
      case 'level': { const li = PF.meta.levelInfo(); out(`level ${li.lv}${li.max ? ' (max)' : ` · ${li.into}/${li.need} xp`}\njob: ${sl.job}\nskills: ${Object.keys(sl.skills).join(' ') || '-'}\npoints: ${PF.meta.points()}`); break; }
      case 'completion': { const c = PF.meta.completion(); out(c.parts.map(([n, a, b]) => `${n.padEnd(18)} ${Math.min(a, b)}/${b}`).join('\n') + `\ntotal              ${c.pct}%`); break; }
      case 'speedrun': {
        const f = PF.meta.fmtT;
        out(`current run${sl.ng ? ' (NG+' + sl.ng + ')' : ''}: ${f(sl.run.t)}`);
        PF.meta.SHARD_IDS.forEach((id) => out(`  ${id.padEnd(6)} ${f(sl.run.splits[id])}   best ${f(sl.bestRun && sl.bestRun.splits[id])}`));
        out(`best run: ${f(sl.bestRun && sl.bestRun.t)}\ntip: Settings > Speedrun timer shows it in-game`);
        break;
      }
      case 'notes': out(sl.notes.map((id) => PF.meta.NOTES[id].title).join('\n') || 'no notes recovered'); break;
      case 'status': out(`shards restored: ${cleared()}/8\npixels: ${sl.pixels}\nglyphs: ${sl.glyphs.length}/${Object.keys(PF.lore).length}\nheart fragments: ${sl.fragments.length}\nplaytime: ${Math.floor(sl.playtime / 60)} min\nreboots: ${sl.deaths}`); break;
      case 'shards': PF.levels.SHARDS.forEach((s, i) => out(`${i + 1}. ${s.name.padEnd(16)} ${s.style.padEnd(11)} ${sl.shards[s.id] && sl.shards[s.id].cleared ? 'RESTORED  best ' + fmt(sl.shards[s.id].best) : '-'}`)); break;
      case 'lenses': sl.lenses.forEach((l) => out(`${l.toUpperCase().padEnd(11)} ${(LENS_INFO[l] || ['', ''])[1]}`)); break;
      case 'lore':
        if (args[0] && PF.lore[args[0]]) out(sl.glyphs.includes(args[0]) ? `${PF.lore[args[0]].title}\n${PF.lore[args[0]].text}` : 'permission denied: glyph not recovered');
        else out(Object.keys(PF.lore).map((k) => (sl.glyphs.includes(k) ? k : '?'.repeat(k.length))).join('  '));
        break;
      case 'ps': out('PID  NAME\n  1  ROOT      (rewritten)\n  2  KERN      online\n  -  ECHO      running'); break;
      case 'whoami': out('echo: a process with no style of its own'); break;
      case 'credits': PF.game.ending(); break;
      case 'clear': termLog = []; break;
      case 'sudo': out('nice try'); break;
      default: out(`${cmd}: command not found`);
    }
    if (termLog.length > 300) termLog = termLog.slice(-300);
    if (open === 'terminal') { winBody.innerHTML = terminal(); bindTerm(); const o = document.getElementById('termOut'); o.scrollTop = o.scrollHeight; }
  }
  function bindTerm() {
    const i = document.getElementById('termIn'); if (!i) return;
    i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { runCmd(i.value); } });
    i.addEventListener('keyup', (e) => e.stopPropagation());
  }
  PF.events.on('osAct', ({ act, el }) => { if (act === 'termRun') runCmd(el.dataset.cmd); });
  const RENDER = { launcher, echo, codex, arena, saves, terminal };
  const render = (id) => (RENDER[id] ? RENDER[id]() : id === 'fracture' ? PF.fracture.app() : id === 'trophies' ? PF.trophies.app() : PF.apps[id].render());
  const after = (id) => { if (PF.apps && PF.apps[id] && PF.apps[id].after) PF.apps[id].after(); };

  function openApp(id) {
    const a = APPS.find((x) => x.id === id);
    if (!a || (a.need && !a.need())) { PF.audio.play('guard'); return; }
    if (id === 'settings') { lastApp = id; PF.ui.openSettings(); return; }
    open = id; lastApp = id;
    winTitle.innerHTML = `<i style="--ic:${a.color}">${a.glyph}</i>${PF.i18n.t(a.name)}`;
    winBody.innerHTML = render(id); after(id);
    if (id === 'terminal') { bindTerm(); setTimeout(() => { const i = document.getElementById('termIn'); if (i && PF.input.device !== 'pad') i.focus(); }, 50); }
    win.classList.remove('hidden');
    root.classList.add('winopen');
    PF.ui.setFocus(0);
    PF.audio.play('uiOk');
  }
  function refresh() {
    renderBar(); renderIcons();
    if (open) {
      const keep = PF.ui.focusIndex ? PF.ui.focusIndex() : 0;
      winBody.innerHTML = render(open); after(open);
      if (open === 'terminal') bindTerm();
      PF.ui.setFocus(keepFocus ? keep : 0); keepFocus = false;
    } else focusLast();
  }
  let keepFocus = false;
  function focusLast() { const el = lastApp && icons.querySelector(`[data-app="${lastApp}"]`); if (el) PF.ui.focusEl(el); else PF.ui.setFocus(0); }
  function closeApp() { if (PF.apps && PF.apps[open] && PF.apps[open].onClose) PF.apps[open].onClose(); open = null; win.classList.add('hidden'); root.classList.remove('winopen'); focusLast(); PF.audio.play('ui'); }

  root.addEventListener('click', (e) => {
    const ic = e.target.closest('[data-app]');
    if (ic) { PF.audio.init(); openApp(ic.dataset.app); return; }
    if (e.target.closest('#osClose')) closeApp();
  });
  PF.events.on('osAct', ({ act, el }) => {
    const sl = slot();
    if (act === 'buy') {
      const u = UPG.find((x) => x.k === el.dataset.k), l = sl.upgrades[u.k], cost = u.cost(l);
      if (l < 3 && sl.pixels >= cost) { sl.pixels -= cost; sl.upgrades[u.k]++; PF.Save.save(); PF.audio.play('fanfare'); refresh(); }
    }
    if (act === 'saveNow') { PF.Save.save(); el.textContent = PF.i18n.t('Saved'); PF.audio.play('pickup'); }
    if (act === 'job') { PF.meta.setJob(el.dataset.job); keepFocus = true; refresh(); PF.audio.play('fanfare'); }
    if (act === 'skill') { if (PF.meta.buy(el.dataset.k)) { PF.audio.play('fanfare'); keepFocus = true; refresh(); } else PF.audio.play('guard'); }
    if (act === 'respec') { PF.meta.respec(); refresh(); }
    if (act === 'outfit') { PF.meta.setOutfit(el.dataset.o); keepFocus = true; refresh(); }
    if (act === 'ngplus') {
      if (!el.dataset.sure) { el.dataset.sure = '1'; el.textContent = PF.i18n.t('Reset all Shards? Press again.'); return; }
      PF.game.newGamePlus();
    }
    if (act === 'enterShard') PF.game.startShard(el.dataset.shard);
  });

  return {
    get root() { return root; },
    get isOpen() { return !root.classList.contains('hidden'); },
    get winOpen() { return !!open; },
    container() { return open ? win : icons; },
    show() {
      root.classList.remove('hidden');
      open = null; win.classList.add('hidden'); root.classList.remove('winopen');
      renderBar(); renderIcons();
      PF.ui.setFocus(0);
      const sl = slot();
      if (sl && !sl.osIntro) { sl.osIntro = true; PF.Save.save(); setTimeout(() => PF.os.notify('KERN', PF.i18n.t('Desktop restored. Open the Launcher to pick a Shard. Spend pixels in Echo.cfg.')), 600); }
    },
    hide() { root.classList.add('hidden'); },
    back() { if (open) closeApp(); },
    openApp, refresh,
    notify(who, text) {
      const n = document.createElement('div'); n.className = 'osnote';
      n.innerHTML = `<b>${who}</b><span>${text}</span>`;
      root.appendChild(n);
      PF.audio.play('ui');
      setTimeout(() => n.classList.add('out'), 6000); setTimeout(() => n.remove(), 6600);
    },
  };
})();
