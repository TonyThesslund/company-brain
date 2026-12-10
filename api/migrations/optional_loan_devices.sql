-- optional_loan_devices.sql
-- OPTIONAL: run only if loan stock is in scope (see docs/data-model.md).
-- Run after 001_initial_schema.sql.

BEGIN;

CREATE TABLE loan_devices (
    loan_device_id  text PRIMARY KEY CHECK (loan_device_id ~ '^LOAN-[0-9]{3,}$'),
    model           text NOT NULL,
    pickup_site     text NOT NULL,
    status          text NOT NULL CHECK (status IN ('available', 'reserved', 'in_use', 'in_repair')),
    last_checked_at timestamptz NOT NULL
);

COMMIT;
