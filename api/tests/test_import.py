"""Checks that the import script loaded the full sample dataset into the test database."""

import psycopg
import pytest


@pytest.mark.parametrize(
    ("table", "expected"),
    [
        ("customers", 3),
        ("laptops", 12),
        ("tickets", 9),
        ("agreements", 4),
        ("guides", 8),
        ("guide_sections", 15),
    ],
)
def test_sample_data_row_counts(database_url: str, table: str, expected: int) -> None:
    with psycopg.connect(database_url) as conn:
        (count,) = conn.execute(f"SELECT count(*) FROM {table}").fetchone()
    assert count == expected


def test_each_guide_has_one_published_version(database_url: str) -> None:
    with psycopg.connect(database_url) as conn:
        rows = conn.execute(
            "SELECT guide_id, count(*) FILTER (WHERE status = 'published')"
            " FROM guides GROUP BY guide_id"
        ).fetchall()
    assert len(rows) == 6
    assert all(published == 1 for _, published in rows)
