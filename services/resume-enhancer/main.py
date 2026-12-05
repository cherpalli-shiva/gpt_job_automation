"""Local comparison of user-selected phrases against resume text."""

from typing import Annotated

from analysis import contains_phrase
from operations import configure
from admin_api import router as admin_router
from accounts import router as accounts_router
from career_profile import router as career_router
from reference_data import router as reference_router
from customer_api import router as customer_router
from enhancement import router as enhancement_router
from job_api import router as job_router
from resume_api import router as resume_router
from projects import router as project_router
from project_jobs import router as jobs_router

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, StringConstraints

app = FastAPI(title="Resume Enhancer", version="0.1.0")

configure(app)

ResumeText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30_000)]
Phrase = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class MatchRequest(BaseModel):
    resume: ResumeText
    phrases: Annotated[list[Phrase], Field(min_length=1, max_length=25)]


class PhraseMatch(BaseModel):
    phrase: str
    evidence: str | None


@app.post("/match", response_model=list[PhraseMatch])
def match(payload: MatchRequest) -> list[PhraseMatch]:
    results = []
    seen = set()
    lines = payload.resume.splitlines()
    for phrase in payload.phrases:
        normalized = phrase.casefold()
        if normalized in seen:
            continue
        seen.add(normalized)
        evidence = next((line.strip() for line in lines if contains_phrase(line, phrase)), None)
        results.append(PhraseMatch(phrase=phrase, evidence=evidence))
    return results


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, error: RequestValidationError):
    return JSONResponse({"detail": "Check the submitted fields and supported size limits."}, status_code=422)


app.include_router(resume_router)
app.include_router(job_router)

app.include_router(enhancement_router)
app.include_router(admin_router)

app.include_router(project_router)

app.include_router(jobs_router)

app.include_router(accounts_router)
app.include_router(customer_router)
app.include_router(career_router)
app.include_router(reference_router)


def api_schema():
    """Describe the service's actual uniform error envelope and private downloads."""
    from fastapi.openapi.utils import get_openapi

    if app.openapi_schema is not None:
        return app.openapi_schema
    schema = get_openapi(title=app.title, version=app.version, routes=app.routes)
    error = {"type": "object", "required": ["detail"], "properties": {"detail": {"type": "string"}}}
    schema["components"]["schemas"]["ApiError"] = error
    for path, operations in schema["paths"].items():
        for operation in operations.values():
            if "responses" not in operation:
                continue
            responses = operation["responses"]
            codes = {"422": "Invalid input"} if "422" in responses else {}
            if path == "/readyz":
                codes["503"] = "Database, permissions or configuration unavailable"
            if operation.get("security"):
                if path.endswith("/account/delete") or "/admin/" in path:
                    codes["403"] = "Elevated authorization required"
                if path.endswith("/enhance"):
                    codes["502"] = "Invalid provider response"
                if "{" in path:
                    codes["404"] = "Resource unavailable or not owned"
                if path.startswith("/api/v1/projects") or path.endswith(("/restore", "/versions", "/enhance", "/draft", "/complete")):
                    codes["409"] = "Conflicting revision or workflow state"
                if path.startswith("/api/v1/career-profile"):
                    codes["403"] = "Staging tester access required"
                    if path.endswith(("/import", "/professional", "/draft", "/complete")):
                        codes["404"] = "Owned resume or approved profile revision unavailable"
                if path.endswith("/enhance") or "/jobs" in path:
                    codes["429"] = "Usage quota reached"
                if path == "/api/v1/resumes" and "requestBody" in operation:
                    codes["413"] = "Upload exceeds byte limit"
                codes.update({"401": "Invalid or expired session", "503": "Required service unavailable"})
            for code, label in codes.items():
                responses[code] = {"description": label, "content": {"application/json": {
                    "schema": {"$ref": "#/components/schemas/ApiError"}}}}
            if path.endswith(("/original", "/{file_format}", "/{kind}")):
                responses["200"]["content"] = {media: {"schema": {"type": "string", "format": "binary"}}
                    for media in ("application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
    app.openapi_schema = schema
    return schema


app.openapi = api_schema
