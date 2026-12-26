# Database Blueprint MyStockMate

- Versi: 0.1 (proposal Phase 0)
- Status: Draft untuk review; belum menjadi migration produksi.
- Sumber: PRD MyStockMate.md v3.0 dan analisis kebutuhan.

## 1. Prinsip

- IndexedDB menjadi penyimpanan operasional lokal untuk PWA.
- Cloudflare D1 menjadi database relasional cloud.
- Gunakan UUID yang dibuat client untuk entity yang perlu dibuat offline.
- Simpan timestamp UTC dalam format ISO-8601 atau integer epoch secara konsisten; format final ditentukan saat implementasi.
- Pisahkan katalog item dari transaksi perubahan stok.
- Gunakan foreign key dan constraint di D1.
- Semua operasi sinkronisasi harus idempotent.
- Perubahan stok dan catatan transaksi harus atomik.
- Hindari hard delete untuk transaksi audit; gunakan status/soft delete untuk entity yang perlu disinkronkan.

## 2. Model penyimpanan lokal Guest dan cloud

### IndexedDB lokal
Setiap instalasi aplikasi memiliki ruang data lokal yang tidak bergantung pada akun. Kandidat metadata:
- `local_space_id`: UUID yang dibuat client untuk ruang data lokal.
- `installation_id`: identitas instalasi/perangkat untuk diagnostik dan pengelolaan sync (bukan kredensial autentikasi).
- `schema_version`: versi schema lokal untuk migrasi IndexedDB.
- `cloud_household_id`: nullable; hanya diisi setelah pengguna memilih dan menyelesaikan proses koneksi/migrasi ke household cloud.

Record inventory, categories, storage locations, shopping lists, dan stock transactions milik Guest di-scope ke `local_space_id`. Tidak boleh ada constraint yang mensyaratkan `user_id` cloud agar data lokal dapat dibuat atau dibaca. UUID client-generated memungkinkan operasi offline.

### Database cloud
Cloud D1 menyimpan data akun/household yang sudah terautentikasi. `user_id` dan `household_id` cloud hanya berlaku untuk data yang sudah di-claim/sync ke cloud. Pemetaan dari local record ID ke cloud record ID perlu stabil dan idempotent. Proses migrasi harus mencatat status batch/import dan operation ID agar dapat dilanjutkan setelah kegagalan tanpa membuat duplikasi. Pilihan “mulai dengan data cloud kosong” tidak mengirim record lokal ke D1; data lokal tetap berada di IndexedDB.

## 3. Kandidat entity

| Entity | Tujuan | Catatan |
|---|---|---|
| users | Identitas akun cloud | Detail provider/login belum diputuskan |
| households | Ruang lingkup kepemilikan inventaris | Model lokal/guest perlu keputusan |
| household_members | Relasi user dan household serta role | Owner, Member, Viewer (ADR-012) |
| categories | Kategori barang | Mendukung kategori bawaan dan custom |
| storage_locations | Lokasi penyimpanan | Scope household |
| items | Katalog barang dan agregat saldo stok saat ini | Item ID, nama, kategori, satuan dasar, minimum stock, harga, barcode, notes |\n| item_batches | Saldo stok dan tanggal kedaluwarsa per batch | Satu item memiliki banyak batch; expiry_date nullable |\n| stock_transaction_batch_allocations | Rincian batch yang terpengaruh transaksi | Menyimpan batch dan kuantitas/delta per alokasi |
| stock_transactions | Ledger perubahan stok | Stock In/Out, Purchase, Adjustment, Waste, Return |
| shopping_lists | Daftar belanja | Scope household |
| shopping_list_items | Baris barang belanja | Dapat merujuk item inventory |
| sync_operations | Idempotency/acknowledgement operasi cloud | operation_id unik per scope |
| subscriptions | Status langganan terverifikasi | Backend authoritative |
| entitlements | Hak akses fitur | Jangan dipercaya dari client |
| item_images (opsional) | Metadata objek gambar | File dapat disimpan di R2 |

## 4. Relasi konseptual

```text
users ──< household_members >── households
households ──< categories
households ──< storage_locations
households ──< items >── categories
items ──< item_batches\nitems ──< stock_transactions\nstock_transactions ──< stock_transaction_batch_allocations >── item_batches
items ──< shopping_list_items >── shopping_lists
households ──< shopping_lists
users ──< subscriptions ──< entitlements
households ──< sync_operations
items ──< item_images (optional)
```

Relasi akun-Household many-to-many disetujui melalui ADR-011. `household_members` merepresentasikan keanggotaan; user dapat tercatat pada banyak Household dan satu Household dapat memiliki banyak user. Batas pembuatan/ownership mengikuti entitlement paket (rekomendasi awal Free maksimal 1, Premium lebih dari 1), sedangkan batas keanggotaan tidak otomatis sama dan masih perlu ditetapkan. Household Guest/local tetap dapat beroperasi tanpa user cloud; migrasi ke cloud mengikuti ADR-010.

