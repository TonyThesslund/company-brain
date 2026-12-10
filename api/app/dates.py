from datetime import date, datetime
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import Depends

# The agreements and support hours are defined in Helsinki time.
TIMEZONE = "Europe/Helsinki"


def get_today() -> date:
    """Today's date in Helsinki. Tests can override this dependency to fix the date."""
    return datetime.now(ZoneInfo(TIMEZONE)).date()


Today = Annotated[date, Depends(get_today)]
