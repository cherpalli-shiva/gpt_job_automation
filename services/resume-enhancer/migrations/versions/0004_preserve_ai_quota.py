"""Retain bounded usage reservations when an individual document is deleted."""

from alembic import op

revision = "0004_preserve_ai_quota"
down_revision = "0003_ai_usage"


def upgrade():
    op.drop_constraint("ai_runs_resume_id_fkey", "ai_runs", type_="foreignkey")
    op.alter_column("ai_runs", "resume_id", nullable=True)
    op.create_foreign_key("ai_runs_resume_id_fkey", "ai_runs", "resumes", ["resume_id"], ["id"], ondelete="SET NULL")
    op.create_index("ix_ai_runs_started", "ai_runs", ["started_at"])


def downgrade():
    raise RuntimeError("Restore a verified backup to roll back this data migration.")
