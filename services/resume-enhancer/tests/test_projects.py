from copy import deepcopy
from io import BytesIO
from uuid import uuid4

import pytest
from docx import Document
from fastapi.testclient import TestClient

from documents import export_document, extract_sections, parse_document
from main import app
from tailoring import evidence_for, extract_requirements, match_requirements, propose, render_sections
from test_resume_api import auth


SECTIONS = [
    {"heading": "Experience", "text": "I developed Power BI reports in order to track 12 measures."},
    {"heading": "Skills", "text": "Power BI\nSQL Server"},
]


def test_matching_preserves_qualifiers_and_related_technologies():
    claims = evidence_for(SECTIONS, "resume", 1)
    requirements = extract_requirements("Required: Microsoft Power BI, PostgreSQL\nPreferred: Kubernetes\n5 years of Power BI")
    rows = match_requirements(requirements, claims)
    assert [row["classification"] for row in rows] == ["direct", "transferable", "missing", "partial"]
    assert rows[3]["phrase"] == "5 years of Power BI"
    negative = evidence_for([{"heading": "Summary", "text": "No Kubernetes experience"}], "resume", 2)
    assert match_requirements(requirements, negative)[2]["classification"] == "requires confirmation"


@pytest.mark.parametrize("alteration", ["Built dashboards for 100 clients.", "Managed AWS at Fictional Ltd.", "Earned a new degree."])
def test_final_render_rejects_unsupported_wording(alteration):
    profile = {"sections": SECTIONS, "evidence": evidence_for(SECTIONS, "fixture", 1)}
    matches = match_requirements(extract_requirements("Required: Power BI"), profile["evidence"])
    suggestion = propose("sample", profile, matches, "targeted")[0]
    assert suggestion["proposed"] == "Developed Power BI reports to track 12 measures."
    suggestion.update(decision="accepted", proposed=alteration)
    with pytest.raises(ValueError):
        render_sections(profile, [suggestion])


def test_docx_header_footer_tables_and_extended_headings():
    document = Document()
    document.sections[0].header.paragraphs[0].text = "Example Candidate"
    document.add_paragraph("Professional Experience")
    document.add_paragraph("First example role\nSecond example role")
    document.add_paragraph("Academic Qualifications")
    table = document.add_table(rows=1, cols=2)
    table.cell(0, 0).text = "Example Institute"
    table.cell(0, 1).text = "Example Degree"
    document.sections[0].footer.paragraphs[0].text = "Example footer"
    data = BytesIO()
    document.save(data)
    _, plain = parse_document(data.getvalue())
    parsed = extract_sections(plain)
    assert [part["heading"] for part in parsed] == ["Header", "Professional Experience", "Academic Qualifications"]
    for value in ["Example Candidate", "First example role", "Second example role", "Example Institute", "Example Degree", "Example footer"]:
        assert value in plain


def test_independent_projects_and_immutable_output(auth):
    owner, other = auth("project-" + str(uuid4())), auth("different-owner")
    with TestClient(app) as client:
        master = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Master"},
                             content=export_document(SECTIONS, "docx")).json()
        data = {"resume_id": master["id"], "version": 1, "confirm_evidence": True, "name": "Application A"}
        root = "/api/v1/projects"
        assert client.post(root, json=data, headers=other).status_code == 404
        first = client.post(root, json=data, headers=owner).json()
        second = client.post(root, json={**data, "name": "Application B"}, headers=owner).json()
        assert first["profile_id"] == second["profile_id"]
        path = root + "/" + first["id"]
        assert client.get(path, headers=other).status_code == 404

        def change(action, payload):
            response = client.post(path + "/" + action, headers=owner, json={"revision": first["revision"], **payload})
            assert response.is_success, response.text
            first.update(response.json())

        change("target", {"title": "Analyst", "description": "Required: Power BI\nPreferred: Kubernetes"})
        assert client.post(path + "/generate", headers=owner, json={"revision": 1}).status_code == 409
        change("answers/R2", {"answer": "skip"})
        change("generate", {})
        proposals = first["workflow"]["suggestions"]
        assert len(proposals) == 2
        change("suggestions/" + proposals[0]["id"], {"decision": "accepted"})
        change("suggestions/" + proposals[1]["id"], {"decision": "rejected"})
        change("versions", {})
        doc = client.get(path + "/versions/1/docx", headers=owner)
        assert "Developed Power BI reports to track 12 measures." in parse_document(doc.content)[1]
        assert "Technical focus:" not in parse_document(doc.content)[1]
        assert client.get(path + "/versions/1/pdf", headers=other).status_code == 404
        change("target", {"title": "New target", "description": "PostgreSQL"})
        assert "Developed Power BI reports" in parse_document(client.get(path + "/versions/1/pdf", headers=owner).content)[1]
        assert client.get(root + "/" + second["id"], headers=owner).json()["workflow"]["target"] is None
        assert client.get("/api/v1/resumes/" + master["id"], headers=owner).json()["version"]["sections"] == SECTIONS
        copy = client.post(path + "/duplicate", headers=owner, json={"revision": first["revision"]}).json()
        assert copy["id"] != first["id"]
        change("metadata", {"name": "Archived application", "archived": True})
        assert [row["id"] for row in client.get(root + "?search=archived&archived=true", headers=owner).json()] == [first["id"]]
        assert client.delete(path + "?revision=" + str(first["revision"]), headers=other).status_code == 404
        assert client.delete(path + "?revision=" + str(first["revision"]), headers=owner).status_code == 204


