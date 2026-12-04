"""Durable identity erasure requests and a fence against stale access tokens."""
from alembic import op

revision = "0007_account_erasure"
down_revision = "0006_project_jobs"


def upgrade():
    op.execute("""
        CREATE TABLE account_erasures (
            subject_digest text PRIMARY KEY, pending_subject uuid,
            status varchar(12) NOT NULL, attempts integer NOT NULL DEFAULT 0,
            retry_at timestamptz NOT NULL DEFAULT now(), requested_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE FUNCTION prevent_erased_owner_insert() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            PERFORM pg_advisory_xact_lock_shared(hashtextextended(NEW.owner, 397));
            IF EXISTS(SELECT 1 FROM account_erasures WHERE subject_digest =
                    encode(sha256(convert_to(NEW.owner, 'UTF8')), 'hex')) THEN
                RAISE EXCEPTION 'Account is closed' USING ERRCODE='42501';
            END IF;
            RETURN NEW;
        END;
        $$
    """)
    for table in ("resumes", "candidate_profiles", "enhancement_projects", "ai_runs"):
        op.execute(f"CREATE TRIGGER enforce_active_owner BEFORE INSERT ON {table} "
                   "FOR EACH ROW EXECUTE FUNCTION prevent_erased_owner_insert()")


def downgrade():
    raise RuntimeError("Restore a verified backup before reverting account erasure.")
