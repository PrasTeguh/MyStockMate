# Phase 0 — Technical Baseline & Exit Review

- Version: 1.0
- Date: 2026-12-27
- Status: Design baseline completed; overall Phase 0 closeout remains conditional on restoring the canonical PRD and tracking the gates below.
- Scope: TASK-002 Technical Architecture and TASK-003 Database Planning.
- Authority: PRD v3.0 and accepted ADR-008 through ADR-019.

## 1. Architecture baseline

| Area | Decision | Boundary |
|---|---|---|
| Frontend | HTML5, CSS3, native JavaScript ES Modules; no Vite/build step | Static PWA; UI never accesses storage directly |
| Local persistence | IndexedDB | Guest workspace and Cloud cache remain separate scopes |
| Offline | Domain services validate locally; IndexedDB transaction atomically updates domain data, ledger and outbox | Background sync is best-effort; sync is guaranteed when app is active |
| Cloud API | Cloudflare Workers over HTTPS | All Cloud reads/writes pass through server authorization |
| Cloud database | Cloudflare D1 / SQLite | Household-scoped; server authoritative for stock |
| Durable import | Cloudflare Workflows | Long-running materialization, verification and cleanup |
| Object storage | R2 only if image/backup scope is approved | Not required for current inventory MVP baseline |
| Preview | GitHub Pages may serve static preview | Not a production API host |
| Production topology | Recommend Cloudflare Pages for static PWA + Workers API + D1 + Workflows | Recommendation only; no service provisioned |

Do not add Queues or Durable Objects to the initial import design unless load tests demonstrate a concrete need.

Frontend dependency direction: UI → feature modules → domain/application services → repositories/adapters. UI components receive data and callbacks only. Domain services own business validation. IndexedDB repository owns local transactions. API client is the only Cloud communication adapter. Service Worker caches app shell/static assets; it is not the business data source or the only sync scheduler.

## 2. Physical data model baseline

This is a design specification, not an executable production migration. Use UUID strings for IDs and UTC ISO-8601 text timestamps unless a field is a calendar date.

### Core tables

| Table | Primary key | Important fields and constraints |
|---|---|---|
| users | id | auth provider subject unique; profile metadata; timestamps |
| households | id | name; IANA timezone; timestamps |
| household_members | id | household_id, user_id, role CHECK owner/member/viewer; UNIQUE(household_id,user_id) |
| categories | id | household_id, name, archived_at, timestamps |
| storage_locations | id | household_id, name, archived_at, timestamps |
| items | id | household_id, category_id nullable, storage_location_id nullable, name, base_unit_code, display_unit_code, minimum_stock_base INTEGER >= 0, purchase_price_minor nullable, currency_code nullable, barcode/notes nullable, archived_at, timestamps |
| item_batches | id | household_id, item_id, batch_code nullable, expiry_date nullable, quantity_base INTEGER >= 0, version INTEGER >= 1, timestamps |
| stock_transactions | id | household_id, item_id, operation_id, type stock_in/stock_out/adjustment/reversal, reversal_of_transaction_id nullable, occurred_at, created_at, note, actor_user_id nullable only for imported Guest history, actor_origin |
| stock_transaction_batch_entries | id | household_id, transaction_id, item_batch_id, quantity_before_base, quantity_after_base, quantity_delta_base, batch_version_before, batch_version_after, created_at; after-before must equal delta; balances >= 0 |
| shopping_lists | id | household_id, title, status, timestamps |
| shopping_list_items | id | household_id, shopping_list_id, item_id nullable, item_name_snapshot, quantity_base INTEGER, unit_code, is_checked, timestamps |
| sync_operations | operation_id | household_id, actor_user_id, operation_type, request_hash, status, response_json, created_at, acknowledged_at; unique per household+operation |
| stock_conflicts | id | household_id, operation_id, error_code, message, current_state_json, replacement_operation_id nullable, created_at |

### Import control tables

| Table | Key | Purpose |
|---|---|---|
| guest_imports | import_id | destination Household, initiating user, source local_space_id, schema version, snapshot hash, manifest, lifecycle status, version, safe error summary and timestamps |
| guest_import_chunks | import_id + phase + chunk_key | accepted chunk hash/count and processing receipt; same key+hash is idempotent, different hash returns conflict |
| guest_import_id_map | import_id + entity_type + source_id | stable target_id and optional new Cloud operation_id; unique target per import/entity |
| guest_import_staging_records | import_id + entity_type + source_id | immutable allowlisted payload and hash before validation/materialization |
| guest_import_validation_errors | error_id | severity, entity/source record/field, stable error code, user message and suggested action |

