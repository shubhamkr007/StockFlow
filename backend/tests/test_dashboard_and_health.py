"""Dashboard aggregation and health-check tests."""

from __future__ import annotations

from fastapi.testclient import TestClient

DASH = "/api/v1/dashboard/stats"


def test_health(client: TestClient) -> None:
    assert client.get("/api/v1/health").json()["status"] == "ok"


def test_readiness_checks_database(client: TestClient) -> None:
    assert client.get("/api/v1/health/ready").json()["status"] == "ready"


def test_dashboard_reports_totals_and_low_stock(
    client: TestClient, sample_customer: dict
) -> None:
    client.post(
        "/api/v1/products",
        json={"name": "Plenty", "sku": "PL-1", "price": 5, "quantity": 500},
    )
    low = client.post(
        "/api/v1/products",
        json={"name": "Scarce", "sku": "SC-1", "price": 5, "quantity": 2},
    ).json()

    client.post(
        "/api/v1/orders",
        json={
            "customer_id": sample_customer["id"],
            "items": [{"product_id": low["id"], "quantity": 1}],
        },
    )

    stats = client.get(DASH).json()
    assert stats["total_products"] == 2
    assert stats["total_customers"] == 1
    assert stats["total_orders"] == 1
    assert stats["low_stock_count"] == 1
    assert stats["total_revenue"] == 5.0
    assert any(p["sku"] == "SC-1" for p in stats["low_stock_products"])
    assert len(stats["recent_orders"]) == 1
    assert stats["recent_orders"][0]["item_count"] == 1
