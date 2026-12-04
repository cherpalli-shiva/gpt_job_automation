import json
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from documents import export_document, parse_document
from main import app
from scoring import WEIGHTS
from test_resume_api import auth

CASES = json.loads((Path(__file__).parent / "fixtures/career_pairs.json").read_text())


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["role"])
def test_role_journey_against_postgres(auth, case):
    client = TestClient(app)
    own = auth(str(uuid4()))
    other = auth(str(uuid4()))
    tool, verb, task = case["tool"], case["verb"], case["task"]
    bullet = f"Using {tool}, I {verb} {task}."
    expected = f"{verb.capitalize()} {task} using {tool}."
    sections = [
        {"heading": "Experience", "text": "Employer: Sample Cooperative\n2021–2024\n" + bullet},
        {"heading": "Skills", "text": "\n".join(dict.fromkeys([tool, case["other"]]))},
        {"heading": "Projects", "text": f"I developed {tool} guidance in order to share reviewed procedures."},
        {"heading": "Education", "text": "Degree: Example degree"},
    ]
    fmt = "pdf" if CASES.index(case) % 2 else "docx"
    data = export_document(sections, fmt)
    def post(url, payload, status=200):
        result = client.post(url, json=payload, headers=own)
        assert result.status_code == status, result.text
        return result.json()

    master = client.post("/api/v1/resumes", headers={**own, "X-Resume-Title": case["role"]}, content=data)
    assert master.status_code == 201, master.text
    resume = master.json()
    assert resume["version"]["sections"] == sections
    project = post("/api/v1/projects", {"resume_id": resume["id"], "version": 1, "confirm_evidence": True,
                                        "name": case["role"]}, 201)
    root = "/api/v1/projects/" + project["id"]
    source = {"profile_id": project["profile_id"], "resume_id": resume["id"], "resume_version": 1}
    assert client.get(root, headers=own).json()["profile"]["source"] == source
    assert client.get(root+"/report",headers=own).status_code == 409
    jd = ("Required: " + case.get("alias", tool) + ", " + case["related"] +
          "\nPreferred: " + case["missing"] + "\nResponsibilities: " + verb + " " + task)
    targeted = post(root+"/target", {"revision": 1, "title": case["role"], "description": jd})
    matches = targeted["workflow"]["matches"]
    assert [r["classification"] for r in matches] == ["direct","transferable","missing","direct"]
    assert [r["priority"] for r in matches] == ["required","required","preferred","responsibilities"]
    ready = post(root+"/generate", {"revision": 2})
    report = client.get(root+"/report", headers=own).json()
    assert report["original"] == report["final"]
    assert report["changed_bullets"] == {"proposed": 2, "approved": 0}
    for snapshot in ["original","proposed","final"]:
        scores = report[snapshot]
        assert sum(x["points"] for x in scores["categories"].values()) == scores["total"]
        assert {k:v["maximum"] for k,v in scores["categories"].items()} == WEIGHTS
        assert case["missing"] not in scores["present_skills"]
        assert case["related"] not in scores["present_skills"]
    assert report["employers"][0]["employer"] == "Sample Cooperative"
    assert len(report["original"]["responsibility_hits"]) == 1
    assert set(report["missing_skills"]) == {case["related"],case["missing"]}
    changes = ready["workflow"]["suggestions"]
    experience = next(s for s in changes if s["original"] == bullet)
    assert any(s["section"] == "Projects" and s["original"] != s["proposed"] for s in changes)
    summary = next(s for s in changes if s["section"]=="Summary")
    assert experience["proposed"] == expected and experience["evidence_ids"]
    bad = client.post(root+"/suggestions/"+experience["id"]+"/edit", headers=own,
                      json={"revision":3, "proposed":expected+" Managed 150 Kubernetes nodes."})
    assert bad.status_code == 422
    post(root+"/suggestions/"+experience["id"], {"revision":3, "decision":"accepted"})
    post(root+"/suggestions/"+summary["id"], {"revision":4, "decision":"rejected"})
    final = client.get(root+"/report",headers=own).json()
    assert final["changed_bullets"] == {"proposed": 2, "approved": 1}
    assert final["final"]["categories"]["summary"]["points"] == 0
    assert final["proposed"]["categories"]["summary"]["points"] > 0
    assert final["final"]["total"] == final["original"]["total"]
    post(root+"/versions", {"revision":5}, 201)
    assert client.get(root+"/versions",headers=own).json()[0]["number"] == 1
    saved = client.get(root+"/versions/1",headers=own).json()
    assert saved["project_id"] == project["id"] and saved["number"] == 1
    assert saved["sections"] == final["sections"]["final"]
    assert saved["source"] == source
    assert saved["target"] == {"title": case["role"], "company": ""}
    assert client.get(root+"/versions/1",headers=other).status_code == 404
    snapshot = client.get(root+"/versions/1/report",headers=own).json()
    assert snapshot["final"] == final["final"]
    assert snapshot["changed_bullets"] == final["changed_bullets"]
    post(root+"/target", {"revision":6, "title":"Different role","description":case["missing"]})
    assert client.get(root+"/versions/1/report",headers=own).json() == snapshot
    assert client.get(root+"/versions/1",headers=own).json() == saved
    for kind in ["pdf","docx"]:
        download = client.get(root+"/versions/1/"+kind,headers=own)
        assert download.status_code == 200
        plain = parse_document(download.content)[1]
        assert expected in plain and "Technical focus:" not in plain
    assert client.get(root+"/report",headers=other).status_code == 404
    assert client.get(root+"/versions/1/report",headers=other).status_code == 404
    assert client.get("/api/v1/dashboard",headers=other).json()["resumes"] == 0
    assert client.get("/api/v1/usage",headers=own).json()["credit_balance"] is None
    assert client.get("/api/v1/resumes/"+resume["id"]+"/original",headers=own).content == data
    assert client.delete("/api/v1/resumes/"+resume["id"], headers=own).status_code == 204
    assert client.get(root+"/versions/1", headers=own).json() == {
        **saved, "source": {**source, "resume_id": None},
    }
    assert client.get(root+"/versions/1/report", headers=own).json() == snapshot


