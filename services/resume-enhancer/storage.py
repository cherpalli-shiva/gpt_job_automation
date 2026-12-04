import os
from functools import lru_cache

from fastapi import HTTPException
from sqlalchemy import create_engine


@lru_cache(maxsize=2)
def engine(url: str):
    return create_engine(url, pool_pre_ping=True, hide_parameters=True)


def database():
    url = os.getenv("DATABASE_URL")
    if not url:
        raise HTTPException(503, "Document storage is unavailable.")
    return engine(url)
