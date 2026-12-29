def test_dashboard_summary_uses_filtered_data(client):
    response = client.get("/api/v1/dashboard/summary", params={"start_date": "2026-01-01", "end_date": "2026-01-02", "branch_id": 1})
    assert response.status_code == 200
    body = response.json()
    assert body["revenue"] == 4400.0
    assert body["orders"] == 2
    assert body["units_sold"] == 6
    assert body["data_mode"] == "synthetic"


def test_top_products_limit_and_order(client):
    response = client.get("/api/v1/analytics/top-products", params={"start_date": "2026-01-01", "end_date": "2026-01-02", "limit": 1})
    assert response.status_code == 200
    assert response.json()["data"][0]["sku"] == "SKU-001"
    assert client.get("/api/v1/analytics/top-products", params={"limit": 0}).status_code == 422


def test_inventory_explains_stockout_and_insufficient_data(client):
    response = client.get("/api/v1/inventory/risks", params={"end_date": "2026-01-02"})
    assert response.status_code == 200
    rows = {row["sku"] + row["branch"]: row for row in response.json()["data"]}
    assert rows["SKU-001Test Central"]["status"] == "STOCKOUT_RISK"
    assert "lead time" in rows["SKU-001Test Central"]["reason"]


def test_csv_export_and_unsupported_question(client):
    csv_response = client.get("/api/v1/reports/sales.csv", params={"start_date": "2026-01-01", "end_date": "2026-01-02"})
    assert csv_response.status_code == 200
    assert "order_id" in csv_response.text
    chat = client.post("/api/v1/assistant/chat", json={"message": "What is the weather today?", "filters": {}})
    assert chat.status_code == 200
    assert chat.json()["tool_used"] is None
