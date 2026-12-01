/* Recall service worker — app shell cache, network-first for API calls.
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
'use strict';

var VERSION = 'recall-v1';
/* All paths are resolved against the app root, not against /asset/ (the
 * location of this script), otherwise they would become /asset/asset/... */
var APP_ROOT = new URL('../', self.location).href;
var SHELL = [
  APP_ROOT,
  APP_ROOT + 'asset/manifest.webmanifest',
  APP_ROOT + 'asset/icon-192.png',
  APP_ROOT + 'asset/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return Promise.all(SHELL.map(function (url) {
        return cache.add(url).catch(function () { /* one missing asset must not block install */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') { return; }
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) { return; }

  // API: always fresh, never cached.
  if (url.pathname.indexOf('/apps/recall/api/') !== -1) { return; }

  // Static app assets: cache first, refresh in background.
  if (url.pathname.indexOf('/apps/recall/') !== -1 &&
      (/\.(css|js|png|svg|webmanifest)$/.test(url.pathname) || url.pathname.indexOf('/asset/') !== -1)) {
    event.respondWith(
      caches.match(request).then(function (hit) {
        var network = fetch(request).then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(VERSION).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        }).catch(function () { return hit; });
        return hit || network;
      })
    );
    return;
  }

  // Navigation: network first, cached shell as offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(VERSION).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (hit) {
          return hit || caches.match(APP_ROOT);
        }).then(function (hit) {
          return hit || new Response(
            '<!doctype html><meta charset="utf-8"><title>Recall</title>' +
            '<body style="font:15px system-ui;margin:12vh auto;max-width:34em;padding:0 1.5em;color:#334155">' +
            '<h1 style="color:#0d9488">Recall</h1><p>You are offline. Open Recall again when the connection is back: ' +
            'answers given offline are kept on this device and synced automatically.</p></body>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        });
      })
    );
  }
});

self.addEventListener('message', function (event) {
  if (event.data === 'skipWaiting') { self.skipWaiting(); }
});
