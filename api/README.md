# api

Backend API (FastAPI). Runs on **LXC 2** behind Nginx and is the only service that talks to the database. The endpoints are defined in [`docs/api.md`](../docs/api.md).

| Path | Contents |
|---|---|
| `app/` | Application code: `main.py` (app setup), `config.py` (settings), `db.py` (connection pool), `models.py` (response models), `columns.py` (shared SQL column lists), `dates.py` (Helsinki date), `search.py` (search patterns), `routers/` (one file per endpoint group) |
| `migrations/` | Database schema as plain SQL files (see [`migrations/README.md`](migrations/README.md)) |
| `tests/` | API tests |

Stack: FastAPI, `psycopg` 3 with plain SQL queries, Pydantic for response models. Python 3.11 or newer.

## Run locally

From the `api/` directory:

```sh
python -m venv .venv
source .venv/bin/activate        # Windows (Git Bash): source .venv/Scripts/activate
pip install -e ".[dev]"
cp .env.example .env             # then set DATABASE_URL
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`:

- `http://localhost:8000/api/health`: API and database status
- `http://localhost:8000/api/docs`: interactive API docs

### Local database with Docker

```sh
docker run -d --name company-brain-db -p 5432:5432 \
  -e POSTGRES_USER=company_brain -e POSTGRES_PASSWORD=change-me -e POSTGRES_DB=company_brain \
  postgres:16
psql postgresql://company_brain:change-me@localhost:5432/company_brain \
  -v ON_ERROR_STOP=1 -f migrations/001_initial_schema.sql
```

If `psql` isn't installed locally, run it inside the container instead:
`docker exec -i company-brain-db psql -U company_brain -v ON_ERROR_STOP=1 < migrations/001_initial_schema.sql`

## Settings

Read from environment variables, or from `.env` in the working directory:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string. Required. |
| `CORS_ORIGINS` | Comma-separated origins allowed to call the API: the Vite dev server and the Tauri app. See `.env.example`. |

## Tests

The tests run against a real PostgreSQL database. At the start of each run, they drop its tables, run the migration and load the sample data with [`scripts/import_sample_data.py`](../scripts/README.md). Today's date is fixed to Friday 2026-11-20, the day of the spec scenario, so agreement `validity` doesn't change over time.

Create the test database once (with the local Docker database from above):

```sh
docker exec company-brain-db createdb -U company_brain company_brain_test
```

Then, from `api/` with the virtual environment active:

```sh
pytest
```

The tests use `postgresql://company_brain:change-me@127.0.0.1:5432/company_brain_test` by default. Set `TEST_DATABASE_URL` to use another database. **Its name must end in `_test`**, because the tests drop all its tables.

## Formatting and linting

```sh
ruff format .
ruff check .
```
