// Offline support: the page is network-first so updates arrive immediately;
// version-pinned engine files and fonts are cache-first.
const CACHE = 'linkfield-v2';
const T = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
const CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js',
  T + 'postprocessing/EffectComposer.js', T + 'postprocessing/UnrealBloomPass.js', T + 'postprocessing/Pass.js', T + 'environments/RoomEnvironment.js'];
const PINNED = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => { })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('linkfield-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const put = res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); } return res; };
  if (PINNED.includes(u.hostname)) e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(put)));
  else if (u.origin === location.origin) e.respondWith(fetch(r).then(put).catch(() => caches.match(r).then(hit => hit || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
