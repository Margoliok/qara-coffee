#!/bin/sh
# Раз в сутки сохраняет базу и проверяет, что копия действительно восстанавливается. Хранит 14 дней.
#   backup.sh once   сделать одну копию сейчас
set -u

run() {
  file="/backups/qara-$(date -u +%Y%m%d-%H%M%S).dump"
  pg_dump -Fc -f "$file.part" || { rm -f "$file.part"; return 1; }
  dropdb --if-exists --force restore_check && createdb restore_check || return 1
  pg_restore --exit-on-error -d restore_check "$file.part"; ok=$?
  if [ "$ok" = 0 ]; then
    copy=$(psql -d restore_check -Atc 'select count(*) from orders') || ok=1
  fi
  dropdb --if-exists --force restore_check
  [ "$ok" = 0 ] || return 1
  mv "$file.part" "$file"
  find /backups -name 'qara-*.dump' -mtime +14 -delete
  echo "backup ok: $file, orders: $copy"
}

[ "${1:-}" = once ] && { run; exit $?; }
while true; do
  if run; then sleep 86400; else echo "BACKUP FAILED, retry in 10 minutes" >&2; sleep 600; fi
done
