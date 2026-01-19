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

RENDER_SERVICE_NAME=${RENDER_SERVICE_NAME:-spendops-worker}

echo "Use Render dashboard to create worker: $RENDER_SERVICE_NAME"
echo "Set env vars: API_URL=$API_URL, WORKER_TOKEN=***, CRON_INTERVAL_MS=${CRON_INTERVAL_MS:-600000}"
