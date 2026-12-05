"""Loopback-only test server with a synthetic identity and isolated API data."""

import base64
import hashlib
import json
import os
import time
from types import SimpleNamespace
from uuid import uuid4
from urllib.parse import urlencode

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import HTTPException
from fastapi.responses import RedirectResponse
from jwt.algorithms import RSAAlgorithm

import security
from enhancement import OpenAIRanking, Ranking
from main import app

if os.getenv("APPLYRIX_TEST_IDENTITY") != "1":
    raise RuntimeError("This module is only for the isolated browser integration test.")

private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
public = private.public_key()
kid = "playwright-test-key"
issuer = "https://identity.playwright.test/auth/v1"
jwks = {**json.loads(RSAAlgorithm.to_jwk(public)), "kid": kid, "alg": "RS256", "use": "sig"}
user = {
    "id": "playwright-customer",
    "aud": "authenticated",
    "role": "authenticated",
    "email": "fixture@example.test",
    "app_metadata": {},
    "user_metadata": {},
    "created_at": "2026-01-01T00:00:00Z",
}
os.environ["AUTH_ISSUER"] = issuer
os.environ["ENABLE_PAID_AI"] = "true"
os.environ["OPENAI_API_KEY"] = "fixture-key"
os.environ["OPENAI_MODEL"] = "fixture-model"
security.key_client = lambda _: SimpleNamespace(get_signing_key_from_jwt=lambda _: SimpleNamespace(key=public))
OpenAIRanking.rank = lambda self, lines, requirements: Ranking(list(reversed(range(len(lines)))), 12, 4)


codes = {}


@app.get("/auth/v1/authorize")
def mock_google(provider: str, scopes: str, redirect_to: str, code_challenge: str, code_challenge_method: str):
    if (provider != "google" or set(scopes.split()) != {"openid", "email", "profile"}
            or code_challenge_method.lower() != "s256"
            or redirect_to != "http://127.0.0.1:3110/auth/callback"):
        raise HTTPException(400, "Invalid OAuth configuration.")
    code = str(uuid4())
    codes[code] = code_challenge
    return RedirectResponse(redirect_to + "?" + urlencode({"code": code}))


@app.post("/auth/v1/token")
def sign_in(payload: dict, grant_type: str = "password"):
    if grant_type == "pkce":
        expected = codes.pop(payload.get("auth_code"), None)
        verifier = str(payload.get("code_verifier", ""))
        actual = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
        if not expected or actual != expected:
            raise HTTPException(400, "Invalid authorization code.")
    elif payload.get("email") != user["email"] or payload.get("password") != "fixture-password":
        raise HTTPException(400, "Fixture credentials are invalid.")
    now = int(time.time())
    token = jwt.encode({**user, "iss": issuer, "sub": user["id"], "iat": now, "exp": now + 600},
                       private, algorithm="RS256", headers={"kid": kid})
    return {"access_token": token, "refresh_token": "fixture-refresh", "expires_in": 600,
            "token_type": "bearer", "user": user}


@app.get("/auth/v1/user")
def fixture_user():
    return user


@app.get("/auth/v1/.well-known/jwks.json")
def keys():
    return {"keys": [jwks]}
