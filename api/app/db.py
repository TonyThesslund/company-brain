from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from psycopg import Connection
from psycopg.rows import DictRow, dict_row
from psycopg_pool import ConnectionPool

from app.dates import TIMEZONE


def create_pool(database_url: str) -> ConnectionPool:
    """Create a connection pool. It is opened in the app's lifespan, not here."""
    return ConnectionPool(
        conninfo=database_url,
        # Timestamps come back in Helsinki time, e.g. 2026-11-20T17:30:00+02:00 (docs/api.md)
        kwargs={"row_factory": dict_row, "options": f"-c timezone={TIMEZONE}"},
        min_size=1,
        max_size=10,
        open=False,
    )


def get_pool(request: Request) -> ConnectionPool:
    return request.app.state.pool


def get_conn(request: Request) -> Iterator[Connection[DictRow]]:
    """FastAPI dependency: one pooled connection per request. Rows come back as dicts."""
    with get_pool(request).connection() as conn:
        yield conn


# Use these as endpoint parameter types, e.g. `def get_customer(conn: Conn, ...)`
Pool = Annotated[ConnectionPool, Depends(get_pool)]
Conn = Annotated[Connection[DictRow], Depends(get_conn)]
