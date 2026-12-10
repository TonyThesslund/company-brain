from typing import Literal

from fastapi import APIRouter, Response, status
from pydantic import BaseModel

from app.db import Pool

router = APIRouter(tags=["health"])


class Health(BaseModel):
    status: Literal["ok", "error"]
    database: Literal["ok", "unreachable"]


@router.get("/health", response_model=Health)
def health(response: Response, pool: Pool) -> Health:
    """Check that the API is running and can reach the database."""
    try:
        with pool.connection(timeout=2) as conn:
            conn.execute("SELECT 1")
    except Exception:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return Health(status="error", database="unreachable")
    return Health(status="ok", database="ok")
