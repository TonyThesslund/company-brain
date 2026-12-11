# Architecture

How the deployed Company Brain system fits together. The infra work in [`deploy/`](../deploy/README.md) is built from this document.

## Overview

```mermaid
flowchart LR
    client["Desktop client<br/>(Tauri)"]
    subgraph proxmox["Proxmox host"]
        nginx["LXC 1: Nginx<br/>reverse proxy<br/>:80"]
        api["LXC 2: FastAPI<br/>:8000"]
        db[("LXC 3: PostgreSQL<br/>:5432")]
    end
    client -- "HTTP :80<br/>/api/..." --> nginx
    nginx -- "HTTP :8000" --> api
    api -- "SQL :5432" --> db
```

- The **desktop client only talks to Nginx**, on port 80.
- **Nginx proxies `/api/...` to FastAPI** on port 8000. Nothing else is served.
- **Only FastAPI talks to PostgreSQL**, on port 5432. The database can't be reached from the client, from Nginx or from anywhere outside LXC 2.

## Containers

All three containers need **static IPs**, because the desktop client is configured with Nginx's address and Nginx and the API are configured with each other's addresses. In Proxmox, `pct config <id>` should show `ip=<address>/<prefix>` on the network interface, not `ip=dhcp`.

| Container | Hostname | IP | Listens on | Runs |
|---|---|---|---|---|
| LXC 1 | `harri-lamp-28` | `10.0.3.128` | `80/tcp` | Nginx |
| LXC 2 | `harri-lamp-29` | `10.0.3.129` | `8000/tcp` | FastAPI (Uvicorn), systemd service |
| LXC 3 | `harri-lamp-30` | `10.0.3.130` | `5432/tcp` | PostgreSQL |

> **TBD:** hostnames and IPs are placeholders until the infra owner confirms them. See [Open questions](#open-questions).

## Request flow

1. The client sends a request to `http://<LXC 1 IP>/api/...`. The base URL is a setting in the client, not hard-coded.
2. Nginx forwards any path under `/api/` to `http://<LXC 2 IP>:8000`, with the path unchanged, so FastAPI's routes start with `/api`. The exact routes are defined in the API contract (#7).
3. Any other path returns `404` from Nginx.
4. FastAPI queries PostgreSQL at `<LXC 3 IP>:5432` and returns JSON. For agreement PDFs it returns the file itself (`application/pdf`).

## Network access (firewall rules)

Everything that isn't listed here is blocked.

| From | To | Port | Purpose |
|---|---|---|---|
| Client network | LXC 1 (Nginx) | `80/tcp` | All client traffic |
| LXC 1 (Nginx) | LXC 2 (FastAPI) | `8000/tcp` | Proxied API requests |
| LXC 2 (FastAPI) | LXC 3 (PostgreSQL) | `5432/tcp` | Database queries |
| Admin machines | LXC 1–3 | `22/tcp` | SSH for maintenance |

Each container also limits access in its own configuration, so a single firewall mistake doesn't open the database:

- **FastAPI** listens on LXC 2's own IP, not on all interfaces. Only LXC 1 is allowed through to port 8000.
- **PostgreSQL** sets `listen_addresses` to LXC 3's IP. `pg_hba.conf` allows only LXC 2's IP, with password authentication, for the application's database user.

## Where data is stored

All application data lives in **PostgreSQL on LXC 3**. LXC 1 and LXC 2 keep no data, so they can be rebuilt at any time.

| Data | Stored in | Notes |
|---|---|---|
| Customers, laptops, tickets | PostgreSQL tables | See [data model](data-model.md) |
| Agreement metadata and PDFs | PostgreSQL, `agreements` table (PDFs as `bytea`) | No files on the API container |
| Support guides | PostgreSQL, `guides` and `guide_sections` tables | The database is the one place guides are maintained |
| Loan device stock *(optional)* | PostgreSQL, `loan_devices` table | Only if loan stock is in scope |
| Sample data | Git repository, `data/` | Seed data for the first import only |

Backups only need to cover LXC 3, e.g. a scheduled `pg_dump`.

## Security

### Transport: HTTP now, HTTPS later

The client talks to Nginx over plain **HTTP on port 80** for now. Traffic between the client and Nginx isn't encrypted, so anyone on the same network can read it.

**Planned:** move Nginx to HTTPS on port 443, with port 80 redirecting to it. This needs a certificate the desktop client trusts (from a self-signed or internal CA). The internal hops (Nginx → API → database) stay on the Proxmox network and are out of scope for TLS.

### Authentication

**Out of scope for now.** The assignment doesn't require authentication, so the first version has no login. The API is open to anyone who can reach LXC 1 on port 80, and the [firewall rules](#network-access-firewall-rules) are the only access control. Only deploy on a network where that's acceptable.

**If there's time later**, authentication can be added without changing the architecture. The options, from least to most work:

| Option | Work | What it gives |
|---|---|---|
| Shared API key | Small: Nginx or FastAPI checks one header, and the client sends a key from its settings | Keeps out anyone without the key. It doesn't identify individual technicians. |
| Per-user login (e.g. JWT) | Large: user accounts, a login endpoint, a login screen, token expiry | Knows which technician made each request |

Either option should come after [HTTPS](#transport-http-now-https-later). Over plain HTTP, anyone on the network can read a key or token and reuse it.

## Open questions

- **Static IPs and hostnames:** the infra owner needs to confirm the three containers have static IPs and fill in the [Containers](#containers) table.
- **HTTPS certificate:** self-signed or internal CA, and how the desktop client is made to trust it.
