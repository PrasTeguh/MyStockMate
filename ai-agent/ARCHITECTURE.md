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
