# Arsitektur MyStockMate

## Prinsip
- Satu file memiliki satu tanggung jawab utama.
- Komponen UI tidak mengakses penyimpanan secara langsung.
- Modul fitur memisahkan tampilan dari akses data.
- Fungsi umum ditempatkan di `utils` atau `services`.
- Browser memuat JavaScript menggunakan native ES Modules; tidak ada bundler atau proses build.

## Peta folder
| Lokasi | Tanggung jawab |
| --- | --- |
| `index.html` | Dokumen utama dan referensi aset |
| `src/main.js` | Entry point dan registrasi Service Worker |
| `src/styles.css` | Gaya global aplikasi |
| `src/app/` | Kerangka aplikasi dan navigasi |
| `src/components/` | Komponen UI reusable |
| `src/modules/` | Fitur bisnis per modul |
| `src/services/` | Integrasi penyimpanan/API |
| `src/utils/` | Fungsi bantu |
| `assets/` | Ikon dan aset statis |
| `manifest.webmanifest` | Metadata instalasi PWA |
| `sw.js` | Cache dan dukungan offline |
| `docs/` | Dokumentasi teknis |

## Menambah modul
1. Buat folder baru di `src/modules/nama-modul/`.
2. Pisahkan tampilan dan service data ke file berbeda.
3. Tambahkan impor dan navigasi dari `src/app/app.js`.
4. Hindari duplikasi fungsi lintas fitur.

## Catatan PWA
Service Worker menggunakan scope repository sehingga kompatibel dengan GitHub Pages pada URL subfolder. Cache shell dasar tersedia; sebelum produksi, lengkapi ikon berbagai ukuran, strategi pembaruan cache, dan pengujian offline.
