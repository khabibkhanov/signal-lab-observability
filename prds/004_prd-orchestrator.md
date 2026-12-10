# PRD 004 - Small-model PRD orchestrator

## Goal

Execute a PRD end to end while keeping the main session's context small and letting a small model do most of the implementation.

## Principles

- **Context economy**: the main session holds the plan and the state file; reading and editing happen in subagents.
- **Atomic tasks**: 5-10 minute tasks with exact files and a checkable criterion, so at least 80% can run on Haiku.
- **State in a file**: `.execution/<id>/context.json`, written after every phase and task.
- **Resumable**: a rerun continues from the current phase; completed work is never redone; failures are kept with their history.

## Phases

| # | Phase | Runs in | Model |
|---|---|---|---|
| 1 | Analysis | Explore subagent | Haiku |
| 2 | Codebase scan | Explore subagent | Haiku |
| 3 | Planning | main session | session model |
| 4 | Decomposition | main session | session model |
| 5 | Implementation | `implementer` subagent | Haiku (low), Sonnet (medium/high or third attempt) |
| 6 | Review | `reviewer` subagent | Haiku |
| 7 | Report | main session | session model |

## Requirements

**F1. Input.** `/run-prd <path> [execution-id]`.

**F2. Context file** with phase statuses, tasks (`domain`, `complexity`, `model`, `skill`, `files`, `acceptance`, `dependsOn`, `status`, append-only `attempts`) and final check results.

**F3. Delegation.** Each implementer prompt contains only the task, files, acceptance criterion, skill and summaries of finished dependencies.

**F4. Review loop.** Per domain: review, send issues back, at most 3 attempts per task, then mark `failed` and continue.

**F5. Checks.** Backend typecheck and tests, frontend build when frontend changed.

**F6. Report.** Completed, failed, retries, model usage, check results, next steps.

## Acceptance

- [ ] A run creates `context.json` and updates it per task.
- [ ] At least 80% of tasks are routed to Haiku.
- [ ] Interrupting and rerunning continues from the interrupted task.
- [ ] The report is generated from `context.json` alone.
