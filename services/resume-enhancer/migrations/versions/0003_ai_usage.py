"""Record rate reservations and provider usage without document content."""

from alembic import op
import sqlalchemy as sa

revision = "0003_ai_usage"
down_revision = "0002_job_targets"


def upgrade():
    op.create_table(
        "ai_runs",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("resume_id", sa.Uuid(), sa.ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("owner", sa.String(255), nullable=False),
        sa.Column("model", sa.String(120), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("input_tokens", sa.Integer()),
        sa.Column("output_tokens", sa.Integer()),
        sa.Column("latency_ms", sa.Integer()),
        sa.Column("started_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_ai_runs_owner_started", "ai_runs", ["owner", "started_at"])


def downgrade():
    raise RuntimeError("Restore a verified backup to roll back this data migration.")
