# StockFlow — Backend (FastAPI)

REST API for the Inventory & Order Management System. See the
[root README](../README.md) and [`docs/`](../docs) for the full picture.

## Run locally

```bash
python -m venv .venv && . .venv/Scripts/activate   # or source .venv/bin/activate
pip install -r requirements-dev.txt

export DATABASE_URL=postgresql://stockflow:stockflow@localhost:5432/stockflow
alembic upgrade head
python -m app.db.seed          # optional demo data
uvicorn app.main:app --reload  # http://localhost:8000/docs
```

## Test & lint

```bash
pytest
ruff check app tests
```

## Layout

```
app/
  api/           routers + dependency injection (deps.py)
  core/          config, database, logging, errors, middleware, money
  models/        SQLAlchemy ORM models
  schemas/       Pydantic request/response DTOs
  repositories/  data-access layer (Repository pattern)
  services/      business logic (Service layer)
  db/seed.py     idempotent demo-data seeder
alembic/         migrations
tests/           pytest suite (SQLite, FK-enforced)
```
