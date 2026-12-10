"""Load the sample data from data/ into the Company Brain database.

Replaces all existing rows: the tables are emptied and reloaded in one transaction,
so the script can be run again at any time and either fully succeeds or changes nothing.

Usage (with the API's virtual environment active, from the repository root):

    python scripts/import_sample_data.py
    python scripts/import_sample_data.py --with-loan-devices
    python scripts/import_sample_data.py --database-url postgresql://... --data-dir data

The database URL defaults to the DATABASE_URL environment variable.
The schema must already exist (api/migrations/001_initial_schema.sql).
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path

import psycopg

REPO_ROOT = Path(__file__).resolve().parent.parent

# Matches a Markdown link target ending in .md, with an optional #anchor: ](path/to/file.md#part)
MD_LINK = re.compile(r"\]\((?P<path>[^)\s]+\.md)(?P<anchor>#[^)\s]*)?\)")


@dataclass
class GuideFile:
    path: Path
    meta: dict[str, str]
    body_md: str  # Markdown without front matter and without the "# Title" line


# ---------------------------------------------------------------- reading files


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def parse_guide(path: Path) -> GuideFile:
    """Split a guide into its front matter (simple `key: value` lines) and its body."""
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    match = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.DOTALL)
    if not match:
        raise ValueError(f"{path}: missing front matter")
    front, body = match.groups()

    meta: dict[str, str] = {}
    for line in front.splitlines():
        if not line.strip():
            continue
        key, sep, value = line.partition(":")
        if not sep:
            raise ValueError(f"{path}: can't parse front matter line {line!r}")
        meta[key.strip()] = value.strip().strip('"').strip("'")

    for key in ("id", "title", "version", "status"):
        if key not in meta:
            raise ValueError(f"{path}: front matter is missing {key!r}")

    # Drop the "# Title" line: the title is stored in its own column (docs/api.md).
    body = re.sub(r"^\s*# [^\n]*\n", "", body, count=1).strip() + "\n"
    return GuideFile(path=path, meta=meta, body_md=body)


def rewrite_guide_links(body: str, guide_ids_by_file: dict[str, str], source: Path) -> str:
    """Turn links to other guide files into in-app routes.

    For example `after-hours-support.md` becomes `/guides/GUIDE-103`.
    """

    def replace(match: re.Match[str]) -> str:
        filename = Path(match["path"]).name
        guide_id = guide_ids_by_file.get(filename)
        if guide_id is None:
            raise ValueError(f"{source}: link to unknown guide file {match['path']!r}")
        return f"](/guides/{guide_id}{match['anchor'] or ''})"

    return MD_LINK.sub(replace, body)


def split_sections(body: str) -> list[tuple[str, str]]:
    """Split a guide body at its `## ` headings into (heading, text) pairs."""
    sections: list[tuple[str, str]] = []
    heading: str | None = None
    lines: list[str] = []
    for line in body.splitlines():
        if line.startswith("## "):
            if heading is not None:
                sections.append((heading, "\n".join(lines).strip()))
            heading, lines = line[3:].strip(), []
        elif heading is not None:
            lines.append(line)
        elif line.strip():
            raise ValueError(f"text before the first '## ' heading: {line!r}")
    if heading is not None:
        sections.append((heading, "\n".join(lines).strip()))
    return sections


# ---------------------------------------------------------------- loading


def load(conn: psycopg.Connection, data_dir: Path, with_loan_devices: bool) -> dict[str, int]:
    counts: dict[str, int] = {}
    tables = "guide_sections, guides, tickets, agreements, laptops, customers"
    if with_loan_devices:
        tables += ", loan_devices"

    with conn.cursor() as cur:
        cur.execute(f"TRUNCATE {tables} RESTART IDENTITY")

        customers = read_csv(data_dir / "sample" / "customers.csv")
        cur.executemany(
            "INSERT INTO customers (customer_id, organisation_name, support_email, site) "
            "VALUES (%(customer_id)s, %(organisation_name)s, %(support_email)s, %(site)s)",
            customers,
        )
        counts["customers"] = len(customers)

        laptops = read_csv(data_dir / "sample" / "laptops.csv")
        cur.executemany(
            "INSERT INTO laptops (device_id, customer_id, manufacturer, model, serial_number,"
            " operating_system, site, status) VALUES (%(device_id)s, %(customer_id)s,"
            " %(manufacturer)s, %(model)s, %(serial_number)s, %(operating_system)s, %(site)s,"
            " %(status)s)",
            laptops,
        )
        counts["laptops"] = len(laptops)

        tickets = json.loads((data_dir / "sample" / "support-tickets.json").read_text("utf-8"))
        cur.executemany(
            "INSERT INTO tickets (ticket_id, customer_id, device_id, opened_at, title,"
            " description, status, resolution) VALUES (%(ticket_id)s, %(customer_id)s,"
            " %(device_id)s, %(opened_at)s, %(title)s, %(description)s, %(status)s,"
            " %(resolution)s)",
            tickets,
        )
        counts["tickets"] = len(tickets)

        agreements = read_csv(data_dir / "sample" / "agreement-index.csv")
        for row in agreements:
            pdf_path = data_dir / row["pdf_path"]
            cur.execute(
                "INSERT INTO agreements (agreement_id, customer_id, title, support_plan,"
                " valid_from, valid_until, loan_coverage, pdf, pdf_filename) VALUES"
                " (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                (
                    row["agreement_id"],
                    row["customer_id"],
                    row["title"],
                    row["support_plan"],
                    row["valid_from"],
                    row["valid_until"],
                    row["loan_coverage"],
                    pdf_path.read_bytes(),
                    pdf_path.name,
                ),
            )
        counts["agreements"] = len(agreements)

        guides = [parse_guide(p) for p in sorted((data_dir / "guides").rglob("*.md"))]
        guide_ids_by_file = {g.path.name: g.meta["id"] for g in guides}
        section_count = 0
        for guide in guides:
            body = rewrite_guide_links(guide.body_md, guide_ids_by_file, guide.path)
            cur.execute(
                "INSERT INTO guides (guide_id, version, title, status, effective_from,"
                " effective_until, updated_on, body_md) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)"
                " RETURNING id",
                (
                    guide.meta["id"],
                    guide.meta["version"],
                    guide.meta["title"],
                    guide.meta["status"],
                    guide.meta.get("effective_from"),
                    guide.meta.get("effective_until"),
                    guide.meta.get("updated"),
                    body,
                ),
            )
            (guide_version_id,) = cur.fetchone()
            try:
                sections = split_sections(body)
            except ValueError as e:
                raise ValueError(f"{guide.path}: {e}") from e
            cur.executemany(
                "INSERT INTO guide_sections (guide_version_id, position, heading, body_md)"
                " VALUES (%s, %s, %s, %s)",
                [
                    (guide_version_id, position, heading, text)
                    for position, (heading, text) in enumerate(sections, start=1)
                ],
            )
            section_count += len(sections)
        counts["guides"] = len(guides)
        counts["guide_sections"] = section_count

        if with_loan_devices:
            loan_devices = read_csv(data_dir / "optional" / "loan-inventory.csv")
            cur.executemany(
                "INSERT INTO loan_devices (loan_device_id, model, pickup_site, status,"
                " last_checked_at) VALUES (%(loan_device_id)s, %(model)s, %(pickup_site)s,"
                " %(status)s, %(last_checked_at)s)",
                loan_devices,
            )
            counts["loan_devices"] = len(loan_devices)

    return counts


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument(
        "--database-url",
        default=os.environ.get("DATABASE_URL"),
        help="PostgreSQL connection string (default: $DATABASE_URL)",
    )
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=REPO_ROOT / "data",
        help="Sample data directory (default: data/ in the repository)",
    )
    parser.add_argument(
        "--with-loan-devices",
        action="store_true",
        help="Also load data/optional/loan-inventory.csv (needs optional_loan_devices.sql)",
    )
    args = parser.parse_args()

    if not args.database_url:
        parser.error("no database URL: set DATABASE_URL or pass --database-url")

    try:
        # One transaction: commits on success, rolls back everything on any error.
        with psycopg.connect(args.database_url) as conn:
            counts = load(conn, args.data_dir, args.with_loan_devices)
    except (psycopg.Error, ValueError, OSError, KeyError) as e:
        print(f"Import failed, nothing was changed: {e}", file=sys.stderr)
        return 1

    for table, count in counts.items():
        print(f"{table:15} {count:3}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
