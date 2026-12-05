"""Initialize one application profile per verified identity subject."""
from alembic import op

revision = "0012_account_profiles"
down_revision = "0011_job_retry"


def upgrade():
    op.execute("""
        CREATE TABLE account_profiles (
            owner varchar(255) PRIMARY KEY,
            status text NOT NULL DEFAULT 'active' CHECK (status = 'active'),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE TRIGGER enforce_active_owner BEFORE INSERT ON account_profiles "
               "FOR EACH ROW EXECUTE FUNCTION prevent_erased_owner_insert()")


def downgrade():
    raise RuntimeError("Keep account profiles when rolling back application binaries.")