def test_observations_distinguish_explicit_and_missing_fields():
    from profile_review import review

    fields = review(evidence_for([{"heading": "Header", "text": "Name: Example Person\nexample@example.test\nLocation: Example City"}], "sample", 2))
    assert [(f["field"], f["value"]) for f in fields["fields"]] == [
        ("name", "Example Person"), ("email", "example@example.test"), ("location", "Example City")]
    assert all(f["evidence_id"].startswith("sample:v2:") for f in fields["fields"])
    assert fields["warnings"]


def test_deep_mode_moves_relevant_project_section_without_losing_lines():
    sections = [{"heading": "Experience", "text": "Analyzed reports."},
                {"heading": "Projects", "text": "Developed PostgreSQL dashboards."}]
    profile = {"sections": sections, "evidence": evidence_for(sections, "sample", 1)}
    rows = match_requirements(extract_requirements("PostgreSQL"), profile["evidence"])
    assert propose("p", profile, rows, "conservative") == []
    proposals = propose("p", profile, rows, "deep")
    assert [s["change_type"] for s in proposals] == ["section_order"]
    proposals[0]["decision"] = "accepted"
    assert render_sections(profile, proposals) == sections[::-1]


def test_worker_recovery_cancellation_and_duplicate_requests(auth):
    from concurrent.futures import ThreadPoolExecutor

    from project_jobs import claim, execute
    from resume_api import database
    from sqlalchemy import text

    owner = auth("queue-" + str(uuid4()))
    with TestClient(app) as client:
        master = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Queue test"},
                             content=export_document(SECTIONS, "docx")).json()
        project = client.post("/api/v1/projects", headers=owner, json={"name": "Queued application",
                              "resume_id": master["id"], "version": 1, "confirm_evidence": True}).json()
        path = "/api/v1/projects/" + project["id"]
        client.post(path + "/target", headers=owner, json={"title": "Analyst", "description": "Power BI", "revision": 1})
        def queue(mode):
            response = client.post(path + "/jobs", headers=owner, json={"revision": 2, "mode": mode})
            assert response.status_code == 202
            return response.json()
        with ThreadPoolExecutor(max_workers=2) as pool:
            job, duplicate = pool.map(queue, ("targeted", "targeted"))
        assert duplicate["id"] == job["id"]
        cancelled = queue("deep")
        assert client.post(path + "/jobs/" + cancelled["id"] + "/cancel", headers=owner).json()["status"] == "cancelled"
        orphan = claim()
        assert str(orphan["id"]) == job["id"]
        with database().begin() as conn:
            conn.execute(text("UPDATE project_jobs SET expires_at=now()-interval '1 second' WHERE id=:id"), {"id": orphan["id"]})
        recovered = claim()
        execute(orphan)
        execute(recovered)
        jobs = client.get(path + "/jobs", headers=owner).json()
        completed = next(item for item in jobs if item["id"] == job["id"])
        assert completed["status"] == "completed" and completed["attempts"] == 2
        assert queue("targeted") == completed
        assert client.get(path, headers=owner).json()["revision"] == 3
        assert client.get(path + "/jobs", headers=auth("outsider")).status_code == 404


