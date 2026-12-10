# PRD 002 - Scenario runs and observability

## Goal

Every scenario run triggered from the UI produces signals that can be followed from the button click to Prometheus, Grafana, Loki and Sentry within 30 seconds.

## Scenarios

| Type | Backend behaviour | HTTP | Signals |
|---|---|---|---|
| `success` | persist, return run | 200 | info log, counter, latency |
| `validation_error` | persist, reject | 400 | warn log, counter, Sentry breadcrumb |
| `system_error` | persist, fail | 500 | error log, counter, one Sentry exception |
| `slow_request` | wait 2-5 s, then success | 200 | latency spike |
| `teapot` | persist with `metadata.easter = true` | 418 `{ signal: 42, message: "I'm a teapot" }` | warn log, counter |

## Requirements

**F1. Run form.** Scenario type select, optional name (max 120), submit via `useMutation`, pending state, toast with the result. The 418 response is an expected outcome, not an error.

**F2. Run history.** Latest 20 runs via `useQuery` with 5 s refresh and invalidation after each run. Shows type, status badge (green / yellow / red), duration, time.

**F3. Observability links.** Links to `/metrics`, Grafana and the Loki query `{app="signal-lab"}`.

**F4. Execution.** `POST /api/scenarios/run`; every run is persisted in `ScenarioRun`, including failures.

**F5. Metrics** at `GET /metrics`:
- `scenario_runs_total{type,status}` counter
- `scenario_run_duration_seconds{type}` histogram
- `http_requests_total{method,path,status_code}` counter
- `http_request_duration_seconds{method,path,status_code}` histogram
- `path` is the route template; unknown routes are `unmatched`.

**F6. Logs.** One JSON object per line with `timestamp`, `level`, `message`, and for scenario runs `scenarioType`, `scenarioId`, `duration`, `error`. Promtail ships them to Loki with `level` and `scenarioType` as labels.

**F7. Sentry.** Enabled by `SENTRY_DSN`. `system_error` is captured once with scenario tags and a correlation id. `POST /api/scenarios/sentry-demo` emits a uniquely fingerprinted event and returns its id, to verify the setup.

**F8. Grafana.** Provisioned datasources (Prometheus, Loki) and dashboard: runs by type, p95 scenario latency, error rate, logs, HTTP requests by route, HTTP p95 by route. Served under `/grafana` so it also works through the frontend proxy.

## Acceptance

- [ ] All five scenarios work from the UI and appear in history.
- [ ] `/metrics` exposes all four metrics with bounded labels.
- [ ] Loki query `{app="signal-lab", scenarioType="system_error"}` returns the failure.
- [ ] One `system_error` creates exactly one Sentry event.
- [ ] The dashboard shows data after a few runs.
