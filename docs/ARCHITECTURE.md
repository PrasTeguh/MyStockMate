# Arsitektur MyStockMate

## Prinsip
- Satu file memiliki satu tanggung jawab utama.
- Komponen UI tidak mengakses penyimpanan secara langsung.
- Modul fitur memisahkan tampilan dari akses data.
- Fungsi umum ditempatkan di `utils` atau `services`.

## Peta folder
| Lokasi | Tanggung jawab |
| --- | --- |
| `src/main.js` | Entry point dan registrasi Service Worker |
| `src/app/` | Kerangka aplikasi dan navigasi |
| `src/components/` | Komponen UI reusable |
| `src/modules/` | Fitur bisnis per modul |
| `src/services/` | Integrasi penyimpanan/API |
| `src/utils/` | Fungsi bantu |
| `public/` | Manifest, ikon, Service Worker |
| `docs/` | Dokumentasi teknis |

## Menambah modul
1. Buat folder baru di `src/modules/nama-modul/`.
2. Pisahkan tampilan dan service data ke file berbeda.
3. Tambahkan navigasi dari `src/app/app.js`.
4. Hindari duplikasi fungsi lintas fitur.

## Catatan PWA
Service Worker menyediakan cache shell dasar. Sebelum produksi, lengkapi ikon berbagai ukuran, strategi pembaruan cache, dan pengujian offline.
