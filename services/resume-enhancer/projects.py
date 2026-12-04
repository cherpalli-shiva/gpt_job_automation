"""Independent, owner-scoped tailoring projects with optimistic concurrency."""
from copy import deepcopy
from typing import Annotated, Literal
from uuid import UUID, uuid4

from contract_types import Project, ProjectSummary, ProjectView, SavedProjectVersion, VersionRef
from fastapi import APIRouter, HTTPException, Query, Response
from psycopg.types.json import Jsonb
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import text

from documents import export_document
from profile_review import review
from scoring import AnalysisReport, build_report
from resume_api import Owner, Title, attachment, database, find_resume, load_version
from tailoring import alignment, evidence_for, extract_requirements, match_requirements, propose, render_sections, wording_options

router = APIRouter(prefix="/api/v1/projects", tags=["enhancement projects"])


class CreateProject(BaseModel):
    name: Title
    resume_id: UUID
    version: int = Field(gt=0)
    confirm_evidence: Literal[True]


class Revision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(gt=0)


class Target(Revision):
    title: Title
    company: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=16000)]


class Generate(Revision):
    mode: Literal["conservative", "targeted", "deep"] = "targeted"


class Decision(Revision):
    decision: Literal["accepted", "rejected", "pending"]


class Edit(Revision):
    proposed: Annotated[str, StringConstraints(min_length=1, max_length=30000)]


class Metadata(Revision):
    name: Title
    archived: bool


class Answer(Revision):
    confirm_for_project: bool = False
    answer: Literal["yes", "no", "explain", "skip"]
    context: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1500)] = ""


def get_project(conn, project_id, owner, expected=None, *, lock=False):
    sql = "SELECT * FROM enhancement_projects WHERE id=:id AND owner=:owner"
    if expected is not None or lock:
        sql += " FOR UPDATE"
    row = conn.execute(text(sql), {"id": project_id, "owner": owner}).mappings().one_or_none()
    if row is None:
        raise HTTPException(404, "Project not found.")
    if expected is not None and row["revision"] != expected:
        raise HTTPException(409, "This project changed. Reopen it before saving.")
    return dict(row)


def profile_data(conn, project):
    profile = dict(conn.execute(text(
        "SELECT id, source_resume, source_version, sections, evidence FROM candidate_profiles "
        "WHERE id=:id AND owner=:owner"
    ), {"id": project["profile_id"], "owner": project["owner"]}).mappings().one())
    profile["source"] = project_source(profile["id"], profile.pop("source_resume"), profile.pop("source_version"))
    for requirement_id, answer in project["workflow"]["answers"].items():
        if answer.get("confirm_for_project") and answer["answer"] in {"yes", "explain"}:
            profile["evidence"].append({
                "id": answer["evidence_id"], "origin": "clarification", "requirement_id": requirement_id,
                "section": "Additional experience", "text": answer["context"],
            })
    return profile


def project_source(profile_id, resume_id, resume_version):
    return {"profile_id": profile_id, "resume_id": resume_id, "resume_version": resume_version}


def update(conn, project):
    conn.execute(text("UPDATE enhancement_projects SET workflow=:workflow, name=:name, archived=:archived, "
                      "updated_at=now(), revision=revision+1 WHERE id=:id AND owner=:owner"),
                 {**project, "workflow": Jsonb(project["workflow"])})
    return get_project(conn, project["id"], project["owner"])


def insert_project(conn, owner, profile_id, name, workflow):
    project_id = uuid4()
    conn.execute(text("INSERT INTO enhancement_projects(id,owner,profile_id,name,workflow) "
                      "VALUES (:id,:owner,:profile,:name,:workflow)"),
                 {"id": project_id, "owner": owner, "profile": profile_id, "name": name, "workflow": Jsonb(workflow)})
    return get_project(conn, project_id, owner)


def initial_workflow():
    return {"step": "Job description", "target": None, "matches": [], "answers": {}, "suggestions": [],
            "mode": "targeted", "version": 0}


