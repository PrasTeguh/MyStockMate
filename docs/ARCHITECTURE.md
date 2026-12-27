# Arsitektur MyStockMate

- Versi dokumen: 0.1 (proposal Phase 0)
- Sumber kebutuhan: [PRD MyStockMate.md](../PRD%20MyStockMate.md) v3.0
- Status: Proposal teknis; menunggu persetujuan keputusan terbuka.

## 1. Prinsip arsitektur

- Offline First dan Mobile First.
- Frontend dan backend dipisahkan.
- UI tidak mengakses database secara langsung.
- Data lokal disimpan melalui IndexedDB.
- Semua komunikasi cloud melalui API.
- Perubahan stok menghasilkan transaksi yang dapat diaudit.
- Modul terpisah berdasarkan domain dan tanggung jawab.
- Gunakan teknologi yang ditetapkan PRD; tanpa bundler dan framework frontend besar.
- Operasi cloud harus aman diulang (idempotent) dan memvalidasi otorisasi di server.

## 2. Gambaran sistem

```text
Android Browser / Installed PWA
  ├─ UI & Feature Modules (Vanilla JS ES Modules)
  ├─ Domain / Application Services
  ├─ Local Data Layer (IndexedDB)
  ├─ Sync Outbox (pending operations)
  └─ Service Worker (app shell, static assets)
                 │ HTTPS API (when online)
                 ▼
        Cloudflare Workers API
          ├─ Authentication & Authorization
          ├─ Domain Services / Validation
          ├─ Sync & Idempotency
          ├─ Cloudflare D1 (relational data)
          ├─ Cloudflare R2 (optional images/backups)
          └─ Cloudflare Queues (optional background jobs)
```

Diagram ini adalah target konseptual, bukan bukti bahwa backend sudah tersedia.

## 3. Frontend architecture

Stack wajib:
- HTML5 dan CSS3.
- Vanilla JavaScript native ES Modules.
- IndexedDB untuk data aplikasi lokal.
- Service Worker untuk app shell/cache dan dukungan offline.
- Web App Manifest untuk instalasi PWA.

Peta struktur saat ini:
| Lokasi | Tanggung jawab |
|---|---|
| `index.html` | Dokumen aplikasi |
| `src/main.js` | Entry point dan bootstrap |
| `src/app/` | Shell aplikasi, navigasi, lifecycle UI |
| `src/components/` | Komponen UI reusable |
| `src/modules/` | Modul domain/fitur |
| `src/services/` | Adaptor penyimpanan lokal dan API |
| `src/utils/` | Fungsi murni dan helper |
| `src/styles.css` | Gaya global dan token |
| `manifest.webmanifest` | Metadata PWA |
| `sw.js` | Cache app shell dan asset statis |

Aturan dependency:
1. Komponen UI menerima data dan callback; tidak membuka IndexedDB secara langsung.
2. Modul fitur memanggil service/domain layer.
3. Service lokal mengisolasi detail IndexedDB.
4. API client menjadi satu-satunya jalur komunikasi ke Workers.
5. Utility tidak bergantung pada modul fitur.
6. Hindari circular imports dan global mutable state.

## 4. Backend architecture

Target layanan:
- Cloudflare Workers: HTTP API, validasi, autentikasi, otorisasi, dan aturan bisnis.
- Cloudflare D1: data relasional.
- Cloudflare R2: gambar/objek jika diperlukan.
- Cloudflare Queues: pekerjaan latar jika ada kebutuhan nyata.

Backend harus:
- Memvalidasi payload, tipe, rentang, dan relasi.
- Memeriksa user/household authorization pada setiap operasi.
- Menerapkan idempotency untuk operasi sinkronisasi yang dapat dikirim ulang.
- Tidak mempercayai entitlement Premium dari client.
- Menyimpan konfigurasi rahasia sebagai environment/bindings, bukan source code.

## 5. Guest Mode, akun, dan household

### Guest Mode (disetujui)
- Aplikasi dapat dibuka dan fitur MVP lokal digunakan tanpa registrasi/login.
- Guest data disimpan di IndexedDB pada perangkat/instalasi tersebut.
- Domain service dan repository lokal tidak boleh mensyaratkan user ID cloud.
- Operasi inti tetap tersedia offline.
- Guest Mode tidak melakukan cloud sync atau cloud backup secara otomatis.

