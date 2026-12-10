---
description: Execute or resume a PRD with the orchestrator (atomic tasks, small-model delegation, resumable context)
argument-hint: <path-to-prd> [execution-id]
---

Use the `prd-orchestrator` skill to execute `$ARGUMENTS`.

If no path was given, list the files in `prds/` and any unfinished runs in `.execution/*/context.json`, then ask which one to run.
