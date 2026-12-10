from typing import Annotated, Any

from fastapi import APIRouter, HTTPException, Query

from app.columns import TICKET_COLUMNS
from app.db import Conn
from app.models import Customer, Laptop, LaptopWithCustomer, Ticket
from app.search import contains_pattern

router = APIRouter(prefix="/laptops", tags=["laptops"])

# A laptop joined with its customer. Customer columns are prefixed with c_ to avoid clashes.
LAPTOP_WITH_CUSTOMER_SELECT = (
    "SELECT l.device_id, l.customer_id, l.manufacturer, l.model, l.serial_number,"
    " l.operating_system, l.site, l.status,"
    " c.organisation_name AS c_organisation_name, c.support_email AS c_support_email,"
    " c.site AS c_site"
    " FROM laptops l JOIN customers c ON c.customer_id = l.customer_id"
)


def laptop_with_customer(row: dict[str, Any]) -> LaptopWithCustomer:
    customer = Customer(
        customer_id=row["customer_id"],
        organisation_name=row["c_organisation_name"],
        support_email=row["c_support_email"],
        site=row["c_site"],
    )
    laptop = Laptop(**{k: v for k, v in row.items() if not k.startswith("c_")})
    return LaptopWithCustomer(**laptop.model_dump(), customer=customer)


@router.get("", response_model=list[LaptopWithCustomer])
def search_laptops(
    conn: Conn,
    q: Annotated[
        str,
        Query(
            min_length=1, description="Part of a device ID, serial number, manufacturer or model"
        ),
    ],
) -> list[LaptopWithCustomer]:
    """Search laptops (partial, ignoring case). Each result includes its customer."""
    pattern = contains_pattern(q)
    rows = conn.execute(
        f"{LAPTOP_WITH_CUSTOMER_SELECT}"
        " WHERE l.device_id ILIKE %s OR l.serial_number ILIKE %s"
        " OR l.manufacturer ILIKE %s OR l.model ILIKE %s"
        " ORDER BY l.device_id",
        (pattern, pattern, pattern, pattern),
    ).fetchall()
    return [laptop_with_customer(row) for row in rows]


@router.get("/{device_id}", response_model=LaptopWithCustomer)
def get_laptop(device_id: str, conn: Conn) -> LaptopWithCustomer:
    row = conn.execute(
        f"{LAPTOP_WITH_CUSTOMER_SELECT} WHERE l.device_id = %s", (device_id,)
    ).fetchone()
    if row is None:
        raise HTTPException(404, f"No laptop found with ID {device_id}")
    return laptop_with_customer(row)


@router.get("/{device_id}/tickets", response_model=list[Ticket])
def get_laptop_tickets(device_id: str, conn: Conn) -> list[Ticket]:
    exists = conn.execute("SELECT 1 FROM laptops WHERE device_id = %s", (device_id,)).fetchone()
    if exists is None:
        raise HTTPException(404, f"No laptop found with ID {device_id}")
    rows = conn.execute(
        f"SELECT {TICKET_COLUMNS} FROM tickets WHERE device_id = %s ORDER BY opened_at DESC",
        (device_id,),
    ).fetchall()
    return [Ticket(**row) for row in rows]
