
# FastAPI Deployment – LXC 2

## Server information

- OS: Debian GNU/Linux 13
- Hostname: harri-lamp-29
- Internal IP: 10.0.3.129
- API port: 8000

## PostgreSQL connection

- Database server: 10.0.3.130
- Database port: 5432
- Database: company_brain
- User: company_brain_app

Credentials are stored in:

/etc/company-brain/api.env

Never commit database credentials to Git.

## Application installation

Repository location:

/opt/company-brain

Python virtual environment:

/opt/company-brain/api/.venv

Install dependencies:

```bash
cd /opt/company-brain/api
.venv/bin/pip install .
```

## Database setup

Load the initial schema:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
  -f api/migrations/001_initial_schema.sql
```

Import sample data:

```bash
api/.venv/bin/python scripts/import_sample_data.py
```

## Systemd service

Service name:

company-brain-api

Service configuration:

/etc/systemd/system/company-brain-api.service

Start:

```bash
systemctl start company-brain-api
```

Stop:

```bash
systemctl stop company-brain-api
```

Restart:

```bash
systemctl restart company-brain-api
```

Check status:

```bash
systemctl status company-brain-api
```

View logs:

```bash
journalctl -u company-brain-api -f
```

## Health check

```bash
curl http://10.0.3.129:8000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "database": "ok"
}
```

## Updating the application

Run as the company-brain Linux user:

```bash
git -C /opt/company-brain pull --ff-only

cd /opt/company-brain/api
.venv/bin/pip install .

systemctl restart company-brain-api
```

Verify the service:

```bash
systemctl status company-brain-api
curl http://10.0.3.129:8000/api/health
```

## Security

- FastAPI runs as company-brain, not root.
- Database credentials are stored outside Git.
- PostgreSQL is accessed through the internal network.
- systemd restarts the service after failures.
- The service starts automatically when LXC 2 boots.
