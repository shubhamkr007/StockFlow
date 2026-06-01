"""Aggregates every v1 endpoint router under a single ``APIRouter``."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import customers, dashboard, health, orders, products

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(dashboard.router)
api_router.include_router(products.router)
api_router.include_router(customers.router)
api_router.include_router(orders.router)
