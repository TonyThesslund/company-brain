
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
