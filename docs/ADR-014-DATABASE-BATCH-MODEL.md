# ADR-014 — Database Batch Model

- Status: ACCEPTED
- Disetujui pemilik produk: 2026-12-27
- Cakupan: model data konseptual untuk inventaris, transaksi batch, dan pemisahan ruang data Guest/Cloud.
- Terkait: ADR-009, ADR-010, ADR-013, `docs/DATABASE.md`, `docs/BUSINESS_RULES.md`.

## Konteks

Blueprint database v0.2 mengajukan lima rekomendasi teknis untuk menjaga konsistensi saldo batch, ledger transaksi, scope Guest/Cloud, urutan FEFO, dan penentuan status kedaluwarsa.

## Keputusan yang disetujui

1. **Saldo batch adalah sumber kebenaran.** Saldo total item dihitung dari penjumlahan saldo batch. MVP tidak menyimpan `items.quantity` sebagai nilai agregat yang dapat diedit. Cache agregat hanya boleh dipertimbangkan kemudian sebagai nilai turunan yang diperbarui atomik dan dapat direkonsiliasi.
2. **Satu header transaksi dapat memiliki banyak batch entries.** Satu aksi bisnis untuk satu item dicatat pada satu `stock_transactions` header. Semua batch yang berubah dicatat pada `stock_transaction_batch_entries`, termasuk Stock In, Stock Out, Adjustment, dan Reversal. Stock Out multi-batch memakai satu header dan beberapa entries.
3. **Scope Guest dan Cloud dipisahkan.** Data Guest di IndexedDB menggunakan `local_space_id` dan tidak memerlukan `user_id` atau `household_id` cloud. Data Cloud menggunakan `household_id` di D1. Cache lokal untuk data Cloud tetap mempertahankan `household_id`.
4. **Batch tanpa expiry ditempatkan setelah batch bertanggal pada FEFO otomatis.** Di antara batch yang eligible dan tidak expired, batch dengan expiry date terdekat diprioritaskan; batch tanpa tanggal berada setelah seluruh batch bertanggal. Ketentuan manual override dan expired batch tetap mengikuti ADR-013.
5. **Status expired dihitung, bukan disimpan permanen.** Penentuan expired berasal dari `expiry_date` dibandingkan tanggal kalender lokal yang berlaku. Kebijakan zona waktu yang menjadi acuan masih terbuka dan harus diputuskan sebelum implementasi produksi.

## Konsekuensi

- Total stok item merupakan agregat turunan dari saldo batch.
- Mutasi batch, header transaksi, batch entries, dan outbox lokal harus ditulis atomik.
- Validasi backend tetap diperlukan untuk transaksi Cloud dan operasi sinkronisasi.
- Detail tipe SQL, presisi kuantitas, unit catalog, timezone, reversal edge cases, dan konflik sync belum diputuskan oleh ADR ini.
- ADR ini menyetujui model konseptual, bukan migration SQL final atau izin untuk menjalankan migration produksi.

## Referensi

- `docs/DATABASE.md` — Database Blueprint.
- `docs/DATABASE_REVIEW.md` — Review dan rekomendasi database.
- `docs/ARCHITECTURE.md` — Domain stok, batch, dan kedaluwarsa.
