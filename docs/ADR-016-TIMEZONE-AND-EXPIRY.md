# ADR-016 — Timezone and Expiry Policy

- Status: ACCEPTED
- Disetujui pemilik produk: 2026-12-27
- Cakupan: sumber timezone untuk menentukan tanggal kedaluwarsa batch pada Guest Mode dan Cloud Mode.
- Terkait: ADR-009, ADR-013, ADR-014, `docs/DATABASE.md`, `docs/ARCHITECTURE.md`.

## Konteks

ADR-014 menetapkan bahwa status expired dihitung secara dinamis dari `expiry_date` terhadap tanggal kalender lokal. Agar hasilnya konsisten dan dapat diprediksi, aplikasi memerlukan aturan eksplisit tentang timezone yang menjadi acuan, terutama ketika data Cloud diakses dari beberapa perangkat dengan timezone berbeda.

## Keputusan yang disetujui

1. **Guest Mode menggunakan timezone lokal perangkat.** Tanggal kalender perangkat menjadi acuan untuk menentukan apakah batch telah expired.
2. **Cloud Mode menggunakan timezone yang ditetapkan pada Household.** Perangkat anggota tidak boleh mengubah interpretasi expiry hanya karena timezone perangkatnya berbeda.
3. **Timezone Cloud disimpan sebagai identifier IANA**, misalnya `Asia/Jakarta`, bukan offset UTC tetap. Ini memungkinkan aturan kalender dan perubahan offset timezone ditangani oleh database timezone platform.
4. **Batch dianggap expired hanya ketika tanggal lokal acuan lebih besar dari `expiry_date`.** Secara logis: `expired = local_date > expiry_date`.
5. **Tanggal expiry bersifat inklusif.** Batch dengan `expiry_date` yang sama dengan tanggal lokal saat ini tetap valid sepanjang hari kalender tersebut; batch mulai expired pada hari kalender berikutnya.

## Contoh

Untuk Household dengan timezone `Asia/Jakarta` dan batch `expiry_date = 2026-12-27`:
- Sepanjang 27 Desember 2026 waktu lokal, batch belum expired.
- Mulai 28 Desember 2026 waktu lokal, batch berstatus expired.

## Konsekuensi implementasi

- Record Guest tidak memerlukan konfigurasi timezone cloud; gunakan timezone perangkat saat operasi dilakukan.
- Household Cloud harus memiliki konfigurasi timezone IANA yang valid.
- Perubahan timezone Household mengubah interpretasi tanggal expiry untuk seluruh anggota Household secara konsisten; mekanisme pengaturan dan audit perubahan timezone perlu ditetapkan dalam desain settings.
- Perhitungan expiry harus menggunakan tanggal kalender di timezone acuan, bukan membandingkan timestamp UTC secara langsung.
- Aturan FEFO tetap mengikuti ADR-013: batch expired tidak dipilih otomatis; pemilihan manual memerlukan peringatan dan konfirmasi.
- ADR ini tidak menetapkan nilai timezone default saat Household dibuat atau kebijakan perubahan timezone setelah Household memiliki data; detail UX/default dapat ditetapkan pada desain implementasi tanpa mengubah prinsip keputusan ini.

## Referensi

- `docs/ADR-014-DATABASE-BATCH-MODEL.md`
- `docs/ADR-013-BUSINESS-RULES.md`
- `docs/DATABASE.md`
