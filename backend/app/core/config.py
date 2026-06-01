"""Application configuration.

Settings are loaded from environment variables (and an optional ``.env`` file)
using ``pydantic-settings``. The database URL can either be supplied directly via
``DATABASE_URL`` (the way most managed platforms such as Render expose it) or
assembled from the individual ``POSTGRES_*`` parts that we use in docker-compose.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field, computed_field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # --- Application -------------------------------------------------------
    PROJECT_NAME: str = "StockFlow"
    PROJECT_DESCRIPTION: str = (
        "Inventory & Order Management System - a production-ready REST API for "
        "managing products, customers, orders and stock levels."
    )
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: Literal["local", "development", "staging", "production"] = "local"
    DEBUG: bool = False

    # --- Logging -----------------------------------------------------------
    LOG_LEVEL: str = "INFO"
    LOG_JSON: bool = False

    # --- CORS --------------------------------------------------------------
    # Comma-separated list of allowed origins, e.g. "http://localhost:5173,https://app.example.com".
    BACKEND_CORS_ORIGINS: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])

    # --- Database ----------------------------------------------------------
    # Either provide DATABASE_URL directly, or the POSTGRES_* parts below.
    DATABASE_URL: str | None = None
    POSTGRES_USER: str = "stockflow"
    POSTGRES_PASSWORD: str = "stockflow"
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "stockflow"
    DB_ECHO: bool = False
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_PRE_PING: bool = True

    # --- Business rules ----------------------------------------------------
    # Products at or below this stock level are flagged as "low stock".
    LOW_STOCK_THRESHOLD: int = 10

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def _split_cors_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @computed_field  # type: ignore[prop-decorator]
    @property
    def sqlalchemy_database_uri(self) -> str:
        """Return a SQLAlchemy-compatible connection string.

        Managed platforms frequently hand out ``postgres://`` URLs, which the
        SQLAlchemy dialect does not accept, so we normalise the scheme onto the
        modern psycopg (v3) driver.
        """
        if self.DATABASE_URL:
            url = self.DATABASE_URL
            if url.startswith("postgres://"):
                url = url.replace("postgres://", "postgresql+psycopg://", 1)
            elif url.startswith("postgresql://"):
                url = url.replace("postgresql://", "postgresql+psycopg://", 1)
            return url

        return (
            f"postgresql+psycopg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )


@lru_cache
def get_settings() -> Settings:
    """Return a cached ``Settings`` instance (one per process)."""
    return Settings()


settings = get_settings()
