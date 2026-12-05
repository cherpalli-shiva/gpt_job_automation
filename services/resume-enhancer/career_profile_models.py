"""Bounded candidate-entered data with explicit approval and private fields."""
import re
from datetime import date
from typing import Annotated, Literal
from urllib.parse import urlsplit
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

Short = Annotated[str, StringConstraints(strip_whitespace=True, max_length=180)]
Long = Annotated[str, StringConstraints(strip_whitespace=True, max_length=4000)]
Period = Annotated[str, StringConstraints(pattern=r"^(19|20)\d{2}(?:-(0[1-9]|1[0-2]))?$")]
CredentialDate = Annotated[str, StringConstraints(pattern=r"^(19|20)\d{2}(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$")]
Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
Link = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
Market = Literal["US", "IN"]
Money = Annotated[int, Field(ge=0, le=1_000_000_000)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Item(Record):
    id: UUID = Field(default_factory=uuid4)


class Place(Record):
    country_code: Annotated[str, StringConstraints(pattern=r"^[A-Z]{2}$")] | None = None
    country: Short = ""
    region_code: Annotated[str, StringConstraints(pattern=r"^[A-Z]{2}\.[A-Za-z0-9]{1,10}$")] | None = None
    state: Short = ""
    city_id: Annotated[str, StringConstraints(pattern=r"^\d{1,12}$")] | None = None
    city: Short = ""

    @model_validator(mode="after")
    def valid_region(self):
        if self.region_code and self.region_code.split(".")[0] != self.country_code:
            raise ValueError("The selected state must belong to the selected country.")
        return self


class Address(Place):
    street: Short = ""
    line2: Short = ""
    postal_code: Annotated[str, StringConstraints(strip_whitespace=True, max_length=24)] = ""

    @model_validator(mode="after")
    def valid_postal_code(self):
        if not self.postal_code:
            return self
        if self.country_code in {"US", "AS", "GU", "MP", "PR", "VI"}:
            if not re.fullmatch(r"\d{5}(?:[- ]?\d{4})?", self.postal_code):
                raise ValueError("Enter a 5-digit ZIP code or ZIP+4.")
        elif self.country_code == "IN" and not re.fullmatch(r"[1-9]\d{2} ?\d{3}", self.postal_code):
            raise ValueError("Enter a 6-digit Indian PIN code.")
        elif any(ord(char) < 32 or ord(char) == 127 for char in self.postal_code):
            raise ValueError("Use a printable postal code.")
        return self


def dates_conflict(start, end):
    if not start or not end:
        return False
    precision = min(len(start), len(end))
    return start[:precision] > end[:precision]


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
    phone_dial_code: Annotated[str, StringConstraints(pattern=r"^\+\d{1,8}$")] | None = None
    alternate_dial_code: Annotated[str, StringConstraints(pattern=r"^\+\d{1,8}$")] | None = None
    address: Address | None = None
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
    start: Period | None = None
    end: Period | None = None
    current: bool = False

    @model_validator(mode="after")
    def valid_dates(self):
        if dates_conflict(self.start, self.end):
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
    employment_type: Short | None = None
    industry: Short = ""
    location: Short = ""
    address: Address | None = None
    work_mode: Short | None = None
    responsibilities: list[Bullet] = Field(default_factory=list, max_length=100)
    achievements: list[Bullet] = Field(default_factory=list, max_length=100)
    technologies: list[Short] = Field(default_factory=list, max_length=80)


class Education(DatedItem):
    institution: Short = ""
    institution_id: Annotated[str, StringConstraints(pattern=r"^(ipeds|aishe|ror):[\w.-]{1,50}$")] | None = None
    institution_type: Short = ""
    qualification_level: Short = ""
    degree: Short = ""
    field: Short = ""
    field_code: Short = ""
    location: Short = ""
    address: Address | None = None
    gpa: Short = ""
    grading_system: Short = ""
    education_status: Short = ""
    expected_graduation: Period | None = None
    coursework: Long = ""


class Certification(Item):
    name: Short = ""
    issuer: Short = ""
    issued: CredentialDate | None = None
    expires: CredentialDate | None = None
    url: Link = ""

    _link = field_validator("url")(safe_link)

    @model_validator(mode="after")
    def valid_dates(self):
        for value in (self.issued, self.expires):
            if value and len(value) == 10:
                date.fromisoformat(value)
        if dates_conflict(self.issued, self.expires):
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
    country: Short = "US"
    city: Short = ""
    state: Short = ""
    address: Place | None = None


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
    work_modes: list[Short] = Field(default_factory=list, max_length=10)
    relocate: bool | None = None
    employment_types: list[Short] = Field(default_factory=list, max_length=12)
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
    languages: list[Short] = Field(default_factory=list, max_length=40)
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
