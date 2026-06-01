"""Product endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Path, Query, status

from app.api.deps import ProductServiceDep
from app.schemas.common import MessageResponse
from app.schemas.product import ProductCreate, ProductRead, ProductUpdate

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=list[ProductRead], summary="List products")
def list_products(
    service: ProductServiceDep,
    search: Annotated[str | None, Query(description="Filter by name or SKU.")] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=1000)] = 100,
) -> list[ProductRead]:
    return service.list(search=search, skip=skip, limit=limit)


@router.post(
    "",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a product",
)
def create_product(payload: ProductCreate, service: ProductServiceDep) -> ProductRead:
    return service.create(payload)


@router.get("/{product_id}", response_model=ProductRead, summary="Get a product by id")
def get_product(service: ProductServiceDep, product_id: Annotated[int, Path(gt=0)]) -> ProductRead:
    return service.get(product_id)


@router.put("/{product_id}", response_model=ProductRead, summary="Update a product")
def update_product(
    payload: ProductUpdate,
    service: ProductServiceDep,
    product_id: Annotated[int, Path(gt=0)],
) -> ProductRead:
    return service.update(product_id, payload)


@router.delete("/{product_id}", response_model=MessageResponse, summary="Delete a product")
def delete_product(
    service: ProductServiceDep, product_id: Annotated[int, Path(gt=0)]
) -> MessageResponse:
    service.delete(product_id)
    return MessageResponse(message="Product deleted successfully.")
