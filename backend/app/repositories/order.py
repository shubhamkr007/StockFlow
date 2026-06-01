"""Order repository."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import joinedload, selectinload

from app.models.order import Order, OrderStatus
from app.repositories.base import BaseRepository


class OrderRepository(BaseRepository[Order]):
    model = Order

    # Eager-load the customer and line items everywhere to avoid N+1 queries
    # when serialising orders.
    _loaders = (selectinload(Order.items), joinedload(Order.customer))

    def get(self, entity_id: int) -> Order | None:
        stmt = select(Order).where(Order.id == entity_id).options(*self._loaders)
        return self.db.scalar(stmt)

    def list(self, *, skip: int = 0, limit: int | None = None) -> list[Order]:
        stmt = select(Order).options(*self._loaders).order_by(Order.created_at.desc()).offset(skip)
        if limit is not None:
            stmt = stmt.limit(limit)
        return list(self.db.scalars(stmt).all())

    def recent(self, limit: int = 5) -> list[Order]:
        stmt = select(Order).options(*self._loaders).order_by(Order.created_at.desc()).limit(limit)
        return list(self.db.scalars(stmt).all())

    def total_revenue(self) -> Decimal:
        stmt = (
            select(func.coalesce(func.sum(Order.total_amount), 0))
            .where(Order.status != OrderStatus.CANCELLED)
        )
        return Decimal(str(self.db.scalar(stmt) or 0))
