"""Customer request/response schemas."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

_PHONE_PATTERN = re.compile(r"^[0-9+\-()\s]{7,32}$")

FullNameField = Annotated[str, Field(min_length=1, max_length=255)]


class CustomerBase(BaseModel):
    full_name: FullNameField
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=32)

    @field_validator("full_name")
    @classmethod
    def _strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Full name must not be blank.")
        return cleaned

    @field_validator("email")
    @classmethod
    def _normalise_email(cls, value: str) -> str:
        return value.strip().lower()

    @field_validator("phone")
    @classmethod
    def _validate_phone(cls, value: str) -> str:
        cleaned = value.strip()
        if not _PHONE_PATTERN.match(cleaned):
            raise ValueError("Phone number may only contain digits, spaces and + - ( ) characters.")
        return cleaned


class CustomerCreate(CustomerBase):
    pass


class CustomerRead(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class CustomerSummary(BaseModel):
    """Compact customer representation embedded inside orders."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
