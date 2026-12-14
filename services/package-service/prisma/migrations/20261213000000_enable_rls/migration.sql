-- Row-level security: defense in depth behind the tenantId filters in the code.
-- The app connects as travelcloud_app (no superuser, no BYPASSRLS), so these
-- policies apply to every query it runs. Migrations run as the schema owner.
-- The role is created NOLOGIN; give it a password and LOGIN outside migrations
-- (scripts/db/setup-app-role.sh) so no credential lives in Git.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'travelcloud_app') THEN
    CREATE ROLE travelcloud_app NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
  EXECUTE format('GRANT USAGE ON SCHEMA %I TO travelcloud_app', current_schema());
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON "packages" TO travelcloud_app;

ALTER TABLE "packages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "packages" FORCE ROW LEVEL SECURITY;

-- Agencies see and change only their own packages; internal (booking-service) calls span tenants.
CREATE POLICY tenant_isolation ON "packages"
  USING (
    "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid
    OR current_setting('app.internal', true) = 'on'
  )
  WITH CHECK (
    "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid
    OR current_setting('app.internal', true) = 'on'
  );

-- Anyone may read published packages (public catalogue).
CREATE POLICY public_read_published ON "packages"
  FOR SELECT
  USING ("status" = 'PUBLISHED');
