# Environment variables

## Web

- `NEXT_PUBLIC_API_URL` (default: `http://localhost:4000`)

## API

- `PORT` (default: `4000`)
- `EMAIL_PROVIDER` (`console` or `resend`)
- `RESEND_API_KEY` (required for `resend`)
- `EMAIL_FROM` (default: `SpendOps <invites@spendops.local>`)

## Worker

- `API_URL` (default: `http://localhost:4000`)
- `WORKER_TOKEN` (use a manager/finance session token)
- `CRON_INTERVAL_MS` (default: `600000`)
