"""Product service: CRUD plus the SKU-uniqueness business rule."""

from __future__ import annotations

import logging

from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, DuplicateResourceError, ResourceNotFoundError
from app.core.money import to_money
from app.models.product import Product
from app.repositories.product import ProductRepository
from app.schemas.product import ProductCreate, ProductUpdate

logger = logging.getLogger("stockflow.service.product")


class ProductService:
    def __init__(self, db: Session, products: ProductRepository) -> None:
        self.db = db
        self.products = products

    def list(
        self, *, search: str | None = None, skip: int = 0, limit: int | None = None
    ) -> list[Product]:
        return self.products.search(term=search, skip=skip, limit=limit)

    def get(self, product_id: int) -> Product:
        product = self.products.get(product_id)
        if product is None:
            raise ResourceNotFoundError("Product", product_id)
        return product

    def create(self, data: ProductCreate) -> Product:
        if self.products.get_by_sku(data.sku) is not None:
            raise DuplicateResourceError(f"A product with SKU '{data.sku}' already exists.")

        product = Product(
            name=data.name,
            sku=data.sku,
            description=data.description,
            price=to_money(data.price),
            quantity=data.quantity,
        )
        self.products.add(product)
        self.db.commit()
        self.db.refresh(product)
        logger.info("Created product id=%s sku=%s", product.id, product.sku)
        return product

    def update(self, product_id: int, data: ProductUpdate) -> Product:
        product = self.get(product_id)
        changes = data.model_dump(exclude_unset=True)

        new_sku = changes.get("sku")
        if new_sku and new_sku != product.sku:
            existing = self.products.get_by_sku(new_sku)
            if existing is not None and existing.id != product.id:
                raise DuplicateResourceError(f"A product with SKU '{new_sku}' already exists.")

        if "price" in changes and changes["price"] is not None:
            changes["price"] = to_money(changes["price"])

        for field, value in changes.items():
            setattr(product, field, value)

        self.db.commit()
        self.db.refresh(product)
        logger.info("Updated product id=%s fields=%s", product.id, list(changes))
        return product

    def delete(self, product_id: int) -> None:
        product = self.get(product_id)
        if self.products.is_referenced_by_orders(product_id):
            raise BusinessRuleError(
                "This product appears on one or more orders and cannot be deleted. "
                "Cancel the related orders first."
            )
        self.products.delete(product)
        self.db.commit()
        logger.info("Deleted product id=%s", product_id)
