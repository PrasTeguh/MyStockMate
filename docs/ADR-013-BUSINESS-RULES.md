# ADR-013 — Aturan Bisnis Inti Stok dan Batch

- Status: ACCEPTED
- Tanggal keputusan: 2026-12-27
- Pemilik keputusan: Product Owner
- Konteks: MyStockMate MVP memerlukan definisi konsisten untuk transaksi stok, batch, kedaluwarsa, satuan, dan audit.

## Keputusan

1. Stock In menambah stok; Stock Out mengurangi stok; Adjustment menetapkan jumlah akhir stok fisik pada batch.
2. Stok negatif tidak diperbolehkan.
3. Semua item mengelola saldo melalui satu atau lebih batch. Tanggal kedaluwarsa disimpan per batch dan bersifat opsional.
4. Stock Out menggunakan FEFO secara default. Batch kedaluwarsa dikecualikan dari alokasi otomatis normal.
5. Pengguna dapat mengubah alokasi secara manual ke satu atau beberapa batch. Memilih batch kedaluwarsa secara manual memerlukan peringatan dan konfirmasi.
6. Aplikasi menampilkan alokasi batch sebelum transaksi disimpan; total alokasi harus sama dengan kuantitas yang diminta dan tidak melebihi saldo tiap batch.
7. Transaksi yang telah diposting bersifat append-only. Koreksi dilakukan dengan reversal/koreksi baru, bukan mengedit atau menghapus transaksi lama.
8. Perubahan saldo batch, agregat item, dan ledger transaksi harus atomik.
9. Setiap item memiliki satu satuan dasar. MVP menggunakan konversi satuan terkurasi dalam dimensi yang sama; tidak ada konversi otomatis lintas dimensi.
10. Item tanpa riwayat transaksi dapat dihapus. Item yang memiliki riwayat transaksi harus diarsipkan, bukan dihapus permanen.
11. Household menggunakan role Owner, Member, dan Viewer sesuai ADR-012.

## Aturan FEFO yang lebih rinci

- Batch dengan tanggal kedaluwarsa paling awal dipilih lebih dahulu.
- Batch bertanggal diprioritaskan sebelum batch tanpa tanggal kedaluwarsa.
- Batch yang sudah kedaluwarsa tidak otomatis dipilih.
- Jika stok non-kedaluwarsa tidak mencukupi, pengguna dapat memilih batch kedaluwarsa secara manual setelah peringatan dan konfirmasi.
- Alokasi manual dapat menggunakan beberapa batch dan harus divalidasi terhadap saldo masing-masing batch.

## Konsekuensi

- Model data membutuhkan entity batch dan rincian alokasi transaksi ke batch.
- Saldo item merupakan agregasi saldo batch.
- Stock Out multi-batch harus dapat menghasilkan beberapa baris alokasi yang terhubung ke satu transaksi bisnis.
- UI Stock Out membutuhkan pratinjau alokasi FEFO dan kemampuan mengubah alokasi.
- Pengujian harus mencakup FEFO, batch tanpa tanggal, batch kedaluwarsa, alokasi multi-batch, stok tidak cukup, dan idempotensi.
- Database blueprint dan arsitektur perlu mencerminkan keputusan ini sebelum migration produksi.

## Di luar keputusan ini

Presisi kuantitas, daftar satuan final, kebijakan batch code, penanganan stok rusak/waste/return, serta konflik sinkronisasi multi-device belum diputuskan.
