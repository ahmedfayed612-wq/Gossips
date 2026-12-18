-- NEEDS HUMAN REVIEW: access control.
-- Two database roles:
--   * neondb_owner (migration/admin role): owns the schema, runs migrations and seeds only.
--   * gossips_app (app role): what the running website uses. DML only, no DDL.
-- The app role's password is NOT in this file. `npm run db:app-role` sets it from APP_DB_PASSWORD.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gossips_app') THEN
    CREATE ROLE gossips_app NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO gossips_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO gossips_app;
--> statement-breakpoint
-- Append-only history: no UPDATE / DELETE for the app.
REVOKE UPDATE, DELETE ON order_events, audit_log, loyalty_ledger, refunds FROM gossips_app;
--> statement-breakpoint
-- Drizzle's own bookkeeping is invisible to the app.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'drizzle') THEN
    REVOKE ALL ON SCHEMA drizzle FROM gossips_app;
  END IF;
END
$$;
--> statement-breakpoint
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO gossips_app;
--> statement-breakpoint
-- Staff names/emails for the staff screen; nothing else from Neon Auth's tables.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'neon_auth') THEN
    GRANT USAGE ON SCHEMA neon_auth TO gossips_app;
    GRANT SELECT (id, name, email, "createdAt") ON neon_auth."user" TO gossips_app;
  END IF;
END
$$;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO gossips_app;
