# Database Blueprint MyStockMate

- Versi: 0.6 — rancangan teknis Guest-to-Cloud Import ditambahkan; schema fisik produksi belum final
- Status: MODEL KONSEPTUAL DISETUJUI (ADR-014 dan ADR-015); detail schema fisik dan migration produksi masih menunggu keputusan teknis terbuka.
- Sumber: PRD MyStockMate v3.0, ADR-009 s.d. ADR-019, dan `docs/BUSINESS_RULES.md`.

## 1. Tujuan dan prinsip

- IndexedDB menjadi penyimpanan operasional untuk Guest dan cache/offline workspace cloud.
- Cloudflare D1 menjadi penyimpanan relasional cloud.
- UUID dibuat client-side untuk record yang harus dapat dibuat offline.
- Saldo operasional disimpan pada tingkat batch; saldo item adalah agregat batch.
- Stock transactions adalah ledger append-only. Koreksi menggunakan reversal/koreksi baru.
- Perubahan saldo batch dan penulisan ledger harus atomik.
- Operasi yang dapat dikirim ulang memiliki operation ID/idempotency key.
- Jangan membuat migration produksi sebelum proposal ini dan aturan scope Guest/cloud disetujui.

## 2. Dua jenis data scope: Guest dan Cloud

Guest tidak mempunyai `household_id` cloud dan tidak boleh membutuhkan `user_id`.

### IndexedDB lokal

Record Guest diberi `local_space_id` sebagai scope. Metadata lokal:
- `local_space_id`: UUID ruang data lokal.
- `installation_id`: identitas instalasi untuk diagnostik/sync, bukan kredensial.
- `schema_version`: versi schema IndexedDB.
- `cloud_household_id`: nullable, hanya untuk koneksi workspace cloud.

Record cloud yang di-cache di IndexedDB tetap mempertahankan `household_id`; jangan mengubahnya menjadi Guest scope.

### Cloud D1

Record cloud menggunakan `household_id` sebagai tenant scope. Backend wajib memverifikasi bahwa aktor adalah anggota Household dan memiliki role yang sesuai.

### Rekomendasi bentuk scope

Jangan memaksakan satu kolom nullable `household_id` untuk seluruh record Guest dan Cloud. Repository lokal dapat memakai `local_space_id` untuk Guest dan `household_id` untuk workspace cloud. D1 hanya menyimpan data cloud dan menggunakan `household_id`. Pada proses migrasi Guest, gunakan mapping ID sumber ke ID tujuan dan operation ID yang idempotent.

## 3. Entitas dan relasi inti

| Entitas | Fungsi | Relasi penting |
|---|---|---|
| users | Identitas akun cloud | household_members, subscriptions |
| households | Workspace cloud | household_members, items, categories, locations |
| household_members | Keanggotaan dan role | users, households |
| categories | Kategori item | items |
| storage_locations | Lokasi penyimpanan | items |
| items | Katalog barang dan metadata | item_batches, stock_transactions |
| item_batches | Saldo dan expiry per batch | items, batch transaction entries |
| stock_transactions | Header ledger transaksi | items, users, batch entries |
| stock_transaction_batch_entries | Dampak transaksi pada batch | stock_transactions, item_batches |
| shopping_lists | Daftar belanja | shopping_list_items |
| shopping_list_items | Baris daftar belanja | shopping_lists, optional items |
| sync_operations | Idempotency dan acknowledgement | household/local scope |
| subscriptions / entitlements | Paket dan hak fitur | users |
| item_images (opsional) | Metadata gambar | items |

### ERD konseptual

```text
households ──< household_members >── users
households ──< items >── categories
households ──< items >── storage_locations
items ──< item_batches
items ──< stock_transactions
stock_transactions ──< stock_transaction_batch_entries >── item_batches
items ──< shopping_list_items >── shopping_lists
households ──< shopping_lists
users ──< subscriptions / entitlements
```

Untuk Guest, relasi bisnis yang sama disimpan di IndexedDB dan di-scope dengan `local_space_id`; tidak ada user cloud atau Household cloud palsu yang dibuat hanya demi memenuhi foreign key.

## 4. Desain tabel

Field berikut bersifat konseptual. Keputusan presisi dan katalog satuan ditetapkan melalui ADR-015; tipe SQL dan nama index final tetap ditetapkan setelah review.

### `items`

