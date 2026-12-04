"""Aggregate resume-service operations without exposing customer documents."""

from fastapi import APIRouter, Depends
from sqlalchemy import text

from resume_api import database
from security import require_admin

router = APIRouter(prefix="/api/v1/admin", tags=["administration"], dependencies=[Depends(require_admin)])


@router.get("/metrics")
def metrics():
    with database().begin() as connection:
        documents = connection.execute(text(
            "SELECT count(*) AS documents, coalesce(sum(octet_length(original)), 0) AS original_bytes "
            "FROM resumes"
        )).mappings().one()
        runs = connection.execute(text(
            "SELECT count(*) AS runs, count(*) FILTER (WHERE status='failed') AS failed_runs, "
            "coalesce(sum(input_tokens), 0) AS input_tokens, coalesce(sum(output_tokens), 0) AS output_tokens "
            "FROM ai_runs WHERE started_at > now() - interval '24 hours'"
        )).mappings().one()
        return {**documents, **runs}
