---
description: Verify the running stack - compose config, API, UI, metrics, Prometheus target, Grafana and Loki
allowed-tools: Bash(docker compose:*), Bash(curl:*)
---

Check the local Signal Lab stack and report blockers in priority order with a concrete fix for each.

1. `docker compose config -q` and `docker compose ps` - all services up, backend and frontend healthy.
2. `curl -fsS localhost:3001/api/health`
3. `curl -fsS -o /dev/null -w '%{http_code}' localhost:3000`
4. `curl -fsS localhost:3001/metrics | grep -E '^(scenario_runs_total|http_requests_total)' | head`
5. `curl -fsS 'localhost:9090/api/v1/targets?state=active'` - the `signal-lab-backend` target is `up`.
6. `curl -fsS localhost:3100/grafana/api/health` and `curl -fsS localhost:3100/grafana/api/search?query=Signal` (admin credentials from `.env`, default `admin:admin`).
7. `curl -fsS -G localhost:3100/grafana/api/datasources/proxy/uid/loki/loki/api/v1/labels` - `app` and `scenarioType` labels exist after at least one run.

If a step fails, read the matching `docker compose logs <service> --tail 50` before proposing a fix. $ARGUMENTS
