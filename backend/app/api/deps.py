"""Dependency-injection wiring.

These factories assemble each request's object graph: a request-scoped
``Session`` is threaded into the repositories, which are in turn injected into
the services that the route handlers depend on. Swapping an implementation (for
a test double, say) is a one-line change here.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.repositories.customer import CustomerRepository
from app.repositories.order import OrderRepository
from app.repositories.product import ProductRepository
from app.services.customer import CustomerService
from app.services.dashboard import DashboardService
from app.services.order import OrderService
from app.services.product import ProductService

DbSession = Annotated[Session, Depends(get_db)]


def get_product_service(db: DbSession) -> ProductService:
    return ProductService(db, ProductRepository(db))


def get_customer_service(db: DbSession) -> CustomerService:
    return CustomerService(db, CustomerRepository(db))


def get_order_service(db: DbSession) -> OrderService:
    return OrderService(db, OrderRepository(db), ProductRepository(db), CustomerRepository(db))


def get_dashboard_service(db: DbSession) -> DashboardService:
    return DashboardService(ProductRepository(db), CustomerRepository(db), OrderRepository(db))


ProductServiceDep = Annotated[ProductService, Depends(get_product_service)]
CustomerServiceDep = Annotated[CustomerService, Depends(get_customer_service)]
OrderServiceDep = Annotated[OrderService, Depends(get_order_service)]
DashboardServiceDep = Annotated[DashboardService, Depends(get_dashboard_service)]
