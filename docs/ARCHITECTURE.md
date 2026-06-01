# Architecture

This document explains how the backend is structured, the patterns it uses, and
the reasoning behind the main design decisions.

## Layered design

The backend is organised into four layers with a strict, one-directional
dependency flow. A layer may only call the one directly beneath it.

```
HTTP request
   │
   ▼
┌─────────────────────────────────────────────┐
│ API / Routers        app/api                 │  HTTP concerns only:
│  - parse & validate request (Pydantic)       │  status codes, serialization
│  - select status codes                       │
└───────────────┬─────────────────────────────┘
                │ calls (via dependency injection)
                ▼
┌─────────────────────────────────────────────┐
│ Service layer        app/services            │  Business rules, use-cases,
│  - enforce business rules                    │  transaction boundaries
│  - orchestrate repositories                  │
│  - own commit / rollback                     │
└───────────────┬─────────────────────────────┘
                │ calls
                ▼
┌─────────────────────────────────────────────┐
│ Repository layer     app/repositories        │  All SQL lives here.
│  - build & run queries                       │  Nothing else touches the
│  - return ORM entities                       │  query API.
└───────────────┬─────────────────────────────┘
                │ uses
                ▼
┌─────────────────────────────────────────────┐
│ Models               app/models  (SQLAlchemy)│  Persistence model + DB-level
│ Schemas              app/schemas (Pydantic)   │  constraints; API contract.
└─────────────────────────────────────────────┘
```

Why this matters:

- **Testability** — services can be unit-tested with a fake repository; the API
  can be integration-tested with an in-memory database.
- **Replaceability** — switching the data store means rewriting repositories
  only; services and routers are untouched.
- **Single responsibility** — HTTP, business logic and persistence never bleed
  into each other.

## Design patterns

| Pattern              | Where                              | Purpose                                              |
| -------------------- | ---------------------------------- | ---------------------------------------------------- |
| Repository           | `app/repositories`                 | Encapsulate persistence; keep queries in one place   |
| Service layer        | `app/services`                     | Hold business rules and transaction boundaries       |
| Dependency Injection | `app/api/deps.py` + FastAPI `Depends` | Wire sessions → repos → services per request      |
| DTO                  | `app/schemas`                      | Decouple the API contract from ORM models            |
| Application Factory  | `app/main.create_app`              | Build a configured app (clean for tests/multiple envs) |
| Exception hierarchy  | `app/core/exceptions.py`           | Domain errors mapped to a consistent JSON envelope   |
| Generic base class   | `app/repositories/base.py`         | Share CRUD across repositories without duplication   |

## Data model

```mermaid
erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : "referenced by"

    CUSTOMER {
        int id PK
        string full_name
        string email UK
        string phone
    }
    PRODUCT {
        int id PK
        string name
        string sku UK
        numeric price
        int quantity
    }
    ORDER {
        int id PK
        int customer_id FK
        enum status
        numeric total_amount
    }
    ORDER_ITEM {
        int id PK
        int order_id FK
        int product_id FK
        string product_name "snapshot"
        numeric unit_price "snapshot"
        int quantity
        numeric subtotal
    }
```

### Notable modelling choices

- **Order line items** (`order_items`) model the many-to-many between orders and
  products, so an order can contain multiple products with per-line quantities.
- **Price/name snapshots** are stored on each line item. Renaming or repricing a
  product later does not rewrite historical orders.
- **Database constraints** back the business rules: unique indexes on
  `products.sku` and `customers.email`, and `CHECK` constraints for non-negative
  price/quantity and positive line quantity. The app validates first, but the
  database is the final guard.
- **Referential integrity**: deleting a customer cascades to their orders and
  items (`ON DELETE CASCADE`); a product that appears on an order cannot be
  deleted (`ON DELETE RESTRICT`), surfaced as a friendly `422` rather than a
  raw database error.

## Transactions & concurrency

The **service** defines the transaction boundary. Repositories `flush` (to get
generated IDs / surface integrity errors) but never `commit`; the service
commits once the whole use-case succeeds. The `get_db` dependency rolls back and
closes the session if anything escapes.

Order creation is the critical section. It:

1. Locks the referenced product rows with `SELECT … FOR UPDATE`.
2. Validates stock for every line.
3. Decrements stock and builds the line items with computed subtotals.
4. Commits atomically.

The row locks mean two concurrent orders for the same product can't both read
the old stock level and oversell. On SQLite (used by tests) the clause is a
harmless no-op.

## Money handling

Monetary values use `Decimal` end-to-end and are quantised to two decimal places
with `ROUND_HALF_UP` (`app/core/money.py`). The database column is
`NUMERIC(12, 2)`. The API serialises money as JSON numbers for easy client
consumption.

## Error handling

Domain code raises typed exceptions (`ResourceNotFoundError`,
`DuplicateResourceError`, `BusinessRuleError`, `InsufficientStockError`). A small
set of handlers converts them — plus FastAPI validation errors and uncaught
exceptions — into one envelope:

```json
{ "error": { "code": "INSUFFICIENT_STOCK", "message": "…", "details": [] } }
```

The frontend's axios interceptor reads this shape to show toasts and map
field-level validation errors back onto form inputs.

## Observability

- Structured/plain logging configurable via `LOG_JSON` (`app/core/logging.py`).
- A request-context middleware assigns an `X-Request-ID` and logs method, path,
  status and duration for every request.
- `/api/v1/health` (liveness) and `/api/v1/health/ready` (checks the DB) power
  container and platform health checks.

## Testing strategy

`pytest` drives the app through FastAPI's `TestClient` against an in-memory
SQLite database with foreign-key enforcement enabled, so cascade/restrict
behaviour matches PostgreSQL. The suite covers CRUD, every business rule
(unique SKU/email, negative values, insufficient stock, stock
decrement/restore, delete-restrict) and the dashboard aggregates.

## Key trade-offs

- **PUT is a partial update.** Strict REST treats `PUT` as a full replace; we
  apply only the fields sent, which is friendlier for the UI and avoids
  accidental data loss. Documented rather than silent.
- **List endpoints return arrays** (with optional `search`/`skip`/`limit`)
  rather than a pagination envelope, matching the assignment's "retrieve all"
  wording while still supporting basic paging.
- **Migrations run on container start** for a frictionless demo. For
  multi-instance production you would run migrations as a separate release step.
