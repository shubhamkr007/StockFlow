"""Health & readiness endpoints (used by Docker / hosting health checks)."""

from __future__ import annotations

from fastapi import APIRouter
from sqlalchemy import text

from app.api.deps import DbSession
from app.core.config import settings
from app.schemas.common import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Liveness probe")
def health() -> HealthResponse:
    return HealthResponse(status="ok", version=settings.VERSION, environment=settings.ENVIRONMENT)


@router.get("/health/ready", response_model=HealthResponse, summary="Readiness probe (checks DB)")
def readiness(db: DbSession) -> HealthResponse:
    db.execute(text("SELECT 1"))
    return HealthResponse(
        status="ready", version=settings.VERSION, environment=settings.ENVIRONMENT
    )
