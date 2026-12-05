"""Bounded candidate-entered data with explicit approval and private fields."""
from datetime import date
from typing import Annotated, Literal
from urllib.parse import urlsplit
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

Short = Annotated[str, StringConstraints(strip_whitespace=True, max_length=180)]
Long = Annotated[str, StringConstraints(strip_whitespace=True, max_length=4000)]
Month = Annotated[str, StringConstraints(pattern=r"^(19|20)\d{2}-(0[1-9]|1[0-2])$")]
Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
Link = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
Market = Literal["US", "IN"]
Mode = Literal["remote", "hybrid", "on-site"]
EmploymentType = Literal["full-time", "part-time", "contract", "temporary", "internship", "self-employed"]
Money = Annotated[int, Field(ge=0, le=1_000_000_000)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Item(Record):
    id: UUID = Field(default_factory=uuid4)


def safe_link(value: str) -> str:
    if value:
        url = urlsplit(value)
        if url.scheme not in {"http", "https"} or not url.hostname or url.username or url.password:
            raise ValueError("Use a valid HTTP or HTTPS URL.")
    return value


class Personal(Record):
    first_name: Short = ""
    middle_name: Short = ""
    last_name: Short = ""
    preferred_name: Short = ""
    birth_date: date | None = None
    contact_email: Email | None = None
    phone: Short = ""
    alternate_phone: Short = ""
    country: Short = ""
    street: Short = ""
    city: Short = ""
    state: Short = ""
    postal_code: Short = ""
    linkedin: Link = ""
    github: Link = ""
    portfolio: Link = ""
    headline: Short = ""
    summary: Long = ""

    _links = field_validator("linkedin", "github", "portfolio")(safe_link)

    @field_validator("birth_date")
    @classmethod
    def past_birth_date(cls, value: date | None):
        if value and value >= date.today():
            raise ValueError("Use a date of birth in the past.")
        return value


class DatedItem(Item):
    start: Month | None = None
    end: Month | None = None
    current: bool = False

    @model_validator(mode="after")
    def valid_dates(self):
        if self.start and self.end and self.start > self.end:
            raise ValueError("The end month cannot come before the start month.")
        if self.current and self.end:
            raise ValueError("A current record cannot have an end month.")
        return self


class Bullet(Item):
    text: Long = ""


class Employment(DatedItem):
    company: Short = ""
    client: Short = ""
    title: Short = ""
    employment_type: EmploymentType | None = None
    industry: Short = ""
    location: Short = ""
    work_mode: Mode | None = None
    responsibilities: list[Bullet] = Field(default_factory=list, max_length=100)
    achievements: list[Bullet] = Field(default_factory=list, max_length=100)
    technologies: list[Short] = Field(default_factory=list, max_length=80)


class Education(DatedItem):
    institution: Short = ""
    degree: Short = ""
    field: Short = ""
    location: Short = ""
    gpa: Short = ""
    coursework: Long = ""


class Certification(Item):
    name: Short = ""
    issuer: Short = ""
    issued: Month | None = None
    expires: Month | None = None
    url: Link = ""

    _link = field_validator("url")(safe_link)

    @model_validator(mode="after")
    def valid_dates(self):
        if self.issued and self.expires and self.issued > self.expires:
            raise ValueError("Certification expiry cannot come before its issue month.")
        return self


class Project(DatedItem):
    title: Short = ""
    description: Long = ""
    technologies: list[Short] = Field(default_factory=list, max_length=80)
    url: Link = ""

    _link = field_validator("url")(safe_link)


class Skill(Item):
    name: Short = ""
    category: Short = ""
    months: int | None = Field(default=None, ge=0, le=1200)
    proficiency: Literal["beginner", "intermediate", "advanced", "expert"] | None = None


class TargetRole(Item):
    title: Short = ""


class RoleTargets(Record):
    roles: list[TargetRole] = Field(default_factory=list, max_length=30)
    primary_id: UUID | None = None
    related: list[Short] = Field(default_factory=list, max_length=30)
    excluded: list[Short] = Field(default_factory=list, max_length=30)
    seniority: Short = ""
    industries: list[Short] = Field(default_factory=list, max_length=40)


class Location(Item):
    country: Market = "US"
    city: Short = ""
    state: Short = ""


class USPreferences(Record):
    expected_salary_usd: Money | None = None
    work_authorization: Short = ""
    sponsorship_now: bool | None = None
    sponsorship_future: bool | None = None
    authorization_expires: date | None = None


class IndiaPreferences(Record):
    current_ctc_inr: Money | None = None
    expected_ctc_inr: Money | None = None
    notice_days: int | None = Field(default=None, ge=0, le=365)
    serving_notice: bool | None = None
    last_working_day: date | None = None
    work_shifts: list[Short] = Field(default_factory=list, max_length=12)


class JobPreferences(Record):
    market: Market | None = None
    current_location: Short = ""
    locations: list[Location] = Field(default_factory=list, max_length=40)
    work_modes: list[Mode] = Field(default_factory=list, max_length=3)
    relocate: bool | None = None
    employment_types: list[EmploymentType] = Field(default_factory=list, max_length=6)
    available_from: date | None = None
    freshness_days: int | None = Field(default=None, ge=1, le=365)
    travel: bool | None = None
    excluded_companies: list[Short] = Field(default_factory=list, max_length=50)
    us: USPreferences = Field(default_factory=USPreferences)
    india: IndiaPreferences = Field(default_factory=IndiaPreferences)


class CareerData(Record):
    personal: Personal = Field(default_factory=Personal)
    employment: list[Employment] = Field(default_factory=list, max_length=100)
    education: list[Education] = Field(default_factory=list, max_length=60)
    certifications: list[Certification] = Field(default_factory=list, max_length=80)
    projects: list[Project] = Field(default_factory=list, max_length=80)
    skills: list[Skill] = Field(default_factory=list, max_length=300)
    targets: RoleTargets = Field(default_factory=RoleTargets)
    preferences: JobPreferences = Field(default_factory=JobPreferences)

    @model_validator(mode="after")
    def validate_records(self):
        ids = [record.id for section in (
            self.employment, self.education, self.certifications, self.projects, self.skills,
            self.targets.roles, self.preferences.locations,
            *(entry.responsibilities + entry.achievements for entry in self.employment),
        ) for record in section]
        if len(ids) != len(set(ids)):
            raise ValueError("Each profile record needs a unique ID.")
        if self.targets.primary_id and self.targets.primary_id not in {role.id for role in self.targets.roles}:
            raise ValueError("Choose a primary role from your target roles.")
        if len(self.model_dump_json().encode()) > 240_000:
            raise ValueError("The profile exceeds the supported size.")
        return self


class ResumeSource(Record):
    resume_id: UUID
    version: int = Field(gt=0)


class ResumeSelection(Record):
    resume_id: UUID
    version: int | None = Field(default=None, gt=0)


class SaveCareerProfile(Record):
    revision: int = Field(ge=0)
    step: int = Field(ge=1, le=8)
    profile: CareerData
    source: ResumeSource | None = None
