from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from fastapi.testclient import TestClient

from documents import export_document
from main import app
import project_jobs
from test_resume_api import auth, pytestmark


def test_terminal_retry_is_owner_scoped_bounded_and_replay_safe(auth, monkeypatch):
    owner, outsider = auth(str(uuid4())), auth(str(uuid4()))
    with TestClient(app) as client:
        resume = client.post("/api/v1/resumes", headers={**owner, "X-Resume-Title": "Queue fixture"},
                             content=export_document([{"heading": "Skills", "text": "SQL"}], "docx"))
        assert resume.status_code == 201
        project = client.post("/api/v1/projects", headers=owner, json={
            "name": "Analyst", "resume_id": resume.json()["id"], "version": 1, "confirm_evidence": True,
        })
        assert project.status_code == 201
        root = "/api/v1/projects/" + project.json()["id"]
        target = client.post(root + "/target", headers=owner, json={
            "revision": 1, "title": "Analyst", "description": "Required: SQL",
        })
        revision = target.json()["revision"]
        queue = root + "/jobs"
        with monkeypatch.context() as disabled:
            disabled.setenv("APPLYRIX_PROJECT_JOBS_ENABLED", "false")
            refused = client.post(queue, headers=owner, json={"revision": revision})
            assert refused.status_code == 503
            assert "worker is disabled" in refused.json()["detail"]
            assert client.get(queue, headers=owner).json() == []
        job = client.post(queue, headers=owner, json={"revision": revision}).json()
        path = queue + "/" + job["id"]
        retry_url = path + "/retry"
        assert client.post(retry_url, headers=owner).status_code == 409
        assert client.post(retry_url, headers=outsider).status_code == 404
        assert client.post(path + "/cancel", headers=owner).json()["status"] == "cancelled"
        stale = client.post(queue, headers=owner, json={"revision": revision, "mode": "deep"}).json()
        stale_path = queue + "/" + stale["id"]
        assert client.post(stale_path + "/cancel", headers=owner).status_code == 200

        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(lambda _: client.post(retry_url, headers=owner), range(2)))
        assert all(response.status_code == 202 for response in responses)
        assert responses[0].json() == responses[1].json()
        assert responses[0].json()["id"] == job["id"]
        assert responses[0].json()["retried"] is True

        def failed_generation(*args):
            raise RuntimeError("Synthetic generation failure")
        with monkeypatch.context() as patched:
            patched.setattr(project_jobs, "generate_locked", failed_generation)
            first_attempt = project_jobs.claim()
            assert str(first_attempt["id"]) == job["id"]
            project_jobs.execute(first_attempt)
            pending = client.get(path, headers=owner).json()
            assert pending["status"] == "pending" and pending["error"]
        recovered = project_jobs.claim()
        assert str(recovered["id"]) == job["id"] and recovered["attempts"] == 2
        project_jobs.execute(recovered)
        completed = client.get(path, headers=owner).json()
        assert completed["status"] == "completed" and completed["error"] is None
        assert client.post(retry_url, headers=owner).json() == completed
        assert client.post(stale_path + "/retry", headers=owner).status_code == 409
        assert client.get(root, headers=owner).json()["revision"] == revision + 1