### Layanan cloud
- Login diperlukan hanya saat pengguna memilih layanan cloud.
- Setelah autentikasi, server mengelola identitas user dan household cloud serta otorisasi.
- Saat login pertama kali di perangkat yang memiliki data Guest, tampilkan pilihan eksplisit: (1) pindahkan/impor data lokal ke household cloud atau (2) mulai dengan data cloud kosong.
- Jangan melakukan merge otomatis.
- Pilihan data cloud kosong tidak mengunggah data Guest; data lokal tetap ada di perangkat.
- Pilihan migrasi mengikuti ADR-019: impor seluruh Guest Workspace pada local_space_id terpilih, termasuk data archived, batch, ledger, dan Shopping List; Cloud cache tidak ikut.
- Import boleh menuju Household yang sudah berisi data. Data Guest ditambahkan sebagai record terpisah; tidak ada merge otomatis berdasarkan nama/barcode dan data Household lama tidak diubah.
- Buat ID Cloud baru untuk seluruh record dan mapping source-to-target untuk menjaga relasi. Satu import_id mengikat snapshot immutable, tujuan, dan mapping; retry/resume memakai identitas dan snapshot yang sama.
- Validasi seluruh snapshot sebelum aktivasi. Import bersifat all-or-nothing: proses internal boleh bertahap, tetapi record staging tidak boleh terlihat pada query Household sampai verifikasi seluruh record/relasi/saldo batch/ledger selesai dan status diaktifkan pada satu logical commit point.
- Tampilkan ringkasan Household tujuan dan jumlah data, peringatan tanpa merge otomatis, serta informasi Guest akan read-only sebelum pengguna memulai.
- Guest Workspace dikunci read-only selama import aktif. Status lock harus durable dan dipulihkan saat aplikasi dibuka kembali. Guest dibuka kembali setelah kegagalan/pembatalan aman.
- Semua kegagalan menampilkan alasan, record terkait bila diketahui, dan tindakan perbaikan. Kesalahan validasi tidak auto-retry; perbaikan sumber memerlukan snapshot dan import_id baru. Gangguan teknis sementara dapat retry/resume dengan import_id yang sama setelah memeriksa status server.
- Pembatalan memakai permintaan durable cancel_requested; hentikan pekerjaan baru, amankan pekerjaan aktif, bersihkan staging khusus import_id, verifikasi cleanup, lalu tandai cancelled. Recovery harus melanjutkan cleanup jika worker/app terhenti.
- Guest source tidak dihapus sampai import lengkap, terverifikasi, dan pengguna mengonfirmasi secara eksplisit. Detail schema/API/staging fisik tetap pekerjaan TASK-003, bukan keputusan schema final.
- Pengguna harus diberi tahu dengan jelas konsekuensi kedua pilihan.

### Model akun dan Household (ADR-011)
- Relasi akun dan Household bersifat many-to-many: satu akun dapat menjadi anggota beberapa Household, dan satu Household dapat memiliki beberapa anggota.
- `household_members` menjadi relasi keanggotaan dan menyimpan salah satu dari tiga role (ADR-012): `owner`, `member`, atau `viewer`; user yang mengikuti Household bukan otomatis pemiliknya.
- Batas jumlah Household yang dapat dibuat/dimiliki ditentukan oleh entitlement paket. Rekomendasi awal: Free maksimal 1 Household; Premium dapat membuat lebih dari 1 Household. Angka dan aturan entitlement harus divalidasi di backend.
- Batas pembuatan/ownership tidak otomatis membatasi jumlah Household yang dapat diikuti melalui undangan. Batas keanggotaan masih perlu ditetapkan.
- Inventaris, kategori, lokasi penyimpanan, daftar belanja, dan transaksi cloud di-scope ke `household_id`; akses diperiksa di backend berdasarkan membership dan role.

### Role dan otorisasi Household (ADR-012)
- `owner`: kendali penuh atas data Household; dapat mengelola inventaris termasuk menghapus item, melakukan seluruh transaksi stok, mengelola anggota/role, mengubah pengaturan, serta menghapus Household atau memindahkan kepemilikan.
- `member`: dapat melihat, menambah, dan mengubah inventaris; melakukan Stock In, Stock Out, dan Adjustment; mengelola Shopping List; serta melihat riwayat transaksi. Tidak dapat menghapus inventaris, mengelola anggota/role, atau mengubah pengaturan Household.
- `viewer`: hanya dapat melihat inventaris, status stok, Shopping List, dan riwayat transaksi.
- Tiga role ini berlaku sebagai model izin dasar pada Free maupun Premium; entitlement paket mengatur fitur/kuota, bukan mengubah definisi role.
- Setiap Household cloud harus memiliki minimal satu Owner. Owner tidak dapat meninggalkan/menghapus keanggotaannya sendiri sebelum kepemilikan dialihkan. Perubahan role, undangan, dan penghapusan anggota hanya dapat dilakukan Owner.
- Semua endpoint memvalidasi role di backend; menyembunyikan kontrol pada UI bukan mekanisme keamanan. Operasi stok menyimpan identitas aktor untuk audit.
- Pisahkan `local_space_id`/identitas instalasi lokal dari `user_id` dan `household_id` cloud. Jangan memaksakan foreign key user cloud pada record lokal. Pemetaan lokal-ke-cloud dibuat saat proses migrasi/claim disetujui.

