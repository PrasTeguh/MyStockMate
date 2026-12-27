# ADR-019 — Guest-to-Cloud Import Policy

- Status: ACCEPTED
- Date: 2026-12-27
- Scope: TASK-002 — Technical Architecture; TASK-003 — Database Planning
- Related decisions: ADR-009, ADR-010, ADR-011, ADR-014, ADR-015, ADR-016, ADR-017, ADR-018

## Context

A user may migrate a local Guest Workspace to a Cloud Household after signing in. Import must preserve inventory and audit history, avoid accidental merging with existing Household data, and remain safe across retries, cancellation, and temporary failures.

## Decision

### 1. Import scope and destination
- Import the complete Guest Workspace scoped to the selected local_space_id.
- Include active and archived categories, storage locations, items, batches, stock transaction headers and batch entries, shopping lists, shopping-list items, required relationships, and metadata.
- Preserve batch balances, transaction history, reversal references, and archived state.
- Never import cached Cloud Household records from IndexedDB as Guest records.
- Import may target a Household that already contains data.
- Imported records are additional records. Do not merge automatically by name, barcode, batch code, or descriptive similarity. Matching names/barcodes remain separate unless a separately designed manual merge is performed later.

### 2. Identity mapping and idempotency
- Generate new Cloud IDs for imported records and maintain a complete source-ID-to-target-ID mapping for every entity identity.
- Rewrite foreign-key relationships using that mapping; do not reuse Guest IDs as Cloud IDs.
- Assign a unique import_id to one immutable import snapshot and destination Household.
- Retrying/resuming the same import uses the same import_id, snapshot, mapping, and payload semantics. Replays must not create duplicates.
- If Guest data changes after a failed/cancelled attempt and a new snapshot is prepared, create a new import_id.
- Import only records belonging to the selected Guest local_space_id.

### 3. Validation and all-or-nothing visibility
- Validate the complete snapshot before final activation: required fields, supported units/precision, foreign-key relationships, item/batch ownership, transaction-to-batch consistency, non-negative balances, ledger consistency, and supported entity relationships.
- Any validation error blocks the entire import. Do not silently skip invalid records or activate a partial subset.
- Technical work may be chunked, but imported records remain staged/invisible to normal Household queries until complete verification and finalization.
- Verify expected counts, source-to-target relationships, batch balances, transaction/entry consistency, archived state, and shopping-list relationships.
- Final activation must use one logical commit point (for example, an import-state transition enforced by all Household read paths), not expose chunks gradually.
- Existing Household records must never be overwritten or modified by the import.
- Physical staging schema and exact D1 transaction strategy remain implementation details to design before production migrations.

### 4. Guest source protection
- Capture a consistent Guest snapshot at import start.
- Lock Guest Workspace mutations while import is active; Guest data may remain readable in read-only mode.
- The lock must survive app closure/reopen and connectivity changes by deriving UI state from durable import status.
- Unlock Guest mutations after a failed or cancelled import. After successful import, keep the source until the user reviews the result and explicitly confirms whether to remove the local Guest copy.
- Never delete or mutate Guest source data as a side effect of import failure or cancellation.

### 5. Failure reporting and retry
- Every failure must provide a clear reason, affected record/entity when identifiable, and recommended corrective action.
- Validation failures are not automatically retried. The user corrects source data, then starts a new import from a new snapshot with a new import_id.
- Temporary technical failures (network interruption, timeout, temporary server errors) may be retried/resumed automatically or manually using the same import_id and snapshot.
- Before retrying an operation with an unknown outcome, query server-side import status by import_id.
- Retry must never silently change destination Household, source snapshot, record set, or mapping.
- Guest data remains intact and no partial data becomes visible in Household after failure.

### 6. Controlled cancellation
- Users may request cancellation while import is running.
- Persist the request server-side as cancel_requested; stop scheduling new import work.
- Allow in-flight work to reach a safe atomic boundary or roll it back; do not race cleanup against active writes.
- Clean up only staged records owned by that import_id, then verify cleanup.
- Mark import cancelled only after cleanup is verified. If cleanup is interrupted, durable state must allow recovery to resume it.
- Cancellation must not affect pre-existing Household records or Guest source data.
- Reopen Guest mutations only after cancellation/cleanup reaches a safe terminal state.

### 7. User confirmation and source deletion
- Before starting, show destination Household, summary counts, no-auto-merge warning, and temporary Guest read-only behavior.
- After import verification, show the result and ask for explicit user confirmation.
- Do not delete Guest source until import is complete, verified, and the user explicitly confirms deletion. Keeping the Guest copy is allowed.
- Starting with an empty Cloud Household remains a separate ADR-010 choice and does not upload Guest data.

## Conceptual lifecycle

prepared → validating → importing → verifying → awaiting_user_confirmation → completed

Alternative terminal/recovery states include retry_wait, failed, cancel_requested, and cancelled. Exact persisted state names and transitions are implementation details, but state changes must be durable and idempotent.

## Consequences
- Import is safe for a non-empty Household and preserves distinct Guest records without destructive merge behavior.
- Implementation requires import metadata, ID mapping, staging/visibility control, durable cancellation, and recovery.
- All-or-nothing visibility is required even if internal processing is chunked.
- Schema, API contract, staging cleanup strategy, and exact limits/performance behavior remain technical design tasks; this ADR does not approve production SQL migrations.
