
# PostgreSQL Deployment – LXC 3

## Server information

- OS: Debian GNU/Linux 13
- Hostname: harri-lamp-30
- Internal IP: 10.0.3.130
- PostgreSQL port: 5432

## Database

- Database: company_brain
- Application user: company_brain_app
- Password: Configured manually; stored in LXC 2 API environment file only.

## Installation

Install PostgreSQL using Debian packages:

```bash
apt update
apt install postgresql postgresql-client -y
```

## Create the database

The PostgreSQL cluster on this container was initialised without a UTF-8
locale, so a plain `CREATE DATABASE` gets the encoding `SQL_ASCII`. With
`SQL_ASCII`, psycopg returns text columns as bytes and the API fails with
`500`. Always set the encoding explicitly. `TEMPLATE template0` is required,
because PostgreSQL only allows a different encoding when copying from
`template0`.

The container has no `sudo`, so run the commands as root with `runuser`.

Create the application user if it doesn't exist yet. Use the password from
`DATABASE_URL` in `/etc/company-brain/api.env` on LXC 2. Never commit it.

```bash
runuser -u postgres -- psql -c "CREATE ROLE company_brain_app LOGIN PASSWORD '<password>';"
```

Create the database:

```bash
runuser -u postgres -- psql <<'SQL'
CREATE DATABASE company_brain
  OWNER company_brain_app
  ENCODING 'UTF8' LC_COLLATE 'C.UTF-8' LC_CTYPE 'C.UTF-8'
  TEMPLATE template0;
SQL
```

Check the encoding. The `company_brain` row must show `UTF8`:

```bash
runuser -u postgres -- psql -c "SELECT datname, pg_encoding_to_char(encoding) AS encoding, datcollate FROM pg_database;"
```

Then load the schema and sample data (see [Schema and sample data](#schema-and-sample-data)).

## Network configuration

PostgreSQL listens only on:

```ini
listen_addresses = '10.0.3.130'
```

## Authentication

The following rule in pg_hba.conf allows the API container:

```ini
host company_brain company_brain_app 10.0.3.129/32 scram-sha-256
```

Other remote containers are not permitted.

Password encryption:

```ini
password_encryption = scram-sha-256
```

## Security

- PostgreSQL is not forwarded through vamk.net.
- Only LXC 2 is allowed to authenticate as the application user.
- The application password must never be committed to Git.
- The password is configured in the API environment file on LXC 2.

## Connection test

Run from LXC 2:

```bash
psql -h 10.0.3.130 -p 5432 \
  -U company_brain_app -d company_brain -W
```

A successful connection confirms that the API container can reach PostgreSQL.

## Schema and sample data

The database schema and sample data are loaded from LXC 2 as part of deployment issue #33.
Run as root on LXC 2, after creating the database:

```bash
set -a; . /etc/company-brain/api.env; set +a
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f /opt/company-brain/api/migrations/001_initial_schema.sql
/opt/company-brain/api/.venv/bin/python /opt/company-brain/scripts/import_sample_data.py
```

To rebuild the database, stop the API on LXC 2 first (`systemctl stop company-brain-api`),
drop and create the database as above, load the data, then start the API again.
