# Guest-to-Cloud Import — Technical Design

- Version: 0.1
- Status: Technical proposal for TASK-002/TASK-003; not a production migration.
- Product policy: `docs/ADR-019-GUEST-TO-CLOUD-IMPORT.md`
- Related: ADR-009, ADR-010, ADR-011, ADR-012, ADR-014, ADR-015, ADR-016, ADR-017, ADR-018, ADR-019.

## 1. Design goals

1. Import exactly one Guest Workspace (`local_space_id`) into one selected Household.
2. Preserve all supported Guest records, including archived records and stock ledger history.
3. Do not merge with, overwrite, or delete pre-existing Household records.
4. Generate new Cloud IDs and preserve every relationship through a durable source-to-target map.
5. Permit chunked transfer and materialization without exposing partial data.
6. Make retries, cancellation, and recovery safe after browser closure, network loss, or Worker interruption.
7. Keep the Guest source intact until the user explicitly chooses whether to remove it after successful verification.

This design is a proposal for the physical model and API. It does not create SQL migration files or authorize production deployment.

## 2. Recommended execution architecture

Use the existing Cloudflare Workers + D1 backend, with **Cloudflare Workflows** as the durable server-side coordinator for the long-running materialization, verification, and cleanup phases.

Responsibilities:

- **PWA / IndexedDB:** freeze Guest writes, read the selected Guest scope, prepare a deterministic manifest, and upload bounded chunks.
- **Workers API:** authenticate the user, authorize the destination Household, create/read import state, accept idempotent chunks, and accept cancellation.
- **D1:** persist import state, chunk receipts, source-to-target IDs, staged payloads, validation issues, and imported rows.
- **GuestImportWorkflow:** materialize staged records in dependency order, verify the complete result, and perform the final activation.
- **Cleanup workflow:** remove only rows owned by a cancelled import, in bounded idempotent chunks, and verify cleanup before marking it cancelled.

Do not add Queues or Durable Objects for this flow initially. Workflows already provides durable multi-step execution and retries; add another service only if load tests demonstrate a concrete need.

The browser is not responsible for keeping a long-running server import alive. Closing the PWA does not stop a Workflow. During upload, the PWA may resume sending missing chunks after it reopens; after upload completion, server-side processing continues independently.

## 3. D1 table proposal

Names below are proposed. Exact SQL types, indexes, and constraints are finalized in the physical schema review.

### 3.1 `guest_imports`

One durable row per immutable source snapshot and destination Household.

| Column | Purpose |
|---|---|
| `import_id` | UUID primary key; stable idempotency identity for the entire import |
| `household_id` | Destination Household |
| `initiated_by_user_id` | Authenticated user who initiated the import |
| `source_local_space_id` | Guest scope being imported |
| `source_schema_version` | IndexedDB schema version |
| `snapshot_hash` | SHA-256 digest of canonical manifest and ordered chunk hashes |
| `manifest_json` | Expected record counts and chunk manifest by entity |
| `status` | Durable lifecycle state |
| `progress_json` | Progress counts by phase/entity; informational, not a source of truth |
| `error_code`, `error_message` | Sanitized last failure for the user |
| `version` | Monotonic version for compare-and-set state transitions |
| `created_at`, `updated_at` | Audit timestamps |
| `cancel_requested_at`, `completed_at` | Lifecycle timestamps |

Suggested states:

- `uploading`
- `queued`
- `validating`
- `materializing`
- `verifying`
- `completed`
- `retry_wait`
- `failed_validation`
- `failed_permanent`
- `cancel_requested`
- `cancelled`

Only `completed` makes imported rows visible. Terminal states must not be silently reused for a different snapshot. A changed Guest snapshot always receives a new `import_id`.

### 3.2 `guest_import_chunks`

One receipt for each uploaded chunk.

- Composite primary key: `(import_id, phase, chunk_key)`.
- Store `payload_hash`, `record_count`, `received_at`, and optional `processed_at`.
- Repeating the same chunk key with the same hash returns the existing success result.
- Reusing a chunk key with a different hash returns a conflict; never overwrite the first accepted payload.
- Chunk receipt and all records/maps belonging to that chunk are committed in the same D1 batch.

