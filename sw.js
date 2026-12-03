// Service worker: makes Natya Mitra installable and lets it start without internet
// after the first successful class (the app, tracking library and models are cached).
const VERSION = 'natya-v2';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/main.js', 'js/config.js', 'js/poses.js', 'js/rhythm.js', 'js/demo_poses.js', 'js/demo.js',
  'js/audio.js', 'js/teacher.js', 'js/ui.js', 'js/lessons.js', 'js/session.js', 'js/storage.js',
  'js/report.js', 'js/vision.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-48.png',
  'images/hero.jpg', 'images/avatar.png',
];
// Versioned, never-changing files from other sites: serve from cache first.
const STATIC_HOSTS = ['cdn.jsdelivr.net', 'storage.googleapis.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'natya-static').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (STATIC_HOSTS.includes(url.hostname)) {               // library + models: cache first
    e.respondWith(caches.open('natya-static').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  if (url.origin === self.location.origin) {                 // the app itself: network first, so updates arrive
    e.respondWith(fetch(req).then(res => {
      if (res.ok) caches.open(VERSION).then(c => c.put(req, res.clone()));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  }
});
