# Signal Lab

[![CI](https://github.com/khabibkhanov/signal-lab-observability/actions/workflows/ci.yml/badge.svg)](https://github.com/khabibkhanov/signal-lab-observability/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A small full-stack system built to make observability tangible. Click a button, and the request shows up as a database row, a Prometheus series, a structured log line in Loki and, when it fails, a Sentry event with the same correlation id. Grafana puts the metrics and logs on one screen.

The repository also ships a **Claude Code project layer**: rules, skills, commands, subagents and hooks that let an AI coding agent extend the system without breaking its signal contract, plus an orchestrator that turns a spec into small tasks executed mostly by a small model.

![Stack](https://img.shields.io/badge/Next.js-14-black) ![NestJS](https://img.shields.io/badge/NestJS-10-e0234e) ![Prisma](https://img.shields.io/badge/Prisma-7-2d3748) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791) ![Prometheus](https://img.shields.io/badge/Prometheus-e6522c) ![Grafana](https://img.shields.io/badge/Grafana%20%2B%20Loki-f46800) ![Sentry](https://img.shields.io/badge/Sentry-362d59)

## Architecture

```mermaid
flowchart LR
    UI["Next.js UI<br/>RHF + TanStack Query"] -->|POST /api/scenarios/run| API["NestJS API"]
    API --> DB[(PostgreSQL<br/>Prisma)]
    API -->|/metrics| PROM[Prometheus]
    API -->|JSON log file| PT[Promtail] --> LOKI[Loki]
    API -->|exceptions| SENTRY[Sentry]
    PROM --> GRAF[Grafana]
    LOKI --> GRAF
    UI -. /grafana proxy .-> GRAF
```

| Service | Port | Purpose |
|---|---|---|
| frontend | 3000 | Scenario runner, run history, links to every signal |
| backend | 3001 | API, Swagger at `/api/docs`, metrics at `/metrics` |
| postgres | 5432 | `ScenarioRun` history |
| prometheus | 9090 | Scrapes the backend every 5 s |
| grafana | 3100 | Provisioned datasources and dashboard, served under `/grafana` |
| loki + promtail | - | Log storage and shipping |

## Quick start

Requires Docker with Compose v2.

```bash
cp .env.example .env          # optionally set SENTRY_DSN
docker compose up -d --build
```

Then open:

- App: http://localhost:3000
- Grafana: http://localhost:3100/grafana/ (`admin` / `admin`), dashboard **Signal Lab Dashboard**
- Swagger: http://localhost:3001/api/docs
- Metrics: http://localhost:3001/metrics

Stop with `docker compose down` (add `-v` to drop data).

## Scenarios

Each scenario exercises a different signal path. Every run is persisted, counted and logged, including the failing ones.

| Scenario | HTTP | What you see |
|---|---|---|
| `success` | 200 | green run, `info` log, counter + latency |
| `validation_error` | 400 | yellow run, `warn` log, Sentry breadcrumb |
| `system_error` | 500 | red run, `error` log, one Sentry exception with scenario tags and a correlation id |
| `slow_request` | 200 | 2-5 s latency spike in the p95 panel |
| `teapot` | 418 | `{ "signal": 42, "message": "I'm a teapot" }`, run flagged as an easter egg |

## Following one request

1. Run `system_error` in the UI. A red badge appears in the history.
2. `curl -s localhost:3001/metrics | grep scenario_runs_total` shows `{type="system_error",status="error"}` incremented.
3. In Grafana Explore, Loki: `{app="signal-lab", scenarioType="system_error"}`. The line carries `scenarioId`, `duration`, `sentryEventId` and `sentryCorrelationId`.
4. In Sentry, search for that correlation id. With `SENTRY_DSN` set, `scripts/sentry-demo-check.sh` sends a uniquely fingerprinted test event and prints its id.

## Signal contract

| Signal | Shape |
|---|---|
| `scenario_runs_total` | counter, `type`, `status` |
| `scenario_run_duration_seconds` | histogram, `type` |
| `http_requests_total` | counter, `method`, `path`, `status_code` |
| `http_request_duration_seconds` | histogram, `method`, `path`, `status_code` |
| Logs | one JSON object per line: `timestamp`, `level`, `message`, `scenarioType`, `scenarioId`, `duration`, `error` |
| Sentry | `system_error` and unexpected 5xx, each reported exactly once |

Design decisions worth calling out:

- **Single write path.** All scenarios go through `ScenariosService.persistRun`, which writes the row and records the metrics together, so no branch can be persisted without being counted.
- **Bounded label cardinality.** HTTP metrics are labelled with the Express route template (`/api/scenarios/runs`), never the raw URL; unknown routes collapse into `unmatched`.
- **No duplicate Sentry events.** Deliberate failures report themselves with context and throw an `HttpException`; the global filter only captures errors nobody handled.
- **Logs as data.** Promtail parses each JSON line and promotes only low-cardinality fields (`level`, `scenarioType`) to Loki labels.

## Project layout

```text
apps/
  backend/     NestJS: scenarios, observability (metrics, logging, HTTP middleware), Prisma, exception filter
  frontend/    Next.js App Router: run form, history, observability links
prisma/        schema and migrations (single source of truth)
monitoring/    Prometheus, Loki, Promtail, Grafana provisioning + dashboard
prds/          product specs, also input for the orchestrator
scripts/       Sentry verification
.claude/       Claude Code project layer
CLAUDE.md      project memory for Claude Code
```

## Claude Code layer

Opening the repo in Claude Code gives the agent the context and guardrails a new team member would need.

| Piece | Location | Role |
|---|---|---|
| Project memory | `CLAUDE.md` | What the system is, commands, the signal contract |
| Rules | `.claude/rules/` | Stack, observability, Prisma, frontend, error handling; path-scoped so each loads only when relevant files are touched |
| Skills | `.claude/skills/` | `observability`, `nest-endpoint`, `shadcn-form`, `prd-orchestrator` |
| Commands | `.claude/commands/` | `/add-endpoint`, `/check-obs`, `/health-check`, `/run-prd` |
| Subagents | `.claude/agents/` | `implementer` (edits one atomic task), `reviewer` (read-only verdict) |
| Hooks | `.claude/settings.json` | After every edit, report back to the agent: schema changed without a migration; `console.*`, direct `ScenarioRun` writes or removed metrics in backend code |

### PRD orchestrator

`/run-prd prds/002_observability.md` runs a spec through seven phases: analysis, codebase scan, planning, decomposition, implementation, review, report.

- The main session keeps only the plan and a state file; reading and editing happen in subagents.
- Tasks are 5-10 minutes with exact files and an acceptance check, so at least 80% are routed to Haiku. Harder tasks, and a third attempt after two failed reviews, go to Sonnet.
- State lives in `.execution/<id>/context.json`, written after every task. Rerunning the command resumes where it stopped and keeps the history of failed attempts.

## Development

```bash
# backend
cd apps/backend
npm ci
npm run prisma:generate
npm run typecheck
npm test                          # unit + e2e with the database mocked

# frontend
cd apps/frontend
npm ci
npm run build
```

The e2e suite boots the real Nest application and checks status codes per scenario, input validation, single Sentry capture per failure and metric labels.

## Configuration

All settings come from `.env` (see `.env.example`).

| Variable | Default | Notes |
|---|---|---|
| `SENTRY_DSN` | empty | Sentry is skipped when empty; the app keeps working |
| `NODE_ENV` | `development` | In development each `system_error` gets its own Sentry issue; otherwise they group into one |
| `SENTRY_ENVIRONMENT` | `development` | Environment tag on Sentry events |
| `SENTRY_TRACES_SAMPLE_RATE` | `1.0` | Lower it outside local use |
| `DATABASE_URL` | compose Postgres | |
| `LOG_FILE_PATH` | `/var/log/signal-lab/backend.log` | Shared volume read by Promtail |
| `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` | `admin` / `admin` | Change before exposing Grafana |

## Troubleshooting

- **Backend cannot reach the database**: check `DATABASE_URL` and `docker compose logs postgres`.
- **No logs in Loki**: `docker compose logs promtail`; the backend must write to the shared `signal_lab_logs` volume.
- **Empty Sentry**: `SENTRY_DSN` must be a real DSN; run `scripts/sentry-demo-check.sh`.
- **Clean slate**: `docker compose down -v && docker compose up -d --build`.

## License

[MIT](LICENSE)
