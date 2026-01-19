# Production checklist

## Email delivery

- Configure `EMAIL_PROVIDER=resend`
- Set `RESEND_API_KEY` and `EMAIL_FROM`
- Verify test send via `/settings/email/test`

## Worker reminders

- Store `WORKER_TOKEN` in secrets manager
- Verify reminders endpoint access (`/approvals/reminders/run`)
- Confirm cron cadence in logs

## Security

- Rotate demo tokens
- Lock down invite acceptance to real domains
- Add rate limiting to auth/invites

## Observability

- Enable error reporting (Sentry)
- Add request IDs to API logs
- Monitor reminder failures
