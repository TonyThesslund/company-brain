"""Column lists shared by the routers, matching the response models in app/models.py."""

CUSTOMER_COLUMNS = "customer_id, organisation_name, support_email, site"

LAPTOP_COLUMNS = (
    "device_id, customer_id, manufacturer, model, serial_number, operating_system, site, status"
)

TICKET_COLUMNS = (
    "ticket_id, customer_id, device_id, opened_at, title, description, status, resolution"
)

# Every agreement column except the PDF itself, which only the PDF endpoint loads
AGREEMENT_COLUMNS = (
    "agreement_id, customer_id, title, support_plan, valid_from, valid_until, loan_coverage"
)
