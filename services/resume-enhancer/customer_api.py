"""Owner-level aggregates. Commercial credits remain unconfigured."""
from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import text

import credits
from enhancement import owner_daily_limit
from resume_api import Owner, database

router = APIRouter(prefix="/api/v1", tags=["customer workspace"])


class Dashboard(BaseModel):
    resumes: int
    active_projects: int
    archived_projects: int
    saved_project_versions: int


class Usage(BaseModel):
    window_hours: int
    requests: int
    input_tokens: int
    output_tokens: int
    remaining_daily_requests: int
    daily_request_limit: int
    estimated_usd: float | None
    unpriced_requests: int
    credit_balance: int | None


@router.get("/dashboard", response_model=Dashboard)
def dashboard(owner: Owner):
    with database().begin() as conn:
        return conn.execute(text("""
            SELECT (SELECT count(*) FROM resumes WHERE owner=:owner) AS resumes,
                   count(*) FILTER (WHERE NOT archived) AS active_projects,
                   count(*) FILTER (WHERE archived) AS archived_projects,
                   (SELECT count(*) FROM project_versions v JOIN enhancement_projects p ON p.id=v.project_id
                    WHERE p.owner=:owner) AS saved_project_versions
            FROM enhancement_projects WHERE owner=:owner
        """), {"owner": owner}).mappings().one()


@router.get("/usage", response_model=Usage)
def usage(owner: Owner):
    with database().begin() as conn:
        row = conn.execute(text("""
            SELECT count(*) AS requests, coalesce(sum(input_tokens),0) AS input_tokens,
                coalesce(sum(output_tokens),0) AS output_tokens,
                count(*) FILTER (WHERE input_tokens IS NULL OR output_tokens IS NULL
                    OR input_usd_per_million IS NULL OR output_usd_per_million IS NULL) AS unpriced_requests,
                coalesce(sum(input_tokens*input_usd_per_million + output_tokens*output_usd_per_million),0)
                    /1000000 AS priced_usd
            FROM ai_runs WHERE owner=:owner AND started_at > now()-interval '24 hours'
        """), {"owner": owner}).mappings().one()
        return {**row, "estimated_usd": None if row["unpriced_requests"] else row["priced_usd"],
                "daily_request_limit": owner_daily_limit(), "remaining_daily_requests": max(0, owner_daily_limit() - row["requests"]),
                "window_hours": 24, "credit_balance": credits.balance(conn, owner) if credits.units_per_request() is not None else None}