def test_scoring_requires_confirmed_evidence_and_ignores_repetition():
    from scoring import score_document
    req = [{"id":"1","phrase":"Python","priority":"required"},{"id":"2","phrase":"AWS","priority":"required"}]
    def score(text):
        return score_document([{"heading":"Skills","text":text}], req, req, {"Python"})
    assert score("Python") == score("Python\nPython\nAWS")
    assert score("AWS")["categories"]["skills"]["points"] == 0


def test_unstructured_job_and_multiple_employers_do_not_promote_aspirations():
    from scoring import employer_analysis
    from tailoring import evidence_for, extract_requirements, match_requirements
    requirements = extract_requirements("""Minimum qualifications:
    • Proficiency in SQL Server and Excel
    Nice to have:
    - Kubernetes
    What you will do:
    Validate weekly invoices
    About the role:
    Finance operations""")
    sections = [{"heading":"Experience","text":"Employer: Kubernetes\nValidated 12 monthly invoices with Excel.\n"
                 "Employer: Example Finance\nI would like to learn Kubernetes.\nUsed SQL Server."}]
    evidence = evidence_for(sections,"fixture",1)
    rows = match_requirements(requirements,evidence)
    assert [(r["phrase"],r["classification"]) for r in rows[:3]] == [
        ("SQL Server","direct"),("Excel","direct"),("Kubernetes","requires confirmation")]
    assert rows[3]["priority"] == "responsibilities" and rows[4]["priority"] == "context"
    groups = employer_analysis(evidence,rows)
    assert [g["direct_requirement_ids"] for g in groups] == [["R2"],["R1"]]


