"""Order endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Path, Query, status

from app.api.deps import OrderServiceDep
from app.schemas.common import MessageResponse
from app.schemas.order import OrderCreate, OrderRead, OrderSummary

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("", response_model=list[OrderSummary], summary="List orders")
def list_orders(
    service: OrderServiceDep,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=1000)] = 100,
) -> list[OrderSummary]:
    return service.list(skip=skip, limit=limit)


@router.post(
    "",
    response_model=OrderRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create an order",
    description=(
        "Validates stock for every line, atomically decrements inventory and "
        "computes the total on the server. Fails with 422 if stock is insufficient."
    ),
)
def create_order(payload: OrderCreate, service: OrderServiceDep) -> OrderRead:
    return service.create(payload)


@router.get("/{order_id}", response_model=OrderRead, summary="Get an order by id")
def get_order(service: OrderServiceDep, order_id: Annotated[int, Path(gt=0)]) -> OrderRead:
    return service.get(order_id)


@router.delete(
    "/{order_id}",
    response_model=MessageResponse,
    summary="Cancel/delete an order",
    description="Deletes the order and returns the reserved stock to inventory.",
)
def delete_order(service: OrderServiceDep, order_id: Annotated[int, Path(gt=0)]) -> MessageResponse:
    service.delete(order_id)
    return MessageResponse(message="Order cancelled and stock restored.")
