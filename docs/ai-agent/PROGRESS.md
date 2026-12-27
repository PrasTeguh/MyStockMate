# Progress MyStockMate

- Last updated: 2026-12-27
- Current Phase: Phase 0 — Project Foundation
- Current Task: Penyusunan detail teknis TASK-002 dan TASK-003 setelah kebijakan Guest-to-Cloud Import disetujui (ADR-019)

## Ringkasan
Phase 0 belum selesai penuh. Analisis PRD dan dokumentasi agent sudah dibuat; scope MVP telah disetujui sebagai subset Free Plan. Guest Mode tanpa login disetujui (ADR-009). Saat login pertama kali, pengguna memilih import/migrasi data Guest ke cloud atau mulai dari cloud kosong; tidak ada merge otomatis (ADR-010). Model akun-Household many-to-many disetujui melalui ADR-011. Model permission Household disederhanakan menjadi tiga role (Owner, Member, Viewer) melalui ADR-012, berlaku pada Free dan Premium. Aturan bisnis inti stok/batch telah disetujui melalui ADR-013; proposal arsitektur dan database sedang diselaraskan; model database batch v0.3 disetujui secara konseptual melalui ADR-014; presisi kuantitas dan katalog satuan integer disetujui melalui ADR-015; kebijakan timezone dan tanggal kedaluwarsa disetujui melalui ADR-016; reversal/koreksi disetujui melalui ADR-017; kebijakan konflik sinkronisasi multi-device disetujui melalui ADR-018; kebijakan Guest-to-Cloud Import disetujui melalui ADR-019.

## Task selesai
- [x] TASK-001 — PRD Analysis.
- [x] TASK-004 — struktur repo dan dokumentasi dasar ditinjau; README tersedia.
- [x] TASK-005 — delapan file wajib AI Agent dan protokol checkpoint dibuat.

## Sedang dikerjakan
- [ ] TASK-002 — Technical Architecture: proposal tersedia; model relasi Household (ADR-011) dan tiga role dasar (ADR-012) disetujui; detail entitlement/batas keanggotaan dan aturan domain masih terbuka.
- [ ] TASK-003 — Database Planning: model konseptual batch v0.3 dan DB-REC-01 s.d. DB-REC-05 disetujui melalui ADR-014; detail schema fisik dan import mapping masih terbuka; reversal/koreksi telah ditetapkan melalui ADR-017 dan sync conflict melalui ADR-018.

## Berikutnya
1. Pemilik produk meninjau pertanyaan teknis terbuka di `docs/PRD_ANALYSIS.md`.
2. Menyetujui atau mengubah proposal arsitektur di `docs/ARCHITECTURE.md`.
3. Menyetujui atau mengubah blueprint database di `docs/DATABASE.md`.
4. Selesaikan desain teknis schema fisik, import staging/API/recovery, entitlement, dan deployment sebelum menutup Phase 0.
5. Lanjut Phase 1 sesuai keputusan MVP dan Figma.

## Known issues / keputusan terbuka
- Guest Mode dan onboarding Guest-to-cloud telah diputuskan (ADR-009/010); model relasi akun-Household diputuskan melalui ADR-011 dan role dasar melalui ADR-012. Kebijakan konflik/import telah ditetapkan melalui ADR-018/019; detail entitlement/batas keanggotaan masih terbuka.
- Model expiry per batch dan FEFO telah diputuskan melalui ADR-013/014; kebijakan timezone dan batas hari expiry ditetapkan melalui ADR-016.
- Aturan transaksi dan stok negatif telah disetujui melalui ADR-013; presisi kuantitas dan katalog unit telah diputuskan melalui ADR-015.
- Konflik sinkronisasi telah ditetapkan melalui ADR-018; detail implementasi teknis, token/version, kontrak API, dan retensi tetap terbuka.
- Hosting frontend produksi belum dipilih.
- Batas Free dan harga Premium masih hipotesis PRD.

## Checkpoint terakhir
CHECKPOINT — TIMEZONE-AND-EXPIRY-DECISION-APPROVED
- Task: TASK-003 — Database Planning.
- Status: IN_PROGRESS; kebijakan timezone dan tanggal kedaluwarsa disetujui melalui ADR-016.
- Keputusan: Guest memakai timezone lokal perangkat; Cloud memakai timezone IANA pada Household; expiry date hari ini tetap valid sampai akhir hari lokal.
- Next: putuskan konflik sync dan import mapping sebelum schema fisik/migration produksi.

CHECKPOINT — QUANTITY-AND-UNIT-DECISION-APPROVED
- Task: TASK-003 — Database Planning.
- Status: IN_PROGRESS; model batch dan keputusan kuantitas/unit disetujui secara konseptual.
- Keputusan: ADR-015 menetapkan integer unit dasar `pcs`, `g`, `ml`, `mm`; konversi terkurasi; tidak ada pembulatan otomatis.
- Next: putuskan konflik sync dan import mapping sebelum schema fisik/migration produksi.

