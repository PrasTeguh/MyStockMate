# Konteks Proyek MyStockMate

## Sumber kebenaran
1. `PRD MyStockMate.md` adalah acuan utama kebutuhan produk dan roadmap.
2. Dokumentasi `docs/ai-agent/` menyimpan konteks kerja, keputusan, task, dan progress.
3. Figma adalah acuan visual/interaksi; bukan pengganti requirement PRD.
4. GitHub `main` adalah sumber riwayat kode dan dokumentasi yang sudah dicatat.

## Produk
MyStockMate/StockMate adalah Android-focused PWA untuk inventaris rumah tangga, target Indonesia dan global, model Freemium.

## Teknologi wajib PRD
- Frontend: HTML5, CSS3, Vanilla JavaScript ES Modules.
- Local data: IndexedDB.
- PWA: Service Worker dan Web App Manifest.
- Backend: Cloudflare Workers.
- Database cloud: Cloudflare D1.
- R2 dan Queues bila diperlukan.
- Tidak menggunakan Vite/build tool atau framework frontend besar; keputusan proyek adalah tanpa Vite.

## Prinsip
Offline First, Mobile First, Fast/Lightweight, Privacy Focused, modular, maintainable, dan konsisten dengan Figma.

## Aturan kerja AI Agent
- Baca PRD dan dokumentasi progres sebelum memulai.
- Periksa file yang sudah ada; jangan membuat ulang atau menghapus tanpa alasan.
- Kerjakan berdasarkan Task ID dan dependency.
- Jangan mengarang requirement; catat asumsi dan pertanyaan terbuka.
- Jangan mengubah teknologi utama atau skema data tanpa keputusan terdokumentasi.
- Jangan mengklaim test/fitur selesai tanpa verifikasi.
- Setelah task selesai, perbarui TASKS, PROGRESS, CHANGELOG bila relevan, TEST_REPORT bila ada pengujian, dan simpan checkpoint ke GitHub.
- Desain Figma mengarahkan visual; scope tetap mengikuti PRD.

## Status saat dibuat
- PRD: v3.0, status Draft — Development Specification.
- Phase aktif: 0 — Project Foundation.
- TASK-001: selesai (analisis terdokumentasi).
- TASK-002: proposal disusun, menunggu persetujuan keputusan terbuka.
- TASK-003: model konseptual batch, presisi/unit, timezone/expiry, reversal, dan kebijakan konflik sync disetujui melalui ADR-014 s.d. ADR-018; policy import Guest-to-Cloud disetujui melalui ADR-019; rancangan teknis awal tersedia di `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md`, sedangkan schema fisik final, API, dan migration masih terbuka.
- TASK-004: struktur dan dokumentasi dasar ditinjau; strategi branch didokumentasikan.
- TASK-005: dokumentasi agent dibuat.
