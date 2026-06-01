# API Reference

Base URL: `/api/v1` · Interactive docs: `/docs` (Swagger) and `/redoc`.

All responses are JSON. Money is returned as a JSON number with two decimals.

## Conventions

### Status codes

| Code | Meaning                                             |
| ---- | --------------------------------------------------- |
| 200  | Success                                             |
| 201  | Resource created                                    |
| 404  | Resource not found (`RESOURCE_NOT_FOUND`)           |
| 409  | Uniqueness conflict (`DUPLICATE_RESOURCE`)          |
| 422  | Validation error or business-rule violation         |
| 500  | Unexpected server error                             |

### Error envelope

Every error uses the same shape:

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Insufficient stock for 'Pulse Smartwatch': requested 10, but only 8 available.",
    "details": []
  }
}
```

`details` carries field-level information for `422 VALIDATION_ERROR` responses.

---

## Products

### Create — `POST /products`

```json
{
  "name": "Aurora Wireless Headphones",
  "sku": "AUD-001",
  "description": "Over-ear Bluetooth headphones.",
  "price": 129.99,
  "quantity": 45
}
```

`201 Created`

```json
{
  "id": 1,
  "name": "Aurora Wireless Headphones",
  "sku": "AUD-001",
  "description": "Over-ear Bluetooth headphones.",
  "price": 129.99,
  "quantity": 45,
  "is_low_stock": false,
  "created_at": "2026-06-01T10:00:00Z",
  "updated_at": "2026-06-01T10:00:00Z"
}
```

- SKU is normalised to upper-case and must be unique (`409` otherwise).
- `price` and `quantity` must be ≥ 0 (`422` otherwise).

### List — `GET /products`

Query params: `search` (matches name or SKU), `skip` (default `0`),
`limit` (default `100`, max `1000`). Returns an array of products.

### Get — `GET /products/{id}` · Update — `PUT /products/{id}` · Delete — `DELETE /products/{id}`

`PUT` accepts any subset of the product fields. `DELETE` returns
`{ "message": "Product deleted successfully." }`, or `422` if the product is
referenced by an existing order.

---

## Customers

### Create — `POST /customers`

```json
{ "full_name": "Aarav Sharma", "email": "aarav@example.com", "phone": "+91 98765 43210" }
```

`201 Created` returns the customer with `id` and timestamps. Email is lowercased
and must be unique (`409`). Invalid email/phone → `422`.

### List — `GET /customers`

Query params: `search` (name or email), `skip`, `limit`.

### Get / Delete — `GET /customers/{id}` · `DELETE /customers/{id}`

Deleting a customer also removes their orders (cascade) and returns a message.

---

## Orders

### Create — `POST /orders`

```json
{
  "customer_id": 1,
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 5, "quantity": 1 }
  ]
}
```

`201 Created`

```json
{
  "id": 1,
  "customer_id": 1,
  "customer": { "id": 1, "full_name": "Aarav Sharma", "email": "aarav@example.com" },
  "status": "confirmed",
  "total_amount": 304.98,
  "items": [
    {
      "id": 1,
      "product_id": 1,
      "product_name": "Aurora Wireless Headphones",
      "unit_price": 129.99,
      "quantity": 2,
      "subtotal": 259.98
    },
    {
      "id": 2,
      "product_id": 5,
      "product_name": "Quanta USB-C Hub 8-in-1",
      "unit_price": 45.0,
      "quantity": 1,
      "subtotal": 45.0
    }
  ],
  "created_at": "2026-06-01T10:05:00Z",
  "updated_at": "2026-06-01T10:05:00Z"
}
```

Rules:

- The customer and every product must exist (`404` otherwise).
- Each product may appear once; duplicates are rejected (`422`).
- If any line exceeds available stock → `422 INSUFFICIENT_STOCK` and **no** stock
  is changed.
- On success, stock is decremented and `total_amount` is computed server-side.

### List — `GET /orders`

Returns lightweight summaries (no line items) with `item_count` and
`total_quantity`:

```json
[
  {
    "id": 1,
    "customer_id": 1,
    "customer": { "id": 1, "full_name": "Aarav Sharma", "email": "aarav@example.com" },
    "status": "confirmed",
    "total_amount": 304.98,
    "item_count": 2,
    "total_quantity": 3,
    "created_at": "2026-06-01T10:05:00Z"
  }
]
```

### Get — `GET /orders/{id}`

Returns the full order including line items (same shape as the create response).

### Cancel/Delete — `DELETE /orders/{id}`

Deletes the order and **returns the reserved stock to inventory**. Responds with
`{ "message": "Order cancelled and stock restored." }`.

---

## Dashboard

### `GET /dashboard/stats`

```json
{
  "total_products": 8,
  "total_customers": 4,
  "total_orders": 2,
  "low_stock_count": 3,
  "out_of_stock_count": 1,
  "total_inventory_value": 24750.50,
  "total_revenue": 304.98,
  "low_stock_products": [ /* ProductRead[] */ ],
  "recent_orders": [ /* OrderSummary[] */ ]
}
```

A product is "low stock" when its quantity is at or below
`LOW_STOCK_THRESHOLD` (default `10`).

## Health

- `GET /health` — liveness, returns `{ "status": "ok", ... }`.
- `GET /health/ready` — readiness, runs `SELECT 1` against the database.
