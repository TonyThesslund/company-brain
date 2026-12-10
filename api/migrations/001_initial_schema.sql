-- 001_initial_schema.sql
-- Creates the Company Brain schema described in docs/data-model.md.
-- The optional loan_devices table is in optional_loan_devices.sql.

BEGIN;

CREATE TABLE customers (
    customer_id       text PRIMARY KEY CHECK (customer_id ~ '^CUST-[0-9]{3,}$'),
    organisation_name text NOT NULL,
    support_email     text NOT NULL,
    site              text NOT NULL
);

CREATE TABLE laptops (
    device_id        text PRIMARY KEY CHECK (device_id ~ '^LT-[0-9]{4,}$'),
    customer_id      text NOT NULL REFERENCES customers,
    manufacturer     text NOT NULL,
    model            text NOT NULL,
    serial_number    text NOT NULL UNIQUE,
    operating_system text NOT NULL,
    site             text NOT NULL,
    status           text NOT NULL CHECK (status IN ('active', 'in_repair', 'retired')),
    -- Target of the composite foreign key from tickets
    UNIQUE (device_id, customer_id)
);

CREATE TABLE tickets (
    ticket_id   text PRIMARY KEY CHECK (ticket_id ~ '^HD-[0-9]{3,}$'),
    customer_id text NOT NULL REFERENCES customers,
    device_id   text,  -- NULL for tickets with no laptop, e.g. sign-in problems
    opened_at   timestamptz NOT NULL,
    title       text NOT NULL,
    description text NOT NULL,
    status      text NOT NULL CHECK (status IN ('open', 'resolved')),
    resolution  text,
    CHECK (status <> 'resolved' OR resolution IS NOT NULL),
    -- A ticket's laptop must belong to the ticket's customer.
    -- MATCH SIMPLE (the default) skips the check when device_id is NULL.
    FOREIGN KEY (device_id, customer_id) REFERENCES laptops (device_id, customer_id)
);

CREATE TABLE agreements (
    agreement_id  text PRIMARY KEY CHECK (agreement_id ~ '^AGR-[0-9]{3,}-[0-9]{4}[A-Z]?$'),
    customer_id   text NOT NULL REFERENCES customers,
    title         text NOT NULL,
    support_plan  text NOT NULL,
    valid_from    date NOT NULL,
    valid_until   date NOT NULL,  -- inclusive
    loan_coverage text NOT NULL CHECK (loan_coverage IN ('none', 'on_request', 'included')),
    pdf           bytea NOT NULL,
    pdf_filename  text NOT NULL,
    CHECK (valid_until >= valid_from)
);

-- One row per guide version
CREATE TABLE guides (
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    guide_id        text NOT NULL CHECK (guide_id ~ '^GUIDE-[0-9]{3,}$'),
    version         text NOT NULL,
    title           text NOT NULL,
    status          text NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
    effective_from  date,
    effective_until date,
    updated_on      date,
    body_md         text NOT NULL,
    UNIQUE (guide_id, version)
);

-- At most one published version per guide
CREATE UNIQUE INDEX guides_one_published
    ON guides (guide_id) WHERE status = 'published';

CREATE TABLE guide_sections (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    guide_version_id integer NOT NULL REFERENCES guides (id) ON DELETE CASCADE,
    position         integer NOT NULL,
    heading          text NOT NULL,
    body_md          text NOT NULL,
    UNIQUE (guide_version_id, position)
);

CREATE INDEX laptops_customer_idx    ON laptops (customer_id);
CREATE INDEX tickets_customer_idx    ON tickets (customer_id);
CREATE INDEX tickets_device_idx      ON tickets (device_id);
CREATE INDEX agreements_customer_idx ON agreements (customer_id);

COMMIT;
