"""Persist confirmed job requirements and compare against a saved version."""

from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from psycopg.types.json import Jsonb
from pydantic import BaseModel, Field, StringConstraints, model_validator
from sqlalchemy import text

from analysis import analyze_sections
from contract_types import LegacyAnalysis
from resume_api import Owner, Title, database, find_resume, load_version

router = APIRouter(prefix="/api/v1/resumes/{resume_id}", tags=["analysis"])


class Requirement(BaseModel):
    phrase: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    priority: Literal["required", "preferred"]


class JobTarget(BaseModel):
    title: Title
    company: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20_000)]
    requirements: list[Requirement] = Field(min_length=1, max_length=50)

    @model_validator(mode="after")
    def no_duplicates(self):
        if len({item.phrase.casefold() for item in self.requirements}) != len(self.requirements):
            raise ValueError("List each requirement once.")
        return self


def load_target(connection, resume_id):
    row = connection.execute(text(
        "SELECT title, company, description, requirements FROM job_targets WHERE resume_id=:id"
    ), {"id": resume_id}).mappings().one_or_none()
    return dict(row) if row else None


@router.get("/job-description", response_model=JobTarget | None)
def get_target(resume_id: UUID, owner: Owner):
    with database().begin() as connection:
        find_resume(connection, resume_id, owner)
        return load_target(connection, resume_id)


@router.post("/job-description", response_model=JobTarget)
def save_target(resume_id: UUID, owner: Owner, payload: JobTarget):
    with database().begin() as connection:
        find_resume(connection, resume_id, owner, lock=True)
        values = payload.model_dump()
        values["requirements"] = Jsonb(values["requirements"])
        connection.execute(text(
            "INSERT INTO job_targets (resume_id, title, company, description, requirements) "
            "VALUES (:id, :title, :company, :description, :requirements) "
            "ON CONFLICT (resume_id) DO UPDATE SET title=excluded.title, company=excluded.company, "
            "description=excluded.description, requirements=excluded.requirements, updated_at=now()"
        ), {"id": resume_id, **values})
        return load_target(connection, resume_id)


@router.get("/analysis", response_model=LegacyAnalysis)
def analyze(resume_id: UUID, owner: Owner, version: Annotated[int, Query(gt=0)]):
    with database().begin() as connection:
        find_resume(connection, resume_id, owner)
        target = load_target(connection, resume_id)
        if target is None:
            raise HTTPException(409, "Save a job description before analyzing.")
        snapshot = load_version(connection, resume_id, version)
    return {"version": version, **analyze_sections(snapshot["sections"], target["requirements"])}
