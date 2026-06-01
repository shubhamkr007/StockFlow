# StockFlow — Inventory & Order Management System

A production-ready, fully containerized full-stack application for managing
**products, customers, orders and inventory**. Built with **FastAPI**,
**React**, **PostgreSQL**, and orchestrated with **Docker Compose**.

<p>
  <img alt="Python" src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.136-009688?logo=fastapi&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white">
</p>

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Quick start (Docker)](#quick-start-docker)
- [Local development](#local-development)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Deployment](#deployment)

---

## Overview

StockFlow lets a business track what it sells, who it sells to, and what has
been ordered — while keeping inventory accurate at all times. Placing an order
validates stock, reserves it atomically, and computes the total on the server;
cancelling an order returns the stock to inventory. A dashboard summarises the
whole operation at a glance.

| Layer    | URL (Docker)            | Description                    |
| -------- | ----------------------- | ------------------------------ |
| Frontend | `http://localhost:8080` | React single-page app          |
| Backend  | `http://localhost:8000` | FastAPI REST API               |
| API docs | `http://localhost:8000/docs` | Interactive Swagger UI    |

## Features

**Product management** — full CRUD, unique SKUs, price/stock validation, search.
**Customer management** — create, list, search and delete; unique emails.
**Order management** — multi-line orders, automatic totals, stock reservation,
cancel-and-restock, full order detail with line-item price snapshots.
**Dashboard** — totals for products/customers/orders, revenue, inventory value,
low-stock alerts, stock-health breakdown and recent orders.
**UX** — responsive layout, light/dark mode, optimistic invalidation, inline
form validation, toast notifications, empty/loading/error states.

### Business rules enforced

- Product SKU and customer email are unique.
- Product price and quantity can never be negative (validated **and** enforced
  by database `CHECK` constraints).
- Orders are rejected when stock is insufficient (`422`).
- Creating an order reduces stock; cancelling restores it — both atomic.
- Order totals are always computed by the backend, never trusted from the client.
- Stock reads during checkout use `SELECT … FOR UPDATE` to prevent overselling.

## Tech stack

| Concern          | Choice                                                         |
| ---------------- | -------------------------------------------------------------- |
| Backend          | FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, Gunicorn/Uvicorn |
| Database         | PostgreSQL 16 (psycopg 3 driver)                               |
| Frontend         | React 18, Vite, Tailwind CSS, React Router, TanStack Query     |
| Forms / feedback | react-hook-form, sonner (toasts), lucide-react, Recharts       |
| Tooling          | pytest, Ruff, ESLint                                           |
| Infra            | Docker (multi-stage), Docker Compose, nginx                    |

## Architecture

The backend follows a **layered architecture** with clear separation of
concerns. Each request flows down through the layers and never skips one:

```mermaid
flowchart LR
    UI[React SPA] -->|HTTP/JSON| API[FastAPI routers]
    API --> SVC[Service layer<br/>business rules]
    SVC --> REPO[Repository layer<br/>data access]
    REPO --> DB[(PostgreSQL)]
    API -. depends-on .-> DI[DI container<br/>app/api/deps.py]
    DI --> SVC
```

- **Routers** (`app/api`) handle HTTP only: validation, status codes, serialization.
- **Services** (`app/services`) own the business rules and transaction boundaries.
- **Repositories** (`app/repositories`) encapsulate every database query.
- **Models / Schemas** separate the persistence model (SQLAlchemy) from the API
  contract (Pydantic DTOs).

Design patterns used: **Repository**, **Service layer**, **Dependency
Injection**, **DTO**, **Factory** (`create_app`), and a custom **exception
hierarchy** mapped to a single JSON error envelope. See
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full write-up.

## Quick start (Docker)

The only prerequisite is **Docker** with the Compose plugin.

```bash
# 1. Configure environment (optional — sensible defaults are baked in)
cp .env.example .env

# 2. Build and start all three services
docker compose up --build
```

Then open:

- **App** → http://localhost:8080
- **API docs** → http://localhost:8000/docs

The backend automatically runs database migrations on start and (with
`SEED_DB=true`) loads demo products, customers and orders so the dashboard isn't
empty. To stop and wipe data:

```bash
docker compose down -v
```

## Local development

Prefer running each side natively while iterating.

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt

# Point at a Postgres instance (or just run the db service: `docker compose up db`)
export DATABASE_URL=postgresql://stockflow:stockflow@localhost:5432/stockflow

alembic upgrade head          # create the schema
python -m app.db.seed         # optional: load demo data
uvicorn app.main:app --reload # http://localhost:8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api to :8000)
```

## Configuration

All configuration is via environment variables (12-factor). Each service ships
an `.env.example`.

| Variable                | Default              | Description                                       |
| ----------------------- | -------------------- | ------------------------------------------------- |
| `DATABASE_URL`          | —                    | Full DB URL (overrides the `POSTGRES_*` parts)    |
| `POSTGRES_USER/PASSWORD/DB/HOST/PORT` | `stockflow` | Connection parts used by docker-compose       |
| `BACKEND_CORS_ORIGINS`  | `http://localhost:5173` | Comma-separated allowed origins                |
| `LOW_STOCK_THRESHOLD`   | `10`                 | Products at/below this level are "low stock"      |
| `SEED_DB`               | `false`              | Seed demo data on container start                 |
| `WEB_CONCURRENCY`       | `2`                  | Gunicorn worker count                             |
| `VITE_API_URL`          | `/api/v1`            | Frontend → backend base URL (set for static hosts)|

## API reference

Base path: `/api/v1`. Full interactive docs at `/docs` (Swagger) and `/redoc`.

| Method   | Endpoint           | Description                          |
| -------- | ------------------ | ------------------------------------ |
| `GET`    | `/health`          | Liveness probe                       |
| `GET`    | `/dashboard/stats` | Aggregated metrics                   |
| `POST`   | `/products`        | Create a product                     |
| `GET`    | `/products`        | List/search products                 |
| `GET`    | `/products/{id}`   | Get a product                        |
| `PUT`    | `/products/{id}`   | Update a product                     |
| `DELETE` | `/products/{id}`   | Delete a product                     |
| `POST`   | `/customers`       | Create a customer                    |
| `GET`    | `/customers`       | List/search customers                |
| `GET`    | `/customers/{id}`  | Get a customer                       |
| `DELETE` | `/customers/{id}`  | Delete a customer                    |
| `POST`   | `/orders`          | Create an order (validates stock)    |
| `GET`    | `/orders`          | List orders                          |
| `GET`    | `/orders/{id}`     | Get an order with line items         |
| `DELETE` | `/orders/{id}`     | Cancel an order (restores stock)     |

See [`docs/API.md`](docs/API.md) for request/response examples and the error format.

## Testing

```bash
cd backend
pytest                # 25 tests, runs against in-memory SQLite
ruff check app tests  # lint
```

```bash
cd frontend
npm run lint
npm run build
```

## Project structure

```
.
├── backend/                 # FastAPI service
│   ├── app/
│   │   ├── api/             # Routers + dependency injection
│   │   ├── core/            # Config, DB, logging, errors, middleware
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic request/response DTOs
│   │   ├── repositories/    # Data-access layer (Repository pattern)
│   │   ├── services/        # Business logic (Service layer)
│   │   └── db/seed.py       # Demo-data seeder
│   ├── alembic/             # Database migrations
│   ├── tests/               # pytest suite
│   └── Dockerfile
├── frontend/                # React + Vite SPA
│   ├── src/
│   │   ├── api/ hooks/ lib/  # Data layer
│   │   ├── components/      # UI design system + feature modals
│   │   └── pages/           # Dashboard, Products, Customers, Orders
│   ├── nginx.conf
│   └── Dockerfile
├── docs/                    # Architecture, API, deployment guides
└── docker-compose.yml
```

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — layers, patterns, data model, decisions
- [`docs/API.md`](docs/API.md) — endpoint reference with examples
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Render/Railway + Vercel/Netlify + Docker Hub

## Deployment

The backend is designed for **Render / Railway / Fly.io** (reads `DATABASE_URL`
and `PORT`, runs migrations on boot) and the frontend for **Vercel / Netlify**
(static build, configure `VITE_API_URL`). Step-by-step instructions are in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
