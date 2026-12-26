# Analisis PRD MyStockMate

- Sumber: [PRD MyStockMate.md](../PRD%20MyStockMate.md)
- Versi PRD: 3.0
- Status pada dokumen sumber: Draft — Development Specification
- Tanggal analisis: 2026-12-26
- Status analisis: Selesai; keputusan produk yang belum jelas dicatat sebagai open questions.

## 1. Ringkasan produk

MyStockMate (StockMate) adalah Android-focused Progressive Web Application untuk mengelola persediaan rumah tangga. Nilai utamanya adalah membantu pengguna mengetahui barang yang tersedia, jumlah stok, barang yang hampir habis atau kedaluwarsa, serta barang yang perlu dibeli. Target utama meliputi individu, pasangan, keluarga, dan pengelola rumah tangga; target sekunder mencakup pantry kantor kecil dan komunitas.

Prinsip produk: sederhana, Offline First, Mobile First, ringan, menjaga privasi, scalable, berorientasi otomatisasi, Freemium, mudah dipelihara, dan konsisten.

## 2. Ruang lingkup MVP — baseline yang diusulkan

PRD belum memberikan satu daftar bernama “MVP”. Daftar berikut ditetapkan sebagai baseline MVP berdasarkan persetujuan pemilik produk pada 2026-12-26. MVP merupakan subset fitur Free Plan; fitur Premium dan fitur lanjutan tidak termasuk MVP awal.

| Area | Kemampuan baseline |
|---|---|
| Dashboard | Ringkasan jumlah barang, stok tersedia, low/out of stock, aktivitas terbaru, ringkasan belanja dasar |
| Inventory | CRUD barang, kategori, lokasi penyimpanan, jumlah, satuan, minimum stock, harga beli, catatan |
| Transaksi stok | Stock In, Stock Out, Adjustment dan riwayat perubahan; semua perubahan stok tercatat |
| Monitoring | NORMAL, LOW STOCK, OUT OF STOCK sesuai aturan kuantitas pada PRD |
| Shopping List | Tambah manual/dari stok rendah atau habis, jumlah beli, checklist, konversi pembelian menjadi Stock In |
| Offline | Operasi inti tanpa internet menggunakan IndexedDB |
| Backup lokal | Ekspor/backup lokal dan pemulihan sesuai format yang kelak ditetapkan |
| PWA | Instalasi, manifest, Service Worker, cache shell, responsive mobile-first |
| Tema | Light, Dark, dan preferensi tema sesuai persyaratan PRD |

Keputusan scope MVP telah disetujui. Autentikasi, onboarding, dan kebutuhan akun tetap menjadi pertanyaan tersendiri karena layar Login/Registration ada di desain, sedangkan Free Plan menyebut satu perangkat utama dan tanpa cloud sync multi-device.

## 3. Fitur Free dan Premium menurut PRD

### Free
- Dashboard dasar.
- Inventory, Stock In/Out, transaction history.
- Categories, storage locations, minimum stock, stock monitoring.
- Shopping List dan purchase price.
- Offline mode, local storage, local backup dan export.
- Batas yang diusulkan: 50 barang aktif, satu household, satu perangkat utama, tanpa cloud sync multi-device.

### Premium
- Unlimited inventory, full analytics, smart replenishment.
- Advanced expiry management.
- Family sharing, cloud backup, multi-device sync.
- Advanced dashboard, barcode scanning, advanced reports, advanced notifications.

Harga hipotesis PRD: Rp9.900/bulan dan Rp99.000/tahun. Harga, batas Free, dan rincian entitlement harus divalidasi sebelum implementasi billing.

## 4. Batasan teknis wajib

### Frontend
- HTML5, CSS3, Vanilla JavaScript dengan native ES Modules.
- IndexedDB, Service Worker, Web App Manifest.
- Tidak menggunakan React, Next.js, Vue, Angular, Svelte, Node.js sebagai runtime aplikasi, atau framework frontend besar.
- Library kecil hanya dengan alasan teknis dan dokumentasi.
- Frontend tidak mengakses database cloud secara langsung.

### Backend / Cloud
- Cloudflare Workers untuk API.
- Cloudflare D1 untuk database.
- R2 untuk gambar bila diperlukan.
- Pages atau static asset hosting Workers untuk distribusi frontend, menunggu keputusan deployment.
- Queues bila kebutuhan background processing terbukti ada.
- Validasi request di backend; konfigurasi environment tidak ditanam di source.

### Operasional
- Fungsi inti harus tetap berjalan offline.
- Sinkronisasi menggunakan antrean transaksi offline.
- Source code modular dan dapat dipelihara.
- Tidak ada layanan berbayar tanpa persetujuan.
- Perubahan teknologi utama, struktur database, dan scope harus didokumentasikan.

## 5. Aturan bisnis yang sudah eksplisit

