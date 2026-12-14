#!/usr/bin/env sh
# Gives the travelcloud_app role (created NOLOGIN by the package/booking RLS
# migrations) a password and LOGIN. Run once per database, after migrations.
#
#   ADMIN_DATABASE_URL=postgresql://travelcloud:...@localhost:5432/travelcloud \
#   APP_DB_PASSWORD=... scripts/db/setup-app-role.sh
#
# Then point each service's DATABASE_URL at travelcloud_app and keep the owner
# URL in MIGRATION_DATABASE_URL. The password is passed as a psql variable, so it
# never appears in the command line or shell history.
set -eu
: "${ADMIN_DATABASE_URL:?set ADMIN_DATABASE_URL (schema owner / superuser)}"
: "${APP_DB_PASSWORD:?set APP_DB_PASSWORD}"

psql "$ADMIN_DATABASE_URL" -v ON_ERROR_STOP=1 -v pw="$APP_DB_PASSWORD" <<'SQL'
ALTER ROLE travelcloud_app WITH LOGIN PASSWORD :'pw';
SELECT rolname, rolsuper, rolbypassrls, rolcanlogin FROM pg_roles WHERE rolname = 'travelcloud_app';
SQL
