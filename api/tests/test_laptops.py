import pytest
from fastapi.testclient import TestClient

LT_1042 = {
    "device_id": "LT-1042",
    "customer_id": "CUST-002",
    "manufacturer": "Dell",
    "model": "Latitude 5450",
    "serial_number": "EI-SAMPLE-1042",
    "operating_system": "Windows 11 Pro",
    "site": "Central Office",
    "status": "in_repair",
    "customer": {
        "customer_id": "CUST-002",
        "organisation_name": "West Quay Accounting",
        "support_email": "it@westquay.example",
        "site": "Central Office",
    },
}


def test_search_by_device_id(client: TestClient) -> None:
    response = client.get("/api/laptops", params={"q": "1042"})
    assert response.status_code == 200
    assert response.json() == [LT_1042]


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("ei-sample-1031", ["LT-1031"]),  # serial number, ignoring case
        ("hp", ["LT-1033", "LT-1044", "LT-1053"]),  # manufacturer
        ("thinkpad", ["LT-1032", "LT-1034", "LT-1043", "LT-1051", "LT-1054"]),  # model
    ],
)
def test_search_other_fields(client: TestClient, query: str, expected: list[str]) -> None:
    results = client.get("/api/laptops", params={"q": query}).json()
    assert [laptop["device_id"] for laptop in results] == expected
    assert all(laptop["customer"]["customer_id"] == laptop["customer_id"] for laptop in results)


def test_search_requires_q(client: TestClient) -> None:
    assert client.get("/api/laptops").status_code == 422


def test_get_laptop_with_customer(client: TestClient) -> None:
    response = client.get("/api/laptops/LT-1042")
    assert response.status_code == 200
    assert response.json() == LT_1042


def test_get_unknown_laptop(client: TestClient) -> None:
    response = client.get("/api/laptops/LT-9999")
    assert response.status_code == 404
    assert response.json() == {"detail": "No laptop found with ID LT-9999"}


def test_laptop_tickets_newest_first(client: TestClient) -> None:
    tickets = client.get("/api/laptops/LT-1042/tickets").json()
    assert [t["ticket_id"] for t in tickets] == ["HD-230", "HD-218"]
    open_ticket, resolved_ticket = tickets
    assert open_ticket["status"] == "open"
    assert open_ticket["resolution"] is None
    assert resolved_ticket["status"] == "resolved"
    assert resolved_ticket["resolution"]


def test_laptop_without_tickets_returns_empty_list(client: TestClient) -> None:
    response = client.get("/api/laptops/LT-1041/tickets")
    assert response.status_code == 200
    assert response.json() == []


def test_tickets_of_unknown_laptop(client: TestClient) -> None:
    assert client.get("/api/laptops/LT-9999/tickets").status_code == 404
