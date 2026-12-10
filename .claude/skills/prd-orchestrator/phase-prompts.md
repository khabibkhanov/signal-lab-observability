# Phase prompts

Short, self-contained prompts. A subagent sees nothing of this conversation, so include every path and criterion it needs.

## 1. Analysis (Explore, haiku)

> Read `<prdPath>`. Return JSON with `requirements` (id, one-line statement), `acceptance` (checkable statements, each tied to a requirement id) and `outOfScope`. No commentary.

## 2. Codebase scan (Explore, haiku)

> Given these requirements: `<requirements>`. In this repo (`apps/backend`, `apps/frontend`, `prisma`, `monitoring`), list per domain the files that must change or be created and what already satisfies each requirement. Return JSON keyed by domain. Do not propose code.

## 3. Planning (you)

Order requirements by dependency (database, then backend, then frontend, then infra and docs). Mark the critical path and anything risky (schema changes, metric renames that affect the dashboard).

## 4. Decomposition (you)

Turn each plan step into tasks following the rules in SKILL.md. Prefer more, smaller haiku tasks over fewer sonnet tasks.

## 5. Implementation (implementer)

> Task `<id>`: `<title>`.
> Files: `<files>`.
> Acceptance: `<acceptance>`.
> Follow the `<skill>` skill. Context from finished dependencies: `<summaries>`.
> Make the change, run the narrowest relevant check, and report files changed and check output.

## 6. Review (reviewer, haiku)

> Review the `<domain>` changes in `<files>` against: `<acceptance list>` and the rules in `.claude/rules/`. Return `PASS` or `FAIL` with a numbered list of concrete issues (file and code excerpt). Do not edit files.

## 7. Report (you)

Build the report only from `context.json`, using the template in SKILL.md.
