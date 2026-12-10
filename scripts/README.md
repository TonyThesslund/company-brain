# scripts

Helper scripts.

## `import_sample_data.py`

Loads the sample data from [`data/`](../data/README.md) into the database.

- **Replaces all rows.** The tables are emptied and reloaded in one transaction, so you can run the script again at any time. If anything fails, nothing is changed.
- **Needs the schema** from [`api/migrations/`](../api/migrations/README.md) to exist already.
- **Uses the API's Python environment**, which has `psycopg` installed (see [`api/README.md`](../api/README.md)).

From the repository root, with the API's virtual environment active:

```sh
export DATABASE_URL=postgresql://company_brain:change-me@localhost:5432/company_brain
python scripts/import_sample_data.py
```

| Option | Description |
|---|---|
| `--database-url URL` | Database to load into. Defaults to `$DATABASE_URL`. |
| `--data-dir DIR` | Sample data directory. Defaults to `data/` in the repository. |
| `--with-loan-devices` | Also load `data/optional/loan-inventory.csv`. Needs `optional_loan_devices.sql` to have been run. |

What it loads:

| Source | Table |
|---|---|
| `data/sample/customers.csv` | `customers` |
| `data/sample/laptops.csv` | `laptops` |
| `data/sample/support-tickets.json` | `tickets` |
| `data/sample/agreement-index.csv` + the PDFs it points to | `agreements` (PDFs stored as `bytea`) |
| `data/guides/**/*.md` | `guides` (one row per version) and `guide_sections` (one row per `##` section) |
| `data/optional/loan-inventory.csv` | `loan_devices` (only with `--with-loan-devices`) |

How guides are processed:

- The front matter (`id`, `title`, `version`, `status`, `effective_from`, `effective_until`, `updated`) goes into the `guides` columns.
- The `# Title` line is removed from `body_md`, because the title has its own column.
- **Links to other guides are rewritten** from file names to app routes, e.g. `after-hours-support.md` becomes `/guides/GUIDE-103` (see [`docs/api.md`](../docs/api.md#guide)). A link to a guide file that doesn't exist stops the import.
