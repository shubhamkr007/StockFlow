#!/bin/sh
set -e

echo "[entrypoint] Applying database migrations..."
alembic upgrade head

if [ "${SEED_DB:-false}" = "true" ]; then
  echo "[entrypoint] Seeding demo data..."
  python -m app.db.seed
fi

echo "[entrypoint] Starting Gunicorn on 0.0.0.0:${PORT:-8000} (workers=${WEB_CONCURRENCY:-2})"
exec gunicorn app.main:app \
  --worker-class uvicorn.workers.UvicornWorker \
  --workers "${WEB_CONCURRENCY:-2}" \
  --bind "0.0.0.0:${PORT:-8000}" \
  --access-logfile - \
  --error-logfile - \
  --timeout 60 \
  --graceful-timeout 30
