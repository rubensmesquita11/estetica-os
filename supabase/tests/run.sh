#!/usr/bin/env bash
# Sobe um Postgres temporário, aplica stub + migrations + seed e roda os testes de RLS.
# Uso: npm run test:rls   (ou DATABASE_URL=postgres://... para usar um banco existente e descartável)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PSQL_OPTS=(-v ON_ERROR_STOP=1 -q -X)

if [[ -z "${DATABASE_URL:-}" ]]; then
  PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
  [[ -x "$PGBIN/initdb" ]] || { echo "Postgres não encontrado. Defina DATABASE_URL."; exit 1; }
  TMP="$(mktemp -d)"
  trap '"$PGBIN/pg_ctl" -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT
  RUN_AS=()
  if [[ "$(id -u)" == "0" ]]; then
    id postgres >/dev/null 2>&1 || { echo "usuário postgres ausente"; exit 1; }
    chown postgres "$TMP"; RUN_AS=(sudo -u postgres)
    command -v sudo >/dev/null || RUN_AS=(su postgres -s /bin/bash -c)
  fi
  run() { if [[ ${#RUN_AS[@]} -eq 0 ]]; then "$@"; elif [[ "${RUN_AS[0]}" == su ]]; then "${RUN_AS[@]}" "$(printf '%q ' "$@")"; else "${RUN_AS[@]}" "$@"; fi; }
  run "$PGBIN/initdb" -D "$TMP/data" -U postgres -A trust >/dev/null
  run "$PGBIN/pg_ctl" -D "$TMP/data" -o "-p 54329 -k $TMP -c listen_addresses=''" -l "$TMP/log" start -w >/dev/null
  DATABASE_URL="postgresql://postgres@/postgres?host=$TMP&port=54329"
fi

psql "$DATABASE_URL" "${PSQL_OPTS[@]}" -f "$ROOT/supabase/tests/stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do psql "$DATABASE_URL" "${PSQL_OPTS[@]}" -f "$f"; done
psql "$DATABASE_URL" "${PSQL_OPTS[@]}" -o /dev/null -f "$ROOT/supabase/seed.sql"
psql "$DATABASE_URL" "${PSQL_OPTS[@]}" -o /dev/null -f "$ROOT/supabase/tests/rls.sql" 2>&1 | sed -E 's/^psql:[^ ]+ NOTICE:  //'
status=${PIPESTATUS[0]}
[[ $status -eq 0 ]] && echo "RLS OK" || { echo "RLS FALHOU"; exit $status; }
