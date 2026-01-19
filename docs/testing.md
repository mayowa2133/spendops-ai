# Testing plan

## Unit tests

- Policy engine: rule evaluation and violation explanations
- Receipt matching: scoring + tie-breaking
- Approval transitions: allowed/forbidden state changes

## Integration tests

- Webhook ingestion + idempotency
- Receipt upload pipeline + matching
- Export generation (CSV correctness)

## End-to-end (Playwright)

- Login + org setup
- Transaction feed render + filters
- Upload receipt and see match
- Approval flow (manager to finance)