- `id`: UUID primary key.
- `household_id`: scope cloud; wajib di D1.
- `local_space_id`: scope Guest pada IndexedDB; tidak digunakan sebagai tenant cloud.
- `name`: wajib.
- `category_id`: nullable.
- `storage_location_id`: nullable.
- `base_unit_code`: satuan penyimpanan dasar terkecil item (`pcs`, `g`, `ml`, atau `mm`), wajib.
- `display_unit_code`: satuan input/tampilan pilihan pengguna (misalnya `kg`, `L`, `cm`), wajib dan harus memiliki konversi katalog ke `base_unit_code` dalam dimensi yang sama.
- `minimum_stock_base`: minimum stok dalam satuan dasar, default 0.
- `purchase_price_minor`, `currency_code`: opsional.
- `barcode`, `notes`: opsional.
- `created_at`, `updated_at`, `archived_at`.

**Keputusan desain yang direkomendasikan:** jangan menyimpan `quantity` agregat yang dapat diedit pada `items` untuk MVP. Hitung total stok dengan menjumlahkan saldo batch. Ini menghindari dua sumber kebenaran dan risiko drift. Jika profiling kelak menunjukkan kebutuhan cache agregat, tambahkan sebagai nilai turunan yang diperbarui atomik dan dapat direkonsiliasi.

### `item_batches`

- `id`: UUID primary key.
- `item_id`: FK ke items.
- `batch_code`: kode produsen/pemasok, nullable.
- `expiry_date`: DATE nullable.
- `quantity_base`: saldo batch sebagai integer dalam satuan dasar item; CHECK >= 0.
- `created_at`, `updated_at`, `archived_at` bila lifecycle batch memerlukannya.

Setiap item dapat memiliki banyak batch. ID internal batch selalu unik. `batch_code` bukan primary key dan tidak diasumsikan unik secara global. Tanggal kedaluwarsa disimpan per batch. Batch tanpa tanggal tetap valid.

### `stock_transactions`

Header satu aksi bisnis untuk satu item:
- `id`: UUID primary key.
- `household_id` pada cloud; scope Guest berasal dari local workspace.
- `item_id`: FK ke items.
- `operation_id`: idempotency key unik dalam scope yang ditentukan.
- `type`: MVP minimal `stock_in`, `stock_out`, `adjustment`, `reversal`.
- `reversal_of_transaction_id`: nullable self-reference untuk reversal.
- `occurred_at`, `created_at`: waktu kejadian dan waktu pencatatan.
- `note`: nullable.
- `actor_user_id`: nullable untuk Guest; wajib pada transaksi cloud yang dilakukan user terautentikasi.

Satu header transaksi merujuk satu item. Stock Out satu aksi dapat memengaruhi beberapa batch melalui beberapa baris batch entry. Jenis tambahan seperti waste, return, dan purchase belum ditetapkan sebagai tipe transaksi tersendiri.

### `stock_transaction_batch_entries`

Satu baris untuk setiap batch yang berubah:
- `id`: UUID primary key.
- `stock_transaction_id`: FK ke header transaksi.
- `item_batch_id`: FK ke batch.
- `quantity_before_base`: saldo integer batch sebelum mutasi.
- `quantity_after_base`: saldo integer batch setelah mutasi.
- `quantity_delta_base`: perubahan integer bertanda, harus sama dengan after - before.
- `created_at`.

Aturan:
- Stock In: after = before + jumlah masuk.
- Stock Out: after = before - jumlah keluar.
- Adjustment: after = jumlah fisik yang dimasukkan pengguna; delta dihitung sistem.
- Reversal: membuat dampak kebalikan yang valid terhadap saldo saat ini; tidak menghapus baris transaksi asal.
- CHECK before >= 0 dan after >= 0.
- Untuk Stock Out multi-batch, jumlah pengurangan seluruh entry harus sama dengan jumlah yang diminta pada header.
- Batch yang dirujuk harus milik item yang sama dengan header transaksi; validasi wajib di domain service dan backend.

Nama `batch_entries` lebih tepat daripada `allocations`, karena tabel ini mencatat semua perubahan batch (Stock In, Stock Out, Adjustment, dan Reversal), bukan hanya alokasi Stock Out.

### `categories` dan `storage_locations`

- `id`, `household_id` cloud / local scope pada IndexedDB, `name`, `created_at`, `updated_at`, `archived_at`.
- Kategori bawaan sistem perlu dibedakan dari kategori custom. Strategi global vs per Household masih terbuka.