### Tenant, ledger and visibility invariants

- Every Cloud business row is scoped by household_id; every Guest row by local_space_id. Never mix scopes.
- Imported business rows carry nullable origin_import_id; ordinary rows use NULL.
- Canonical repositories/views expose ordinary rows plus imported rows only when the linked import status is completed. Every list/detail/search/count/aggregate/history endpoint must use this gate.
- Activation is one conditional status transition to completed after all verification. D1 batches are atomic per call, not across multiple chunk calls.
- Existing Household rows are never updated or deleted by import.
- Historical Guest transactions retain actor_user_id NULL and actor_origin guest_import. Do not falsely attribute old actions to the importing user. New Cloud transactions require an authenticated actor.
- Batch balance is the source of truth; item total is SUM(batch.quantity_base). Do not add an independently editable item quantity.
- Every batch mutation increments item_batches.version. Cloud commands include expected versions for every affected batch.
- Transaction header, all batch entries, batch balance/version updates and idempotency acknowledgement commit atomically.
- Multi-batch Stock Out commits all entries or none.

### Minimum indexes

- items(household_id, archived_at, name)
- items(household_id, category_id)
- items(household_id, storage_location_id)
- item_batches(household_id, item_id, expiry_date)
- stock_transactions(household_id, item_id, occurred_at)
- UNIQUE stock_transactions(household_id, operation_id)
- stock_transaction_batch_entries(transaction_id)
- stock_transaction_batch_entries(item_batch_id)
- household_members(user_id), UNIQUE household_members(household_id,user_id)
- guest_imports(household_id,status)
- UNIQUE guest_import_chunks(import_id,phase,chunk_key)
- UNIQUE guest_import_staging_records(import_id,entity_type,source_id)
- UNIQUE sync_operations(household_id,operation_id)

Cross-row rules such as same-Household ownership, batch belongs to transaction item, at-least-one Owner, FEFO, reversal caps and ledger reconciliation must be enforced inside transactionally guarded domain services. Use triggers only when their behavior is clear and tested.

## 3. Guest-to-Cloud import execution contract

Lifecycle: prepared → uploading → queued → validating → materializing → verifying → awaiting_user_confirmation → completed. Recovery/terminal states include retry_wait, failed_validation, failed_permanent, cancel_requested and cancelled.

- One import_id identifies one immutable Guest snapshot and one destination Household. Changed snapshot or destination means a new import_id.
- Generate Cloud IDs once and persist the full source-to-target mapping before dependent rows are materialized.
- Include active/archived categories, locations, items, batches, transaction headers/entries, shopping lists/items from the selected local_space_id. Exclude cached Cloud Household records.
- Never merge by name, barcode or similarity.
- Client creates a deterministic manifest and chunk hashes. Suggested starting limits are 25–50 records and about 512 KiB per request; validate through load tests, do not treat as final product limits.
- Validate schema version, required fields, unit precision, foreign keys, item/batch ownership, entry arithmetic, non-negative balances, reversal links/caps, ledger-to-balance consistency, archived state and Shopping List links.
- Any validation issue blocks the whole import. No invalid record is silently skipped.
- Materialize in dependency order: categories/locations → items → batches → transaction headers → batch entries → reversal links → shopping lists → shopping-list items.
- Each materialized row has origin_import_id and each Workflow step has a durable idempotent receipt.
- Verify counts, mappings, relationships, batch balances, ledger, reversals, archive flags and shopping links before activation.
- Guest writes are locked in durable IndexedDB metadata. Every write transaction checks the lock; multiple tabs re-check it. Guest reads remain available.
- Keep Guest locked while the same snapshot is retryable. Unlock only after safe validation failure/cancellation cleanup or successful source disposition.
- On success, ask separately whether to keep or delete Guest source. Delete only after explicit confirmation. Keeping it means a separate, unsynced local workspace.

### Retry and cancellation

