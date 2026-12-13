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
- **Only FastAPI talks to PostgreSQL**, on port 5432. The database cannot be accessed directly from the client or Nginx.
- Internal container traffic is restricted using firewall rules and service-level access controls.

## Containers

All three containers have static IP addresses. The desktop client is configured with Nginx's address, and Nginx and the API use each other's addresses.

| Container | Hostname | IP | Listens on | Runs |
|---|---|---|---|---|
| LXC 1 | `harri-lamp-28` | `10.0.3.128` | `80/tcp` | Nginx |
| LXC 2 | `harri-lamp-29` | `10.0.3.129` | `8000/tcp` | FastAPI (Uvicorn), systemd service |
| LXC 3 | `harri-lamp-30` | `10.0.3.130` | `5432/tcp` | PostgreSQL |

All three containers run Debian GNU/Linux 13 (Trixie).

### External access

The school network forwards SSH and web traffic through `vamk.net`.

| Container | SSH command | External web address |
|---|---|---|
| LXC 1 | `ssh root@vamk.net -p 23028` | `http://vamk.net:33028/` |
| LXC 2 | `ssh root@vamk.net -p 23029` | `http://vamk.net:33029/` |
| LXC 3 | `ssh root@vamk.net -p 23030` | `http://vamk.net:33030/` |

SSH uses port 22 inside each container. The external SSH ports are forwarded by the school network.

The intended application entry point is Nginx on LXC 1.

## Request flow

1. The client sends a request to `http://10.0.3.128/api/...`. The base URL is a setting in the client, not hard-coded.
2. Nginx forwards any path under `/api/` to `http://10.0.3.129:8000`, with the path unchanged, so FastAPI's routes start with `/api`. The exact routes are defined in the API contract (#7).
3. Any other path returns `404` from Nginx.
4. FastAPI queries PostgreSQL at `10.0.3.130:5432` and returns JSON. For agreement PDFs it returns the file itself (`application/pdf`).

## Network access (firewall rules)

Internal network access is restricted to the connections required by the architecture. Unlisted incoming connections are blocked on the protected containers.

| From | To | Port | Purpose |
|---|---|---|---|
| Client network | LXC 1 (Nginx) | `80/tcp` | All client traffic |
| LXC 1 (Nginx) | LXC 2 (FastAPI) | `8000/tcp` | Proxied API requests |
| LXC 2 (FastAPI) | LXC 3 (PostgreSQL) | `5432/tcp` | Database queries |
| Admin machines | LXC 1–3 | `22/tcp` | SSH for maintenance |

The following connection is not allowed:

| From | To | Port | Reason |
|---|---|---|---|
| LXC 1 (Nginx) | LXC 3 (PostgreSQL) | `5432/tcp` | Nginx must not access the database |

### Firewall configuration

The firewall uses nftables on the containers where firewall administration is supported.

**LXC 2 – FastAPI (`10.0.3.129`)**

- Incoming SSH connections on port 22 are allowed for maintenance.
- Incoming TCP connections to port 8000 are allowed only from LXC 1 (`10.0.3.128`).
- Other incoming connections are blocked.
- Outgoing connections are allowed so FastAPI can communicate with PostgreSQL.

**LXC 3 – PostgreSQL (`10.0.3.130`)**

- Incoming SSH connections on port 22 are allowed for maintenance.
- Incoming TCP connections to port 5432 are allowed only from LXC 2 (`10.0.3.129`).
- Other incoming connections are blocked.
- Outgoing connections are allowed.

The firewall allows established and related connections so that existing communication can continue.

The nftables configuration is intended to persist across container restarts through the nftables systemd service.

### Connectivity verification

The following connectivity tests were performed:

| Source | Destination | Port | Result |
|---|---|---|---|
| LXC 1 (`10.0.3.128`) | LXC 2 (`10.0.3.129`) | `8000/tcp` | Successful |
| LXC 2 (`10.0.3.129`) | LXC 3 (`10.0.3.130`) | `5432/tcp` | Successful |
| LXC 1 (`10.0.3.128`) | LXC 3 (`10.0.3.130`) | `5432/tcp` | Connection timed out |

SSH access to all three containers is retained for administration.

## Where data is stored

All application data lives in **PostgreSQL on LXC 3**. LXC 1 and LXC 2 keep no persistent application data, so they can be rebuilt at any time.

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

**Out of scope for now.** The assignment doesn't require authentication, so the first version has no login. The API is open to anyone who can reach LXC 1 on port 80, and the firewall rules restrict access between the internal services. Only deploy on a network where the lack of application authentication is acceptable.

**If there's time later**, authentication can be added without changing the architecture. The options, from least to most work:

| Option | Work | What it gives |
|---|---|---|
| Shared API key | Small: Nginx or FastAPI checks one header, and the client sends a key from its settings | Keeps out anyone without the key. It doesn't identify individual technicians. |
| Per-user login (e.g. JWT) | Large: user accounts, a login endpoint, a login screen, token expiry | Knows which technician made each request |

Either option should come after [HTTPS](#transport-http-now-https-later). Over plain HTTP, anyone on the network can read a key or token and reuse it.

## Open questions

- **HTTPS certificate:** self-signed or internal CA, and how the desktop client is made to trust it.
- **External web forwarding:** confirm whether the school's forwarding of ports `33029` and `33030` is necessary. The intended architecture exposes the application through Nginx on LXC 1 only; the API and database should not be directly exposed to external clients.