import re

import pytest
from fastapi.testclient import TestClient

PUBLISHED_TITLES = [
    "After-hours support",
    "Device replacement checklist",
    "Laptop will not start",
    "Loan device policy",
    "Sign-in and MFA problems",
    "Ticket priority and handover",
]


def search(client: TestClient, q: str | None = None) -> list[dict]:
    params = {} if q is None else {"q": q}
    response = client.get("/api/guides", params=params)
    assert response.status_code == 200
    return response.json()


# ------------------------------------------------------------------ search


@pytest.mark.parametrize("q", [None, "", "   "])
def test_empty_search_returns_all_published_guides_by_title(
    client: TestClient, q: str | None
) -> None:
    assert [g["title"] for g in search(client, q)] == PUBLISHED_TITLES


def test_search_result_is_a_summary(client: TestClient) -> None:
    assert search(client, "mfa") == [
        {
            "guide_id": "GUIDE-106",
            "title": "Sign-in and MFA problems",
            "version": "1.0",
            "effective_from": "2026-10-20",
        }
    ]


def test_search_matches_words_separately(client: TestClient) -> None:
    # "after hours" matches "After-hours support", even though the title has a hyphen.
    assert "GUIDE-103" in [g["guide_id"] for g in search(client, "after hours")]


def test_search_requires_every_word(client: TestClient) -> None:
    assert [g["guide_id"] for g in search(client, "office b")] == ["GUIDE-101"]
    assert search(client, "after zebra") == []


def test_search_never_returns_drafts_or_archived_versions(client: TestClient) -> None:
    # "Facilities" only appears in the 3.0 draft, so a search for it finds nothing.
    assert search(client, "facilities") == []
    # Only the published version of GUIDE-101 is listed.
    loan_policies = [g for g in search(client) if g["guide_id"] == "GUIDE-101"]
    assert [g["version"] for g in loan_policies] == ["2.0"]


def test_search_treats_wildcards_as_text(client: TestClient) -> None:
    assert search(client, "%") == []


# ------------------------------------------------------------------ detail


def test_get_guide_returns_published_version(client: TestClient) -> None:
    response = client.get("/api/guides/GUIDE-101")
    assert response.status_code == 200
    guide = response.json()
    assert guide["version"] == "2.0"
    assert guide["status"] == "published"
    assert guide["effective_from"] == "2026-11-16"
    assert guide["effective_until"] is None


def test_guide_body_has_no_front_matter_or_title_line(client: TestClient) -> None:
    body = client.get("/api/guides/GUIDE-103").json()["body_md"]
    assert body.startswith("## Check the agreement\n")
    assert "---" not in body
    assert not re.search(r"^# ", body, re.MULTILINE)


def test_guide_links_are_app_routes(client: TestClient) -> None:
    body = client.get("/api/guides/GUIDE-105").json()["body_md"]
    assert "[after-hours procedure](/guides/GUIDE-103)" in body
    assert ".md)" not in body


def test_get_unknown_guide(client: TestClient) -> None:
    response = client.get("/api/guides/GUIDE-999")
    assert response.status_code == 404
    assert response.json() == {"detail": "No published guide found with ID GUIDE-999"}
