"""Customer repository."""

from __future__ import annotations

from sqlalchemy import select

from app.models.customer import Customer
from app.repositories.base import BaseRepository


class CustomerRepository(BaseRepository[Customer]):
    model = Customer

    def get_by_email(self, email: str) -> Customer | None:
        return self.db.scalar(select(Customer).where(Customer.email == email.lower()))

    def search(
        self, *, term: str | None = None, skip: int = 0, limit: int | None = None
    ) -> list[Customer]:
        stmt = select(Customer).order_by(Customer.created_at.desc())
        if term:
            pattern = f"%{term.strip()}%"
            stmt = stmt.where(Customer.full_name.ilike(pattern) | Customer.email.ilike(pattern))
        stmt = stmt.offset(skip)
        if limit is not None:
            stmt = stmt.limit(limit)
        return list(self.db.scalars(stmt).all())
