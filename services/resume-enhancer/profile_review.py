"""Source-linked parsing observations. Unlabeled identity fields remain unknown."""
import re

PATTERNS = {
    "email": r"\b[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}\b",
    "linkedin": r"(?:https?://)?(?:www\.)?linkedin\.com/in/[\w%-]+",
    "github": r"(?:https?://)?(?:www\.)?github\.com/[\w-]+",
    "phone": r"(?<!\d)(?:\+\d{1,3}[ -]?)?(?:\(\d{3}\)|\d{3})[ .-]\d{3}[ .-]\d{4}(?!\d)",
    "stated_experience": r"\b\d+(?:\.\d+)?\+?\s+years?\s+(?:of\s+)?experience\b",
}
LABELS = {"name", "headline", "location", "client", "employer", "job title", "degree", "institution",
          "specialization", "graduation date", "portfolio", "coursework"}


def review(evidence):
    fields, warnings = [], []
    sections = {item["section"].casefold() for item in evidence}
    for item in evidence:
        line = item["text"]
        for field, pattern in PATTERNS.items():
            for match in re.finditer(pattern, line, re.I):
                fields.append({"field": field, "value": match[0], "evidence_id": item["id"], "confidence": "pattern"})
        label, separator, value = line.partition(":")
        if separator and label.strip().casefold() in LABELS and value.strip():
            fields.append({"field": label.strip().casefold(), "value": value.strip(),
                           "evidence_id": item["id"], "confidence": "explicit label"})
        if len(line.split()) > 55:
            warnings.append({"message": "Review this long line for a merged bullet or column.", "evidence_id": item["id"]})
    if not any(f["field"] == "email" for f in fields):
        warnings.append({"message": "Review the contact section. An email address could not be detected."})
    if not sections & {"education", "academic qualifications", "academic background"}:
        warnings.append({"message": "Check whether an education section was missed during import."})
    periods = timeline(evidence)
    for period in periods:
        if period["end"] != "present" and period["end"][:4] < period["start"][:4]:
            warnings.append({"message": "End year precedes start year. Check this date range.", "evidence_id": period["evidence_id"]})
    return {"fields": fields, "warnings": warnings, "periods": periods}

MONTH_NAMES = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
DATE = r"(?:[A-Za-z]{3,9} +(?:19|20)\d\d|(?:0?[1-9]|1[0-2])/(?:19|20)\d\d|(?:19|20)\d\d(?:-(?:0[1-9]|1[0-2]))?)"
PERIOD = re.compile(r"\b(" + DATE + r")\s*(?:[-–—]|\bto\b)\s*(" + DATE + r"|present|current)\b", re.I)
EXPERIENCE = {"experience", "work experience", "professional experience", "employment", "employment history", "career experience"}
EDUCATION = {"education", "academic qualifications", "academic background"}


def normalized_date(value):
    if value.casefold() in {"present", "current"}:
        return "present"
    if re.fullmatch(r"\d{4}(-\d{2})?", value):
        return value
    if "/" in value:
        month, year = value.split("/")
        return f"{year}-{int(month):02d}"
    month, year = value.split()
    prefix = month[:3].casefold()
    if prefix not in MONTH_NAMES:
        return None
    return f"{year}-{MONTH_NAMES.index(prefix) + 1:02d}"


def timeline(evidence):
    """Locate explicit date ranges without attaching them to a guessed employer."""
    result = []
    for claim in evidence:
        if claim["section"].casefold() not in EXPERIENCE | EDUCATION:
            continue
        for match in PERIOD.finditer(claim["text"]):
            start, end = (normalized_date(value) for value in match.groups())
            if start and end:
                result.append({"source": match[0], "start": start, "end": end, "current": end == "present",
                               "section": claim["section"], "evidence_id": claim["id"]})
    return result
