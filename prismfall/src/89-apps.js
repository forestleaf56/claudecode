/* ==========================================================================
   PRISM OS APPS (M6/M8): Map (survey + fog of war), Darkroom (photo roll,
   PNG export, wallpaper), Arcade.exe (three style mini-games that pay
   pixels) and the Style Gallery launcher. Registered into PF.os.
   ========================================================================== */
PF.darkroom = (() => {
  const KEY = 'prismfall-photos', MAX = 8;
  let roll = [];
  try { roll = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { roll = []; }
  const persist = () => {
    for (let i = 0; i < 4; i++) { try { localStorage.setItem(KEY, JSON.stringify(roll)); return true; } catch (e) { if (roll.length > 1) roll.pop(); else return false; } }
    return false;
  };
  function capture(src, filter, lens, where) {
    const w = Math.min(1280, src.width), h = Math.round(src.height * (w / src.width));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    try { x.filter = filter || 'none'; } catch (e) {}
    x.drawImage(src, 0, 0, w, h);
    x.filter = 'none';
    // caption strip
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, h - 28, w, 28);
    x.fillStyle = '#fff'; x.font = '600 14px system-ui, sans-serif'; x.textBaseline = 'middle';
    x.fillText(`PRISMFALL · ${where} · ${lens}`, 12, h - 14);
    let data;
    try { data = c.toDataURL('image/jpeg', 0.85); } catch (e) { data = null; }
    if (!data || data.length < 2000) { PF.hud.toast(PF.i18n.t('PHOTO FAILED'), '', '#ff5f8f'); return null; }
    const ph = { id: Date.now().toString(36), t: Date.now(), lens, where, data };
    roll.unshift(ph); if (roll.length > MAX) roll.length = MAX;
    persist();
    PF.hud.toast(PF.i18n.t('PHOTO SAVED'), PF.i18n.t('in the Darkroom app'), '#ffffff');
    PF.events.emit('photo', ph);
    return ph;
  }
  function downloadPNG(id) {
    const ph = roll.find((p) => p.id === id); if (!ph) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `prismfall-${ph.id}.png`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }, 'image/png');
    };
    img.src = ph.data;
  }
  function remove(id) { roll = roll.filter((p) => p.id !== id); persist(); const sl = PF.Save.slot; if (sl && sl.wallpaper === id) { sl.wallpaper = null; PF.Save.save(); } }
  return { capture, downloadPNG, remove, get roll() { return roll; }, find: (id) => roll.find((p) => p.id === id) };
})();

