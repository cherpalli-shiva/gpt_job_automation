"""Conservative proposals from existing parsed sections. Ambiguity stays visible in the source."""
import re
from datetime import date
from uuid import NAMESPACE_URL, uuid5

from pydantic import ValidationError

from career_profile_models import CareerData, dates_conflict
from profile_review import EDUCATION, EXPERIENCE, PATTERNS, PERIOD, normalized_date
from tailoring import ALIAS_MAP

HEADER_NAMES = {"header", "contact", "personal information"}
SKILL_SECTIONS = {"skills", "technical skills", "professional skills", "core competencies", "technologies"}
SUMMARY_SECTIONS = {"summary", "professional summary", "career summary", "profile"}
EMPLOYMENT_LABELS = {"company": "company", "employer": "company", "client": "client", "job title": "title",
                     "title": "title", "industry": "industry", "location": "location", "company address": "location",
                     "employment type": "employment_type", "work arrangement": "work_mode", "work mode": "work_mode"}
EDUCATION_LABELS = {"institution": "institution", "university": "institution", "school": "institution",
                    "degree": "degree", "course": "degree", "specialization": "field", "field of study": "field",
                    "location": "location", "address": "location", "gpa": "gpa", "coursework": "coursework"}
CERT_LABELS = {"certification": "name", "credential": "name", "issuer": "issuer", "url": "url", "credential url": "url"}
PROJECT_LABELS = {"project": "title", "title": "title", "description": "description", "url": "url", "link": "url"}
PERSONAL_LABELS = {"first name": "first_name", "middle name": "middle_name", "last name": "last_name",
                   "preferred name": "preferred_name", "headline": "headline", "city": "city",
                   "state": "state", "country": "country", "postal code": "postal_code", "portfolio": "portfolio",
                   "street address": "street", "alternate phone": "alternate_phone", "phone": "phone"}
BULLET = re.compile(r"^(?:[•●◦▪‣*–—]|[-])\s*")
DEGREE = re.compile(r"^(?:B\.?Sc\b|M\.?Sc\b|B\.?Tech\b|M\.?Tech\b|MBA\b|Ph\.?D\b|Associate\b|Bachelor\b|Master\b|Diploma\b)", re.I)
ROLE_TITLE = re.compile(r"\b(engineer|analyst|manager|developer|consultant|designer|lead|director|specialist|intern)\b", re.I)
PHONE = re.compile(r"(?<!\w)(?:\+\d{1,3}[ .-]?)?(?:\d{5}[ .-]\d{5}|(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4})(?!\w)")
MONTH_VALUE = re.compile(r"^(?:\d{4}(?:-(?:0[1-9]|1[0-2]))?|(?:0?[1-9]|1[0-2])/\d{4}|[A-Za-z]{3,9} +\d{4})$")


def canonical_skill(name):
    name = " ".join(name.split())
    return ALIAS_MAP.get(name.casefold(), name)


def skill_list(text):
    return [canonical_skill(token)[:180] for part in text.splitlines()
            for token in re.split(r"[,;|•]", part) if token.strip()]


def period(record, source):
    match = PERIOD.search(source)
    if not match:
        return False
    start, end = (normalized_date(value) for value in match.groups())
    if start and end and (end == "present" or not dates_conflict(start, end)):
        record["start"] = start
        if end == "present":
            record["current"] = True
        else:
            record["end"] = end
    return True


def labeled_month(item):
    if MONTH_VALUE.fullmatch(item):
        return normalized_date(item)
    return None


def link(value):
    value = value.strip()
    if value.startswith(("https://", "http://")):
        return value[:500]
    if re.fullmatch(r"[\w.-]+\.[A-Za-z]{2,}/[^\s]*", value):
        return ("https://" + value)[:500]
    return ""


