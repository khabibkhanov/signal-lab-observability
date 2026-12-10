---
paths:
  - "apps/backend/src/**/*.ts"
  - "monitoring/**"
---

# Observability conventions

## Metrics

- Scenario runs are recorded only through `ScenariosService.persistRun`; do not call `prisma.scenarioRun.create` anywhere else.
- Stable names (the dashboard depends on them): `scenario_runs_total`, `scenario_run_duration_seconds`, `http_requests_total`, `http_request_duration_seconds`.
- Label values are bounded business values: scenario `type`, `status` (`completed`, `validation_error`, `error`, `teapot`), HTTP route template. Never put ids, names, raw URLs or user input in a label.
- `http-metrics.middleware.ts` labels requests by Express route template; unknown URLs become `unmatched`.

## Logs

- Use `LoggingService` (`info` / `warn` / `error`), never `console.*` directly.
- One JSON object per line. Scenario logs carry `scenarioType`, `scenarioId`, `duration`, `error`.
- Do not pass a `message` key in the payload: it would overwrite the log line's own message. Use `error` for error text.
- Level follows outcome: success `info`, client error `warn`, server error `error`.
- Never log secrets, DSNs or connection strings.

## Sentry

- Deliberate failures report themselves with tags and context, then throw an `HttpException`.
- `HttpExceptionFilter` captures only non-`HttpException` 5xx errors, so each failure is reported once.
- Validation failures add a breadcrumb, not an event.

## When you change any of this

Update `monitoring/grafana/dashboards/signal-lab-dashboard.json` and `monitoring/promtail/promtail-config.yml` if a metric or log field changes, and extend `apps/backend/test/app.e2e-spec.ts`.