1. Quantity = 0 → OUT OF STOCK.
2. Quantity > 0 dan <= Minimum Stock → LOW STOCK.
3. Quantity > Minimum Stock → NORMAL.
4. Setiap perubahan stok harus menghasilkan transaksi.
5. Konversi barang belanja menjadi Stock In harus menjaga konsistensi antara daftar belanja, transaksi, dan kuantitas.
6. Fitur dasar Free tidak boleh dinonaktifkan karena pembatalan Premium.
7. Entitlement Premium diverifikasi backend; frontend hanya membaca status akses yang sudah diverifikasi.

## 6. Risiko teknis awal

| Risiko | Dampak | Mitigasi awal |
|---|---|---|
| Perubahan stok offline di beberapa perangkat | Konflik kuantitas dan transaksi ganda | Identitas operasi unik, idempotency, aturan konflik eksplisit, audit transaksi |
| Batas kemampuan PWA/background di Android | Sinkronisasi/notifikasi tidak selalu berjalan di latar | Jangan menjanjikan background execution; sinkronkan saat aplikasi aktif dan uji perangkat nyata |
| Model household dan akun belum tegas | Perubahan skema dan otorisasi | Putuskan ownership data dan lifecycle akun sebelum API/auth |
| Item dengan batch/kedaluwarsa | Satu item dapat memiliki beberapa tanggal kedaluwarsa | Tentukan apakah expiry per item atau per batch; PRD menyebut batch sebagai pengembangan lanjutan |
| Harga dan batas Premium masih hipotesis | Perubahan entitlement/billing | Pisahkan konfigurasi produk dari kode dan validasi bisnis lebih dulu |
| Pilihan hosting belum final | Perbedaan base path, routing, dan API origin | Putuskan target deployment sebelum konfigurasi produksi |
| Backup dan restore | Kehilangan/duplikasi data | Format versioned, validasi file, transaksi restore atomik dan pengujian |

## 7. Requirement yang belum jelas / keputusan yang dibutuhkan

| ID | Pertanyaan | Mengapa penting | Rekomendasi awal |
|---|---|---|---|
| Q-001 | Apakah MVP secara resmi sama dengan subset Free Plan? | Menentukan prioritas Phase 1–3 | DISETUJUI: MVP adalah subset fitur Free Plan; Premium dan fitur lanjutan di luar MVP awal. |
| Q-002 | Apakah pengguna harus login untuk memakai fitur lokal? | Mempengaruhi onboarding dan model data | DISETUJUI: Guest Mode tanpa login; data tersimpan lokal. Login hanya untuk layanan cloud. |
| Q-003 | Bagaimana household lokal Guest menjadi household cloud setelah login dan bagaimana relasi akun-Household? | Mempengaruhi ownership, migrasi, dan otorisasi | DISETUJUI: ADR-010 menetapkan pilihan import Guest atau mulai cloud kosong; ADR-011 menetapkan relasi akun-Household many-to-many; ADR-012 menetapkan role Owner, Member, dan Viewer. Konflik import dan detail entitlement/batas keanggotaan masih perlu dirancang. |
| Q-004 | Apakah stok kedaluwarsa dicatat per item atau batch? | Menentukan entity dan UI | MVP per item; batch sebagai perluasan, sesuai catatan PRD |
| Q-005 | Apakah semua jenis transaksi boleh mengubah stok? | Menentukan aturan domain | Definisikan efek kuantitas tiap jenis transaksi dan validasi stok negatif |
| Q-006 | Apa aturan konflik sinkronisasi? | Risiko kehilangan data | Transaksi append-only, operasi idempotent; kebijakan rekonsiliasi kuantitas harus disepakati |
| Q-007 | Bagaimana unit dan konversi satuan bekerja? | Menghindari penjumlahan unit yang tidak kompatibel | Simpan kuantitas dan unit; jangan konversi otomatis tanpa aturan |
| Q-008 | Apakah gambar item wajib tersedia offline? | Mempengaruhi cache dan storage | Metadata offline; gambar lokal opsional dengan batas ukuran |
| Q-009 | Hosting frontend produksi: Pages atau Workers static assets? | Memengaruhi deployment dan origin API | Evaluasi biaya, routing, dan kesederhanaan sebelum implementasi |
| Q-010 | Apakah harga/batas Free pada PRD sudah disetujui? | Billing dan paywall | Tetap konfigurasi sementara sampai validasi bisnis |
| Q-011 | Berapa lama masa retensi transaksi dan backup? | Privasi, storage, dan compliance | Tentukan sebelum rilis |
| Q-012 | Apakah target pasar global memerlukan multi-currency/multi-locale sejak MVP? | Format harga/tanggal dan UX | Gunakan locale-aware formatting; cakupan mata uang perlu keputusan |

## 8. Prioritas keputusan

**Harus diputuskan sebelum Phase 1/2 mengunci desain dan struktur:**
- ~~Scope MVP (Q-001).~~ (sudah diputuskan: subset Free Plan).
- ~~Model relasi akun-Household (Q-003).~~ Disetujui melalui ADR-011: relasi many-to-many; batas pembuatan Household mengikuti paket.
- Expiry per item atau batch pada MVP (Q-004).
- Definisi transaksi dan aturan stok negatif (Q-005).
- Satuan dan konversi (Q-007).

