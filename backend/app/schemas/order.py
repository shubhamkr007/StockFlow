"""Order request/response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, computed_field, model_validator

from app.models.order import OrderStatus
from app.schemas.customer import CustomerSummary


class OrderItemCreate(BaseModel):
    product_id: int = Field(..., gt=0)
    quantity: int = Field(..., gt=0, le=1_000_000)


class OrderCreate(BaseModel):
    customer_id: int = Field(..., gt=0)
    items: Annotated[list[OrderItemCreate], Field(min_length=1)]

    @model_validator(mode="after")
    def _reject_duplicate_products(self) -> OrderCreate:
        product_ids = [item.product_id for item in self.items]
        if len(product_ids) != len(set(product_ids)):
            raise ValueError(
                "Duplicate products in order; combine them into a single line item."
            )
        return self


class OrderItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    unit_price: float
    quantity: int
    subtotal: float


class OrderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    customer: CustomerSummary
    status: OrderStatus
    total_amount: float
    items: list[OrderItemRead]
    created_at: datetime
    updated_at: datetime


class OrderSummary(BaseModel):
    """Lightweight representation used by the list endpoint."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    customer: CustomerSummary
    status: OrderStatus
    total_amount: float
    items: list[OrderItemRead] = Field(exclude=True)
    created_at: datetime

    @computed_field  # type: ignore[prop-decorator]
    @property
    def item_count(self) -> int:
        return len(self.items)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def total_quantity(self) -> int:
        return sum(item.quantity for item in self.items)
