import { createApp } from './app/app.js';

// Entry point native ES Modules: browser memuat file JavaScript secara langsung.
createApp(document.querySelector('#app'));

// URL dihitung dari lokasi file ini agar Service Worker tetap benar di GitHub Pages.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const serviceWorkerUrl = new URL('../sw.js', import.meta.url);
    navigator.serviceWorker.register(serviceWorkerUrl).catch((error) => {
      console.error('Service worker gagal didaftarkan:', error);
    });
  });
}
