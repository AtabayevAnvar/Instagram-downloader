#!/usr/bin/env bash
# Automated PostgreSQL restore drill script for InstaSave
set -euo pipefail

if [ -z "${1:-}" ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "Error: Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

echo "==> Restoring InstaSave database from ${BACKUP_FILE}..."
gunzip -c "${BACKUP_FILE}" | psql -h "${PGHOST:-postgres}" -U "${PGUSER:-postgres}" -d "${PGDATABASE:-instasave}"

echo "==> Database restore drill completed successfully."
