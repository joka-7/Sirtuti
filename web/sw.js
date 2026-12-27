// Sirtuti service worker: every file of a version is cached together, so the app opens instantly and works with
// no signal, and a page never mixes files of two versions. The Pages workflow stamps VERSION on each deploy.
const VERSION = 'sirtuti-dev';
const FILES = ['index.html', 'app.css', 'app.js', 'model.js', 'ai.js', 'ai-photo.js', 'ai-local.js', 'view3d.js', 'photos.js', 'trace.js', 'i18n.js', 'drive-config.js', 'drive-sync.js', 'vendor/sync.js', 'privacy.html', 'manifest.webmanifest',
  'vendor/docx.js', 'vendor/agent.js', 'fonts/rubik-hebrew.woff2', 'fonts/rubik-latin.woff2', 'fonts/rubik-latin-ext.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  // 'reload' skips the HTTP cache: GitHub Pages lets browsers keep files for ten minutes, which could mix versions.
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', (e) => { if (e.data === 'activate') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('sirtuti-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const page = req.mode === 'navigate' && !url.pathname.endsWith('/privacy.html') ? 'index.html' : req;
  e.respondWith(caches.open(VERSION).then((c) => c.match(page, { ignoreSearch: true })).then((hit) => hit || fetch(req)));
});
