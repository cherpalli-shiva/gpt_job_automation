"""Shared wire types used by the project and document APIs."""
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

from tailoring import Suggestion


class SectionView(BaseModel):
    heading: str
    text: str


class VersionRef(BaseModel):
    number: int
    created_at: datetime


class SavedVersion(VersionRef):
    sections: list[SectionView]


class UploadResult(BaseModel):
    id: UUID
    title: str
    version: SavedVersion


class ResumeRef(BaseModel):
    id: UUID
    title: str
    created_at: datetime


class ResumeView(ResumeRef):
    original_type: str
    version: SavedVersion


class Evidence(BaseModel):
    id: str
    section: str
    text: str
    section_index: int | None = None
    line_index: int | None = None
    origin: str | None = None
    requirement_id: str | None = None


class Match(BaseModel):
    id: str
    phrase: str
    priority: Literal["required", "preferred", "responsibilities", "context"]
    classification: Literal["direct", "transferable", "partial", "missing", "requires confirmation"]
    evidence_ids: list[str]
    reason: str
    recommended_action: str
    confidence: str


class TargetView(BaseModel):
    title: str
    company: str
    description: str


class AnswerView(BaseModel):
    answer: Literal["yes", "no", "skip", "explain"]
    context: str
    confirm_for_project: bool
    evidence_id: str


class Workflow(BaseModel):
    step: Literal["Job description", "Analysis", "Clarifications", "Compare", "Export"]
    target: TargetView | None
    matches: list[Match]
    answers: dict[str, AnswerView]
    suggestions: list[Suggestion]
    mode: Literal["targeted", "conservative", "deep"]
    version: int


class ProjectRow(BaseModel):
    id: UUID
    name: str
    revision: int
    archived: bool
    updated_at: datetime


class ProjectSummary(ProjectRow):
    step: str


class Project(ProjectRow):
    owner: str
    profile_id: UUID
    workflow: Workflow
    created_at: datetime


class ProfileView(BaseModel):
    id: UUID
    sections: list[SectionView]
    evidence: list[Evidence]


class ProjectView(Project):
    profile: ProfileView
    parsing_review: dict[str, list[dict]]
    alignment: dict[str, int]
    preview: list[SectionView]


class ProcessingJob(BaseModel):
    id: UUID
    base_revision: int
    mode: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    attempts: int
    error: str | None
    created_at: datetime
    updated_at: datetime
