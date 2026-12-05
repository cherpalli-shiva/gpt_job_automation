from datetime import date
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from career_profile import experience_months
from career_profile_models import Employment
from documents import export_document
from main import app
from test_resume_api import auth, pytestmark

ROOT = "/api/v1/career-profile"
SECTIONS = [
    {"heading": "Header", "text": "Name: Maya Fiction\nHeadline: Reporting Analyst\nmaya@example.test\n+91 98765 43210\nhttps://linkedin.com/in/fictional-maya"},
    {"heading": "Professional Summary", "text": "Builds reporting tools for operational teams."},
    {"heading": "Experience", "text": "Employer: Fictional Cedar\nJob title: Reporting Analyst\nJan 2020 - Dec 2021\n- Built SQL reports.\nTechnologies: Postgres, SQL Server\nEmployer: Fictional Pine\nJob title: Analytics Engineer\nJune 2021 - June 2022\nResponsibilities:\n- Reviewed dashboard definitions."},
    {"heading": "Education", "text": "University: Fictional College\nDegree: BSc Statistics\nUniversity: Fictional University\nDegree: MSc Analytics"},
    {"heading": "Skills", "text": "Databases: Postgres, PostgreSQL, SQL Server\nPython"},
    {"heading": "Certifications", "text": "Certification: Synthetic Reporting\nIssuer: Fictional Board\nIssued: 2021-05"},
    {"heading": "Projects", "text": "Project: Service Dashboard\nDescription: Built a reporting page.\nTechnologies: SQL, Excel"},
]


@pytest.mark.parametrize("kind", ["pdf", "docx"])
def test_owned_resume_proposal_preserves_document_and_draft(auth, kind):
    own, other = auth(str(uuid4())), auth(str(uuid4()))
    original = export_document(SECTIONS, kind)
    with TestClient(app) as client:
        assert client.get(ROOT).status_code == 401
        malformed = client.post("/api/v1/resumes", headers={**own, "X-Resume-Title": "Invalid"}, content=b"Invalid file")
        assert malformed.status_code == 422
        upload = client.post("/api/v1/resumes", headers={**own, "X-Resume-Title": "Career fixture"}, content=original)
        assert upload.status_code == 201
        resume = upload.json()
        source = {"resume_id": resume["id"], "version": 1}
        assert client.post(ROOT + "/import", headers=other, json=source).status_code == 404
        parsed = client.post(ROOT + "/import", headers=own, json=source)
        assert parsed.status_code == 200, parsed.json()
        assert parsed.json() == client.post(ROOT + "/import", headers=own, json=source).json()
        profile = parsed.json()["profile"]
        assert profile["personal"]["first_name"] == "Maya"
        assert profile["personal"]["phone"] == "+91 98765 43210"
        assert profile["personal"]["contact_email"] == "maya@example.test"
        assert [job["company"] for job in profile["employment"]] == ["Fictional Cedar", "Fictional Pine"]
        assert profile["employment"][0]["responsibilities"][0]["text"] == "Built SQL reports."
        assert profile["employment"][0]["technologies"] == ["PostgreSQL", "SQL Server"]
        assert [entry["degree"] for entry in profile["education"]] == ["BSc Statistics", "MSc Analytics"]
        assert [item["name"] for item in profile["skills"]] == ["PostgreSQL", "SQL Server", "Python"]
        assert profile["projects"][0]["title"] == "Service Dashboard"
        assert profile["certifications"][0]["issuer"] == "Fictional Board"
        assert client.get(ROOT, headers=own).json()["revision"] == 0
        assert client.get("/api/v1/resumes/" + resume["id"] + "/original", headers=own).content == original
        assert client.post(ROOT + "/draft", headers=other,
                           json={"revision": 0, "step": 2, "profile": profile, "source": source}).status_code == 404
        saved = client.post(ROOT + "/draft", headers=own,
                            json={"revision": 0, "step": 4, "profile": profile, "source": source})
        assert saved.status_code == 200, saved.json()
        assert saved.json()["experience_months"] == 30
        assert client.get(ROOT, headers=own).json()["step"] == 4
        assert client.get(ROOT + "/professional", headers=own).status_code == 404


