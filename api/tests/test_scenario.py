"""The scenario from the spec, as API calls (docs/api.md, "The LT-1042 scenario").

A customer calls on a Friday evening because laptop LT-1042 will not start. The technician
looks up the device, opens the customer's support agreement to check whether it includes a
loan laptop, and finds the guide that explains what to do outside regular support hours.
"""

from fastapi.testclient import TestClient


def test_friday_evening_lt_1042(client: TestClient) -> None:
    # 1. Look up the device and see who it belongs to.
    laptop = client.get("/api/laptops/LT-1042").json()
    assert laptop["customer"]["organisation_name"] == "West Quay Accounting"
    customer_id = laptop["customer"]["customer_id"]

    # The open ticket for tonight's call is linked to the laptop.
    tickets = client.get("/api/laptops/LT-1042/tickets").json()
    assert tickets[0]["ticket_id"] == "HD-230"
    assert tickets[0]["status"] == "open"

    # 2. Open the customer's current agreement and check loan laptop coverage.
    agreements = client.get(f"/api/customers/{customer_id}/agreements").json()
    current = [a for a in agreements if a["validity"] == "current"]
    assert len(current) == 1
    agreement = current[0]
    assert agreement["agreement_id"] == "AGR-002-2026B"
    assert agreement["loan_coverage"] == "included"

    pdf = client.get(agreement["pdf_url"])
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"

    # 3. Find the guide for what to do outside regular support hours.
    results = client.get("/api/guides", params={"q": "after hours"}).json()
    guide_id = next(g["guide_id"] for g in results if g["title"] == "After-hours support")
    guide = client.get(f"/api/guides/{guide_id}").json()
    assert "## Escalate eligible cases" in guide["body_md"]