### 3.3 `guest_import_id_map`

Durable mapping for each source identity.

- Columns: `import_id`, `entity_type`, `source_id`, `target_id`, `target_operation_id` (nullable; used for imported transaction idempotency IDs), `created_at`.
- Unique: `(import_id, entity_type, source_id)`.
- Unique: `(import_id, entity_type, target_id)`.
- Target IDs are generated server-side on first acceptance and retained for all retries.
- Foreign keys are rewritten only through this mapping. Never assume a Guest ID can be reused in Cloud.
- Transaction `operation_id` values are regenerated for the Cloud tenant and persisted in the mapping; they are not copied as Cloud idempotency keys.

### 3.4 `guest_import_staging_records`

Stores the immutable source payload until validation and materialization finish.

- Columns: `import_id`, `entity_type`, `source_id`, `target_id`, `chunk_key`, `payload_json`, `payload_hash`, `created_at`.
- Primary key: `(import_id, entity_type, source_id)`.
- Foreign key to the matching ID-map row.
- Index by `(import_id, entity_type, source_id)` and `(import_id, chunk_key)`.
- Payload is validated against an entity allowlist and schema version; never use a client-provided table or column name in SQL.
- Staging payloads are deleted after successful materialization/verification or after failed/cancelled cleanup. Keep the import header and necessary mapping/audit metadata according to the retention policy.

### 3.5 `guest_import_validation_errors`

Stores actionable validation issues.

- Columns: `error_id`, `import_id`, `severity`, `error_code`, `entity_type`, `source_record_id`, `field_path`, `user_message`, `suggested_action`, `created_at`.
- Messages must be understandable to users and must not expose SQL, stack traces, secrets, or internal server details.
- Keep the source record/field reference where available so the UI can identify the affected Guest data.
- Deduplicate repeated findings for the same import, entity, record, field, and error code.

## 4. Visibility gate: all-or-nothing without one huge D1 transaction

D1 batches are atomic **per batch call**, not across a series of separate chunk calls. Therefore, a large import must not rely on one database transaction spanning the entire import.

Recommended solution:

1. Add nullable `origin_import_id` to every imported business table: `categories`, `storage_locations`, `items`, `item_batches`, `stock_transactions`, `stock_transaction_batch_entries`, `shopping_lists`, and `shopping_list_items`.
2. Normal records have `origin_import_id = NULL`. Imported records reference their `guest_imports.import_id`.
3. Create canonical read views (or equivalent mandatory repository queries) such as `visible_items`, `visible_item_batches`, and `visible_stock_transactions`.
4. Each view includes ordinary rows with NULL `origin_import_id`, and imported rows only when the linked import status is `completed`.
5. All Household read endpoints and aggregate queries must use these views. Direct reads of base tables from feature code are prohibited.
6. After every entity is materialized and all verification checks pass, one conditional D1 update changes the import status from `verifying` to `completed`. That single state change is the activation point for all imported records.

This keeps each chunk transaction small while ensuring users never see a partial import. Existing Household records have NULL `origin_import_id` and are not changed by the import.

Required tests: every list, detail, search, count, stock aggregate, Shopping List, and transaction-history query must hide staged rows; after activation, all imported entities must become visible together.

## 5. Import phases and entity order

### Phase A — Prepare and lock Guest

- User selects the destination Household.
- Client creates a stable manifest with entity counts, chunk keys, source schema version, and chunk hashes.
- Client creates the import on the server and receives `import_id`.
- In IndexedDB, persist an import lock containing `import_id` and state. Every Guest write service checks the lock in the same IndexedDB readwrite transaction as the mutation.
- Guest UI becomes read-only. Read access remains available.
- Multi-tab clients re-check the durable lock; do not rely only on disabled buttons or in-memory state.

### Phase B — Upload immutable chunks

