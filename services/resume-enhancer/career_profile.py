"""Owner-scoped career profile, drafts, immutable approvals and limited projections."""
from datetime import date, datetime
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Query
from psycopg.types.json import Jsonb
from sqlalchemy import text

from career_import import canonical_skill, profile_proposal
from career_profile_models import CareerData, Record, ResumeSelection, ResumeSource, SaveCareerProfile
from reference_data import ReferenceOption, institution_matches
from resume_api import Owner, Section, find_resume, load_version
from storage import database

router = APIRouter(prefix="/api/v1/career-profile", tags=["candidate career profile"])


class Completion(Record):
    percent: int
    missing: list[str]


class CareerStatus(Record):
    id: UUID | None
    revision: int
    approved_revision: int | None
    step: int
    has_draft: bool
    completion: Completion


class CareerProfile(CareerStatus):
    profile: CareerData
    source: ResumeSource | None
    updated_at: datetime | None
    experience_months: int
    suggested_roles: list[str]


class ApprovedRevision(Record):
    id: UUID
    revision: int
    confirmed_at: datetime
    profile: CareerData
    source: ResumeSource | None


class ImportProposal(Record):
    source: ResumeSource
    profile: CareerData
    sections: list[Section]
    warnings: list[str]
    institution_matches: dict[str, list[ReferenceOption]]


class ProfessionalEmployment(Record):
    company: str
    title: str
    industry: str
    start: str | None
    end: str | None
    current: bool
    technologies: list[str]


class ProfessionalEducation(Record):
    degree: str
    field: str


class PreferredLocation(Record):
    country: str
    city: str
    state: str


class ExpectedCompensation(Record):
    currency: str
    yearly_amount: int


class ProfessionalProfile(Record):
    id: UUID
    revision: int
    target_roles: list[str]
    primary_role: str | None
    related_roles: list[str]
    excluded_roles: list[str]
    industries: list[str]
    seniority: str
    skills: list[str]
    languages: list[str]
    experience_months: int
    employment: list[ProfessionalEmployment]
    education: list[ProfessionalEducation]
    certifications: list[str]
    projects: list[str]
    market: str | None
    expected_compensation: ExpectedCompensation | None
    work_modes: list[str]
    employment_types: list[str]
    locations: list[PreferredLocation]
    relocate: bool | None
    travel: bool | None
    available_from: date | None
    freshness_days: int | None
    excluded_companies: list[str]


def primary_title(profile):
    return next((role.title for role in profile.targets.roles if role.id == profile.targets.primary_id), None)


def completion(profile):
    required = {
        "First name": profile.personal.first_name,
        "Last name": profile.personal.last_name,
        "Contact email": profile.personal.contact_email,
        "Primary target role": primary_title(profile),
        "Preferred job market": profile.preferences.market,
    }
    missing = [label for label, value in required.items() if not value]
    return {"percent": 100 - len(missing) * 20, "missing": missing}


def month_number(value):
    year, month = value.split("-")
    return int(year) * 12 + int(month) - 1


def experience_months(records, today=None):
    today = today or date.today()
    this_month = today.year * 12 + today.month - 1
    periods = []
    for entry in records:
        if not entry.start or len(entry.start) != 7 or not (entry.current or (entry.end and len(entry.end) == 7)):
            continue
        start = month_number(entry.start)
        inclusive_end = this_month if entry.current else min(this_month, month_number(entry.end))
        if start <= inclusive_end:
            periods.append((start, inclusive_end + 1))
    total, cursor = 0, 0
    for start, end in sorted(periods):
        total += max(0, end - max(start, cursor))
        cursor = max(cursor, end)
    return total


def normalize(profile):
    retained = {}
    for skill in profile.skills:
        skill.name = canonical_skill(skill.name)
        if not skill.name:
            continue
        existing = retained.setdefault(skill.name.casefold(), skill)
        for field in ("category", "months", "proficiency"):
            if getattr(existing, field) in (None, ""):
                setattr(existing, field, getattr(skill, field))
    profile.skills = list(retained.values())
    for entry in [*profile.employment, *profile.projects]:
        entry.technologies = list(dict.fromkeys(canonical_skill(name) for name in entry.technologies if name))
    return profile


def load(conn, owner):
    return conn.execute(text("""
        SELECT c.id,c.revision,c.approved_revision,c.step,c.draft,c.draft_source,c.updated_at,
               r.profile AS approved,r.source AS approved_source
        FROM career_profiles c LEFT JOIN career_profile_revisions r
          ON r.profile_id=c.id AND r.revision=c.approved_revision WHERE c.owner=:owner
    """), {"owner": owner}).mappings().one_or_none()


def view(row):
    has_draft = row is not None and row["draft"] is not None
    profile = CareerData.model_validate((row["draft"] if has_draft else row["approved"]) or {}) if row else CareerData()
    return {
        "id": row["id"] if row else None,
        "revision": row["revision"] if row else 0,
        "approved_revision": row["approved_revision"] if row else None,
        "step": row["step"] if row else 1,
        "has_draft": has_draft,
        "profile": profile,
        "source": (row["draft_source"] if has_draft else row["approved_source"]) if row else None,
        "completion": completion(profile),
        "updated_at": row["updated_at"] if row else None,
        "experience_months": experience_months(profile.employment),
        "suggested_roles": list(dict.fromkeys(entry["title"] for entry in (row["approved"] or {}).get("employment", [])
                                               if entry.get("title")))[:12] if row else [],
    }


