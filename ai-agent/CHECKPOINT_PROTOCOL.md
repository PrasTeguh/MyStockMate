# Protokol Checkpoint AI Agent

Protokol ini mengikuti Part 6.4 PRD. Checkpoint harus tersimpan di GitHub, bukan hanya di percakapan.

## Kapan dibuat
- Setelah setiap task selesai.
- Jika task belum selesai tetapi sesi akan dihentikan, simpan status IN_PROGRESS beserta pekerjaan tersisa.

## Langkah wajib
1. Periksa perubahan dan acceptance criteria.
2. Jalankan pemeriksaan/pengujian yang relevan; catat yang tidak dapat dijalankan.
3. Perbarui `TASKS.md` dengan status dan hasil.
4. Perbarui `PROGRESS.md` dengan phase/task aktif, hasil, sisa pekerjaan, isu, dan next task.
5. Perbarui `CHANGELOG.md` bila ada perubahan source code atau dokumentasi bermakna.
6. Perbarui `ARCHITECTURE.md` bila arsitektur berubah.
7. Perbarui `TEST_REPORT.md` bila ada pengujian.
8. Commit perubahan ke GitHub dan verifikasi branch menunjuk commit tersebut.

## Format
`CHECKPOINT — [TASK ID]`

- Task Completed / Current Status:
- Files Created:
- Files Modified:
- Implementation Summary:
- Tests Performed:
- Test Results:
- Known Issues:
- Remaining Work:
- Next Task:
- Commit Reference:

## Aturan integritas
- Jangan tandai DONE jika acceptance criteria belum terpenuhi.
- Jangan menyebut test PASS jika tidak dijalankan atau tidak diverifikasi.
- Jangan mengisi hasil aktual dengan perkiraan.
- Jangan mengubah keputusan PROPOSED/OPEN menjadi ACCEPTED tanpa persetujuan.
- Jika commit gagal, catat bahwa checkpoint belum tersimpan di GitHub.
