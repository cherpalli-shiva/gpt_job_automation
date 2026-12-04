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
