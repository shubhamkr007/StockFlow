"""Pytest fixtures.

Tests run against an in-memory SQLite database (shared across connections via a
``StaticPool``) so the suite is fast and hermetic. Foreign-key enforcement is
switched on so cascade/restrict behaviour matches PostgreSQL.
"""

from __future__ import annotations

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401  (register models on Base.metadata)
from app.core.database import Base, get_db
from app.main import app


@pytest.fixture(scope="session")
def engine() -> Engine:
    eng = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(eng, "connect")
    def _enable_foreign_keys(dbapi_connection, _record):  # pragma: no cover - infra
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return eng


@pytest.fixture(scope="session")
def session_factory(engine: Engine) -> sessionmaker:
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


@pytest.fixture(autouse=True)
def _schema(engine: Engine) -> Generator[None, None, None]:
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def db_session(session_factory: sessionmaker) -> Generator[Session, None, None]:
    session = session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(session_factory: sessionmaker) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def sample_product(client: TestClient) -> dict:
    response = client.post(
        "/api/v1/products",
        json={"name": "Test Widget", "sku": "TW-001", "price": 25.0, "quantity": 100},
    )
    assert response.status_code == 201
    return response.json()


@pytest.fixture
def sample_customer(client: TestClient) -> dict:
    response = client.post(
        "/api/v1/customers",
        json={"full_name": "Jane Doe", "email": "jane@example.com", "phone": "+1 555 0100"},
    )
    assert response.status_code == 201
    return response.json()
