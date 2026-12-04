import json
import time
from uuid import uuid4

import jwt
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from jwt.algorithms import ECAlgorithm

import security
from main import app
from test_resume_api import pytestmark


def test_supabase_es256_owner_verification_with_jwks(monkeypatch):
    issuer = "https://supabase-fixture.example.test/auth/v1"
    signing_key = ec.generate_private_key(ec.SECP256R1())
    public = json.loads(ECAlgorithm.to_jwk(signing_key.public_key()))
    public.update(kid="local-es256", alg="ES256", use="sig")
    monkeypatch.setenv("AUTH_ISSUER", issuer)
    monkeypatch.setenv("AUTH_AUDIENCE", "authenticated")

    def fetch_jwks(client):
        assert client.uri == issuer + "/.well-known/jwks.json"
        return {"keys": [public]}
    monkeypatch.setattr(jwt.PyJWKClient, "fetch_data", fetch_jwks)
    now = int(time.time())
    claims = {"sub": str(uuid4()), "iss": issuer, "aud": "authenticated", "iat": now, "exp": now + 60}

    with TestClient(app) as client:
        for overrides, status in [({}, 200), ({"aud": "anon"}, 401),
                                  ({"iss": "https://wrong.example.test/auth/v1"}, 401), ({"exp": now - 1}, 401)]:
            token = jwt.encode({**claims, **overrides}, signing_key, algorithm="ES256", headers={"kid": public["kid"]})
            response = client.get("/api/v1/resumes", headers={"Authorization": f"Bearer {token}"})
            assert response.status_code == status
            if status == 200:
                assert response.json() == []
