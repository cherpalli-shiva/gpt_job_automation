"""Allow one explicit retry of a terminal rules-based job."""
from alembic import op

revision = "0011_job_retry"
down_revision = "0010_usage_credits"


def upgrade():
    op.execute("ALTER TABLE project_jobs ADD COLUMN retried boolean NOT NULL DEFAULT false")


def downgrade():
    op.execute("ALTER TABLE project_jobs DROP COLUMN retried")
