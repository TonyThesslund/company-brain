from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from app.columns import AGREEMENT_COLUMNS, CUSTOMER_COLUMNS, LAPTOP_COLUMNS, TICKET_COLUMNS
from app.dates import Today
from app.db import Conn
from app.models import Agreement, Customer, Laptop, Ticket
from app.routers.agreements import agreement_from_row
from app.search import contains_pattern

router = APIRouter(prefix="/customers", tags=["customers"])


def require_customer(conn: Conn, customer_id: str) -> Customer:
    row = conn.execute(
        f"SELECT {CUSTOMER_COLUMNS} FROM customers WHERE customer_id = %s",
        (customer_id,),
    ).fetchone()
    if row is None:
        raise HTTPException(404, f"No customer found with ID {customer_id}")
    return Customer(**row)


@router.get("", response_model=list[Customer])
def search_customers(
    conn: Conn,
    q: Annotated[str, Query(min_length=1, description="Part of a customer ID or name")],
) -> list[Customer]:
    """Search customers by organisation name or customer ID (partial, ignoring case)."""
    pattern = contains_pattern(q)
    rows = conn.execute(
        f"SELECT {CUSTOMER_COLUMNS} FROM customers"
        " WHERE customer_id ILIKE %s OR organisation_name ILIKE %s"
        " ORDER BY customer_id",
        (pattern, pattern),
    ).fetchall()
    return [Customer(**row) for row in rows]


@router.get("/{customer_id}", response_model=Customer)
def get_customer(customer_id: str, conn: Conn) -> Customer:
    return require_customer(conn, customer_id)


@router.get("/{customer_id}/laptops", response_model=list[Laptop])
def get_customer_laptops(customer_id: str, conn: Conn) -> list[Laptop]:
    require_customer(conn, customer_id)
    rows = conn.execute(
        f"SELECT {LAPTOP_COLUMNS} FROM laptops WHERE customer_id = %s ORDER BY device_id",
        (customer_id,),
    ).fetchall()
    return [Laptop(**row) for row in rows]


@router.get("/{customer_id}/agreements", response_model=list[Agreement])
def get_customer_agreements(customer_id: str, conn: Conn, today: Today) -> list[Agreement]:
    require_customer(conn, customer_id)
    rows = conn.execute(
        f"SELECT {AGREEMENT_COLUMNS} FROM agreements WHERE customer_id = %s"
        " ORDER BY valid_from DESC",
        (customer_id,),
    ).fetchall()
    return [agreement_from_row(row, today) for row in rows]


@router.get("/{customer_id}/tickets", response_model=list[Ticket])
def get_customer_tickets(customer_id: str, conn: Conn) -> list[Ticket]:
    require_customer(conn, customer_id)
    rows = conn.execute(
        f"SELECT {TICKET_COLUMNS} FROM tickets WHERE customer_id = %s ORDER BY opened_at DESC",
        (customer_id,),
    ).fetchall()
    return [Ticket(**row) for row in rows]
