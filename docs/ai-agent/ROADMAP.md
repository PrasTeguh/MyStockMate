# Roadmap MyStockMate

Task IDs and exact names must follow Part 7 of canonical PRD v3.0. This document does not replace the PRD.

| Phase | Name | Goal |
|---|---|---|
| 0 | Project Foundation | PRD analysis, architecture, database, repository and AI-agent operating docs |
| 1 | UI/UX Design in Figma | Research, design system, themes, components, screens, prototype and handoff |
| 2 | Frontend Foundation | Native ES Modules structure, design tokens, theme, components, navigation and PWA |
| 3 | Frontend MVP Modules | IndexedDB, inventory, stock transactions, monitoring, shopping list, dashboard and local backup |
| 4 | Backend Foundation | Cloudflare environment, D1, API, authentication, user and Household |
| 5 | Backend Feature Modules | Inventory, transaction, shopping, backup/sync and approved supporting APIs |
| 6 | Offline Sync & Data Consistency | Outbox, sync engine, conflict resolution and integrity |
| 7 | Premium & Monetization | Entitlements and billing only after pricing/limits approval |
| 8 | Advanced Features | Expiry, analytics, replenishment, family sharing, barcode and Android integration |
| 9 | QA & Release | Functional, UI, offline, security, performance and production deployment |

## Dependencies
- Phase 0 baseline precedes scope-sensitive Phase 1/2 work.
- Phase 1 handoff feeds Phase 2/3.
- Phase 3 local data and Phase 4 cloud foundation may run in parallel after contracts stabilize.
- Phase 5 depends on Phase 4; Phase 6 depends on local/cloud data, API and ADR-018.
- Phase 7 depends on authentication and explicit pricing/entitlement decisions.
- QA runs continuously, not only at release.

## Status
Phase 0 technical design deliverables are prepared. Overall closeout remains conditional on restoring the canonical PRD and tracking the gates in docs/PHASE-0-TECHNICAL-BASELINE.md.
