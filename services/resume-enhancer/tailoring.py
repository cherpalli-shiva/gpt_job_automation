"""Generate auditable, extractive tailoring changes from a confirmed source snapshot."""
import re
from copy import deepcopy
from uuid import uuid4

from analysis import TRANSFERABLE, contains_phrase

SKILLS = {
    "Power BI": ("Microsoft Power BI",), "PostgreSQL": ("Postgres",),
    "SQL Server": ("Microsoft SQL Server", "MSSQL"), "SQL": (),
    "AWS": ("Amazon Web Services",), "Azure": ("Microsoft Azure",),
    "Python": (), "Java": (), "Kubernetes": ("K8s",), "Snowflake": (),
    "Tableau": (), "DirectQuery": (), "Excel": (), "JavaScript": (), "Go": ("Golang",),
}
GROUPS = (*TRANSFERABLE, {"aws", "azure"})


def evidence_for(sections, source_id, version):
    evidence = []
    for section_index, section in enumerate(sections):
        for index, line in enumerate(section["text"].splitlines()):
            if line.strip():
                evidence.append({
                    "id": f"{source_id}:v{version}:s{section_index + 1}:l{index + 1}",
                    "section": section["heading"], "section_index": section_index,
                    "line_index": index, "text": line,
                })
    return evidence


def terms(line):
    # Match longest aliases first so 'SQL Server' alone does not emit two requirements.
    matches = []
    names = [(name, alias) for name, aliases in SKILLS.items() for alias in (name, *aliases)]
    for name, alias in sorted(names, key=lambda item: -len(item[1])):
        pattern = r"(?<!\w)" + re.escape(alias) + r"(?!\w)"
        for hit in re.finditer(pattern, line, re.I):
            if any(hit.start() < end and start < hit.end() for start, end, _ in matches):
                continue
            matches.append((hit.start(), hit.end(), name))
    return list(dict.fromkeys(name for _, _, name in sorted(matches)))


def extract_requirements(description):
    result = []
    seen = set()
    priority = "required"
    for line in description.splitlines():
        line = line.strip(" \t•-")
        if not line:
            continue
        heading = re.match(r"^(required|preferred|responsibilities|context)\b\s*:?", line, re.I)
        if heading:
            priority = heading[1].lower()
            line = line[heading.end():].strip()
        if not line or line.casefold() in {"qualifications", "skills", "qualifications:", "skills:"}:
            continue
        # Keep compound qualifications intact when skill names alone would erase context.
        qualifications = terms(line)
        remainder = line
        for skill in qualifications:
            for alias in sorted((skill, *SKILLS[skill]), key=len, reverse=True):
                remainder = re.sub(r"(?<!\w)" + re.escape(alias) + r"(?!\w)", "", remainder, flags=re.I)
        bare_list = not re.sub(r"\b(and|with|skills|experience|in)\b|[\s,.:;&/]", "", remainder, flags=re.I)
        for phrase in qualifications if bare_list and qualifications else [line]:
            key = (priority, phrase.casefold())
            if key not in seen:
                seen.add(key)
                result.append({"id": f"R{len(result) + 1}", "phrase": phrase, "priority": priority})
    return result


def match_requirements(requirements, evidence):
    rows = []
    for req in requirements:
        phrase = req["phrase"]
        wanted = set(terms(phrase))
        best, rank, refs = "missing", 0, []
        for claim in evidence:
            line = claim["text"]
            known = set(terms(line))
            direct = contains_phrase(line, phrase) or (phrase in SKILLS and phrase in known)
            if direct:
                outcome, weight = "direct", 4
            elif wanted & known:
                outcome, weight = "partial", 3
            elif any({name.casefold() for name in wanted} & group and
                     {name.casefold() for name in known} & group for group in GROUPS):
                outcome, weight = "transferable", 2
            else:
                continue
            if re.search(r"\b(no|not|never|without|learning|studying)\b", line, re.I):
                outcome, weight = "requires confirmation", 1
            if weight > rank:
                best, rank, refs = outcome, weight, []
            if weight == rank:
                refs.append(claim["id"])
        rows.append({**req, "classification": best, "evidence_ids": refs})
    return rows


