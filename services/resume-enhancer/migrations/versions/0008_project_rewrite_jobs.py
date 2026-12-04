"""Track per-suggestion AI regeneration separately from rules-based project runs."""
from alembic import op

revision = "0008_project_rewrite_jobs"
down_revision = "0007_account_erasure"


def upgrade():
    op.execute("ALTER TABLE project_jobs ADD COLUMN suggestion_id uuid")
    op.execute("ALTER TABLE project_jobs DROP CONSTRAINT project_jobs_project_id_base_revision_mode_key")
    op.execute("CREATE UNIQUE INDEX project_job_request ON project_jobs "
               "(project_id,base_revision,mode,suggestion_id) NULLS NOT DISTINCT")


def downgrade():
    raise RuntimeError("Restore a verified backup before reverting per-suggestion jobs.")
