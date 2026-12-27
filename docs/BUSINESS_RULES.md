# Aturan Bisnis Inti MyStockMate

- Versi: 1.0
- Status: ACCEPTED — baseline aturan bisnis MVP
- Disetujui pemilik produk: 2026-12-27
- Cakupan: Guest/local dan Household cloud, kecuali aturan otorisasi yang berlaku pada cloud.

Dokumen ini menjadi sumber aturan domain untuk implementasi, validasi, dan pengujian MVP. Detail teknis yang belum diputuskan tetap ditandai terbuka dan tidak boleh diasumsikan sebagai keputusan produk.

## 1. Pengelolaan stok

- **Stock In** menambah stok pada satu batch tertentu.
- **Stock Out** mengurangi stok dari satu atau beberapa batch.
- **Adjustment** menetapkan jumlah akhir stok suatu batch berdasarkan hasil penghitungan fisik (absolute quantity), bukan memasukkan delta.
- Stock In dan Stock Out harus memiliki jumlah positif.
- Saldo batch dan total stok item tidak boleh negatif.
- Total stok item adalah jumlah saldo seluruh batch aktif milik item tersebut.
- Mutasi saldo batch, saldo agregat item, dan ledger transaksi harus atomik: seluruhnya berhasil atau seluruhnya gagal.

## 2. Batch dan kedaluwarsa

- Setiap item dapat memiliki banyak batch; stok dikelola dan dilacak pada tingkat batch.
- Setiap batch memiliki ID unik, item induk, saldo, dan tanggal kedaluwarsa opsional.
- Kode/nomor batch dari produsen atau pemasok dapat disimpan bila tersedia; identitas internal batch tetap menggunakan ID sistem.
- Stock In dapat membuat batch baru atau menambah saldo batch yang sudah ada jika pengguna mengidentifikasi batch yang sama.
- Tanggal kedaluwarsa dicatat per batch, bukan per item.
- Batch yang tidak memiliki tanggal kedaluwarsa tetap dapat digunakan, tetapi tidak memiliki urutan tanggal FEFO yang diketahui.
- Riwayat transaksi harus menunjuk batch yang terpengaruh.

## 3. Alokasi Stock Out: FEFO dan manual

- Metode default adalah **FEFO (First Expired, First Out)**: alokasikan dari batch dengan tanggal kedaluwarsa paling awal terlebih dahulu.
- Untuk Stock Out normal, batch yang sudah kedaluwarsa tidak dipilih otomatis.
- Batch dengan tanggal kedaluwarsa yang diketahui diprioritaskan sebelum batch tanpa tanggal kedaluwarsa; batch tanpa tanggal diletakkan setelah batch bertanggal dalam alokasi otomatis.
- Pengguna dapat mengubah alokasi secara manual dan memilih satu atau beberapa batch.
- Pemilihan batch kedaluwarsa secara manual memerlukan peringatan dan konfirmasi eksplisit.
- Sebelum disimpan, aplikasi menampilkan rincian batch dan jumlah yang akan dikurangi.
- Jika stok non-kedaluwarsa tidak mencukupi, aplikasi tidak diam-diam mengambil stok kedaluwarsa; pengguna dapat memilih batch kedaluwarsa secara manual setelah peringatan.
- Jumlah alokasi seluruh batch harus sama dengan jumlah Stock Out yang diminta.
- Total alokasi tidak boleh melebihi saldo masing-masing batch.

## 4. Riwayat transaksi dan koreksi

- Transaksi yang sudah diposting tidak dapat diedit atau dihapus permanen.
- Kesalahan transaksi diperbaiki melalui transaksi reversal/koreksi baru yang merujuk transaksi asal.
- Transaksi menyimpan jenis, jumlah perubahan, waktu kejadian/pencatatan, catatan opsional, dan aktor bila tersedia.
- Stock Out yang melibatkan beberapa batch menyimpan rincian alokasi per batch.
- Penghapusan keanggotaan tidak menghapus transaksi historis yang dibuat anggota tersebut.
- Operasi perubahan saldo dan penulisan ledger harus atomik.

### Reversal dan koreksi transaksi (ADR-017)

- Transaksi posted tidak diedit atau dihapus; reversal dicatat sebagai transaksi baru yang merujuk transaksi asal.
- Reversal Stock In mengurangi saldo batch asal. Reversal penuh memerlukan saldo batch yang cukup; reversal parsial dapat ditawarkan maksimal sebesar saldo yang tersedia dan harus dikonfirmasi.
- Reversal Stock Out mengembalikan stok ke batch asal. Jika batch telah expired, stok tetap dikembalikan ke batch itu dan tetap mengikuti aturan expiry/FEFO.
- Reversal Adjustment menerapkan delta kebalikan terhadap saldo saat ini, bukan mengembalikan snapshot saldo sebelumnya.
- Akumulasi reversal tidak boleh melebihi kuantitas yang dapat dibalik dari setiap batch entry asal.
- Perintah reversal wajib idempotent. Perubahan saldo, ledger, dan outbox harus atomik.
- Jika reversal tidak dapat dilakukan secara valid, pengguna diarahkan membuat transaksi koreksi baru dengan catatan yang menjelaskan alasannya.

## 5. Satuan dan konversi

