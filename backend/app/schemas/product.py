"""Product request/response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, field_validator

NameField = Annotated[str, Field(min_length=1, max_length=255)]
SkuField = Annotated[str, Field(min_length=1, max_length=64)]
PriceField = Annotated[float, Field(ge=0, le=99_999_999.99)]
QuantityField = Annotated[int, Field(ge=0)]


class ProductBase(BaseModel):
    name: NameField
    sku: SkuField
    description: Annotated[str | None, Field(default=None, max_length=1000)] = None
    price: PriceField
    quantity: QuantityField = 0

    @field_validator("name", "description")
    @classmethod
    def _strip(cls, value: str | None) -> str | None:
        return value.strip() if isinstance(value, str) else value

    @field_validator("sku")
    @classmethod
    def _normalise_sku(cls, value: str) -> str:
        # SKUs are case-insensitive identifiers; store them in a canonical form.
        return value.strip().upper()


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    """Partial update. Only the fields that are sent are modified."""

    name: NameField | None = None
    sku: SkuField | None = None
    description: Annotated[str | None, Field(default=None, max_length=1000)] = None
    price: PriceField | None = None
    quantity: QuantityField | None = None

    @field_validator("name", "description")
    @classmethod
    def _strip(cls, value: str | None) -> str | None:
        return value.strip() if isinstance(value, str) else value

    @field_validator("sku")
    @classmethod
    def _normalise_sku(cls, value: str | None) -> str | None:
        return value.strip().upper() if isinstance(value, str) else value


class ProductRead(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_low_stock: bool = False
    created_at: datetime
    updated_at: datetime
