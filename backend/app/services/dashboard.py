"""Dashboard service: read-only aggregates for the overview screen."""

from __future__ import annotations

from app.core.config import settings
from app.repositories.customer import CustomerRepository
from app.repositories.order import OrderRepository
from app.repositories.product import ProductRepository
from app.schemas.dashboard import DashboardStats
from app.schemas.order import OrderSummary
from app.schemas.product import ProductRead


class DashboardService:
    def __init__(
        self,
        products: ProductRepository,
        customers: CustomerRepository,
        orders: OrderRepository,
    ) -> None:
        self.products = products
        self.customers = customers
        self.orders = orders

    def stats(self) -> DashboardStats:
        threshold = settings.LOW_STOCK_THRESHOLD
        low_stock = self.products.list_low_stock(threshold)
        return DashboardStats(
            total_products=self.products.count(),
            total_customers=self.customers.count(),
            total_orders=self.orders.count(),
            low_stock_count=len(low_stock),
            out_of_stock_count=self.products.count_out_of_stock(),
            total_inventory_value=float(self.products.total_inventory_value()),
            total_revenue=float(self.orders.total_revenue()),
            low_stock_products=[ProductRead.model_validate(p) for p in low_stock],
            recent_orders=[OrderSummary.model_validate(o) for o in self.orders.recent(limit=5)],
        )
