# PRD 001 - Platform foundation

## Goal

A runnable skeleton: frontend, backend, database and container setup, started with one command and with one end-to-end flow.

## Structure

```text
apps/frontend/       Next.js
apps/backend/        NestJS
prisma/              schema + migrations
docker-compose.yml
.env.example
```

## Stack

- Frontend: Next.js App Router, shadcn-style UI, Tailwind CSS, TanStack Query, React Hook Form.
- Backend: NestJS, TypeScript strict.
- Database: PostgreSQL 16 through Prisma.
- Infra: Docker Compose.

## Requirements

**F1. Compose.** `docker compose up -d` starts frontend (`:3000`), backend (`:3001`) and PostgreSQL (`:5432`). Source is volume-mounted for hot reload. Services start in dependency order using health checks. `.env.example` lists every variable without secrets.

**F2. Backend.** `GET /api/health` returns `{ status: "ok", timestamp }`. `POST /api/scenarios/run` accepts `{ type, name? }`. A global exception filter returns consistent error bodies. Swagger at `/api/docs`.

**F3. Frontend.** One page with a form (React Hook Form) that calls the API through TanStack Query, built from shared UI primitives (Button, Card, Input, Select, Badge).

**F4. Database.** Model `ScenarioRun { id, type, status, duration?, error?, metadata?, createdAt }`. Migrations apply on backend start.

## Non-functional

- Configuration lives in env, not code. No secrets committed.
- Startup failures are diagnosable from `docker compose logs`.

## Acceptance

- [ ] `docker compose up -d` starts all services; backend and frontend report healthy.
- [ ] `GET /api/health` returns 200.
- [ ] Migration is applied and `ScenarioRun` exists.
- [ ] The UI loads and submits the form.
