#!/bin/sh
# npm run db:restore -- 2026-01-31    Puts the database back to that day's backup.
# Close the app first. The current data is saved to before-restore-<time>/ in the same folder before anything changes.
set -eu
cd "$(dirname "$0")/../.."
root="${BACKUP_DIR:-$(sed -n 's/^BACKUP_DIR=//p' .env 2>/dev/null || true)}"
root="${root:-$HOME/engineering-notes-backups}"
day="${1:-}"
file="$root/$day/notes.dump"
if [ -z "$day" ] || [ ! -f "$file" ]; then
  echo "Usage: npm run db:restore -- <date>. Backups you have:" >&2
  ls "$root" >&2 2>/dev/null || echo "none" >&2
  exit 1
fi
safety="$root/before-restore-$(date +%Y%m%d-%H%M%S)"
umask 077
mkdir -p "$safety"
docker compose exec -T db pg_dump -U notes --format=custom notes > "$safety/notes.dump"
docker compose exec -T db pg_restore -U notes -d notes --clean --if-exists --single-transaction < "$file"
echo "Restored $file. The data from before is in $safety/notes.dump"
