"""Validate asymmetric access tokens issued by the configured identity provider."""

import hashlib
import os
from functools import lru_cache
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from sqlalchemy import text

from storage import database

bearer = HTTPBearer(auto_error=False)


def staging_testers() -> set[str]:
    return {address.strip().lower() for address in os.getenv("APPLYRIX_STAGING_ALLOWED_EMAILS", "").split(",")
            if address.strip()}


@lru_cache(maxsize=4)
def key_client(url: str) -> PyJWKClient:
    return PyJWKClient(url, timeout=5)


def current_claims(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> dict:
    if credentials is None:
        raise HTTPException(401, "Sign in to continue.", headers={"WWW-Authenticate": "Bearer"})
    issuer = os.getenv("AUTH_ISSUER")
    if not issuer or not issuer.startswith("https://"):
        raise HTTPException(503, "Identity is unavailable.")
    try:
        token = credentials.credentials
        signing_key = key_client(issuer + "/.well-known/jwks.json").get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token, signing_key.key, algorithms=["RS256", "ES256"], issuer=issuer,
            audience=os.getenv("AUTH_AUDIENCE", "authenticated"),
            options={"require": ["sub", "exp", "iat"]},
        )
        owner = claims["sub"]
        if not isinstance(owner, str) or not 1 <= len(owner) <= 255:
            raise jwt.InvalidTokenError("Invalid subject")
    except jwt.PyJWKClientConnectionError as error:
        raise HTTPException(503, "Identity is unavailable.") from error
    except jwt.PyJWTError as error:
        raise HTTPException(401, "Session expired or invalid.", headers={"WWW-Authenticate": "Bearer"}) from error
    if os.getenv("APP_ENV") == "staging":
        email = claims.get("email")
        if not isinstance(email, str) or email.strip().lower() not in staging_testers():
            raise HTTPException(403, "This staging workspace is restricted to approved testers.")
    with database().begin() as conn:
        closed = conn.execute(text("SELECT 1 FROM account_erasures WHERE subject_digest=:digest"),
                              {"digest": hashlib.sha256(owner.encode()).hexdigest()}).scalar_one_or_none()
        if closed:
            raise HTTPException(401, "Account is closed.")
    return claims


def current_owner(claims: Annotated[dict, Depends(current_claims)]) -> str:
    return claims["sub"]


def require_admin(claims: Annotated[dict, Depends(current_claims)]) -> None:
    metadata = claims.get("app_metadata")
    if not isinstance(metadata, dict) or metadata.get("platform_role") != "administrator":
        raise HTTPException(403, "Administrator access is required.")