CHECKPOINT — DATABASE-BATCH-MODEL-APPROVED
- Task: TASK-003 — Database Planning.
- Status: IN_PROGRESS; model konseptual batch disetujui melalui ADR-014, schema fisik belum final.
- Keputusan: DB-REC-01 s.d. DB-REC-05 disetujui Product Owner pada 2026-12-27.
- Next: selesaikan sync conflict dan import mapping sebelum migration produksi.

CHECKPOINT — PHASE-0-DOCUMENTATION
- Task: dokumentasi fondasi Phase 0 disusun.
- Files: docs/PRD_ANALYSIS.md, docs/DATABASE.md, docs/ARCHITECTURE.md, docs/ai-agent/*, README.md.
- Tests: dokumen dan struktur GitHub berhasil diverifikasi; aplikasi belum diuji.
- Next: review keputusan TASK-002/003.
- Keputusan: ADR-008 — MVP subset Free Plan disetujui; ADR-009 — Guest Mode lokal tanpa login dan ADR-010 — pilihan import Guest atau mulai dengan cloud kosong dan ADR-011 — relasi akun-Household many-to-many dengan batas pembuatan berdasarkan paket dan ADR-012 — tiga role Household Owner/Member/Viewer dan ADR-013 — aturan bisnis inti stok/batch dan ADR-014 — model database batch konseptual, dan ADR-015 — presisi kuantitas/katalog unit ADR-016 — timezone/expiry dan ADR-017 — reversal/koreksi disetujui (2026-12-27).
- Commit Reference: 8ab02dba55874530b73d99e4773c979e8bb28378 (checkpoint sebelumnya).


CHECKPOINT — REVERSAL-AND-CORRECTION-DECISION-APPROVED
- Task: TASK-003 — Database Planning.
- Status: IN_PROGRESS; aturan reversal/koreksi disetujui melalui ADR-017.
- Keputusan: Stock In dibalik dengan pengurangan batch asal (penuh bila saldo cukup, parsial bila dikonfirmasi); Stock Out dikembalikan ke batch asal; Adjustment dibalik dengan delta kebalikan pada saldo saat ini. Reversal kumulatif per batch entry dibatasi dan idempotent.
- Next: selesaikan detail schema fisik, API, staging/recovery, dan entitlement sebelum migration produksi.


CHECKPOINT — SYNC-CONFLICT-POLICY-APPROVED
- Task: TASK-003 — Database Planning; sinkron dengan TASK-002 — Technical Architecture.
- Status: IN_PROGRESS; kebijakan konflik sinkronisasi stok multi-device disetujui melalui ADR-018.
- Keputusan: server Cloud sebagai sumber kebenaran; resolusi Hybrid; bounded retry maksimal 5 percobaan per rangkaian dengan exponential backoff + jitter; idempotency memakai operation_id; Stock Out multi-batch all-or-nothing; operasi konflik dipertahankan dan diselesaikan melalui transaksi baru.
- Next: selesaikan detail schema fisik, API, staging/recovery import, entitlement, token/version, dan retensi sebelum implementasi produksi.


CHECKPOINT — GUEST-TO-CLOUD-IMPORT-POLICY-APPROVED
- Date: 2026-12-27.
- Tasks: TASK-002 and TASK-003.
- Status: kebijakan produk import Guest-to-Cloud disetujui melalui ADR-019; Phase 0 belum selesai.
- Keputusan: import seluruh Guest Workspace pada local_space_id; import ke Household berisi data sebagai tambahan tanpa merge otomatis; ID Cloud baru dan source-to-target mapping; all-or-nothing validation/visibility; Guest read-only selama import; alasan kegagalan wajib ditampilkan; retry teknis memakai import_id yang sama; pembatalan terkontrol dan cleanup terverifikasi; Guest source hanya boleh dihapus setelah verifikasi dan konfirmasi eksplisit.
- Next: rancang schema fisik import/mapping/staging, visibility/activation, API, recovery/cleanup, entitlement, lalu review arsitektur dan database.


CHECKPOINT — GUEST-TO-CLOUD-IMPORT-TECHNICAL-DESIGN
- Date: 2026-12-27.
- Tasks: TASK-002 and TASK-003.
- Status: rancangan teknis awal selesai ditulis; TASK-002/TASK-003 tetap IN_PROGRESS; tidak ada migration atau source-code implementation.
- Design: D1 import header, chunk receipts, source-to-target ID map, staging records, validation report; imported rows diberi origin_import_id dan hanya terlihat setelah status import completed; Cloudflare Workflows mengoordinasikan materialisasi/verifikasi/cleanup; Guest writes dikunci durable di IndexedDB.
- Platform basis: D1 batch atomic per call; import besar diproses dalam chunk; Workflows dipilih untuk durable multi-step processing dan retry.
- Open: role authorization untuk import, image binary scope, retention, entitlement/size limit, actor provenance, final SQL/API schema dan automated tests.
- Next: review open design decisions, then prepare physical schema and API contract; no production migration until schema review passes.
