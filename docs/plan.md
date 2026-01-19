# Project plan

This file tracks the overall plan for SpendOps AI and acts as a source of
truth for scope and execution.

## Phase 0: Repository setup

- Create `apps/web` with Next.js + TS + Tailwind
- Create `apps/api` with Express + TS + OpenAPI
- Add shared docs and status tracking
- Add basic scripts and local dev instructions

## Phase 1: Core data + auth skeleton

- Define data model (users, orgs, roles, transactions, receipts, policies, approvals)
- Add auth placeholder (mock provider or simple session)
- Set up API routes and typed client stubs
- Create app shell with layout + navigation + empty pages

## Phase 2: Transaction ingestion + feed

- Mock provider or Plaid Sandbox webhook endpoint
- Idempotency keys + request IDs on ingestion
- Persist transactions and emit background job
- Build feed UI (filters, search, pagination, virtualization)

## Phase 3: Receipts upload + matching

- Upload flow (API + storage integration)
- OCR/extraction job + matching logic
- "Missing receipt" queue + task UI
- Manual match override + audit event

## Phase 4: Policy engine + approvals

- Rule definitions + evaluation engine
- Flagging UI with explanations
- Approval workflow + role checks
- Audit logging for state transitions

## Phase 5: AI assist

- Categorization + memo suggestions
- Compliance rationale + confidence scores
- Human review gate + fallback
- Store model I/O for audits

## Phase 6: Exports + dashboards

- Ledger CSV export
- Month-close summary metrics
- Basic dashboards (violations, match rate, latency)

## Phase 7: Quality + deploy

- Logging + Sentry
- Metrics (latency, queue depth, match rate)
- CI (lint, typecheck, unit + e2e tests)
- Deploy web + API + worker

## Deliverables checklist

- Clean README with screenshots + diagrams
- Demo video (2–3 minutes)
- Seed script for demo org + transactions
- Design decisions + testing docs
- Unit tests for policy engine
- Playwright happy path tests

