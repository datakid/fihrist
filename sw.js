'use strict';
var VERSION = 'fihrist-shell-d4348ef5d6';
var SHELL = ['index.html', 'manifest.webmanifest', 'css/tokens.css', 'css/app.css', 'css/stage.css', 'css/feel.css', 'js/data.js', 'js/core.js', 'js/glyphs.js', 'js/strings.js', 'js/motion.js', 'js/app.js', 'js/spine.js', 'js/palette.js', 'js/menu.js', 'js/ui.js', 'js/qr.js', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-180.png', 'js/xlsx.js', 'js/mine-core.js', 'js/mine-ui.js', 'templates/fihrist-links-template.xlsx', 'templates/fihrist-links-template.csv', 'fonts/amiri-ar-400.woff2', 'fonts/amiri-la-400.woff2', 'fonts/readex-ar.woff2', 'fonts/readex-la.woff2', 'fonts/plex-mono-400.woff2', 'icons/tools/adad.svg', 'icons/tools/basic-cover.svg', 'icons/tools/bayan.svg', 'icons/tools/bitshelf.svg', 'icons/tools/criteria-builder--meridian.svg', 'icons/tools/criteria-builder--rubric.svg', 'icons/tools/criteria-builder--waymark.svg', 'icons/tools/dafter--alt.svg', 'icons/tools/dafter--main.svg', 'icons/tools/draw.svg', 'icons/tools/drug-list--alt.svg', 'icons/tools/drug-list--free.svg', 'icons/tools/drug-list--full.svg', 'icons/tools/entity-tracker--alt.svg', 'icons/tools/entity-tracker--main.svg', 'icons/tools/font-maker--lite.svg', 'icons/tools/font-maker--main.svg', 'icons/tools/gitlift--gitlift.svg', 'icons/tools/gitlift--gitpush.svg', 'icons/tools/gitlink.svg', 'icons/tools/harvest-studio.svg', 'icons/tools/id-dates--contacts.svg', 'icons/tools/id-dates--id.svg', 'icons/tools/index-builder.svg', 'icons/tools/lawha.svg', 'icons/tools/ledger-form--alt.svg', 'icons/tools/ledger-form--folio.svg', 'icons/tools/ledger-form--main.svg', 'icons/tools/letters.svg', 'icons/tools/masar.svg', 'icons/tools/mishwar--lite.svg', 'icons/tools/mishwar--main.svg', 'icons/tools/one-api.svg', 'icons/tools/paid-calculator--alt.svg', 'icons/tools/paid-calculator--main.svg', 'icons/tools/parser--alt.svg', 'icons/tools/parser--main.svg', 'icons/tools/pattern-recognition--alt.svg', 'icons/tools/pattern-recognition--lens.svg', 'icons/tools/pattern-recognition--lite.svg', 'icons/tools/pillbug--bugvert.svg', 'icons/tools/pillbug--pillbug.svg', 'icons/tools/plan-maker--alt.svg', 'icons/tools/plan-maker--full.svg', 'icons/tools/platen.svg', 'icons/tools/power-query-manager--desktop.svg', 'icons/tools/power-query-manager--main.svg', 'icons/tools/power-query-manager--seam.svg', 'icons/tools/prep--duckbench.svg', 'icons/tools/prep--floe.svg', 'icons/tools/prep--prep.svg', 'icons/tools/protocols.svg', 'icons/tools/qisma-mizan--mizan.svg', 'icons/tools/qisma-mizan--qisma.svg', 'icons/tools/randomizer--full.svg', 'icons/tools/randomizer--lite.svg', 'icons/tools/reaction-time--full.svg', 'icons/tools/reaction-time--lite.svg', 'icons/tools/roi--express.svg', 'icons/tools/roi--full.svg', 'icons/tools/roi--lite.svg', 'icons/tools/solver--alt.svg', 'icons/tools/solver--main.svg', 'icons/tools/store.svg', 'icons/tools/survival-mirror.svg', 'icons/tools/tacit.svg', 'icons/tools/text-tools--text.svg', 'icons/tools/text-tools--weft.svg', 'icons/tools/thread.svg', 'icons/tools/to-do.svg', 'icons/tools/typing-practice.svg', 'icons/tools/vercraft.svg', 'icons/tools/workspace.svg', 'icons/tools/zombiedash.svg'];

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
