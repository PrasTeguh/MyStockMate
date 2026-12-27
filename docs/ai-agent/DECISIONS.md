# Catatan Keputusan MyStockMate

Keputusan dicatat sebagai ACCEPTED, PROPOSED, atau OPEN. Perubahan keputusan harus memiliki alasan dan dampak.

| ID | Status | Keputusan / pertanyaan | Alasan dan dampak |
|---|---|---|---|
| ADR-001 | ACCEPTED | PRD MyStockMate.md v3.0 menjadi acuan kebutuhan saat ini. | Menjaga satu sumber requirement. Status PRD tetap Draft sesuai dokumen. |
| ADR-002 | ACCEPTED | Frontend menggunakan HTML5, CSS3, Vanilla JS ES Modules tanpa Vite/build tool. | Sesuai PRD dan pilihan eksplisit pemilik proyek. |
| ADR-003 | ACCEPTED | IndexedDB untuk data lokal; Workers API sebagai jalur komunikasi cloud; D1 untuk database cloud. | Sesuai technology stack dan prinsip offline-first PRD. |
| ADR-004 | ACCEPTED | Figma adalah acuan visual; PRD tetap menentukan scope dan prioritas produk. | Mencegah desain dianggap otomatis sebagai MVP. |
| ADR-005 | PROPOSED | GitHub Pages hanya untuk preview; hosting produksi memakai Cloudflare setelah keputusan deployment. | Memisahkan demo statis dari backend production. |
| ADR-006 | PROPOSED | Gunakan UUID client-generated untuk data yang dibuat offline. | Memungkinkan pembuatan record tanpa round-trip server; perlu disepakati konsistensi. |
| ADR-007 | PROPOSED | Simpan ledger transaksi dan saldo item yang diperbarui atomik. | Pembacaan saldo cepat sekaligus jejak audit; butuh rekonsiliasi. |
| ADR-008 | ACCEPTED | Scope MVP adalah subset fitur Free Plan pada PRD v3.0; fitur Premium dan lanjutan tidak termasuk MVP awal. | Disetujui pemilik produk pada 2026-12-26; menjadi dasar prioritas desain dan implementasi awal. |
| ADR-009 | ACCEPTED | MyStockMate mendukung Guest Mode tanpa login; data MVP disimpan lokal di perangkat. Login hanya diperlukan saat pengguna memilih layanan cloud. | Disetujui pemilik produk pada 2026-12-27. |
| ADR-010 | ACCEPTED | Saat login pertama kali dengan data Guest, pengguna memilih pindahkan/impor data lokal ke akun Cloud atau mulai dengan data Cloud kosong. Tidak ada merge otomatis. | Disetujui pemilik produk pada 2026-12-27. Data lokal tidak dihapus sebelum migrasi berhasil diverifikasi dan pengguna mengonfirmasi hasilnya; pilihan cloud kosong tidak mengunggah data Guest. |
| ADR-011 | ACCEPTED | Relasi akun-Household many-to-many: satu akun dapat menjadi anggota beberapa Household dan satu Household dapat memiliki beberapa anggota. Batas pembuatan/ownership Household mengikuti paket. | Disetujui pemilik produk pada 2026-12-27. Rekomendasi awal Free maksimal 1 Household dan Premium lebih dari 1; batas pembuatan tidak otomatis membatasi jumlah Household yang dapat diikuti. |
| ADR-012 | ACCEPTED | RBAC Household menggunakan tiga role: Owner, Member, dan Viewer; berlaku konsisten pada Free maupun Premium. Hanya Owner mengelola anggota/role dan pengaturan Household; Member mengelola data operasional tanpa menghapus inventaris; Viewer hanya membaca. | Disetujui pemilik produk pada 2026-12-27 untuk menyederhanakan MVP. Admin tidak digunakan; dapat dipertimbangkan kembali melalui keputusan baru bila kebutuhan berkembang. Otorisasi wajib ditegakkan di backend. |
| ADR-013 | ACCEPTED | Aturan bisnis inti stok dan batch: saldo per batch, expiry per batch, FEFO default dengan pilihan manual, stok non-negatif, Adjustment absolute, ledger append-only, satuan dasar, dan arsip item yang memiliki riwayat. | Disetujui pemilik produk pada 2026-12-27; rincian lengkap di `docs/ADR-013-BUSINESS-RULES.md` dan `docs/BUSINESS_RULES.md`. |
| ADR-014 | ACCEPTED | Model database batch: saldo batch sebagai sumber kebenaran; satu header transaksi dengan banyak batch entries; scope Guest `local_space_id` dan Cloud `household_id`; batch tanpa expiry setelah batch bertanggal pada FEFO; status expired dihitung dari tanggal lokal. | Disetujui pemilik produk pada 2026-12-27. Detail schema fisik tetap terbuka; kebijakan sync conflict ditetapkan melalui ADR-018, timezone melalui ADR-016, reversal melalui ADR-017, dan presisi/unit melalui ADR-015. |
| OPEN-001 | RESOLVED | MVP sama dengan subset Free Plan. | Diselesaikan melalui ADR-008 pada 2026-12-26. |
| OPEN-002 | RESOLVED | Guest Mode tanpa login; login hanya untuk layanan cloud. | Diselesaikan melalui ADR-009 pada 2026-12-27. |
| OPEN-003 | RESOLVED | Bagaimana model relasi akun dan Household? | ADR-010 menetapkan pilihan migrasi Guest; ADR-011 menetapkan relasi many-to-many dan batas pembuatan berdasarkan paket; ADR-012 menetapkan tiga role dan batas kewenangannya. Konflik import dan detail entitlement/batas keanggotaan tetap perlu dirancang. |
| OPEN-004 | RESOLVED | Expiry dicatat per batch pada MVP; Stock Out FEFO default dengan pilihan manual dan konfirmasi untuk batch kedaluwarsa. | ADR-013. |
| OPEN-005 | PARTIALLY RESOLVED | Stock In menambah, Stock Out mengurangi, Adjustment menetapkan jumlah akhir fisik; stok negatif dilarang. Detail waste/return/purchase masih terbuka. | ADR-013. |
| OPEN-006 | RESOLVED | Aturan konflik sinkronisasi multi-device. | Diselesaikan melalui ADR-018: strategi Hybrid, server-authoritative validation, bounded retry, idempotency, dan conflict audit. |
| ADR-015 | ACCEPTED | Kuantitas stok disimpan sebagai integer pada unit dasar `pcs`, `g`, `ml`, atau `mm`; konversi terkurasi dalam dimensi yang sama; unit input/tampilan dapat berbeda; nilai yang tidak dapat dikonversi tepat ditolak tanpa pembulatan. | Disetujui pemilik produk pada 2026-12-27; detail di `docs/ADR-015-QUANTITY-AND-UNITS.md`. |
| ADR-016 | ACCEPTED | Guest memakai timezone lokal perangkat; Cloud memakai timezone IANA yang ditetapkan pada Household. Tanggal expiry hari ini tetap valid sampai akhir hari lokal dan expired mulai hari berikutnya. | Disetujui pemilik produk pada 2026-12-27; detail di `docs/ADR-016-TIMEZONE-AND-EXPIRY.md`. |
| ADR-017 | ACCEPTED | Reversal Stock In mengurangi batch asal dengan batas saldo tersedia; reversal Stock Out mengembalikan stok ke batch asal; reversal Adjustment menerapkan delta kebalikan pada saldo saat ini. Reversal parsial, batas kumulatif per batch entry, idempotensi, dan atomisitas diwajibkan. | Disetujui pemilik produk pada 2026-12-27; detail di `docs/ADR-017-REVERSAL-AND-CORRECTION.md`. |
| ADR-018 | ACCEPTED | Konflik sinkronisasi stok multi-device memakai server sebagai otoritas, strategi Hybrid, bounded retry maksimal 5 kali per rangkaian, idempotensi `operation_id`, validasi/commit atomik, serta catatan konflik permanen yang diselesaikan melalui transaksi baru. | Disetujui pemilik produk pada 2026-12-27; detail di `docs/ADR-018-SYNC-CONFLICT-POLICY.md`. |
| ADR-019 | ACCEPTED | Guest-to-Cloud Import mencakup seluruh Guest Workspace, boleh masuk ke Household berisi data tanpa merge otomatis, memakai ID Cloud baru dan mapping idempotent, validasi all-or-nothing dengan staging, laporan kegagalan, retry teknis, pembatalan terkontrol, serta penguncian Guest sementara. | Disetujui pemilik produk pada 2026-12-27; detail di `docs/ADR-019-GUEST-TO-CLOUD-IMPORT.md`. |
| OPEN-007 | RESOLVED | Unit, presisi kuantitas, dan konversi. | Diselesaikan melalui ADR-015; unit dasar terkecil memakai integer dan konversi katalog terkurasi. |
| OPEN-010 | RESOLVED | Zona waktu acuan dan batas hari kedaluwarsa. | Diselesaikan melalui ADR-016; Guest memakai timezone perangkat, Cloud memakai timezone Household (IANA), dan expiry date inklusif sampai akhir hari lokal. |
| OPEN-011 | RESOLVED | Reversal dan koreksi transaksi stok. | Diselesaikan melalui ADR-017; aturan berbeda untuk Stock In, Stock Out, dan Adjustment. |
| OPEN-008 | OPEN | Hosting frontend produksi. | Menentukan routing dan konfigurasi deployment. |
| OPEN-009 | OPEN | Harga dan limit Free final. | Diperlukan sebelum billing/paywall. |

## Aturan
Tidak ada PROPOSED/OPEN yang boleh diperlakukan sebagai keputusan final atau requirement yang sudah disetujui. Perbarui status hanya setelah persetujuan eksplisit.


## Phase 0 technical baseline review — 2026-12-27
- Physical data/API/import design consolidated in docs/PHASE-0-TECHNICAL-BASELINE.md.
- Recommended production topology: Cloudflare Pages static PWA + Workers API + D1 + Workflows. Recommendation only; no service provisioned and plan limits/pricing require verification.
- Batch optimistic concurrency uses monotonically increasing item_batches.version; cloud mutations supply expected versions and server validates/commits atomically.
- Import visibility uses origin_import_id and mandatory read visibility gate; one transition to completed activates all verified rows.
- Canonical PRD v3.0 is absent from inspected main tree; restore it, do not reconstruct from summaries.
- Household entitlements, import initiator role, image binary scope and retention remain gates before related implementation.
