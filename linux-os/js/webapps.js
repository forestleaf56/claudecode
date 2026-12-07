/* Cirrus Linux — preinstalled web apps (full web applications that run inside a window) */
(function () {
  'use strict';
  const gl = (n) => OS.glyph(n);
  const WEBAPPS = [
    { id: 'hublight', name: 'Hublight', url: 'https://hublight-psi.vercel.app/', icon: 'users', color: ['#3b5bdb', '#0b1020'], cat: 'Office', w: 1100, h: 720, desc: 'Team intranet: news, chat and notifications', keywords: 'intranet team company portal' },
    { id: 'tidepool', name: 'Tidepool', url: 'https://tidepool-mu.vercel.app/', icon: 'droplet', color: ['#2bb3a3', '#0e151b'], cat: 'Games', w: 560, h: 820, desc: 'Twenty classic puzzles, fifty levels each', keywords: 'puzzle logic levels brain' },
    { id: 'abyss', name: 'Abyss & Cosmos', url: 'https://abyss-cosmos.vercel.app/', icon: 'rocket', color: ['#3a2f8f', '#02040b'], cat: 'Education', w: 1100, h: 740, desc: 'Museum of Extremes: from the ocean floor to the edge of the universe', keywords: 'museum space ocean deep sea universe science' },
    { id: 'nx93', name: 'NX-93 Field Terminal', url: 'https://nx93.vercel.app/', icon: 'cpu', color: ['#7787bd', '#2c3456'], cat: 'Games', w: 900, h: 700, desc: 'Retro personal field terminal (FIELD-OS 4.2)', keywords: 'retro terminal handheld device field os' },
    { id: 'fondkalkyl', name: 'Fondkalkyl', url: 'https://fondkalkyl.vercel.app/', icon: 'chart', color: ['#2e9d5b', '#145a32'], cat: 'Office', w: 900, h: 760, desc: 'Fondportfölj – prognos: see how your funds may grow', keywords: 'fund portfolio savings finance invest forecast fond spara' },
    { id: 'jordkalkyl', name: 'Jordkalkyl', url: 'https://jordkalkyl.vercel.app/', icon: 'leaf', color: ['#5f9a3f', '#24391f'], cat: 'Education', w: 900, h: 760, desc: 'Klimat & natur 2025–2175: climate, nature and wildlife scenarios', keywords: 'climate nature wildlife future temperature klimat natur' },
  ];
  OS.webApps = WEBAPPS;

  function launch(win, wa) {
    win.body.classList.add('webapp');
    win.body.innerHTML = `<div class="wa-frame"><iframe allow="fullscreen; autoplay; clipboard-read; clipboard-write; gamepad; geolocation; microphone; camera; web-share; screen-wake-lock" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <div class="wa-load"><span class="app-ico-wrap">${OS.appIcon(wa.id, 64)}</span><div class="wa-name"></div><div class="wa-bar"><i></i></div><div class="wa-msg small"></div><div class="row wa-btns" hidden><button class="btn" data-a="retry">${gl('refresh')} Try again</button><button class="btn" data-a="tab">${gl('external')} Open in new tab</button></div></div></div>
      <button class="wa-tools" data-a="menu" title="Web app menu">${gl('dots')}</button>`;
    const fr = win.body.querySelector('iframe'), load = win.body.querySelector('.wa-load'), msg = load.querySelector('.wa-msg'), btns = load.querySelector('.wa-btns');
    load.querySelector('.wa-name').textContent = wa.name;
    let timer = null;
    function go() {
      load.hidden = false; btns.hidden = true; load.classList.remove('err');
      if (!navigator.onLine) { msg.textContent = 'You are offline — ' + wa.name + ' needs an internet connection.'; btns.hidden = false; load.classList.add('err'); return; }
      msg.textContent = 'Loading…';
      clearTimeout(timer);
      timer = setTimeout(() => { if (!load.hidden) { msg.textContent = 'This is taking a while…'; btns.hidden = false; } }, 15000);
      fr.src = 'about:blank';
      setTimeout(() => { fr.src = wa.url; }, 30);
    }
    fr.addEventListener('load', () => { if (fr.src === 'about:blank' || !fr.src) return; clearTimeout(timer); load.hidden = true; });
    const A = (n, f) => win.body.querySelectorAll(`[data-a=${n}]`).forEach((b) => (b.onclick = f));
    A('home', go); A('retry', go);
    A('tab', () => window.open(wa.url, '_blank', 'noopener'));
    const full = () => { const el = win.body.querySelector('.wa-frame'); (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); };
    A('menu', (e) => { const r = e.currentTarget.getBoundingClientRect(); OS.menu(r.left - 150, r.top - 150, [
      { label: 'Start page', icon: 'home', action: go },
      { label: 'Reload', icon: 'refresh', action: go },
      { label: 'Full screen', icon: 'zoomin', action: full },
      { label: 'Open in new tab', icon: 'external', action: () => window.open(wa.url, '_blank', 'noopener') },
    ]); });
    window.addEventListener('online', function on() { if (!win.body.isConnected) return window.removeEventListener('online', on); if (load.classList.contains('err')) go(); });
    go();
  }

  // Clicks inside a cross-origin frame never reach the desktop, so bring its window to the front when the frame takes focus.
  window.addEventListener('blur', () => setTimeout(() => {
    const f = document.activeElement; if (!f || f.tagName !== 'IFRAME') return;
    const w = OS.wm.wins.find((x) => x.el.contains(f)); if (w && OS.wm.active !== w) OS.wm.focus(w);
  }, 0));

  WEBAPPS.forEach((wa) => OS.registerApp({ id: wa.id, name: wa.name, icon: wa.icon, color: wa.color, cat: wa.cat, w: wa.w, h: wa.h, desc: wa.desc, keywords: wa.keywords + ' web app', url: wa.url, web: true, launch: (win) => launch(win, wa) }));
})();
