# Worker deployment (local)

The worker triggers approval reminders on an interval.

## Run locally

1. Start the API (`apps/api`) and log in as `manager@demo.com`.
2. Copy the bearer token from `localStorage` (`spendops_token`).
3. Run:

```
cd apps/worker
WORKER_TOKEN=your_token API_URL=http://localhost:4000 npm run dev
```

## Environment

See `docs/env.md` for all variables.

## Deployment templates

- Render: run `apps/worker` with `API_URL`, `WORKER_TOKEN`, `CRON_INTERVAL_MS`
- Fly.io: set the same env vars and run `npm run dev` in `apps/worker`

## Secrets + cron guidance

- Store `WORKER_TOKEN` in the host's secrets manager.
- Use a manager/finance token with access to reminders.
- Set `CRON_INTERVAL_MS` to control cadence; recommended 15–60 minutes.

## Scripts

- `scripts/deploy-worker-render.sh`
- `scripts/deploy-worker-fly.sh`