/* ---------- Arcade.exe: three style mini-games on a 2D canvas ---------- */
PF.arcade = (() => {
  const W = 480, H = 270;
  const GAMES = {
    snap: { name: 'Snap Catch', style: 'Pixel', color: '#5ff0c8', desc: 'Catch falling pixels with the paddle. Dodge the glitches. 40 seconds.', medals: [15, 35, 60], pay: 0.5, need: null },
    vector: { name: 'Vector Run', style: 'Vector', color: '#5fa8ff', desc: 'Switch lanes to dodge wire gates. Grab gems. One hit ends the run.', medals: [40, 90, 150], pay: 0.25, need: 'grid' },
    ink: { name: 'Ink Beat', style: 'Rubber-hose', color: '#d9c8a0', desc: 'Press when each note reaches the ring. 32 notes.', medals: [50, 75, 90], pay: 0.5, need: 'ink' },
  };
  let cv = null, cx = null, g = null, raf = 0, last = 0;
  const slot = () => PF.Save.slot;
  const T = (...a) => PF.i18n.t(...a);
  const unlocked = (id) => { const n = GAMES[id].need, sl = slot(); return !n || !!(sl && ((sl.shards[n] && sl.shards[n].cleared) || sl.ng > 0)); };
  const medalFor = (id, score) => { const m = GAMES[id].medals; return score >= m[2] ? 3 : score >= m[1] ? 2 : score >= m[0] ? 1 : 0; };
  const rnd = (() => { let s = 1; return { seed(v) { s = v >>> 0 || 1; }, next() { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; } }; })();

  function start(id, canvas) {
    if (!unlocked(id)) return false;
    cv = canvas; cx = cv.getContext('2d');
    g = { id, t: 0, score: 0, over: false, lives: 3, items: [], px: W / 2, lane: 1, laneX: W / 2, notes: [], hits: 0, judged: 0, msg: '', msgT: 0, spawnT: 0, flash: 0, ready: 1.2 };
    rnd.seed(Date.now());
    if (id === 'ink') {
      // a fixed 32-note chart: off-beats and pairs, with rests
      const beat = 0.5; let tt = 2;
      for (let i = 0; i < 32; i++) { g.notes.push({ t: tt, hit: null }); tt += [beat, beat, beat / 2, beat * 1.5, beat, beat / 2, beat / 2, beat][i % 8]; }
      g.dur = tt + 1.5;
    }
    last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    bindTouch();
    PF.audio.play('boot');
    return true;
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; g = null; }
  function finish() {
    if (!g || g.over) return;
    g.over = true;
    const sl = slot(), id = g.id, score = Math.floor(g.id === 'ink' ? Math.round((g.hits / (g.notes.length * 2)) * 100) : g.score);
    g.final = score;
    const rec = sl ? (sl.arcade[id] = sl.arcade[id] || { best: 0, medal: 0, plays: 0 }) : { best: 0, medal: 0, plays: 0 };
    rec.plays++;
    const m = medalFor(id, score), newMedal = m > rec.medal;
    g.newBest = score > rec.best;
    rec.best = Math.max(rec.best, score); rec.medal = Math.max(rec.medal, m);
    const pay = Math.min(60, Math.floor(score * GAMES[id].pay));
    g.pay = pay;
    if (sl) { sl.pixels += pay; if (newMedal) PF.meta.addXP(10 * m, true); PF.Save.save(); }
    PF.audio.play(m ? 'fanfare' : 'ui');
  }
  function press(a) {
    if (!g) return;
    if (a === 'back' || a === 'pause' || a === 'dodge') { if (!g.over) finish(); exit(); return; }
    if (g.over) { if (a === 'confirm' || a === 'jump' || a === 'light') { const id = g.id; start(id, cv); } return; }
    if (g.ready > 0) return;
    if (g.id === 'vector') { if (a === 'left') g.lane = Math.max(0, g.lane - 1); if (a === 'right') g.lane = Math.min(2, g.lane + 1); }
    if (g.id === 'ink' && (a === 'confirm' || a === 'jump' || a === 'light' || a === 'up' || a === 'down' || a === 'left' || a === 'right')) tapInk();
  }
  function tapInk() {
    let best = null, bd = 9;
    for (const n of g.notes) if (n.hit === null) { const d = Math.abs(n.t - g.t); if (d < bd) { bd = d; best = n; } }
    if (!best || bd > 0.25) { g.msg = 'MISS'; g.msgT = 0.4; return; }
    best.hit = bd < 0.07 ? 2 : bd < 0.15 ? 1 : 0;
    g.hits += best.hit; g.judged++;
    g.msg = ['MISS', 'GOOD', 'PERFECT'][best.hit]; g.msgT = 0.4;
    PF.audio.play(best.hit === 2 ? 'parry' : best.hit ? 'hit' : 'guard');
  }
  function exit() { PF.arcade.stop(); PF.os.refresh(); }
  function bindTouch() {
    if (cv._bound) return; cv._bound = true;
    cv.addEventListener('pointerdown', (e) => {
      if (!g) return;
      e.preventDefault(); e.stopPropagation();
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (g.over) { press('confirm'); return; }
      if (g.id === 'vector') press(x < 0.5 ? 'left' : 'right');
      if (g.id === 'ink') press('confirm');
      if (g.id === 'snap') { g.touchX = x * W; }
    });
    cv.addEventListener('pointermove', (e) => { if (g && g.id === 'snap' && e.buttons) { const r = cv.getBoundingClientRect(); g.touchX = ((e.clientX - r.left) / r.width) * W; } });
    cv.addEventListener('pointerup', () => { if (g) g.touchX = null; });
  }

  function loop(now) {
    if (!g || !cv || !document.body.contains(cv)) { raf = 0; g = null; return; }
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt); draw();
  }
  function step(dt) {
    if (g.over) return;
    if (g.ready > 0) { g.ready -= dt; return; }
    g.t += dt; g.msgT -= dt; g.flash -= dt;
    const I = PF.input, mvx = I.move().x;
    if (g.id === 'snap') {
      if (g.touchX != null) g.px += clamp(g.touchX - g.px, -520 * dt, 520 * dt); else g.px += mvx * 360 * dt;
      g.px = clamp(g.px, 30, W - 30);
      g.spawnT -= dt;
      const rate = 0.55 - Math.min(0.3, g.t * 0.008);
      if (g.spawnT <= 0) { g.spawnT = rate; const r = rnd.next(); g.items.push({ x: 20 + rnd.next() * (W - 40), y: -10, vy: 90 + g.t * 3 + rnd.next() * 50, k: r < 0.18 ? 'bomb' : r < 0.26 ? 'gold' : 'px' }); }
      for (let i = g.items.length - 1; i >= 0; i--) {
        const it = g.items[i]; it.y += it.vy * dt;
        if (it.y > H - 30 && it.y < H - 14 && Math.abs(it.x - g.px) < 34) {
          if (it.k === 'bomb') { g.lives--; g.flash = 0.25; PF.audio.play('hurt'); } else { g.score += it.k === 'gold' ? 5 : 1; PF.audio.play('ui'); }
          g.items.splice(i, 1); continue;
        }
        if (it.y > H + 10) g.items.splice(i, 1);
      }
      if (g.t >= 40 || g.lives <= 0) finish();
    }
    if (g.id === 'vector') {
      g.laneX += ((W / 2 + (g.lane - 1) * 120) - g.laneX) * Math.min(1, dt * 14);
      const sp = 160 + g.t * 6;
      g.score += dt * sp / 40;
      g.spawnT -= dt;
      if (g.spawnT <= 0) {
        g.spawnT = Math.max(0.45, 1.1 - g.t * 0.012);
        const open = Math.floor(rnd.next() * 3);
        for (let l = 0; l < 3; l++) if (l !== open) g.items.push({ lane: l, y: -20, k: 'gate' });
        if (rnd.next() < 0.5) g.items.push({ lane: open, y: -60, k: 'gem' });
      }
      for (let i = g.items.length - 1; i >= 0; i--) {
        const it = g.items[i]; it.y += sp * dt;
        if (it.lane === g.lane && Math.abs(it.y - (H - 40)) < 14) {
          if (it.k === 'gem') { g.score += 10; PF.audio.play('pickup'); g.items.splice(i, 1); continue; }
          g.flash = 0.4; PF.audio.play('shatter'); finish(); return;
        }
        if (it.y > H + 30) g.items.splice(i, 1);
      }
    }
    if (g.id === 'ink') {
      for (const n of g.notes) if (n.hit === null && g.t - n.t > 0.25) { n.hit = 0; g.judged++; g.msg = 'MISS'; g.msgT = 0.4; }
      if (g.t >= g.dur) finish();
    }
  }
  function draw() {
    const x = cx, GM = GAMES[g.id];
    x.save();
    if (g.id === 'snap') {
      x.fillStyle = '#0c1a2a'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#123'; for (let i = 0; i < W; i += 16) for (let j = 0; j < H; j += 16) if ((i + j) % 32 === 0) x.fillRect(i, j, 16, 16);
      for (const it of g.items) { x.fillStyle = it.k === 'bomb' ? '#ff3d6a' : it.k === 'gold' ? '#ffd84d' : '#5ff0c8'; const s = it.k === 'gold' ? 12 : 10; x.fillRect(Math.round(it.x / 4) * 4 - s / 2, Math.round(it.y / 4) * 4 - s / 2, s, s); if (it.k === 'bomb') { x.fillStyle = '#000'; x.fillRect(Math.round(it.x / 4) * 4 - 2, Math.round(it.y / 4) * 4 - 2, 4, 4); } }
      x.fillStyle = '#e9e7f7'; x.fillRect(Math.round(g.px / 4) * 4 - 30, H - 24, 60, 8); x.fillStyle = '#ff5f8f'; x.fillRect(Math.round(g.px / 4) * 4 - 30, H - 16, 60, 4);
      hudLine(`${T('SCORE')} ${g.score}`, `${'♥'.repeat(Math.max(0, g.lives))}`, `${Math.max(0, 40 - g.t).toFixed(0)}s`);
    }
    if (g.id === 'vector') {
      x.fillStyle = '#05060f'; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(95,168,255,.35)'; x.lineWidth = 1;
      for (let i = 0; i < 12; i++) { const yy = ((g.t * 160 + i * 30) % 360) - 40; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
      for (let l = 0; l <= 3; l++) { x.beginPath(); x.moveTo(W / 2 + (l - 1.5) * 120, 0); x.lineTo(W / 2 + (l - 1.5) * 120, H); x.stroke(); }
      x.shadowBlur = 12; x.shadowColor = '#5fa8ff';
      for (const it of g.items) { const lx = W / 2 + (it.lane - 1) * 120; if (it.k === 'gate') { x.strokeStyle = '#ff3df0'; x.lineWidth = 3; x.strokeRect(lx - 50, it.y - 8, 100, 16); } else { x.strokeStyle = '#9bff9b'; x.lineWidth = 2; x.beginPath(); x.moveTo(lx, it.y - 10); x.lineTo(lx + 9, it.y); x.lineTo(lx, it.y + 10); x.lineTo(lx - 9, it.y); x.closePath(); x.stroke(); } }
      x.strokeStyle = '#5ff0c8'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(g.laneX, H - 54); x.lineTo(g.laneX + 16, H - 28); x.lineTo(g.laneX - 16, H - 28); x.closePath(); x.stroke();
      x.shadowBlur = 0;
      hudLine(`${T('SCORE')} ${Math.floor(g.score)}`, '', '');
    }
    if (g.id === 'ink') {
      x.fillStyle = '#efe4c8'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(60,40,20,${((i * 37) % 7) / 60})`; x.fillRect((i * 97 + Math.floor(g.t * 12) * 13) % W, (i * 53) % H, 2, 2); }
      const tx = 90, ty = H / 2 + 10;
      x.strokeStyle = '#1a1410'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, ty); x.lineTo(W - 10, ty); x.stroke();
      x.lineWidth = 5; x.beginPath(); x.arc(tx, ty, 20 + (g.msgT > 0 ? 4 : 0), 0, Math.PI * 2); x.stroke();
      for (const n of g.notes) {
        const nx = tx + (n.t - g.t) * 200; if (nx < -20 || nx > W + 20) continue;
        x.fillStyle = n.hit === null ? '#1a1410' : n.hit ? '#d0a040' : '#b04030';
        x.beginPath(); x.ellipse(nx, ty + Math.sin(g.t * 12 + n.t) * 3, 13, 11, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(nx - 4, ty - 3, 3, 0, Math.PI * 2); x.arc(nx + 4, ty - 3, 3, 0, Math.PI * 2); x.fill();
      }
      if (g.msgT > 0) { x.fillStyle = '#1a1410'; x.font = '900 22px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(T(g.msg), tx, ty - 40); }
      hudLine(`${T('ACCURACY')} ${g.judged ? Math.round((g.hits / (g.judged * 2)) * 100) : 0}%`, `${g.notes.filter((n) => n.hit !== null).length}/${g.notes.length}`, '', '#1a1410');
    }
    if (g.flash > 0) { x.fillStyle = `rgba(255,60,100,${g.flash})`; x.fillRect(0, 0, W, H); }
    if (g.ready > 0) banner(T(GM.name).toUpperCase(), T('Get ready'));
    if (g.over) {
      const M = ['', T('BRONZE'), T('SILVER'), T('GOLD')][medalFor(g.id, g.final)];
      banner(`${T('SCORE')} ${g.final}${g.newBest ? ' ★' : ''}`, `${M ? M + ' · ' : ''}+${g.pay} ${T('pixels')} · ${T('press confirm to retry')}`);
    }
    x.restore();
  }
  function hudLine(a, b, c, col = '#fff') {
    cx.fillStyle = col; cx.font = '700 14px ui-monospace, monospace'; cx.textBaseline = 'top';
    cx.textAlign = 'left'; cx.fillText(a, 10, 8); cx.textAlign = 'center'; cx.fillText(b, W / 2, 8); cx.textAlign = 'right'; cx.fillText(c, W - 10, 8);
  }
  function banner(a, b) {
    cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(0, H / 2 - 40, W, 80);
    cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '900 24px system-ui, sans-serif'; cx.fillText(a, W / 2, H / 2 - 12);
    cx.font = '500 13px system-ui, sans-serif'; cx.fillText(b, W / 2, H / 2 + 16);
  }
  return {
    GAMES, W, H, start, stop, press, unlocked, medalFor,
    get running() { return !!g; }, get state() { return g; },
  };
})();

PF.apps = (() => {
  const T = (...a) => PF.i18n.t(...a);
  const slot = () => PF.Save.slot;
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const MEDAL = ['—', '🥉', '🥈', '🥇'];
  const medalTxt = (m) => ['—', T('Bronze'), T('Silver'), T('Gold')][m || 0];

  /* ---------- Map ---------- */
  let mapShard = null;
  function map() {
    const sl = slot();
    const ids = PF.meta.SHARD_IDS.filter((id) => PF.meta.survey(id));
    if (!ids.length) return `<p>${T('No survey data yet. Enter a Shard and the map fills in as you explore.')}</p>`;
    if (!mapShard || !ids.includes(mapShard)) mapShard = (sl.lastShard && ids.includes(sl.lastShard)) ? sl.lastShard : ids[0];
    const S = PF.meta.survey(mapShard), C = PF.meta.CELL;
    const seen = new Set(sl.map[mapShard] || []);
    // rotated so the level runs left -> right: screen x = -z, screen y = x
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const b of S.b) { x0 = Math.min(x0, -b[3]); x1 = Math.max(x1, -b[1]); y0 = Math.min(y0, b[0]); y1 = Math.max(y1, b[2]); }
    const pad = 6; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const ys = S.b.map((b) => b[4]); const lo = Math.min(...ys), hi = Math.max(...ys, lo + 1);
    const shade = (y) => { const k = (y - lo) / (hi - lo); return `hsl(${200 - k * 60},45%,${30 + k * 40}%)`; };
    const fog = [...seen].map((k) => { const [cx, cz] = k.split(',').map(Number); return `<rect x="${-(cz + 1) * C}" y="${cx * C}" width="${C}" height="${C}"/>`; }).join('');
    const rects = S.b.slice().sort((a, b) => a[4] - b[4]).map((b) => `<rect x="${-b[3]}" y="${b[0]}" width="${b[3] - b[1]}" height="${b[2] - b[0]}" fill="${shade(b[4])}"${b[5] ? ' class="ph"' : ''}/>`).join('');
    const isSeen = (x, z) => seen.has(Math.floor(x / C) + ',' + Math.floor(z / C));
    const marks = S.items.filter(([k, , x, z]) => isSeen(x, z) || k === 'exit').map(([k, id, x, z]) => {
      const got = k === 'glyph' ? sl.glyphs.includes(id) : k === 'fragment' ? sl.fragments.includes(id) : k === 'swatch' ? sl.swatches.includes(id) : k === 'note' ? sl.notes.includes(id) : true;
      const sym = { glyph: '◆', fragment: '♥', checkpoint: '▲', swatch: '■', note: '✦', exit: '◎' }[k];
      return `<text x="${-z}" y="${x}" class="mk mk-${k}${got ? ' got' : ''}">${sym}</text>`;
    }).join('');
    const cellsWithGround = new Set(); for (const b of S.b) for (let x = Math.floor(b[0] / C); x <= Math.floor((b[2] - 0.01) / C); x++) for (let z = Math.floor(b[1] / C); z <= Math.floor((b[3] - 0.01) / C); z++) cellsWithGround.add(x + ',' + z);
    let ex = 0; cellsWithGround.forEach((k) => { if (seen.has(k)) ex++; });
    const pct = cellsWithGround.size ? Math.round((ex / cellsWithGround.size) * 100) : 0;
    const shard = PF.levels.SHARDS.find((s) => s.id === mapShard);
    return `<div class="mapbar">${ids.map((id) => `<button class="btn${id === mapShard ? ' on' : ''}" data-act="mapShard" data-shard="${id}">${T(PF.levels.SHARDS.find((s) => s.id === id).name)}</button>`).join('')}</div>
      <div class="mapsvg" style="--sc:${hex(shard.color)}"><svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="xMidYMid meet">
        <defs><filter id="fogb"><feGaussianBlur stdDeviation="2"/></filter><mask id="fogm"><g fill="#fff" filter="url(#fogb)">${fog}</g></mask></defs>
        <g class="unseen">${rects}</g><g mask="url(#fogm)">${rects}${marks}</g></svg></div>
      <div class="maplegend"><span>${T('Explored')} <b>${pct}%</b></span><span>◆ ${T('glyph')}</span><span>♥ ${T('fragment')}</span><span>■ ${T('swatch')}</span><span>✦ ${T('note')}</span><span>▲ ${T('checkpoint')}</span><span>◎ ${T('portal')}</span></div>`;
  }

  /* ---------- Darkroom ---------- */
  let sel = null;
  function darkroom() {
    const R = PF.darkroom.roll, sl = slot();
    const head = `<p>${T('Pause in any Shard and choose Photo mode: fly the camera, switch lenses and filters, and take a shot. The last {0} photos are kept here.', 8)}</p>`;
    if (!R.length) return head + `<p class="dim">${T('No photos yet.')}</p>`;
    if (!sel || !PF.darkroom.find(sel)) sel = R[0].id;
    const cur = PF.darkroom.find(sel);
    return head + `<div class="dr-main"><img src="${cur.data}" alt=""><small>${cur.where} · ${cur.lens} · ${new Date(cur.t).toLocaleString()}</small></div>
      <div class="dr-act"><button class="btn" data-act="drPng" data-id="${cur.id}">${T('Save PNG')}</button><button class="btn" data-act="drWall" data-id="${cur.id}">${T(sl.wallpaper === cur.id ? 'Remove wallpaper' : 'Set as wallpaper')}</button><button class="btn" data-act="drDel" data-id="${cur.id}">${T('Delete')}</button></div>
      <div class="dr-roll">${R.map((p) => `<button class="btn dr-th${p.id === sel ? ' on' : ''}" data-act="drSel" data-id="${p.id}"><img src="${p.data}" alt=""></button>`).join('')}</div>`;
  }

  /* ---------- Arcade.exe ---------- */
  let playing = null;
  function arcade() {
    const sl = slot(), G = PF.arcade.GAMES;
    if (playing) return `<div class="arc-wrap"><canvas id="arcCanvas" width="${PF.arcade.W}" height="${PF.arcade.H}"></canvas></div><p class="dim">${T('Back / B / Esc ends the game. On touch: tap the left or right half.')}</p>`;
    return `<p>${T('Mini-games from the old style cartridges. Every run pays pixels; medals count toward completion.')}</p>` + Object.entries(G).map(([id, g]) => {
      const rec = sl.arcade[id], ok = PF.arcade.unlocked(id);
      return `<div class="upg"><div><b style="color:${g.color}">${T(g.name)}</b><span>${ok ? T(g.desc) : T('Restore {0} to unlock.', T(PF.levels.SHARDS.find((s) => s.id === g.need).name))}</span>
        <div class="pips">${[1, 2, 3].map((m) => `<i class="${rec && rec.medal >= m ? 'on' : ''}"></i>`).join('')}<small> ${T('Best')} ${rec ? rec.best : 0} · ${T('Gold')} ${g.medals[2]}</small></div></div>
        <button class="btn" data-act="arcPlay" data-g="${id}" ${ok ? '' : 'disabled'}>${T('Play')}</button></div>`;
    }).join('');
  }
  function afterArcade() {
    if (!playing) return;
    const c = document.getElementById('arcCanvas');
    if (c && !PF.arcade.running) PF.arcade.start(playing, c);
  }

  /* ---------- Style Gallery ---------- */
  function gallery() {
    const sl = slot();
    return `<p>${T('Six rooms drawn in styles that never got a Shard of their own. Collect six frames, then reach the portal. Beat par for gold.')}</p>` + PF.levels.GALLERY.map((g) => {
      const rec = sl.gallery[g.id];
      return `<div class="shard" style="--sc:${hex(PF.world.LENS_COL[g.lens])}"><div class="sh"><i></i><div><b>${T(g.name)}</b><span>${T('Par')} ${PF.meta.fmtT(g.par)} · ${T('Best')} ${PF.meta.fmtT(rec && rec.best)}</span></div><em>${medalTxt(rec && rec.medal)}</em></div>
        <button class="btn" data-act="gallery" data-room="${g.id}">${T('Enter {0}', T(g.name))}</button></div>`;
    }).join('');
  }

  PF.events.on('osAct', ({ act, el }) => {
    const sl = slot();
    if (act === 'mapShard') { mapShard = el.dataset.shard; PF.os.refresh(); }
    if (act === 'drSel') { sel = el.dataset.id; PF.os.refresh(); }
    if (act === 'drPng') PF.darkroom.downloadPNG(el.dataset.id);
    if (act === 'drDel') { PF.darkroom.remove(el.dataset.id); sel = null; PF.os.refresh(); }
    if (act === 'drWall' && sl) { sl.wallpaper = sl.wallpaper === el.dataset.id ? null : el.dataset.id; PF.Save.save(); PF.os.refresh(); }
    if (act === 'arcPlay') { playing = el.dataset.g; PF.os.refresh(); }
  });
  // leaving a game returns to the list
  const stopOrig = PF.arcade.stop;
  PF.arcade.stop = () => { stopOrig(); playing = null; };

  return {
    map: { render: map }, darkroom: { render: darkroom }, arcade: { render: arcade, after: afterArcade, onClose: () => { PF.arcade.stop(); } }, gallery: { render: gallery },
    get playing() { return playing; },
  };
})();
