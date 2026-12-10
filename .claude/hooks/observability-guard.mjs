// After a backend source edit, check the parts of the signal contract that can be checked statically.
// The full contract is in .claude/rules/observability.md.
import { editedFile, read, report } from "./lib.mjs";

const BACKEND_SRC = "apps/backend/src/";
const SCENARIOS_SERVICE = "apps/backend/src/scenarios/scenarios.service.ts";

const file = editedFile();

if (
	file &&
	file.startsWith(BACKEND_SRC) &&
	file.endsWith(".ts") &&
	!file.endsWith(".spec.ts")
) {
	const source = read(file);
	const problems = [];

	if (
		!file.startsWith(`${BACKEND_SRC}observability/`) &&
		/\bconsole\.(log|info|warn|error|debug)\(/.test(source)
	) {
		problems.push(
			`${file}: uses console.*; log through LoggingService so the line reaches Loki as JSON.`,
		);
	}

	const creates = source.match(/scenarioRun\.create\(/g)?.length ?? 0;
	if (file === SCENARIOS_SERVICE) {
		if (creates !== 1) {
			problems.push(
				`${file}: expected exactly one scenarioRun.create (inside persistRun), found ${creates}. Route every run through persistRun so it is always counted.`,
			);
		}
		if (!source.includes("recordScenarioRun(")) {
			problems.push(`${file}: persistRun no longer records scenario metrics (recordScenarioRun).`);
		}
		if (!/this\.loggingService\.(info|warn|error)\(/.test(source)) {
			problems.push(`${file}: no structured log calls left (this.loggingService.*).`);
		}
	} else if (creates > 0) {
		problems.push(
			`${file}: writes ScenarioRun directly; use ScenariosService.persistRun so metrics stay in sync.`,
		);
	}

	report("observability-guard", problems);
}
