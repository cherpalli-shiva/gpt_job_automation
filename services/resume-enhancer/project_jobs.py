"""Queue project generation using a lease and a project revision as write fences."""
import os
from time import sleep
from uuid import UUID, uuid4

from contract_types import ProcessingJob
from fastapi import APIRouter, HTTPException
from sqlalchemy import text

import credits
from accounts import erase_pending
from rewrite_jobs import configured_model, execute_rewrite
from projects import Generate, Revision, get_project, generate_locked
from resume_api import Owner, database

router = APIRouter(prefix="/api/v1/projects/{project_id}/jobs", tags=["project processing"])
PUBLIC = "id,base_revision,mode,status,attempts,retried,error,created_at,updated_at"


def require_worker():
    if os.getenv("APPLYRIX_PROJECT_JOBS_ENABLED", "true").lower() != "true":
        raise HTTPException(503, "Enhancement processing is unavailable while the worker is disabled.")


@router.post("", status_code=202, response_model=ProcessingJob, response_model_exclude_unset=True)
def enqueue(project_id: UUID, owner: Owner, payload: Generate):
    require_worker()
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, lock=True)
        params = {"project": project_id, "base": payload.revision, "mode": payload.mode}
        existing = conn.execute(text(f"SELECT {PUBLIC} FROM project_jobs WHERE project_id=:project "
                                     "AND base_revision=:base AND mode=:mode"), params).mappings().one_or_none()
        if existing:
            return dict(existing)
        if project["revision"] != payload.revision:
            raise HTTPException(409, "This project changed. Reopen it before saving.")
        if not project["workflow"]["target"]:
            raise HTTPException(409, "Save a job description first.")
        # All enqueues serialize on the project row. Do not write to existing
        # queue rows: the worker can already hold a job lock while applying it.
        return dict(conn.execute(text(
            "INSERT INTO project_jobs(id,project_id,base_revision,mode) VALUES(:id,:project,:base,:mode) "
            f"RETURNING {PUBLIC}"
        ), {**params, "id": uuid4()}).mappings().one())


@router.post("/regenerate/{suggestion_id}", status_code=202, response_model=ProcessingJob, response_model_exclude_unset=True)
def regenerate(project_id: UUID, suggestion_id: UUID, owner: Owner, payload: Revision):
    require_worker()
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, lock=True)
        key = {"project": project_id, "base": payload.revision, "suggestion": suggestion_id}
        existing = conn.execute(text(f"SELECT {PUBLIC} FROM project_jobs WHERE project_id=:project "
                                     "AND base_revision=:base AND mode='rewrite' AND suggestion_id=:suggestion"),
                                key).mappings().one_or_none()
        if existing:
            return dict(existing)
        if project["revision"] != payload.revision:
            raise HTTPException(409, "This project changed. Reopen it before saving.")
        suggestion = next((s for s in project["workflow"]["suggestions"] if s["id"] == str(suggestion_id)), None)
        if not suggestion or suggestion["change_type"] != "clarity":
            raise HTTPException(422, "Select a supported wording change.")
        configured_model()
        return dict(conn.execute(text(
            "INSERT INTO project_jobs(id,project_id,base_revision,mode,suggestion_id) "
            f"VALUES(:id,:project,:base,'rewrite',:suggestion) RETURNING {PUBLIC}"
        ), {**key, "id": uuid4()}).mappings().one())


@router.get("", response_model=list[ProcessingJob], response_model_exclude_unset=True)
def recent(project_id: UUID, owner: Owner):
    with database().begin() as conn:
        get_project(conn, project_id, owner)
        return [dict(r) for r in conn.execute(text(f"SELECT {PUBLIC} FROM project_jobs WHERE project_id=:project "
                                                   "ORDER BY created_at DESC LIMIT 10"), {"project": project_id}).mappings()]


@router.get("/{job_id}", response_model=ProcessingJob)
def job_status(project_id: UUID, job_id: UUID, owner: Owner):
    with database().begin() as conn:
        get_project(conn, project_id, owner)
        row = conn.execute(text(f"SELECT {PUBLIC} FROM project_jobs WHERE project_id=:project AND id=:id"),
                           {"project": project_id, "id": job_id}).mappings().one_or_none()
        if row is None:
            raise HTTPException(404, "Job not found.")
        return row