**Dapat diputuskan sebelum modul terkait:**
- Konflik sync (Q-006) sebelum Phase 6.
- Strategi gambar (Q-008) sebelum upload/storage.
- Hosting produksi (Q-009) sebelum deployment backend.
- Harga/batas Premium (Q-010) sebelum Phase 7.
- Retensi data (Q-011) sebelum produksi.
- Multi-locale (Q-012) sebelum perluasan global.

## 9. Keputusan scope MVP yang disetujui

MVP MyStockMate adalah subset fitur Free Plan pada PRD v3.0. Fitur Premium dan fitur lanjutan tidak termasuk MVP awal. Rincian fitur MVP yang diturunkan pada Bagian 2 menjadi baseline scope untuk desain dan implementasi, dengan catatan bahwa keputusan teknis lain (akun/guest, household, expiry, transaksi, dan satuan) tetap harus diselesaikan.

## 10. Keputusan Guest Mode yang disetujui

Pada 2026-12-27, pemilik produk menyetujui penggunaan tanpa login terlebih dahulu (Guest Mode). Pengguna dapat menjalankan fitur MVP dengan data disimpan lokal di perangkat melalui IndexedDB. Login hanya diwajibkan ketika pengguna memilih layanan cloud. Guest Mode tidak berarti data otomatis tersinkron atau tercadangkan ke cloud. Saat login pertama kali pada perangkat yang memiliki data Guest, pengguna memilih (1) memindahkan/mengimpor data lokal ke household cloud atau (2) memulai dengan data cloud kosong. Tidak ada penggabungan otomatis. Jika pengguna memilih data cloud kosong, data Guest tetap tersimpan lokal dan tidak ikut diunggah. Jika memilih migrasi, data lokal tidak dihapus sampai impor terverifikasi berhasil dan pengguna mengonfirmasi hasilnya. Detail validasi, rollback, konflik, dan perilaku saat household cloud sudah berisi data harus ditetapkan pada desain teknis.

Implikasi MVP: aplikasi harus dapat membuat dan menggunakan identitas instalasi/ruang data lokal tanpa user ID cloud. Model akun cloud dan household cloud tidak boleh menjadi prasyarat untuk CRUD inventaris lokal.

## 11. Keputusan model Household yang disetujui

Pada 2026-12-27, pemilik produk menyetujui model many-to-many untuk akun dan Household (ADR-011): satu akun dapat menjadi anggota beberapa Household, dan satu Household dapat memiliki beberapa anggota. Batas jumlah Household yang dapat dibuat/dimiliki dibedakan menurut paket; rekomendasi awal adalah Free maksimal satu Household dan Premium lebih dari satu. Batas pembuatan/ownership tidak otomatis membatasi jumlah Household yang dapat diikuti melalui undangan. Data inventaris dan aktivitas tetap terisolasi per Household. ADR-012 menetapkan tiga role: Owner (kendali penuh dan mengelola anggota/role), Member (mengelola data operasional tanpa menghapus inventaris atau mengelola anggota), dan Viewer (read-only). Role yang sama berlaku pada Free dan Premium; entitlement paket dikelola terpisah. Hanya Owner yang dapat mengundang/menghapus anggota dan mengubah role. Setiap Household cloud harus memiliki minimal satu Owner; ownership harus dialihkan sebelum Owner keluar. Backend wajib menegakkan permission, dan transaksi stok cloud mencatat aktor. Konflik import ke Household yang sudah berisi data, entitlement, serta batas keanggotaan masih perlu diputuskan sebelum implementasi terkait.

## 12. Keputusan role dan permission Household

Pada 2026-12-27, pemilik produk menyetujui ADR-012: model akses Household dirampingkan menjadi tiga role — Owner, Member, dan Viewer — untuk Free maupun Premium. Owner memiliki kendali penuh termasuk pengelolaan anggota, role, pengaturan, dan penghapusan/transfer Household. Member dapat mengelola inventaris dan aktivitas stok serta Shopping List, tetapi tidak dapat menghapus inventaris atau mengelola anggota/pengaturan. Viewer hanya dapat membaca inventaris, status stok, Shopping List, dan riwayat transaksi. Tidak ada role Admin pada MVP. Permission harus diperiksa di backend; setiap Household cloud memiliki minimal satu Owner dan transaksi stok mencatat aktornya.

## 13. Kriteria selesai TASK-001

- [x] Kebutuhan produk dirangkum.
- [x] Kandidat MVP diidentifikasi dan dibedakan dari scope final.
- [x] Free dan Premium dipetakan.
- [x] Batasan teknis dicatat.
- [x] Requirement ambigu, risiko, dan dependensi dicatat.

TASK-001 selesai sebagai analisis. Persetujuan atas keputusan produk terbuka tetap diperlukan sebelum keputusan tersebut menjadi requirement final.