### Shopping list

- `shopping_lists`: `id`, scope, `title`, `status`, timestamps.
- `shopping_list_items`: `id`, `shopping_list_id`, `item_id` nullable, `item_name_snapshot`, `quantity_base` (integer), `unit_code` (kode unit katalog), `is_checked`, timestamps. Kuantitas dinormalisasi ke unit dasar bila baris terhubung ke item; untuk item bebas, simpan unit dan jumlah sesuai katalog yang sama.

### Sync dan migrasi Guest

- `sync_operations`: operation ID, scope/household, operation type, payload/version reference, status, timestamps, server acknowledgement.
- Import Guest mengikuti ADR-019: seluruh record dalam local_space_id terpilih, termasuk archived dan ledger; Cloud cache tidak ikut.
- Gunakan import_id untuk satu snapshot immutable, ID Cloud baru, dan mapping source-ID → target-ID untuk seluruh relasi.
- Import ke Household yang sudah berisi data diperbolehkan; tidak ada merge otomatis berdasarkan nama/barcode dan record Household yang ada tidak boleh berubah.
- Validasi seluruh snapshot sebelum aktivasi. Pemrosesan boleh chunked, tetapi hasil tetap staged/tidak terlihat sampai verifikasi lengkap dan satu logical activation point.
- Retry/resume menggunakan import_id, snapshot, dan mapping yang sama. Snapshot baru setelah perubahan Guest memerlukan import_id baru.
- Guest dikunci read-only selama import aktif; source tidak dihapus sampai import terverifikasi dan pengguna mengonfirmasi.
- Pembatalan memakai status durable cancel_requested; hentikan pekerjaan baru, amankan operasi aktif, bersihkan hanya staging milik import_id, verifikasi cleanup, lalu tandai cancelled.
- Detail tabel import/mapping, staging visibility, cleanup recovery, dan kontrak API harus ditetapkan sebelum TASK-402.

## 5. Relasi Household dan role

Mengikuti ADR-011/012:
- `household_members` menyimpan pasangan unique `(household_id, user_id)`.
- Role: `owner`, `member`, `viewer`.
- Satu user dapat bergabung dengan banyak Household.
- Setiap Household cloud harus memiliki minimal satu Owner.
- Permission diperiksa pada backend.
- Batas entitlement pembuatan Household tidak sama dengan batas jumlah Household yang dapat diikuti.

## 6. Constraint dan integritas

- UUID client-generated untuk record offline.
- Foreign key pada semua relasi cloud.
- `item_batches.quantity_base` adalah integer dan >= 0.
- Semua saldo, target Adjustment, delta, dan kuantitas transaksi yang memengaruhi stok dinyatakan sebagai integer dalam unit dasar.
- `items.minimum_stock_base >= 0`.
- Stock In/Out harus bernilai positif.
- Adjustment menerima target saldo >= 0, termasuk nol.
- `quantity_delta_base = quantity_after_base - quantity_before_base`.
- Setiap batch entry harus merujuk batch milik item yang sama dengan header transaksi.
- Operation ID unik per tenant/scope, bukan diasumsikan unik hanya berdasarkan payload.
- Transaksi posted tidak diubah/dihapus; koreksi memakai reversal.
- Perubahan batch dan ledger dalam satu transaksi database.
- Minimal satu Owner per Household harus dijaga oleh aturan transaksi/service; constraint lintas baris mungkin memerlukan trigger atau validasi transaksional.

## 7. Aturan FEFO dan query

Alokasi default Stock Out:
1. Ambil batch milik item dengan saldo > 0.
2. Keluarkan batch yang tanggal kedaluwarsanya sebelum tanggal lokal saat ini.
3. Urutkan batch dengan expiry date diketahui dari tanggal terdekat ke terjauh.
4. Letakkan batch tanpa expiry date setelah batch yang memiliki tanggal.
5. Alokasikan sampai kuantitas terpenuhi.
6. Jika stok yang eligible tidak cukup, jangan otomatis mengambil batch expired. Pengguna harus memilih batch expired secara manual setelah peringatan/konfirmasi.
7. Pengguna boleh mengubah alokasi ke batch non-expired lain; tampilkan pratinjau final sebelum simpan.

