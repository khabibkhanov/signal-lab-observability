# PRD 003 - Claude Code project layer

## Goal

A new Claude Code session in this repository knows the stack, the signal contract and the common workflows without being briefed, and is stopped early when it breaks a convention.

## Requirements

**R1. Project memory.** `CLAUDE.md` at the root: what the system is, layout, commands, the signal contract in a few lines.

**R2. Rules** in `.claude/rules/`, one topic per file, scoped with `paths` frontmatter so they load only when relevant:

| Rule | Scope |
|---|---|
| `stack.md` | whole repo |
| `observability.md` | backend source, monitoring config |
| `prisma.md` | schema, migrations, Prisma service |
| `frontend.md` | frontend app |
| `error-handling.md` | backend source, frontend app and API client |

**R3. Skills** in `.claude/skills/<name>/SKILL.md`, each with a description that says when to use it, concrete steps and a definition of done:
- `observability` - add signals to a flow, debug missing signals
- `nest-endpoint` - endpoint scaffold with DTO, signals, Swagger, tests
- `shadcn-form` - RHF + zod + mutation form
- `prd-orchestrator` - see PRD 004

**R4. Commands** in `.claude/commands/`: `/add-endpoint`, `/check-obs`, `/health-check`, `/run-prd`.

**R5. Subagents** in `.claude/agents/`: `implementer` (edits one atomic task, small model by default) and `reviewer` (read-only, PASS/FAIL with concrete issues).

**R6. Hooks** in `.claude/settings.json`, running after every file write:
- `prisma-migration-guard` - schema changed without a migration
- `observability-guard` - `console.*` in backend code, `ScenarioRun` written outside `persistRun`, metrics or logs removed from the scenario service

Hooks report back to Claude with exit code 2 and never block unrelated edits.

## Acceptance

- [ ] A fresh session can add an endpoint with `/add-endpoint` that passes `/check-obs`.
- [ ] Removing the metric call from `ScenariosService` triggers the observability hook.
- [ ] Editing the schema without a migration triggers the Prisma hook.
- [ ] Rules do not contradict each other.
