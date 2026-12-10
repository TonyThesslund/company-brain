"""Create the schema if it doesn't exist yet. Used by the `seed` service in compose.yaml.

Runs api/migrations/001_initial_schema.sql only when the `customers` table is missing, so it's
safe to run on every start. The sample data is loaded afterwards by import_sample_data.py.

Usage: python scripts/init_db.py <path to 001_initial_schema.sql>
The database URL is read from the DATABASE_URL environment variable.
"""

import os
import sys
from pathlib import Path

import psycopg


def main() -> int:
    migration = Path(sys.argv[1])
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        (exists,) = conn.execute("SELECT to_regclass('public.customers') IS NOT NULL").fetchone()
        if exists:
            print("Schema already exists, skipping migration")
        else:
            conn.execute(migration.read_text(encoding="utf-8"))
            print(f"Created schema from {migration.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
