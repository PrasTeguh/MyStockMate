# Daftar Task MyStockMate

Status: DONE / IN_PROGRESS / BLOCKED / TODO. Tanggal status terakhir: 2026-12-27.

## Format task
- **ID / Nama**
- Tujuan dan ruang lingkup
- Priority: P0 / P1 / P2
- Dependencies
- Can run in parallel
- Blocking
- Acceptance criteria
- Status dan checkpoint

## Phase 0 — Project Foundation

### TASK-001 — PRD Analysis
- Priority: P0
- Dependencies: none
- Can run in parallel: tidak untuk task arsitektur final; analisis menjadi inputnya.
- Blocking: TASK-002, TASK-003, Phase 1 scope.
- Deliverable: `docs/PRD_ANALYSIS.md`.
- Acceptance: MVP candidate, Free/Premium, technical constraints, unclear requirements, risks tercatat.
- Status: DONE. Scope MVP disetujui sebagai subset Free Plan (ADR-008).

### TASK-002 — Technical Architecture
- Priority: P0
- Dependencies: TASK-001.
- Can run in parallel: sebagian dengan TASK-003.
- Blocking: frontend/backend implementation dan sync design.
- Deliverable: `docs/ARCHITECTURE.md`.
- Acceptance: frontend, backend, offline strategy, data flow, Cloudflare integration dijelaskan dan disetujui.
- Status: IN_PROGRESS — proposal ditulis; Guest Mode (ADR-009) dan pilihan import Guest atau mulai dengan cloud kosong (ADR-010) disetujui; relasi akun-Household many-to-many telah disetujui (ADR-011); model role dasar telah disetujui melalui ADR-012 (Owner, Member, Viewer); detail entitlement/batas keanggotaan masih terbuka; kebijakan Guest-to-Cloud Import disetujui melalui ADR-019 dan rancangan teknis awal tersedia di `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md`; aturan bisnis inti stok/batch ditetapkan melalui ADR-013.

### TASK-003 — Database Planning
- Priority: P0
- Dependencies: TASK-001; perlu sinkron dengan TASK-002.
- Can run in parallel: sebagian dengan TASK-002.
- Blocking: TASK-301, TASK-402, API dan sync.
- Deliverable: `docs/DATABASE.md`.
- Acceptance: entities, relations, PK, indexes, migration strategy disepakati.
- Status: IN_PROGRESS — blueprint ditulis; ruang data lokal Guest serta pilihan import vs cloud kosong dicatat; relasi akun-Household many-to-many telah disetujui (ADR-011); model role dasar telah disetujui melalui ADR-012 (Owner, Member, Viewer); model konseptual batch v0.3 disetujui melalui ADR-014 (DB-REC-01 s.d. DB-REC-05); rancangan teknis awal import/staging/API tersedia di `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md`, tetapi schema fisik final dan migration belum dibuat; kebijakan Guest-to-Cloud Import disetujui melalui ADR-019; presisi kuantitas/unit disetujui melalui ADR-015, kebijakan timezone/expiry melalui ADR-016, reversal/koreksi melalui ADR-017, serta konflik sinkronisasi melalui ADR-018.

### TASK-004 — GitHub Repository Setup
- Priority: P0
- Dependencies: TASK-001.
- Can run in parallel: sebagian dengan TASK-002/003.
- Blocking: kolaborasi dan implementasi terkelola.
- Deliverable: struktur repo, README, dokumentasi, branch strategy.
- Acceptance: struktur dan dokumen tersedia; branch strategy tercatat.
- Status: DONE untuk struktur/dokumentasi. Branch protection belum diterapkan.

### TASK-005 — AI Agent Documentation Setup
- Priority: P0
- Dependencies: TASK-001 dan struktur repo.
- Can run in parallel: setelah format task/checkpoint disepakati.
- Blocking: kelanjutan lintas sesi dan pencatatan progress.
- Deliverable: delapan file wajib di `docs/ai-agent/`.
- Acceptance: konteks, roadmap, task, progress, architecture, decisions, changelog, test report dan checkpoint protocol tersedia.
- Status: DONE.

### TASK-003 checkpoint — Guest Import technical design
- Status: IN_PROGRESS — rancangan teknis awal dibuat di `docs/GUEST-TO-CLOUD-IMPORT-DESIGN.md`; belum ada SQL migration atau source-code implementation.
- Deliverables: tabel import/staging/mapping/chunk/error, visibility gate, Workflow orchestration, API route proposal, Guest IndexedDB lock, retry/cancel/recovery flow.
- Open: authorization role, image binary scope, retention, entitlement/size limits, actor provenance, final physical SQL and tests.

## Phase 1 — UI/UX Design in Figma
TASK-101 sampai TASK-108: TODO. Lihat task breakdown resmi di PRD Part 7.

## Phase 2–9
TASK-201 sampai TASK-906: TODO. Nama dan ruang lingkup resmi mengikuti PRD Part 7; jangan mengganti ID/nama task tanpa revisi PRD.
