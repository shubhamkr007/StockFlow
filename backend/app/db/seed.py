"""Idempotent demo-data seeder.

Run with ``python -m app.db.seed``. Safe to run repeatedly: if products already
exist it does nothing, so it can be wired into a deployment hook without fear of
duplicating rows.
"""

from __future__ import annotations

import logging

from app.core.database import SessionLocal
from app.repositories.customer import CustomerRepository
from app.repositories.order import OrderRepository
from app.repositories.product import ProductRepository
from app.schemas.customer import CustomerCreate
from app.schemas.order import OrderCreate, OrderItemCreate
from app.schemas.product import ProductCreate
from app.services.customer import CustomerService
from app.services.order import OrderService
from app.services.product import ProductService

logger = logging.getLogger("stockflow.seed")

PRODUCTS = [
    {"name": "Aurora Wireless Headphones", "sku": "AUD-001", "price": 129.99, "quantity": 45,
     "description": "Over-ear Bluetooth headphones with active noise cancellation."},
    {"name": "Pulse Smartwatch Series 5", "sku": "WAT-005", "price": 199.00, "quantity": 8,
     "description": "Fitness smartwatch with heart-rate and GPS tracking."},
    {"name": "Nimbus Mechanical Keyboard", "sku": "KEY-010", "price": 89.50, "quantity": 60,
     "description": "Hot-swappable RGB mechanical keyboard, tactile switches."},
    {"name": "Vertex 27\" 4K Monitor", "sku": "MON-027", "price": 349.00, "quantity": 5,
     "description": "27-inch 4K UHD IPS monitor with USB-C delivery."},
    {"name": "Quanta USB-C Hub 8-in-1", "sku": "HUB-008", "price": 45.00, "quantity": 120,
     "description": "8-port USB-C hub with HDMI, ethernet and card readers."},
    {"name": "Lumen Desk Lamp", "sku": "LMP-002", "price": 32.75, "quantity": 3,
     "description": "Dimmable LED desk lamp with wireless charging base."},
    {"name": "Cobalt Ergonomic Mouse", "sku": "MOU-014", "price": 59.99, "quantity": 75,
     "description": "Vertical ergonomic wireless mouse, 6 buttons."},
    {"name": "Echo Portable SSD 1TB", "sku": "SSD-1TB", "price": 109.00, "quantity": 0,
     "description": "1TB portable NVMe SSD, USB 3.2 Gen 2."},
]

CUSTOMERS = [
    {"full_name": "Aarav Sharma", "email": "aarav.sharma@example.com", "phone": "+91 98765 43210"},
    {"full_name": "Priya Nair", "email": "priya.nair@example.com", "phone": "+91 90123 45678"},
    {"full_name": "Daniel Cooper", "email": "daniel.cooper@example.com", "phone": "+1 (415) 555-0172"},  # noqa: E501
    {"full_name": "Mei Lin", "email": "mei.lin@example.com", "phone": "+65 8123 4567"},
]


def seed() -> None:
    db = SessionLocal()
    try:
        product_service = ProductService(db, ProductRepository(db))
        if product_service.list(limit=1):
            logger.info("Seed skipped: data already present.")
            return

        customer_service = CustomerService(db, CustomerRepository(db))
        order_service = OrderService(
            db, OrderRepository(db), ProductRepository(db), CustomerRepository(db)
        )

        created_products = [product_service.create(ProductCreate(**p)) for p in PRODUCTS]
        created_customers = [customer_service.create(CustomerCreate(**c)) for c in CUSTOMERS]

        order_service.create(
            OrderCreate(
                customer_id=created_customers[0].id,
                items=[
                    OrderItemCreate(product_id=created_products[0].id, quantity=2),
                    OrderItemCreate(product_id=created_products[4].id, quantity=1),
                ],
            )
        )
        order_service.create(
            OrderCreate(
                customer_id=created_customers[2].id,
                items=[OrderItemCreate(product_id=created_products[2].id, quantity=3)],
            )
        )
        logger.info("Seeded %s products, %s customers and demo orders.",
                    len(created_products), len(created_customers))
    finally:
        db.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")
    seed()
