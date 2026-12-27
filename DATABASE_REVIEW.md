# Review Desain Database MyStockMate — Batch

- Tanggal: 2026-12-27
- Status: DB-REC-01 s.d. DB-REC-05 DISETUJUI melalui ADR-014
- Blueprint terkait: `docs/DATABASE.md` v0.4

## Temuan utama

1. Blueprint sebelumnya mencampur scope Guest dan Household cloud. Guest tidak memiliki `household_id` atau `user_id`; scope lokal harus memakai `local_space_id`, sedangkan D1 cloud memakai `household_id`.
2. Expiry per item sudah tidak sesuai ADR-013. Expiry harus berada pada `item_batches`.
3. Tabel `stock_transaction_batch_allocations` hanya menggambarkan alokasi, padahal Stock In, Adjustment, dan Reversal juga mengubah batch. Rekomendasi: `stock_transaction_batch_entries`.
4. Adjustment adalah target saldo akhir, bukan delta input. Batch entry perlu menyimpan saldo sebelum, saldo sesudah, dan delta hasil kalkulasi.
5. Menyimpan `items.quantity` bersamaan dengan saldo batch menciptakan dua sumber kebenaran. Rekomendasi MVP: saldo batch sebagai sumber kebenaran dan total item dihitung dengan SUM.
6. Stock Out multi-batch membutuhkan satu header transaksi dan beberapa batch entries. Semua perubahan harus atomik.
7. Status expired sebaiknya dihitung dari expiry date dan tanggal lokal yang berlaku, bukan disimpan sebagai status permanen yang dapat basi.

## Model yang direkomendasikan

```text
items
  └── item_batches (saldo + expiry per batch)
         ↑
stock_transactions
  └── stock_transaction_batch_entries
      (batch_id, quantity_before, quantity_after, quantity_delta)
```

## Keputusan yang sudah berasal dari ADR-013

- Batch adalah unit pelacakan saldo dan expiry.
- FEFO default; manual override tersedia.
- Batch expired tidak dipilih otomatis.
- Pilihan batch expired secara manual perlu warning dan confirmation.
- Stock In/Out/Adjustment, stok non-negatif, append-only ledger, reversal, dan atomic mutation.

## Rekomendasi teknis yang telah disetujui

- **DB-REC-01:** Saldo batch menjadi sumber kebenaran; total item dihitung dari SUM batch, tanpa menyimpan quantity agregat yang dapat diedit.
- **DB-REC-02:** Gunakan satu header transaksi per aksi/item dan banyak batch entries untuk semua mutasi batch.
- **DB-REC-03:** Guest data memakai local_space_id di IndexedDB; data cloud memakai household_id di D1.
- **DB-REC-04:** Batch tanpa expiry ditempatkan setelah batch bertanggal pada alokasi FEFO.
- **DB-REC-05:** Expired ditentukan dari expiry_date terhadap tanggal lokal yang berlaku; zona waktu perlu ditetapkan.

## Keputusan teknis yang masih perlu dibahas

1. Zona waktu penentuan tanggal expired.
3. Reversal jika stok batch asal sudah digunakan atau berubah.
4. Kebijakan konflik dua perangkat yang melakukan Stock Out offline pada batch sama.
5. Strategi import Guest ke Household cloud yang sudah memiliki data.

Kelima rekomendasi model batch telah disetujui melalui ADR-014. Presisi kuantitas dan katalog satuan disetujui melalui ADR-015. Tidak ada migration SQL produksi yang dibuat pada tahap review ini.


## Keputusan presisi dan unit (ADR-015)

- Kuantitas stok disimpan sebagai integer pada unit dasar: `pcs`, `g`, `ml`, atau `mm`.
- Unit konversi MVP: `kg` (1000 g), `L` (1000 ml), `m` (1000 mm), dan `cm` (10 mm).
- Konversi hanya dalam dimensi yang sama; pengguna boleh memilih unit input/tampilan.
- Nilai yang tidak dapat dikonversi tepat ke integer unit dasar ditolak, tanpa pembulatan otomatis.


## Keputusan reversal dan koreksi (ADR-017)

- Stock In dibalik dengan mengurangi batch asal; reversal penuh memerlukan saldo tersedia yang cukup, reversal parsial dapat dibatasi pada saldo tersedia.
- Stock Out dibalik dengan mengembalikan kuantitas ke batch asal, walaupun batch kini expired.
- Adjustment dibalik dengan delta kebalikan pada saldo saat ini, bukan memulihkan snapshot.
- Reversal kumulatif dibatasi per batch entry asal dan wajib idempotent.
- Validasi saldo, batch, ledger, dan outbox dilakukan atomik.
- Detail keputusan: `docs/ADR-017-REVERSAL-AND-CORRECTION.md`.
