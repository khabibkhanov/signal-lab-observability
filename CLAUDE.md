# Signal Lab

Observability playground. A Next.js UI triggers scenarios on a NestJS API; each run is persisted in PostgreSQL and emits Prometheus metrics, structured JSON logs (shipped to Loki) and, on failure, Sentry events. Grafana shows metrics and logs side by side.

## Layout

- `apps/backend` - NestJS 10 API (`src/scenarios`, `src/observability`, `src/prisma`, `src/common/filters`)
- `apps/frontend` - Next.js 14 App Router UI (`app/page.tsx`, `lib/api.ts`, `components/ui`)
- `prisma/` - single source of truth for schema and migrations (`apps/backend/prisma` is a symlink to it)
- `monitoring/` - Prometheus scrape config, Loki, Promtail pipeline, Grafana provisioning and dashboard JSON
- `prds/` - product specs; input for the `/run-prd` orchestrator
- `.claude/` - rules, skills, commands, subagents and hooks for working in this repo

## Commands

```bash
docker compose up -d --build                 # full stack
npm --prefix apps/backend test               # unit + e2e (database mocked)
npm --prefix apps/backend run typecheck      # app + test sources
npm --prefix apps/frontend run build         # frontend production build
docker compose config -q                     # validate compose file
```

`apps/backend/prisma` is a committed symlink to `../../prisma`, so Prisma commands also work outside Docker.

## Signal contract (do not break)

Every scenario run goes through `ScenariosService.persistRun`, which writes `ScenarioRun` and increments `scenario_runs_total{type,status}` + `scenario_run_duration_seconds{type}`. Logs are one JSON object per line with `scenarioType`, `scenarioId`, `duration`, `error`. `system_error` is captured in Sentry exactly once, by the service. Metric names are referenced by `monitoring/grafana/dashboards/signal-lab-dashboard.json`; renaming one breaks the dashboard.

Detailed, path-scoped conventions live in `.claude/rules/`.

## Working here

- Prefer the existing pattern over a new dependency. The stack is fixed (see `.claude/rules/stack.md`).
- After backend changes run `typecheck` and `test`. After frontend changes run the build.
- Use `/check-obs` before finishing any backend change that touches a request path.
- For multi-step feature work from a spec, use `/run-prd <path>`.
