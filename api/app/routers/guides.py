from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from app.db import Conn
from app.models import Guide, GuideSummary
from app.search import contains_pattern

router = APIRouter(prefix="/guides", tags=["guides"])


@router.get("", response_model=list[GuideSummary])
def search_guides(
    conn: Conn,
    q: Annotated[str, Query(description="Keywords; every word must match")] = "",
) -> list[GuideSummary]:
    """Search published guides. A guide matches when every word in `q` appears in its title
    or content, ignoring case. An empty `q` returns all published guides."""
    conditions = ["status = 'published'"]
    params: list[str] = []
    for word in q.split():
        conditions.append("(title ILIKE %s OR body_md ILIKE %s)")
        pattern = contains_pattern(word)
        params += [pattern, pattern]
    rows = conn.execute(
        "SELECT guide_id, title, version, effective_from FROM guides"
        f" WHERE {' AND '.join(conditions)} ORDER BY title",
        params,
    ).fetchall()
    return [GuideSummary(**row) for row in rows]


@router.get("/{guide_id}", response_model=Guide)
def get_guide(guide_id: str, conn: Conn) -> Guide:
    """The published version of a guide. Drafts and archived versions are never returned."""
    row = conn.execute(
        "SELECT guide_id, title, version, status, effective_from, effective_until, body_md"
        " FROM guides WHERE guide_id = %s AND status = 'published'",
        (guide_id,),
    ).fetchone()
    if row is None:
        raise HTTPException(404, f"No published guide found with ID {guide_id}")
    return Guide(**row)
