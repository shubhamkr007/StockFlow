"""Customer endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Path, Query, status

from app.api.deps import CustomerServiceDep
from app.schemas.common import MessageResponse
from app.schemas.customer import CustomerCreate, CustomerRead

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.get("", response_model=list[CustomerRead], summary="List customers")
def list_customers(
    service: CustomerServiceDep,
    search: Annotated[str | None, Query(description="Filter by name or email.")] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=1000)] = 100,
) -> list[CustomerRead]:
    return service.list(search=search, skip=skip, limit=limit)


@router.post(
    "",
    response_model=CustomerRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a customer",
)
def create_customer(payload: CustomerCreate, service: CustomerServiceDep) -> CustomerRead:
    return service.create(payload)


@router.get("/{customer_id}", response_model=CustomerRead, summary="Get a customer by id")
def get_customer(
    service: CustomerServiceDep, customer_id: Annotated[int, Path(gt=0)]
) -> CustomerRead:
    return service.get(customer_id)


@router.delete("/{customer_id}", response_model=MessageResponse, summary="Delete a customer")
def delete_customer(
    service: CustomerServiceDep, customer_id: Annotated[int, Path(gt=0)]
) -> MessageResponse:
    service.delete(customer_id)
    return MessageResponse(message="Customer deleted successfully.")
