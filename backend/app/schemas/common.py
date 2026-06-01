"""Shared response schemas."""

from __future__ import annotations

from pydantic import BaseModel, Field


class MessageResponse(BaseModel):
    """Generic acknowledgement returned by destructive endpoints."""

    message: str = Field(..., examples=["Product deleted successfully."])


class HealthResponse(BaseModel):
    status: str = Field(..., examples=["ok"])
    version: str = Field(..., examples=["1.0.0"])
    environment: str = Field(..., examples=["production"])