## 5. Model Household dan membership (ADR-011)

### `households`
- `id`: UUID primary key.
- `name`: nama Household.
- `created_by_user_id`: user pembuat awal (nullable bila diperlukan untuk Household Guest/local; bukan pengganti membership).
- `created_at`, `updated_at`, `deleted_at`.

### `household_members`
- `household_id`, `user_id`: foreign keys; pasangan menjadi unique key.
- `role`: enum `owner`, `member`, `viewer` (ADR-012); validasi nilai dilakukan di service dan database.
- `status`: status undangan/keanggotaan; nilai final perlu disepakati.
- `invited_by_user_id`: nullable FK ke user pengundang bila diperlukan untuk audit undangan.
- `joined_at`, `created_at`, `updated_at`.

Satu user dapat memiliki banyak baris `household_members` untuk Household berbeda; satu Household dapat memiliki banyak anggota. Batas pembuatan/ownership Household mengikuti entitlement paket, bukan dengan membatasi relasi membership. Rekomendasi awal: Free maksimal satu Household yang dibuat/dimiliki; Premium dapat membuat lebih dari satu. Batas ini tidak otomatis menjadi batas jumlah Household yang dapat diikuti. Validasi entitlement dilakukan di backend.

### Role dan batas permission (ADR-012)
- `owner`: seluruh permission, termasuk menghapus inventaris, mengelola membership/role, pengaturan, penghapusan Household, dan transfer ownership.
- `member`: read/create/update inventaris, transaksi Stock In/Out/Adjustment, pengelolaan Shopping List, dan baca riwayat transaksi; tidak boleh menghapus inventaris atau mengelola Household/membership.
- `viewer`: read-only untuk inventaris, status stok, Shopping List, dan riwayat transaksi.
- Role yang sama berlaku pada Free dan Premium. Hak fitur/kuota paket dikelola terpisah melalui entitlements.
- Household cloud harus selalu memiliki minimal satu Owner. Owner harus mentransfer ownership sebelum keluar; hanya Owner dapat mengundang/menghapus anggota atau mengubah role.
- Backend wajib memeriksa role pada setiap operasi. `stock_transactions.actor_user_id` mencatat user yang melakukan perubahan; riwayat transaksi tidak dihapus ketika membership dicabut.

## 6. Field inti (konseptual)

### items
- id: UUID primary key.
- household_id: UUID, required setelah model household disepakati.
- name: text, required.
- category_id: UUID, nullable jika kategori belum dipilih.
- storage_location_id: UUID, nullable.
- quantity: numeric/decimal, default 0, tidak boleh negatif kecuali adjustment khusus disepakati.
- unit: text/code, required.
- minimum_stock: numeric/decimal, default 0.
- purchase_price_minor: integer nullable (nilai dalam satuan minor mata uang).
- currency_code: ISO currency code bila harga disimpan.
- expiry_date: date nullable (MVP per item masih perlu persetujuan).
- barcode: text nullable.
- notes: text nullable.
- created_at, updated_at: timestamp.
- deleted_at: nullable timestamp untuk soft delete/sync.

### stock_transactions
- id: UUID primary key.
- household_id, item_id: foreign keys.
- operation_id: UUID unik untuk idempotency.
- type: enum terkontrol (stock_in, stock_out, purchase, adjustment, waste, return).
- quantity_delta: signed decimal; arti tanda harus konsisten.
- unit: unit pada saat transaksi.
- occurred_at, created_at: timestamp.
- note: nullable.
- actor_user_id: nullable untuk transaksi Guest lokal; wajib untuk transaksi cloud terautentikasi dan merekam user pelaku.

Setiap transaksi harus menyimpan delta yang jelas. Adjustment menetapkan jumlah akhir fisik per batch; Stock In/Out menggunakan kuantitas positif dengan arah yang ditentukan oleh tipe transaksi. Stock Out multi-batch menyimpan alokasi batch terpisah. Transaksi posted bersifat append-only; koreksi memakai reversal/koreksi baru.

### categories dan storage_locations
- id, household_id, name, created_at, updated_at, deleted_at.
- Kategori bawaan dapat ditandai system_default; aturan edit/hapus perlu ditetapkan.

### shopping_lists dan shopping_list_items
- Daftar: id, household_id, title, status, created_at, updated_at.
- Baris: id, shopping_list_id, item_id nullable, item_name_snapshot, quantity, unit, is_checked, created_at, updated_at.
- Snapshot nama/unit menjaga daftar tetap bermakna jika item katalog berubah atau dihapus.

## 6. Primary key dan constraint

