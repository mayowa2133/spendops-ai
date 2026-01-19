# SpendOps AI

SpendOps AI is a spend control + automation web app. It models the core workflow
of modern finance tooling: ingest transactions, attach receipts, evaluate policy,
route approvals, record an audit trail, and run background reminders.

## Features

- **Transaction feed**: paginated feed with filters, search, and virtualization
- **Receipts**: upload + matching, extraction lifecycle simulation, missing receipt queue
- **Policies**: rule editor (max spend, blocked category, memo required) with enforcement
- **Approvals**: role-based routing (employee → manager/finance), decision logging + audit history
- **Audit log**: searchable, exportable event log (CSV)
- **Notifications**: reminder generation + read/unread tracking
- **Multi-org**: org scoping, org switching, membership roles
- **Background work**: reminder worker service (interval-based) + API trigger endpoint
- **Email invites**: invite flow with console delivery and optional Resend integration

## Tech stack (current)

- **Web**: Next.js (App Router) + TypeScript + Tailwind + TanStack Query + Zod
- **API**: Node.js + Express + TypeScript + Prisma + SQLite (dev)
- **Worker**: Node.js service calling API reminder endpoints on an interval

## Architecture (high level)

```
Next.js Web App  ->  API (Express)  ->  SQLite (Prisma)
                      ^
                      |
                   Worker (reminders)
```

More details:
- `docs/architecture.md`
- `docs/design-decisions.md`
- `docs/testing.md`
- `docs/worker.md`

## Local development

### Prerequisites

- Node.js 18+

### 1) Start API

```bash
cd apps/api
npm install
npm run dev
```

The API runs on `http://localhost:4000` and will auto-seed a demo org, users, and sample data.

### 2) Start Web

```bash
cd apps/web
npm install
npm run dev
```

Web runs on `http://localhost:3000`.

### Demo accounts (login)

Use `/login`:
- `employee@demo.com`
- `manager@demo.com`
- `finance@demo.com`

## Org invites

1. Log in as `manager@demo.com` (or finance).
2. Go to `/orgs` and create an invite.
3. Copy the invite token (or use the logged invite URL).
4. Accept it from `/login` (paste token), which creates a user + membership and returns a session.

## Worker (reminders)

See `docs/worker.md`.

## Email delivery

Default is console logging. Optional Resend support is available.

See `docs/env.md` for variables and `docs/production-checklist.md` for readiness items.

## Tests

### API unit tests

```bash
cd apps/api
npm run build
npm test
```

### End-to-end flow (scripted)

Start the API first, then run:

```bash
cd apps/api
npm run e2e:flow
```

### Web lint

```bash
cd apps/web
npm run lint
```

## Docs / reference

- **Status tracker**: `docs/status.md`
- **Environment variables**: `docs/env.md`
- **Worker deploy templates**: `docs/worker-render.yaml`, `docs/worker-fly.toml`