- Upload only records scoped to the selected `local_space_id`; explicitly exclude cached Cloud Household records.
- Use a fixed entity allowlist and deterministic chunk ordering.
- Suggested initial target: 25–50 records per HTTP chunk and a payload cap around 512 KiB, adjusted by load tests. Keep every individual D1 row below the current 2 MB row limit and each SQL statement within the current bound-parameter limit.
- Each chunk request carries `chunk_key`, `payload_hash`, and records.
- In one D1 batch: verify import is still `uploading`, create/reuse ID-map rows, insert staging records, and record the chunk receipt.
- The client may retry a chunk only with the same key and hash. A different payload requires a new snapshot/import.
- The client calls upload-complete only after every manifest chunk is acknowledged and the server confirms expected counts and snapshot hash.

### Phase C — Validate the full staged snapshot

Validate all records before inserting them into normal business tables:

- supported source schema version and required fields;
- exact unit codes and integer base-unit precision (ADR-015);
- category/location/item/batch foreign-key relationships;
- each batch belongs to the referenced item;
- every transaction entry belongs to the transaction's item and referenced batch;
- before/after/delta arithmetic and non-negative balances;
- reversal references and cumulative reversal constraints (ADR-017);
- transaction ledger consistency with each final batch balance;
- Shopping List and optional item references;
- archived state and expected entity counts.

If any validation issue exists, set `failed_validation`, persist the user-facing report, remove temporary staging payloads/maps as appropriate, and unlock Guest writes. Do not materialize or expose any imported business rows. The user fixes Guest data and starts a new snapshot with a new `import_id`.

### Phase D — Materialize hidden rows

Use the server-side Workflow to write business rows in bounded, idempotent chunks, in dependency order:

1. categories and storage locations;
2. items;
3. item batches;
4. stock transaction headers;
5. stock transaction batch entries;
6. reversal self-references after all transaction headers exist;
7. shopping lists;
8. shopping-list items.

Every inserted business row carries `origin_import_id`. Every chunk is committed atomically and records its materialization receipt. If a Workflow step is retried, it checks the receipt and does not duplicate rows.

Imported records preserve original business timestamps and archived state. Cloud IDs and transaction operation IDs are newly generated and stable for this import.

### Phase E — Verify and activate

- Compare materialized counts with the manifest for every entity.
- Verify all mapped relationships point to the expected target IDs.
- Verify batch balances, ledger entries, reversals, Shopping List links, and archived flags.
- Verify no pre-existing Household row was updated or deleted.
- If verification succeeds and status is not `cancel_requested`, atomically transition `verifying → completed`.
- If verification fails, keep all rows hidden, record a clear error, and allow safe retry or controlled cancellation.

### Phase F — User result and Guest source choice

- Show successful import summary and the destination Household.
- Keep the local Guest source intact.
- Ask separately whether the user wants to delete the local Guest copy. Only explicit confirmation permits local deletion.
- If the user keeps Guest data, unlock it as a separate, independent local workspace; it is not synchronized with the Cloud Household.
- Never delete Guest data automatically because the Cloud import succeeded.

## 6. Failure, retry, and cancellation

### Temporary technical failure

- Network interruption during upload: resume missing chunks after reopening the PWA; reuse the same import ID, chunk keys, and hashes.
- Unknown request outcome: query import/chunk status before sending another write.
- Workflow/D1 temporary failure: Workflow retries the failed durable step; every step is idempotent.
- If retry budget is exhausted, retain staged data and state as `retry_wait`; show reason and allow resume or cancellation. Keep Guest locked while the same immutable snapshot is resumable.

### Validation failure

- No automatic retry.
- Return a report with error code, affected entity/record/field, plain-language reason, and suggested correction.
- Unlock Guest after no materialized rows are visible and temporary state is safely discarded.
- Corrected data is a new snapshot and new import ID.

### Controlled cancellation

- API writes `cancel_requested` durably using a compare-and-set state transition.
- Stop accepting new upload/materialization chunks.
- An in-flight D1 batch finishes or rolls back atomically; cleanup never races an active write.
- Cleanup deletes only rows with the matching `origin_import_id`, in reverse dependency order, and only staging/map/chunk rows belonging to that import.
- Cleanup steps are idempotent and can be retried after Worker interruption.
- Verify zero staged and materialized rows remain for that import; only then set `cancelled` and unlock Guest.
- If final activation committed first, cancellation is rejected because the import is already completed. If cancellation committed first, activation is rejected.

