"""Deterministic alignment of explicitly confirmed job requirements."""

import re

TRANSFERABLE = (
    frozenset({"postgresql", "sql server", "mysql", "oracle database"}),
    frozenset({"power bi", "tableau", "looker"}),
    frozenset({"github actions", "gitlab ci", "jenkins"}),
)


def contains_phrase(text: str, phrase: str) -> bool:
    return bool(re.search(r"(?<!\w)" + re.escape(phrase) + r"(?!\w)", text, re.IGNORECASE))


def analyze_sections(sections: list[dict], requirements: list[dict]) -> dict:
    lines = [(section["heading"], line.strip()) for section in sections for line in section["text"].splitlines()]
    matches = []
    for requirement in requirements:
        phrase = requirement["phrase"]
        exact = next(((heading, line) for heading, line in lines if contains_phrase(line, phrase)), None)
        related = None
        if exact is None:
            for group in TRANSFERABLE:
                if phrase.casefold() in group:
                    related = next(((heading, line) for heading, line in lines
                                    if any(contains_phrase(line, item) for item in group)), None)
                    break
        evidence = exact or related
        matches.append({
            **requirement,
            "status": "exact" if exact else "transferable" if related else "unsupported",
            "evidence": {"section": evidence[0], "text": evidence[1]} if evidence else None,
        })

    def score(items):
        if not items:
            return None
        weights = {"exact": 1, "transferable": 0.5, "unsupported": 0}
        return round(100 * sum(weights[item["status"]] for item in items) / len(items))

    return {
        "matches": matches,
        "required_alignment": score([item for item in matches if item["priority"] == "required"]),
        "preferred_alignment": score([item for item in matches if item["priority"] == "preferred"]),
    }
