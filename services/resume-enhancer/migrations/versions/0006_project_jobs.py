"""Durable tailoring jobs with unique requests and expiring worker leases."""
from alembic import op

revision = "0006_project_jobs"
down_revision = "0005_tailoring_projects"


def upgrade():
    op.execute("""
        CREATE TABLE project_jobs (
            id uuid PRIMARY KEY, project_id uuid NOT NULL REFERENCES enhancement_projects(id) ON DELETE CASCADE,
            base_revision integer NOT NULL, mode varchar(20) NOT NULL,
            status varchar(12) NOT NULL DEFAULT 'pending', attempts integer NOT NULL DEFAULT 0,
            lease uuid, expires_at timestamptz, error varchar(160),
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE(project_id, base_revision, mode),
            CHECK(status IN ('pending','running','completed','failed','cancelled'))
        )
    """)
    op.execute("CREATE INDEX project_jobs_ready ON project_jobs(status,created_at)")


def downgrade():
    raise RuntimeError("Restore a verified backup before reverting job storage.")