## 7. API contract proposal

All routes require authentication and server-side membership/role authorization. Household ID from the URL is never trusted without checking membership.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/households/{householdId}/guest-imports` | Create import header from manifest; return import ID and upload instructions |
| PUT | `/api/guest-imports/{importId}/chunks/{chunkKey}` | Upload one idempotent chunk |
| POST | `/api/guest-imports/{importId}/upload-complete` | Verify manifest/chunk completeness and start Workflow |
| GET | `/api/guest-imports/{importId}` | Read status, progress, and actionable errors |
| POST | `/api/guest-imports/{importId}/cancel` | Persist cancellation request and start/resume cleanup |
| POST | `/api/guest-imports/{importId}/source-deletion-confirmation` | Record explicit user choice if Guest source is to be deleted |

Suggested error categories: `IMPORT_VALIDATION_FAILED`, `IMPORT_CHUNK_HASH_MISMATCH`, `IMPORT_NOT_RESUMABLE`, `IMPORT_CANCEL_REQUESTED`, `IMPORT_ALREADY_COMPLETED`, `HOUSEHOLD_ACCESS_DENIED`, and `IMPORT_TEMPORARY_FAILURE`.

Use HTTP 409 for state/hash conflicts, 422 for source validation errors, 403 for authorization failures, and retryable 5xx/429 handling for temporary infrastructure/rate-limit failures. Exact response JSON is finalized in API contract work.

## 8. IndexedDB Guest lock

- Persist `active_import_id` and lock state in a dedicated metadata object store.
- Every mutation transaction includes a read of that lock and aborts if the workspace is locked.
- Read-only queries remain allowed.
- On app startup, fetch import status before enabling Guest mutations.
- Do not clear the lock on timeout, app close, or offline status.
- Clear/unlock only after server confirms a safe terminal state (`failed_validation`, `cancelled`, or successful source-choice completion).

## 9. Audit and provenance note

Guest historical transactions may have no Cloud user actor. Never assign the importing user as the actor for historical transactions they did not perform. The physical schema should preserve a null historical `actor_user_id` for imported Guest history and identify its provenance through `origin_import_id` (and, if needed, an actor-origin marker). New Cloud transactions continue to require the authenticated actor. This is an audit-integrity exception for imported history, not permission to create new anonymous Cloud transactions.

## 10. Open design items before production migration

1. Confirm which Household roles may initiate a bulk import. Recommended default: Owner only, because this operation adds a complete workspace and its ledger history.
2. Decide whether optional item image blobs are part of Guest import. The current accepted entity list covers image metadata only if it exists in the source model; binary object transfer to R2 needs a separate bounded upload design.
3. Define retention duration for completed import headers, ID mappings, validation reports, and chunk receipts.
4. Confirm exact entitlement/record-size limits and user-facing import limits.
5. Finalize the actor-origin representation for historical Guest transactions during schema review.
6. Verify current Cloudflare Workflow and D1 limits/pricing before implementation/deployment.

## 11. Acceptance checklist for this design

- [x] Durable import header and explicit lifecycle states proposed.
- [x] Chunk receipts and idempotent upload behavior proposed.
- [x] New Cloud ID mapping and foreign-key rewrite proposed.
- [x] Staging and all-or-nothing visibility gate proposed.
- [x] Validation, materialization order, and verification proposed.
- [x] Durable Workflow orchestration and controlled cleanup proposed.
- [x] Guest IndexedDB lock behavior proposed.
- [x] API route contract and failure categories proposed.
- [ ] Role authorization, image binary scope, retention, entitlement limits, and actor-origin representation finalized.
- [ ] Physical SQL schema, migration scripts, API JSON schemas, and automated tests implemented.

## 12. Platform references

- D1 `batch()` executes statements in one SQLite transaction and rolls back the batch if a statement fails: https://developers.cloudflare.com/d1/worker-api/d1-database/
- D1 limits (including row size, bound parameters, SQL duration, and batch behavior): https://developers.cloudflare.com/d1/platform/limits/
- Cloudflare Workflows provides durable multi-step execution, retries, and persisted state: https://developers.cloudflare.com/workflows/
