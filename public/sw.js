// Princess Rahma service worker.
// Safety rules: it stores only public static files and one offline page. It never stores pages,
// account or admin screens, sign-in pages or any data replies, so private information is never kept on the device.
const VERSION = 'princess-rahma-v3';
const STATIC = `${VERSION}-static`;
const PRECACHE = ['/offline.html', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];
// The same private areas, in every language (/account, /ar/account, /fr/account ...).
const NEVER = [/^\/(?:(?:ar|fr)\/)?(?:admin|account|api|auth|login|cart|checkout)(?:\/|$)/];

self.addEventListener('install', event => event.waitUntil(caches.open(STATIC).then(c => c.addAll(PRECACHE))));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (NEVER.some(rule => rule.test(url.pathname))) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
    return;
  }
  if (url.pathname.startsWith('/_next/static/') || /\.(?:png|svg|ico|webp|woff2)$/.test(url.pathname)) {
    event.respondWith(caches.match(request).then(hit => hit || fetch(request).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(STATIC).then(c => c.put(request, copy)); }
      return res;
    })));
  }
});
