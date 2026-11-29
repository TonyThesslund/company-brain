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
Client (desktop) ──HTTPS──> LXC 1: Nginx ──HTTP──> LXC 2: Backend API ──SQL──> LXC 3: PostgreSQL
                            reverse proxy          FastAPI                    records, guides,
                                                                              agreement PDFs
```

The server-side system runs on three Proxmox LXC containers. The client talks only to Nginx, and only the API talks to the database.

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
| `client/` | Desktop client |
| `data/` | Sample data, agreement PDFs and seed guides |
| `deploy/` | Deployment configuration for the three containers |
| `docs/` | Architecture, API contract and data model |
| `scripts/` | Helper scripts, such as the sample data import |

## Workflow

- Every piece of work starts from a GitHub issue
- Create a branch from the issue (`gh issue develop <number> --checkout`)
- Open a pull request into `main` with `Closes #<number>` in the description
- At least one teammate reviews before merging
