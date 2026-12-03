const CACHE = 'partituras-palco-shell-v1';
const PREFIX = 'partituras-palco-shell-';
const BASE = self.registration.scope;
const assets = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'].map(p => new URL(p, BASE).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(BASE)) return;
  const shell = url.pathname === new URL('./', BASE).pathname || url.pathname === new URL('./index.html', BASE).pathname;
  if (request.mode === 'navigate' && shell) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) {
          try { await cache.put(new URL('./index.html', BASE).href, response.clone()); } catch (_) {}
          return response;
        }
      } catch (_) {}
      return (await cache.match(new URL('./index.html', BASE).href)) || Response.error();
    })());
  } else if (assets.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
