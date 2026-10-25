#!/usr/bin/env bash
# Automated PostgreSQL & Redis backup script for InstaSave
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
PG_BACKUP_FILE="${BACKUP_DIR}/instasave_pg_${TIMESTAMP}.sql.gz"

echo "==> Starting InstaSave database backup at $(date)..."
mkdir -p "${BACKUP_DIR}"

# Dump PostgreSQL database with gzip compression
pg_dump -h "${PGHOST:-postgres}" -U "${PGUSER:-postgres}" -d "${PGDATABASE:-instasave}" | gzip -9 > "${PG_BACKUP_FILE}"

echo "==> PostgreSQL backup completed: ${PG_BACKUP_FILE} ($(du -sh "${PG_BACKUP_FILE}" | cut -f1))"

# Retention policy: remove backups older than 14 days
find "${BACKUP_DIR}" -type f -name "instasave_pg_*.sql.gz" -mtime +14 -delete
echo "==> Expired backups cleaned up."
