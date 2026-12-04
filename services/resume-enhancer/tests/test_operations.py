import hashlib
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from documents import export_document
from main import app
from operations import browser_origins
from storage_inventory import inventory
from test_resume_api import auth


def test_probes_origins_and_private_manifest(auth):
    client = TestClient(app)
    assert client.get("/healthz").json() == {"status":"ok"}
    assert client.get("/readyz").json() == {"status":"ready"}
    unauth = client.get("/api/v1/dashboard")
    assert unauth.status_code == 401 and unauth.headers["cache-control"] == "private, no-store"
    assert unauth.headers["x-request-id"]
    assert browser_origins("") == []
    assert browser_origins("https://example.test,http://localhost:3000") == ["https://example.test","http://localhost:3000"]
    for value in ("*", "http://example.test", "https://user@example.test", "https://example.test/path"):
        with pytest.raises(ValueError):
            browser_origins(value)
    binary = export_document([{"heading":"Skills","text":"SQL"}],"docx")
    record = client.post("/api/v1/resumes", content=binary,
                         headers={**auth(str(uuid4())), "X-Resume-Title":"Private title"}).json()
    target = next(i for i in inventory(2) if i["key"] == "originals/"+record["id"])
    assert set(target) == {"key","content_type","size","sha256"}
    assert target["sha256"] == hashlib.sha256(binary).hexdigest() and target["size"] == len(binary)



def test_headings_only_upload_cannot_create_an_empty_version(auth):
    response = TestClient(app).post("/api/v1/resumes",headers={**auth(str(uuid4())), "X-Resume-Title":"Empty"},
        content=export_document([{"heading":"Skills","text":""}],"docx"))
    assert response.status_code == 422


@pytest.mark.parametrize("public,content,valid", [(False,b"original",True),(True,b"original",False),
                                                 (False,b"modified",False),(False,b"",False)])
def test_private_copy_verifier(public,content,valid):
    import httpx
    from storage_inventory import verify_copy
    records = [{"key":"originals/sample","size":8,"sha256":hashlib.sha256(b"original").hexdigest()}]
    def handle(request):
        assert request.method == "GET"
        if request.url.path == "/storage/v1/bucket/staging":
            return httpx.Response(200,json={"public":public})
        assert request.url.path == "/storage/v1/object/authenticated/staging/originals/sample"
        return httpx.Response(200,content=content)
    with httpx.Client(base_url="https://sample.example.test/storage/v1/",transport=httpx.MockTransport(handle)) as client:
        if valid:
            assert verify_copy(client,"staging",records) == 1
        else:
            with pytest.raises(ValueError):
                verify_copy(client,"staging",records)


def test_hosted_readiness_requires_identity(monkeypatch):
    monkeypatch.setenv("APP_ENV","staging")
    monkeypatch.delenv("AUTH_ISSUER", raising=False)
    assert TestClient(app).get("/readyz").status_code == 503
    monkeypatch.setenv("AUTH_ISSUER","https://synthetic.example.test/auth/v1")
    assert TestClient(app).get("/readyz").status_code == 200
