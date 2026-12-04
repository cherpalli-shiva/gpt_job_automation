import json
import os
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import text

from documents import export_document, parse_document
from main import app
from storage import database
from test_resume_api import auth, pytestmark


def test_saved_version_contract(auth):
    """Capture only synthetic requests and actual responses, never auth headers or bytes."""
    client = TestClient(app)
    owner = auth(str(uuid4()))
    other = auth(str(uuid4()))
    exchanges = []

    def exchange(method, path, status, *, body=None, upload=None, headers=owner, download=False):
        response = client.request(method, path, headers=headers, json=body, content=upload)
        assert response.status_code == status, response.text
        if download:
            data = {
                "content_type": response.headers["content-type"],
                "content_disposition": response.headers["content-disposition"],
                "round_trip_text": parse_document(response.content)[1],
            }
        elif status == 204:
            data = None
        else:
            data = response.json()
        exchanges.append({"method": method, "path": path, "request": body, "status": status, "response": data})
        return data

    sections = [{"heading": "Experience", "text": "Using Excel, I tracked 9 milestones."}]
    for kind in ("docx", "pdf"):
        expected_media = ("application/pdf" if kind == "pdf"
                          else "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
        resume = exchange("POST", "/api/v1/resumes", 201, upload=export_document(sections, kind),
                          headers={**owner, "X-Resume-Title": f"Synthetic {kind}", "Content-Type": expected_media})
        exchanges[-1]["request"] = {"body": f"raw {kind.upper()} bytes", "x-resume-title": f"Synthetic {kind}"}
        assert resume["version"]["sections"] == sections

    project = client.post("/api/v1/projects", headers=owner, json={
        "name": "Synthetic coordinator", "resume_id": resume["id"], "version": 1, "confirm_evidence": True,
    })
    assert project.status_code == 201
    root = f"/api/v1/projects/{project.json()['id']}"
    exchange("GET", root + "/report", 409)
    assert isinstance(exchange("POST", root + "/target", 422, body={"revision": 1})["detail"], str)
    target = client.post(root + "/target", headers=owner, json={
        "revision": 1, "title": "Project Coordinator", "company": "Example Studio", "description": "Required: Excel",
    })
    assert target.status_code == 200
    generation = client.post(root + "/generate", headers=owner, json={"revision": 2})
    assert generation.status_code == 200
    suggestion = generation.json()["workflow"]["suggestions"][0]
    decision = client.post(root + "/suggestions/" + suggestion["id"], headers=owner,
                           json={"revision": 3, "decision": "accepted"})
    assert decision.status_code == 200
    saved = client.post(root + "/versions", headers=owner, json={"revision": 4})
    assert saved.status_code == 201
    version = root + "/versions/1"
    assert exchange("GET", root + "/versions", 200)[0]["number"] == 1
    detail = exchange("GET", version, 200)
    assert detail["target"] == {"title": "Project Coordinator", "company": "Example Studio"}
    assert detail["source"]["resume_id"] == resume["id"]
    for kind, media in (("pdf", "application/pdf"),
                        ("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")):
        binary = exchange("GET", version + "/" + kind, 200, download=True)
        assert binary["content_type"] == media
        assert f'"tailored-v1.{kind}"' in binary["content_disposition"]
        assert "Tracked 9 milestones using Excel." in binary["round_trip_text"]
    exchange("GET", version, 401, headers={})
    exchange("GET", version, 404, headers=other)
    exchanges[-1]["actor"] = "different owner"

    # Migration 0009 added a nullable report. A legacy save keeps its exports and provenance.
    with database().begin() as conn:
        conn.execute(text("UPDATE project_versions SET report=NULL WHERE project_id=:id AND number=1"),
                     {"id": project.json()["id"]})
    exchange("GET", version + "/report", 409)
    assert client.get(version, headers=owner).json() == detail
    assert client.get(version + "/pdf", headers=owner).status_code == 200

    exchange("DELETE", "/api/v1/resumes/" + resume["id"], 204)
    deleted_source = exchange("GET", version, 200)
    assert deleted_source == {**detail, "source": {**detail["source"], "resume_id": None}}

    if path := os.getenv("CAPTURE_SAVED_VERSION_EXAMPLE"):
        Path(path).write_text(json.dumps({
            "fixture": "Synthetic signed identity and PostgreSQL; deterministic generation; no model calls.",
            "exchanges": exchanges,
        }, indent=2) + "\n", encoding="utf-8")
