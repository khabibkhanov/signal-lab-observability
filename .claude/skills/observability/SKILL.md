---
name: observability
description: Add or change a backend flow so it emits Prometheus metrics, Loki-readable JSON logs and Sentry events per the Signal Lab contract, or debug why a run is missing from Grafana, Loki or Sentry. Use for "add a metric", "why don't I see this in Grafana", "instrument this endpoint".
---

# Observability

The contract is in `.claude/rules/observability.md`. This skill is the procedure.

## Adding signals to a flow

1. List the outcomes of the flow (success, client error, server error, special cases) and the `status` value each one maps to.
2. Persist and count through `ScenariosService.persistRun` (scenario flows) or `MetricsService` (anything else). New metric? Add it in `MetricsService` with bounded labels and register it on `this.registry`.
3. Log once per outcome with `LoggingService` at the level that matches the outcome.
4. Server errors you throw on purpose: capture in Sentry with `withScope` (tags + context), then throw an `HttpException`. Unexpected errors are captured by `HttpExceptionFilter`.
5. If a metric or log field is new, add a panel or adjust queries in `monitoring/grafana/dashboards/signal-lab-dashboard.json`; if a log field should be filterable in Loki, add it to the `json` and `labels` stages in `monitoring/promtail/promtail-config.yml` (labels only for low-cardinality fields).
6. Cover it in `apps/backend/test/app.e2e-spec.ts` by asserting on `/metrics` output.

## Debugging a missing signal

| Symptom | Check |
|---|---|
| Nothing in `/metrics` | Is the code path calling `persistRun` / `MetricsService`? `curl localhost:3001/metrics \| grep <name>` |
| Metric in `/metrics`, not in Grafana | Prometheus target up at `localhost:9090/targets`; panel query uses the exact metric and label names |
| No logs in Loki | `docker compose logs promtail`; `LOG_FILE_PATH` matches `__path__` in promtail config; line is valid JSON |
| No Sentry event | `SENTRY_DSN` set and `SENTRY_ENABLED` not `false`; `POST /api/scenarios/sentry-demo` returns an `eventId` |
| Duplicate Sentry events | Something besides the service captures the same failure; the filter must skip `HttpException` |

## Done when

- `npm --prefix apps/backend test` passes and asserts the new signal.
- No label holds ids, names or raw URLs.
