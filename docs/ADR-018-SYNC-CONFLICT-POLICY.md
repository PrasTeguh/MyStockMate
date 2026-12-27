# ADR-018 — Kebijakan Konflik Sinkronisasi Stok Multi-Device

- Status: ACCEPTED
- Disetujui pemilik produk: 2026-12-27
- Cakupan: konflik perubahan stok lintas perangkat pada Household Cloud, termasuk operasi yang dibuat saat offline dan dikirim melalui sync outbox.
- Terkait: ADR-013, ADR-014, ADR-016, ADR-017, `docs/BUSINESS_RULES.md`, `docs/DATABASE.md`, dan `docs/ARCHITECTURE.md`.

## Konteks

Beberapa perangkat dalam satu Household dapat membuat transaksi stok secara offline. Ketika perangkat kembali online, operasi dapat tiba dengan urutan berbeda dan saldo batch di server mungkin telah berubah. Last-write-wins berdasarkan timestamp perangkat tidak aman untuk stok karena dapat menyebabkan stok negatif, kehilangan perubahan, atau alokasi batch yang tidak valid.

## Keputusan yang disetujui

### 1. Otoritas dan urutan pemrosesan
1. Untuk Household Cloud, server adalah sumber kebenaran saldo dan hasil transaksi.
2. Operasi lokal yang menunggu cloud disimpan dalam outbox dengan status `pending_sync`.
3. Server memproses operasi dengan validasi terhadap kondisi batch dan ledger terkini.
4. Operasi yang lebih dahulu berhasil divalidasi dan di-commit secara atomik menjadi acuan bagi operasi berikutnya. Timestamp perangkat tidak menentukan pemenang.
5. Operasi berikutnya selalu divalidasi ulang terhadap saldo/versi terkini; jangan menggunakan last-write-wins untuk kuantitas stok.
6. Guest Mode tetap lokal dan tidak menggunakan sinkronisasi Household Cloud.

### 2. Kebijakan per jenis operasi
- **Stock In:** dapat diterima jika payload, item, batch, scope, dan aturan bisnis valid. Pengiriman ulang operasi yang sama menggunakan idempotency yang sama.
- **Stock Out:** server memvalidasi saldo terbaru dan seluruh alokasi batch. Jika saldo tidak mencukupi, seluruh operasi ditolak; tidak ada penerimaan parsial atau pengurangan jumlah secara diam-diam.
- **Stock Out multi-batch:** all-or-nothing. Total alokasi harus sama dengan jumlah yang diminta dan setiap alokasi tidak boleh melebihi saldo batch terkini. FEFO, expiry, dan override manual tetap mengikuti ADR-013/016.
- **Adjustment:** gunakan baseline saldo/versi batch yang dilihat ketika pengguna membuat Adjustment. Jika baseline berubah sebelum commit, tolak operasi dan minta pengguna memeriksa jumlah fisik serta membuat Adjustment baru setelah konfirmasi.
- **Reversal:** validasi ulang saldo batch asal, batas reversal kumulatif per entry, dan idempotency sesuai ADR-017. Jika hanya reversal parsial yang dapat dilakukan atau tindakan/kuantitas perlu berubah, minta konfirmasi pengguna.

### 3. Strategi resolusi Hybrid
1. Sistem melakukan retry otomatis hanya untuk kegagalan sementara atau operasi yang tetap valid tanpa mengubah maksud pengguna.
2. Sistem tidak boleh mengubah kuantitas, batch tujuan, atau alokasi transaksi secara diam-diam.
3. Jika penyelesaian konflik membutuhkan perubahan jumlah, alokasi batch, baseline Adjustment, atau reversal parsial, operasi lama tidak dimodifikasi; pengguna harus meninjau kondisi terbaru dan mengonfirmasi transaksi baru.
4. Konflik aturan bisnis bukan kegagalan sementara dan tidak diulang otomatis.

### 4. Bounded Automatic Retry
- Maksimal 5 percobaan otomatis dalam satu rangkaian retry.
- Gunakan exponential backoff dengan jitter; jadwal dasar sekitar 2, 4, 8, 16, dan 32 detik.
- Gangguan jaringan/timeout dan server error sementara (HTTP 5xx) dapat di-retry.
- HTTP 429 mengikuti instruksi `Retry-After` dari server.
- Setelah 5 percobaan gagal, hentikan rangkaian tersebut dan pertahankan operasi di outbox dengan status menunggu, misalnya `retry_wait`. Operasi dapat dicoba lagi ketika koneksi pulih, aplikasi dibuka kembali, atau pengguna meminta sinkronisasi ulang.
- Batas 5 percobaan berlaku per rangkaian, bukan batas umur operasi. Operasi tidak dihapus karena batas retry tercapai.
- Konflik bisnis dan kesalahan permanen tidak di-retry otomatis.

