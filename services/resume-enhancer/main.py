"""Local comparison of user-selected phrases against resume text."""

from typing import Annotated

from analysis import contains_phrase
from admin_api import router as admin_router
from accounts import router as accounts_router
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
