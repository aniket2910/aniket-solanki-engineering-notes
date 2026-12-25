#!/bin/sh
# Runs in the `backup` service (docker-compose.yml). Saves the whole database to <date>/notes.dump
# in the backup folder (~/engineering-notes-backups unless BACKUP_DIR says otherwise).
# Today's file is refreshed every hour, so at the end of the day it holds that day's last state, even if
# the computer slept or restarted. Earlier days are never touched. A dump replaces the old one only after
# it has been read back successfully.
set -u
umask 077

save() {
  dir="/backups/$(date +%F)"
  part="$dir/.notes.dump.part"
  mkdir -p "$dir" || return 1
  if pg_dump --format=custom --file="$part" && pg_restore --list "$part" >/dev/null; then
    mv "$part" "$dir/notes.dump" && echo "$(date '+%F %T') saved $dir/notes.dump"
  else
    rm -f "$part"
    echo "$(date '+%F %T') backup FAILED, the last good file is kept" >&2
    return 1
  fi
}

[ "${1:-}" = once ] && { save; exit; }
while :; do
  if save; then sleep 3600; else sleep 60; fi
done
