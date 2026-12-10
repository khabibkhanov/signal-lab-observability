# Example run

```text
/run-prd prds/002_observability.md
```

Creates `.execution/2026-12-10-14-30/context.json` and works through the phases.

## Decomposition (excerpt)

| id | task | domain | complexity | model |
|---|---|---|---|---|
| task-001 | Add `ScenarioRun` fields to schema + migration | database | low | haiku |
| task-002 | `RunScenarioDto` with `@IsIn` scenario types | backend | low | haiku |
| task-003 | `persistRun` helper recording row + metrics | backend | medium | sonnet |
| task-004 | Structured logs per scenario outcome | backend | low | haiku |
| task-005 | Sentry capture for `system_error` with tags | backend | low | haiku |
| task-006 | Run form with RHF + zod + mutation | frontend | low | haiku |
| task-007 | Run history list with status badges | frontend | low | haiku |
| task-008 | Grafana dashboard panels for new metrics | infra | low | haiku |
| task-009 | e2e test asserting `/metrics` labels | backend | low | haiku |

8 of 9 tasks on haiku (89%).

## Resume

1. The session ends during task-006.
2. `/run-prd prds/002_observability.md` finds the context file with `status: "in_progress"`.
3. Phases 1-4 are skipped; tasks 001-005 stay completed; task-006 starts a new attempt.
4. The final report counts the interrupted attempt as a retry.
