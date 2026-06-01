"""Database engine, session factory and the declarative base.

A single ``Engine`` is created per process. Sessions are short-lived and scoped
to a request via the ``get_db`` FastAPI dependency.
"""

from __future__ import annotations

from collections.abc import Generator
from typing import Any

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    """Declarative base shared by every ORM model."""


def _engine_kwargs(database_uri: str) -> dict[str, Any]:
    """Build dialect-aware keyword arguments for ``create_engine``.

    SQLite (used by the test-suite) does not support connection pooling options
    such as ``pool_size``, so we only apply them to "real" database backends.
    """
    if database_uri.startswith("sqlite"):
        return {
            "echo": settings.DB_ECHO,
            "connect_args": {"check_same_thread": False},
        }

    return {
        "echo": settings.DB_ECHO,
        "pool_pre_ping": settings.DB_POOL_PRE_PING,
        "pool_size": settings.DB_POOL_SIZE,
        "max_overflow": settings.DB_MAX_OVERFLOW,
    }


_DATABASE_URI = settings.sqlalchemy_database_uri
engine = create_engine(_DATABASE_URI, **_engine_kwargs(_DATABASE_URI))

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session and guarantee it is rolled back and closed.

    Services own the commit (they define the transactional boundary of a use
    case); this dependency only ensures we never leak a connection and that any
    in-flight transaction is rolled back when an unhandled error bubbles up.
    """
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
