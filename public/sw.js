// Service worker : jeu disponible hors ligne, mise à jour à chaque nouvelle version.
// Les fichiers du jeu ont un nom qui change à chaque version (empreinte) : ils sont gardés dans un cache commun,
// si bien que ce qui n'a pas changé (Phaser) n'est pas retéléchargé. Seule la page est liée à la version.
const CACHE = 'ages-v__BUILD__', ASSETS = 'ages-fichiers';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== ASSETS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // page : réseau d'abord (pour recevoir les mises à jour), cache si hors ligne
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  // fichiers à empreinte (assets/) : cache d'abord ; le reste : réseau d'abord
  const hashed = url.pathname.includes('/assets/');
  if (hashed) e.respondWith(caches.open(ASSETS).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
  else e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req)));
});
