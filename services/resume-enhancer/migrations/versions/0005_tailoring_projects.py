"""Owner-confirmed evidence snapshots and independent application projects."""
from alembic import op

revision = "0005_tailoring_projects"
down_revision = "0004_preserve_ai_quota"


def upgrade():
    op.execute("""
        CREATE TABLE candidate_profiles (
            id uuid PRIMARY KEY, owner varchar(255) NOT NULL,
            source_resume uuid REFERENCES resumes(id) ON DELETE SET NULL,
            source_version integer NOT NULL, evidence jsonb NOT NULL,
            sections jsonb NOT NULL, confirmed_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE(owner, source_resume, source_version), UNIQUE(owner, id)
        )
    """)
    op.execute("""
        CREATE TABLE enhancement_projects (
            id uuid PRIMARY KEY, owner varchar(255) NOT NULL, profile_id uuid NOT NULL,
            name varchar(120) NOT NULL, archived boolean NOT NULL DEFAULT false,
            revision integer NOT NULL DEFAULT 1, workflow jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
            FOREIGN KEY(owner, profile_id) REFERENCES candidate_profiles(owner, id)
        )
    """)
    op.execute("CREATE INDEX projects_owner_recent ON enhancement_projects(owner, updated_at DESC)")
    op.execute("""
        CREATE TABLE project_versions (
            project_id uuid REFERENCES enhancement_projects(id) ON DELETE CASCADE,
            number integer NOT NULL, sections jsonb NOT NULL, provenance jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(project_id, number)
        )
    """)


def downgrade():
    raise RuntimeError("Restore a verified backup before reverting project storage.")
