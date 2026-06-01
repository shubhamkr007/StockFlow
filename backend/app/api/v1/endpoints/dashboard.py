"""Dashboard endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.deps import DashboardServiceDep
from app.schemas.dashboard import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats, summary="Aggregated overview metrics")
def dashboard_stats(service: DashboardServiceDep) -> DashboardStats:
    return service.stats()
