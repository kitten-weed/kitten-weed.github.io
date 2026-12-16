/*
 * RATRNG offline shell.
 * Cache policy: documents are network-first so new builds load after deploy;
 * versioned static assets are cache-first. Bump CACHE whenever any listed asset
 * (including ./rat-palettes.js, ./rat-rng-main.js and ../shared/rat-character.js,
 * rat-doll.js or rat-unlock-*.js) changes, so installed clients drop the old cache on activate.
 * Keep ASSETS in sync with the scripts/styles the page actually loads.
 */
const CACHE = 'ratrng-v6.1.0';
const ASSETS = [
  './', './index.html', './rat-style.css', './rat-v3-world.js', './rat-rng-main.js',
  './rat-palettes.js', './rat-data.js', './rat-sim.js', './rat-ui-tty.js',
  '../shared/vendor/three-r128/three.min.js', './icon-512.png', './manifest.webmanifest',
  '../shared/rat-character.js', '../shared/rat-doll.js',
  '../shared/rat-unlocks.js'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isDoc = e.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/ratrng/');
  if (isDoc) {
    // Network-first for the app shell so new builds load right after a deploy.
    e.respondWith(fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() => caches.match('./index.html'))));
});