## 6. Domain stok, batch, dan kedaluwarsa

- Saldo operasional dicatat per batch; saldo batch adalah sumber kebenaran dan total saldo item dihitung dari seluruh batch (ADR-014).
- Tanggal kedaluwarsa opsional dan disimpan pada batch, bukan pada item.
- Stock In menambah saldo batch; Adjustment menetapkan jumlah akhir fisik batch; Stock Out mengurangi satu atau beberapa batch.
- Stock Out memakai FEFO sebagai default. Batch bertanggal terdekat didahulukan; batch tanpa tanggal ditempatkan setelah batch bertanggal. Batch expired tidak dipilih otomatis.
- Pengguna dapat mengubah alokasi manual. Pemilihan batch expired memerlukan peringatan dan konfirmasi.
- Setiap transaksi memiliki satu header dan satu atau beberapa batch entries yang menyimpan saldo sebelum, sesudah, dan delta; satu header dapat mencakup beberapa batch (ADR-014).
- Transaksi posted bersifat append-only; koreksi memakai reversal/koreksi baru.
- Reversal Stock In mengurangi batch asal dan dibatasi saldo tersedia; reversal parsial memerlukan konfirmasi.
- Reversal Stock Out mengembalikan kuantitas ke batch asal, termasuk batch yang kini expired.
- Reversal Adjustment menerapkan delta kebalikan pada saldo saat ini, bukan memulihkan snapshot lama.
- Reversal dilacak kumulatif per batch entry asal, dibatasi agar tidak berlebih, dan wajib idempotent (ADR-017).
- Konflik sinkronisasi Household Cloud mengikuti strategi Hybrid, validasi server, bounded retry, dan catatan konflik sesuai ADR-018.
- Di IndexedDB, mutasi batch, header, entries, dan outbox harus berada dalam satu readwrite transaction. Di D1, mutasi dan ledger harus atomik.
- Untuk MVP, agregat stok item dihitung dari batch; tidak ada `items.quantity` agregat yang dapat diedit (ADR-014).
- Batch tanpa expiry ditempatkan setelah batch bertanggal pada FEFO otomatis. Status expired dihitung dinamis menurut ADR-016: Guest memakai timezone lokal perangkat; Cloud memakai timezone IANA yang ditetapkan pada Household. Batch dengan `expiry_date` hari ini tetap valid sepanjang hari kalender lokal tersebut dan expired mulai hari berikutnya.
- Guest menggunakan `local_space_id`; data Cloud menggunakan `household_id` (ADR-014).
- Domain service menangani validasi FEFO, stok tersedia, konversi unit, dan permission.

## 7. Offline-first dan sinkronisasi

### Operasi lokal
1. UI mengirim command ke domain service.
2. Domain service memvalidasi aturan bisnis.
3. Perubahan lokal disimpan secara atomik di IndexedDB.
4. Transaksi stok dan perubahan kuantitas disimpan dalam transaksi IndexedDB yang sama.
5. Jika operasi perlu dikirim ke cloud, tambahkan record ke outbox lokal dengan operation ID unik.
6. UI membaca data lokal sehingga tetap responsif saat offline.

### Sinkronisasi
1. Saat koneksi tersedia dan aplikasi aktif, sync service mengambil operasi outbox.
2. Kirim batch melalui HTTPS API dengan operation ID/idempotency key.
3. Server memvalidasi identitas, akses household, payload, dan duplikasi operasi.
4. Server menyimpan perubahan dan acknowledgement secara konsisten.
5. Client menandai operasi yang diakui; kegagalan sementara tetap antre dengan retry/backoff.
6. Konflik bisnis masuk status yang dapat direkonsiliasi; jangan diam-diam menimpa data.

Strategi konflik sinkronisasi ditetapkan melalui ADR-018. Server memvalidasi operasi terhadap saldo/versi terkini; urutan commit server menjadi acuan, bukan timestamp perangkat. Tidak menggunakan last-write-wins untuk kuantitas stok. Strategi resolusi Hybrid hanya melakukan retry otomatis jika operasi tetap mempertahankan maksud pengguna. Stock Out multi-batch all-or-nothing; perubahan jumlah/alokasi dan konflik Adjustment memerlukan konfirmasi pengguna. Operasi yang ditolak tetap menjadi catatan konflik dan diselesaikan melalui transaksi baru.

Service Worker menangani cache aplikasi, bukan menjadi satu-satunya mesin sinkronisasi data. Jangan menjanjikan eksekusi background yang tidak dijamin browser.

## 7. Alur data utama

**Operasi stok lokal:** UI → Feature Module → Domain Service → IndexedDB transaction (item + stock transaction + outbox) → UI refresh.

