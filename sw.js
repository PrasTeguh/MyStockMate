// Nama cache dinaikkan saat aset inti berubah agar klien menerima versi terbaru.
const CACHE_NAME = 'mystockmate-shell-v2';

// Scope otomatis mengikuti lokasi repository, termasuk /MyStockMate/ di GitHub Pages.
const APP_BASE = new URL('./', self.registration.scope);
const APP_SHELL = [
  new URL('./', APP_BASE).href,
  new URL('./index.html', APP_BASE).href,
  new URL('./manifest.webmanifest', APP_BASE).href,
  new URL('./src/styles.css', APP_BASE).href,
  new URL('./src/main.js', APP_BASE).href,
  new URL('./assets/icons/icon.svg', APP_BASE).href
];

// Install: simpan kerangka aplikasi agar halaman dasar tersedia saat offline.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

// Activate: bersihkan cache versi lama setelah versi baru aktif.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('mystockmate-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

// Fetch: cache-first untuk aset dari scope aplikasi, jaringan sebagai fallback.
self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);
  if (event.request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }))
  );
});
