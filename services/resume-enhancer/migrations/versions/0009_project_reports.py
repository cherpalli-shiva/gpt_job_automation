"""Optional immutable report snapshots and per-call model pricing."""
from alembic import op

revision = "0009_project_reports"
down_revision = "0008_project_rewrite_jobs"


def upgrade():
    op.execute("ALTER TABLE project_versions ADD COLUMN report jsonb")
    op.execute("ALTER TABLE ai_runs ADD COLUMN input_usd_per_million numeric, ADD COLUMN output_usd_per_million numeric")
    op.execute("CREATE INDEX project_jobs_poll ON project_jobs(status, created_at) WHERE status IN ('pending','running')")


def downgrade():
    raise RuntimeError("Roll back the application against the additive schema; preserve historical reports.")
