"""Dashboard / analytics response schemas."""

from __future__ import annotations

from pydantic import BaseModel

from app.schemas.order import OrderSummary
from app.schemas.product import ProductRead


class DashboardStats(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_count: int
    out_of_stock_count: int
    total_inventory_value: float
    total_revenue: float
    low_stock_products: list[ProductRead]
    recent_orders: list[OrderSummary]