Kebijakan zona waktu mengikuti ADR-016: Guest memakai zona waktu lokal perangkat; Cloud memakai zona waktu yang ditetapkan pada Household. Zona waktu Cloud disimpan sebagai IANA timezone. Batch expired hanya jika tanggal lokal Household/perangkat sudah melewati `expiry_date`; batch dengan `expiry_date` hari ini tetap valid sampai akhir hari kalender tersebut dan mulai expired pada hari berikutnya. FEFO hanya menentukan urutan, bukan mengubah saldo tanpa transaksi.

## 8. Index awal

- `items(household_id, name)`.
- `items(household_id, category_id)`.
- `items(household_id, storage_location_id)`.
- `item_batches(item_id, expiry_date)`.
- `stock_transactions(item_id, occurred_at DESC)`.
- `stock_transactions(household_id, occurred_at DESC)`.
- `stock_transaction_batch_entries(stock_transaction_id)`.
- `stock_transaction_batch_entries(item_batch_id)`.
- `household_members(user_id)` dan `household_members(household_id, role)`.
- `sync_operations(operation_id)` dengan unique scope yang sesuai.

Index final divalidasi terhadap query nyata dan EXPLAIN.

## 9. Konsistensi transaksi

- Di IndexedDB, satu readwrite transaction harus mencakup pembaruan batch, penulisan header transaction, seluruh batch entries, dan outbox lokal jika operasi cloud perlu disinkronkan.
- Di D1, perubahan batch, header, entries, dan acknowledgement idempotency harus dilakukan dalam satu unit transaksi yang konsisten.
- Untuk operasi offline dari beberapa perangkat, server menjadi otoritas validasi saldo; operasi diproses berdasarkan urutan commit server, bukan timestamp perangkat. Konflik mengikuti strategi Hybrid, bounded retry, idempotency, dan penanganan konflik ADR-018.
- Validasi saldo/versi, mutasi batch, ledger, dan acknowledgement idempotency harus atomik. Stock Out multi-batch bersifat all-or-nothing.

## 10. Rencana migrasi

- Simpan migration SQL berurutan dan immutable di direktori backend yang ditentukan saat TASK-402.
- Migration yang sudah diterapkan tidak diedit; perubahan dibuat melalui migration baru.
- Uji pada database lokal/staging.
- Schema version IndexedDB dan migration D1 dikelola terpisah.
- Import Guest ke Cloud memiliki mapping ID dan dapat dilanjutkan setelah kegagalan.

## 11. Aturan reversal dan koreksi (ADR-017)

- Transaksi asal tetap immutable; reversal adalah transaksi baru yang merujuk transaksi asal.
- Stock In dibalik dengan mengurangi saldo batch asal; reversal penuh memerlukan saldo yang cukup. Reversal parsial dapat ditawarkan maksimal sebesar saldo tersedia dan harus dikonfirmasi.
- Stock Out dibalik dengan menambahkan kembali kuantitas ke batch asal, termasuk bila batch kini expired; expiry tetap mengikuti ADR-016.
- Adjustment dibalik dengan menerapkan delta kebalikan pada saldo saat ini, bukan memulihkan snapshot saldo lama.
- Akumulasi reversal per batch entry tidak boleh melampaui kuantitas yang dapat dibalik; operasi reversal harus idempotent.
- Perubahan saldo, reversal header/entries, validasi saldo, dan outbox harus atomik. Detail lengkap di ADR-017.

## 12. Kebijakan konflik sinkronisasi (ADR-018)

- Server Cloud menjadi sumber kebenaran; transaksi divalidasi terhadap saldo/versi terkini dan urutan commit server, bukan timestamp perangkat.
- Strategi resolusi Hybrid: retry otomatis hanya jika aman dan tidak mengubah maksud transaksi; perubahan jumlah/alokasi/baseline memerlukan tindakan serta konfirmasi pengguna.
- Bounded retry maksimal 5 percobaan per rangkaian dengan exponential backoff + jitter (jadwal dasar 2, 4, 8, 16, 32 detik); HTTP 429 mengikuti `Retry-After`. Setelah batas tercapai, operasi tetap di outbox menunggu pemicu berikutnya.
- Semua retry memakai `operation_id` dan payload yang sama. Operasi yang hasilnya belum diketahui diperiksa berdasarkan `operation_id` sebelum tindakan lain.
- Stock Out multi-batch all-or-nothing. Konflik bisnis ditolak, tidak di-retry otomatis, dan tidak mengubah jumlah/alokasi diam-diam.
- Operasi yang ditolak dipertahankan sebagai catatan konflik; penyelesaian menggunakan transaksi baru dengan `operation_id` baru.
- Status konseptual: `pending_sync`, `syncing`, `retry_wait`, `synced`, `conflict`, `failed`. Detail implementasi mengikuti ADR-018.

