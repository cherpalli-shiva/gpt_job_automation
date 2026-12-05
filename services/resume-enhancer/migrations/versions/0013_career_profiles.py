"""Add one shared career profile and immutable approvals per candidate."""
from alembic import op

revision = "0013_career_profiles"
down_revision = "0012_account_profiles"


def upgrade():
    op.execute("""
        CREATE TABLE career_profiles (
            id uuid PRIMARY KEY,
            owner varchar(255) NOT NULL UNIQUE,
            revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
            approved_revision integer CHECK (approved_revision > 0 AND approved_revision <= revision),
            draft jsonb,
            step smallint NOT NULL DEFAULT 1 CHECK (step BETWEEN 1 AND 8),
            draft_source jsonb,
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE career_profile_revisions (
            profile_id uuid NOT NULL REFERENCES career_profiles(id) ON DELETE CASCADE,
            revision integer NOT NULL CHECK (revision > 0),
            profile jsonb NOT NULL,
            source jsonb,
            confirmed_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (profile_id, revision)
        )
    """)
    op.execute("""
        ALTER TABLE career_profiles ADD FOREIGN KEY (id, approved_revision)
            REFERENCES career_profile_revisions(profile_id, revision)
    """)
    op.execute("CREATE TRIGGER enforce_active_owner BEFORE INSERT ON career_profiles "
               "FOR EACH ROW EXECUTE FUNCTION prevent_erased_owner_insert()")


def downgrade():
    raise RuntimeError("Keep career profile revisions when rolling back application binaries.")
