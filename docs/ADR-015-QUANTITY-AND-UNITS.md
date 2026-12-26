# ADR-015 — Quantity Precision and Unit Catalog

- Status: ACCEPTED
- Disetujui pemilik produk: 2026-12-27
- Cakupan: representasi kuantitas stok, satuan dasar, dan konversi unit MVP.
- Terkait: ADR-013, ADR-014, `docs/BUSINESS_RULES.md`, `docs/DATABASE.md`.

## Konteks

Model database batch memerlukan representasi kuantitas yang presisi, konsisten, dan aman untuk operasi offline maupun cloud. Floating-point berisiko menimbulkan galat pembulatan, sedangkan konversi lintas dimensi dapat menghasilkan kuantitas yang tidak bermakna tanpa informasi tambahan.

## Keputusan yang disetujui

1. **Simpan kuantitas stok sebagai integer.** Saldo batch, jumlah mutasi, target Adjustment, dan nilai kuantitas lain yang memengaruhi stok dinormalisasi ke bilangan bulat pada unit dasar.
2. **Gunakan unit dasar terkecil berikut pada MVP:**
   - `pcs` — jumlah/buah.
   - `g` — massa.
   - `ml` — volume.
   - `mm` — panjang.
3. **Gunakan katalog konversi sistem yang terkurasi.** Konversi hanya diizinkan dalam dimensi yang sama. Konversi MVP:
   - `kg` → `g`: faktor 1000.
   - `L` → `ml`: faktor 1000.
   - `m` → `mm`: faktor 1000.
   - `cm` → `mm`: faktor 10.
   - Unit dasar memiliki faktor 1 terhadap dirinya sendiri.
4. **Pisahkan unit penyimpanan dari unit input/tampilan.** Pengguna dapat memilih unit input/tampilan yang lebih familier, sedangkan sistem menormalisasi kuantitas ke unit dasar sebelum menghitung saldo. Item menyimpan `base_unit_code` dan preferensi `display_unit_code`.
5. **Tolak nilai yang tidak dapat direpresentasikan secara tepat.** Jika konversi menghasilkan pecahan unit dasar, validasi menolak input. Sistem tidak boleh membulatkan otomatis.
6. **Tidak mendukung unit pecahan terkecil pada MVP.** Contoh: 0,5 g, 0,5 ml, 0,5 mm, atau 0,5 pcs ditolak karena tidak dapat direpresentasikan sebagai integer unit dasar.
7. **Tidak ada konversi lintas dimensi atau konversi khusus buatan pengguna** pada baseline MVP.

## Contoh

- 2 kg = 2000 g.
- 1,5 L = 1500 ml.
- 3 pcs = 3 pcs.
- 0,5 m = 500 mm.
- 0,5 g ditolak; tidak dibulatkan menjadi 1 g.

## Konsekuensi

- Field kuantitas saldo dan batch entry menggunakan integer pada unit dasar.
- Katalog unit minimal memuat `unit_code`, nama, dimensi, dan faktor konversi ke unit dasar dimensi tersebut.
- Validasi konversi harus dilakukan sebelum mutasi saldo dan ledger.
- Batas resolusi terkecil dapat terasa kasar untuk sebagian barang khusus; dukungan presisi lebih halus memerlukan ADR baru dan perubahan schema/domain.
- ADR ini tidak menetapkan seluruh katalog unit belanja bebas atau tipe SQL final.

## Referensi

- `docs/BUSINESS_RULES.md` — aturan bisnis satuan dan konversi.
- `docs/DATABASE.md` — field kuantitas dan katalog unit.
- `docs/DATABASE_REVIEW.md` — review desain database.
