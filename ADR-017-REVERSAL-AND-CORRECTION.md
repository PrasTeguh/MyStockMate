# ADR-017 — Reversal dan Koreksi Transaksi Stok

- Status: ACCEPTED
- Disetujui pemilik produk: 2026-12-27
- Cakupan: pembalikan transaksi stok yang telah diposting tanpa mengubah atau menghapus ledger asal.
- Terkait: ADR-013, ADR-014, ADR-015, ADR-016, `docs/BUSINESS_RULES.md`, `docs/DATABASE.md`.

## Konteks

ADR-013 menetapkan bahwa transaksi yang telah diposting bersifat append-only dan kesalahan diperbaiki melalui reversal/koreksi baru. ADR-014 menetapkan satu header transaksi dengan satu atau beberapa batch entries. Karena setiap jenis transaksi mengubah saldo dengan arah berbeda, reversal harus membalik dampak kuantitas asal, bukan sekadar mengembalikan saldo ke snapshot lama.

## Keputusan yang disetujui

1. **Transaksi asal tidak pernah diedit atau dihapus.** Reversal dicatat sebagai transaksi baru bertipe `reversal`, dengan referensi ke transaksi asal. Ledger asal dan reversal tetap dapat ditelusuri.
2. **Pembalikan dilakukan pada batch asal.** Setiap reversal entry merujuk batch yang sama dengan entry transaksi asal. Batch historis tidak boleh dihapus selama masih dirujuk ledger.
3. **Stock In:** reversal mengurangi saldo batch asal sebesar kuantitas yang dibalik. Reversal penuh hanya dapat dilakukan jika saldo batch saat ini masih mencukupi untuk mengurangi seluruh kuantitas Stock In asal yang belum dibalik. Jika saldo tidak cukup, sistem boleh menawarkan reversal parsial maksimal sebesar saldo yang tersedia; pengguna harus melihat dan mengonfirmasi kuantitas parsial. Sisa yang tidak dapat dibalik ditangani sebagai transaksi koreksi terpisah dengan catatan.
4. **Stock Out:** reversal menambahkan kembali kuantitas ke batch asal. Pengembalian ini tidak dialihkan ke batch lain dan tidak boleh mengubah/menghapus transaksi setelahnya. Jika batch asal kini berstatus expired, saldo tetap dikembalikan ke batch tersebut; status expiry dan pengecualian FEFO tetap mengikuti ADR-016 dan ADR-013.
5. **Adjustment:** reversal menerapkan delta kebalikan dari Adjustment asal, bukan menetapkan ulang saldo ke snapshot `quantity_before_base`. Contoh: Adjustment mengubah saldo 8 menjadi 5 (delta -3), reversal menambahkan 3 ke saldo saat ini. Jika delta kebalikan akan membuat saldo negatif, reversal penuh ditolak; pengguna dapat melakukan koreksi baru dengan kuantitas yang valid.
6. **Reversal parsial dan batas kuantitas:** sistem melacak jumlah yang telah dibalik per batch entry asal. Akumulasi reversal tidak boleh melampaui kuantitas yang dapat dibalik dari entry asal. Reversal penuh kedua atau reversal berlebih harus ditolak.
7. **Idempotensi:** setiap perintah reversal memiliki operation ID/idempotency key. Pengiriman ulang operasi yang sama tidak boleh membuat reversal atau mutasi saldo duplikat.
8. **Validasi dan atomisitas:** validasi saldo terkini, batas reversal, perubahan batch, reversal header, batch entries, dan outbox lokal (bila ada) harus dilakukan secara atomik. Cloud backend menjadi otoritas validasi transaksi Cloud.
9. **Koreksi bukan pengganti diam-diam reversal:** bila pembalikan matematis transaksi asal tidak lagi tepat atau tidak dapat dilakukan, sistem tidak memaksakan perubahan saldo. Pengguna membuat transaksi koreksi baru (misalnya Stock In, Stock Out, atau Adjustment) dengan alasan/catatan dan referensi transaksi asal bila relevan.

## Contoh perilaku

- Stock In 10 pcs; saldo batch sekarang 6 pcs: reversal penuh 10 pcs ditolak. Reversal parsial maksimal 6 pcs dapat ditawarkan; sisa 4 pcs memerlukan koreksi terpisah bila masih diperlukan.
- Stock Out 4 pcs dari batch A: reversal mengembalikan 4 pcs ke batch A, bukan batch lain.
- Adjustment dari 8 menjadi 5 pcs: delta asal -3; reversal menambahkan 3 pcs ke saldo batch saat ini, bukan menetapkan saldo menjadi 8.
- Jika Stock Out dibalik ke batch yang sudah expired, stok tetap tercatat pada batch tersebut dan tidak otomatis eligible untuk FEFO normal.

## Konsekuensi data dan implementasi

- `stock_transactions.reversal_of_transaction_id` menghubungkan reversal ke transaksi asal; transaksi koreksi biasa dapat menyimpan referensi asal secara opsional bila model relasi mendukungnya.
- Batch entries reversal mencatat saldo sebelum, saldo sesudah, dan delta aktual pada saat reversal.
- Sistem memerlukan validasi kumulatif reversal per entry asal dan perlindungan idempotensi.
- Reversal multi-batch tetap menggunakan satu header reversal untuk satu transaksi asal/item dengan beberapa batch entries.
- UI harus menampilkan kuantitas asal, kuantitas yang telah dibalik, sisa yang dapat dibalik, dampak per batch, serta konsekuensi expiry sebelum konfirmasi.
- Reversal harus diuji untuk Stock In, Stock Out, Adjustment positif/negatif, reversal parsial, reversal berulang, perubahan saldo setelah transaksi asal, batch expired, dan retry operasi.

## Di luar keputusan ini

Kebijakan konflik sinkronisasi multi-device, retensi ledger, dan jenis transaksi tambahan seperti waste/return/purchase tetap terbuka. ADR ini tidak menetapkan migration SQL final.
