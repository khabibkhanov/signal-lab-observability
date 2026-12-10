// Shared helpers for Claude Code PostToolUse hooks.
// Contract: hook input JSON arrives on stdin; exit code 2 sends stderr back to Claude as feedback.
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

export const projectDir = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

/** Repo-relative, forward-slash path of the file the tool wrote, or null. */
export function editedFile() {
	let input;
	try {
		input = JSON.parse(readFileSync(0, "utf8"));
	} catch {
		return null;
	}
	const filePath = input?.tool_input?.file_path;
	if (typeof filePath !== "string" || filePath.length === 0) {
		return null;
	}
	return relative(projectDir, resolve(projectDir, filePath)).split("\\").join("/");
}

export function read(relPath) {
	return readFileSync(resolve(projectDir, relPath), "utf8");
}

/** Report problems to Claude and exit; does nothing when the list is empty. */
export function report(hookName, problems) {
	if (problems.length === 0) {
		return;
	}
	process.stderr.write(
		`[${hookName}]\n${problems.map((problem) => `- ${problem}`).join("\n")}\n`,
	);
	process.exit(2);
}