- Unknown request outcome: query import/chunk status before replay.
- Same chunk key/hash returns the previous receipt; a different hash is a conflict.
- Temporary network/timeout/5xx/429 may resume with same import_id and immutable payload; honor Retry-After. Validation failures are never auto-retried.
- Cancellation is durable: set cancel_requested, stop scheduling new work, let active D1 batch reach an atomic boundary, clean only rows/staging/maps for that import, verify zero leftovers, then mark cancelled.
- If activation wins the race, cancellation is rejected as already completed. If cancellation wins, activation is rejected.
- Failure messages include plain-language reason, affected entity/record where identifiable, corrective action and assurance that Guest source and existing Household data remain intact.
- If cleanup is interrupted, Workflow recovery resumes it. Never unlock Guest before cleanup is verified.

## 4. API contract baseline

All routes use HTTPS, authenticated session middleware and server-side Household membership/role checks. Never trust a client Household ID without checking access.

| Method | Route | Purpose |
|---|---|---|
| POST | /api/v1/households/{householdId}/guest-imports | Create immutable manifest-bound import; return import_id |
| PUT | /api/v1/guest-imports/{importId}/chunks/{chunkKey} | Upload idempotent chunk |
| POST | /api/v1/guest-imports/{importId}/upload-complete | Verify manifest/chunk completeness and start Workflow |
| GET | /api/v1/guest-imports/{importId} | Read durable status/progress/actionable errors |
| POST | /api/v1/guest-imports/{importId}/cancel | Persist cancellation request |
| POST | /api/v1/guest-imports/{importId}/source-disposition | Record keep/delete choice after verified completion |
| POST | /api/v1/households/{householdId}/stock-transactions | Idempotent stock command |
| GET | /api/v1/households/{householdId}/sync/operations/{operationId} | Read authoritative operation status |
| GET | /api/v1/households/{householdId}/items | Read visible/activated items |

Stock writes carry operation_id, item ID, transaction type, affected batch IDs, integer quantities, expected batch versions and user intent. The server calculates before/after balances; it never trusts client-supplied after-balances. Reusing an idempotency key with a different canonical request hash returns 409. Return a version token for each batch. Use cursor pagination and bounded request/response sizes.

Standard error envelope: { error: { code, message, retryable, details, request_id } }. Details are sanitized and actionable; never return SQL, stack traces or secrets.

| HTTP | Meaning | Client behavior |
|---|---|---|
| 400 | malformed request | correct request; no retry |
| 401 | unauthenticated | re-authenticate |
| 403 | Household/role denied | stop and show permission message |
| 404 | resource missing/not visible | show not found |
| 409 | stale version, key reused with changed payload, invalid lifecycle transition | refresh state; user action for business conflict |
| 422 | domain/import validation failure | show record report; correct source and create new snapshot |
| 429 | rate limited | retry after Retry-After |
| 5xx | classified temporary server failure | bounded retry; query operation/import status after unknown outcome |

## 5. Boundaries and deferred gates

- No production SQL migration is created in Phase 0. TASK-402 creates immutable, ordered migrations after this design is checked against the restored PRD and implementation environment.
- Exact auth provider/session implementation, current D1/Workflow limits and pricing, upload byte limits, final hosting/provisioning, image binary import, retention duration and Free/Premium entitlements must be verified/decided before the related production behavior is enabled.
- The role permitted to initiate a bulk Guest import remains a product/security gate. Recommended default is Owner-only, but this is not an accepted ADR.
- Do not purge import metadata, idempotency or audit records until a retention policy is approved and replay/audit obligations have expired.

## 6. Phase 0 exit checklist

- [x] Accepted product policies ADR-008 through ADR-019 documented.
- [x] Frontend/backend boundaries, offline model and data flow documented.
- [x] Physical entity/constraint/index baseline documented.
- [x] Sync versioning, idempotency and API error semantics documented.
- [x] Guest import mapping, staging, visibility, retry, cancellation and recovery documented.
- [x] Repository and AI-agent documentation baseline maintained.
- [ ] Restore canonical PRD v3.0 and verify requirement traceability; it is referenced by existing docs but absent from inspected main tree.
- [ ] Before related implementation, resolve Household entitlement/membership and role permitted to initiate bulk Guest import.
- [ ] Before production provisioning, verify authentication provider, Cloudflare plan limits/pricing, deployment configuration and retention policy.
- [ ] Verify GitHub branch protection/ruleset with repository administration access.

Technical design deliverables for TASK-002/TASK-003 are complete as a Phase 0 baseline. Do not label Phase 0 fully closed until the canonical PRD is restored and the listed gates are tracked.
