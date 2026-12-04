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
    assert final["final"]["categories"]["summary"]["points"] == 0
    assert final["proposed"]["categories"]["summary"]["points"] > 0
    assert final["final"]["total"] == final["original"]["total"]
    post(root+"/versions", {"revision":5}, 201)
    snapshot = client.get(root+"/versions/1/report",headers=own).json()
    assert snapshot["final"] == final["final"]
    post(root+"/target", {"revision":6, "title":"Different role","description":case["missing"]})
    assert client.get(root+"/versions/1/report",headers=own).json() == snapshot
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


def test_scoring_requires_confirmed_evidence_and_ignores_repetition():
    from scoring import score_document
    req = [{"id":"1","phrase":"Python","priority":"required"},{"id":"2","phrase":"AWS","priority":"required"}]
    def score(text):
        return score_document([{"heading":"Skills","text":text}], req, req, {"Python"})
    assert score("Python") == score("Python\nPython\nAWS")
    assert score("AWS")["categories"]["skills"]["points"] == 0
