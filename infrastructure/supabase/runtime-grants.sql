-- Run as applyrix_migrator after Alembic has upgraded the staging database.
BEGIN;

DO $$
BEGIN
    IF current_user <> 'applyrix_migrator' OR current_schema() IS DISTINCT FROM 'applyrix'
        OR to_regclass('applyrix.alembic_version') IS NULL THEN
        RAISE EXCEPTION 'Run with the migrator login, private schema and migrated database.';
    END IF;
    IF EXISTS (
        SELECT FROM pg_class c WHERE c.relnamespace = 'applyrix'::regnamespace
        AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S') AND c.relowner <> 'applyrix_migrator'::regrole
    ) THEN
        RAISE EXCEPTION 'The private schema contains objects owned by another role. Inspect before continuing.';
    END IF;
END $$;

REVOKE ALL ON ALL TABLES IN SCHEMA applyrix FROM PUBLIC, anon, authenticated, service_role, applyrix_runtime;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA applyrix FROM PUBLIC, anon, authenticated, service_role, applyrix_runtime;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA applyrix FROM PUBLIC, anon, authenticated, service_role, applyrix_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA applyrix TO applyrix_runtime;
REVOKE ALL ON TABLE applyrix.alembic_version FROM applyrix_runtime;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA applyrix TO applyrix_runtime;

COMMIT;