@router.post("/{job_id}/cancel", response_model=ProcessingJob, response_model_exclude_unset=True)
def cancel(project_id: UUID, job_id: UUID, owner: Owner):
    with database().begin() as conn:
        get_project(conn, project_id, owner)
        row = conn.execute(text("UPDATE project_jobs SET status='cancelled',lease=NULL,updated_at=now() "
                                "WHERE project_id=:project AND id=:id AND status IN ('pending','running') "
                                f"RETURNING {PUBLIC}"), {"project": project_id, "id": job_id}).mappings().one_or_none()
        if row is None:
            raise HTTPException(409, "This job is unavailable for cancellation.")
        return dict(row)


@router.post("/{job_id}/retry", status_code=202, response_model=ProcessingJob,
             responses={404: {"description": "Project or job unavailable"},
                        409: {"description": "Job or project state prevents retry"}})
def retry_job(project_id: UUID, job_id: UUID, owner: Owner):
    """Requeue a failed or cancelled rules-based job once, preserving its ID."""
    require_worker()
    params = {"project": project_id, "id": job_id}
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, lock=True)
        job = conn.execute(text(f"SELECT {PUBLIC} FROM project_jobs WHERE project_id=:project AND id=:id"),
                           params).mappings().one_or_none()
        if job is None:
            raise HTTPException(404, "Job not found.")
        if job["retried"]:
            return dict(job)
        if job["mode"] == "rewrite" or job["status"] not in {"failed", "cancelled"}:
            raise HTTPException(409, "Only failed or cancelled rules-based jobs can be retried.")
        if project["revision"] != job["base_revision"]:
            raise HTTPException(409, "This project changed. Reopen it and start a new job.")
        return dict(conn.execute(text(
            "UPDATE project_jobs SET status='pending',attempts=0,retried=true,"
            "lease=NULL,expires_at=NULL,error=NULL,updated_at=now() "
            "WHERE project_id=:project AND id=:id "
            f"RETURNING {PUBLIC}"
        ), params).mappings().one())


def claim():
    with database().begin() as conn:
        credits.release_abandoned(conn)
        conn.execute(text("UPDATE project_jobs SET status='failed', error='Worker retry limit reached.',lease=NULL,"
                          "updated_at=now() WHERE status='running' AND expires_at<now() AND (attempts>=3 OR mode='rewrite')"))
        row = conn.execute(text(
            "WITH ready AS (SELECT id FROM project_jobs WHERE status='pending' OR "
            "(status='running' AND expires_at<now() AND attempts<3 AND mode<>'rewrite') ORDER BY created_at "
            "FOR UPDATE SKIP LOCKED LIMIT 1) UPDATE project_jobs j SET lease=:lease, status='running',error=NULL, "
            "attempts=attempts+1, expires_at=now()+interval '60 seconds',updated_at=now() "
            "FROM ready WHERE j.id=ready.id RETURNING j.*"
        ), {"lease": uuid4()}).mappings().one_or_none()
        return dict(row) if row else None


def execute(job):
    params = {"id": job["id"], "lease": job["lease"]}
    try:
        if job["mode"] == "rewrite":
            execute_rewrite(job)
            return
        with database().begin() as conn:
            conn.execute(text("SET LOCAL statement_timeout='30s'"))
            locked = conn.execute(text("SELECT id FROM project_jobs WHERE id=:id AND lease=:lease AND "
                                       "status='running' AND expires_at>now() FOR UPDATE"), params).scalar_one_or_none()
            if locked is None:
                return
            owner = conn.execute(text("SELECT owner FROM enhancement_projects WHERE id=:id"),
                                 {"id": job["project_id"]}).scalar_one()
            project = get_project(conn, job["project_id"], owner, job["base_revision"])
            generate_locked(conn, project, job["mode"])
            conn.execute(text("UPDATE project_jobs SET status='completed',error=NULL,lease=NULL,updated_at=now() WHERE id=:id"), params)
    except Exception as exc:
        stale = isinstance(exc, HTTPException) and exc.status_code == 409
        retry = not stale and job["mode"] != "rewrite" and job["attempts"] < 3
        with database().begin() as conn:
            conn.execute(text("UPDATE project_jobs SET status=:status,error=:error,lease=NULL,updated_at=now() "
                              "WHERE id=:id AND lease=:lease"), {**params, "status": "pending" if retry else "failed",
                              "error": "The project changed. Generate again." if stale else "Processing failed."})


if __name__ == "__main__":
    while True:
        erase_pending()
        job = claim()
        if job:
            execute(job)
        else:
            sleep(1)
