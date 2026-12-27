# Changelog Dokumentasi MyStockMate

## 2026-12-26 — Phase 0 documentation baseline
- Menambahkan analisis PRD, kandidat MVP, pemetaan Free/Premium, risiko, dan pertanyaan terbuka.
- Menambahkan proposal arsitektur frontend/backend dan offline-first.
- Menambahkan database blueprint konseptual dan strategi migrasi.
- Menambahkan dokumentasi AI Agent sesuai delapan file wajib PRD.
- Memperbarui peta arsitektur dan referensi README.
- Tidak ada source code aplikasi yang diubah.
- Tidak ada breaking change.

## 2026-12-26 — MVP scope decision
- Pemilik produk menyetujui MVP sebagai subset fitur Free Plan.
- Mencatat keputusan sebagai ADR-008 dan menandai pertanyaan Q-001 terselesaikan.
- Memperbarui analisis PRD, README, task, dan progress.

## 2026-12-27 — Guest Mode decision
- Pemilik produk menyetujui Guest Mode tanpa login untuk fitur MVP lokal.
- Data Guest disimpan di IndexedDB pada perangkat; login hanya diperlukan untuk layanan cloud.
- Menambahkan ADR-009 dan menyelesaikan OPEN-002.
- Memperbarui analisis PRD, arsitektur, database blueprint, task, dan progress.
- Model household cloud serta proses claim/import/merge Guest-to-cloud tetap terbuka.

## 2026-12-27 — Guest-to-cloud onboarding decision
- Pemilik produk menyetujui pilihan eksplisit saat login pertama kali: impor data Guest ke cloud atau mulai dengan data cloud kosong.
- Tidak ada penggabungan otomatis; data lokal tidak dihapus sebelum impor terverifikasi dan dikonfirmasi.
- Menambahkan ADR-010 dan memperbarui analisis PRD, arsitektur, database, task, dan progress.
- Detail konflik impor ke household cloud yang sudah berisi data tetap terbuka.

## 2026-12-27 — Household relationship decision
- Pemilik produk menyetujui relasi many-to-many: satu akun dapat menjadi anggota beberapa Household dan satu Household dapat memiliki beberapa anggota.
- Batas pembuatan/ownership Household mengikuti paket; rekomendasi awal Free maksimal satu dan Premium lebih dari satu. Batas keanggotaan tidak otomatis mengikuti batas pembuatan.
- Menambahkan ADR-011 dan memperbarui analisis PRD, arsitektur, database blueprint, task, dan progress.
- Detail entitlement, batas keanggotaan, role/permission, dan konflik import tetap terbuka.

## 2026-12-27 — Household roles decision
- Pemilik produk menyetujui tiga role Household: Owner, Member, dan Viewer (ADR-012), menggantikan rancangan awal empat role.
- Owner mengelola Household dan anggotanya; Member mengelola inventaris/aktivitas tanpa menghapus inventaris atau mengelola anggota; Viewer read-only.
- Matriks role berlaku pada Free dan Premium; entitlement paket dipisahkan dari role.
- Menetapkan prinsip minimal satu Owner, transfer ownership sebelum Owner keluar, backend-enforced authorization, dan pencatatan aktor transaksi stok.
- Memperbarui keputusan, arsitektur, database blueprint, analisis PRD, task, dan progress.

## 2026-12-27 — Core inventory business rules
- Pemilik produk menyetujui aturan bisnis inti MVP melalui ADR-013.
- Stok dan expiry dicatat per batch; Stock Out memakai FEFO sebagai default dengan pilihan manual dan konfirmasi khusus untuk batch kedaluwarsa.
- Menetapkan Stock In, Stock Out, Adjustment absolute, larangan stok negatif, transaksi append-only dengan reversal, satuan dasar dan konversi terkurasi, serta arsip item yang memiliki riwayat.
- Menambahkan `docs/BUSINESS_RULES.md` dan `docs/ADR-013-BUSINESS-RULES.md`; menyelaraskan blueprint database, arsitektur, keputusan, task, dan progress.

## 2026-12-27 — Database batch model review
- Revisi `docs/DATABASE.md` ke proposal v0.2: saldo per batch, `stock_transaction_batch_entries`, FEFO, constraint, dan transaksi atomik.
- Memisahkan scope Guest (`local_space_id`) dari Household cloud (`household_id`).
- Merekomendasikan agregat item dihitung dari saldo batch untuk menghindari sumber kebenaran ganda.
- Merapikan bagian domain batch pada `docs/ARCHITECTURE.md`; TASK-003 tetap IN_PROGRESS menunggu persetujuan.


## 2026-12-27 — Database batch model decision (ADR-014)
- Product Owner menyetujui DB-REC-01 s.d. DB-REC-05.
- Menetapkan saldo batch sebagai sumber kebenaran dan agregat item dihitung dari saldo batch.
- Menetapkan satu header transaksi dengan banyak batch entries untuk seluruh mutasi batch.
- Memisahkan Guest `local_space_id` dari Cloud `household_id`.
- Menetapkan batch tanpa expiry setelah batch bertanggal pada FEFO otomatis dan status expired dihitung dinamis dari tanggal lokal.
- Menambahkan `docs/ADR-014-DATABASE-BATCH-MODEL.md`; memperbarui database, arsitektur, keputusan, review, task, dan progress.
- TASK-003 tetap IN_PROGRESS sampai detail schema fisik dan keputusan teknis terbuka diselesaikan.


