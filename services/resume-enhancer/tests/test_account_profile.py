from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import text

from main import app
from storage import database
from test_resume_api import auth, pytestmark


def test_account_profile_is_owner_bound_and_idempotent(auth):
    owner = str(uuid4())
    route = "/api/v1/account/profile"
    with TestClient(app) as client:
        assert client.post(route).status_code == 401
        assert client.post(route, headers=auth(owner, expired=True)).status_code == 401
        token = auth(owner)
        with ThreadPoolExecutor(max_workers=2) as executor:
            one, two = list(executor.map(lambda _: client.post(route, headers=token, json={"owner": "other"}), range(2)))
        assert one.status_code == two.status_code == 200
        assert one.json() == two.json()
        assert one.json()["status"] == "active"
        assert one.json()["entitlements"] == ["resume-enhancer"]
        assert one.headers["cache-control"] == "private, no-store"
        with database().connect() as conn:
            assert conn.execute(text("SELECT count(*) FROM account_profiles WHERE owner=:owner"),
                                {"owner": owner}).scalar_one() == 1
