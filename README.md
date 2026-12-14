# Company Brain

TT00BI78-3004 Cloud Computing Project

An internal application for the support staff of **Ember Island IT Services**, a fictional company providing IT support to several customer organisations. Company Brain brings customer records, laptops, support agreements, past tickets and support guides together in one place.

## What it does

A support technician can:

- Find a customer by organisation name or customer ID
- Find a laptop by device ID and see which customer it belongs to
- Open a customer record and view its laptops, support agreements and tickets
- Open a laptop record and view the tickets linked to it
- Search support guides by keyword and read the current version as formatted Markdown

**Example scenario:** a customer calls on a Friday evening because laptop `LT-1042` will not start. The technician looks up the device, opens the customer's support agreement to check whether it includes a loan laptop, and finds the guide for what to do outside regular support hours.

## Architecture

```
Client (desktop  ──HTTP───> LXC 1: Nginx ──HTTP──> LXC 2: Backend API ──SQL──> LXC 3: PostgreSQL
 or browser)                reverse proxy,         FastAPI                    records, guides,
                            web app files
                                                                              agreement PDFs
```

The server-side system runs on three Proxmox LXC containers. The client talks only to Nginx, and only the API talks to the database.

The client runs as a Tauri desktop app or in a browser. The deployed web app is at http://vamk.net:33028/ and the API documentation at http://vamk.net:33028/api/docs.

## Tech stack

| Part | Technology |
|---|---|
| Client | Vite + React + Tauri |
| Backend | FastAPI |
| Database | PostgreSQL |
| Reverse proxy | Nginx |
| Hosting | Proxmox LXC containers |
| Project management | GitHub Projects |

## Repository structure

| Directory | Contents |
|---|---|
| `api/` | Backend API |
| `client/` | Client: Tauri desktop app and web app |
| `data/` | Sample data, agreement PDFs and seed guides |
| `deploy/` | Deployment configuration for the three containers |
| `docs/` | Architecture, API contract and data model |
| `scripts/` | Helper scripts, such as the sample data import |

## Run it locally

The quickest way to run the whole stack (database, API and client) needs only [Docker Desktop](https://www.docker.com/products/docker-desktop/) and Git. It works on Windows, macOS (Intel and Apple Silicon) and Linux.

```sh
git clone https://github.com/TonyThesslund/company-brain.git
cd company-brain
docker compose up --build
```

The first start takes a few minutes. When it's running, open:

- **Client:** http://localhost:5173
- **API docs:** http://localhost:8000/api/docs

Every start reloads the sample data from `data/`. Stop with Ctrl+C, then `docker compose down`. Add `-v` to `docker compose down` to also delete the database.

The stack is defined in `compose.yaml`. It's for local development and demos only. For working on the code with hot reload and running the tests, see `api/README.md`.

## Team

Each area has an owner, who decides how it's built and keeps its issues moving. Everyone still reviews and helps across areas.

| Area | Owner |
|---|---|
| Frontend: the desktop client (`client/`) | [TM116](https://github.com/TM116) |
| Backend: the API, database schema and sample data (`api/`, `data/`, `scripts/`) | [TonyThesslund](https://github.com/TonyThesslund) |
| Infrastructure and deployment: the containers, CI and CD (`deploy/`, `.github/`) | [S4mppaaa](https://github.com/S4mppaaa) |

## Workflow

Every piece of work starts from a GitHub issue. Nobody pushes directly to `main`; all changes go through a pull request.

### Branches

- Prefix the branch with its type, then the issue number and a short description:
  - `feat/<issue>-short-description` for new features, e.g. `feat/12-customer-search`
  - `fix/<issue>-short-description` for bug fixes, e.g. `fix/15-laptop-lookup-404`
  - `docs/<issue>-short-description` for documentation-only changes
- Create it from the issue with a custom name: `gh issue develop <number> --name feat/<number>-short-description --checkout`

### Commit messages

Write a short summary in the imperative mood, followed by the issue number in parentheses: `<Summary> (#<issue>)`.

- Examples: `Add README.md (#8)`, `Add customer search endpoint (#12)`, `Fix 404 for unknown device ID (#15)`
- Start with a capital letter and leave out the trailing period

### Pull requests

- One feature (or fix) per PR. Split unrelated changes into separate PRs.
- Put `Closes #<number>` in the description so the issue closes when the PR merges
- Review and merge rules are enforced by branch protection on `main`

### Code style and formatting

| Part | Formatter | Linter | Notes |
|---|---|---|---|
| API (Python) | Ruff (`ruff format`) | Ruff (`ruff check`) | Type hints on public functions |
| Client (TypeScript / React) | Prettier | ESLint | Strict TypeScript (`"strict": true`); every API response has a type, so mismatched field names fail at compile time |
| Client (Tauri, Rust) | `rustfmt` (`cargo fmt`) | Clippy (`cargo clippy`) | |

Each part keeps its tool configuration in its own directory (`api/pyproject.toml`, `client/` config files). Run the formatter before you commit.
