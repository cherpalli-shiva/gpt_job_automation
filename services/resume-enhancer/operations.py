"""Process probes, privacy-preserving diagnostics and optional browser origins."""
import logging
import os
import re
from typing import Literal
from urllib.parse import urlsplit
from uuid import uuid4

from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from storage import database
from security import staging_testers

router = APIRouter(tags=["operations"])
logger = logging.getLogger("applyrix.api")


@router.get("/healthz")
def health() -> dict[str, Literal["ok"]]:
    return {"status": "ok"}


@router.get("/version")
def version() -> dict[str, str | None]:
    commit = os.getenv("RENDER_GIT_COMMIT", "")
    return {"commit": commit if re.fullmatch(r"[0-9a-fA-F]{40}", commit) else None}


@router.get("/readyz")
def ready() -> dict[str, Literal["ready"]]:
    environment = os.getenv("APP_ENV", "development")
    if environment not in {"development", "staging", "production"}:
        raise HTTPException(503, "Invalid service environment.")
    hosted = environment in {"staging", "production"}
    if hosted and not os.getenv("AUTH_ISSUER", "").startswith("https://"):
        raise HTTPException(503, "A trusted identity issuer is required.")
    if environment == "staging" and not staging_testers():
        raise HTTPException(503, "Staging tester access is not configured.")
    try:
        with database().connect() as conn:
            # Test features required by this binary, including after compatible additive upgrades.
            conn.execute(text("SELECT report FROM project_versions LIMIT 0"))
            conn.execute(text("SELECT output_usd_per_million FROM ai_runs LIMIT 0"))
            conn.execute(text("SELECT units FROM usage_credits LIMIT 0"))
            conn.execute(text("SELECT retried FROM project_jobs LIMIT 0"))
            conn.execute(text("SELECT status FROM account_profiles LIMIT 0"))
            conn.execute(text("SELECT profile FROM career_profile_revisions LIMIT 0"))
            if hosted:
                exposed = conn.execute(text("""
                    SELECT EXISTS (
                      SELECT 1 FROM pg_roles r CROSS JOIN pg_class t
                      WHERE r.rolname IN ('anon','authenticated','service_role')
                      AND t.relnamespace = (SELECT relnamespace FROM pg_class WHERE oid = 'account_profiles'::regclass)
                      AND t.relkind IN ('r','p','v','m','f')
                      AND has_schema_privilege(r.oid,t.relnamespace,'USAGE')
                      AND (has_table_privilege(r.oid,t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
                           OR has_any_column_privilege(r.oid,t.oid,'SELECT,INSERT,UPDATE,REFERENCES'))
                    )
                """)).scalar_one()
                if exposed:
                    raise HTTPException(503, "Private table permissions require review.")
    except SQLAlchemyError:
        raise HTTPException(503, "Database or required schema unavailable.") from None
    return {"status": "ready"}


def browser_origins(value: str) -> list[str]:
    origins = [origin.strip() for origin in value.split(",") if origin.strip()]
    for origin in origins:
        url = urlsplit(origin)
        local = url.hostname in {"localhost", "127.0.0.1", "::1"}
        if (not url.hostname or url.scheme not in ({"https", "http"} if local else {"https"})
            or url.username or url.password or url.path or url.fragment or url.query or "*" in origin):
            raise ValueError("CORS_ORIGINS must list exact HTTPS origins or loopback HTTP origins.")
    return origins


def configure(app: FastAPI):
    @app.middleware("http")
    async def trace(request: Request, call_next):
        request_id = str(uuid4())
        try:
            response = await call_next(request)
        except Exception as exc:
            logger.error("Request failed request_id=%s error_type=%s", request_id, type(exc).__name__)
            response = JSONResponse({"detail": "Unexpected service error."}, status_code=500)
        response.headers["X-Request-ID"] = request_id
        if request.url.path.startswith("/api/v1/"):
            response.headers["Cache-Control"] = "private, no-store"
        if request.url.path == "/version":
            response.headers["Cache-Control"] = "no-store"
        if os.getenv("APP_ENV") == "staging" or request.url.path == "/version":
            response.headers["X-Robots-Tag"] = "noindex"
        return response

    origins = browser_origins(os.getenv("CORS_ORIGINS", ""))
    if origins:
        app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False,
                           allow_methods=["GET", "POST", "DELETE"], allow_headers=[
                               "Authorization", "Content-Type", "X-Resume-Title"],
                           expose_headers=["X-Request-ID", "Content-Disposition"])
    app.include_router(router)
