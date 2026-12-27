# Protokol Checkpoint AI Agent

## Sebelum bekerja
1. Baca PRD kanonis dan status branch main.
2. Baca PROJECT_CONTEXT, DECISIONS, TASKS dan PROGRESS di docs/ai-agent/.
3. Periksa ADR terkait dan kondisi repository aktual.
4. Bedakan keputusan ACCEPTED, rekomendasi dan pertanyaan OPEN.

## Saat bekerja
- Kerjakan detail teknis mandiri selama tidak mengubah aturan bisnis/scope yang diterima.
- Jangan mengarang isi PRD, file, hasil test, deployment atau commit.
- Perubahan bisnis, privasi, biaya, kehilangan data atau izin pengguna harus ditandai untuk persetujuan.
- Jangan membuat migration produksi sebelum requirement dan desain tervalidasi.

## Sebelum menyatakan selesai
- Jalankan pemeriksaan yang tersedia dan catat hasil aktual.
- Perbarui TASKS, PROGRESS, CHANGELOG, TEST_REPORT dan DECISIONS bila relevan.
- Verifikasi file dan branch head setelah commit.
- Catat blockers, deferred gates dan next action secara eksplisit.

## Format checkpoint
Date/branch/commit SHA; task/status; keputusan; file berubah; test PASS/FAIL/NOT RUN beserta alasan; blockers; langkah berikutnya.