@router.get("", response_model=CareerProfile)
def read_profile(owner: Owner):
    with database().begin() as conn:
        return view(load(conn, owner))


@router.get("/status", response_model=CareerStatus)
def profile_status(owner: Owner):
    with database().begin() as conn:
        current = view(load(conn, owner))
    return {key: current[key] for key in CareerStatus.model_fields}


def save(owner, payload, confirmed):
    profile = normalize(payload.profile)
    missing = completion(profile)["missing"]
    if confirmed and missing:
        raise HTTPException(422, "Complete these fields: " + ", ".join(missing) + ".")
    source = payload.source.model_dump(mode="json") if payload.source else None
    with database().begin() as conn:
        conn.execute(text("INSERT INTO career_profiles(id,owner) VALUES(:id,:owner) ON CONFLICT(owner) DO NOTHING"),
                     {"id": uuid4(), "owner": owner})
        current = conn.execute(text("SELECT id,revision FROM career_profiles WHERE owner=:owner FOR UPDATE"),
                               {"owner": owner}).mappings().one()
        if payload.revision != current["revision"]:
            raise HTTPException(409, "Your profile changed in another session. Reload it before saving.")
        if source and source != view(load(conn, owner))["source"]:
            find_resume(conn, payload.source.resume_id, owner)
            load_version(conn, payload.source.resume_id, payload.source.version)
        params = {"id": current["id"], "revision": current["revision"] + 1,
                  "profile": Jsonb(profile.model_dump(mode="json")), "source": Jsonb(source) if source else None,
                  "step": payload.step}
        if confirmed:
            conn.execute(text("""
                INSERT INTO career_profile_revisions(profile_id,revision,profile,source)
                VALUES(:id,:revision,:profile,:source)
            """), params)
            conn.execute(text("""
                UPDATE career_profiles SET revision=:revision,approved_revision=:revision,draft=NULL,
                       draft_source=NULL,step=8,updated_at=now() WHERE id=:id
            """), params)
        else:
            conn.execute(text("""
                UPDATE career_profiles SET revision=:revision,draft=:profile,draft_source=:source,
                       step=:step,updated_at=now() WHERE id=:id
            """), params)
        return view(load(conn, owner))


@router.post("/draft", response_model=CareerProfile)
def save_draft(payload: SaveCareerProfile, owner: Owner):
    return save(owner, payload, False)


@router.post("/complete", response_model=CareerProfile)
def confirm_profile(payload: SaveCareerProfile, owner: Owner):
    return save(owner, payload, True)


@router.post("/import", response_model=ImportProposal)
def import_resume(payload: ResumeSelection, owner: Owner):
    with database().begin() as conn:
        find_resume(conn, payload.resume_id, owner)
        version = load_version(conn, payload.resume_id, payload.version)
    profile, warnings = profile_proposal(version["sections"], f"{payload.resume_id}:{version['number']}")
    return {"profile": profile, "warnings": warnings, "sections": version["sections"],
            "institution_matches": institution_matches({str(entry.id): entry.institution for entry in profile.education
                                                        if entry.institution}),
            "source": {"resume_id": payload.resume_id, "version": version["number"]}}


def approved(conn, owner, revision):
    row = conn.execute(text("""
        SELECT c.id,r.revision,r.profile,r.source,r.confirmed_at
        FROM career_profiles c JOIN career_profile_revisions r ON r.profile_id=c.id
        WHERE c.owner=:owner AND r.revision=COALESCE(:revision,c.approved_revision)
    """), {"owner": owner, "revision": revision}).mappings().one_or_none()
    if row is None:
        raise HTTPException(404, "Approved profile revision not found.")
    return row


@router.get("/revisions/{revision}", response_model=ApprovedRevision)
def profile_revision(revision: int, owner: Owner):
    with database().begin() as conn:
        return approved(conn, owner, revision)


@router.get("/professional", response_model=ProfessionalProfile)
def professional_profile(owner: Owner, revision: int | None = Query(default=None, gt=0)):
    with database().begin() as conn:
        row = approved(conn, owner, revision)
    profile = CareerData.model_validate(row["profile"])
    targets, preferences = profile.targets, profile.preferences
    currency, amount = (("USD", preferences.us.expected_salary_usd) if preferences.market == "US"
                        else ("INR", preferences.india.expected_ctc_inr))
    places = [location.address or location for location in preferences.locations]
    return {
        "id": row["id"], "revision": row["revision"], "primary_role": primary_title(profile),
        "target_roles": [role.title for role in targets.roles if role.title],
        "related_roles": targets.related, "excluded_roles": targets.excluded,
        "industries": targets.industries, "seniority": targets.seniority,
        "skills": [skill.name for skill in profile.skills], "languages": profile.languages,
        "experience_months": experience_months(profile.employment, row["confirmed_at"].date()),
        "employment": [entry.model_dump(include={"company", "title", "industry", "start", "end", "current", "technologies"})
                       for entry in profile.employment],
        "education": [entry.model_dump(include={"degree", "field"}) for entry in profile.education],
        "certifications": [entry.name for entry in profile.certifications if entry.name],
        "projects": [entry.title for entry in profile.projects if entry.title],
        "expected_compensation": {"currency": currency, "yearly_amount": amount} if amount is not None else None,
        **preferences.model_dump(include={"market", "work_modes", "employment_types", "relocate", "travel",
                                          "available_from", "freshness_days", "excluded_companies"}),
        "locations": [{"city": place.city, "state": place.state, "country": getattr(place, "country_code", None) or place.country}
                      for place in places if place.city or place.state],
    }
