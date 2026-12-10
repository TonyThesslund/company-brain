"""Shared test setup.

The tests run against a real PostgreSQL database, set with TEST_DATABASE_URL. At the start of
each run its tables are dropped, recreated from api/migrations/ and loaded with the sample data
using scripts/import_sample_data.py. The database name must end in _test, so a real database
can't be wiped by mistake.
"""

import importlib.util
import os
import sys
from collections.abc import Iterator
from datetime import date
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.conninfo import conninfo_to_dict

REPO_ROOT = Path(__file__).resolve().parents[2]
MIGRATION = REPO_ROOT / "api" / "migrations" / "001_initial_schema.sql"
IMPORT_SCRIPT = REPO_ROOT / "scripts" / "import_sample_data.py"

DEFAULT_TEST_DATABASE_URL = "postgresql://company_brain:change-me@127.0.0.1:5432/company_brain_test"

# Friday evening in the spec scenario: LT-1042 won't start (ticket HD-230).
FIXED_TODAY = date(2026, 11, 20)

TABLES = "guide_sections, guides, tickets, agreements, laptops, customers, loan_devices"


def _load_import_script():
    spec = importlib.util.spec_from_file_location("import_sample_data", IMPORT_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    # @dataclass looks the module up in sys.modules, so register it before running it.
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="session")
def database_url() -> str:
    """A freshly migrated test database with the sample data loaded."""
    url = os.environ.get("TEST_DATABASE_URL", DEFAULT_TEST_DATABASE_URL)
    dbname = conninfo_to_dict(url).get("dbname", "")
    if not dbname.endswith("_test"):
        pytest.exit(
            f"TEST_DATABASE_URL points to database {dbname!r}. The tests drop all tables, "
            "so the database name must end in _test.",
            returncode=2,
        )

    try:
        with psycopg.connect(url, autocommit=True) as conn:
            conn.execute(f"DROP TABLE IF EXISTS {TABLES} CASCADE")
            conn.execute(MIGRATION.read_text(encoding="utf-8"))
    except psycopg.OperationalError as e:
        pytest.exit(
            f"Can't connect to the test database ({e}).\n"
            "Create it once with: docker exec company-brain-db createdb -U company_brain "
            "company_brain_test\nor set TEST_DATABASE_URL (see api/README.md).",
            returncode=2,
        )

    with psycopg.connect(url) as conn:
        _load_import_script().load(conn, REPO_ROOT / "data", with_loan_devices=False)
    return url


def _create_app(database_url: str):
    """Build a fresh app instance with DATABASE_URL pointing at the given database."""
    os.environ["DATABASE_URL"] = database_url
    os.environ["CORS_ORIGINS"] = "http://localhost:5173"

    from app.config import get_settings
    from app.dates import get_today
    from app.main import create_app

    get_settings.cache_clear()
    app = create_app()
    app.dependency_overrides[get_today] = lambda: FIXED_TODAY
    return app


@pytest.fixture(scope="session")
def client(database_url: str) -> Iterator[TestClient]:
    """An API client backed by the test database, with today fixed to FIXED_TODAY."""
    with TestClient(_create_app(database_url)) as test_client:
        yield test_client


@pytest.fixture
def app_factory():
    """Build an app against any database URL, e.g. an unreachable one."""
    return _create_app
