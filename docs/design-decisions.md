# Design decisions

## Policy engine

- Start with a small rule set (max spend, banned category, memo required).
- Rules evaluate deterministically with explainable outputs.
- Violations are stored as structured flags on transactions.

## Receipt matching

- Match by amount + date proximity + merchant fuzzy match.
- Allow manual override with audit log entries.
- Use async extraction to keep ingestion fast.

## AI assist

- AI output is advisory only; humans approve.
- Include confidence scores and fallback suggestions.
- Store model input/output for auditability.

## Security + trust

- Role-based permissions for approvals and exports.
- Idempotency keys on webhooks and uploads.
- Append-only audit events for sensitive actions.

## Performance

- Virtualized lists for feeds.
- Cache transaction queries with TanStack Query.
- Background jobs for AI and extraction.

