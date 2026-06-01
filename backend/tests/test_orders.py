"""Order API tests - the core business rules."""

from __future__ import annotations

from fastapi.testclient import TestClient

BASE = "/api/v1/orders"
PRODUCTS = "/api/v1/products"


def _make_product(client: TestClient, sku: str, price: float, qty: int) -> dict:
    return client.post(
        PRODUCTS, json={"name": f"Product {sku}", "sku": sku, "price": price, "quantity": qty}
    ).json()


def test_create_order_computes_total_and_reduces_stock(
    client: TestClient, sample_customer: dict
) -> None:
    p1 = _make_product(client, "P-1", 10.0, 20)
    p2 = _make_product(client, "P-2", 2.5, 20)

    response = client.post(
        BASE,
        json={
            "customer_id": sample_customer["id"],
            "items": [
                {"product_id": p1["id"], "quantity": 3},
                {"product_id": p2["id"], "quantity": 4},
            ],
        },
    )
    assert response.status_code == 201
    body = response.json()

    # 3 * 10.00 + 4 * 2.50 = 40.00, computed server-side.
    assert body["total_amount"] == 40.0
    assert body["status"] == "confirmed"
    assert {item["product_name"] for item in body["items"]} == {"Product P-1", "Product P-2"}

    assert client.get(f"{PRODUCTS}/{p1['id']}").json()["quantity"] == 17
    assert client.get(f"{PRODUCTS}/{p2['id']}").json()["quantity"] == 16


def test_order_rejected_when_stock_insufficient(client: TestClient, sample_customer: dict) -> None:
    product = _make_product(client, "LOW-1", 5.0, 2)
    response = client.post(
        BASE,
        json={
            "customer_id": sample_customer["id"],
            "items": [{"product_id": product["id"], "quantity": 5}],
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INSUFFICIENT_STOCK"
    # Stock must be untouched after a rejected order.
    assert client.get(f"{PRODUCTS}/{product['id']}").json()["quantity"] == 2


def test_order_unknown_customer_returns_404(client: TestClient, sample_product: dict) -> None:
    response = client.post(
        BASE,
        json={"customer_id": 4242, "items": [{"product_id": sample_product["id"], "quantity": 1}]},
    )
    assert response.status_code == 404


def test_order_unknown_product_returns_404(client: TestClient, sample_customer: dict) -> None:
    response = client.post(
        BASE,
        json={"customer_id": sample_customer["id"], "items": [{"product_id": 9999, "quantity": 1}]},
    )
    assert response.status_code == 404


def test_order_rejects_duplicate_line_items(
    client: TestClient, sample_customer: dict, sample_product: dict
) -> None:
    response = client.post(
        BASE,
        json={
            "customer_id": sample_customer["id"],
            "items": [
                {"product_id": sample_product["id"], "quantity": 1},
                {"product_id": sample_product["id"], "quantity": 2},
            ],
        },
    )
    assert response.status_code == 422


def test_order_requires_at_least_one_item(client: TestClient, sample_customer: dict) -> None:
    response = client.post(BASE, json={"customer_id": sample_customer["id"], "items": []})
    assert response.status_code == 422


def test_delete_order_restores_stock(
    client: TestClient, sample_customer: dict, sample_product: dict
) -> None:
    start_qty = sample_product["quantity"]
    order = client.post(
        BASE,
        json={
            "customer_id": sample_customer["id"],
            "items": [{"product_id": sample_product["id"], "quantity": 10}],
        },
    ).json()
    assert client.get(f"{PRODUCTS}/{sample_product['id']}").json()["quantity"] == start_qty - 10

    assert client.delete(f"{BASE}/{order['id']}").status_code == 200
    assert client.get(f"{PRODUCTS}/{sample_product['id']}").json()["quantity"] == start_qty


def test_cannot_delete_product_used_by_order(
    client: TestClient, sample_customer: dict, sample_product: dict
) -> None:
    client.post(
        BASE,
        json={
            "customer_id": sample_customer["id"],
            "items": [{"product_id": sample_product["id"], "quantity": 1}],
        },
    )
    response = client.delete(f"{PRODUCTS}/{sample_product['id']}")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "BUSINESS_RULE_VIOLATION"