### 5. Idempotensi dan hasil yang tidak diketahui
1. Setiap operasi sinkronisasi memiliki `operation_id` unik dalam scope/tenant yang tepat.
2. Semua retry untuk operasi yang sama wajib memakai `operation_id` dan payload yang sama.
3. Server harus menjamin operasi yang sama tidak membuat transaksi atau mutasi saldo duplikat; permintaan berulang mengembalikan hasil operasi yang telah tercatat.
4. Jika client kehilangan koneksi dan tidak mengetahui apakah operasi sudah commit, client memeriksa status `operation_id` sebelum melakukan tindakan lain.
5. Pemeriksaan idempotency harus aman terhadap permintaan bersamaan. Detail durasi retensi record idempotency ditetapkan pada desain teknis.

### 6. Penanganan operasi yang ditolak
- Operasi yang ditolak karena konflik bisnis dipertahankan sebagai catatan konflik/audit permanen; tidak dihapus otomatis.
- Operasi asli tidak diedit atau ditimpa.
- UI menampilkan alasan penolakan dan saldo/kondisi batch terbaru yang relevan.
- Pengguna menyelesaikan konflik dengan membuat transaksi baru setelah meninjau dan mengonfirmasi perubahan.
- Transaksi/operasi baru menggunakan `operation_id` baru dan memiliki referensi ke operasi konflik asal bila model data mendukungnya.
- Untuk Stock Out multi-batch, tampilkan preview alokasi terbaru sebelum konfirmasi.
- Catatan konflik tetap dapat ditelusuri meskipun pengguna membuat transaksi pengganti.

### 7. Status operasi sinkronisasi

| Status | Makna |
|---|---|
| `pending_sync` | Menunggu pengiriman ke server |
| `syncing` | Sedang dikirim/diproses |
| `retry_wait` | Menunggu pemicu atau jadwal retry berikutnya |
| `synced` | Server mengonfirmasi operasi berhasil |
| `conflict` | Operasi ditolak karena konflik aturan bisnis |
| `failed` | Gagal permanen atau memerlukan intervensi; wajib memiliki alasan |

Kegagalan sementara setelah batas retry tetap berada pada status menunggu, bukan otomatis menjadi kegagalan permanen.

### 8. Atomisitas dan integritas
- Server memvalidasi otorisasi Household, payload, versi/baseline, saldo batch, dan aturan domain sebelum commit.
- Validasi final, mutasi batch, pembuatan transaction header dan batch entries, serta pencatatan hasil/idempotency acknowledgement harus dilakukan secara atomik.
- Stock Out multi-batch harus seluruhnya berhasil atau seluruhnya ditolak.
- Pada IndexedDB, perubahan lokal dan outbox harus berada dalam satu readwrite transaction.
- Backend Cloud adalah otoritas validasi untuk operasi Household Cloud.
- Kegagalan salah satu bagian commit tidak boleh meninggalkan saldo dan ledger dalam keadaan berbeda.

## Contoh konflik

Saldo Batch A adalah 10 pcs. Perangkat A mengirim Stock Out 7 pcs dan perangkat B mengirim Stock Out 5 pcs. Jika operasi A lebih dahulu berhasil commit, saldo server menjadi 3 pcs. Operasi B ditolak karena saldo tidak mencukupi. Sistem tidak mengubah permintaan B menjadi 3 pcs. Pengguna dapat membuat transaksi baru maksimal 3 pcs setelah meninjau saldo dan mengonfirmasi; operasi lama tetap menjadi catatan konflik.

## Konsekuensi
- Integritas saldo batch dan ledger lebih terjaga daripada pendekatan last-write-wins.
- Retry otomatis mengurangi intervensi untuk gangguan sementara.
- Pengguna tetap memegang kendali atas perubahan jumlah, batch, dan Adjustment.
- Sync service membutuhkan outbox persisten, idempotency, validasi versi/baseline, klasifikasi error, dan UI penyelesaian konflik.
- Pengujian harus mencakup operasi bersamaan, retry, timeout setelah commit, duplicate delivery, Stock Out multi-batch, Adjustment stale baseline, reversal parsial, dan pemulihan koneksi.

## Detail teknis yang tetap terbuka
Keputusan ini menetapkan kebijakan produk dan aturan domain, bukan schema fisik final. Detail berikut ditentukan sebelum implementasi sync produksi:
- Durasi retensi record idempotency dan konflik di server.
- Bentuk token/version dan mekanisme optimistic concurrency pada batch.
- Bentuk relasi antara operasi konflik dan transaksi pengganti.
- Detail payload/kontrak API dan klasifikasi error.
- UX antrean sinkronisasi dan resolusi konflik.
- Batas ukuran batch operasi outbox dan strategi retensinya.
