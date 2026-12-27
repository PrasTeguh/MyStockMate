# MyStockMate

Android-focused, offline-first household inventory Progressive Web App.

## Current repository state
This repository currently contains product/architecture documentation and Figma exports. Application source code and production database migrations have not yet been added.

## Source of truth
- Product requirements: PRD MyStockMate v3.0. The canonical file must be restored; it was not present in the inspected main tree on 2026-12-27.
- Accepted decisions: docs/ADR-*.md, especially ADR-013 through ADR-019.
- Business rules: docs/BUSINESS_RULES.md.
- Architecture: docs/ARCHITECTURE.md.
- Database: docs/DATABASE.md.
- Phase 0 technical baseline: docs/PHASE-0-TECHNICAL-BASELINE.md.
- AI-agent working documents: docs/ai-agent/.

Figma exports are visual references and do not override product requirements.

## Technology baseline
- Frontend: HTML5, CSS3, native JavaScript ES Modules; no Vite/build tool.
- Local storage: IndexedDB.
- PWA: Web App Manifest and Service Worker.
- Cloud target: Cloudflare Workers API and D1.
- Durable Guest import: Cloudflare Workflows, subject to plan/limit verification.

## Repository workflow
- main is the integration branch.
- Use short-lived feature branches and reviewed pull requests.
- Supersede accepted decisions with a new ADR; do not silently change their meaning.
- SQL migrations, once deployed, are immutable; create a new migration for changes.

## Current blocker
PRD v3.0 is referenced by project documents but was not found in the current main tree during the Phase 0 audit. Restore it before Phase 0 is treated as fully closed or scope-sensitive implementation begins.
