"""Order service.

Implements the order lifecycle and the rules around it:

* an order references an existing customer and one or more existing products;
* it can only be placed when every line has sufficient stock;
* placing it atomically decrements stock and the backend computes the total;
* cancelling (deleting) it returns the reserved stock to inventory.

Stock-bearing reads use ``SELECT ... FOR UPDATE`` so that concurrent orders for
the same product cannot oversell.
"""

from __future__ import annotations

import logging
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import InsufficientStockError, ResourceNotFoundError
from app.core.money import to_money
from app.models.order import Order, OrderItem, OrderStatus
from app.repositories.customer import CustomerRepository
from app.repositories.order import OrderRepository
from app.repositories.product import ProductRepository
from app.schemas.order import OrderCreate

logger = logging.getLogger("stockflow.service.order")


class OrderService:
    def __init__(
        self,
        db: Session,
        orders: OrderRepository,
        products: ProductRepository,
        customers: CustomerRepository,
    ) -> None:
        self.db = db
        self.orders = orders
        self.products = products
        self.customers = customers

    def list(self, *, skip: int = 0, limit: int | None = None) -> list[Order]:
        return self.orders.list(skip=skip, limit=limit)

    def get(self, order_id: int) -> Order:
        order = self.orders.get(order_id)
        if order is None:
            raise ResourceNotFoundError("Order", order_id)
        return order

    def create(self, data: OrderCreate) -> Order:
        if self.customers.get(data.customer_id) is None:
            raise ResourceNotFoundError("Customer", data.customer_id)

        requested_ids = [item.product_id for item in data.items]
        products = self.products.get_many_for_update(requested_ids)

        order = Order(customer_id=data.customer_id, status=OrderStatus.CONFIRMED)
        total = Decimal("0.00")

        for line in data.items:
            product = products.get(line.product_id)
            if product is None:
                raise ResourceNotFoundError("Product", line.product_id)
            if product.quantity < line.quantity:
                raise InsufficientStockError(product.name, line.quantity, product.quantity)

            unit_price = to_money(product.price)
            subtotal = to_money(unit_price * line.quantity)
            total += subtotal

            product.quantity -= line.quantity  # reserve stock
            order.items.append(
                OrderItem(
                    product_id=product.id,
                    product_name=product.name,
                    unit_price=unit_price,
                    quantity=line.quantity,
                    subtotal=subtotal,
                )
            )

        order.total_amount = to_money(total)
        self.orders.add(order)
        self.db.commit()

        order = self.get(order.id)
        logger.info(
            "Created order id=%s customer=%s lines=%s total=%s",
            order.id, order.customer_id, len(order.items), order.total_amount,
        )
        return order

    def delete(self, order_id: int) -> None:
        order = self.get(order_id)

        if order.status != OrderStatus.CANCELLED:
            products = self.products.get_many_for_update([item.product_id for item in order.items])
            for item in order.items:
                product = products.get(item.product_id)
                if product is not None:
                    product.quantity += item.quantity  # return reserved stock

        self.orders.delete(order)
        self.db.commit()
        logger.info("Deleted/cancelled order id=%s (stock returned)", order_id)
