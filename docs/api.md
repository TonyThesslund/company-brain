# API contract

The HTTP API between the desktop client and the FastAPI backend. The client and the API are built against this document. Once the API is implemented, FastAPI's generated OpenAPI schema becomes the source of truth. It must be served at `/api/openapi.json` (with the docs page at `/api/docs`), because Nginx only forwards `/api/` paths and FastAPI's defaults are `/openapi.json` and `/docs`, and this document is kept only as an overview.

Related: [data model](data-model.md), [architecture](architecture.md).

## Conventions

- **Base URL:** `http://<LXC 1 IP>`. The client reads it from its settings. All paths start with `/api`, and Nginx forwards them unchanged. There is no version number in the path.
- **Format:** responses are JSON (UTF-8), except the agreement PDF.
- **Field names** are the same as the column names in the [data model](data-model.md), e.g. `organisation_name`, `valid_until`, `opened_at`.
- **IDs in paths** are the exact IDs from the [ID formats](data-model.md#id-formats), e.g. `/api/laptops/LT-1042`. They are case-sensitive: `/api/laptops/lt-1042` returns 404.
- **Dates** are `YYYY-MM-DD`. **Timestamps** are ISO 8601 with a UTC offset, e.g. `2026-11-20T17:30:00+02:00`.
- **Lists** are JSON arrays. An empty result is `[]` with status 200, not 404.
- **Authentication:** none for now (see [architecture](architecture.md#authentication)).

## Errors

Errors use FastAPI's default format:

```json
{ "detail": "No laptop found with ID LT-9999" }
```

| Status | When |
|---|---|
| `200` | Success |
| `404` | The ID in the path doesn't exist or doesn't match its ID format |
| `422` | Invalid query or body, e.g. a missing `q`. FastAPI returns `detail` as a list of validation errors. |
| `500` | Unexpected server error |
| `502` / `504` | Returned by Nginx when the API is down or doesn't respond |

The client only needs the status code and, for display, `detail` when it is a string.

## Objects

### Customer

```json
{
  "customer_id": "CUST-002",
  "organisation_name": "West Quay Accounting",
  "support_email": "it@westquay.example",
  "site": "Central Office"
}
```

### Laptop

```json
{
  "device_id": "LT-1042",
  "customer_id": "CUST-002",
  "manufacturer": "Dell",
  "model": "Latitude 5450",
  "serial_number": "EI-SAMPLE-1042",
  "operating_system": "Windows 11 Pro",
  "site": "Central Office",
  "status": "in_repair"
}
```

`status` is one of `active`, `in_repair`, `retired`.

**Laptop with customer** is a Laptop with an extra `customer` field holding the full Customer object. Every laptop has a customer, so `customer` is never `null`.

### Ticket

```json
{
  "ticket_id": "HD-230",
  "customer_id": "CUST-002",
  "device_id": "LT-1042",
  "opened_at": "2026-11-20T17:30:00+02:00",
  "title": "Laptop fails on Friday evening",
  "description": "Laptop stays off with an approved charger connected directly. Customer needs a loan laptop for Monday morning. No loan unit has been allocated.",
  "status": "open",
  "resolution": null
}
```

- `status` is `open` or `resolved`.
- `device_id` is `null` for tickets with no laptop, e.g. sign-in problems.
- `resolution` is `null` while the ticket is open and always set once it's resolved.

### Agreement

```json
{
  "agreement_id": "AGR-002-2026B",
  "customer_id": "CUST-002",
  "title": "Premium IT support",
  "support_plan": "Premium",
  "valid_from": "2026-10-01",
  "valid_until": "2027-09-30",
  "validity": "current",
  "loan_coverage": "included",
  "pdf_url": "/api/agreements/AGR-002-2026B/pdf"
}
```

- `valid_until` is inclusive.
- `validity` is worked out by the API from today's date in Europe/Helsinki: `current`, `expired` or `upcoming`. It isn't stored in the database. The client shows it instead of comparing dates itself.
- `loan_coverage` is `none`, `on_request` or `included` (see [data model](data-model.md#agreements)).
- `pdf_url` is a path. The client adds its base URL in front.

### Guide summary

Returned by guide search.

```json
{
  "guide_id": "GUIDE-103",
  "title": "After-hours support",
  "version": "1.0",
  "effective_from": "2026-10-01"
}
```

### Guide

```json
{
  "guide_id": "GUIDE-103",
  "title": "After-hours support",
  "version": "1.0",
  "status": "published",
  "effective_from": "2026-10-01",
  "effective_until": null,
  "body_md": "## Check the agreement\nThe Service Desk is staffed from 08:00 to 16:00 on weekdays in Europe/Helsinki. ...\n\n## Escalate eligible cases\nUse the internal duty queue. ..."
}
```

- `version` is a string (`"2.0"`), not a number.
- `body_md` is the guide's Markdown without the front matter and without the `# Title` line, because `title` is its own field.
- **Links to other guides** in `body_md` are `/guides/{guide_id}` (e.g. `/guides/GUIDE-103`). The client already opens links starting with `/` as in-app routes. The sample files link by file name (`after-hours-support.md`), so these links have to be rewritten, either by the import script or by the API. Which one does it is still open in the [data model](data-model.md#open-questions), but the API's output is fixed by this rule.
- Only the **published** version is returned. Drafts and archived versions are never returned.

## Endpoints

| Method | Path | Returns |
|---|---|---|
| `GET` | [`/api/health`](#get-apihealth) | Health status |
| `GET` | [`/api/customers?q=`](#get-apicustomersq) | Customer[] |
| `GET` | [`/api/customers/{customer_id}`](#get-apicustomerscustomer_id) | Customer |
| `GET` | [`/api/customers/{customer_id}/laptops`](#get-apicustomerscustomer_idlaptops) | Laptop[] |
| `GET` | [`/api/customers/{customer_id}/agreements`](#get-apicustomerscustomer_idagreements) | Agreement[] |
| `GET` | [`/api/customers/{customer_id}/tickets`](#get-apicustomerscustomer_idtickets) | Ticket[] |
| `GET` | [`/api/laptops?q=`](#get-apilaptopsq) | Laptop with customer[] |
| `GET` | [`/api/laptops/{device_id}`](#get-apilaptopsdevice_id) | Laptop with customer |
| `GET` | [`/api/laptops/{device_id}/tickets`](#get-apilaptopsdevice_idtickets) | Ticket[] |
| `GET` | [`/api/agreements/{agreement_id}`](#get-apiagreementsagreement_id) | Agreement |
| `GET` | [`/api/agreements/{agreement_id}/pdf`](#get-apiagreementsagreement_idpdf) | PDF file |
| `GET` | [`/api/guides?q=`](#get-apiguidesq) | Guide summary[] |
| `GET` | [`/api/guides/{guide_id}`](#get-apiguidesguide_id) | Guide |
| `POST` | [`/api/ask`](#post-apiask-pending-42) | **Pending #42** |

### `GET /api/health`

Checks that the API is running and can reach the database. It's used by deployment checks (#33, #34) and can be used by the client to test its base URL setting.

```json
{ "status": "ok", "database": "ok" }
```

If the database can't be reached, the API returns status `503` with `"database": "unreachable"`.

### `GET /api/customers?q=`

Search customers by organisation name or customer ID.

| Parameter | Required | Description |
|---|---|---|
| `q` | yes, at least 1 character | Text to search for. Matches part of `customer_id` or `organisation_name`, ignoring case. |

The results are sorted by `customer_id`.

`GET /api/customers?q=quay`

```json
[
  {
    "customer_id": "CUST-002",
    "organisation_name": "West Quay Accounting",
    "support_email": "it@westquay.example",
    "site": "Central Office"
  }
]
```

### `GET /api/customers/{customer_id}`

Returns one [Customer](#customer), or 404.

`GET /api/customers/CUST-002` returns the Customer example above.

### `GET /api/customers/{customer_id}/laptops`

The customer's laptops, sorted by `device_id`. Returns 404 if the customer doesn't exist.

`GET /api/customers/CUST-002/laptops`

```json
[
  {
    "device_id": "LT-1041",
    "customer_id": "CUST-002",
    "manufacturer": "Dell",
    "model": "Latitude 5450",
    "serial_number": "EI-SAMPLE-1041",
    "operating_system": "Windows 11 Pro",
    "site": "Central Office",
    "status": "active"
  },
  {
    "device_id": "LT-1042",
    "customer_id": "CUST-002",
    "manufacturer": "Dell",
    "model": "Latitude 5450",
    "serial_number": "EI-SAMPLE-1042",
    "operating_system": "Windows 11 Pro",
    "site": "Central Office",
    "status": "in_repair"
  }
]
```

(Shortened. CUST-002 has four laptops.)

### `GET /api/customers/{customer_id}/agreements`

The customer's agreements, newest `valid_from` first. Returns 404 if the customer doesn't exist.

`GET /api/customers/CUST-002/agreements` (on 2026-12-10)

```json
[
  {
    "agreement_id": "AGR-002-2026B",
    "customer_id": "CUST-002",
    "title": "Premium IT support",
    "support_plan": "Premium",
    "valid_from": "2026-10-01",
    "valid_until": "2027-09-30",
    "validity": "current",
    "loan_coverage": "included",
    "pdf_url": "/api/agreements/AGR-002-2026B/pdf"
  },
  {
    "agreement_id": "AGR-002-2026A",
    "customer_id": "CUST-002",
    "title": "Business IT support",
    "support_plan": "Business",
    "valid_from": "2026-01-01",
    "valid_until": "2026-09-30",
    "validity": "expired",
    "loan_coverage": "on_request",
    "pdf_url": "/api/agreements/AGR-002-2026A/pdf"
  }
]
```

### `GET /api/customers/{customer_id}/tickets`

The customer's tickets, newest `opened_at` first, including tickets with no laptop. Returns 404 if the customer doesn't exist.

`GET /api/customers/CUST-002/tickets` returns a list of [Ticket](#ticket) objects.

### `GET /api/laptops?q=`

Search laptops.

| Parameter | Required | Description |
|---|---|---|
| `q` | yes, at least 1 character | Text to search for. Matches part of `device_id`, `serial_number`, `manufacturer` or `model`, ignoring case. |

The results are sorted by `device_id` and include each laptop's customer.

`GET /api/laptops?q=1042`

```json
[
  {
    "device_id": "LT-1042",
    "customer_id": "CUST-002",
    "manufacturer": "Dell",
    "model": "Latitude 5450",
    "serial_number": "EI-SAMPLE-1042",
    "operating_system": "Windows 11 Pro",
    "site": "Central Office",
    "status": "in_repair",
    "customer": {
      "customer_id": "CUST-002",
      "organisation_name": "West Quay Accounting",
      "support_email": "it@westquay.example",
      "site": "Central Office"
    }
  }
]
```

### `GET /api/laptops/{device_id}`

Returns one laptop with its customer (the same shape as a search result), or 404.

`GET /api/laptops/LT-1042` returns the object inside the array above.

### `GET /api/laptops/{device_id}/tickets`

Tickets linked to the laptop, newest `opened_at` first. Returns 404 if the laptop doesn't exist.

`GET /api/laptops/LT-1042/tickets`

```json
[
  {
    "ticket_id": "HD-230",
    "customer_id": "CUST-002",
    "device_id": "LT-1042",
    "opened_at": "2026-11-20T17:30:00+02:00",
    "title": "Laptop fails on Friday evening",
    "description": "Laptop stays off with an approved charger connected directly. Customer needs a loan laptop for Monday morning. No loan unit has been allocated.",
    "status": "open",
    "resolution": null
  },
  {
    "ticket_id": "HD-218",
    "customer_id": "CUST-002",
    "device_id": "LT-1042",
    "opened_at": "2026-11-13T14:05:00+02:00",
    "title": "Laptop will not start",
    "description": "No startup screen and no charging light when docked.",
    "status": "resolved",
    "resolution": "Tested with an approved charger directly. The laptop charged and started. A replacement dock cable resolved the original issue."
  }
]
```

### `GET /api/agreements/{agreement_id}`

Returns one [Agreement](#agreement), or 404.

`GET /api/agreements/AGR-002-2026B` returns the Agreement example above.

### `GET /api/agreements/{agreement_id}/pdf`

Returns the agreement's PDF file, or 404.

| Header | Value |
|---|---|
| `Content-Type` | `application/pdf` |
| `Content-Disposition` | `inline; filename="agr-002-2026b.pdf"` |

The body is the raw file, not JSON. The client's PDF viewer loads it from the `pdf_url` of the Agreement.

### `GET /api/guides?q=`

Search the published guides.

| Parameter | Required | Description |
|---|---|---|
| `q` | no | Keywords, separated by spaces. A guide matches when **every** word appears somewhere in its title or content, ignoring case. For example, `after hours` matches "After-hours support". If `q` is left out or empty, all published guides are returned. |

The results are sorted by `title`.

`GET /api/guides?q=after hours`

```json
[
  {
    "guide_id": "GUIDE-103",
    "title": "After-hours support",
    "version": "1.0",
    "effective_from": "2026-10-01"
  }
]
```

### `GET /api/guides/{guide_id}`

Returns the published version of the guide, or 404 if the guide doesn't exist or has no published version.

`GET /api/guides/GUIDE-101` returns version `"2.0"`, which is published. It never returns the `"3.0"` draft or the archived `"1.0"`.

`GET /api/guides/GUIDE-103` returns the Guide example above.

### `POST /api/ask` (pending #42)

> **Not implemented. Pending #42.** The client's Ask page already calls this endpoint. Until #42 decides whether Ask is in scope, the API doesn't provide it, and requests to it return 404. The shape below documents what the client currently sends and expects.

Request:

```json
{ "question": "Does LT-1042's customer get a loan laptop?" }
```

Response:

```json
{
  "answer": "LT-1042 belongs to West Quay Accounting (CUST-002). Their current agreement, AGR-002-2026B, includes one loan laptop.",
  "sources": [
    { "type": "laptop", "id": "LT-1042", "label": "Laptop LT-1042", "link": "/laptops/LT-1042" },
    { "type": "agreement", "id": "AGR-002-2026B", "label": "Premium IT support (AGR-002-2026B)", "link": "/agreements/AGR-002-2026B" }
  ]
}
```

`sources[].type` is one of `customer`, `laptop`, `ticket`, `agreement`, `guide`, and `link` is a client route.

## The LT-1042 scenario

The scenario from the spec, as API calls:

1. `GET /api/laptops/LT-1042`: the laptop is `in_repair` and belongs to West Quay Accounting (`CUST-002`).
2. `GET /api/customers/CUST-002/agreements`: the agreement with `"validity": "current"` is `AGR-002-2026B`, with `"loan_coverage": "included"`.
3. `GET /api/agreements/AGR-002-2026B/pdf`: open the agreement PDF to read the details.
4. `GET /api/guides?q=after hours`, then `GET /api/guides/GUIDE-103`: the after-hours support guide.

## Not in the API

- **Loan devices:** `loan_devices` is optional in the data model, and no endpoint exposes it yet.
- **Writing data:** the API is read-only. Records change only through the import script.
