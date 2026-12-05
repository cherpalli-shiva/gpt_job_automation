"""Close the signed-in account and retry removal of its external identity."""
import hashlib
import os
import time
from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text

from resume_api import database
from security import current_claims

router = APIRouter(prefix="/api/v1/account", tags=["account"])


class AccountProfile(BaseModel):
    status: Literal["active"]
    created_at: datetime
    updated_at: datetime
    entitlements: list[str]


@router.post("/profile", response_model=AccountProfile)
def ensure_profile(claims: Annotated[dict, Depends(current_claims)]):
    """Initialize the workspace once, without changing existing settings."""
    with database().begin() as conn:
        owner = {"owner": claims["sub"]}
        conn.execute(text("INSERT INTO account_profiles(owner) VALUES(:owner) ON CONFLICT DO NOTHING"), owner)
        row = conn.execute(text(
            "SELECT status, created_at, updated_at FROM account_profiles WHERE owner=:owner"
        ), owner).mappings().one()
        return {**row, "entitlements": ["resume-enhancer"]}


class ErasureRequest(BaseModel):
    confirmation: Literal["DELETE MY ACCOUNT"]


@router.post("/delete", status_code=202)
def close_account(payload: ErasureRequest, claims: Annotated[dict, Depends(current_claims)]):
    now = time.time()
    if not any(isinstance(method, dict) and method.get("method") == "password" and
               isinstance(method.get("timestamp"), (int, float)) and 0 <= now - method["timestamp"] <= 300
               for method in claims.get("amr", [])):
        raise HTTPException(403, "Sign in again with your password before deleting your account.")
    if not os.getenv("SUPABASE_SERVICE_ROLE_KEY"):
        raise HTTPException(503, "Account deletion is unavailable until identity administration is configured.")
    try:
        subject = UUID(claims["sub"])
    except ValueError as error:
        raise HTTPException(422, "A valid identity-provider account is required.") from error
    owner = claims["sub"]
    digest = hashlib.sha256(owner.encode()).hexdigest()
    with database().begin() as conn:
        conn.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:owner, 397))"), {"owner": owner})
        conn.execute(text("INSERT INTO account_erasures(subject_digest,pending_subject,status) "
                          "VALUES(:digest,:subject,'pending') ON CONFLICT DO NOTHING"), {"digest": digest, "subject": subject})
        for table in ("career_profiles", "account_profiles", "enhancement_projects", "candidate_profiles", "usage_credits", "ai_runs", "resumes"):
            conn.execute(text(f"DELETE FROM {table} WHERE owner=:owner"), {"owner": owner})
    return {"status": "local_data_removed", "identity": "scheduled_for_removal"}


def erase_pending():
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    issuer = os.getenv("AUTH_ISSUER", "")
    if not key or not issuer.startswith("https://"):
        return False
    with database().begin() as conn:
        row = conn.execute(text("SELECT * FROM account_erasures WHERE status='pending' AND retry_at<=now() "
                                "ORDER BY requested_at FOR UPDATE SKIP LOCKED LIMIT 1")).mappings().one_or_none()
        if row is None:
            return False
        try:
            response = httpx.delete(f"{issuer.rstrip('/')}/admin/users/{row['pending_subject']}",
                                    headers={"apikey": key, "Authorization": f"Bearer {key}"}, timeout=8)
            complete = response.is_success or (
                response.status_code == 404 and response.json().get("code") == "user_not_found"
            )
        except (httpx.HTTPError, ValueError, AttributeError):
            complete = False
        if complete:
            conn.execute(text("UPDATE account_erasures SET status='completed',pending_subject=NULL "
                              "WHERE subject_digest=:digest"), {"digest": row["subject_digest"]})
        else:
            conn.execute(text("UPDATE account_erasures SET attempts=attempts+1, retry_at=now()+interval '5 minutes', "
                              "status=CASE WHEN attempts>=4 THEN 'failed' ELSE 'pending' END "
                              "WHERE subject_digest=:digest"), {"digest": row["subject_digest"]})
        return True
