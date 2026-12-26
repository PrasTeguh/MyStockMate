import './styles.css';
import { createApp } from './app/app.js';

// Entry point: menyiapkan aplikasi dan mendaftarkan service worker saat produksi.
createApp(document.querySelector('#app'));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Service worker gagal didaftarkan:', error);
    });
  });
}
