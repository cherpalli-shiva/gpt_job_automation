"""Optional non-monetary usage ledger. Existing customers retain unmetered-credit mode."""
from alembic import op

revision = "0010_usage_credits"
down_revision = "0009_project_reports"


def upgrade():
    op.execute("""
        CREATE TABLE usage_credits (
            id uuid PRIMARY KEY, owner varchar(255) NOT NULL,
            units integer NOT NULL, state text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            CHECK ((state='granted' AND units>0) OR
                   (state IN ('reserved','spent','released') AND units<0))
        )
    """)
    op.execute("CREATE INDEX credits_pending ON usage_credits(created_at) WHERE state='reserved'")
    op.execute("CREATE INDEX credits_owner ON usage_credits(owner)")
    op.execute("CREATE TRIGGER enforce_active_owner BEFORE INSERT ON usage_credits "
               "FOR EACH ROW EXECUTE FUNCTION prevent_erased_owner_insert()")


def downgrade():
    raise RuntimeError("Keep credit history when rolling back binaries.")