def test_target_wording_normalizes_only_an_evidenced_alias():
    from tailoring import evidence_for, extract_requirements, match_requirements, propose, render_sections
    source = [{"heading":"Experience","text":"Worked on Postgres queries for 12 reports."}]
    profile = {"sections":source,"evidence":evidence_for(source,"sample",1)}
    def generate(target):
        return propose("sample",profile,match_requirements(extract_requirements(target),profile["evidence"]),"targeted")
    suggestion = generate("PostgreSQL")[0]
    assert suggestion["proposed"] == "Contributed to PostgreSQL queries for 12 reports."
    suggestion["decision"] = "accepted"
    assert render_sections(profile,[suggestion])[0]["text"] == suggestion["proposed"]
    assert generate("SQL Server") == []


def test_worker_applies_verified_model_wording_as_pending(auth, monkeypatch):
    import httpx
    from project_jobs import claim, execute
    from storage import database
    from sqlalchemy import text
    owner = str(uuid4())
    head = auth(owner)
    client = TestClient(app)
    source = [{"heading":"Experience","text":"Using Excel, I tracked 9 milestones."}]
    master = client.post("/api/v1/resumes",headers={**head,"X-Resume-Title":"Source"},
                         content=export_document(source,"docx")).json()
    project = client.post("/api/v1/projects",headers=head,json={"name":"PM","confirm_evidence":True,
                          "resume_id":master["id"],"version":1}).json()
    root = "/api/v1/projects/"+project["id"]
    client.post(root+"/target",headers=head,json={"revision":1,"title":"Coordinator","description":"Required: Excel"})
    suggestion = client.post(root+"/generate",headers=head,json={"revision":2}).json()["workflow"]["suggestions"][0]
    provider_calls = []
    def send(url, **kwargs):
        import json
        provider_calls.append(url)
        output = {"proposed":"Tracked 9 milestones using Excel.","evidence_id":suggestion["target_id"]}
        return httpx.Response(200,request=httpx.Request("POST",url),json={
            "usage":{"prompt_tokens":80,"completion_tokens":20},
            "choices":[{"message":{"content":json.dumps(output)}}]})
    monkeypatch.setenv("ENABLE_PAID_AI","true")
    monkeypatch.setenv("OPENAI_API_KEY","fixture")
    monkeypatch.setenv("OPENAI_MODEL","fixture")
    monkeypatch.setattr("ai_transport.httpx.post",send)
    regenerate = root+"/jobs/regenerate/"+suggestion["id"]
    job = client.post(regenerate,headers=head,json={"revision":3}).json()
    assert client.post(regenerate,headers=head,json={"revision":3}).json()["id"] == job["id"]
    execute(claim())
    assert client.get(root+"/jobs/"+job["id"],headers=head).json()["status"] == "completed"
    assert client.get(root+"/jobs/"+job["id"],headers=auth(str(uuid4()))).status_code == 404
    report = client.get(root+"/report",headers=head).json()
    assert report["changes"][0]["proposed"] == "Tracked 9 milestones using Excel."
    assert report["changes"][0]["decision"] == "pending" and report["sections"]["final"] == source
    assert len(provider_calls) == 1
    assert client.post(regenerate, headers=head, json={"revision": 2}).status_code == 409
    assert client.post(regenerate, headers=auth(str(uuid4())), json={"revision": 3}).status_code == 404
    monkeypatch.setenv("ENABLE_PAID_AI", "false")
    replay = client.post(regenerate, headers=head, json={"revision": 3})
    assert replay.status_code == 202
    assert replay.json()["id"] == job["id"] and replay.json()["status"] == "completed"
    assert claim() is None
    with database().begin() as conn:
        assert conn.execute(text("SELECT input_tokens,output_tokens,status FROM ai_runs WHERE id=:id"),
                            {"id":job["id"]}).one() == (80,20,"succeeded")
