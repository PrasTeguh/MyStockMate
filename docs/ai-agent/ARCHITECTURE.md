# Referensi Arsitektur AI Agent

Dokumen arsitektur teknis utama: [../ARCHITECTURE.md](../ARCHITECTURE.md).
Blueprint data: [../DATABASE.md](../DATABASE.md).

## Ringkasan
- PWA frontend: HTML/CSS/Vanilla JS ES Modules.
- Local-first data: IndexedDB.
- Offline shell: Service Worker.
- Cloud API: Cloudflare Workers.
- Cloud relational DB: Cloudflare D1.
- Optional object storage: Cloudflare R2.
- Optional async jobs: Cloudflare Queues.

## Batas layer
UI → feature module → domain/application service → repository adapter → IndexedDB/API client.
Backend: API route → authentication/authorization → validation/domain service → D1/R2/Queues.

## Status
Proposal Phase 0. Belum menjadi implementasi backend dan menunggu keputusan terbuka pemilik produk.


## Kebijakan sinkronisasi stok (ADR-018)
- Cloud server adalah sumber kebenaran; tidak menggunakan last-write-wins berdasarkan timestamp perangkat.
- Resolusi Hybrid: retry otomatis hanya untuk kegagalan sementara/operasi yang tetap valid tanpa mengubah maksud pengguna.
- Maksimal 5 retry per rangkaian dengan exponential backoff + jitter; HTTP 429 mengikuti Retry-After.
- Semua retry menggunakan operation_id yang sama; operasi yang hasilnya belum diketahui diperiksa sebelum tindakan lain.
- Konflik bisnis ditolak; jumlah/alokasi tidak diubah diam-diam. Operasi yang ditolak dipertahankan dan diselesaikan melalui transaksi baru.
- Stock Out multi-batch all-or-nothing; validasi, mutasi batch, ledger, dan acknowledgement idempotency atomik.
- Detail kebijakan: `docs/ADR-018-SYNC-CONFLICT-POLICY.md`.