**Operasi cloud:** Sync Service → API Client → Workers → Auth/Validation → D1 → acknowledgement → update outbox lokal.

**Gambar:** UI → local metadata/blob bila offline → upload API bertanda tangan/terotorisasi → R2 (opsional). Detail belum final.

## 8. Keamanan dan privasi

- HTTPS untuk seluruh komunikasi cloud.
- Validasi dan otorisasi di server.
- Jangan menyimpan token rahasia di source code atau log.
- Terapkan prinsip least privilege untuk akses household.
- Data lokal harus dapat diekspor/dihapus sesuai kebijakan produk yang akan ditetapkan.
- Jangan mengirim data rumah tangga ke layanan pihak ketiga tanpa persetujuan dan dasar yang jelas.

## 9. Deployment

- GitHub Pages saat ini hanya untuk preview frontend statis.
- Backend produksi direncanakan menggunakan Cloudflare Workers.
- Pilihan frontend produksi antara Cloudflare Pages dan static asset hosting Workers masih terbuka.
- Base path dan API origin harus dikonfigurasi tanpa mengikat kode ke satu environment.

## 10. Keputusan yang masih terbuka

- Detail implementasi fisik import Guest-to-Cloud (schema import/mapping, staging/visibility, kontrak API, cleanup recovery, dan batas chunk); kebijakan produk ditetapkan ADR-019.
- Model household lokal vs household cloud.
- Kontrak API dan strategi autentikasi.
- Detail token/version, kontrak API, retensi outbox/idempotency, dan UX resolusi konflik (kebijakan produk telah ditetapkan ADR-018).
- Strategi upload/cache gambar.
- Target hosting frontend produksi.

## 11. Kriteria penerimaan TASK-002

- [x] Frontend architecture dan batas modul dijelaskan.
- [x] Backend Cloudflare target dijelaskan.
- [x] Alur offline dan sinkronisasi awal dijelaskan.
- [x] Data flow utama dijelaskan.
- [x] Kebijakan Guest Mode dan kebutuhan login untuk layanan cloud disetujui.
- [x] Model relasi Household many-to-many dan pembedaan batas pembuatan vs keanggotaan disetujui (ADR-011).
- [x] Model role dasar Household dan batas permission disetujui (ADR-012).
- [x] Kebijakan import ke Household berisi data, tanpa merge otomatis, dan aturan pemulihan/cancel ditetapkan melalui ADR-019.
- [ ] Detail entitlement/batas keanggotaan ditetapkan.

Status TASK-002: model relasi Household dan kebijakan Guest-to-Cloud Import disetujui (ADR-011/019); detail entitlement, kontrak API, dan implementasi teknis masih perlu diselesaikan.


## 12. Guest-to-Cloud Import — technical flow

Kebijakan produk mengikuti ADR-019. Rancangan teknis awal berada di `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md`.

- PWA mengunci mutasi Guest melalui metadata durable di IndexedDB; setiap write service memeriksa lock di transaksi yang sama. Guest tetap dapat dibaca.
- Workers API mengautentikasi aktor, memeriksa membership/role Household, membuat `import_id`, dan menerima chunk idempotent.
- D1 menyimpan import header, chunk receipts, ID mapping, staging payload, validation errors, dan rows hasil materialisasi.
- Cloudflare Workflows direkomendasikan untuk orkestrasi durable materialisasi, verifikasi, retry, dan cleanup. Browser closure tidak menghentikan proses server-side setelah upload lengkap.
- Import rows diberi `origin_import_id`; canonical views/repository read paths hanya menampilkan rows normal atau rows dari import berstatus `completed`. Satu transisi status menjadi `completed` adalah activation point.
- D1 `batch()` memberi atomisitas per batch call; karena import dapat terdiri dari banyak chunk, visibility gate dibutuhkan untuk all-or-nothing lintas seluruh proses.
- Cancellation dicatat durable, menghentikan chunk baru, lalu Workflow membersihkan hanya rows yang dimiliki import tersebut. Guest dibuka kembali setelah cleanup terverifikasi.
- Tidak menambah Queues atau Durable Objects untuk tahap awal; evaluasi ulang hanya jika load test membuktikan kebutuhan.

Rancangan ini belum menjadi implementasi produksi. Detail role import, image binary, retention, actor provenance, schema SQL, dan kontrak API masih harus ditutup sebelum migration.


## Phase 0 technical baseline (2026-12-27)
The consolidated architecture, local/offline data flow, Workers/D1 boundary, import Workflow, API and exit gates are in docs/PHASE-0-TECHNICAL-BASELINE.md. TASK-002 is DONE for design deliverables only; no runtime implementation is claimed. Production hosting recommendation: Cloudflare Pages static PWA plus Workers API, D1 and Workflows; not provisioned. Auth provider, import initiator role, entitlements and current plan limits remain gates.