def manual_profile():
    role = str(uuid4())
    return {
        "personal": {"first_name": "Avery", "last_name": "Synthetic", "contact_email": "apply@example.test",
                     "birth_date": "1992-04-23", "street": "123 Fictional Lane", "postal_code": "00000"},
        "targets": {"roles": [{"id": role, "title": "Analytics Engineer"}], "primary_id": role},
        "employment": [{"company": "Fictional A", "title": "Data Analyst", "start": "2021-01", "end": "2022-12",
                       "responsibilities": [{"text": "Built query reports."}]}],
        "education": [{"institution": "Fictional School", "degree": "BSc"}, {"institution": "Example College", "degree": "MSc"}],
        "skills": [{"name": "Microsoft Power BI"}, {"name": "Power BI", "months": 12},
                   {"name": "SQL Server"}, {"name": "PostgreSQL"}],
        "preferences": {"market": "US", "locations": [{"country": "US", "city": "Chicago"}, {"country": "IN", "city": "Pune"}],
                        "work_modes": ["remote"], "us": {"work_authorization": "Private detail", "sponsorship_now": True,
                                                        "expected_salary_usd": 110000},
                        "india": {"expected_ctc_inr": 2200000, "current_ctc_inr": 1800000, "notice_days": 60}},
    }


def test_draft_approval_revision_conflict_projection_and_market_switch(auth):
    own, other = auth(str(uuid4())), auth(str(uuid4()))
    with TestClient(app) as client:
        rejected = client.post(ROOT + "/complete", headers=own, json={"revision": 0, "step": 8, "profile": {}})
        assert rejected.status_code == 422
        profile = manual_profile()
        invalid = {**profile, "employment": [{"start": "2023-02", "end": "2022-02"}]}
        assert client.post(ROOT + "/draft", headers=own, json={"revision": 0, "step": 3, "profile": invalid}).status_code == 422
        approved = client.post(ROOT + "/complete", headers=own, json={"revision": 0, "step": 8, "profile": profile})
        assert approved.status_code == 200, approved.json()
        first = approved.json()
        assert first["approved_revision"] == first["revision"] == 1
        assert first["completion"] == {"percent": 100, "missing": []}
        assert first["experience_months"] == 24
        assert first["suggested_roles"] == ["Data Analyst"]
        profile = first["profile"]
        assert [(skill["name"], skill["months"]) for skill in profile["skills"]] == [
            ("Power BI", 12), ("SQL Server", None), ("PostgreSQL", None),
        ]
        assert client.get(ROOT + "/status", headers=own).json()["approved_revision"] == 1
        assert client.get(ROOT + "/revisions/1", headers=other).status_code == 404
        assert client.get(ROOT + "/professional", headers=other).status_code == 404
        assert client.get(ROOT, headers=other).json()["id"] is None
        public = client.get(ROOT + "/professional", headers=own).json()
        assert public["expected_compensation"] == {"currency": "USD", "yearly_amount": 110000}
        forbidden = ["birth_date", "street", "postal_code", "contact_email", "work_authorization",
                     "sponsorship_now", "current_ctc_inr", "responsibilities"]
        assert all(field not in str(public) for field in forbidden)
        profile["preferences"]["market"] = "IN"
        data = {"revision": 1, "step": 7, "profile": profile}
        assert client.post(ROOT + "/draft", headers=own, json=data).status_code == 200
        assert client.post(ROOT + "/draft", headers=own, json=data).status_code == 409
        assert client.get(ROOT, headers=own).json()["profile"]["preferences"]["market"] == "IN"
        assert client.get(ROOT + "/professional", headers=own).json()["market"] == "US"
        data.update(revision=2, step=8)
        updated = client.post(ROOT + "/complete", headers=own, json=data)
        assert updated.status_code == 200, updated.json()
        assert updated.json()["id"] == first["id"]
        assert updated.json()["approved_revision"] == 3
        assert updated.json()["profile"]["preferences"]["us"]["sponsorship_now"] is True
        assert client.get(ROOT + "/professional", headers=own).json()["expected_compensation"] == {
            "currency": "INR", "yearly_amount": 2200000,
        }
        assert client.get(ROOT + "/professional?revision=1", headers=own).json() == public


def test_month_count_merges_overlaps_and_ignores_undated_or_future_entries():
    dates = [
        Employment(start="2024-01", end="2024-05"),
        Employment(start="2024-04", end="2024-07"),
        Employment(start="2024-09", current=True),
        Employment(start="2026-03", current=True),
        Employment(start="2024-01"),
    ]
    assert experience_months(dates, date(2024, 10, 5)) == 9
