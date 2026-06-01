"""Customer service: CRUD plus the email-uniqueness business rule."""

from __future__ import annotations

import logging

from sqlalchemy.orm import Session

from app.core.exceptions import DuplicateResourceError, ResourceNotFoundError
from app.models.customer import Customer
from app.repositories.customer import CustomerRepository
from app.schemas.customer import CustomerCreate

logger = logging.getLogger("stockflow.service.customer")


class CustomerService:
    def __init__(self, db: Session, customers: CustomerRepository) -> None:
        self.db = db
        self.customers = customers

    def list(
        self, *, search: str | None = None, skip: int = 0, limit: int | None = None
    ) -> list[Customer]:
        return self.customers.search(term=search, skip=skip, limit=limit)

    def get(self, customer_id: int) -> Customer:
        customer = self.customers.get(customer_id)
        if customer is None:
            raise ResourceNotFoundError("Customer", customer_id)
        return customer

    def create(self, data: CustomerCreate) -> Customer:
        if self.customers.get_by_email(data.email) is not None:
            raise DuplicateResourceError(f"A customer with email '{data.email}' already exists.")

        customer = Customer(full_name=data.full_name, email=data.email, phone=data.phone)
        self.customers.add(customer)
        self.db.commit()
        self.db.refresh(customer)
        logger.info("Created customer id=%s email=%s", customer.id, customer.email)
        return customer

    def delete(self, customer_id: int) -> None:
        customer = self.get(customer_id)
        # Orders belonging to the customer are removed via the ON DELETE CASCADE
        # relationship configured on the model.
        self.customers.delete(customer)
        self.db.commit()
        logger.info("Deleted customer id=%s", customer_id)
