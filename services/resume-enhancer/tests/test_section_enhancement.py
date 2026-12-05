import json
from copy import deepcopy
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from documents import export_document, parse_document
from evaluate_tailoring import FIXTURES, prepare
from main import app
from project_jobs import claim, execute
from section_enhancement import SelectionPlan, apply_selection, prepare_selection
from tailoring import render_sections
from test_resume_api import auth


def comparison():
    case = json.loads(FIXTURES.read_text())[0]
    profile, matches, changes, _ = prepare(case)
    return profile, {"id": case["id"], "workflow": {"matches": matches, "suggestions": changes}}


def select(prepared):
    payload, allowed, _ = prepared
    return SelectionPlan(
        edits=[{"evidence_id": ref, "option": 0} for ref in allowed],
        summary_evidence_ids=list(payload["summary_options"])[:2],
    )


def test_source_bound_summary_and_grouped_work_preserve_history():
    profile, project = comparison()
    prepared = prepare_selection(project, profile)
    payload = prepared[0]
    assert {group["employer"] for group in payload["groups"]} >= {"Fernwick Clinic Network", "Hallowmere Research"}
    assert any(group["section"] == "Projects" for group in payload["groups"])
    changes = apply_selection(project, profile, prepared, select(prepared))
    summary = next(change for change in changes if change["change_type"] == "summary_synthesis")
    assert summary["decision"] == "pending" and summary["confirmation_required"]
    assert len(summary["evidence_ids"]) == 2
    assert summary["proposed"].startswith(profile["sections"][0]["text"])
    assert any(change["change_type"] == "skill_organization" and "PostgreSQL" in change["proposed"]
               for change in changes)
    approved = [{**change, "decision": "accepted"} for change in changes]
    sections = render_sections(profile, approved)
    for kind in ("docx", "pdf"):
        plain = parse_document(export_document(sections, kind))[1]
        for fact in ("Fernwick Clinic Network", "Hallowmere Research", "2021–2024", "12 clinics", "8 capacity measures"):
            assert fact in plain
        assert "Kubernetes" not in plain
    tampered = deepcopy(approved)
    next(change for change in tampered if change["id"] == summary["id"])["proposed"] += " Managed 50 employees."
    with pytest.raises(ValueError):
        render_sections(profile, tampered)


def test_rejects_unknown_duplicate_invalid_and_resolved_selections():
    profile, project = comparison()
    change = next(item for item in project["workflow"]["suggestions"]
                  if item["section"] == "Experience" and item["change_type"] == "clarity")
    change["decision"] = "accepted"
    prepared = prepare_selection(project, profile)
    valid = next(iter(prepared[1]))
    for edits, summary in (
        ([{"evidence_id": "unknown", "option": 0}], []),
        ([{"evidence_id": valid, "option": 99}], []),
        ([{"evidence_id": valid, "option": 0}] * 2, []),
        ([{"evidence_id": change["target_id"], "option": 0}], []),
        ([], ["unsupported"]),
    ):
        with pytest.raises(ValueError):
            apply_selection(project, profile, prepared, SelectionPlan(edits=edits, summary_evidence_ids=summary))


def test_summary_can_be_created_without_a_source_summary():
    case = json.loads(FIXTURES.read_text())[1]
    case["sections"] = case["sections"][1:]
    profile, matches, suggestions, _ = prepare(case)
    project = {"id": case["id"], "workflow": {"matches": matches, "suggestions": suggestions}}
    prepared = prepare_selection(project, profile)
    changes = apply_selection(project, profile, prepared, select(prepared))
    summary = next(change for change in changes if change["change_type"] == "summary_synthesis")
    assert not summary["original"] and len(summary["evidence_ids"]) == 2
    assert render_sections(profile, changes) == profile["sections"]
    approved = [{**summary, "decision": "accepted"}]
    assert render_sections(profile, approved) == [
        {"heading": "Summary", "text": summary["proposed"]}, *profile["sections"],
    ]


def test_batch_job_reuses_queue_revision_and_reserves_one_call(auth, monkeypatch):
    import rewrite_jobs
    from sqlalchemy import text
    from storage import database

    owner = auth(str(uuid4()))
    case = json.loads(FIXTURES.read_text())[0]
    client = TestClient(app)
    resume = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Batch fixture"},
                         content=export_document(case["sections"], "docx")).json()
    project = client.post("/api/v1/projects", headers=owner, json={
        "name": "Batch", "resume_id": resume["id"], "version": 1, "confirm_evidence": True,
    }).json()
    path = "/api/v1/projects/" + project["id"]
    target = client.post(path + "/target", headers=owner, json={
        "revision": project["revision"], "description": case["jd"], "title": "Analyst",
    }).json()
    generated = client.post(path + "/generate", headers=owner, json={"revision": target["revision"]}).json()
    revision = {"revision": generated["revision"]}
    endpoint = path + "/jobs/section-enhancement"
    monkeypatch.setenv("ENABLE_PAID_AI", "false")
    assert client.post(endpoint, headers=owner, json=revision).status_code == 503
    monkeypatch.setenv("ENABLE_PAID_AI", "true")
    monkeypatch.setenv("ENABLE_SECTION_ENHANCEMENT", "true")
    monkeypatch.setenv("OPENAI_API_KEY", "fixture-key")
    monkeypatch.setenv("OPENAI_MODEL", "fixture-model")
    assert client.post(endpoint, headers=auth(str(uuid4())), json=revision).status_code == 404
    job = client.post(endpoint, headers=owner, json=revision)
    assert job.status_code == 202
    assert client.post(endpoint, headers=owner, json=revision).json() == job.json()
    first_line = next(item["id"] for item in generated["workflow"]["suggestions"] if item["change_type"] == "clarity")
    assert client.post(path + "/jobs/regenerate/" + first_line, headers=owner, json=revision).status_code == 409
    invocations = []

    def provider(key, model, payload):
        invocations.append(payload)
        options = list(payload["summary_options"])
        return SelectionPlan(edits=[], summary_evidence_ids=options[:2]), 420, 65

    monkeypatch.setattr(rewrite_jobs, "request_selection", provider)
    claimed = claim()
    execute(claimed)
    execute(claimed)
    assert len(invocations) == 1
    completed = client.post(endpoint, headers=owner, json=revision).json()
    assert completed["status"] == "completed" and completed["attempts"] == 1
    with database().connect() as conn:
        assert conn.execute(text("SELECT input_tokens,output_tokens,status FROM ai_runs WHERE id=:id"),
                            {"id": job.json()["id"]}).one() == (420, 65, "succeeded")
    report = client.get(path + "/report", headers=owner).json()
    summary = next(change for change in report["changes"] if change["change_type"] == "summary_synthesis")
    assert summary["decision"] == "pending"
    accepted = client.post(path + "/suggestions/" + summary["id"], headers=owner,
                           json={"revision": report["revision"], "decision": "accepted"})
    assert accepted.status_code == 200
    approved = client.get(path + "/report", headers=owner).json()
    assert approved["sections"]["final"][0]["text"] == summary["proposed"]
