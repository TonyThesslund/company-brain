from datetime import date

import pytest
from fastapi.testclient import TestClient

from tests.conftest import REPO_ROOT


def test_get_agreement(client: TestClient) -> None:
    response = client.get("/api/agreements/AGR-002-2026B")
    assert response.status_code == 200
    assert response.json() == {
        "agreement_id": "AGR-002-2026B",
        "customer_id": "CUST-002",
        "title": "Premium IT support",
        "support_plan": "Premium",
        "valid_from": "2026-10-01",
        "valid_until": "2027-09-30",
        "validity": "current",
        "loan_coverage": "included",
        "pdf_url": "/api/agreements/AGR-002-2026B/pdf",
    }


@pytest.mark.parametrize(
    ("agreement_id", "loan_coverage"),
    [
        ("AGR-001-2026", "none"),
        ("AGR-002-2026A", "on_request"),
        ("AGR-002-2026B", "included"),
        ("AGR-003-2026", "on_request"),
    ],
)
def test_loan_coverage(client: TestClient, agreement_id: str, loan_coverage: str) -> None:
    assert client.get(f"/api/agreements/{agreement_id}").json()["loan_coverage"] == loan_coverage


def test_get_unknown_agreement(client: TestClient) -> None:
    response = client.get("/api/agreements/AGR-404-2026")
    assert response.status_code == 404
    assert response.json() == {"detail": "No agreement found with ID AGR-404-2026"}


def test_get_agreement_pdf(client: TestClient) -> None:
    response = client.get("/api/agreements/AGR-002-2026B/pdf")
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"] == 'inline; filename="agr-002-2026b.pdf"'
    # The exact bytes of the imported file
    assert (
        response.content == (REPO_ROOT / "data" / "agreements" / "agr-002-2026b.pdf").read_bytes()
    )


def test_pdf_url_serves_the_pdf(client: TestClient) -> None:
    pdf_url = client.get("/api/agreements/AGR-001-2026").json()["pdf_url"]
    response = client.get(pdf_url)
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF-")


def test_get_unknown_agreement_pdf(client: TestClient) -> None:
    assert client.get("/api/agreements/AGR-404-2026/pdf").status_code == 404


# ------------------------------------------------------------------ validity


@pytest.mark.parametrize(
    ("today", "expected"),
    [
        (date(2026, 9, 30), "upcoming"),  # day before valid_from
        (date(2026, 10, 1), "current"),  # first day
        (date(2027, 9, 30), "current"),  # last day: valid_until is inclusive
        (date(2027, 10, 1), "expired"),  # day after valid_until
    ],
)
def test_validity_boundaries(today: date, expected: str) -> None:
    from app.routers.agreements import validity

    assert validity(date(2026, 10, 1), date(2027, 9, 30), today) == expected


def test_validity_uses_todays_date(app_factory, database_url: str) -> None:
    from app.dates import get_today

    app = app_factory(database_url)
    app.dependency_overrides[get_today] = lambda: date(2026, 9, 15)
    with TestClient(app) as on_15_september:
        agreements = on_15_september.get("/api/customers/CUST-002/agreements").json()
    assert {a["agreement_id"]: a["validity"] for a in agreements} == {
        "AGR-002-2026A": "current",
        "AGR-002-2026B": "upcoming",
    }
