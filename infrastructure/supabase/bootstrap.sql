-- Run as the staging database administrator after inspecting existing objects.
BEGIN;

DO $$
DECLARE
    role_name text;
BEGIN
    IF EXISTS (
        SELECT FROM pg_class t JOIN pg_namespace s ON s.oid = t.relnamespace
        WHERE s.nspname <> 'applyrix' AND t.relname IN ('resumes', 'resume_versions', 'account_profiles')
        AND t.relkind IN ('r', 'p')
    ) THEN
        RAISE EXCEPTION 'ApplyRix tables exist outside the dedicated schema. Inspect before continuing.';
    END IF;

    FOREACH role_name IN ARRAY ARRAY['applyrix_migrator', 'applyrix_runtime'] LOOP
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = role_name) THEN
            EXECUTE format('CREATE ROLE %I NOLOGIN', role_name);
        END IF;
        IF EXISTS (
            SELECT FROM pg_roles r WHERE r.rolname = role_name AND (
                r.rolsuper OR r.rolcreaterole OR r.rolcreatedb OR r.rolreplication OR r.rolbypassrls
                OR EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid)
            )
        ) THEN
            RAISE EXCEPTION 'Role % already has administrative or inherited access. Inspect before continuing.', role_name;
        END IF;
        EXECUTE format('ALTER ROLE %I IN DATABASE %I SET search_path = applyrix, pg_temp', role_name, current_database());
        EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), role_name);
    END LOOP;
END $$;

-- Database administrators retain authority to administer the schema owner.
GRANT applyrix_migrator TO CURRENT_USER;
CREATE SCHEMA IF NOT EXISTS applyrix AUTHORIZATION applyrix_migrator;

DO $$
BEGIN
    IF (SELECT nspowner FROM pg_namespace WHERE nspname = 'applyrix') <> 'applyrix_migrator'::regrole THEN
        RAISE EXCEPTION 'The existing applyrix schema has another owner. Inspect before continuing.';
    END IF;
END $$;

SET LOCAL ROLE applyrix_migrator;
REVOKE ALL ON SCHEMA applyrix FROM PUBLIC, anon, authenticated, service_role, applyrix_runtime;
GRANT USAGE ON SCHEMA applyrix TO applyrix_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE applyrix_migrator REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

COMMIT;
