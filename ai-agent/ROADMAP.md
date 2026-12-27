# Roadmap Pengembangan MyStockMate

Sumber task dan nama fase mengikuti Part 7 PRD. Status diperbarui 2026-12-26.

## Prinsip urutan
Urutan Phase adalah roadmap utama, tetapi task dapat paralel jika dependency terpenuhi. Jangan melewati dependency teknis. QA dilakukan sepanjang pengembangan, bukan hanya pada Phase 9.

## Fase dan task

| Phase | Nama | Task |
|---|---|---|
| 0 | Project Foundation | TASK-001 PRD Analysis; TASK-002 Technical Architecture; TASK-003 Database Planning; TASK-004 GitHub Repository Setup; TASK-005 AI Agent Documentation Setup |
| 1 | UI/UX Design in Figma | TASK-101 Design Research; TASK-102 Design System; TASK-103 Theme Design; TASK-104 Component Library; TASK-105 Main Screen Design; TASK-106 Advanced Screen Design; TASK-107 Interaction Prototype; TASK-108 Design Handoff |
| 2 | Frontend Foundation | TASK-201 Project Structure; TASK-202 Design Token Implementation; TASK-203 Theme Engine; TASK-204 UI Component System; TASK-205 Navigation System; TASK-206 PWA Configuration |
| 3 | Frontend MVP Modules | TASK-301 IndexedDB Architecture; TASK-302 Inventory UI; TASK-303 Stock Transaction UI; TASK-304 Stock Monitoring; TASK-305 Shopping List UI; TASK-306 Dashboard; TASK-307 Local Backup |
| 4 | Backend Foundation | TASK-401 Cloudflare Environment Setup; TASK-402 Database Implementation; TASK-403 API Foundation; TASK-404 Authentication; TASK-405 User & Household |
| 5 | Backend Feature Modules | TASK-501 Inventory API; TASK-502 Transaction API; TASK-503 Shopping API; TASK-504 Backup & Sync API; TASK-505 Image Storage; TASK-506 Notifications |
| 6 | Offline Sync & Data Consistency | TASK-601 Offline Transaction Queue; TASK-602 Synchronization Engine; TASK-603 Conflict Resolution; TASK-604 Data Integrity |
| 7 | Premium & Monetization | TASK-701 Entitlement System; TASK-702 Premium UI; TASK-703 Google Play Billing; TASK-704 Backend Subscription |
| 8 | Advanced Features | TASK-801 Expiry Management; TASK-802 Consumption Analytics; TASK-803 Smart Replenishment; TASK-804 Family Sharing; TASK-805 Barcode; TASK-806 Android Integration |
| 9 | QA & Release | TASK-901 Functional Testing; TASK-902 UI/UX Testing; TASK-903 Offline Testing; TASK-904 Security Testing; TASK-905 Performance Testing; TASK-906 Production Deployment |

## Dependency utama

- Phase 0 menghasilkan scope, arsitektur, blueprint data, struktur repo, dan protokol kerja sebagai dasar fase berikutnya.
- Phase 1 menghasilkan desain dan handoff yang diperlukan implementasi UI Phase 2–3. Persiapan teknis non-visual dapat berjalan paralel jika tidak mengunci asumsi desain.
- TASK-301 (IndexedDB) perlu diselaraskan dengan blueprint database sebelum modul data Phase 3.
- Phase 3 dan Phase 4 dapat berjalan paralel setelah kontrak domain/data minimum disepakati; jangan integrasikan API sebelum kontrak stabil.
- Phase 5 bergantung pada fondasi Phase 4.
- Phase 6 memerlukan model data lokal/cloud, API, identitas operasi, dan aturan konflik yang stabil.
- Phase 7 memerlukan autentikasi, verifikasi purchase backend, dan keputusan harga/entitlement.
- Phase 8 dapat dikerjakan per modul setelah dependensi domain terkait siap.
- Phase 9 menguji setiap increment; deployment produksi menunggu seluruh acceptance dan keputusan operasional.

## Prioritas awal
P0: keputusan MVP, guest/account, household ownership, aturan transaksi/stok, model expiry, unit.
P1: API contract, sync conflict, deployment target, backup format.
P2: harga dan batas Premium, retensi data, analytics detail.

## Status Phase 0
TASK-001: DONE.
TASK-002: IN_PROGRESS — proposal tersedia, menunggu persetujuan.
TASK-003: IN_PROGRESS — blueprint tersedia, menunggu persetujuan.
TASK-004: DONE untuk dokumentasi/struktur yang dapat diverifikasi; branch protection dan hosting production belum dikonfigurasi.
TASK-005: DONE.
Phase 0: IN_PROGRESS — belum memenuhi persetujuan arsitektur dan database.
