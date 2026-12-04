"""Authenticated document lifecycle and immutable resume versions."""

from typing import Annotated, Literal
from uuid import UUID, uuid4

from contract_types import ResumeRef, ResumeView, SavedVersion, UploadResult, VersionRef
from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, Response
from pydantic import BaseModel, Field, StringConstraints, model_validator
from sqlalchemy import Connection, text

from documents import MAX_TEXT_LENGTH, MAX_UPLOAD_BYTES, DocumentError, export_document, extract_sections, parse_document
from security import current_owner
from storage import database

router = APIRouter(prefix="/api/v1/resumes", tags=["resumes"])
Owner = Annotated[str, Depends(current_owner)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class Section(BaseModel):
    heading: Title
    text: Annotated[str, StringConstraints(max_length=MAX_TEXT_LENGTH)]


class SaveVersion(BaseModel):
    base_version: int = Field(gt=0)
    sections: list[Section] = Field(min_length=1, max_length=100)

    @model_validator(mode="after")
    def validate_size(self):
        if sum(len(section.text) for section in self.sections) > MAX_TEXT_LENGTH:
            raise ValueError("Resume content exceeds 30,000 characters.")
        return self


class RestoreVersion(BaseModel):
    base_version: int = Field(gt=0)
    target_version: int = Field(gt=0)


def find_resume(connection: Connection, resume_id: UUID, owner: str, *, lock: bool = False):
    sql = "SELECT id, title, original_type, created_at FROM resumes WHERE id=:id AND owner=:owner"
    if lock:
        sql += " FOR UPDATE"
    row = connection.execute(text(sql), {"id": resume_id, "owner": owner}).mappings().one_or_none()
    if row is None:
        raise HTTPException(404, "Resume not found.")
    return row


def load_version(connection: Connection, resume_id: UUID, number: int | None = None):
    row = connection.execute(text(
        "SELECT number, sections, created_at FROM resume_versions "
        "WHERE resume_id=:id AND (CAST(:number AS integer) IS NULL OR number=:number) "
        "ORDER BY number DESC LIMIT 1"
    ), {"id": resume_id, "number": number}).mappings().one_or_none()
    if row is None:
        raise HTTPException(404, "Version not found.")
    return dict(row)


def insert_version(connection: Connection, resume_id: UUID, number: int, sections: list[dict]):
    from psycopg.types.json import Jsonb

    connection.execute(text(
        "INSERT INTO resume_versions (resume_id, number, sections) VALUES (:id, :number, :sections)"
    ), {"id": resume_id, "number": number, "sections": Jsonb(sections)})
    return load_version(connection, resume_id, number)


@router.post("", status_code=201, openapi_extra={"requestBody": {"required": True, "content": {media: {"schema": {"type": "string", "format": "binary"}} for media in ("application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/octet-stream")}}}, response_model=UploadResult, response_model_exclude_unset=True)
async def upload_resume(
    request: Request,
    owner: Owner,
    title: Annotated[Title, Header(alias="X-Resume-Title")],
):
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "Upload a document of up to 5 MiB.")
        data.extend(chunk)
    from starlette.concurrency import run_in_threadpool

    return await run_in_threadpool(store_resume, owner, title, bytes(data))


def store_resume(owner: str, title: str, data: bytes):
    try:
        original_type, extracted_text = parse_document(data)
    except DocumentError as error:
        raise HTTPException(422, str(error)) from error
    sections = extract_sections(extracted_text)
    if not sections or len(sections) > 100:
        raise HTTPException(422, "The document must contain 1 to 100 non-empty sections.")
    resume_id = uuid4()
    with database().begin() as connection:
        connection.execute(text(
            "INSERT INTO resumes (id, owner, title, original, original_type, extracted_text) "
            "VALUES (:id, :owner, :title, :original, :original_type, :extracted_text)"
        ), {"id": resume_id, "owner": owner, "title": title, "original": data,
            "original_type": original_type, "extracted_text": extracted_text})
        version = insert_version(connection, resume_id, 1, sections)
    return {"id": resume_id, "title": title, "version": version}


