/* NWD service worker: offline shell only; never cache private finance/auth responses. */
const SHELL_CACHE = 'nwd-offline-shell-v1'
const OFFLINE_ASSETS = ['/offline.html', '/nwd-icon.png', '/apple-touch-icon.png']

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(OFFLINE_ASSETS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('nwd-offline-shell-') && key !== SHELL_CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', event => {
  // Network-first navigation: authenticated pages and API data are NEVER cached.
  if (event.request.mode !== 'navigate') return
  event.respondWith(
    fetch(event.request).catch(async () =>
      (await caches.match('/offline.html')) || new Response('NWD est hors connexion.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }),
    ),
  )
})
