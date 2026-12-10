from datetime import date
from typing import Any

from fastapi import APIRouter, HTTPException, Response

from app.columns import AGREEMENT_COLUMNS
from app.dates import Today
from app.db import Conn
from app.models import Agreement

router = APIRouter(prefix="/agreements", tags=["agreements"])


def validity(valid_from: date, valid_until: date, today: date) -> str:
    """'current', 'expired' or 'upcoming' on `today`. valid_until is inclusive."""
    if today < valid_from:
        return "upcoming"
    if today > valid_until:
        return "expired"
    return "current"


def agreement_from_row(row: dict[str, Any], today: date) -> Agreement:
    return Agreement(
        **row,
        validity=validity(row["valid_from"], row["valid_until"], today),
        pdf_url=f"/api/agreements/{row['agreement_id']}/pdf",
    )


@router.get("/{agreement_id}", response_model=Agreement)
def get_agreement(agreement_id: str, conn: Conn, today: Today) -> Agreement:
    row = conn.execute(
        f"SELECT {AGREEMENT_COLUMNS} FROM agreements WHERE agreement_id = %s",
        (agreement_id,),
    ).fetchone()
    if row is None:
        raise HTTPException(404, f"No agreement found with ID {agreement_id}")
    return agreement_from_row(row, today)


@router.get(
    "/{agreement_id}/pdf",
    response_class=Response,
    responses={200: {"content": {"application/pdf": {}}, "description": "The agreement PDF"}},
)
def get_agreement_pdf(agreement_id: str, conn: Conn) -> Response:
    row = conn.execute(
        "SELECT pdf, pdf_filename FROM agreements WHERE agreement_id = %s",
        (agreement_id,),
    ).fetchone()
    if row is None:
        raise HTTPException(404, f"No agreement found with ID {agreement_id}")
    return Response(
        content=bytes(row["pdf"]),
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{row["pdf_filename"]}"'},
    )
