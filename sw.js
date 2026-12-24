'use strict';
var VERSION = 'fihrist-shell-b1e723dcb5';
var SHELL = ['index.html', 'manifest.webmanifest', 'css/tokens.css', 'css/app.css', 'css/stage.css', 'css/feel.css', 'js/data.js', 'js/core.js', 'js/glyphs.js', 'js/strings.js', 'js/motion.js', 'js/app.js', 'js/spine.js', 'js/palette.js', 'js/menu.js', 'js/ui.js', 'js/qr.js', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-180.png', 'js/xlsx.js', 'js/mine-core.js', 'js/mine-ui.js', 'templates/fihrist-links-template.xlsx', 'templates/fihrist-links-template.csv', 'fonts/amiri-ar-400.woff2', 'fonts/amiri-la-400.woff2', 'fonts/readex-ar.woff2', 'fonts/readex-la.woff2', 'fonts/plex-mono-400.woff2'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (cache) {
    return cache.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }));
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k === 'fihrist-fonts' || (k.indexOf('fihrist-shell-') === 0 && k !== VERSION); }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function shell(req) {
  var key = req.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : req;
  return caches.open(VERSION).then(function (cache) {
    return cache.match(key, { ignoreSearch: true }).then(function (hit) { return hit || fetch(req); });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\.json$/.test(url.pathname)) return;
  e.respondWith(shell(req));
});
