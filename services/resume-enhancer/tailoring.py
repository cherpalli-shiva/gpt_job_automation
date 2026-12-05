"""Generate auditable, extractive tailoring changes from a confirmed source snapshot."""
import re
from copy import deepcopy
from uuid import uuid4
from typing import Literal

from pydantic import BaseModel, ConfigDict

from analysis import TRANSFERABLE, contains_phrase
from profile_review import EXPERIENCE

PROJECT_HEADINGS = {"projects", "selected projects"}
SUMMARY_HEADINGS = {"summary", "professional summary", "career summary", "profile"}
REWRITABLE_HEADINGS = EXPERIENCE | PROJECT_HEADINGS | SUMMARY_HEADINGS

SKILLS = {
    "Power BI": ("Microsoft Power BI",), "PostgreSQL": ("Postgres",),
    "SQL Server": ("Microsoft SQL Server", "MSSQL"), "SQL": (),
    "AWS": ("Amazon Web Services",), "Azure": ("Microsoft Azure",),
    "Python": (), "Java": (), "Kubernetes": ("K8s",), "Snowflake": (),
    "dbt": (), "Airflow": ("Apache Airflow",), "Spark": ("Apache Spark",), "Kafka": ("Apache Kafka",),
    "Jira": (), "Confluence": (), "Docker": (), "Terraform": (), "GitHub Actions": (),
    "Jenkins": (), "GitLab CI": (), "Linux": (), "Active Directory": (), "Windows Server": (),
    "Selenium": (), "Playwright": (), "pytest": (), "Bash": (), "TypeScript": (), "C#": (),
    "Scrum": (), "Kanban": (), "PowerShell": (), "MySQL": (), "Looker": (), "Oracle Database": (),
    "Tableau": (), "DirectQuery": (), "Excel": (), "JavaScript": (), "Go": ("Golang",),
}
GROUPS = (*TRANSFERABLE, {"aws", "azure"})


