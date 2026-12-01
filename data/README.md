# data

Sample data that gets imported into the database.

Contents:

- `sample/` – `customers.csv`, `laptops.csv`, `support-tickets.json`, `agreement-index.csv`
- `agreements/` – support agreement PDFs
- `guides/` – support guides as Markdown (seed only; the database holds the current version)
  - `current/` – guides in use
  - `archive/` – superseded versions
  - `drafts/` – not yet published
- `optional/` – extra material: loan inventory (`.csv`/`.xlsx`) and a shift handover note

Use consistent IDs across all files so records link correctly (e.g. laptop `LT-1042` → its customer → agreements and tickets).