@router.get("", response_model=list[ResumeRef], response_model_exclude_unset=True)
def list_resumes(owner: Owner, offset: Annotated[int, Query(ge=0)] = 0):
    with database().begin() as connection:
        rows = connection.execute(text(
            "SELECT id, title, created_at FROM resumes WHERE owner=:owner "
            "ORDER BY created_at DESC, id DESC LIMIT 50 OFFSET :offset"
        ), {"owner": owner, "offset": offset}).mappings()
        return [dict(row) for row in rows]


@router.get("/{resume_id}", response_model=ResumeView, response_model_exclude_unset=True)
def get_resume(resume_id: UUID, owner: Owner):
    with database().begin() as connection:
        resume = find_resume(connection, resume_id, owner)
        return {**resume, "version": load_version(connection, resume_id)}


@router.get("/{resume_id}/versions", response_model=list[VersionRef], response_model_exclude_unset=True)
def versions(resume_id: UUID, owner: Owner, offset: Annotated[int, Query(ge=0)] = 0):
    with database().begin() as connection:
        find_resume(connection, resume_id, owner)
        rows = connection.execute(text(
            "SELECT number, created_at FROM resume_versions WHERE resume_id=:id "
            "ORDER BY number DESC LIMIT 50 OFFSET :offset"
        ), {"id": resume_id, "offset": offset}).mappings()
        return [dict(row) for row in rows]


@router.get("/{resume_id}/versions/{number}", response_model=SavedVersion, response_model_exclude_unset=True)
def get_version(resume_id: UUID, number: int, owner: Owner):
    with database().begin() as connection:
        find_resume(connection, resume_id, owner)
        return load_version(connection, resume_id, number)


@router.post("/{resume_id}/versions", status_code=201, response_model=SavedVersion, response_model_exclude_unset=True)
def save_version(resume_id: UUID, payload: SaveVersion, owner: Owner):
    with database().begin() as connection:
        assert_base_version(connection, resume_id, owner, payload.base_version)
        sections = [section.model_dump() for section in payload.sections]
        return insert_version(connection, resume_id, payload.base_version + 1, sections)


@router.post("/{resume_id}/restore", status_code=201, response_model=SavedVersion, response_model_exclude_unset=True)
def restore_version(resume_id: UUID, payload: RestoreVersion, owner: Owner):
    with database().begin() as connection:
        assert_base_version(connection, resume_id, owner, payload.base_version)
        snapshot = load_version(connection, resume_id, payload.target_version)
        return insert_version(connection, resume_id, payload.base_version + 1, snapshot["sections"])


def assert_base_version(connection: Connection, resume_id: UUID, owner: str, base_version: int):
    find_resume(connection, resume_id, owner, lock=True)
    if load_version(connection, resume_id)["number"] != base_version:
        raise HTTPException(409, "Another version was saved. Reload before editing.")


@router.get("/{resume_id}/original")
def original(resume_id: UUID, owner: Owner):
    with database().begin() as connection:
        row = connection.execute(text(
            "SELECT original, original_type FROM resumes WHERE id=:id AND owner=:owner"
        ), {"id": resume_id, "owner": owner}).mappings().one_or_none()
        if row is None:
            raise HTTPException(404, "Resume not found.")
    extension = "pdf" if row["original_type"] == "application/pdf" else "docx"
    return attachment(row["original"], row["original_type"], f"original.{extension}")


@router.get("/{resume_id}/versions/{number}/export/{file_format}")
def export(resume_id: UUID, number: int, file_format: Literal["pdf", "docx"], owner: Owner):
    version = get_version(resume_id, number, owner)
    media_type = "application/pdf" if file_format == "pdf" else (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    return attachment(export_document(version["sections"], file_format), media_type, f"resume.{file_format}")


def attachment(data: bytes, media_type: str, filename: str) -> Response:
    return Response(data, media_type=media_type, headers={
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
    })


@router.delete("/{resume_id}", status_code=204)
def delete_resume(resume_id: UUID, owner: Owner):
    with database().begin() as connection:
        result = connection.execute(text("DELETE FROM resumes WHERE id=:id AND owner=:owner"),
                                    {"id": resume_id, "owner": owner})
        if result.rowcount == 0:
            raise HTTPException(404, "Resume not found.")
    return Response(status_code=204)
