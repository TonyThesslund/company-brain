# migrations

Plain SQL files that create and change the database schema. The schema is described in [`docs/data-model.md`](../../docs/data-model.md).

| File | What it does |
|---|---|
| `001_initial_schema.sql` | Creates all tables, constraints and indexes |
| `optional_loan_devices.sql` | **Optional.** Creates `loan_devices`. Run it only if loan stock is in scope. |

## Running

Run the numbered files in order, once each, on the target database:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f api/migrations/001_initial_schema.sql
```

Each file runs in a transaction, so a failed migration leaves the database unchanged.

To recreate an empty development database, drop and create it, then run the files again.

## Adding a migration

- Never edit a file that has already been run on a shared database. Add a new numbered file instead, e.g. `002_add_ticket_priority.sql`.
- Wrap it in `BEGIN;` … `COMMIT;`.
- Update `docs/data-model.md` in the same pull request.