- Setiap item memiliki satu satuan dasar.
- Nilai saldo batch disimpan dalam satuan dasar item.
- Transaksi boleh menerima satuan lain hanya jika sistem memiliki konversi yang telah didefinisikan untuk dimensi yang sama.
- MVP menggunakan daftar satuan dan faktor konversi terkurasi oleh sistem.
- Konversi lintas dimensi, misalnya berat ke volume, tidak dilakukan otomatis.
- Konversi khusus buatan pengguna tidak termasuk baseline MVP.
- Nilai transaksi harus dinormalisasi ke satuan dasar sebelum mengubah saldo.

## 6. Presisi kuantitas dan katalog satuan

Mengikuti ADR-015:
- Kuantitas stok disimpan sebagai bilangan bulat (integer) dalam satuan dasar terkecil yang didukung.
- Unit dasar penyimpanan: `pcs` untuk jumlah, `g` untuk massa, `ml` untuk volume, dan `mm` untuk panjang.
- Unit input/tampilan lain hanya boleh digunakan jika tersedia pada katalog konversi sistem dan berada dalam dimensi yang sama.
- Konversi yang disetujui: `kg` → `g` (×1000), `L` → `ml` (×1000), `m` → `mm` (×1000), dan `cm` → `mm` (×10), selain unit dasar itu sendiri.
- Pengguna dapat memilih unit tampilan/input yang berbeda dari unit penyimpanan dasar.
- Sistem menolak nilai yang tidak dapat dikonversi tepat menjadi integer unit dasar; sistem tidak boleh membulatkan otomatis.
- Pecahan unit dasar terkecil tidak didukung pada MVP (misalnya 0,5 g atau 0,5 pcs).

## 7. Penghapusan dan pengarsipan item

- Item tanpa riwayat transaksi dapat dihapus.
- Item yang memiliki riwayat transaksi tidak boleh dihapus permanen; item tersebut dapat diarsipkan.
- Item arsip tidak muncul pada daftar inventaris aktif, tetapi riwayatnya tetap dapat dibaca.
- Item arsip dapat dipulihkan.
- Pengarsipan tidak menghapus batch maupun ledger historis.

## 8. Household dan otorisasi

Mengikuti ADR-011 dan ADR-012:
- Role Household adalah Owner, Member, dan Viewer.
- Owner memiliki kendali penuh, termasuk menghapus item, mengelola anggota/role, pengaturan, dan transfer atau penghapusan Household.
- Member dapat melihat, membuat, dan memperbarui item; melakukan Stock In, Stock Out, dan Adjustment; mengelola Shopping List; serta membaca riwayat. Member tidak dapat menghapus item atau mengelola anggota/role dan pengaturan Household.
- Viewer memiliki akses baca saja ke inventaris, status stok, Shopping List, dan riwayat transaksi.
- Hanya Owner yang dapat mengundang/menghapus anggota dan mengubah role.
- Setiap Household cloud harus memiliki minimal satu Owner. Owner harus mentransfer kepemilikan sebelum keluar.
- Permission wajib diperiksa di backend; kontrol UI bukan batas keamanan.
- Transaksi cloud mencatat aktor. Guest transaction boleh tidak memiliki user cloud.

## 9. Status keputusan

Aturan di atas telah disetujui sebagai baseline bisnis MVP. Detail implementasi seperti format kode batch, zona waktu, dan desain migrasi schema tetap perlu ditetapkan pada TASK-003/TASK-301 sebelum implementasi produksi. Presisi kuantitas dan katalog satuan telah ditetapkan melalui ADR-015.


## 10. Sinkronisasi stok multi-device (ADR-018)

- Untuk Household Cloud, server adalah sumber kebenaran saldo dan hasil transaksi; Guest Mode tetap lokal.
- Operasi offline cloud masuk outbox dengan status `pending_sync`. Server memvalidasi setiap operasi terhadap saldo/versi batch terkini; urutan commit server menentukan operasi yang diterima, bukan timestamp perangkat.
- Strategi resolusi adalah Hybrid: retry otomatis hanya untuk kegagalan sementara atau operasi yang tetap valid tanpa mengubah maksud pengguna. Perubahan jumlah, batch, alokasi, baseline Adjustment, atau reversal parsial memerlukan peninjauan dan konfirmasi pengguna.
- Stock Out divalidasi terhadap saldo terbaru. Jika tidak cukup, seluruh operasi ditolak; Stock Out multi-batch all-or-nothing. Jumlah dan alokasi tidak boleh diubah diam-diam.
- Adjustment ditolak bila baseline saldo/versi batch berubah sejak pengguna membuatnya; pengguna harus memeriksa stok fisik dan membuat transaksi baru.
- Reversal divalidasi ulang berdasarkan ADR-017; reversal parsial atau perubahan tindakan memerlukan konfirmasi.
- Retry sementara maksimal 5 percobaan per rangkaian dengan exponential backoff + jitter (jadwal dasar sekitar 2, 4, 8, 16, 32 detik). HTTP 429 mengikuti `Retry-After`. Setelah batas tercapai, operasi tetap tersimpan dan menunggu pemicu sinkronisasi berikutnya.
- Semua retry menggunakan `operation_id` dan payload yang sama. Server menjamin idempotensi dan operasi yang hasilnya belum diketahui harus diperiksa berdasarkan `operation_id`.
- Operasi yang ditolak karena konflik bisnis dipertahankan sebagai catatan konflik/audit; transaksi asli tidak diedit atau dihapus. Penyelesaian dilakukan melalui transaksi baru dengan `operation_id` baru setelah pengguna meninjau dan mengonfirmasi.
- Mutasi batch, transaction header/entries, dan acknowledgement idempotency harus atomik di server. Perincian kebijakan ada di `docs/ADR-018-SYNC-CONFLICT-POLICY.md`.