class Suggestion(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    id: str
    project_id: str
    section: str
    target_id: str
    original: str
    proposed: str
    change_type: Literal["clarity", "summary_addition", "summary_synthesis", "confirmed_statement", "section_order", "skill_organization"]
    requirement_ids: list[str]
    evidence_ids: list[str]
    reason: str
    confidence: Literal["high"]
    risk: Literal["low", "review"]
    confirmation_required: bool
    validation: Literal["verified"]
    decision: Literal["pending", "accepted", "rejected"]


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


ALIASES = sorted(((name, alias) for name, aliases in SKILLS.items() for alias in (name, *aliases)),
                 key=lambda item: -len(item[1]))
ALIAS_MAP = {alias.casefold(): name for name, alias in ALIASES}
SKILL_PATTERN = re.compile(r"(?<!\w)(?:" + "|".join(re.escape(alias) for _, alias in ALIASES) + r")(?!\w)", re.I)


def terms(line):
    return list(dict.fromkeys(ALIAS_MAP[hit[0].casefold()] for hit in SKILL_PATTERN.finditer(line)))


JD_HEADINGS = {
    "required": ("required qualifications", "minimum qualifications", "required skills", "must have",
                 "requirements", "required"),
    "preferred": ("preferred qualifications", "preferred skills", "nice to have", "nice-to-haves", "preferred"),
    "responsibilities": ("key responsibilities", "responsibilities", "what you will do", "what you’ll do", "what you'll do", "your responsibilities"),
    "context": ("about the role", "about us", "context"),
}
JD_PREFIX = re.compile(r"^(" + "|".join(re.escape(h) for group in JD_HEADINGS.values() for h in group)
                       + r")\s*(?:[:：]\s*|$)", re.I)
JD_BULLET = re.compile(r"^\s*(?:[•▪◦*–—-]|\d{1,3}[.)])\s*")
PRIORITY = {heading: group for group, headings in JD_HEADINGS.items() for heading in headings}


def extract_requirements(description):
    result = []
    seen = set()
    priority = "required"
    for line in description.splitlines():
        line = JD_BULLET.sub("", line.strip(), count=1)
        if not line:
            continue
        heading = JD_PREFIX.match(line)
        if heading:
            priority = PRIORITY[heading[1].lower()]
            line = line[heading.end():].strip()
        if not line or line.casefold() in {"qualifications", "skills", "qualifications:", "skills:"}:
            continue
        # Keep compound qualifications intact when skill names alone would erase context.
        qualifications = terms(line)
        remainder = line
        for skill in qualifications:
            for alias in sorted((skill, *SKILLS[skill]), key=len, reverse=True):
                remainder = re.sub(r"(?<!\w)" + re.escape(alias) + r"(?!\w)", "", remainder, flags=re.I)
        bare_list = not re.sub(r"\b(and|with|skills|experience|in|proficiency|knowledge|of)\b|[\s,.:;&/]", "", remainder, flags=re.I)
        for phrase in qualifications if bare_list and qualifications else [line]:
            key = (priority, phrase.casefold())
            if key not in seen:
                seen.add(key)
                result.append({"id": f"R{len(result) + 1}", "phrase": phrase, "priority": priority})
    return result


NON_FACTUAL = re.compile(
    r"\b(no|not|never|without|learning|studying|unfamiliar|aspiring|lack|lacks|lacking|"
    r"hope to|plan to|want to|interested in|seeking|job requires|would like to)\b|n[’']t\b", re.I)
IDENTITY_ONLY = re.compile(r"^(?:name|employer|client|location|phone|email|website|portfolio|linkedin|github|job title|headline|employment dates|dates)\s*:"
                           r"|^\S+@\S+$|^https?://", re.I)


def match_requirements(requirements, evidence):
    rows = []
    indexed = [(claim, set(terms(claim["text"]))) for claim in evidence
               if not IDENTITY_ONLY.search(claim["text"].strip())]
    for req in requirements:
        phrase = req["phrase"]
        wanted = set(terms(phrase))
        best, rank, refs = "missing", 0, []
        for claim, known in indexed:
            line = claim["text"]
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
            if NON_FACTUAL.search(line):
                outcome, weight = "requires confirmation", 1
            if weight > rank:
                best, rank, refs = outcome, weight, []
            if weight == rank:
                refs.append(claim["id"])
        recommendations = {
            "direct": ("The source uses the requested term or a recognized alias.", "Review the cited passage.", "high"),
            "partial": ("The source mentions a component of this requirement.", "Confirm the remaining qualification.", "medium"),
            "transferable": ("The source mentions a related tool in the same family.", "Describe the transferable task without claiming the requested tool.", "medium"),
            "missing": ("No matching confirmed source was found.", "Provide a factual example or leave this gap visible.", "low"),
            "requires confirmation": ("The source contains qualifying or negative wording.", "Confirm whether you used this skill.", "low"),
        }
        reason, action, confidence = recommendations[best]
        rows.append({**req, "classification": best, "evidence_ids": refs, "reason": reason,
                     "recommended_action": action, "confidence": confidence})
    return rows


def polish(line):
    """Only apply reviewed, meaning-preserving wording transformations."""
    line = re.sub(r"\bin order to\b", "to", line, flags=re.I)
    line = re.sub(r"\bon a daily basis\b", "daily", line, flags=re.I)
    introductory_verbs = {
        "performed analysis of": "Analyzed", "conducted testing of": "Tested",
        "carried out maintenance of": "Maintained", "conducted an evaluation of": "Evaluated",
        "provided documentation for": "Documented",
    }
    for phrase, verb in introductory_verbs.items():
        line = re.sub(r"^(\s*[-•]?\s*)(?:I )?" + phrase + r"\b", lambda hit: hit[1] + verb, line, flags=re.I)
    line = re.sub(r"^(\s*[-•]?\s*)(?:I )?worked on\b", r"\1Contributed to", line, flags=re.I)
    line = re.sub(r"^(\s*[-•]?\s*)(?:I )?assisted with\b", r"\1Supported", line, flags=re.I)
    return re.sub(r"^(\s*[-•]?\s*)I (built|developed|created|maintained|tested|analyzed|led)\b",
                  lambda hit: hit[1] + hit[2].capitalize(), line, flags=re.I)


# Invert a narrowly defined, completed action into an action-first bullet.
# A purpose such as "used Python to try to reduce costs" is deliberately ineligible.
ACTION_VERBS = {"analyzed": "Analyzed", "tested": "Tested", "maintained": "Maintained",
                "documented": "Documented", "built": "Built", "reviewed": "Reviewed",
                "validated": "Validated", "tracked": "Tracked", "monitored": "Monitored",
                "scheduled": "Scheduled", "automated": "Automated", "configured": "Configured"}


def action_first(source):
    clause = re.fullmatch(r"(?:I )?[Uu]sing ([^,;.!?]+), (?:I )?(\w+) ([^;.!?]+)([.]?)", source)
    if not clause:
        return None
    tool, verb, task, stop = clause.groups()
    if tool.casefold() not in ALIAS_MAP or verb.casefold() not in ACTION_VERBS:
        return None
    if re.search(r"\b(but|while|because|before|after|and|if|unless|never|not|without)\b|,", task, re.I):
        return None
    return f"{ACTION_VERBS[verb.casefold()]} {task} using {tool}{stop}"


def canonical_wording(line, targets):
    # Keep quantities, actors and clauses intact. Only substitute catalogued equivalents.
    def replacement(hit):
        name = ALIAS_MAP[hit[0].casefold()]
        return name if name in targets and hit[0].casefold() != name.casefold() else hit[0]
    return SKILL_PATTERN.sub(replacement, line)


def propose(project_id, profile, matches, mode):
    proposals = []
    for claim in profile["evidence"]:
        heading = claim["section"].casefold()
        if heading not in REWRITABLE_HEADINGS or IDENTITY_ONLY.search(claim["text"].strip()):
            continue
        requirements = [row["id"] for row in matches if row["classification"] == "direct"
                        and claim["id"] in row["evidence_ids"]]
        if not requirements and mode != "conservative":
            continue
        proposed = (action_first(claim["text"]) if requirements and mode != "conservative" else None) or polish(claim["text"])
        if requirements and mode != "conservative":
            wanted = {name for row in matches if row["id"] in requirements for name in terms(row["phrase"])}
            # Normalize together only if the result has a reproducible evidence check.
            canonical = canonical_wording(proposed, wanted)
            if canonical in wording_options(claim["text"]):
                proposed = canonical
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
        else:
            work = next((c for c in profile["evidence"] if c["id"] in relevant and
                         c["section"].casefold() in EXPERIENCE | PROJECT_HEADINGS
                         and action_first(c["text"])), None)
            if work:
                proposals.append({
                    "id": str(uuid4()), "project_id": str(project_id), "section": "Summary",
                    "target_id": "summary:task", "original": "", "proposed": action_first(work["text"]),
                    "change_type": "summary_addition", "requirement_ids": [r["id"] for r in matches
                        if r["classification"] == "direct" and work["id"] in r["evidence_ids"]],
                    "evidence_ids": [work["id"]], "reason": "Lead with a confirmed task relevant to this role.",
                    "confidence": "high", "risk": "low", "confirmation_required": False,
                    "validation": "verified", "decision": "pending",
                })
    if mode != "conservative":
        for claim in profile["evidence"]:
            if claim.get("origin") != "clarification":
                continue
            proposals.append({
                "id": str(uuid4()), "project_id": str(project_id), "section": "Additional experience",
                "target_id": claim["id"], "original": "", "proposed": claim["text"],
                "change_type": "confirmed_statement", "requirement_ids": [claim["requirement_id"]],
                "evidence_ids": [claim["id"]], "reason": "Include the statement you confirmed for this role.",
                "confidence": "high", "risk": "review", "confirmation_required": True,
                "validation": "verified", "decision": "pending",
            })
    if mode != "conservative":
        relevant_names = {name for row in matches if row["classification"] == "direct" for name in terms(row["phrase"])}
        for index, section in enumerate(profile["sections"]):
            if section["heading"].casefold() not in {"skills", "technical skills"}:
                continue
            ordered = organized_skills(section["text"], relevant_names)
            if ordered is None or ordered == section["text"]:
                continue
            sources = [claim["id"] for claim in profile["evidence"] if claim.get("section_index") == index]
            proposals.append({
                "id": str(uuid4()), "project_id": str(project_id), "section": section["heading"],
                "target_id": f"skills:{index}", "original": section["text"], "proposed": ordered,
                "change_type": "skill_organization", "requirement_ids": [row["id"] for row in matches
                    if row["classification"] == "direct" and set(row["evidence_ids"]).intersection(sources)],
                "evidence_ids": sources, "reason": "Normalize equivalent names, remove duplicates and list matched skills first.",
                "confidence": "high", "risk": "low", "confirmation_required": False,
                "validation": "verified", "decision": "pending",
            })
    if mode == "deep":
        headings = [section["heading"] for section in profile["sections"]]
        relevant = {ref for row in matches if row["classification"] == "direct" for ref in row["evidence_ids"]}
        supporting = [claim for claim in profile["evidence"] if claim["id"] in relevant
                      and claim["section"].casefold() in PROJECT_HEADINGS]
        if supporting:
            heading = supporting[0]["section"]
            position = next((i for i, h in enumerate(headings) if h.casefold() not in
                            {"header", "summary", "professional summary", "profile"}), 0)
            if headings.index(heading) > position and headings.count(heading) == 1:
                ordered = list(headings)
                ordered.remove(heading)
                ordered.insert(position, heading)
                proposals.append({
                    "id": str(uuid4()), "project_id": str(project_id), "section": heading,
                    "target_id": "order:projects", "original": " → ".join(headings), "proposed": " → ".join(ordered),
                    "change_type": "section_order", "requirement_ids": [r["id"] for r in matches
                        if supporting[0]["id"] in r["evidence_ids"]], "evidence_ids": [supporting[0]["id"]],
                    "reason": "Move the relevant project section closer to the top of the resume.",
                    "confidence": "high", "risk": "low", "confirmation_required": False,
                    "validation": "verified", "decision": "pending",
                })
    return [Suggestion.model_validate(item).model_dump() for item in proposals]

def summary_sentence(claim):
    """Turn a confirmed work line into a standalone, source-preserving sentence."""
    source = JD_BULLET.sub("", claim["text"].strip(), count=1)
    if (claim["section"].casefold() not in EXPERIENCE | PROJECT_HEADINGS or claim.get("origin") == "clarification"
            or IDENTITY_ONLY.search(source) or NON_FACTUAL.search(source) or len(source) > 220):
        return None
    rewritten = action_first(source) or polish(source)
    if rewritten == source:
        return None
    return rewritten.rstrip(".") + "."


def compose_summary(original, claims):
    sentences = [summary_sentence(claim) for claim in claims]
    if (not 1 <= len(sentences) <= 3 or any(not sentence for sentence in sentences)
            or len(set(sentences)) != len(sentences)
            or any(sentence.casefold().rstrip(".") in original.casefold() for sentence in sentences)):
        raise ValueError("Summary selection must use distinct, confirmed source sentences.")
    return " ".join(filter(None, [original.rstrip(), *sentences]))


def apply_summary_synthesis(sections, suggestion, claims):
    sources = [claims[ref] for ref in suggestion["evidence_ids"]]
    existing = [part for part in sections if part["heading"].casefold() in SUMMARY_HEADINGS]
    original = existing[0]["text"] if existing else ""
    if (len(existing) > 1 or original != suggestion["original"] or suggestion["target_id"] != "summary:complete"
            or compose_summary(original, sources) != suggestion["proposed"]):
        raise ValueError("Summary differs from its confirmed source.")
    if existing:
        existing[0]["text"] = suggestion["proposed"]
    else:
        position = 1 if sections and sections[0]["heading"].casefold() == "header" else 0
        sections.insert(position, {"heading": "Summary", "text": suggestion["proposed"]})



def render_sections(profile, suggestions):
    sections = deepcopy(profile["sections"])
    claims = {item["id"]: item for item in profile["evidence"]}
    for suggestion in suggestions:
        if suggestion["decision"] != "accepted":
            continue
        Suggestion.model_validate(suggestion)
        if not suggestion["evidence_ids"] or any(ref not in claims for ref in suggestion["evidence_ids"]):
            raise ValueError("Suggestion references unknown evidence.")
        if suggestion["change_type"] == "summary_addition":
            if suggestion["target_id"] == "summary:task":
                refs = suggestion["evidence_ids"]
                if len(refs) != 1 or suggestion["proposed"] != action_first(claims[refs[0]]["text"]):
                    raise ValueError("Summary task differs from its evidence.")
                continue
            names = list(dict.fromkeys(terms(claims[ref]["text"])[0] for ref in suggestion["evidence_ids"]))
            if suggestion["proposed"] != "Technical focus: " + ", ".join(names) + ".":
                raise ValueError("Summary differs from its evidence.")
            continue
        if suggestion["change_type"] == "skill_organization":
            index = claims[suggestion["evidence_ids"][0]]["section_index"]
            original = sections[index]["text"]
            if set(terms(original)) != set(terms(suggestion["proposed"])) or any(
                line not in SKILLS for line in suggestion["proposed"].splitlines()
            ):
                raise ValueError("Unsupported skill added to section.")
            sections[index]["text"] = suggestion["proposed"]
            continue
        if suggestion["change_type"] in {"section_order", "confirmed_statement", "summary_synthesis"}:
            continue
        source = claims[suggestion["target_id"]]
        if suggestion["proposed"] not in wording_options(source["text"]) or suggestion["evidence_ids"] != [source["id"]]:
            raise ValueError("Suggestion no longer matches its confirmed evidence.")
        section = sections[source["section_index"]]
        lines = section["text"].splitlines(keepends=True)
        index = source["line_index"]
        # Preserve the original separator and use the same indexing as evidence_for.
        lines[index] = suggestion["proposed"] + lines[index][len(source["text"]):]
        section["text"] = "".join(lines)
    for item in suggestions:
        if item["decision"] != "accepted":
            continue
        if item["change_type"] == "section_order":
            # Move an entire existing section. Never reconstruct content from model output.
            index = next(i for i, section in enumerate(sections) if section["heading"] == item["section"])
            section = sections.pop(index)
            at = next((i for i, part in enumerate(sections) if part["heading"].casefold() not in
                      {"header", "summary", "professional summary", "profile"}), len(sections))
            sections.insert(at, section)
        if item["change_type"] == "confirmed_statement":
            source = claims[item["target_id"]]
            if source.get("origin") != "clarification" or source["text"] != item["proposed"]:
                raise ValueError("A clarification must use its confirmed wording.")
            sections.append({"heading": "Additional experience", "text": source["text"]})
    for suggestion in suggestions:
        if suggestion["decision"] == "accepted" and suggestion["change_type"] == "summary_synthesis":
            apply_summary_synthesis(sections, suggestion, claims)
    for suggestion in suggestions:
        if suggestion["decision"] == "accepted" and suggestion["change_type"] == "summary_addition":
            summary = next((part for part in sections if part["heading"].casefold() in SUMMARY_HEADINGS), None)
            if summary:
                summary["text"] += "\n" + suggestion["proposed"]
            else:
                position = 1 if sections and sections[0]["heading"].casefold() == "header" else 0
                sections.insert(position, {"heading": "Summary", "text": suggestion["proposed"]})
    return sections


def wording_options(source):
    options = {action_first(source) or source, source, polish(source), re.sub(r"\bin order to\b", "to", source, flags=re.I),
            re.sub(r"\bon a daily basis\b", "daily", source, flags=re.I)}
    return options | {canonical_wording(line, set(terms(source))) for line in options}


def alignment(matches):
    weights = {"direct": 1, "partial": 0.5, "transferable": 0.25, "missing": 0, "requires confirmation": 0}
    result = {}
    for group in ("required", "preferred", "responsibilities", "context"):
        rows = [m for m in matches if m["priority"] == group]
        if rows:
            result[group] = round(100 * sum(weights[m["classification"]] for m in rows) / len(rows))
    return result


def organized_skills(source, relevant):
    names = []
    for value in re.split(r"[,;\n|]", source):
        item = value.strip(" •-\t")
        if not item:
            continue
        canonical = next((name for name, aliases in SKILLS.items()
                          if item.casefold() in {term.casefold() for term in (name, *aliases)}), None)
        if canonical is None:
            return None
        if canonical not in names:
            names.append(canonical)
    if not names:
        return None
    return "\n".join(sorted(names, key=lambda name: name not in relevant))
