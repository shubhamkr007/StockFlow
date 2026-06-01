"""Customer API tests."""

from __future__ import annotations

from fastapi.testclient import TestClient

BASE = "/api/v1/customers"


def test_create_customer(client: TestClient) -> None:
    response = client.post(
        BASE, json={"full_name": "John Smith", "email": "John@Example.com", "phone": "555-12345"}
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "john@example.com"  # normalised to lower-case


def test_duplicate_email_rejected(client: TestClient, sample_customer: dict) -> None:
    response = client.post(
        BASE,
        json={"full_name": "Imposter", "email": sample_customer["email"], "phone": "555-99999"},
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DUPLICATE_RESOURCE"


def test_invalid_email_rejected(client: TestClient) -> None:
    response = client.post(
        BASE, json={"full_name": "Nope", "email": "not-an-email", "phone": "555-12345"}
    )
    assert response.status_code == 422


def test_invalid_phone_rejected(client: TestClient) -> None:
    response = client.post(
        BASE, json={"full_name": "Nope", "email": "ok@example.com", "phone": "abc!!!"}
    )
    assert response.status_code == 422


def test_delete_customer(client: TestClient, sample_customer: dict) -> None:
    assert client.delete(f"{BASE}/{sample_customer['id']}").status_code == 200
    assert client.get(f"{BASE}/{sample_customer['id']}").status_code == 404


def test_delete_customer_cascades_orders(
    client: TestClient, sample_customer: dict, sample_product: dict
) -> None:
    order = client.post(
        "/api/v1/orders",
        json={
            "customer_id": sample_customer["id"],
            "items": [{"product_id": sample_product["id"], "quantity": 1}],
        },
    ).json()

    assert client.delete(f"{BASE}/{sample_customer['id']}").status_code == 200
    assert client.get(f"/api/v1/orders/{order['id']}").status_code == 404