@router.post("", status_code=201, response_model=Project, response_model_exclude_unset=True)
def create(payload: CreateProject, owner: Owner):
    with database().begin() as conn:
        find_resume(conn, payload.resume_id, owner, lock=True)
        snapshot = load_version(conn, payload.resume_id, payload.version)
        claims = evidence_for(snapshot["sections"], payload.resume_id, payload.version)
        profile = conn.execute(text(
            "INSERT INTO candidate_profiles(id,owner,source_resume,source_version,sections,evidence) "
            "VALUES (:id,:owner,:resume,:version,:sections,:evidence) "
            "ON CONFLICT(owner,source_resume,source_version) DO NOTHING RETURNING id"
        ), {"id": uuid4(), "owner": owner, "resume": payload.resume_id, "version": payload.version,
            "sections": Jsonb(snapshot["sections"]), "evidence": Jsonb(claims)}).scalar_one_or_none()
        if profile is None:
            profile = conn.execute(text("SELECT id FROM candidate_profiles WHERE owner=:owner AND "
                                        "source_resume=:resume AND source_version=:version"),
                                   {"owner": owner, "resume": payload.resume_id, "version": payload.version}).scalar_one()
        return insert_project(conn, owner, profile, payload.name, initial_workflow())


@router.get("", response_model=list[ProjectSummary], response_model_exclude_unset=True)
def list_projects(owner: Owner, search: Annotated[str, Query(max_length=120)] = "",
                  archived: bool = False, offset: Annotated[int, Query(ge=0)] = 0):
    with database().begin() as conn:
        return [dict(row) for row in conn.execute(text(
            "SELECT id,name,revision,archived,updated_at,workflow->>'step' AS step FROM enhancement_projects "
            "WHERE owner=:owner AND archived=:archived AND strpos(lower(name),lower(:search))>0 "
            "ORDER BY updated_at DESC,id LIMIT 50 OFFSET :offset"
        ), {"owner": owner, "archived": archived, "search": search, "offset": offset}).mappings()]


@router.get("/{project_id}", response_model=ProjectView, response_model_exclude_unset=True)
def read(project_id: UUID, owner: Owner):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner)
        profile = profile_data(conn, project)
        workflow = project["workflow"]
        return {**project, "profile": profile, "parsing_review": review(profile["evidence"]),
                "alignment": alignment(workflow["matches"]),
                "preview": render_sections(profile, workflow["suggestions"])}


@router.post("/{project_id}/metadata", response_model=Project, response_model_exclude_unset=True)
def metadata(project_id: UUID, owner: Owner, payload: Metadata):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        project.update(name=payload.name, archived=payload.archived)
        return update(conn, project)


@router.post("/{project_id}/duplicate", status_code=201, response_model=Project, response_model_exclude_unset=True)
def duplicate(project_id: UUID, owner: Owner, payload: Revision):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        workflow = deepcopy(project["workflow"])
        copied = insert_project(conn, owner, project["profile_id"], project["name"][:113] + " (copy)", workflow)
        for suggestion in workflow["suggestions"]:
            suggestion.update(id=str(uuid4()), project_id=str(copied["id"]))
        workflow["version"] = 0
        if workflow["step"] == "Export":
            workflow["step"] = "Compare"
        copied["workflow"] = workflow
        return update(conn, copied)


@router.delete("/{project_id}", status_code=204)
def delete(project_id: UUID, owner: Owner, revision: int):
    with database().begin() as conn:
        get_project(conn, project_id, owner, revision)
        conn.execute(text("DELETE FROM enhancement_projects WHERE id=:id AND owner=:owner"),
                     {"id": project_id, "owner": owner})
    return Response(status_code=204)


@router.post("/{project_id}/target", response_model=Project, response_model_exclude_unset=True)
def target(project_id: UUID, owner: Owner, payload: Target):
    requirements = extract_requirements(payload.description)
    if not 1 <= len(requirements) <= 100:
        raise HTTPException(422, "Use a description with 1 to 100 identifiable requirements.")
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        workflow = project["workflow"]
        workflow["answers"] = {}
        profile = profile_data(conn, project)
        workflow.update(target=payload.model_dump(exclude={"revision"}), step="Analysis", answers={}, suggestions=[],
                        matches=match_requirements(requirements, profile["evidence"]))
        return update(conn, project)


