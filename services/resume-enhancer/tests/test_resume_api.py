import os
import time
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

import security
from documents import export_document
from main import app

pytestmark = pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="Requires migrated integration PostgreSQL")


@pytest.fixture
def auth(monkeypatch):
    issuer = "https://identity.example.test/auth/v1"
    private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    key = SimpleNamespace(key=private.public_key())
    monkeypatch.setenv("AUTH_ISSUER", issuer)
    monkeypatch.setattr(security, "key_client", lambda _: SimpleNamespace(get_signing_key_from_jwt=lambda _: key))

    def headers(subject, *, expired=False, admin=False, email=None):
        now = int(time.time())
        access_token = jwt.encode({
            "iss": issuer, "aud": "authenticated", "sub": subject,
            "iat": now - 60, "exp": now - 1 if expired else now + 60,
            "email": email,
            "app_metadata": {"platform_role": "administrator"} if admin else {},
            "user_metadata": {"platform_role": "administrator"},
        }, private, algorithm="RS256")
        return {"Authorization": f"Bearer {access_token}"}

    return headers


def test_resume_lifecycle_and_tenant_isolation(auth):
    route = "/api/v1/resumes"
    owner = auth("integration-owner")
    other = auth("other-account")
    original = export_document([{"heading": "Skills", "text": "Python and SQL"}], "docx")
    with TestClient(app) as client:
        assert client.get(route).status_code == 401
        assert client.get(route, headers=auth("integration-owner", expired=True)).status_code == 401
        assert client.post(route, headers={**owner, "X-Resume-Title": "Fixture"}, content=b"bad document").status_code == 422
        created = client.post(route, headers={**owner, "X-Resume-Title": "Fixture"}, content=original)
        assert created.status_code == 201, created.text
        item = f"{route}/{created.json()['id']}"
        try:
            assert client.get(route, headers=other).json() == []
            assert client.get(item, headers=other).status_code == 404
            assert client.get(f"{item}/original", headers=other).status_code == 404
            assert client.get(f"{item}/versions", headers=other).status_code == 404
            assert client.get(f"{item}/versions/1/export/pdf", headers=other).status_code == 404
            assert client.delete(item, headers=other).status_code == 404

            description = {"title": "Analyst", "description": "SQL required.", "requirements": [
                {"phrase": "SQL", "priority": "required"},
                {"phrase": "Kubernetes", "priority": "preferred"},
            ]}
            assert client.post(f"{item}/job-description", headers=other, json=description).status_code == 404
            assert client.post(f"{item}/job-description", headers=owner, json=description).status_code == 200
            assert client.get(f"{item}/job-description", headers=owner).json()["title"] == "Analyst"
            analysis = client.get(f"{item}/analysis?version=1", headers=owner).json()
            assert analysis["required_alignment"] == 100
            assert analysis["preferred_alignment"] == 0
            assert analysis["matches"][0]["evidence"]["text"] == "Python and SQL"

            patch = {"base_version": 1, "sections": [{"heading": "Skills", "text": "SQL and Python"}]}
            assert client.post(f"{item}/versions", headers=other, json=patch).status_code == 404
            from concurrent.futures import ThreadPoolExecutor

            with ThreadPoolExecutor(max_workers=2) as pool:
                results = list(pool.map(
                    lambda _: client.post(f"{item}/versions", headers=owner, json=patch), range(2)
                ))
            assert sorted(response.status_code for response in results) == [201, 409]
            saved = next(response for response in results if response.status_code == 201)
            assert saved.status_code == 201, saved.text
            assert saved.json()["number"] == 2
            assert client.post(f"{item}/versions", headers=owner, json=patch).status_code == 409
            assert client.get(f"{item}/original", headers=owner).content == original
            assert client.get(f"{item}/versions/2/export/pdf", headers=owner).content.startswith(b"%PDF-")
            assert client.get(f"{item}/versions/2/export/docx", headers=owner).content.startswith(b"PK")
            restored = client.post(f"{item}/restore", headers=owner, json={"base_version": 2, "target_version": 1})
            assert restored.status_code == 201
            assert restored.json()["number"] == 3
            assert restored.json()["sections"] == created.json()["version"]["sections"]
            assert [v["number"] for v in client.get(f"{item}/versions", headers=owner).json()] == [3, 2, 1]
        finally:
            assert client.delete(item, headers=owner).status_code == 204
        assert client.get(item, headers=owner).status_code == 404


def test_admin_metrics_require_server_controlled_role(auth):
    with TestClient(app) as client:
        endpoint = "/api/v1/admin/metrics"
        assert client.get(endpoint, headers=auth("customer")).status_code == 403
        response = client.get(endpoint, headers=auth("administrator", admin=True))
        assert response.status_code == 200
        assert set(response.json()) == {
            "documents", "original_bytes", "runs", "failed_runs", "input_tokens", "output_tokens",
        }


def test_ai_provider_boundary_records_success_and_failure(auth, monkeypatch):
    import httpx

    from enhancement import OpenAIRanking, Ranking
    from resume_api import database
    from sqlalchemy import text

    monkeypatch.setenv("ENABLE_PAID_AI", "true")
    monkeypatch.setenv("OPENAI_MODEL", "test-model")
    monkeypatch.setenv("OPENAI_API_KEY", "synthetic-key")
    owner_id = "integration-ai-" + os.urandom(6).hex()
    owner = auth(owner_id)
    original = export_document([{"heading": "Skills", "text": "Python\nSQL"}], "docx")

    def rank(self, lines, requirements):
        assert lines == ["Python", "SQL"]
        assert requirements == ["SQL"]
        return Ranking([1, 0], 12, 4)

    def unavailable(self, lines, requirements):
        raise httpx.ConnectError("fixture provider unavailable")

    with TestClient(app) as client:
        created = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Fixture"}, content=original)
        assert created.status_code == 201
        path = "/api/v1/resumes/" + created.json()["id"]
        try:
            target = {"title": "Analyst", "description": "SQL reporting.", "requirements": [
                {"phrase": "SQL", "priority": "required"},
            ]}
            assert client.post(path + "/job-description", headers=owner, json=target).status_code == 200
            body = {"version": 1, "section": 0}
            monkeypatch.setattr(OpenAIRanking, "rank", rank)
            suggested = client.post(path + "/enhance", headers=owner, json=body)
            assert suggested.status_code == 200
            assert suggested.json()["proposed_text"] == "SQL\nPython"
            assert suggested.json()["requires_confirmation"] is True
            assert client.get(path, headers=owner).json()["version"]["number"] == 1
            monkeypatch.setattr(OpenAIRanking, "rank", unavailable)
            assert client.post(path + "/enhance", headers=owner, json=body).status_code == 502
            with database().begin() as connection:
                rows = connection.execute(text(
                    "SELECT status, input_tokens FROM ai_runs WHERE owner=:owner ORDER BY started_at"
                ), {"owner": owner_id}).all()
                assert rows == [("succeeded", 12), ("failed", None)]
        finally:
            client.delete(path, headers=owner)
            with database().begin() as connection:
                connection.execute(text("DELETE FROM ai_runs WHERE owner=:owner"), {"owner": owner_id})
