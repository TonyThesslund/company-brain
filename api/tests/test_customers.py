import pytest
from fastapi.testclient import TestClient

WEST_QUAY = {
    "customer_id": "CUST-002",
    "organisation_name": "West Quay Accounting",
    "support_email": "it@westquay.example",
    "site": "Central Office",
}


def ids(items: list[dict], key: str) -> list[str]:
    return [item[key] for item in items]


# ------------------------------------------------------------------ search


def test_search_by_organisation_name(client: TestClient) -> None:
    response = client.get("/api/customers", params={"q": "quay"})
    assert response.status_code == 200
    assert response.json() == [WEST_QUAY]


def test_search_by_customer_id_ignores_case_and_is_sorted(client: TestClient) -> None:
    response = client.get("/api/customers", params={"q": "cust-00"})
    assert ids(response.json(), "customer_id") == ["CUST-001", "CUST-002", "CUST-003"]


def test_search_without_match_returns_empty_list(client: TestClient) -> None:
    response = client.get("/api/customers", params={"q": "no such customer"})
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize("query", ["%", "_", "100%"])
def test_search_treats_wildcards_as_text(client: TestClient, query: str) -> None:
    assert client.get("/api/customers", params={"q": query}).json() == []


@pytest.mark.parametrize("params", [{}, {"q": ""}])
def test_search_requires_q(client: TestClient, params: dict) -> None:
    assert client.get("/api/customers", params=params).status_code == 422


# ------------------------------------------------------------------ detail


def test_get_customer(client: TestClient) -> None:
    response = client.get("/api/customers/CUST-002")
    assert response.status_code == 200
    assert response.json() == WEST_QUAY


def test_get_customer_is_case_sensitive(client: TestClient) -> None:
    assert client.get("/api/customers/cust-002").status_code == 404


def test_get_unknown_customer(client: TestClient) -> None:
    response = client.get("/api/customers/CUST-999")
    assert response.status_code == 404
    assert response.json() == {"detail": "No customer found with ID CUST-999"}


# ------------------------------------------------------------------ related records


def test_customer_laptops_sorted_without_nested_customer(client: TestClient) -> None:
    laptops = client.get("/api/customers/CUST-002/laptops").json()
    assert ids(laptops, "device_id") == ["LT-1041", "LT-1042", "LT-1043", "LT-1044"]
    assert all("customer" not in laptop for laptop in laptops)


def test_customer_agreements_newest_first(client: TestClient) -> None:
    agreements = client.get("/api/customers/CUST-002/agreements").json()
    assert ids(agreements, "agreement_id") == ["AGR-002-2026B", "AGR-002-2026A"]
    assert [a["validity"] for a in agreements] == ["current", "expired"]
    assert [a["loan_coverage"] for a in agreements] == ["included", "on_request"]


def test_customer_tickets_newest_first_including_ticket_without_laptop(
    client: TestClient,
) -> None:
    tickets = client.get("/api/customers/CUST-003/tickets").json()
    assert ids(tickets, "ticket_id") == ["HD-223", "HD-220", "HD-210"]
    sign_in_ticket = tickets[2]
    assert sign_in_ticket["device_id"] is None
    # Timestamps come back in Helsinki time, as in docs/api.md.
    assert sign_in_ticket["opened_at"] == "2026-11-03T10:10:00+02:00"


@pytest.mark.parametrize("related", ["laptops", "agreements", "tickets"])
def test_related_records_of_unknown_customer(client: TestClient, related: str) -> None:
    response = client.get(f"/api/customers/CUST-999/{related}")
    assert response.status_code == 404
    assert response.json() == {"detail": "No customer found with ID CUST-999"}
