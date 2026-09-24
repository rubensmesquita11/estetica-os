#!/usr/bin/env bash
# Teste de ponta a ponta: Postgres + PostgREST reais, Storage/Auth simulados,
# IA em modo mock. Uso: POSTGREST_BIN=/caminho/postgrest npm run test:e2e -w apps/api
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
PGRST="${POSTGREST_BIN:-$(command -v postgrest || true)}"
[[ -x "$PGRST" ]] || { echo "PostgREST não encontrado (defina POSTGREST_BIN)"; exit 1; }
PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"

TMP="$(mktemp -d)"; chmod 777 "$TMP"
cleanup() { kill "${PGRST_PID:-0}" 2>/dev/null || true; sudo -u postgres "$PGBIN/pg_ctl" -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || "$PGBIN/pg_ctl" -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT
AS=(); [[ "$(id -u)" == "0" ]] && AS=(sudo -u postgres)
"${AS[@]}" "$PGBIN/initdb" -D "$TMP/data" -U postgres -A trust >/dev/null
"${AS[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -o "-p 54331 -k $TMP -c listen_addresses=127.0.0.1" -l "$TMP/log" start -w >/dev/null
export DATABASE_URL="postgresql://postgres@127.0.0.1:54331/postgres"

Q=(-v ON_ERROR_STOP=1 -q -X -o /dev/null)
psql "$DATABASE_URL" "${Q[@]}" -f "$ROOT/supabase/tests/stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do psql "$DATABASE_URL" "${Q[@]}" -f "$f"; done
psql "$DATABASE_URL" "${Q[@]}" -f "$ROOT/supabase/seed.sql"
psql "$DATABASE_URL" "${Q[@]}" -c "create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;"

export JWT_SECRET="e2e-secret-with-at-least-32-characters!!"
PGRST_DB_URI="postgresql://authenticator@127.0.0.1:54331/postgres" \
PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon PGRST_JWT_SECRET="$JWT_SECRET" \
PGRST_SERVER_PORT=54332 PGRST_LOG_LEVEL=error "$PGRST" >"$TMP/pgrst.log" 2>&1 &
PGRST_PID=$!
for _ in $(seq 1 50); do curl -s -o /dev/null localhost:54332/ && break; sleep 0.2; done
export PGRST_URL="http://127.0.0.1:54332"

cd "$HERE/.."
if [[ "${DEV_STACK:-}" == "1" ]]; then
  GATEWAY_PORT="${GATEWAY_PORT:-54333}" npx tsx e2e/dev-stack.ts
else
  npx vitest run --config e2e/vitest.config.ts
fi
