// After prisma/schema.prisma is edited, require a new or changed migration in prisma/migrations.
import { execFileSync } from "node:child_process";

import { editedFile, projectDir, report } from "./lib.mjs";

const SCHEMA = "prisma/schema.prisma";
const file = editedFile();

if (file === SCHEMA || file === `apps/backend/${SCHEMA}`) {
	let pending = "";
	try {
		pending = execFileSync(
			"git",
			["status", "--porcelain", "--untracked-files=all", "--", "prisma/migrations"],
			{ cwd: projectDir, encoding: "utf8" },
		).trim();
	} catch {
		// Not a git checkout: nothing to compare against.
		process.exit(0);
	}

	report(
		"prisma-migration-guard",
		pending
			? []
			: [
					`${SCHEMA} changed but prisma/migrations has no new or modified migration.`,
					"Create one: cd apps/backend && npx prisma migrate dev --config prisma.config.ts --create-only --name <change>",
				],
	);
}
