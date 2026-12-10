# context.json schema

Path: `.execution/<executionId>/context.json` (the directory is git-ignored).

```json
{
	"executionId": "2026-12-10-14-30",
	"prdPath": "prds/002_observability.md",
	"status": "in_progress",
	"currentPhase": "implementation",
	"phases": {
		"analysis": { "status": "completed", "result": { "requirements": [], "acceptance": [], "outOfScope": [] } },
		"codebase": { "status": "completed", "result": { "backend": [], "frontend": [], "database": [], "infra": [] } },
		"planning": { "status": "completed", "result": { "steps": [], "risks": [] } },
		"decomposition": { "status": "completed", "result": { "taskCount": 7 } },
		"implementation": { "status": "in_progress", "completedTasks": 3, "totalTasks": 7 },
		"review": { "status": "pending" },
		"report": { "status": "pending" }
	},
	"tasks": [
		{
			"id": "task-001",
			"title": "Add http_request_duration_seconds histogram",
			"domain": "backend",
			"complexity": "low",
			"model": "haiku",
			"skill": "observability",
			"files": ["apps/backend/src/observability/metrics.service.ts"],
			"acceptance": "GET /metrics exposes http_request_duration_seconds_bucket with method, path, status_code labels",
			"dependsOn": [],
			"status": "completed",
			"attempts": [
				{ "model": "haiku", "result": "done", "filesChanged": ["apps/backend/src/observability/metrics.service.ts"] }
			]
		}
	],
	"checks": { "typecheck": null, "tests": null, "frontendBuild": null }
}
```

Field rules:
- `status`: `pending` | `in_progress` | `completed` | `failed` (tasks), plus `partial` for the whole execution.
- `attempts` is append-only. A resumed run never deletes entries.
- `currentPhase` always names the first phase whose status is not `completed`.
