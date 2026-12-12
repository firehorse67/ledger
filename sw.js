const CACHE_NAME = 'ledger-shell-v9';
// Everything Ledger needs is served from its own folder (see vendor/), so the
// shell, both libraries, the fonts and the English OCR data are cached up
// front. The pdf.js data files, and the one OCR engine build this browser
// picks (of three, about 4 MB each), are cached the first time they load.
const ASSETS = [
  './',
  './site.webmanifest',
  './analytics.js',
  './favicon.ico',
  './favicon-16x16.png',
  './favicon-32x32.png',
  './apple-touch-icon.png',
  './android-chrome-192x192.png',
  './android-chrome-512x512.png',
  './vendor/fonts-5.3.1/fonts.css',
  './vendor/fonts-5.3.1/inter-latin-400-normal.woff2',
  './vendor/fonts-5.3.1/inter-latin-500-normal.woff2',
  './vendor/fonts-5.3.1/inter-latin-600-normal.woff2',
  './vendor/fonts-5.3.1/inter-latin-700-normal.woff2',
  './vendor/fonts-5.3.1/jetbrains-mono-latin-400-normal.woff2',
  './vendor/fonts-5.3.1/jetbrains-mono-latin-500-normal.woff2',
  './vendor/pdfjs-6.5.438/pdf.min.mjs',
  './vendor/pdfjs-6.5.438/pdf.worker.min.mjs',
  './vendor/tesseract.js-7.0.0/tesseract.min.js',
  './vendor/tesseract.js-7.0.0/worker.min.js',
  './vendor/tessdata-eng-4.0.0_best_int/eng.traineddata.gz'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        ASSETS.map((url) => {
          return cache.add(url).catch((err) => console.warn(`Failed to cache asset: ${url}`, err));
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Leave other hosts alone (Tag Manager and Analytics on the hosted copy).
  if (new URL(e.request.url).origin !== location.origin) return;

  // Navigations go network-first for immediate update visibility, falling back to cache
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, responseToCache));
          }
          return networkResponse;
        })
        .catch(() => caches.match(e.request).then((cached) => cached || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Stale-while-revalidate for cached assets
        fetch(e.request)
          .then((networkResponse) => {
            if (networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(e.request, networkResponse));
            }
          })
          .catch(() => {/* Ignore network errors when offline */});
        return cachedResponse;
      }

      return fetch(e.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }
        // Only Ledger's own files are cached
        const url = new URL(e.request.url);
        if (url.origin === location.origin) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, responseToCache));
        }
        return networkResponse;
      });
    })
  );
});
