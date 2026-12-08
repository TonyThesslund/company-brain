# Data model

The PostgreSQL schema for Company Brain. The schema and the import script are built from this document, using the sample data in [`data/`](../data/README.md).

## Overview

| Table | Rows in sample data | Source file |
|---|---|---|
| `customers` | 3 | `data/sample/customers.csv` |
| `laptops` | 12 | `data/sample/laptops.csv` |
| `tickets` | 9 | `data/sample/support-tickets.json` |
| `agreements` | 4 | `data/sample/agreement-index.csv` + `data/agreements/*.pdf` |
| `guides` | 8 | `data/guides/**/*.md` (front matter) |
| `guide_sections` | 15 | `data/guides/**/*.md` (`##` sections) |
| `loan_devices` *(optional)* | 4 | `data/optional/loan-inventory.csv` |

`loan_devices` is **optional for now**. See [Loan devices (optional)](#loan_devices-optional).

## ER diagram

```mermaid
erDiagram
    customers ||--o{ laptops : owns
    customers ||--o{ tickets : reports
    customers ||--o{ agreements : has
    laptops |o--o{ tickets : "concerns (optional)"
    guides ||--|{ guide_sections : contains

    customers {
        text customer_id PK
        text organisation_name
        text support_email
        text site
    }
    laptops {
        text device_id PK
        text customer_id FK
        text manufacturer
        text model
        text serial_number
        text operating_system
        text site
        text status
    }
    tickets {
        text ticket_id PK
        text customer_id FK
        text device_id FK "nullable"
        timestamptz opened_at
        text title
        text description
        text status
        text resolution "nullable"
    }
    agreements {
        text agreement_id PK
        text customer_id FK
        text title
        text support_plan
        date valid_from
        date valid_until
        text loan_coverage
        bytea pdf
        text pdf_filename
    }
    guides {
        int id PK
        text guide_id
        text version
        text title
        text status
        date effective_from "nullable"
        date effective_until "nullable"
        date updated_on "nullable"
        text body_md
    }
    guide_sections {
        int id PK
        int guide_version_id FK
        int position
        text heading
        text body_md
    }
    loan_devices {
        text loan_device_id PK
        text model
        text pickup_site
        text status
        timestamptz last_checked_at
    }
```

`loan_devices` has no relationships. It is a stock snapshot, not linked to customers or tickets.

## ID formats

The same IDs are used in the sample data, the database, the API and the client. The sample IDs are the primary keys (`text`). There are no surrogate integer keys behind them.

| Record | Format | Pattern | Examples |
|---|---|---|---|
| Customer | `CUST-` + 3 digits | `^CUST-[0-9]{3,}$` | `CUST-001`, `CUST-002` |
| Laptop | `LT-` + 4 digits | `^LT-[0-9]{4,}$` | `LT-1031`, `LT-1042` |
| Ticket | `HD-` + 3 digits | `^HD-[0-9]{3,}$` | `HD-206`, `HD-230` |
| Agreement | `AGR-` + customer number + `-` + start year, plus a letter if the customer has more than one agreement starting that year | `^AGR-[0-9]{3,}-[0-9]{4}[A-Z]?$` | `AGR-001-2026`, `AGR-002-2026A`, `AGR-002-2026B` |
| Guide | `GUIDE-` + 3 digits, shared by all versions of the guide | `^GUIDE-[0-9]{3,}$` | `GUIDE-101`, `GUIDE-106` |
| Loan device *(optional)* | `LOAN-` + 3 digits | `^LOAN-[0-9]{3,}$` | `LOAN-301` |

The digit counts are minimums (`{3,}`), so the numbers can grow past `999` without changing the format.

### Rules

The client routes on these IDs (e.g. `/customers/CUST-002`, `/laptops/LT-1042`, `/guides/GUIDE-101`), so every ID must be:

- **Stable:** an ID never changes once created, and is never reused for another record. The sample data is never renumbered.
- **URL-safe:** only uppercase letters, digits and hyphens, so IDs can go into a URL without encoding. A `CHECK` with the pattern above enforces this on each ID column.
- **Case-sensitive:** `LT-1042` and `lt-1042` are different values. PostgreSQL compares `text` case-sensitively by default, and API paths must use the exact ID. All IDs are uppercase, so a search box may uppercase what the user types before looking it up.
- **Opaque:** don't read meaning out of an ID. The agreement ID contains the customer number and year, and laptop numbers happen to be grouped by customer, but code must always use the `customer_id` and `valid_from` columns, never parse the ID.

**New IDs** take the next unused number for their prefix (e.g. the next customer is `CUST-004`).

### Changes from issue #6

The issue suggested `TCK-0001`, `AGR-001` and `GUIDE-001`. The sample data already uses `HD-206`, `AGR-002-2026B` and `GUIDE-101`, and the IDs appear in the PDFs, guides and handover notes as well as the CSV and JSON files. Renumbering would break those references, so the formats above follow the sample data instead.

## Design decisions

- **Sample IDs are the primary keys.** Customers, laptops, tickets, agreements and loan devices use their sample IDs as `text` primary keys. See [ID formats](#id-formats).
- **Guides are the exception.** One `guide_id` has several versions, so `guide_id` can't be the primary key on its own. Each version row gets a surrogate `id`, used only inside the database (by `guide_sections`). The client still routes on `guide_id` (e.g. `/guides/GUIDE-101`), which follows the same ID rules and resolves to the published version.
- **`tickets.device_id` is nullable.** Account and sign-in tickets (e.g. `HD-210`) have no device.
- **A ticket's laptop must belong to the ticket's customer.** This is enforced with a composite foreign key `(device_id, customer_id) → laptops(device_id, customer_id)`. With the default `MATCH SIMPLE`, the check is skipped when `device_id` is null.
- **Resolved tickets must have a resolution.** The spec requires a resolution for resolved tickets. `CHECK (status <> 'resolved' OR resolution IS NOT NULL)` enforces this, and open tickets may leave it empty.
- **Customers can have several agreements over time.** For example, CUST-002 has `AGR-002-2026A` until 2026-09-30 and then `AGR-002-2026B`. The current agreement is chosen by date (see [queries](#common-queries)), not stored as a flag. `valid_until` is inclusive, as stated in the PDFs.
- **The database is the one place guides are maintained.** The spec asks for one place to keep the current version of each guide. The `.md` files in `data/guides/` are only seed data for the first import. After that, guides are edited in the database and the files are not kept in sync.
- **One guide, several versions.** The same `guide_id` appears in several files (`GUIDE-101` has v1.0 archived, v2.0 published and v3.0 draft). Each version is its own row with a surrogate `id`, plus `UNIQUE (guide_id, version)`. A partial unique index allows at most one `published` version per `guide_id`.
- **Guide sections** split each guide version at its `##` headings, so search results can point to a specific heading. The full Markdown is also kept in `guides.body_md`, so the client can render the whole guide without putting it back together.
- **Agreement PDFs are stored in PostgreSQL as `bytea`.** The dataset is small (4 files, about 30 KB each), so everything lives in one database with one backup. The API container stays stateless and can be rebuilt without losing files.

## Tables

### customers

| Column | Type | Constraints | Example |
|---|---|---|---|
| `customer_id` | `text` | PK | `CUST-002` |
| `organisation_name` | `text` | NOT NULL | `West Quay Accounting` |
| `support_email` | `text` | NOT NULL | `it@westquay.example` |
| `site` | `text` | NOT NULL | `Central Office` |

### laptops

| Column | Type | Constraints | Example |
|---|---|---|---|
| `device_id` | `text` | PK | `LT-1042` |
| `customer_id` | `text` | NOT NULL, FK → `customers` | `CUST-002` |
| `manufacturer` | `text` | NOT NULL | `Dell` |
| `model` | `text` | NOT NULL | `Latitude 5450` |
| `serial_number` | `text` | NOT NULL, UNIQUE | `EI-SAMPLE-1042` |
| `operating_system` | `text` | NOT NULL | `Windows 11 Pro` |
| `site` | `text` | NOT NULL | `Central Office` |
| `status` | `text` | NOT NULL, one of `active`, `in_repair`, `retired` | `active` |

Also `UNIQUE (device_id, customer_id)`. The composite foreign key from `tickets` needs it.

### tickets

| Column | Type | Constraints | Example |
|---|---|---|---|
| `ticket_id` | `text` | PK | `HD-218` |
| `customer_id` | `text` | NOT NULL, FK → `customers` | `CUST-002` |
| `device_id` | `text` | **nullable** | `LT-1042` / `NULL` |
| `opened_at` | `timestamptz` | NOT NULL | `2026-11-13T14:05:00+02:00` |
| `title` | `text` | NOT NULL | `Laptop will not start` |
| `description` | `text` | NOT NULL | |
| `status` | `text` | NOT NULL, one of `open`, `resolved` | `resolved` |
| `resolution` | `text` | required when `status = 'resolved'`, may be null while open | |

Foreign key `(device_id, customer_id) → laptops (device_id, customer_id)`.

### agreements

| Column | Type | Constraints | Example |
|---|---|---|---|
| `agreement_id` | `text` | PK | `AGR-002-2026B` |
| `customer_id` | `text` | NOT NULL, FK → `customers` | `CUST-002` |
| `title` | `text` | NOT NULL | `Premium IT support` |
| `support_plan` | `text` | NOT NULL | `Premium` |
| `valid_from` | `date` | NOT NULL | `2026-10-01` |
| `valid_until` | `date` | NOT NULL, inclusive, `>= valid_from` | `2027-09-30` |
| `loan_coverage` | `text` | NOT NULL, one of `none`, `on_request`, `included` | `included` |
| `pdf` | `bytea` | NOT NULL | *(file contents)* |
| `pdf_filename` | `text` | NOT NULL | `agr-002-2026b.pdf` |

`loan_coverage` records what the "Loan laptop coverage" section of each PDF says. It has three values instead of a yes/no (see [Changes from issue #5](#changes-from-issue-5)):

| Value | Meaning | Shown to the technician as |
|---|---|---|
| `none` | No loan laptop in the agreement | Not included |
| `on_request` | A loan laptop can be requested but needs approval and depends on availability | Possible, needs approval |
| `included` | A loan laptop is part of the agreement | Included |

The sample agreements map like this:

| Agreement | PDF wording | `loan_coverage` |
|---|---|---|
| AGR-001-2026 | Separately quoted service, no loan entitlement | `none` |
| AGR-002-2026A | Can be requested during staffed hours, subject to approval | `on_request` |
| AGR-002-2026B | One loan laptop included | `included` |
| AGR-003-2026 | May be approved during staffed hours, subject to availability | `on_request` |

The import reads the value from the `loan_coverage` column in `data/sample/agreement-index.csv`, so it never has to parse the PDFs. If an agreement PDF changes, update this column by hand to match.

### guides

One row per guide **version**.

| Column | Type | Constraints | Example |
|---|---|---|---|
| `id` | `integer` | PK, generated identity | `1` |
| `guide_id` | `text` | NOT NULL | `GUIDE-101` |
| `version` | `text` | NOT NULL | `2.0` |
| `title` | `text` | NOT NULL | `Loan device policy` |
| `status` | `text` | NOT NULL, one of `draft`, `published`, `archived` | `published` |
| `effective_from` | `date` | nullable (drafts have none) | `2026-11-16` |
| `effective_until` | `date` | nullable (open-ended) | `2026-11-15` |
| `updated_on` | `date` | nullable (front matter `updated`) | `2026-11-19` |
| `body_md` | `text` | NOT NULL, Markdown without front matter | |

- `UNIQUE (guide_id, version)`
- Partial unique index on `guide_id WHERE status = 'published'`, so each guide has at most one published version

### guide_sections

| Column | Type | Constraints | Example |
|---|---|---|---|
| `id` | `integer` | PK, generated identity | |
| `guide_version_id` | `integer` | NOT NULL, FK → `guides(id)` ON DELETE CASCADE | |
| `position` | `integer` | NOT NULL, 1-based order in the guide | `1` |
| `heading` | `text` | NOT NULL, the `##` heading text | `Eligibility and stock` |
| `body_md` | `text` | NOT NULL, text up to the next `##` | |

`UNIQUE (guide_version_id, position)`.

### loan_devices (optional)

> **Optional for now.** This table holds the loan laptop stock snapshot from `data/optional/loan-inventory.csv`. It supports the Friday-evening loan laptop scenario, but none of the current features need it. Create it only if loan stock becomes part of the scope.

| Column | Type | Constraints | Example |
|---|---|---|---|
| `loan_device_id` | `text` | PK | `LOAN-301` |
| `model` | `text` | NOT NULL | `Dell Latitude 5440` |
| `pickup_site` | `text` | NOT NULL | `Office B` |
| `status` | `text` | NOT NULL, one of `available`, `reserved`, `in_use`, `in_repair` | `available` |
| `last_checked_at` | `timestamptz` | NOT NULL | `2026-11-20T15:45:00+02:00` |

The data is a snapshot, not live stock. The guides and agreements say a technician must confirm availability before promising a unit, so the client should show `last_checked_at` next to the status.

## Schema (DDL)

```sql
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
    UNIQUE (device_id, customer_id)
);

CREATE TABLE tickets (
    ticket_id   text PRIMARY KEY CHECK (ticket_id ~ '^HD-[0-9]{3,}$'),
    customer_id text NOT NULL REFERENCES customers,
    device_id   text,
    opened_at   timestamptz NOT NULL,
    title       text NOT NULL,
    description text NOT NULL,
    status      text NOT NULL CHECK (status IN ('open', 'resolved')),
    resolution  text,
    CHECK (status <> 'resolved' OR resolution IS NOT NULL),
    FOREIGN KEY (device_id, customer_id) REFERENCES laptops (device_id, customer_id)
);

CREATE TABLE agreements (
    agreement_id  text PRIMARY KEY CHECK (agreement_id ~ '^AGR-[0-9]{3,}-[0-9]{4}[A-Z]?$'),
    customer_id   text NOT NULL REFERENCES customers,
    title         text NOT NULL,
    support_plan  text NOT NULL,
    valid_from    date NOT NULL,
    valid_until   date NOT NULL,
    loan_coverage text NOT NULL CHECK (loan_coverage IN ('none', 'on_request', 'included')),
    pdf           bytea NOT NULL,
    pdf_filename  text NOT NULL,
    CHECK (valid_until >= valid_from)
);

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

-- Optional for now: create only if loan stock is in scope
CREATE TABLE loan_devices (
    loan_device_id  text PRIMARY KEY CHECK (loan_device_id ~ '^LOAN-[0-9]{3,}$'),
    model           text NOT NULL,
    pickup_site     text NOT NULL,
    status          text NOT NULL CHECK (status IN ('available', 'reserved', 'in_use', 'in_repair')),
    last_checked_at timestamptz NOT NULL
);
```

## Common queries

Current agreement for a customer (dates are in Europe/Helsinki, as stated in the agreements):

```sql
SELECT *
FROM agreements
WHERE customer_id = $1
  AND (now() AT TIME ZONE 'Europe/Helsinki')::date BETWEEN valid_from AND valid_until;
```

Published version of each guide:

```sql
SELECT * FROM guides WHERE status = 'published';
```

## Changes from issue #5

- **Loan coverage has three values instead of yes/no.** Issue #5 asks for a "loan laptop included" field on agreements. The sample PDFs have a middle case: AGR-002-2026A and AGR-003-2026 allow a loan laptop on request, subject to approval and availability. A boolean would show these as either "not possible" or "entitled", and both are wrong. The column is `loan_coverage` with the values `none`, `on_request` and `included`.
- **`loan_coverage` column added to `data/sample/agreement-index.csv`.** The PDFs were the only place this information existed. The value is now in the CSV, filled in by hand from each PDF's "Loan laptop coverage" section, so the import doesn't need to parse PDFs.
- **`loan_devices` table added, optional for now.** It isn't in the issue's table list. See [Loan devices (optional)](#loan_devices-optional).

## Open questions

- **RAG:** undecided. If it's added, embeddings would probably go on `guide_sections` (and possibly on extracted agreement text). The tables above don't need to change for that; it would only add columns or tables.
- **Links between guides:** undecided. Guide Markdown links to other guides by file name, e.g. `[after-hours procedure](after-hours-support.md)` in the ticket handover guide. Once guides live in the database there are no files, so these links go nowhere. Possible fixes:
  - The import script rewrites each link to the target guide's `guide_id` (e.g. `GUIDE-103`), and the client opens that guide when a link is clicked.
  - The client recognises links ending in `.md` and looks up the matching guide itself.

  This doesn't affect the tables. Decide it when the import script or the client's guide viewer is built.
