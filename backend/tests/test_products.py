"""Product API tests."""

from __future__ import annotations

from fastapi.testclient import TestClient

BASE = "/api/v1/products"


def test_create_product(client: TestClient) -> None:
    response = client.post(
        BASE, json={"name": "Keyboard", "sku": "kb-1", "price": 49.99, "quantity": 5}
    )
    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["sku"] == "KB-1"  # normalised to upper-case
    assert body["price"] == 49.99
    assert body["is_low_stock"] is True  # 5 <= default threshold (10)


def test_create_product_rejects_duplicate_sku(client: TestClient, sample_product: dict) -> None:
    response = client.post(
        BASE, json={"name": "Another", "sku": sample_product["sku"], "price": 1, "quantity": 1}
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DUPLICATE_RESOURCE"


def test_create_product_rejects_negative_price(client: TestClient) -> None:
    response = client.post(BASE, json={"name": "Bad", "sku": "X-1", "price": -1, "quantity": 1})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_get_missing_product_returns_404(client: TestClient) -> None:
    response = client.get(f"{BASE}/999")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "RESOURCE_NOT_FOUND"


def test_update_product_partial(client: TestClient, sample_product: dict) -> None:
    response = client.put(f"{BASE}/{sample_product['id']}", json={"price": 30.5})
    assert response.status_code == 200
    body = response.json()
    assert body["price"] == 30.5
    assert body["name"] == sample_product["name"]  # untouched


def test_update_product_duplicate_sku_conflict(client: TestClient, sample_product: dict) -> None:
    other = client.post(
        BASE, json={"name": "Other", "sku": "OTH-1", "price": 5, "quantity": 1}
    ).json()
    response = client.put(f"{BASE}/{other['id']}", json={"sku": sample_product["sku"]})
    assert response.status_code == 409


def test_list_and_search_products(client: TestClient) -> None:
    client.post(BASE, json={"name": "Alpha Cable", "sku": "AC-1", "price": 3, "quantity": 50})
    client.post(BASE, json={"name": "Beta Mouse", "sku": "BM-1", "price": 8, "quantity": 50})

    assert len(client.get(BASE).json()) == 2
    results = client.get(BASE, params={"search": "alpha"}).json()
    assert len(results) == 1
    assert results[0]["name"] == "Alpha Cable"


def test_delete_product(client: TestClient, sample_product: dict) -> None:
    assert client.delete(f"{BASE}/{sample_product['id']}").status_code == 200
    assert client.get(f"{BASE}/{sample_product['id']}").status_code == 404