def test_confirmed_clarification_and_restricted_edit(auth):
    owner = auth("clarify-" + str(uuid4()))
    with TestClient(app) as client:
        resume = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Example"},
                             content=export_document(SECTIONS, "docx")).json()
        project = client.post("/api/v1/projects", headers=owner, json={"resume_id": resume["id"], "version": 1,
                              "name": "Example role", "confirm_evidence": True}).json()
        path = "/api/v1/projects/" + project["id"]
        def post(action, **values):
            response = client.post(path + "/" + action, headers=owner, json={"revision": project["revision"], **values})
            if response.is_success:
                project.update(response.json())
            return response

        post("target", title="Analyst", description="Required: Power BI, DirectQuery")
        assert post("answers/R2", answer="yes", context="Yes").status_code == 422
        statement = "Used DirectQuery to build a reporting dashboard."
        post("answers/R2", answer="yes", context=statement, confirm_for_project=True)
        assert project["workflow"]["matches"][1]["classification"] == "direct"
        post("generate", mode="targeted")
        suggestions = project["workflow"]["suggestions"]
        new_claim = next(s for s in suggestions if s["change_type"] == "confirmed_statement")
        old_claim = next(s for s in suggestions if s["change_type"] == "clarity")
        edit_path = "suggestions/" + old_claim["id"] + "/edit"
        assert post(edit_path, proposed="Led 100 engineers at Example Inc.").status_code == 422
        assert post(edit_path, proposed=old_claim["original"]).status_code == 200
        post("bulk-accept")
        assert next(s for s in project["workflow"]["suggestions"] if s["id"] == new_claim["id"])["decision"] == "pending"
        post("suggestions/" + new_claim["id"], decision="accepted")
        post("versions")
        assert statement in parse_document(client.get(path + "/versions/1/docx", headers=owner).content)[1]
        post("answers/R2", answer="no")
        assert project["workflow"]["matches"][1]["classification"] == "missing"
        assert not project["workflow"]["suggestions"]


def test_synthetic_profile_library():
    import json
    from pathlib import Path
    from profile_review import review

    cases = json.loads((Path(__file__).parent / "fixtures/profile_cases.json").read_text())
    for case in cases:
        evidence = evidence_for(extract_sections(case["text"]), "source", 1)
        result = review(evidence)
        assert [[r["start"], r["end"]] for r in result["periods"]] == case["periods"], case["name"]
        fields = [r["field"] for r in result["fields"]]
        assert fields.count("employer") == case["employers"]
        assert fields.count("degree") == case["degrees"]


def test_account_erasure_fences_stale_tokens_and_retries_identity(auth, monkeypatch):
    import time
    import accounts
    import httpx
    from sqlalchemy import text
    from storage import database

    subject = str(uuid4())
    owner = auth(subject)
    with TestClient(app) as client:
        master = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Erasure fixture"},
                             content=export_document(SECTIONS, "docx")).json()
        project = client.post("/api/v1/projects", headers=owner, json={"resume_id": master["id"], "version": 1,
                              "name": "Doomed fixture", "confirm_evidence": True}).json()
        role = str(uuid4())
        career = client.post("/api/v1/career-profile/complete", headers=owner, json={
            "revision": 0, "step": 8, "profile": {
                "personal": {"first_name": "Synthetic", "last_name": "Candidate", "contact_email": "work@example.test"},
                "targets": {"roles": [{"id": role, "title": "Analyst"}], "primary_id": role},
                "preferences": {"market": "US"},
            },
        })
        assert career.status_code == 200
        route = "/api/v1/account/delete"
        assert client.post(route, headers=owner, json={"confirmation": "DELETE MY ACCOUNT"}).status_code == 403
        # Only the fresh-password AMR claim is substituted for this provider-bound step.
        app.dependency_overrides[accounts.current_claims] = lambda: {
            "sub": subject, "amr": [{"method": "password", "timestamp": int(time.time())}]}
        try:
            monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "synthetic-admin-key")
            assert client.post(route, json={"confirmation": "incorrect"}).status_code == 422
            assert client.post(route, json={"confirmation": "DELETE MY ACCOUNT"}).status_code == 202
        finally:
            app.dependency_overrides.pop(accounts.current_claims)
        assert client.get("/api/v1/projects/" + project["id"], headers=owner).status_code == 401
        with database().begin() as conn:
            for table in ["resumes", "candidate_profiles", "enhancement_projects", "ai_runs", "career_profiles"]:
                assert conn.execute(text(f"SELECT count(*) FROM {table} WHERE owner=:owner"), {"owner": subject}).scalar_one() == 0
            assert conn.execute(text("SELECT count(*) FROM career_profile_revisions WHERE profile_id=:id"),
                                {"id": career.json()["id"]}).scalar_one() == 0
        monkeypatch.setattr(accounts.httpx, "delete", lambda *args, **kwargs: httpx.Response(503))
        assert accounts.erase_pending()
        with database().begin() as conn:
            conn.execute(text("UPDATE account_erasures SET retry_at=now() WHERE pending_subject=:subject"), {"subject": subject})
        monkeypatch.setattr(accounts.httpx, "delete", lambda *args, **kwargs: httpx.Response(200))
        assert accounts.erase_pending()


