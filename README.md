# MyStockMate

MyStockMate (StockMate) adalah proyek aplikasi pengelolaan persediaan rumah tangga berbasis **Progressive Web App (PWA)**. Aplikasi membantu pengguna mencatat barang, memantau jumlah stok, mengelola transaksi, mengetahui barang yang hampir habis atau kedaluwarsa, serta menyiapkan daftar belanja.

Pengembangan proyek ini mengikuti dokumen **[PRD MyStockMate.md](./PRD%20MyStockMate.md)** sebagai acuan utama kebutuhan produk, ruang lingkup fitur, teknologi, arsitektur, dan tahapan pengembangan.

## Status dan acuan proyek

- **Dokumen kebutuhan:** [PRD MyStockMate.md](./PRD%20MyStockMate.md) (versi 3.0; status dokumen tertulis: Draft — Development Specification).
- **Desain UI/UX:** [Figma StockMate](https://www.figma.com/design/H1tZg4D5ylhHbzq4TSqqg5/StockMate?node-id=0-1).
- **Ekspor aset desain:** [docs/figma-export](./docs/figma-export/).
- **Dokumentasi arsitektur:** [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).
- **Kode sumber dan riwayat perubahan:** repositori GitHub ini.

Jika terdapat perbedaan antara gambaran fitur pada desain dan ketentuan produk, ruang lingkup serta prioritas implementasi harus mengikuti PRD. Desain Figma menjadi acuan visual dan interaksi; desain tidak dengan sendirinya berarti fitur tersebut sudah termasuk MVP atau sudah diimplementasikan.

## Ruang lingkup MVP

MVP MyStockMate ditetapkan sebagai subset fitur Free Plan pada PRD v3.0. Fitur Premium dan fitur lanjutan tidak termasuk MVP awal. Rincian baseline dan keputusan terbuka tercatat di [analisis PRD](./docs/PRD_ANALYSIS.md).

## Prinsip pengembangan

Pengembangan StockMate mengikuti prinsip berikut:

- **Offline First:** fungsi inti harus tetap dapat digunakan tanpa koneksi internet.
- **Mobile First:** pengalaman utama dirancang untuk perangkat Android dan layar seluler.
- **PWA:** aplikasi dapat dipasang melalui browser yang mendukung instalasi PWA.
- **Ringan dan modular:** kode dipisahkan berdasarkan tanggung jawab dan mudah dipelihara.
- **Privasi:** data lokal dikelola dengan penyimpanan lokal; komunikasi cloud dilakukan melalui API.
- **Freemium:** pengembangan produk mencakup paket Free dan Premium sesuai ketentuan PRD.

## Teknologi

### Frontend

Teknologi utama yang ditetapkan PRD:

- HTML5
- CSS3
- Vanilla JavaScript dengan native ES Modules
- IndexedDB untuk penyimpanan data lokal
- Service Worker untuk kemampuan PWA dan dukungan offline
- Web App Manifest

**Proyek ini tidak menggunakan Vite atau proses build frontend.** Jangan menambahkan React, Next.js, Vue, Angular, Svelte, Node.js sebagai runtime aplikasi, atau framework frontend besar. Library kecil hanya digunakan bila ada alasan teknis yang jelas dan didokumentasikan.

### Backend dan infrastruktur

PRD menetapkan layanan Cloudflare sesuai kebutuhan arsitektur:

- Cloudflare Workers untuk API backend.
- Cloudflare D1 untuk basis data.
- Cloudflare R2 untuk penyimpanan berkas/gambar bila diperlukan.
- Cloudflare Queues untuk pemrosesan latar bila diperlukan.
- Cloudflare Pages atau static asset hosting Workers untuk distribusi frontend sesuai keputusan deployment.

Frontend tidak boleh mengakses basis data secara langsung. Komunikasi dengan layanan cloud dilakukan melalui API.

## Struktur dokumentasi

| Lokasi | Keterangan |
| --- | --- |
| `PRD MyStockMate.md` | Acuan kebutuhan dan arah pengembangan produk. |
| `docs/ARCHITECTURE.md` | Proposal arsitektur teknis proyek. |
| `docs/PRD_ANALYSIS.md` | Analisis kebutuhan, kandidat MVP, risiko, dan pertanyaan terbuka PRD. |
| `docs/DATABASE.md` | Blueprint konseptual database dan strategi migrasi. |
| `docs/ai-agent/` | Konteks, roadmap, task, progress, keputusan, changelog, dan laporan pengujian AI Agent. |
| `docs/figma-export/` | Aset SVG hasil ekspor desain Figma. |
| `docs/ai-agent/` | Dokumentasi konteks, roadmap, task, progres, keputusan, dan pengujian AI Development Agent sesuai struktur yang ditetapkan PRD. |

Struktur direktori dapat berkembang selama perubahan tetap modular, konsisten dengan PRD, dan didokumentasikan. Proposal arsitektur dan blueprint database pada Phase 0 harus ditinjau serta disetujui sebelum dijadikan dasar implementasi produksi.

## Menjalankan frontend statis

Frontend tanpa proses build dapat dijalankan melalui server HTTP statis lokal, misalnya ekstensi Live Server pada editor kode.

1. Buka repositori di editor.
2. Jalankan server HTTP lokal dari direktori aplikasi.
3. Buka alamat lokal yang diberikan server pada browser.

Jangan membuka `index.html` menggunakan protokol `file://`. Browser membatasi penggunaan native ES Modules dan Service Worker pada konteks tersebut.

## Publikasi GitHub Pages

Untuk pratinjau statis dari repositori:

1. Buka **Settings → Pages**.
2. Pada **Build and deployment**, pilih **Deploy from a branch**.
3. Pilih branch `main` dan folder `/(root)` jika berkas aplikasi berada di root.
4. Klik **Save** dan tunggu proses publikasi selesai.

GitHub Pages merupakan opsi publikasi/pratinjau statis repositori. Infrastruktur backend dan arsitektur produksi tetap harus mengikuti keputusan serta kebutuhan dalam PRD.

## Aturan kontribusi dan implementasi

Sebelum mengerjakan fitur:

1. Baca PRD dan dokumentasi arsitektur yang relevan.
2. Periksa struktur serta implementasi yang sudah ada.
3. Pastikan task, dependensi, dan kriteria penerimaan jelas.
4. Ikuti desain Figma yang relevan tanpa mengubah ruang lingkup produk secara sepihak.
5. Gunakan teknologi yang ditetapkan PRD.
6. Uji perubahan sesuai cakupan dan catat hasilnya.
7. Perbarui dokumentasi dan progres setelah pekerjaan selesai.

Jangan menyatakan fitur atau task selesai sebelum implementasi dan kriteria penerimaannya diverifikasi. Perubahan besar pada teknologi, arsitektur, data, atau ruang lingkup harus memiliki alasan dan dokumentasi.

## Lisensi

Informasi lisensi proyek belum ditetapkan dalam dokumen ini.
