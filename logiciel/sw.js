/* Service worker : met tous les fichiers de l'appli en cache pour l'usage hors ligne.
   Changer VERSION à chaque mise à jour des fichiers. */
const VERSION = 'planchers-ba-v10-enveloppe-exacte';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './css/print.css',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './js/core/gb.js', './js/core/rc.js', './js/types/ribbed1.js', './js/notes/ribbed1_note.js',
  './js/optimizer.js', './js/worker.js', './js/i18n.js', './js/note.js', './js/charts.js',
  './lib/three.min.js', './lib/OrbitControls.js', './js/scene3d.js', './js/texts3d.js', './js/drawings.js', './js/app.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache en secours hors ligne
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(resp => {
      const copy = resp.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return resp;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
