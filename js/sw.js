/* Recall service worker — offline app shell, stale-while-revalidate assets,
 * network-first API with cache fallback, offline page, update flow.
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
'use strict';

var VERSION = 'v9';
var SHELL_CACHE = 'recall-shell-' + VERSION;
var ASSET_CACHE = 'recall-assets-' + VERSION;
var API_CACHE = 'recall-api-' + VERSION;
var KEEP = [SHELL_CACHE, ASSET_CACHE, API_CACHE];

/* All paths are resolved against the app root, not against /asset/ (the
 * location of this script). */
var APP_ROOT = new URL('../', self.location).href;
var APP_PATH = new URL(APP_ROOT).pathname;
var SHELL = [
  APP_ROOT,
  APP_ROOT + 'asset/manifest.webmanifest',
  APP_ROOT + 'asset/icon-192.png',
  APP_ROOT + 'asset/icon-512.png'
];
/* GET endpoints that are safe to serve from cache when the network is gone. */
var API_CACHEABLE = /\/api\/(decks(\/\d+(\/(cards|stats|shares))?)?|stats|settings)$/;
var API_TIMEOUT = 5000;

function isAppAsset(url) {
  return /\/(custom_apps|apps)\/recall\/(js|css|img|l10n)\//.test(url.pathname) ||
    url.pathname.indexOf(APP_PATH + 'asset/') === 0;
}

function offlinePage() {
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Recall · offline</title>' +
    '<body style="margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;background:#0f172a;color:#e2e8f0;text-align:center;padding:24px">' +
    '<main style="max-width:26em"><div style="font-size:64px">📴</div>' +
    '<h1 style="margin:.2em 0;color:#2dd4bf">Recall</h1>' +
    '<p id="m1">Keine Verbindung zum Server · No connection · Nessuna connessione</p>' +
    '<p style="color:#94a3b8">Antworten, die du offline gibst, werden auf diesem Gerät gespeichert und später synchronisiert. Answers given offline are saved on this device and synced later.</p>' +
    '<button onclick="location.reload()" style="margin-top:12px;padding:12px 22px;border:0;border-radius:12px;background:#0d9488;color:#fff;font:inherit;font-weight:700">↻ Neu laden / Reload / Ricarica</button>' +
    '<script>(function(){var n=0;function r(){location.reload();}addEventListener("online",r);' +
    'var t=setInterval(function(){n++;if(navigator.onLine){fetch(location.href,{cache:"no-store"}).then(function(x){if(x&&x.status<500){r();}}).catch(function(){});}if(n>40){clearInterval(t);}},3000);})();<\/script>' +
    '</main></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

function put(cacheName, request, response) {
  if (!response || !response.ok || response.type === 'opaque') { return; }
  var copy = response.clone();
  caches.open(cacheName).then(function (cache) { cache.put(request, copy); }).catch(function () { /* quota */ });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return Promise.all(SHELL.map(function (url) {
        return cache.add(url).catch(function () { /* one missing asset must not block install */ });
      }));
    }).then(function () {
      /* Always take over at once: a page that failed to load can never show an "update" prompt. */
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('recall-') === 0 && KEEP.indexOf(k) < 0; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function networkFirst(request, cacheName, timeoutMs) {
  return new Promise(function (resolve) {
    var settled = false;
    var timer = null;
    function fallback() {
      return caches.open(cacheName).then(function (cache) { return cache.match(request); });
    }
    function done(res) { if (!settled) { settled = true; clearTimeout(timer); resolve(res); } }
    timer = setTimeout(function () {
      fallback().then(function (hit) { if (hit) { done(markCached(hit)); } });
    }, timeoutMs);
    fetch(request).then(function (response) {
      put(cacheName, request, response);
      done(response);
    }).catch(function () {
      fallback().then(function (hit) {
        done(hit ? markCached(hit) : new Response(JSON.stringify({ error: 'offline' }), {
          status: 503, headers: { 'Content-Type': 'application/json' }
        }));
      });
    });
  });
}

function markCached(response) {
  var headers = new Headers(response.headers);
  headers.set('X-Recall-Cache', 'hit');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: headers });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') { return; }
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) { return; }

  /* API: network first (fresh when online), cached copy for read-only endpoints when offline. */
  if (url.pathname.indexOf(APP_PATH + 'api/') === 0 || url.pathname.indexOf('/apps/recall/api/') !== -1) {
    /* Online: never touch API calls (iOS Safari can fail or time out inside a service worker). Offline: cached copy. */
    if (!API_CACHEABLE.test(url.pathname)) { return; }
    if (self.navigator && self.navigator.onLine !== false) { return; }
    event.respondWith(caches.open(API_CACHE).then(function (cache) { return cache.match(request); }).then(function (hit) {
      return hit ? markCached(hit) : new Response(JSON.stringify({ error: 'offline' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
    }));
    return;
  }

  /* App assets: the browser loads them itself while online (versioned URLs); cache only answers offline. */
  if (isAppAsset(url) && self.navigator && self.navigator.onLine !== false) { return; }
  if (isAppAsset(url)) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(function (cache) {
        return cache.match(request).then(function (hit) {
          var network = fetch(request).then(function (response) {
            put(ASSET_CACHE, request, response);
            return response;
          }).catch(function () { return hit || Response.error(); });
          return hit || network;
        });
      })
    );
    return;
  }

  /* Navigation to the app: network first. Only a real network failure (twice) shows the cached shell / offline page. */
  if (request.mode === 'navigate' && url.pathname.indexOf(APP_PATH) === 0) {
    /* Online: let the browser navigate natively (login redirects, errors, everything just works).
     * Only when the device reports being offline do we serve the cached shell or the offline page. */
    if (self.navigator && self.navigator.onLine === false) {
      event.respondWith(caches.open(SHELL_CACHE).then(function (cache) { return cache.match(APP_ROOT); })
        .then(function (hit) { return hit || offlinePage(); }));
    }
  }
});

