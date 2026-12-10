---
name: prd-orchestrator
description: Execute a product spec (PRD) end to end as a resumable pipeline - analyse, plan, split into atomic tasks, delegate each task to the implementer subagent on a small model where possible, review, report. State lives in .execution/<id>/context.json. Use when asked to implement a PRD or a multi-part feature from a spec, or to resume one.
argument-hint: <path-to-prd> [execution-id]
---

# PRD orchestrator

You coordinate; subagents do the work. Your own context should hold the plan and `context.json`, not file contents. Delegate anything that needs reading or editing more than a couple of files.

Input: `$0` is the PRD path, `$1` an optional execution id to resume.

## 0. Start or resume

- If an execution id is given, or `.execution/*/context.json` has `prdPath` equal to `$0` and `status != "completed"`, load it and continue from `currentPhase`. Never redo a phase with `status: "completed"`; keep failed tasks and their attempt history.
- Otherwise create `.execution/<YYYY-MM-DD-HH-mm>/context.json` from the schema in [context-schema.md](context-schema.md).
- Write `context.json` after every phase and every task. It is the only state that survives an interruption.

## Phases

| # | Phase | Who | Model | Output stored in context |
|---|---|---|---|---|
| 1 | Analysis | `Explore` subagent | haiku | requirements with ids, acceptance checks, out-of-scope |
| 2 | Codebase scan | `Explore` subagent | haiku | per-domain map of files to touch and what already exists |
| 3 | Planning | you | session model | ordered plan, critical path, risks |
| 4 | Decomposition | you | session model | `tasks[]` |
| 5 | Implementation | `implementer` subagent | per task | task status, files changed, attempts |
| 6 | Review | `reviewer` subagent | haiku | per-domain verdict and issues |
| 7 | Report | you | session model | final report (template below) |

Prompts for each phase: [phase-prompts.md](phase-prompts.md).

## Decomposition rules

Each task:
- fits in 5-10 minutes of work and 1-3 sentences of description;
- names exact file paths and a checkable acceptance criterion;
- has `domain` (`database` | `backend` | `frontend` | `infra` | `docs`), `complexity` (`low` | `medium` | `high`), `dependsOn`, and the skill the implementer should follow (`nest-endpoint`, `observability`, `shadcn-form`, or none).

Model routing (target: at least 80% of tasks on `haiku`):
- `haiku` - low complexity: a field, a DTO, a simple endpoint, a metric or log line, a presentational component, a config entry, docs.
- `sonnet` - medium/high: cross-module changes, non-trivial business logic, integrating two systems, anything a haiku attempt already failed twice.

## Implementation loop

Run tasks in dependency order; independent tasks of different domains may run in parallel.

For each task call the Agent tool with `subagent_type: "implementer"`, `model` from the task, and a prompt containing only: the task, file paths, acceptance criterion, skill to follow, and the output of tasks it depends on. Record the result.

## Review loop

Per domain with completed tasks:
1. Agent `reviewer` (haiku) with the domain's acceptance criteria and changed files.
2. If it fails, send its issue list back to `implementer` as a new attempt.
3. At most 3 attempts per task; the third goes to `sonnet`. Still failing: mark `failed`, record the last issue list, continue with the rest.

Finish with `npm --prefix apps/backend run typecheck`, `npm --prefix apps/backend test` and, if frontend changed, `npm --prefix apps/frontend run build`. Record results in `context.json`.

## Final report

```text
PRD execution - <prd title> - <completed | partial>

Tasks: <n> completed, <n> failed, <n> retries
Models: <n> haiku, <n> sonnet
Checks: typecheck <pass|fail>, tests <pass|fail>, frontend build <pass|fail|skipped>

Completed:
  - ...
Failed:
  - <task> - <last reviewer issue>
Next steps:
  - ...
```

Worked example: [example.md](example.md).
