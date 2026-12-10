"""Response models. Field names follow docs/api.md and the database columns."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel


class Customer(BaseModel):
    customer_id: str
    organisation_name: str
    support_email: str
    site: str


class Laptop(BaseModel):
    device_id: str
    customer_id: str
    manufacturer: str
    model: str
    serial_number: str
    operating_system: str
    site: str
    status: Literal["active", "in_repair", "retired"]


class LaptopWithCustomer(Laptop):
    customer: Customer


class Ticket(BaseModel):
    ticket_id: str
    customer_id: str
    device_id: str | None
    opened_at: datetime
    title: str
    description: str
    status: Literal["open", "resolved"]
    resolution: str | None


class Agreement(BaseModel):
    agreement_id: str
    customer_id: str
    title: str
    support_plan: str
    valid_from: date
    valid_until: date
    validity: Literal["current", "expired", "upcoming"]
    loan_coverage: Literal["none", "on_request", "included"]
    pdf_url: str


class GuideSummary(BaseModel):
    guide_id: str
    title: str
    version: str
    effective_from: date | None


class Guide(BaseModel):
    guide_id: str
    title: str
    version: str
    status: Literal["draft", "published", "archived"]
    effective_from: date | None
    effective_until: date | None
    body_md: str
