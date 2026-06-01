"""ORM models.

Importing every model here guarantees they are registered on the shared
``Base.metadata`` before Alembic autogeneration or ``create_all`` runs.
"""

from app.models.customer import Customer
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product

__all__ = ["Customer", "Order", "OrderItem", "OrderStatus", "Product"]