@router.post("/{project_id}/answers/{requirement_id}", response_model=Project, response_model_exclude_unset=True)
def answer(project_id: UUID, requirement_id: str, owner: Owner, payload: Answer):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        workflow = project["workflow"]
        match = next((row for row in workflow["matches"] if row["id"] == requirement_id), None)
        if match is None or (match["classification"] == "direct" and requirement_id not in workflow["answers"]):
            raise HTTPException(422, "Select an unresolved requirement.")
        if payload.answer in {"yes", "explain"} and len(payload.context) < 15:
            raise HTTPException(422, "Describe a specific task, tool or outcome from your own experience.")
        workflow["answers"][requirement_id] = payload.model_dump(exclude={"revision"})
        workflow["answers"][requirement_id]["evidence_id"] = str(uuid4())
        profile = profile_data(conn, project)
        requirements = [{key: row[key] for key in ("id", "phrase", "priority")} for row in workflow["matches"]]
        workflow["matches"] = match_requirements(requirements, profile["evidence"])
        workflow["suggestions"] = []
        workflow["step"] = "Clarifications"
        return update(conn, project)


@router.post("/{project_id}/generate", response_model=Project, response_model_exclude_unset=True)
def generate(project_id: UUID, owner: Owner, payload: Generate):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        return generate_locked(conn, project, payload.mode)


def generate_locked(conn, project, mode):
    workflow = project["workflow"]
    if not workflow["target"]:
        raise HTTPException(409, "Save a job description first.")
    profile = profile_data(conn, project)
    proposals = propose(project["id"], profile, workflow["matches"], mode)
    old = {(item["target_id"], item["proposed"]): item for item in workflow["suggestions"]}
    for index, proposal in enumerate(proposals):
        proposals[index] = old.get((proposal["target_id"], proposal["proposed"]), proposal)
    workflow.update(mode=mode, suggestions=proposals, step="Compare")
    return update(conn, project)


@router.post("/{project_id}/bulk-accept", response_model=Project, response_model_exclude_unset=True)
def bulk_accept(project_id: UUID, owner: Owner, payload: Revision):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        if not project["workflow"]["suggestions"]:
            raise HTTPException(409, "Generate suggestions before reviewing changes.")
        for suggestion in project["workflow"]["suggestions"]:
            if (suggestion["validation"] == "verified" and suggestion["risk"] == "low"
                    and not suggestion["confirmation_required"] and suggestion["decision"] == "pending"):
                suggestion["decision"] = "accepted"
        render_sections(profile_data(conn, project), project["workflow"]["suggestions"])
        project["workflow"]["step"] = "Compare"
        return update(conn, project)


@router.post("/{project_id}/suggestions/{suggestion_id}", response_model=Project, response_model_exclude_unset=True)
def decide(project_id: UUID, suggestion_id: UUID, owner: Owner, payload: Decision):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        selected = next((s for s in project["workflow"]["suggestions"] if s["id"] == str(suggestion_id)), None)
        if selected is None:
            raise HTTPException(404, "Suggestion not found.")
        selected["decision"] = payload.decision
        project["workflow"]["step"] = "Compare"
        return update(conn, project)


@router.post("/{project_id}/suggestions/{suggestion_id}/edit", response_model=Project, response_model_exclude_unset=True)
def edit(project_id: UUID, suggestion_id: UUID, owner: Owner, payload: Edit):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        selected = next((s for s in project["workflow"]["suggestions"] if s["id"] == str(suggestion_id)), None)
        if selected is None:
            raise HTTPException(404, "Suggestion not found.")
        if selected["change_type"] != "clarity" or payload.proposed not in wording_options(selected["original"]):
            raise HTTPException(422, "This wording requires new factual evidence or an unsupported rewrite.")
        selected.update(proposed=payload.proposed, decision="pending")
        project["workflow"]["step"] = "Compare"
        return update(conn, project)


