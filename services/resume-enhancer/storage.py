import os
from functools import lru_cache

from fastapi import HTTPException
from sqlalchemy import create_engine


@lru_cache(maxsize=2)
def engine(url: str):
    return create_engine(url, pool_pre_ping=True, hide_parameters=True,
                         pool_size=int(os.getenv("DB_POOL_SIZE", "3")), max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "2")),
                         pool_timeout=5, connect_args={"connect_timeout": 5})


def database():
    url = os.getenv("DATABASE_URL")
    if not url:
        raise HTTPException(503, "Document storage is unavailable.")
    return engine(url)
