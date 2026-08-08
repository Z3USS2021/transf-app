const CACHE_NAME = 'transf-v1';
const assets = [
  './',
  './index.html',
  './styles.css',
  './complex.js',
  './calculations.js',
  './app.js',
  './manifest.json'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(assets)));
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
