"""Domain exception hierarchy and the handlers that translate them to HTTP.

Raising rich domain errors from the service layer keeps business logic free of
HTTP concerns. A small set of handlers (registered in ``app.main``) maps those
errors onto a single, predictable JSON envelope:

    {"error": {"code": "RESOURCE_NOT_FOUND", "message": "...", "details": [...]}}
"""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("stockflow.error")


class AppError(Exception):
    """Base class for every expected/handled application error."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    code: str = "INTERNAL_ERROR"
    message: str = "An unexpected error occurred."

    def __init__(
        self,
        message: str | None = None,
        *,
        details: list[Any] | None = None,
        code: str | None = None,
    ) -> None:
        self.message = message or self.message
        self.details = details
        if code:
            self.code = code
        super().__init__(self.message)


class ResourceNotFoundError(AppError):
    status_code = status.HTTP_404_NOT_FOUND
    code = "RESOURCE_NOT_FOUND"
    message = "The requested resource was not found."

    def __init__(self, resource: str, identifier: Any) -> None:
        super().__init__(f"{resource} with id '{identifier}' was not found.")


class DuplicateResourceError(AppError):
    """Raised when a uniqueness constraint (SKU, email, ...) is violated."""

    status_code = status.HTTP_409_CONFLICT
    code = "DUPLICATE_RESOURCE"
    message = "A resource with the same unique value already exists."


UNPROCESSABLE = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)


class BusinessRuleError(AppError):
    """Raised when a request is well-formed but violates a business rule."""

    status_code = UNPROCESSABLE
    code = "BUSINESS_RULE_VIOLATION"
    message = "The request violates a business rule."


class InsufficientStockError(BusinessRuleError):
    code = "INSUFFICIENT_STOCK"

    def __init__(self, product_name: str, requested: int, available: int) -> None:
        super().__init__(
            f"Insufficient stock for '{product_name}': requested {requested}, "
            f"but only {available} available."
        )


def _error_body(code: str, message: str, details: list[Any] | None = None) -> dict[str, Any]:
    body: dict[str, Any] = {"code": code, "message": message}
    if details:
        body["details"] = details
    return {"error": body}


def register_exception_handlers(app: FastAPI) -> None:
    """Attach the JSON error handlers to a FastAPI application."""

    @app.exception_handler(AppError)
    async def _handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_body(exc.code, exc.message, exc.details),
        )

    @app.exception_handler(RequestValidationError)
    async def _handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        return JSONResponse(
            status_code=UNPROCESSABLE,
            content=_error_body(
                "VALIDATION_ERROR",
                "One or more fields failed validation.",
                jsonable_encoder(exc.errors()),
            ),
        )

    @app.exception_handler(StarletteHTTPException)
    async def _handle_http_exception(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_body("HTTP_ERROR", str(exc.detail)),
        )

    @app.exception_handler(Exception)
    async def _handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error on %s %s", request.method, request.url.path, exc_info=exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=_error_body("INTERNAL_ERROR", "An unexpected error occurred."),
        )
