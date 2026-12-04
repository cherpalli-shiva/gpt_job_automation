"""Versioned, evidence-gated document scoring and customer-facing comparisons."""
from collections import defaultdict
from math import floor
import re
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, computed_field

from contract_types import Evidence, Match, SectionView
from profile_review import EDUCATION, EXPERIENCE, PATTERNS, timeline
from tailoring import Suggestion, evidence_for, match_requirements, render_sections, terms

METHOD = "document-alignment-v1"
WEIGHTS = {"skills": 30, "experience": 25, "keywords": 15, "tools": 10,
           "summary": 5, "structure": 10, "completeness": 5}
SUMMARY = {"summary", "professional summary", "profile", "career summary"}
SKILL_SECTIONS = {"skills", "technical skills"}
WORK = EXPERIENCE | {"projects", "selected projects", "additional experience"}
LANGUAGES = {"SQL", "Python", "Java", "JavaScript", "Go", "Bash", "TypeScript", "C#"}


class CategoryScore(BaseModel):
    points: int
    maximum: int
    matched: int
    possible: int


class DocumentScore(BaseModel):
    total: int
    categories: dict[str, CategoryScore]
    keyword_hits: list[str]
    responsibility_hits: list[str]
    present_skills: list[str]


class EmployerAnalysis(BaseModel):
    employer: str | None
    evidence_ids: list[str]
    direct_requirement_ids: list[str]


class ChangedBullets(BaseModel):
    proposed: int
    approved: int


class AnalysisReport(BaseModel):
    methodology: Literal["document-alignment-v1"]
    project_id: UUID
    revision: int
    original: DocumentScore
    proposed: DocumentScore
    final: DocumentScore
    sections: dict[str, list[SectionView]]
    requirements: list[Match]
    matched_skills: list[str]
    missing_skills: list[str]
    supported_skills_added: list[str]
    responsibilities: list[str]
    keywords: list[str]
    employers: list[EmployerAnalysis]
    evidence: list[Evidence] = Field(default_factory=list)
    changes: list[Suggestion]

    @computed_field
    @property
    def changed_bullets(self) -> ChangedBullets:
        """Count distinct rewritten work lines for each review state."""
        rewritten = [change for change in self.changes
                     if change.change_type == "clarity" and change.section.casefold() in WORK
                     and change.original != change.proposed]
        return ChangedBullets(
            proposed=len({change.target_id for change in rewritten}),
            approved=len({change.target_id for change in rewritten if change.decision == "accepted"}),
        )


def direct_phrases(requirements, evidence):
    return {r["phrase"] for r in match_requirements(requirements, evidence) if r["classification"] == "direct"}


def ratio(hits, possible, maximum):
    matched = len(hits)
    return {"points": floor(maximum * matched / possible + 0.5) if possible else 0,
            "maximum": maximum, "matched": matched, "possible": possible}


def score_document(sections, requirements, keywords, confirmed):
    lines = evidence_for(sections, "rendered", 1)
    headings = {r["section"].casefold() for r in lines}
    work = [r for r in lines if r["section"].casefold() in WORK]
    summary = [r for r in lines if r["section"].casefold() in SUMMARY]
    skills = {r["phrase"] for r in keywords}
    tools = skills - LANGUAGES
    document_skills = direct_phrases(keywords, lines) & confirmed
    required = {r["phrase"] for r in requirements}
    responsibilities = {r["phrase"] for r in requirements if r["priority"] == "responsibilities"}
    work_target = responsibilities or required
    work_hits = direct_phrases(requirements, work) & confirmed & work_target
    keyword_targets = skills | required
    keyword_hits = (direct_phrases(requirements, lines) & confirmed) | document_skills
    summary_hits = (direct_phrases(keywords, summary) | direct_phrases(requirements, summary)) & confirmed
    structure = [bool(headings & group) for group in (SUMMARY, WORK, SKILL_SECTIONS, EDUCATION)]
    text = "\n".join(r["text"] for r in lines)
    complete = [bool(re.search(PATTERNS["email"], text)), bool(re.search(PATTERNS["phone"], text)),
                bool(timeline(work)), bool(headings & EDUCATION), bool(work)]
    categories = {
        "skills": ratio(document_skills, len(skills), WEIGHTS["skills"]),
        "experience": ratio(work_hits, len(work_target), WEIGHTS["experience"]),
        "keywords": ratio(keyword_hits, len(keyword_targets), WEIGHTS["keywords"]),
        "tools": ratio(document_skills & tools, len(tools), WEIGHTS["tools"]),
        "summary": ratio(summary_hits, len(keyword_targets), WEIGHTS["summary"]),
        "structure": ratio([v for v in structure if v], len(structure), WEIGHTS["structure"]),
        "completeness": ratio([v for v in complete if v], len(complete), WEIGHTS["completeness"]),
    }
    return {"total": sum(c["points"] for c in categories.values()), "categories": categories,
            "keyword_hits": sorted(keyword_hits), "responsibility_hits": sorted(work_hits & responsibilities),
            "present_skills": sorted(document_skills)}


def employer_analysis(evidence, matches):
    refs = defaultdict(list)
    for row in matches:
        if row["classification"] == "direct":
            for ref in row["evidence_ids"]:
                refs[ref].append(row["id"])
    groups = []
    for item in evidence:
        if item["section"].casefold() not in EXPERIENCE:
            continue
        label = re.fullmatch(r"Employer:\s*(.+)", item["text"].strip(), re.I)
        index = item.get("section_index")
        if label or not groups or groups[-1][0] != index:
            groups.append((index, {"employer": label[1] if label else None,
                                   "evidence_ids": [], "direct_requirement_ids": []}))
        group = groups[-1][1]
        group["evidence_ids"].append(item["id"])
        group["direct_requirement_ids"] = sorted(set(group["direct_requirement_ids"]) | set(refs[item["id"]]))
    return [group for _, group in groups]


def build_report(project, profile):
    wf = project["workflow"]
    # Historical targets retain their recorded rows when extraction rules evolve.
    requirements = [{k: row[k] for k in ("id", "phrase", "priority")} for row in wf["matches"]]
    labels = sorted({name for row in requirements for name in terms(row["phrase"])})
    keywords = [{"id": name, "priority": "required", "phrase": name} for name in labels]
    confirmed = direct_phrases(requirements, profile["evidence"]) | direct_phrases(keywords, profile["evidence"])
    changes = wf["suggestions"]
    proposed = [{**s, "decision": "accepted"} for s in changes if s["validation"] == "verified"]
    sections = {"original": profile["sections"], "proposed": render_sections(profile, proposed),
                "final": render_sections(profile, changes)}
    scores = {k: score_document(v, requirements, keywords, confirmed) for k, v in sections.items()}
    before = set(scores["original"]["present_skills"])
    return {"methodology": METHOD, "project_id": project["id"], "revision": project["revision"],
            **scores, "sections": sections, "evidence": profile["evidence"], "changes": changes, "requirements": wf["matches"],
            "matched_skills": sorted(before), "missing_skills": sorted(set(labels) - before),
            "supported_skills_added": sorted(set(scores["proposed"]["present_skills"]) - before),
            "keywords": sorted(set(labels) | {r["phrase"] for r in requirements}),
            "responsibilities": [r["phrase"] for r in requirements if r["priority"] == "responsibilities"],
            "employers": employer_analysis(profile["evidence"], wf["matches"])}
