"""Local comparison of user-selected phrases against resume text."""

import re
from typing import Annotated

from fastapi import FastAPI
from pydantic import BaseModel, Field, StringConstraints

app = FastAPI(title="Resume Enhancer", version="0.1.0")

ResumeText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30_000)]
Phrase = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class MatchRequest(BaseModel):
    resume: ResumeText
    phrases: Annotated[list[Phrase], Field(min_length=1, max_length=25)]


class PhraseMatch(BaseModel):
    phrase: str
    evidence: str | None


@app.post("/match", response_model=list[PhraseMatch])
def match(payload: MatchRequest) -> list[PhraseMatch]:
    results = []
    seen = set()
    lines = payload.resume.splitlines()
    for phrase in payload.phrases:
        normalized = phrase.casefold()
        if normalized in seen:
            continue
        seen.add(normalized)
        pattern = re.compile(r"(?<!\w)" + re.escape(phrase) + r"(?!\w)", re.IGNORECASE)
        evidence = next((line.strip() for line in lines if pattern.search(line)), None)
        results.append(PhraseMatch(phrase=phrase, evidence=evidence))
    return results