def test_project_provider_rejects_unsupported_outputs_and_records_tokens(monkeypatch, auth):
    import rewrite_jobs
    from project_jobs import claim, execute
    from sqlalchemy import text
    from storage import database

    owner = auth("rewrite-" + str(uuid4()))
    with TestClient(app) as client:
        master = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Example"},
                             content=export_document(SECTIONS, "docx")).json()
        project = client.post("/api/v1/projects", headers=owner, json={"name": "AI fixture", "resume_id": master["id"],
                              "version": 1, "confirm_evidence": True}).json()
        path = "/api/v1/projects/" + project["id"]
        client.post(path + "/target", headers=owner, json={"revision": 1, "description": "Power BI", "title": "Analyst"})
        ready = client.post(path + "/generate", headers=owner, json={"revision": 2}).json()
        suggestion = ready["workflow"]["suggestions"][0]
        url = path + "/jobs/regenerate/" + suggestion["id"]
        monkeypatch.setenv("ENABLE_PAID_AI", "false")
        assert client.post(url, json={"revision": 3}, headers=owner).status_code == 503
        monkeypatch.setenv("ENABLE_PAID_AI", "true")
        monkeypatch.setenv("OPENAI_MODEL", "fixture-model")
        monkeypatch.setenv("OPENAI_API_KEY", "test-double")
        def choose(key, model, source, evidence_id, options, requirements):
            return rewrite_jobs.RewriteChoice(proposed="Earned 3 AWS certifications.", evidence_id=evidence_id), 23, 8
        monkeypatch.setattr(rewrite_jobs, "choose_wording", choose)
        job = client.post(url, headers=owner, json={"revision": 3}).json()
        execute(claim())
        record = client.get(path + "/jobs", headers=owner).json()[0]
        assert record["id"] == job["id"] and record["status"] == "failed" and record["attempts"] == 1
        assert client.get(path, headers=owner).json()["revision"] == 3
        with database().begin() as conn:
            usage = conn.execute(text("SELECT input_tokens,output_tokens,status FROM ai_runs WHERE id=:id"),
                                 {"id": job["id"]}).one()
            assert usage == (23, 8, "failed")


def test_professional_wording_retains_quantities_and_tool_identity():
    from tailoring import polish, organized_skills

    assert polish("Performed analysis of 14 SQL Server reports on a daily basis.") == "Analyzed 14 SQL Server reports daily."
    assert organized_skills("Python; Microsoft Power BI; Power BI", {"Power BI"}) == "Power BI\nPython"
    assert organized_skills("Python; no AWS experience", {"AWS"}) is None


def test_jd_lists_preserve_context_and_compound_qualifications():
    rows = extract_requirements("Minimum qualifications:\n1. SQL, Python\n"
                                "2) Required experience leading 6 projects\n"
                                "Nice-to-haves:\n– Terraform\n"
                                "What you'll do：\n▪ Track delivery risks")
    assert [(row["id"], row["priority"], row["phrase"]) for row in rows] == [
        ("R1", "required", "SQL"),
        ("R2", "required", "Python"),
        ("R3", "required", "Required experience leading 6 projects"),
        ("R4", "preferred", "Terraform"),
        ("R5", "responsibilities", "Track delivery risks"),
    ]


def test_rewrites_use_exact_line_positions_and_preserve_employer_labels():
    sections = [{"heading": "Employment History", "text":
                 "Employer: In Order To Analytics\r\nI developed SQL reports in order to review 8 cases."
                 "\u2028Using SQL, I tracked 9 milestones.\n"}]
    evidence = evidence_for(sections, "resume", 3)
    assert [line["id"] for line in evidence] == [f"resume:v3:s1:l{i}" for i in (1, 2, 3)]
    profile = {"sections": sections, "evidence": evidence}
    rows = match_requirements(extract_requirements("Required: SQL"), evidence)
    changes = propose("position-fixture", profile, rows, "targeted")
    bullets = [change for change in changes if change["change_type"] == "clarity"]
    assert [change["target_id"] for change in bullets] == ["resume:v3:s1:l2", "resume:v3:s1:l3"]
    accepted = [{**change, "decision": "accepted"} for change in bullets]
    assert render_sections(profile, accepted)[0]["text"] == (
        "Employer: In Order To Analytics\r\nDeveloped SQL reports to review 8 cases."
        "\u2028Tracked 9 milestones using SQL.\n"
    )
    assert all(change["target_id"] != "resume:v3:s1:l1"
               for change in propose("position-fixture", profile, rows, "conservative"))