def polish(line):
    """Only apply reviewed, meaning-preserving wording transformations."""
    line = re.sub(r"\bin order to\b", "to", line, flags=re.I)
    line = re.sub(r"\bon a daily basis\b", "daily", line, flags=re.I)
    return re.sub(r"^(\s*[-•]?\s*)I (built|developed|created|maintained|tested|analyzed|led)\b",
                  lambda hit: hit[1] + hit[2].capitalize(), line, flags=re.I)


def propose(project_id, profile, matches, mode):
    proposals = []
    for claim in profile["evidence"]:
        heading = claim["section"].casefold()
        if heading not in {"experience", "professional experience", "work experience", "projects", "summary", "professional summary"}:
            continue
        requirements = [row["id"] for row in matches if row["classification"] == "direct"
                        and claim["id"] in row["evidence_ids"]]
        if not requirements and mode == "targeted":
            continue
        proposed = polish(claim["text"])
        if proposed == claim["text"]:
            continue
        proposals.append({
            "id": str(uuid4()), "project_id": str(project_id), "section": claim["section"],
            "target_id": claim["id"], "original": claim["text"], "proposed": proposed,
            "change_type": "clarity", "requirement_ids": requirements, "evidence_ids": [claim["id"]],
            "reason": "Tighten the wording while retaining the source action, tools and quantities.",
            "confidence": "high", "risk": "low", "confirmation_required": False,
            "validation": "verified", "decision": "pending",
        })
    if mode != "conservative":
        relevant = {ref for row in matches if row["classification"] == "direct" for ref in row["evidence_ids"]}
        skills = [claim for claim in profile["evidence"] if claim["id"] in relevant
                  and claim["section"].casefold() in {"skills", "technical skills"}]
        # Only isolated, named skills can be recombined. Sentences and qualifiers stay intact.
        clean = [claim for claim in skills if any(claim["text"].strip().casefold() ==
                 alias.casefold() for name, aliases in SKILLS.items() for alias in (name, *aliases))]
        if clean:
            clean = clean[:6]
            sources = [claim["id"] for claim in clean]
            names = list(dict.fromkeys(terms(claim["text"])[0] for claim in clean))
            proposals.append({
                "id": str(uuid4()), "project_id": str(project_id), "section": "Summary",
                "target_id": "summary:skills", "original": "", "proposed": "Technical focus: " + ", ".join(names) + ".",
                "change_type": "summary_addition", "requirement_ids": [
                    row["id"] for row in matches if any(ref in sources for ref in row["evidence_ids"])
                ], "evidence_ids": sources, "reason": "Highlight confirmed skills explicitly requested for this role.",
                "confidence": "high", "risk": "low", "confirmation_required": False,
                "validation": "verified", "decision": "pending",
            })
    return proposals


def render_sections(profile, suggestions):
    sections = deepcopy(profile["sections"])
    claims = {item["id"]: item for item in profile["evidence"]}
    for suggestion in suggestions:
        if suggestion["decision"] != "accepted":
            continue
        if suggestion["change_type"] == "summary_addition":
            names = list(dict.fromkeys(terms(claims[ref]["text"])[0] for ref in suggestion["evidence_ids"]))
            if suggestion["proposed"] != "Technical focus: " + ", ".join(names) + ".":
                raise ValueError("Summary differs from its evidence.")
            continue
        source = claims[suggestion["target_id"]]
        if suggestion["proposed"] != polish(source["text"]) or suggestion["evidence_ids"] != [source["id"]]:
            raise ValueError("Suggestion no longer matches its confirmed evidence.")
        section = sections[source["section_index"]]
        lines = section["text"].split("\n")
        lines[source["line_index"]] = suggestion["proposed"]
        section["text"] = "\n".join(lines)
    for suggestion in suggestions:
        if suggestion["decision"] == "accepted" and suggestion["change_type"] == "summary_addition":
            summary = next((part for part in sections if part["heading"].casefold() in
                            {"summary", "professional summary"}), None)
            if summary:
                summary["text"] += "\n" + suggestion["proposed"]
            else:
                position = 1 if sections and sections[0]["heading"].casefold() == "header" else 0
                sections.insert(position, {"heading": "Summary", "text": suggestion["proposed"]})
    return sections
