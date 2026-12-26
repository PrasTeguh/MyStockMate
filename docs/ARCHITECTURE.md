# Arsitektur MyStockMate

- Versi dokumen: 0.1 (proposal Phase 0)
- Sumber kebutuhan: [PRD MyStockMate.md](../PRD%20MyStockMate.md) v3.0
- Status: Proposal teknis; menunggu persetujuan keputusan terbuka.

## 1. Prinsip arsitektur

- Offline First dan Mobile First.
- Frontend dan backend dipisahkan.
- UI tidak mengakses database secara langsung.
- Data lokal disimpan melalui IndexedDB.
- Semua komunikasi cloud melalui API.
- Perubahan stok menghasilkan transaksi yang dapat diaudit.
- Modul terpisah berdasarkan domain dan tanggung jawab.
- Gunakan teknologi yang ditetapkan PRD; tanpa bundler dan framework frontend besar.
- Operasi cloud harus aman diulang (idempotent) dan memvalidasi otorisasi di server.

## 2. Gambaran sistem

```text
Android Browser / Installed PWA
  ├─ UI & Feature Modules (Vanilla JS ES Modules)
  ├─ Domain / Application Services
  ├─ Local Data Layer (IndexedDB)
  ├─ Sync Outbox (pending operations)
  └─ Service Worker (app shell, static assets)
                 │ HTTPS API (when online)
                 ▼
        Cloudflare Workers API
          ├─ Authentication & Authorization
          ├─ Domain Services / Validation
          ├─ Sync & Idempotency
          ├─ Cloudflare D1 (relational data)
          ├─ Cloudflare R2 (optional images/backups)
          └─ Cloudflare Queues (optional background jobs)
```

Diagram ini adalah target konseptual, bukan bukti bahwa backend sudah tersedia.

## 3. Frontend architecture

Stack wajib:
- HTML5 dan CSS3.
- Vanilla JavaScript native ES Modules.
- IndexedDB untuk data aplikasi lokal.
- Service Worker untuk app shell/cache dan dukungan offline.
- Web App Manifest untuk instalasi PWA.

Peta struktur saat ini:
| Lokasi | Tanggung jawab |
|---|---|
| `index.html` | Dokumen aplikasi |
| `src/main.js` | Entry point dan bootstrap |
| `src/app/` | Shell aplikasi, navigasi, lifecycle UI |
| `src/components/` | Komponen UI reusable |
| `src/modules/` | Modul domain/fitur |
| `src/services/` | Adaptor penyimpanan lokal dan API |
| `src/utils/` | Fungsi murni dan helper |
| `src/styles.css` | Gaya global dan token |
| `manifest.webmanifest` | Metadata PWA |
| `sw.js` | Cache app shell dan asset statis |

Aturan dependency:
1. Komponen UI menerima data dan callback; tidak membuka IndexedDB secara langsung.
2. Modul fitur memanggil service/domain layer.
3. Service lokal mengisolasi detail IndexedDB.
4. API client menjadi satu-satunya jalur komunikasi ke Workers.
5. Utility tidak bergantung pada modul fitur.
6. Hindari circular imports dan global mutable state.

## 4. Backend architecture

Target layanan:
- Cloudflare Workers: HTTP API, validasi, autentikasi, otorisasi, dan aturan bisnis.
- Cloudflare D1: data relasional.
- Cloudflare R2: gambar/objek jika diperlukan.
- Cloudflare Queues: pekerjaan latar jika ada kebutuhan nyata.

Backend harus:
- Memvalidasi payload, tipe, rentang, dan relasi.
- Memeriksa user/household authorization pada setiap operasi.
- Menerapkan idempotency untuk operasi sinkronisasi yang dapat dikirim ulang.
- Tidak mempercayai entitlement Premium dari client.
- Menyimpan konfigurasi rahasia sebagai environment/bindings, bukan source code.

## 5. Offline-first dan sinkronisasi

### Operasi lokal
1. UI mengirim command ke domain service.
2. Domain service memvalidasi aturan bisnis.
3. Perubahan lokal disimpan secara atomik di IndexedDB.
4. Transaksi stok dan perubahan kuantitas disimpan dalam transaksi IndexedDB yang sama.
5. Jika operasi perlu dikirim ke cloud, tambahkan record ke outbox lokal dengan operation ID unik.
6. UI membaca data lokal sehingga tetap responsif saat offline.

### Sinkronisasi
1. Saat koneksi tersedia dan aplikasi aktif, sync service mengambil operasi outbox.
2. Kirim batch melalui HTTPS API dengan operation ID/idempotency key.
3. Server memvalidasi identitas, akses household, payload, dan duplikasi operasi.
4. Server menyimpan perubahan dan acknowledgement secara konsisten.
5. Client menandai operasi yang diakui; kegagalan sementara tetap antre dengan retry/backoff.
6. Konflik bisnis masuk status yang dapat direkonsiliasi; jangan diam-diam menimpa data.

Strategi konflik final belum ditetapkan. Jangan mengasumsikan last-write-wins untuk kuantitas stok. Pertimbangkan transaksi append-only dan rekalkulasi saldo, dengan aturan koreksi/adjustment yang eksplisit.

Service Worker menangani cache aplikasi, bukan menjadi satu-satunya mesin sinkronisasi data. Jangan menjanjikan eksekusi background yang tidak dijamin browser.

## 6. Alur data utama

**Operasi stok lokal:** UI → Feature Module → Domain Service → IndexedDB transaction (item + stock transaction + outbox) → UI refresh.

**Operasi cloud:** Sync Service → API Client → Workers → Auth/Validation → D1 → acknowledgement → update outbox lokal.

**Gambar:** UI → local metadata/blob bila offline → upload API bertanda tangan/terotorisasi → R2 (opsional). Detail belum final.

## 7. Keamanan dan privasi

- HTTPS untuk seluruh komunikasi cloud.
- Validasi dan otorisasi di server.
- Jangan menyimpan token rahasia di source code atau log.
- Terapkan prinsip least privilege untuk akses household.
- Data lokal harus dapat diekspor/dihapus sesuai kebijakan produk yang akan ditetapkan.
- Jangan mengirim data rumah tangga ke layanan pihak ketiga tanpa persetujuan dan dasar yang jelas.

## 8. Deployment

- GitHub Pages saat ini hanya untuk preview frontend statis.
- Backend produksi direncanakan menggunakan Cloudflare Workers.
- Pilihan frontend produksi antara Cloudflare Pages dan static asset hosting Workers masih terbuka.
- Base path dan API origin harus dikonfigurasi tanpa mengikat kode ke satu environment.

## 9. Keputusan yang masih terbuka

- Mode guest dan kapan akun diperlukan.
- Model household lokal vs household cloud.
- Kontrak API dan strategi autentikasi.
- Kebijakan konflik kuantitas.
- Strategi upload/cache gambar.
- Target hosting frontend produksi.
- Kebijakan retry, batas batch, dan retensi outbox.

## 10. Kriteria penerimaan TASK-002

- [x] Frontend architecture dan batas modul dijelaskan.
- [x] Backend Cloudflare target dijelaskan.
- [x] Alur offline dan sinkronisasi awal dijelaskan.
- [x] Data flow utama dijelaskan.
- [ ] Keputusan terbuka disetujui pemilik produk.

Status TASK-002: proposal arsitektur disusun; persetujuan final masih diperlukan.
