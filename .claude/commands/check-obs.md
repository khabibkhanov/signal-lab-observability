---
description: Audit current backend changes against the observability contract
allowed-tools: Bash(git diff:*), Bash(git status:*), Bash(npm --prefix apps/backend test:*), Bash(npm --prefix apps/backend run typecheck:*)
---

Changed files:

!`git status --short -- apps/backend monitoring prisma`

Use the `reviewer` subagent to check these changes against `.claude/rules/observability.md`:
- every new or changed request path records metrics with bounded labels,
- every outcome logs once through `LoggingService` with `scenarioType`, `scenarioId`, `duration`, `error` where applicable,
- server failures reach Sentry exactly once,
- dashboard and Promtail config still match metric and log field names.

Then run `npm --prefix apps/backend run typecheck` and `npm --prefix apps/backend test`.

Reply with a table `check | PASS/FAIL | file | fix`, followed by the test summary line. $ARGUMENTS