def profile_proposal(sections, key):
    data = {"personal": {}, "employment": [], "education": [], "certifications": [],
            "projects": [], "skills": [], "languages": []}
    personal = data["personal"]

    def record_id(group, index):
        return str(uuid5(NAMESPACE_URL, f"{key}:{group}:{index}"))

    def add(group, record):
        if record and len(data[group]) < {"employment": 100, "education": 60, "skills": 300}.get(group, 80):
            data[group].append({"id": record_id(group, len(data[group])), **record})

    def add_name(value):
        words = value.strip().split()
        if 2 <= len(words) <= 6:
            personal.update({"first_name": words[0][:180], "last_name": words[-1][:180],
                             "middle_name": " ".join(words[1:-1])[:180]})

    def parse_header(lines):
        lines = [line for line in lines if line.casefold() not in HEADER_NAMES]
        if not lines:
            return
        first = lines[0]
        if "first_name" not in personal and re.fullmatch(r"[^\W\d_][\w.'’-]*(?: +[^\W\d_][\w.'’-]*){1,4}", first):
            if first.istitle() and not ROLE_TITLE.search(first) and "resume" not in first.casefold():
                add_name(first)
        if len(lines) > 1 and personal.get("first_name") and ROLE_TITLE.search(lines[1]) and re.fullmatch(r"[\w &/.-]{2,180}", lines[1]):
            personal.setdefault("headline", lines[1])
        for line in lines:
            name, colon, value = line.partition(":")
            label, value = name.casefold().strip(), value.strip()
            if colon and label in PERSONAL_LABELS and value:
                field = PERSONAL_LABELS[label]
                personal[field] = link(value) if field == "portfolio" else value[:180]
            elif colon and label in {"name", "full name"}:
                add_name(value)
            elif colon and label in {"date of birth", "dob"} and re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
                personal["birth_date"] = value
            for field, pattern in PATTERNS.items():
                if field not in {"email", "linkedin", "github"}:
                    continue
                if match := re.search(pattern, line, re.I):
                    field = "contact_email" if field == "email" else field
                    personal.setdefault(field, match[0][:254] if field == "contact_email" else link(match[0]))
            if "phone" not in personal and (match := PHONE.search(line)):
                personal["phone"] = match[0].strip()

    def parse_records(group, lines, labels):
        record = {}
        bullet_group = "responsibilities"
        for line in lines:
            name, colon, value = line.partition(":")
            label, value = name.strip().casefold(), value.strip()
            if colon and label in labels and value:
                field = labels[label]
                if field in {"company", "title", "institution", "degree", "name"} and record.get(field):
                    add(group, record)
                    record, bullet_group = {}, "responsibilities"
                if field in {"employment_type", "work_mode"}:
                    option = value.casefold().replace(" ", "-")
                    accepted = {"full-time", "part-time", "contract", "temporary", "internship", "self-employed"} if field == "employment_type" else {"remote", "hybrid", "on-site"}
                    if option in accepted:
                        record[field] = option
                else:
                    record[field] = link(value) if field == "url" else value[:4000 if field in {"description", "coursework"} else 180]
                continue
            if group == "certifications":
                if colon and label in {"issued", "issue date", "expires", "expiry"}:
                    field = "issued" if label in {"issued", "issue date"} else "expires"
                    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
                        try:
                            record[field] = date.fromisoformat(value).isoformat()
                        except ValueError:
                            pass
                    elif month := labeled_month(value):
                        record[field] = month
                else:
                    add(group, record)
                    record = {"name": BULLET.sub("", line)[:180]}
                continue
            if group == "education" and colon and label in {"expected graduation", "expected graduation date"}:
                if timing := labeled_month(value):
                    record["expected_graduation"] = timing
                continue
            if colon and label in {"start", "start date", "end", "end date"}:
                if value.casefold() in {"present", "current"} and label.startswith("end"):
                    record["current"] = True
                elif month := labeled_month(value):
                    record["start" if label.startswith("start") else "end"] = month
                continue
            if PERIOD.search(line) and not BULLET.match(line):
                period(record, line)
                continue
            if group in {"employment", "projects"} and colon and label in {"skills", "technologies", "tools"}:
                record["technologies"] = list(dict.fromkeys(skill_list(value)))[:80]
                continue
            if group == "employment":
                if colon and label in {"responsibilities", "achievements"}:
                    bullet_group = label
                    line = value
                    if not line:
                        continue
                elif not BULLET.match(line) and "|" in line:
                    title, company, *_ = (part.strip() for part in line.split("|"))
                    if ROLE_TITLE.search(title):
                        add(group, record)
                        record = {"title": title[:180], "company": company[:180]}
                        continue
                if line and (BULLET.match(line) or bullet_group == label or record.get("company") or record.get("title")):
                    bullets = record.setdefault(bullet_group, [])
                    if len(bullets) < 100:
                        key = f"{group}:{len(data[group])}:{bullet_group}"
                        bullets.append({"id": record_id(key, len(bullets)), "text": BULLET.sub("", line)[:4000]})
            if group == "education":
                if DEGREE.search(line):
                    if record.get("degree"):
                        add(group, record)
                        record = {}
                    record["degree"] = line[:180]
                elif re.search(r"\b(university|college|institute)\b", line, re.I) and not record.get("institution"):
                    record["institution"] = line[:180]
            if group == "projects" and not record:
                record["title"] = BULLET.sub("", line)[:180]
            elif group == "projects" and not record.get("description"):
                record["description"] = BULLET.sub("", line)[:4000]
        add(group, record)

    seen_skills = set()
    for section in sections:
        heading = section["heading"].strip().casefold()
        lines = [line.strip() for line in section["text"].splitlines() if line.strip()]
        if heading in HEADER_NAMES:
            parse_header(lines)
        elif heading in SUMMARY_SECTIONS:
            personal.setdefault("summary", section["text"][:4000])
        elif heading in SKILL_SECTIONS:
            for line in lines:
                category, sep, names = BULLET.sub("", line).partition(":")
                for skill in skill_list(names if sep else category):
                    if skill.casefold() not in seen_skills:
                        add("skills", {"name": skill, "category": category.strip()[:180] if sep else ""})
                        seen_skills.add(skill.casefold())
        elif heading in EXPERIENCE | {"professional background"}:
            parse_records("employment", lines, EMPLOYMENT_LABELS)
        elif heading in EDUCATION:
            parse_records("education", lines, EDUCATION_LABELS)
        elif heading in {"certifications", "credentials"}:
            parse_records("certifications", lines, CERT_LABELS)
        elif heading in {"projects", "selected projects", "research"}:
            parse_records("projects", lines, PROJECT_LABELS)
        elif heading == "languages":
            names = [name.strip()[:180] for line in lines for name in re.split(r"[,;|•]", BULLET.sub("", line))
                     if name.strip()]
            data["languages"] = list(dict.fromkeys([*data["languages"], *names]))[:40]

    # A malformed field or contradictory date must not discard the rest of an import.
    warnings = []
    for group in ("employment", "education", "certifications", "projects"):
        records = []
        for record in data[group]:
            try:
                CareerData.model_validate({group: [record]})
            except ValidationError:
                for field in ("start", "end", "issued", "expires", "url"):
                    record.pop(field, None)
                warnings.append(f"Review the imported {group} dates or links against the source.")
            records.append(record)
        data[group] = records
    for field in ("linkedin", "github", "portfolio", "contact_email", "birth_date"):
        if field in personal:
            try:
                CareerData.model_validate({"personal": {field: personal[field]}})
            except ValidationError:
                personal.pop(field)
    if any(not personal.get(field) for field in ("first_name", "last_name", "contact_email")):
        warnings.append("Some contact details could not be identified. Review the source and fill in missing information.")
    if data["employment"] or data["education"]:
        warnings.append("Check roles, institutions and dates against the source. Year-only dates keep their original precision.")
    return CareerData.model_validate(data), list(dict.fromkeys(warnings))
