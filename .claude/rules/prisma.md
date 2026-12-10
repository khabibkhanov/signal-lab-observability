---
paths:
  - "prisma/**"
  - "apps/backend/src/prisma/**"
  - "apps/backend/prisma.config.ts"
---

# Prisma conventions

- `prisma/schema.prisma` at the repository root is the only schema. `apps/backend/prisma` is a symlink to it (and a bind mount in Docker); never replace it with a copy.
- Every schema change ships with a new folder in `prisma/migrations/` (the `prisma-migration-guard` hook reports a missing one).
- Data access goes through `PrismaService`. No raw SQL for regular reads and writes.
- `ScenarioRun` is the history of executions; add fields as nullable or with defaults so existing rows stay valid.
- After a schema change: regenerate the client (`npm --prefix apps/backend run prisma:generate`) and update `apps/frontend/types/scenario.ts` if the API shape changes.
