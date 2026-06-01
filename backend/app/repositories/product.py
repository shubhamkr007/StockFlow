"""Product repository."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import func, select

from app.models.order import OrderItem
from app.models.product import Product
from app.repositories.base import BaseRepository


class ProductRepository(BaseRepository[Product]):
    model = Product

    def get_by_sku(self, sku: str) -> Product | None:
        return self.db.scalar(select(Product).where(Product.sku == sku))

    def search(
        self, *, term: str | None = None, skip: int = 0, limit: int | None = None
    ) -> list[Product]:
        stmt = select(Product).order_by(Product.created_at.desc())
        if term:
            pattern = f"%{term.strip()}%"
            stmt = stmt.where(Product.name.ilike(pattern) | Product.sku.ilike(pattern))
        stmt = stmt.offset(skip)
        if limit is not None:
            stmt = stmt.limit(limit)
        return list(self.db.scalars(stmt).all())

    def get_many_for_update(self, product_ids: list[int]) -> dict[int, Product]:
        """Lock the given product rows for the duration of the transaction.

        ``with_for_update`` prevents two concurrent orders from both reading the
        same stock level and overselling. On SQLite (tests) the clause is a
        harmless no-op.
        """
        stmt = select(Product).where(Product.id.in_(product_ids)).with_for_update()
        return {product.id: product for product in self.db.scalars(stmt).all()}

    def list_low_stock(self, threshold: int) -> list[Product]:
        stmt = (
            select(Product)
            .where(Product.quantity <= threshold)
            .order_by(Product.quantity.asc())
        )
        return list(self.db.scalars(stmt).all())

    def count_low_stock(self, threshold: int) -> int:
        stmt = select(func.count()).select_from(Product).where(Product.quantity <= threshold)
        return self.db.scalar(stmt) or 0

    def count_out_of_stock(self) -> int:
        stmt = select(func.count()).select_from(Product).where(Product.quantity == 0)
        return self.db.scalar(stmt) or 0

    def total_inventory_value(self) -> Decimal:
        stmt = select(func.coalesce(func.sum(Product.price * Product.quantity), 0))
        return Decimal(str(self.db.scalar(stmt) or 0))

    def is_referenced_by_orders(self, product_id: int) -> bool:
        stmt = select(OrderItem.id).where(OrderItem.product_id == product_id).limit(1)
        return self.db.scalar(stmt) is not None
