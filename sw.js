const CACHE_NAME = 'habitflow-v2-dynamic';

// 1. App Shell: Files we KNOW we need immediately.
// We use relative paths for compatibility with various hosting/webview setups.
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  // Note: We do NOT hardcode CDN URLs here because they might redirect or change version.
  // We handle them in the 'fetch' event dynamically.
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  // Strategy: Stale-While-Revalidate / Cache-First hybrid
  // 1. Try to find in cache.
  // 2. If found, return cached version.
  // 3. IMPORTANT: If it's a CDN request (esm.sh, tailwind), we fetch from network AND cache it for next time.
  
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        // Check for valid response
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic' && networkResponse.type !== 'cors' && networkResponse.type !== 'opaque') {
          return networkResponse;
        }

        // Clone response to save to cache
        const responseToCache = networkResponse.clone();

        // Cache the fetched resource (Dynamic Caching)
        // This ensures CDN libraries are saved after the first load
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Network failed (Offline)
        // If it's a navigation request (page load), try to return index.html
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        // Otherwise, nothing we can do
      });
    })
  );
});