## 2026-12-27 — Quantity precision and unit catalog decision (ADR-015)
- Product Owner menyetujui penyimpanan kuantitas stok sebagai integer dalam unit dasar terkecil: `pcs`, `g`, `ml`, dan `mm`.
- Menetapkan katalog konversi sistem dalam dimensi yang sama: `kg` → `g` (×1000), `L` → `ml` (×1000), `m` → `mm` (×1000), dan `cm` → `mm` (×10).
- Pengguna dapat memilih unit input/tampilan; nilai yang tidak dapat dikonversi tepat ditolak tanpa pembulatan otomatis.
- Memperbarui database blueprint ke v0.4, aturan bisnis, review database, decisions, progress, dan task.
- TASK-003 tetap IN_PROGRESS; timezone, reversal, konflik sync, dan import mapping masih terbuka.


## 2026-12-27 — Timezone and expiry policy decision (ADR-016)
- Product Owner menyetujui Guest Mode menggunakan timezone lokal perangkat dan Cloud Mode menggunakan timezone yang ditetapkan pada Household.
- Timezone Household disimpan sebagai identifier IANA (contoh `Asia/Jakarta`).
- Batch dengan `expiry_date` hari ini tetap valid sampai akhir hari kalender lokal; status expired berlaku mulai hari berikutnya.
- Memperbarui database blueprint, arsitektur, decisions, progress, dan task.
- TASK-003 tetap IN_PROGRESS; reversal edge cases, konflik sync, import mapping, dan schema fisik masih terbuka.


## 2026-12-27 — Reversal and correction decision (ADR-017)
- Product Owner menyetujui aturan reversal dan koreksi transaksi stok.
- Stock In dibalik dengan mengurangi batch asal; reversal penuh memerlukan saldo cukup dan reversal parsial dapat ditawarkan dengan konfirmasi.
- Stock Out dibalik dengan mengembalikan stok ke batch asal, termasuk jika batch kini expired.
- Adjustment dibalik dengan menerapkan delta kebalikan pada saldo saat ini, bukan memulihkan snapshot lama.
- Menetapkan batas kumulatif reversal per batch entry, idempotensi, dan atomisitas.
- Menambahkan `docs/ADR-017-REVERSAL-AND-CORRECTION.md`; memperbarui database, aturan bisnis, arsitektur, review, decisions, progress, dan tasks.
- TASK-003 tetap IN_PROGRESS; konflik sync, import mapping/entitlement, dan schema fisik masih terbuka.


## 2026-12-27 — Multi-device stock sync conflict policy (ADR-018)
- Pemilik produk menyetujui strategi resolusi Hybrid untuk konflik sinkronisasi stok multi-device.
- Menetapkan server Cloud sebagai sumber kebenaran, validasi berdasarkan saldo/versi terkini dan urutan commit server, bukan timestamp perangkat.
- Menetapkan bounded retry maksimal 5 percobaan per rangkaian dengan exponential backoff + jitter; HTTP 429 mengikuti Retry-After.
- Menetapkan idempotency melalui operation_id, Stock Out multi-batch all-or-nothing, dan konfirmasi pengguna bila jumlah/alokasi/baseline perlu berubah.
- Operasi yang ditolak dipertahankan sebagai catatan konflik dan diselesaikan melalui transaksi baru.
- Menambahkan `docs/ADR-018-SYNC-CONFLICT-POLICY.md`; memperbarui database blueprint, aturan bisnis, arsitektur, decisions, progress, dan tasks.
- TASK-003 tetap IN_PROGRESS karena import mapping dan detail schema fisik/teknis masih terbuka.


## 2026-12-27 — Guest-to-Cloud import technical design
- Menambahkan `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md` sebagai rancangan teknis awal turunan ADR-019.
- Mengusulkan tabel import header, chunk receipt, ID mapping, staging records, dan validation errors.
- Menetapkan visibility gate berbasis `origin_import_id` dan status import `completed` agar chunked import tetap all-or-nothing bagi pembaca Household.
- Merekomendasikan Cloudflare Workflows untuk orkestrasi durable materialisasi, verifikasi, retry, dan cleanup; D1 batch dipakai untuk atomisitas per chunk.
- Menambahkan rancangan API, urutan materialisasi, Guest IndexedDB lock, failure reporting, retry, cancellation, dan recovery.
- Memperbarui database blueprint, arsitektur, task, progress, dan konteks agent.
- Belum membuat migration SQL atau mengubah source code aplikasi; TASK-002/TASK-003 tetap IN_PROGRESS.


## 2026-12-27 — Phase 0 technical baseline review
- Added docs/PHASE-0-TECHNICAL-BASELINE.md for physical data model, indexes, batch versioning, sync/API contract and Guest import recovery.
- Added root README with repository purpose, source-of-truth documents and workflow.
- Reconciled TASK-002/TASK-003 as complete for design deliverables only.
- Recorded missing canonical PRD v3.0 as a blocking Phase 0 exit gate.