function navigate(request) {
  return fetch(request).then(function (response) {
    put(SHELL_CACHE, APP_ROOT, response);
    return response;
  }).catch(function () {
    /* Some browsers reject a manual-redirect navigation fetch: retry plainly and hand redirects back as redirects. */
    return fetch(request.url, { credentials: 'include', cache: 'no-store' }).then(function (response) {
      if (response.redirected) { return Response.redirect(response.url, 302); }
      put(SHELL_CACHE, APP_ROOT, response);
      return response;
    });
  }).catch(function () {
    return caches.open(SHELL_CACHE).then(function (cache) { return cache.match(APP_ROOT); })
      .then(function (hit) { return hit || offlinePage(); });
  });
}

/* Messages from the page: skipWaiting, precache (offline decks), status, clear. */
self.addEventListener('message', function (event) {
  var data = event.data;
  var port = event.ports && event.ports[0];
  var reply = function (payload) {
    if (port) { port.postMessage(payload); }
    else if (event.source && event.source.postMessage) { event.source.postMessage(payload); }
  };
  if (data === 'skipWaiting' || (data && data.type === 'skipWaiting')) { self.skipWaiting(); return; }
  if (!data || typeof data !== 'object') { return; }

  if (data.type === 'precache') {
    var urls = (data.urls || []).filter(function (u) { return typeof u === 'string'; });
    event.waitUntil(caches.open(API_CACHE).then(function (cache) {
      var ok = 0;
      return Promise.all(urls.map(function (u) {
        return fetch(u, { credentials: 'same-origin', headers: { 'OCS-APIRequest': 'true' } }).then(function (res) {
          if (res.ok) { ok++; return cache.put(u, res); }
        }).catch(function () { /* skip */ });
      })).then(function () { reply({ type: 'precache', ok: ok, total: urls.length }); });
    }));
    return;
  }
  if (data.type === 'status') {
    event.waitUntil(caches.open(API_CACHE).then(function (cache) { return cache.keys(); }).then(function (keys) {
      var decks = 0;
      var cards = 0;
      keys.forEach(function (r) {
        var p = new URL(r.url).pathname;
        if (/\/api\/decks$/.test(p)) { decks = 1; }
        if (/\/api\/decks\/\d+\/cards$/.test(p)) { cards++; }
      });
      reply({ type: 'status', version: VERSION, decksListed: decks, decksOffline: cards, entries: keys.length });
    }));
    return;
  }
  if (data.type === 'clear') {
    event.waitUntil(caches.delete(API_CACHE).then(function () { reply({ type: 'clear', ok: true }); }));
  }
});