- UUID sebagai primary key lintas perangkat agar record dapat dibuat offline tanpa meminta ID server.
- UNIQUE(operation_id) untuk idempotency operasi transaksi/sinkronisasi, dengan scope unik yang disepakati.
- Foreign key untuk household, item, category, storage location, dan shopping list.
- CHECK quantity >= 0 untuk saldo item jika aturan bisnis mengizinkan; adjustment harus menggunakan transaksi koreksi yang tervalidasi.
- CHECK minimum_stock >= 0.
- CHECK quantity_delta != 0 bila transaksi nol tidak bermakna.
- Validasi enum transaksi di service dan constraint database bila didukung.

## 7. Index awal

- items(household_id, name).
- items(household_id, category_id).
- items(household_id, storage_location_id).
- items(household_id, updated_at).
- stock_transactions(item_id, occurred_at DESC).
- stock_transactions(household_id, occurred_at DESC).
- shopping_lists(household_id, status, updated_at DESC).
- shopping_list_items(shopping_list_id, is_checked).
- household_members(user_id) dan household_members(household_id, role); tambahkan validasi agar satu Household memiliki minimal satu Owner.
- sync_operations(operation_id UNIQUE) dan sync_operations(household_id, status).
- subscriptions(user_id, status) dan entitlements(user_id, feature_key).

Index final harus divalidasi dengan query nyata dan EXPLAIN; hindari index berlebihan.

## 8. Konsistensi stok dan batch\n\n- Saldo batch adalah unit operasional utama untuk validasi ketersediaan.\n- `items.quantity` merupakan agregat seluruh saldo batch dan harus diperbarui atomik bersama batch dan ledger.\n- Stock Out default memakai FEFO: expiry_date terdekat lebih dahulu; batch tanpa tanggal berada setelah batch bertanggal. Batch kedaluwarsa tidak dialokasikan otomatis.\n- Pengguna dapat mengganti alokasi secara manual. Batch kedaluwarsa memerlukan peringatan dan konfirmasi.\n- Total alokasi harus sama dengan kuantitas Stock Out dan tidak boleh melebihi saldo tiap batch.\n- Perubahan batch, agregat item, dan ledger harus atomik pada IndexedDB maupun transaksi cloud.\n\n## 8. Konsistensi stok

Saldo item harus konsisten dengan ledger transaksi. Dua pendekatan yang perlu dievaluasi:
1. Menyimpan quantity sebagai saldo terdenormalisasi di items dan memperbaruinya atomik bersama ledger.
2. Menghitung saldo dari seluruh transaksi (lebih sederhana secara audit, tetapi dapat mahal).

Rekomendasi awal: saldo tersimpan pada items untuk pembacaan cepat, dengan setiap mutasi dilakukan dalam transaksi database yang juga menulis stock_transactions. Sediakan rekonsiliasi saldo vs ledger untuk mendeteksi drift. Aturan ini harus ditinjau saat TASK-402/Phase 6.

## 9. Strategi migrasi

- Simpan migration SQL berurutan dan immutable di direktori backend yang ditentukan saat TASK-401/402, misalnya `backend/migrations/0001_initial_schema.sql`.
- Setiap migration memiliki nomor unik dan hanya dijalankan sekali.
- Jangan edit migration yang sudah diterapkan; buat migration baru.
- Uji migration pada database lokal/staging sebelum produksi.
- Catat versi schema yang diterapkan.
- Perubahan schema harus menyertakan rencana kompatibilitas untuk versi client lama dan sinkronisasi offline.

## 11. Hal yang belum diputuskan

1. Model household cloud/family sharing serta kebijakan migrasi bila household cloud tujuan sudah memiliki data (pilihan import vs cloud kosong sudah disetujui).
2. Apakah kategori bawaan global atau disalin per household.
3. Batch expiry pada fase lanjutan.
4. Presisi decimal dan daftar satuan yang didukung.
5. Mata uang dan representasi harga global.
6. Aturan saldo negatif, adjustment, waste, return, dan transaksi pembelian.
7. Apakah ledger menjadi sumber kebenaran tunggal atau saldo terdenormalisasi.
8. Retensi transaksi, operasi sinkronisasi, dan data akun.

## 11. Kriteria penerimaan TASK-003

- [x] Kandidat entity dan relasi dicatat.
- [x] Primary key dan constraint awal ditentukan.
- [x] Index awal diusulkan.
- [x] Strategi migrasi didokumentasikan.
- [x] Prinsip Guest Mode tanpa user ID cloud pada data lokal dicatat.
- [ ] Model household cloud dan pemetaan/migrasi local-to-cloud disetujui sebelum migration produksi.

Blueprint ini belum boleh langsung diterjemahkan menjadi migration produksi sebelum pertanyaan terbuka diselesaikan.
