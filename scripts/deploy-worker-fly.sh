#!/bin/sh
set -e

if [ -z "$WORKER_TOKEN" ]; then
  echo "WORKER_TOKEN is required"
  exit 1
fi

if [ -z "$API_URL" ]; then
  echo "API_URL is required"
  exit 1
fi

APP_NAME=${APP_NAME:-spendops-worker}

flyctl apps create "$APP_NAME" || true
flyctl secrets set WORKER_TOKEN="$WORKER_TOKEN" API_URL="$API_URL" CRON_INTERVAL_MS="${CRON_INTERVAL_MS:-600000}"
flyctl deploy -c docs/worker-fly.toml