@router.post("/{project_id}/versions", status_code=201, response_model=Project, response_model_exclude_unset=True)
def save(project_id: UUID, owner: Owner, payload: Revision):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner, payload.revision)
        workflow = project["workflow"]
        if workflow["step"] != "Compare":
            raise HTTPException(409, "Review suggestions before saving a final version.")
        report = build_report(project, profile_data(conn, project))
        sections = report["sections"]["final"]
        report.update(project_id=str(project_id), revision=project["revision"] + 1)
        workflow.update(step="Export", version=workflow["version"] + 1)
        conn.execute(text("INSERT INTO project_versions(project_id,number,sections,provenance,report) "
                          "VALUES (:id,:number,:sections,:provenance,:report)"),
                     {"id": project_id, "number": workflow["version"], "sections": Jsonb(sections),
                      "provenance": Jsonb(workflow), "report": Jsonb(report)})
        return update(conn, project)


@router.get("/{project_id}/report", response_model=AnalysisReport)
def project_report(project_id: UUID, owner: Owner):
    with database().begin() as conn:
        project = get_project(conn, project_id, owner)
        if not project["workflow"]["target"]:
            raise HTTPException(409, "Save a job description first.")
        return build_report(project, profile_data(conn, project))


@router.get("/{project_id}/versions", response_model=list[VersionRef])
def project_history(project_id: UUID, owner: Owner, offset: Annotated[int, Query(ge=0)] = 0):
    with database().begin() as conn:
        get_project(conn, project_id, owner)
        return conn.execute(text("SELECT number,created_at FROM project_versions WHERE project_id=:id "
                                 "ORDER BY number DESC LIMIT 50 OFFSET :offset"),
                            {"id": project_id, "offset": offset}).mappings().all()


@router.get("/{project_id}/versions/{number}", response_model=SavedProjectVersion)
def project_version(project_id: UUID, number: int, owner: Owner):
    with database().begin() as conn:
        row = conn.execute(text(
            "SELECT v.project_id,v.number,v.created_at,v.sections,"
            "jsonb_build_object('title',v.provenance->'target'->>'title',"
            "'company',v.provenance->'target'->>'company') AS target,"
            "p.profile_id,c.source_resume,c.source_version FROM project_versions v "
            "JOIN enhancement_projects p ON p.id=v.project_id "
            "JOIN candidate_profiles c ON c.id=p.profile_id AND c.owner=p.owner "
            "WHERE v.project_id=:id AND v.number=:v AND p.owner=:owner"
        ), {"id": project_id, "v": number, "owner": owner}).mappings().first()
        if row is None:
            raise HTTPException(404, "Version not found.")
        return {**row, "source": project_source(row.profile_id, row.source_resume, row.source_version)}


@router.get("/{project_id}/versions/{number}/report", response_model=AnalysisReport)
def saved_report(project_id: UUID, number: int, owner: Owner):
    with database().begin() as conn:
        get_project(conn, project_id, owner)
        row = conn.execute(text("SELECT report FROM project_versions WHERE project_id=:id AND number=:v"),
                           {"id": project_id, "v": number}).first()
        if row is None:
            raise HTTPException(404, "Version not found.")
        if row.report is None:
            raise HTTPException(409, "This version predates analysis report snapshots.")
        return row.report


@router.get("/{project_id}/versions/{number}/{kind}")
def download(project_id: UUID, number: int, kind: Literal["pdf", "docx"], owner: Owner):
    with database().begin() as conn:
        get_project(conn, project_id, owner)
        sections = conn.execute(text("SELECT sections FROM project_versions WHERE project_id=:id AND number=:v"),
                                {"id": project_id, "v": number}).scalar_one_or_none()
        if sections is None:
            raise HTTPException(404, "Version not found.")
    media = "application/pdf" if kind == "pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return attachment(export_document(sections, kind), media, f"tailored-v{number}.{kind}")
