# Architecture

## High-level diagram (logical)

```
Next.js Web App
   |
   | HTTPS (REST + OpenAPI)
   v
API Service  <-->  Postgres
   |  ^
   |  |
   v  |
Worker Queue (Redis)
   |
   v
Worker Service
   |
   v
Object Storage (receipts)
```

## Key flows

### Transaction ingestion

1. Provider emits webhook (`transaction.created`).
2. API validates + stores transaction + emits job.
3. Worker matches receipts, enriches, and categorizes.
4. API updates status; UI refreshes via polling/websocket.

### Receipt upload + matching

1. User uploads receipt to API.
2. API stores file in object storage + creates receipt record.
3. Worker extracts text + matches receipt to transaction.
4. If matched, policy engine re-evaluates and updates state.

### Approvals

1. Policy engine flags violations or required approvals.
2. Manager/finance reviews with audit log.
3. State transitions are validated and recorded.

## Event contracts (draft)

- `transaction.created` (id, org_id, amount, merchant, occurred_at)
- `receipt.uploaded` (id, org_id, file_url, uploaded_by, uploaded_at)
- `policy.violation` (transaction_id, rules, severity)
- `approval.requested` (transaction_id, reviewer_id)
- `approval.resolved` (transaction_id, state, reviewer_id)

