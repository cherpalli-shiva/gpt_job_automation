"""Bounded search over published, locally bundled reference data."""
import gzip
import json
import re
import unicodedata
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Query
from pydantic import BaseModel

from resume_api import Owner
from tailoring import SKILLS

router = APIRouter(prefix="/api/v1/reference-data", tags=["career reference data"])
ROOT = Path(__file__).with_name("reference")
Catalog = Literal["countries", "regions", "cities", "institutions", "dialing-code", "field-of-study",
                  "occupation", "language", "skill", "institution-type", "qualification-level", "degree",
                  "grading", "education-status", "industry", "seniority", "employment-type", "work-arrangement"]
WORK_OPTIONS = {
    "employment-type": ("full-time", "part-time", "contract", "temporary", "internship", "self-employed"),
    "work-arrangement": ("remote", "hybrid", "on-site"),
}


class ReferenceOption(BaseModel):
    id: str
    label: str
    aliases: list[str] | None = None
    phone: str | None = None
    source: str | None = None
    country: str | None = None
    country_code: str | None = None
    region_code: str | None = None
    city: str | None = None
    state: str | None = None
    street: str | None = None
    postal_code: str | None = None


class ReferencePage(BaseModel):
    items: list[ReferenceOption]
    next_offset: int | None
    total: int


@lru_cache(maxsize=65_536)
def search_key(value):
    value = "".join(char for char in unicodedata.normalize("NFKD", value.casefold()) if not unicodedata.combining(char))
    return re.sub(r"[^\w+#]+", " ", value).strip()


@lru_cache(maxsize=32)
def rows(key):
    file = ROOT / (key + ".json.gz")
    if not file.is_file():
        return ()
    with gzip.open(file, "rt", encoding="utf-8") as archive:
        return tuple(json.load(archive))


@lru_cache(maxsize=1)
def all_institutions():
    return tuple(row for file in sorted((ROOT / "institutions").glob("*.json.gz"))
                 for row in rows("institutions/" + file.name.split(".")[0]))


def acronym(value):
    stop = {"a", "and", "at", "de", "for", "in", "of", "the"}
    return "".join(word[0] for word in value.split() if word not in stop)


def institution_option(item, countries):
    return {**item, "country": countries.get(item["country_code"], "")}


@lru_cache(maxsize=1)
def institution_index():
    by_name = defaultdict(list)
    for row in all_institutions():
        name = search_key(row["label"])
        keys = {name, acronym(name), *(search_key(alias) for alias in row.get("aliases", []))} - {""}
        for key in keys:
            by_name[key].append(row)
    return by_name


def institution_matches(names):
    if not names:
        return {}
    countries = {item["id"]: item["label"] for item in rows("countries")}
    index = institution_index()
    matches = {}
    for identifier, name in names.items():
        key = search_key(name)
        candidates = sorted(index.get(key, []), key=lambda item: (
            search_key(item["label"]) != key,
            key not in {search_key(alias) for alias in item.get("aliases", [])},
        ))
        matches[identifier] = [institution_option(item, countries) for item in candidates[:5]]
    return matches


def search_entries(items, q, *, country_names=None):
    needle = search_key(q)
    if not needle:
        return list(items)
    terms = needle.split()
    ranked = []
    for index, item in enumerate(items):
        label = search_key(item["label"])
        aliases = [search_key(value) for value in item.get("aliases", ())]
        names = [label, *aliases]
        place = (country_names or {}).get(item.get("country_code"), "")
        context = " ".join(names + [search_key(item.get(key, "")) for key in ("city", "state", "phone")] + [search_key(place)])
        if needle in names:
            score = 0
        elif (len(needle) >= 2 and needle.isalpha() and item.get("source") and
              any(needle == acronym(name) for name in names)):
            score = 1
        elif any(name.startswith(needle) for name in names):
            score = 2
        elif all(term in context for term in terms):
            score = 3
        else:
            continue
        ranked.append((score, index, item))
    return [item for _, _, item in sorted(ranked)]


def options(catalog, country, region):
    if catalog == "countries":
        return rows("countries")
    if catalog == "regions":
        return ({**item, "aliases": [item["id"].split(".")[-1], *item.get("aliases", [])]}
                for item in rows("regions/" + country)) if country else ()
    if catalog == "cities":
        return rows("cities/" + region) if country and region and region.startswith(country + ".") else ()
    if catalog == "institutions":
        directory = rows("institutions/" + country) if country else all_institutions()
        return (row for row in directory if not region or row["region_code"] == region)
    if catalog == "dialing-code":
        return ({"id": item["id"] + ":" + phone, "label": phone + " · " + item["label"],
                 "aliases": [item["label"], *item.get("aliases", [])], "phone": phone, "country_code": item["id"]}
                for item in rows("countries") for phone in item["phones"])
    if catalog == "skill":
        return ({"id": value, "label": value, "aliases": list(alias)} for value, alias in SKILLS.items())
    if catalog in WORK_OPTIONS:
        return ({"id": value, "label": value, "aliases": [value.replace("-", " ")]}
                for value in WORK_OPTIONS[catalog])
    return rows("catalogs/" + catalog)


@router.get("/{catalog}", response_model=ReferencePage, response_model_exclude_none=True)
def search_reference(
    catalog: Catalog, owner: Owner,
    q: str = Query(default="", max_length=160),
    country: str = Query(default="", pattern=r"^(?:[A-Z]{2})?$"),
    region: str = Query(default="", pattern=r"^(?:[A-Z]{2}\.[A-Za-z0-9]{1,10})?$"),
    offset: int = Query(default=0, ge=0, le=100_000),
    limit: int = Query(default=20, ge=1, le=50),
):
    if catalog == "institutions" and not country and len(q.strip()) < 2:
        return {"items": [], "next_offset": None, "total": 0}
    names = {item["id"]: item["label"] for item in rows("countries")} if catalog == "institutions" else None
    results = search_entries(options(catalog, country, region), q, country_names=names)
    page = results[offset:offset + limit]
    if names:
        page = [institution_option(item, names) for item in page]
    return {"items": page, "next_offset": offset + limit if offset + limit < len(results) else None,
            "total": len(results)}