## 13. Hal yang masih terbuka

1. Penyelesaian schema fisik dan API Guest-to-Cloud Import berdasarkan `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md` (kebijakan produk ditetapkan ADR-019).
2. Entitlement dan batas Household.
3. Jenis transaksi tambahan: waste, return, purchase.
4. Strategi kategori bawaan global vs per Household.
5. Retensi transaksi, outbox, audit, dan record idempotency.
6. Apakah/kapan agregat saldo item perlu cache untuk performa.
7. Detail schema fisik umum, token/version, kontrak API, dan relasi operasi konflik dengan transaksi pengganti.

## 14. Kriteria penerimaan TASK-003

- [x] Entitas batch dan relasi transaksi batch ditambahkan secara konseptual.
- [x] Guest scope dibedakan dari Household cloud.
- [x] Stock In, Stock Out, Adjustment, FEFO, dan transaksi append-only dipetakan ke model data.
- [x] Constraint stok non-negatif dan atomisitas dijelaskan.
- [x] Presisi kuantitas dan katalog unit ditetapkan melalui ADR-015.
- [x] Kebijakan timezone dan tanggal kedaluwarsa ditetapkan melalui ADR-016.
- [x] Reversal edge cases ditetapkan melalui ADR-017; kebijakan konflik sync ditetapkan melalui ADR-018.
- [x] Sync conflict ditetapkan melalui ADR-018.
- [x] Kebijakan produk import Guest-to-Cloud disetujui melalui ADR-019.
- [x] Rancangan teknis awal tabel import, chunking, ID mapping, staging visibility, API, dan recovery tersedia di `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md`.
- [ ] Entitlement dan batas Household diselesaikan.
- [x] Model konseptual batch dan lima rekomendasi DB-REC-01 s.d. DB-REC-05 disetujui Product Owner (ADR-014).
- [ ] Review dan finalisasi schema fisik, kontrak API, staging import, token/version, retention, dan recovery sebelum migration produksi.

Model konseptual batch pada blueprint ini telah disetujui melalui ADR-014. Blueprint schema fisik tetap merupakan proposal dan belum boleh diterjemahkan menjadi migration produksi sebelum keputusan teknis terbuka diselesaikan.


## 15. Guest-to-Cloud Import (ADR-019)

- Import scope is exactly one Guest local_space_id; include active/archived data and all related stock ledger and shopping-list records. Exclude Cloud cache records.
- Create new Cloud IDs and persist a complete mapping for every source identity and foreign-key relation.
- A unique import_id identifies one immutable snapshot and destination Household. Same-import retries reuse the same ID mapping and cannot duplicate records; a changed snapshot requires a new ID.
- Existing Household records remain untouched. Similar item names/barcodes are not merged.
- Validate all entities and relationships before finalization. Invalid data blocks the whole import; no partial subset is accepted.
- Use staging/import ownership metadata so normal Household queries cannot see staged records. Chunked writes are allowed, but activation must happen at one logical commit point after counts, relations, batch balances, ledger, archive flags, and shopping-list links are verified.
- Persist cancellation requests, stop new chunks, reach safe atomic boundaries for in-flight work, clean only records belonging to the import, verify cleanup, and only then mark cancellation complete.
- Lock Guest mutations during an active import; restore write access after safe failure/cancellation. Keep Guest source data until successful verification and explicit user confirmation.
- Rancangan teknis awal tabel import, staging, visibility gate, API, dan recovery ada di `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md`; ini belum merupakan schema SQL/migration produksi.
- Imported business rows akan memiliki `origin_import_id`; normal reads wajib melalui view/repository yang hanya menampilkan rows import berstatus `completed`.
- Retention, authorization role, image binary transfer, dan actor-origin detail masih perlu finalisasi.


## 16. Physical design baseline (2026-12-27)
Physical field/type baseline, constraints, indexes, optimistic batch version, idempotency, import control tables, staging visibility, recovery and API contracts are consolidated in docs/PHASE-0-TECHNICAL-BASELINE.md. TASK-003 is DONE for Phase 0 planning only. No production SQL migration is approved or created; TASK-402 creates immutable migrations after PRD recovery and implementation review.
